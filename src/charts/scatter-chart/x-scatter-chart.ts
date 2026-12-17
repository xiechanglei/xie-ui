/**
 * x-scatter-chart —— 散点图 / 气泡图（双数值轴 + 网格 / 图例 / 常驻标注 / 动效）。
 *
 * 数据走 property（数组不进 attribute）：
 *  - series: { name?, data: ScatterPoint[], color? }[]   多系列散点
 *  - data: ScatterPoint[]                                单系列简写
 *  - ScatterPoint = { x, y, size?, label?, color? }      size 有值时按 sqrt 映射为气泡半径
 *
 * 交互：指针移入命中最近数据点并浮层展示 X/Y/大小；点击派发 x-select；
 * cycle 按系列顺序展平所有数据点轮播高亮。
 */

import { define, type PropertyOptions } from '../../core/element.js';
import {
  XChartElement,
  type ChartColor,
  type ChartLegendItem,
  type ChartSelectDetail,
  resolveColor,
  svgEl,
} from '../core/chart-base.js';
import { LabelPlacer, createDataLabel } from '../core/label.js';
import { formatTick, formatValue, niceScale } from '../core/scale.js';
import '../../tokens/index.js';

export interface ScatterPoint {
  x: number;
  y: number;
  /** 气泡大小（有值时映射为点半径；缺省普通散点） */
  size?: number;
  /** 数据点名称（用于标注与 tooltip 标题） */
  label?: string;
  color?: ChartColor;
}

export interface ScatterSeries {
  name?: string;
  data: ScatterPoint[];
  color?: ChartColor;
}

interface ScatterMeta {
  seriesIndex: number;
  pointIndex: number;
  seriesName: string;
  label: string;
  x: number;
  y: number;
  size?: number;
  cx: number;
  cy: number;
  r: number;
  color: string;
}

interface ScatterHoverCtx {
  width: number;
  height: number;
  points: ScatterMeta[];
  svg: SVGSVGElement;
  hoverLayer: SVGGElement;
  hoverRing: SVGCircleElement;
}

interface ScatterTooltipRow {
  color?: string;
  label: string;
  value: string;
}

class XScatterChart extends XChartElement {
  static tag = 'x-scatter-chart';

