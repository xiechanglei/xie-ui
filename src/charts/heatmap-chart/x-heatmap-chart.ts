/**
 * x-heatmap-chart —— 热力图（二维矩阵 / 强度色阶 / 常驻数值 / 动效轮播）。
 *
 * 数据走 property（数组不进 attribute）：
 *  - labels: string[]    x 轴列标签（从左到右）
 *  - rows: string[]      y 轴行标签（从上到下）
 *  - data: (number|null)[][]  行优先二维数值矩阵；null / 非有限值视为空格
 *
 * 颜色：数值按 min–max 归一化为强度 t，统一取 color 令牌叠加 0.14–1 透明度；
 * legend 开启时在右上角绘制连续色阶条与极值刻度。
 *
 * 交互：指针悬停单元格显示描边高亮与浮层，点击派发 x-select；
 * cycle 按行优先遍历所有有效单元格轮播高亮。
 */

import { define, type PropertyOptions } from '../../core/element.js';
import {
  XChartElement,
  type ChartColor,
  type ChartLegendItem,
  type ChartSelectDetail,
  finiteOrNull,
  nextChartId,
  resolveColor,
  svgEl,
} from '../core/chart-base.js';
import { createDataLabel, estimateTextWidth } from '../core/label.js';
import { formatTick, formatValue } from '../core/scale.js';
import '../../tokens/index.js';

export type HeatmapValue = number | null | undefined;
export type HeatmapMatrix = HeatmapValue[][];

interface HeatCell {
  rowIndex: number;
  colIndex: number;
  flatIndex: number;
  row: string;
  col: string;
  value: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 归一化强度 0–1 */
  t: number;
  color: string;
}

interface HeatmapCtx {
  width: number;
  height: number;
  cols: number;
  rows: number;
  gridX: number;
  gridY: number;
  cellW: number;
  cellH: number;
  gap: number;
  cells: HeatCell[];
  cellMap: Array<HeatCell | null>;
  svg: SVGSVGElement;
  hoverLayer: SVGGElement;
  hoverRect: SVGRectElement;
}

interface HeatTooltipRow {
  color?: string;
  label: string;
  value: string;
}

class XHeatmapChart extends XChartElement {
  static tag = 'x-heatmap-chart';

