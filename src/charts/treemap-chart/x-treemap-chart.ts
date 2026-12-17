/**
 * x-treemap-chart —— 矩形树图（squarified 布局 / 分组嵌套 / 占比与数值标注）。
 *
 * 数据走 property（数组不进 attribute）：
 *  - data: TreemapNode[]   树形结构 [{ name, value?, color?, children? }]
 *    有有效 children 的节点视为分组（值 = 子节点之和），叶子需 value > 0。
 *
 * 颜色：顶层节点按顺序取调色板 / 显式 color，子节点缺省沿用父色。
 * 交互：指针悬停叶子高亮描边并淡出其余叶子，浮层展示层级路径、数值与占比；
 * 点击派发 x-select（item 内含完整路径）。
 */

import { define, type PropertyOptions } from '../../core/element.js';
import {
  XChartElement,
  type ChartColor,
  type ChartLegendItem,
  type ChartSelectDetail,
  type ChartTooltipRow,
  resolveColor,
  svgEl,
} from '../core/chart-base.js';
import { createDataLabel, estimateTextWidth } from '../core/label.js';
import { squarify, type TreemapRect } from '../core/layout.js';
import { formatValue } from '../core/scale.js';
import '../../tokens/index.js';

export interface TreemapNode {
  name: string;
  /** 叶子数值（> 0）；分组节点可省略，由子节点累加 */
  value?: number;
  color?: ChartColor;
  children?: TreemapNode[];
}

interface CleanNode {
  name: string;
  value: number;
  color?: ChartColor;
  children: CleanNode[];
}

interface TreemapLeaf {
  order: number;
  name: string;
  value: number;
  /** 占整棵树总和的百分比（0–100，两位小数） */
  percent: number;
  /** 从顶层到当前叶子的名称路径 */
  path: string[];
  color: string;
  topIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rect: SVGRectElement;
}

interface TreemapHoverCtx {
  width: number;
  height: number;
  leaves: TreemapLeaf[];
  svg: SVGSVGElement;
  hoverLayer: SVGGElement;
  hoverRect: SVGRectElement;
}

interface TreemapLabelCandidate {
  text: string;
  x: number;
  y: number;
  className: string;
  delay: number;
}

function normalizeTree(v: unknown): CleanNode[] {
  if (!Array.isArray(v)) return [];
  const out: CleanNode[] = [];
  for (const raw of v) {
    if (!raw || typeof raw !== 'object') continue;
    const node = raw as TreemapNode;
    const name = node.name === undefined || node.name === null ? '' : String(node.name).trim();
    if (!name) continue;
    const children = normalizeTree(node.children);
    if (children.length) {
      const total = children.reduce((s, c) => s + c.value, 0);
      if (total > 0) out.push({ name, value: total, color: node.color, children });
    } else if (typeof node.value === 'number' && Number.isFinite(node.value) && node.value > 0) {
      out.push({ name, value: node.value, color: node.color, children: [] });
    }
  }
  return out;
}

function cloneNodes(nodes: CleanNode[]): TreemapNode[] {
  return nodes.map((n) => {
    const out: TreemapNode = { name: n.name, value: n.value };
    if (n.color !== undefined) out.color = n.color;
    if (n.children.length) out.children = cloneNodes(n.children);
    return out;
  });
}

class XTreemapChart extends XChartElement {
  static tag = 'x-treemap-chart';