  static properties: Record<string, PropertyOptions> = {
    /** 图表高度（任意 CSS 长度或纯数字按 px）；缺省 240px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 显示横向/纵向网格线（反射） */
    grid: { type: 'Boolean', reflect: true, default: true },
    /** 显示图例（默认不显示；写 legend 属性或设 legend=true 才显示）（反射） */
    legend: { type: 'Boolean', reflect: true, default: false },
    /** 常驻显示每个数据点的 Y 值标注，冲突自动跳过（反射） */
    values: { type: 'Boolean', reflect: true, default: false },
    /** 动效总开关：关闭后入场 / 氛围 / 轮播全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow` / `pulse`，可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
    /** 自动轮播高亮数据点并切换锚定提示（反射） */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒（反射） */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static dataProps = ['series', 'data'];

  declare height: string;
  declare label: string;
  declare grid: boolean;
  declare legend: boolean;
  declare values: boolean;

  private __series: ScatterSeries[] = [];
  private __hover: ScatterHoverCtx | null = null;

  private __normalize(v: unknown): ScatterSeries[] {
    if (!Array.isArray(v)) return [];
    const out: ScatterSeries[] = [];
    for (const raw of v) {
      if (!raw || typeof raw !== 'object') continue;
      const s = raw as ScatterSeries;
      if (!Array.isArray(s.data)) continue;
      const data: ScatterPoint[] = [];
      for (const p of s.data) {
        if (!p || typeof p !== 'object') continue;
        if (typeof p.x !== 'number' || !Number.isFinite(p.x)) continue;
        if (typeof p.y !== 'number' || !Number.isFinite(p.y)) continue;
        data.push({ ...p });
      }
      out.push({ ...s, data });
    }
    return out;
  }

  /** 多系列散点数据 */
  get series(): ScatterSeries[] {
    return this.__series;
  }
  set series(v: ScatterSeries[]) {
    this.__series = this.__normalize(v);
    this.requestDataUpdate();
  }

  /** 单系列散点简写（等价于 series = [{ data }]） */
  get data(): ScatterPoint[] {
    return this.__series[0]?.data ?? [];
  }
  set data(v: ScatterPoint[]) {
    this.series = [{ data: v }];
  }

  protected summary(): string {
    return '散点图';
  }

  protected legendItems(): ChartLegendItem[] {
    if (!this.legend) return [];
    const series = this.__series.filter((s) => s && Array.isArray(s.data));
    const count = series.length;
    if (!count) return [];
    const items: ChartLegendItem[] = [];
    series.forEach((s, i) => {
      const name = s.name?.trim();
      const label = name || `系列 ${i + 1}`;
      items.push({ label, color: resolveColor(s.color, i) });
    });
    return items;
  }

  private __seriesName(s: ScatterSeries, i: number, count: number): string {
    const name = s.name?.trim();
    if (name) return name;
    return count > 1 ? `系列 ${i + 1}` : '';
  }

  protected drawChart(svg: SVGSVGElement, w: number, h: number, animate: boolean): void {
    this.__hover = null;
    const series = this.__series.filter((s) => s && Array.isArray(s.data) && s.data.length);
    if (!series.length) {
      this.setEmpty(true);
      return;
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let sizeMax = 0;
    let count = 0;
    for (const s of series) {
      for (const p of s.data) {
        if (!p || typeof p !== 'object') continue;
        if (typeof p.x !== 'number' || !Number.isFinite(p.x)) continue;
        if (typeof p.y !== 'number' || !Number.isFinite(p.y)) continue;
        count += 1;
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        if (typeof p.size === 'number' && Number.isFinite(p.size) && p.size > 0 && p.size > sizeMax) {
          sizeMax = p.size;
        }
      }
    }
    if (!count) {
      this.setEmpty(true);
      return;
    }
    this.setEmpty(false);

    const xScale = niceScale(minX, maxX, 4);
    const yScale = niceScale(minY, maxY, 4);
    const xTicks = xScale.ticks.map(formatTick);
    const yTicks = yScale.ticks.map(formatTick);
    let maxYTickLen = 1;
    for (const t of yTicks) if (t.length > maxYTickLen) maxYTickLen = t.length;
    const padL = Math.min(Math.max(34, maxYTickLen * 7 + 14), w * 0.35);
    const padR = this.values ? 22 : 14;
    const padT = this.values ? 24 : 12;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    if (plotW < 10 || plotH < 10) return;

    const xSpan = xScale.max - xScale.min || 1;
    const ySpan = yScale.max - yScale.min || 1;
    const xAt = (v: number): number => padL + plotW * ((v - xScale.min) / xSpan);
    const yAt = (v: number): number => padT + plotH * (1 - (v - yScale.min) / ySpan);

    /* 坐标轴与网格 */
    const axes = svgEl('g', { class: 'axes' });
    if (this.grid) {
      for (const t of yScale.ticks) {
        const y = yAt(t);
        axes.appendChild(
          svgEl('line', {
            class: t === 0 ? 'grid-line zero' : 'grid-line',
            x1: padL,
            x2: w - padR,
            y1: y,
            y2: y,
          }),
        );
      }
      for (const t of xScale.ticks) {
        const x = xAt(t);
        axes.appendChild(
          svgEl('line', {
            class: t === 0 ? 'grid-line zero' : 'grid-line',
            x1: x,
            x2: x,
            y1: padT,
            y2: padT + plotH,
          }),
        );
      }
    }
    yScale.ticks.forEach((t, i) => {
      const text = svgEl('text', { class: 'axis-text', x: padL - 8, y: yAt(t) + 4, 'text-anchor': 'end' });
      text.textContent = yTicks[i];
      axes.appendChild(text);
    });
    const maxXLabels = Math.max(1, Math.floor(plotW / 52));
    const xStep = Math.max(1, Math.ceil(xScale.ticks.length / maxXLabels));
    for (let i = 0; i < xScale.ticks.length; i += xStep) {
      const text = svgEl('text', {
        class: 'axis-text',
        x: xAt(xScale.ticks[i]),
        y: h - padB + 18,
        'text-anchor': 'middle',
      });
      text.textContent = xTicks[i];
      axes.appendChild(text);
    }
    svg.appendChild(axes);

    const hasSize = sizeMax > 0;
    const maxBubbleR = Math.max(8, Math.min(18, Math.min(plotW, plotH) * 0.09));
    const colors = series.map((s, i) => resolveColor(s.color, i));
    const pointsG = svgEl('g', { class: 'points' });
    const labelsG = this.values ? svgEl('g', { class: 'labels-layer' }) : null;
    const placer = this.values ? new LabelPlacer({ x: 2, y: 2, w: w - 4, h: h - 4 }) : null;
    const stagger = this.staggerMs();
    const metas: ScatterMeta[] = [];

    series.forEach((s, si) => {
      const baseColor = colors[si];
      const seriesName = this.__seriesName(s, si, series.length);
      const g = svgEl('g', { class: 'series' });
      s.data.forEach((p, pi) => {
        if (!p || typeof p !== 'object') return;
        if (typeof p.x !== 'number' || !Number.isFinite(p.x)) return;
        if (typeof p.y !== 'number' || !Number.isFinite(p.y)) return;
        const sizeVal =
          typeof p.size === 'number' && Number.isFinite(p.size) && p.size > 0 ? p.size : null;
        const r = hasSize
          ? sizeVal !== null
            ? 3.5 + (maxBubbleR - 3.5) * Math.sqrt(sizeVal / sizeMax)
            : 4.5
          : 4.5;
        const cx = xAt(p.x);
        const cy = yAt(p.y);
        const color = p.color ? resolveColor(p.color, si) : baseColor;
        const flatIdx = metas.length;
        const circle = svgEl('circle', {
          cx,
          cy,
          r,
          part: 'point',
          class: animate ? 'chart-point anim-fade' : 'chart-point',
          'data-series': si,
          'data-index': pi,
        });
        circle.style.fill = color;
        if (animate) circle.style.animationDelay = `${Math.min(flatIdx * stagger, 260)}ms`;
        g.appendChild(circle);

        const label = p.label === undefined || p.label === null ? '' : String(p.label);
        const meta: ScatterMeta = {
          seriesIndex: si,
          pointIndex: pi,
          seriesName,
          label,
          x: p.x,
          y: p.y,
          size: sizeVal ?? undefined,
          cx,
          cy,
          r,
          color,
        };
        metas.push(meta);
        if (placer && labelsG) {
          const text = this.labelText(p.y, {
            index: pi,
            label: label || seriesName,
            seriesIndex: si,
            seriesName,
          });
          if (text) {
            const ly = Math.max(12, cy - r - 8);
            if (placer.tryPlace(text, cx, ly, 'middle', 11)) {
              const delay = animate ? Math.min(flatIdx * stagger, 240) : 0;
              labelsG.appendChild(createDataLabel(text, cx, ly, { anchor: 'middle', animate, delayMs: delay }));
            }
          }
        }
      });
      pointsG.appendChild(g);
    });
    svg.appendChild(pointsG);
    if (labelsG && labelsG.childElementCount) svg.appendChild(labelsG);

    /* pulse 效果锚点：各系列 Y 值最大的点 */
    const pulsePoints: Array<{ x: number; y: number; color?: string }> = [];
    for (let si = 0; si < series.length; si++) {
      let best: ScatterMeta | null = null;
      for (const m of metas) {
        if (m.seriesIndex !== si) continue;
        if (!best || m.y > best.y) best = m;
      }
      if (best) pulsePoints.push({ x: best.cx, y: best.cy, color: best.color });
    }
    this.effectMeta = { pulsePoints };

    /* hover 层与命中层 */
    const hoverLayer = svgEl('g', { class: 'hover-layer' });
    hoverLayer.style.display = 'none';
    const hoverRing = svgEl('circle', { class: 'hover-ring', cx: 0, cy: 0, r: 6 });
    hoverLayer.appendChild(hoverRing);
    svg.appendChild(hoverLayer);
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', 'pointer-events': 'all' }));

    this.__hover = { width: w, height: h, points: metas, svg, hoverLayer, hoverRing };
  }

  protected bindInteraction(svg: SVGSVGElement): void {
    svg.addEventListener('pointermove', (e) => this.__onMove(e as PointerEvent));
    svg.addEventListener('pointerleave', () => this.__clearHover());
    svg.addEventListener('click', (e) => this.__onClick(e as MouseEvent));
  }

  private __pointAt(clientX: number, clientY: number): ScatterMeta | null {
    const ctx = this.__hover;
    if (!ctx) return null;
    const rect = ctx.svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const px = ((clientX - rect.left) / rect.width) * ctx.width;
    const py = ((clientY - rect.top) / rect.height) * ctx.height;
    let best: ScatterMeta | null = null;
    let bestD = Infinity;
    for (const p of ctx.points) {
      const d = Math.hypot(p.cx - px, p.cy - py);
      const limit = Math.max(12, p.r + 9);
      if (d <= limit && d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  private __title(p: ScatterMeta): string {
    return p.label || p.seriesName || `数据点 ${p.pointIndex + 1}`;
  }

  private __rows(p: ScatterMeta): ScatterTooltipRow[] {
    const rows: ScatterTooltipRow[] = [];
    if (p.label && p.seriesName) rows.push({ label: '系列', value: p.seriesName });
    rows.push({ color: p.color, label: 'X', value: formatValue(p.x) });
    rows.push({
      color: p.color,
      label: 'Y',
      value: this.labelText(
        p.y,
        { index: p.pointIndex, label: p.label || p.seriesName, seriesIndex: p.seriesIndex, seriesName: p.seriesName },
        formatValue(p.y),
      ),
    });
    if (p.size !== undefined) rows.push({ label: '大小', value: formatValue(p.size) });
    return rows;
  }

  private __applyActive(p: ScatterMeta): void {
    const ctx = this.__hover;
    if (!ctx) return;
    ctx.hoverLayer.style.display = '';
    ctx.hoverRing.setAttribute('cx', String(p.cx));
    ctx.hoverRing.setAttribute('cy', String(p.cy));
    ctx.hoverRing.setAttribute('r', String(p.r + 4));
    ctx.hoverRing.style.stroke = p.color;
  }

  private __onMove(e: PointerEvent): void {
    const p = this.__pointAt(e.clientX, e.clientY);
    if (!p) {
      this.__clearHover();
      return;
    }
    this.__applyActive(p);
    this.showTooltip(e.clientX, e.clientY, this.__title(p), this.__rows(p));
  }

  protected override cycleLength(): number {
    return this.__hover ? this.__hover.points.length : 0;
  }

  protected override showCycle(index: number): void {
    const ctx = this.__hover;
    if (!ctx || index < 0 || index >= ctx.points.length) return;
    const p = ctx.points[index];
    this.__applyActive(p);
    this.showTooltipAt(p.cx, p.cy - p.r - 4, this.__title(p), this.__rows(p));
    ctx.hoverLayer.classList.remove('is-switch');
    void ctx.hoverLayer.getBoundingClientRect();
    ctx.hoverLayer.classList.add('is-switch');
  }

  protected override clearCycle(): void {
    this.__clearHover();
  }

  private __onClick(e: MouseEvent): void {
    const p = this.__pointAt(e.clientX, e.clientY);
    if (!p) return;
    const raw = this.__series[p.seriesIndex]?.data[p.pointIndex];
    const detail: ChartSelectDetail = {
      index: p.pointIndex,
      label: this.__title(p),
      value: p.y,
      seriesIndex: p.seriesIndex,
      seriesName: p.seriesName || undefined,
      item: {
        ...(raw && typeof raw === 'object' ? raw : { x: p.x, y: p.y }),
        x: p.x,
        y: p.y,
        size: p.size,
        seriesIndex: p.seriesIndex,
        seriesName: p.seriesName || undefined,
      } as Record<string, unknown>,
    };
    this.emitEvent('x-select', detail);
  }

  private __clearHover(): void {
    if (this.__hover) this.__hover.hoverLayer.style.display = 'none';
    this.hideTooltip();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-scatter-chart': XScatterChart;
  }
}

export { XScatterChart };
export default define(XScatterChart);