  static properties: Record<string, PropertyOptions> = {
    /** 图表高度（任意 CSS 长度或纯数字按 px）；缺省 240px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 显示右上角色阶图例（min → max；默认不显示，写 legend 属性或设 legend=true 才显示）（反射） */
    legend: { type: 'Boolean', reflect: true, default: false },
    /** 常驻显示每个单元格的数值（反射） */
    values: { type: 'Boolean', reflect: true, default: false },
    /** 强度基色（语义角色 / CSS 变量 / 任意 CSS 颜色）；缺省取 --_chart-1（反射） */
    color: { type: 'String', reflect: true, default: '' },
    /** 动效总开关：关闭后入场 / 氛围 / 轮播全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow`（单元格柔和微光扫描）/ `pulse`（最高值单元格轻描边脉冲），可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
    /** 自动轮播高亮有效单元格并切换锚定提示（反射） */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒（反射） */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static dataProps = ['labels', 'rows', 'data'];

  declare height: string;
  declare label: string;
  declare legend: boolean;
  declare values: boolean;
  declare color: ChartColor;

  private __labels: string[] = [];
  private __rows: string[] = [];
  private __data: Array<Array<number | null>> = [];
  private __hover: HeatmapCtx | null = null;

  /** x 轴（列）标签 */
  get labels(): string[] {
    return this.__labels;
  }
  set labels(v: string[]) {
    this.__labels = Array.isArray(v)
      ? v.map((x) => (x === null || x === undefined ? '' : String(x)))
      : [];
    this.requestDataUpdate();
  }

  /** y 轴（行）标签 */
  get rows(): string[] {
    return this.__rows;
  }
  set rows(v: string[]) {
    this.__rows = Array.isArray(v)
      ? v.map((x) => (x === null || x === undefined ? '' : String(x)))
      : [];
    this.requestDataUpdate();
  }

  /** 行优先二维数值矩阵；null / 非有限值视为空格 */
  get data(): Array<Array<number | null>> {
    return this.__data;
  }
  set data(v: HeatmapMatrix) {
    this.__data = Array.isArray(v)
      ? v.map((row) => (Array.isArray(row) ? row.map((cell) => finiteOrNull(cell)) : []))
      : [];
    this.requestDataUpdate();
  }

  protected summary(): string {
    return '热力图';
  }

  protected legendItems(): ChartLegendItem[] {
    return [];
  }

  protected drawChart(svg: SVGSVGElement, w: number, h: number, animate: boolean): void {
    this.__hover = null;
    const raw = this.__data;
    if (!raw.length) {
      this.setEmpty(true);
      return;
    }

    let cols = this.__labels.length;
    for (const row of raw) if (row.length > cols) cols = row.length;
    const rows = Math.max(raw.length, this.__rows.length);
    if (cols <= 0 || rows <= 0) {
      this.setEmpty(true);
      return;
    }

    let min = Infinity;
    let max = -Infinity;
    let finiteCount = 0;
    for (let r = 0; r < rows; r++) {
      const row = raw[r];
      for (let c = 0; c < cols; c++) {
        const v = row ? row[c] ?? null : null;
        if (v === null) continue;
        finiteCount += 1;
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    if (!finiteCount || !Number.isFinite(min) || !Number.isFinite(max)) {
      this.setEmpty(true);
      return;
    }
    this.setEmpty(false);

    const rowNames: string[] = [];
    const colNames: string[] = [];
    for (let r = 0; r < rows; r++) rowNames.push(this.__rows[r]?.trim() || `行 ${r + 1}`);
    for (let c = 0; c < cols; c++) colNames.push(this.__labels[c]?.trim() || `列 ${c + 1}`);

    let rowLabelW = 0;
    for (const s of rowNames) rowLabelW = Math.max(rowLabelW, estimateTextWidth(s, 11));
    const padL = Math.min(Math.max(8, rowLabelW + 14), Math.max(8, w * 0.32));
    const padR = 10;
    const padT = this.legend ? 34 : 10;
    const padB = 24;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    if (plotW < 8 || plotH < 8) return;

    const gap = Math.min(3, Math.min(plotW / cols, plotH / rows) * 0.12);
    const cellW = (plotW - gap * (cols - 1)) / cols;
    const cellH = (plotH - gap * (rows - 1)) / rows;
    if (cellW <= 0 || cellH <= 0) return;
    const rx = Math.min(4, cellW * 0.16, cellH * 0.16);
    const color = resolveColor(this.color, 0);
    const stagger = this.staggerMs();

    /* 色阶图例：右上角连续渐变条 + 极值刻度 */
    if (this.legend) {
      const barW = Math.min(96, Math.max(48, plotW * 0.3));
      const barH = 8;
      const barX = w - padR - barW;
      const barY = 5;
      const gradId = nextChartId('chart-heat-grad');
      const defs = svgEl('defs');
      const grad = svgEl('linearGradient', { id: gradId, x1: 0, y1: 0, x2: 1, y2: 0 });
      const s0 = svgEl('stop', { offset: '0%', 'stop-opacity': 0.14 });
      s0.style.stopColor = color;
      const s1 = svgEl('stop', { offset: '100%', 'stop-opacity': 1 });
      s1.style.stopColor = color;
      grad.append(s0, s1);
      defs.appendChild(grad);
      svg.appendChild(defs);
      svg.appendChild(
        svgEl('rect', {
          class: 'heat-scale-bar',
          x: barX,
          y: barY,
          width: barW,
          height: barH,
          rx: barH / 2,
          fill: `url(#${gradId})`,
        }),
      );
      const minText = svgEl('text', {
        class: 'heat-scale-text',
        x: barX,
        y: barY + barH + 12,
        'text-anchor': 'start',
      });
      minText.textContent = formatTick(min);
      const maxText = svgEl('text', {
        class: 'heat-scale-text',
        x: barX + barW,
        y: barY + barH + 12,
        'text-anchor': 'end',
      });
      maxText.textContent = formatTick(max);
      svg.append(minText, maxText);
    }

    /* 单元格网格 */
    const grid = svgEl('g', { class: 'heat-grid' });
    const labelsG = this.values ? svgEl('g', { class: 'labels-layer' }) : null;
    const cells: HeatCell[] = [];
    const cellMap: Array<HeatCell | null> = new Array(rows * cols).fill(null);

    for (let r = 0; r < rows; r++) {
      const rawRow = raw[r];
      for (let c = 0; c < cols; c++) {
        const v = rawRow ? rawRow[c] ?? null : null;
        const x = padL + c * (cellW + gap);
        const y = padT + r * (cellH + gap);
        const flatIndex = r * cols + c;
        const t = v === null ? 0 : max === min ? 1 : (v - min) / (max - min);
        const cls = ['chart-cell', v === null ? 'heat-empty' : '', animate ? 'anim-fade' : '']
          .filter(Boolean)
          .join(' ');
        const cell = svgEl('rect', {
          class: cls,
          part: 'cell',
          x,
          y,
          width: cellW,
          height: cellH,
          rx,
          'data-row': r,
          'data-col': c,
        });
        if (v === null) {
          cell.style.fill = 'var(--xie-color-border)';
          cell.style.fillOpacity = '0.35';
        } else {
          cell.style.fill = color;
          cell.style.fillOpacity = String(Math.round((0.14 + 0.86 * t) * 1000) / 1000);
        }
        if (animate) cell.style.animationDelay = `${Math.min(flatIndex * stagger, 260)}ms`;
        grid.appendChild(cell);

        if (v === null) continue;
        const rowName = rowNames[r];
        const colName = colNames[c];
        const meta: HeatCell = {
          rowIndex: r,
          colIndex: c,
          flatIndex,
          row: rowName,
          col: colName,
          value: v,
          x,
          y,
          w: cellW,
          h: cellH,
          t,
          color,
        };
        cells.push(meta);
        cellMap[flatIndex] = meta;

        if (labelsG) {
          const text = this.labelText(v, { index: flatIndex, label: `${rowName} · ${colName}` });
          const labelW = estimateTextWidth(text, 10);
          if (text && labelW + 4 <= cellW && cellH >= 12) {
            const lbl = createDataLabel(text, x + cellW / 2, y + cellH / 2 + 3.5, {
              anchor: 'middle',
              className: 'heat-value',
              animate,
              delayMs: animate ? Math.min(flatIndex * stagger, 240) : 0,
            });
            lbl.style.fill = t > 0.55 ? '#fff' : 'var(--xie-color-fg)';
            labelsG.appendChild(lbl);
          }
        }
      }
    }
    svg.appendChild(grid);

    /* 轴标签：按可用空间自动步进与裁字，避免相邻行/列挤压 */
    const axes = svgEl('g', { class: 'axes' });
    let colLabelW = 0;
    for (const s of colNames) colLabelW = Math.max(colLabelW, estimateTextWidth(s, 11));
    const slotW = cellW + gap;
    const maxColsFit = Math.max(1, Math.floor(plotW / Math.max(24, colLabelW + 10)));
    const colStep = Math.max(1, Math.ceil(cols / maxColsFit));
    for (let c = 0; c < cols; c += colStep) {
      const text = svgEl('text', {
        class: 'axis-text',
        x: padL + c * slotW + cellW / 2,
        y: padT + plotH + 16,
        'text-anchor': 'middle',
      });
      text.textContent = this.__clipText(colNames[c], Math.max(16, slotW * colStep - 4), 11);
      axes.appendChild(text);
    }
    const maxRowsFit = Math.max(1, Math.floor(plotH / 14));
    const rowStep = Math.max(1, Math.ceil(rows / maxRowsFit));
    for (let r = 0; r < rows; r += rowStep) {
      const text = svgEl('text', {
        class: 'axis-text',
        x: padL - 8,
        y: padT + r * (cellH + gap) + cellH / 2 + 4,
        'text-anchor': 'end',
      });
      text.textContent = this.__clipText(rowNames[r], Math.max(8, padL - 10), 11);
      axes.appendChild(text);
    }
    svg.appendChild(axes);
    if (labelsG && labelsG.childElementCount) svg.appendChild(labelsG);

    /* pulse 效果锚点：最高值单元格 */
    let maxCell: HeatCell | null = null;
    for (const cell of cells) if (!maxCell || cell.value > maxCell.value) maxCell = cell;
    const pulsePoints = maxCell
      ? [
          {
            x: maxCell.x + maxCell.w / 2,
            y: maxCell.y + maxCell.h / 2,
            w: maxCell.w,
            h: maxCell.h,
            rx,
            color: maxCell.color,
          },
        ]
      : [];
    this.effectMeta = { pulsePoints };

    /* 悬停高亮层与命中层 */
    const hoverLayer = svgEl('g', { class: 'hover-layer' });
    hoverLayer.style.display = 'none';
    const hoverRect = svgEl('rect', { class: 'heat-hover', x: 0, y: 0, width: 0, height: 0, rx: rx + 1 });
    hoverLayer.appendChild(hoverRect);
    svg.appendChild(hoverLayer);
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', 'pointer-events': 'all' }));

    this.__hover = {
      width: w,
      height: h,
      cols,
      rows,
      gridX: padL,
      gridY: padT,
      cellW,
      cellH,
      gap,
      cells,
      cellMap,
      svg,
      hoverLayer,
      hoverRect,
    };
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

  protected bindInteraction(svg: SVGSVGElement): void {
    svg.addEventListener('pointermove', (e) => this.__onMove(e as PointerEvent));
    svg.addEventListener('pointerleave', () => this.__clearHover());
    svg.addEventListener('click', (e) => this.__onClick(e as MouseEvent));
  }

  private __cellAt(clientX: number, clientY: number): HeatCell | null {
    const ctx = this.__hover;
    if (!ctx) return null;
    const rect = ctx.svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const px = ((clientX - rect.left) / rect.width) * ctx.width;
    const py = ((clientY - rect.top) / rect.height) * ctx.height;
    const stepX = ctx.cellW + ctx.gap;
    const stepY = ctx.cellH + ctx.gap;
    const c = Math.floor((px - ctx.gridX) / stepX);
    const r = Math.floor((py - ctx.gridY) / stepY);
    if (c < 0 || r < 0 || c >= ctx.cols || r >= ctx.rows) return null;
    const localX = px - ctx.gridX - c * stepX;
    const localY = py - ctx.gridY - r * stepY;
    const toleranceX = ctx.cellW + ctx.gap * 0.5;
    const toleranceY = ctx.cellH + ctx.gap * 0.5;
    if (localX < 0 || localY < 0 || localX > toleranceX || localY > toleranceY) return null;
    return ctx.cellMap[r * ctx.cols + c] || null;
  }

  private __title(cell: HeatCell): string {
    return `${cell.row} · ${cell.col}`;
  }

  private __tooltipRows(cell: HeatCell): HeatTooltipRow[] {
    const value = this.labelText(
      cell.value,
      { index: cell.flatIndex, label: this.__title(cell) },
      formatValue(cell.value),
    );
    return [{ color: cell.color, label: '数值', value }];
  }

  private __applyActive(cell: HeatCell): void {
    const ctx = this.__hover;
    if (!ctx) return;
    ctx.hoverLayer.style.display = '';
    ctx.hoverRect.setAttribute('x', String(cell.x - 1));
    ctx.hoverRect.setAttribute('y', String(cell.y - 1));
    ctx.hoverRect.setAttribute('width', String(cell.w + 2));
    ctx.hoverRect.setAttribute('height', String(cell.h + 2));
  }

  private __onMove(e: PointerEvent): void {
    const cell = this.__cellAt(e.clientX, e.clientY);
    if (!cell) {
      this.__clearHover();
      return;
    }
    this.__applyActive(cell);
    this.showTooltip(e.clientX, e.clientY, this.__title(cell), this.__tooltipRows(cell));
  }

  protected override cycleLength(): number {
    return this.__hover ? this.__hover.cells.length : 0;
  }

  protected override showCycle(index: number): void {
    const ctx = this.__hover;
    if (!ctx || index < 0 || index >= ctx.cells.length) return;
    const cell = ctx.cells[index];
    this.__applyActive(cell);
    this.showTooltipAt(cell.x + cell.w / 2, cell.y - 2, this.__title(cell), this.__tooltipRows(cell));
    ctx.hoverLayer.classList.remove('is-switch');
    void ctx.hoverLayer.getBoundingClientRect();
    ctx.hoverLayer.classList.add('is-switch');
  }

  protected override clearCycle(): void {
    this.__clearHover();
  }

  private __onClick(e: MouseEvent): void {
    const cell = this.__cellAt(e.clientX, e.clientY);
    if (!cell) return;
    const detail: ChartSelectDetail = {
      index: cell.flatIndex,
      label: this.__title(cell),
      value: cell.value,
      item: {
        row: cell.row,
        col: cell.col,
        rowIndex: cell.rowIndex,
        colIndex: cell.colIndex,
        value: cell.value,
      },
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
    'x-heatmap-chart': XHeatmapChart;
  }
}

export { XHeatmapChart };
export default define(XHeatmapChart);