  static properties: Record<string, PropertyOptions> = {
    /** 图表高度（任意 CSS 长度或纯数字按 px）；缺省 240px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 显示图例（顶层节点；默认不显示，写 legend 属性或设 legend=true 才显示）（反射） */
    legend: { type: 'Boolean', reflect: true, default: false },
    /** 常驻显示叶子数值与占比（反射） */
    values: { type: 'Boolean', reflect: true, default: false },
    /** 动效总开关：关闭后入场 / 氛围 / 轮播全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow`（叶子柔和微光扫描）/ `pulse`（最大叶子轻描边脉冲），可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
    /** 自动轮播高亮叶子并切换锚定提示（反射） */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒（反射） */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static dataProps = ['data'];

  declare height: string;
  declare label: string;
  declare legend: boolean;
  declare values: boolean;

  private __data: CleanNode[] = [];
  private __hover: TreemapHoverCtx | null = null;

  /** 树形数据（深拷贝存储） */
  get data(): TreemapNode[] {
    return cloneNodes(this.__data);
  }
  set data(v: TreemapNode[]) {
    this.__data = normalizeTree(v);
    this.requestDataUpdate();
  }

  protected summary(): string {
    return '矩形树图';
  }

  protected legendItems(): ChartLegendItem[] {
    if (!this.legend) return [];
    return this.__data.map((n, i) => ({ label: n.name || `分组 ${i + 1}`, color: resolveColor(n.color, i) }));
  }

  private __clipText(text: string, maxW: number, fontSize = 11): string {
    if (maxW <= 0 || estimateTextWidth(text, fontSize) <= maxW) return text;
    let out = '';
    for (const ch of text) {
      if (estimateTextWidth(out + ch + '…', fontSize) > maxW) break;
      out += ch;
    }
    return out ? out + '…' : '';
  }

  protected drawChart(svg: SVGSVGElement, w: number, h: number, animate: boolean): void {
    this.__hover = null;
    const tree = this.__data;
    if (!tree.length) {
      this.setEmpty(true);
      return;
    }
    let total = 0;
    for (const n of tree) total += n.value;
    if (!(total > 0)) {
      this.setEmpty(true);
      return;
    }
    const area: TreemapRect = { x: 4, y: 4, w: w - 8, h: h - 8 };
    if (area.w < 8 || area.h < 8) return;
    this.setEmpty(false);

    const stagger = this.staggerMs();
    const leaves: TreemapLeaf[] = [];
    const labelCandidates: TreemapLabelCandidate[] = [];

    const drawNodes = (
      nodes: CleanNode[],
      rect: TreemapRect,
      parentColor: string | null,
      topIndex: number,
      path: string[],
      level: number,
    ): void => {
      const rects = squarify(
        nodes.map((n) => n.value),
        rect.x,
        rect.y,
        rect.w,
        rect.h,
      );
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const r = rects[i];
        if (!r || r.w <= 0.5 || r.h <= 0.5) continue;
        const paletteIndex = level === 0 ? i : topIndex;
        const color =
          level === 0
            ? resolveColor(node.color, paletteIndex)
            : node.color !== undefined && node.color !== ''
              ? resolveColor(node.color, paletteIndex)
              : (parentColor ?? resolveColor(undefined, paletteIndex));
        const nodePath = [...path, node.name];

        if (node.children.length) {
          const bg = svgEl('rect', {
            class: animate ? 'treemap-group-bg anim-fade' : 'treemap-group-bg',
            x: r.x,
            y: r.y,
            width: r.w,
            height: r.h,
            rx: 4,
          });
          bg.style.fill = color;
          bg.style.fillOpacity = '0.09';
          svg.appendChild(bg);
          const showTitle = r.w >= 40 && r.h >= 32;
          const titleH = showTitle ? 17 : 0;
          if (showTitle) {
            const title = svgEl('text', {
              class: 'treemap-group-title',
              x: r.x + 6,
              y: r.y + 13,
              'text-anchor': 'start',
            });
            title.textContent = this.__clipText(node.name, r.w - 12, 11);
            svg.appendChild(title);
          }
          const pad = Math.min(4, Math.min(r.w, r.h) * 0.06);
          const iw = r.w - pad * 2;
          const ih = r.h - titleH - pad * 2;
          if (iw > 1 && ih > 1) {
            drawNodes(
              node.children,
              { x: r.x + pad, y: r.y + pad + titleH, w: iw, h: ih },
              color,
              paletteIndex,
              nodePath,
              level + 1,
            );
          }
          continue;
        }

        const cell = { x: r.x + 0.5, y: r.y + 0.5, w: Math.max(0, r.w - 1), h: Math.max(0, r.h - 1) };
        if (cell.w <= 0 || cell.h <= 0) continue;
        const order = leaves.length;
        const rx = Math.min(4, cell.w / 4, cell.h / 4);
        const cls = ['chart-leaf', 'treemap-leaf', animate ? 'anim-fade' : ''].filter(Boolean).join(' ');
        const rectEl = svgEl('rect', {
          class: cls,
          part: 'leaf',
          x: cell.x,
          y: cell.y,
          width: cell.w,
          height: cell.h,
          rx,
          'data-leaf': order,
        });
        rectEl.style.fill = color;
        rectEl.style.fillOpacity = '0.9';
        if (animate) rectEl.style.animationDelay = `${Math.min(order * stagger, 240)}ms`;
        svg.appendChild(rectEl);

        const percent = Math.round((node.value / total) * 10000) / 100;
        leaves.push({
          order,
          name: node.name,
          value: node.value,
          percent,
          path: nodePath,
          color,
          topIndex: paletteIndex,
          x: cell.x,
          y: cell.y,
          w: cell.w,
          h: cell.h,
          rect: rectEl,
        });

        const delay = animate ? Math.min(order * stagger, 240) : 0;
        if (cell.w >= 34 && cell.h >= 18) {
          const nameText = this.__clipText(node.name, cell.w - 10, 12);
          if (nameText) {
            labelCandidates.push({
              text: nameText,
              x: cell.x + 5,
              y: cell.y + 15,
              className: 'treemap-name',
              delay,
            });
          }
        }
        if (this.values && cell.w >= 44 && cell.h >= 30) {
          const valueText = this.labelText(
            node.value,
            { index: order, label: node.name, percent },
            `${formatValue(node.value)} · ${formatValue(percent)}%`,
          );
          const clipped = this.__clipText(valueText, cell.w - 10, 10);
          if (clipped) {
            labelCandidates.push({
              text: clipped,
              x: cell.x + 5,
              y: cell.y + 29,
              className: 'treemap-value',
              delay,
            });
          }
        }
      }
    };

    drawNodes(tree, area, null, 0, [], 0);

    if (leaves.length && labelCandidates.length) {
      const labelsG = svgEl('g', { class: 'labels-layer' });
      for (const c of labelCandidates) {
        labelsG.appendChild(
          createDataLabel(c.text, c.x, c.y, {
            anchor: 'start',
            className: c.className,
            animate,
            delayMs: c.delay,
          }),
        );
      }
      svg.appendChild(labelsG);
    }

    /* pulse 锚点：最大叶子 */
    let maxLeaf: TreemapLeaf | null = null;
    for (const l of leaves) if (!maxLeaf || l.value > maxLeaf.value) maxLeaf = l;
    this.effectMeta = {
      pulsePoints: maxLeaf
        ? [
            {
              x: maxLeaf.x + maxLeaf.w / 2,
              y: maxLeaf.y + maxLeaf.h / 2,
              w: maxLeaf.w,
              h: maxLeaf.h,
              rx: 3,
              color: maxLeaf.color,
            },
          ]
        : [],
    };

    /* hover 层与命中层 */
    const hoverLayer = svgEl('g', { class: 'hover-layer' });
    hoverLayer.style.display = 'none';
    const hoverRect = svgEl('rect', { class: 'treemap-hover', x: 0, y: 0, width: 0, height: 0, rx: 4 });
    hoverLayer.appendChild(hoverRect);
    svg.appendChild(hoverLayer);
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', 'pointer-events': 'all' }));

    this.__hover = { width: w, height: h, leaves, svg, hoverLayer, hoverRect };
  }

  protected bindInteraction(svg: SVGSVGElement): void {
    svg.addEventListener('pointermove', (e) => this.__onMove(e as PointerEvent));
    svg.addEventListener('pointerleave', () => this.__clearHover());
    svg.addEventListener('click', (e) => this.__onClick(e as MouseEvent));
  }

  private __leafAt(clientX: number, clientY: number): TreemapLeaf | null {
    const ctx = this.__hover;
    if (!ctx) return null;
    const rect = ctx.svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const px = ((clientX - rect.left) / rect.width) * ctx.width;
    const py = ((clientY - rect.top) / rect.height) * ctx.height;
    for (const leaf of ctx.leaves) {
      if (px >= leaf.x && px <= leaf.x + leaf.w && py >= leaf.y && py <= leaf.y + leaf.h) return leaf;
    }
    return null;
  }

  private __title(leaf: TreemapLeaf): string {
    return leaf.path.join(' / ');
  }

  private __tooltipRows(leaf: TreemapLeaf): ChartTooltipRow[] {
    const value = this.labelText(
      leaf.value,
      { index: leaf.order, label: leaf.name, percent: leaf.percent },
      formatValue(leaf.value),
    );
    return [
      { color: leaf.color, label: '数值', value },
      { label: '占比', value: `${formatValue(leaf.percent)}%` },
    ];
  }

  private __applyActive(leaf: TreemapLeaf): void {
    const ctx = this.__hover;
    if (!ctx) return;
    ctx.hoverLayer.style.display = '';
    ctx.hoverRect.setAttribute('x', String(leaf.x));
    ctx.hoverRect.setAttribute('y', String(leaf.y));
    ctx.hoverRect.setAttribute('width', String(leaf.w));
    ctx.hoverRect.setAttribute('height', String(leaf.h));
    for (const l of ctx.leaves) l.rect.classList.toggle('dim', l !== leaf);
  }

  private __onMove(e: PointerEvent): void {
    const leaf = this.__leafAt(e.clientX, e.clientY);
    if (!leaf) {
      this.__clearHover();
      return;
    }
    this.__applyActive(leaf);
    this.showTooltip(e.clientX, e.clientY, this.__title(leaf), this.__tooltipRows(leaf));
  }

  protected override cycleLength(): number {
    return this.__hover ? this.__hover.leaves.length : 0;
  }

  protected override showCycle(index: number): void {
    const ctx = this.__hover;
    if (!ctx || index < 0 || index >= ctx.leaves.length) return;
    const leaf = ctx.leaves[index];
    this.__applyActive(leaf);
    this.showTooltipAt(leaf.x + leaf.w / 2, leaf.y - 2, this.__title(leaf), this.__tooltipRows(leaf));
    ctx.hoverLayer.classList.remove('is-switch');
    void ctx.hoverLayer.getBoundingClientRect();
    ctx.hoverLayer.classList.add('is-switch');
  }

  protected override clearCycle(): void {
    this.__clearHover();
  }

  private __onClick(e: MouseEvent): void {
    const leaf = this.__leafAt(e.clientX, e.clientY);
    if (!leaf) return;
    const detail: ChartSelectDetail = {
      index: leaf.order,
      label: leaf.name,
      value: leaf.value,
      percent: leaf.percent,
      item: {
        name: leaf.name,
        value: leaf.value,
        path: leaf.path.slice(),
        color: leaf.color,
      },
    };
    this.emitEvent('x-select', detail);
  }

  private __clearHover(): void {
    const ctx = this.__hover;
    if (ctx) {
      ctx.hoverLayer.style.display = 'none';
      for (const l of ctx.leaves) l.rect.classList.remove('dim');
    }
    this.hideTooltip();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-treemap-chart': XTreemapChart;
  }
}

export { XTreemapChart };
export default define(XTreemapChart);
