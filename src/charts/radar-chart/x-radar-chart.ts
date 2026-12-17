/**
 * x-radar-chart —— 雷达图（多维指标 / 多系列叠加 / 数值标注 / 动效轮播）。
 *
 * 数据走 property（数组不进 attribute）：
 *  - labels: string[]   维度（轴）名称，从 12 点方向顺时针排布（至少 3 个维度）
 *  - series: { name?, data: (number|null)[], color? }[]   多系列
 *  - data: (number|null)[]   单系列简写
 *  - 缺省 / 非有限的维度值按 0 处理；负值向内夹紧到圆心
 *
 * 刻度：全部系列取最大值后跑 niceScale(0, max, 4)，网格环与顶部刻度沿 12 点轴展开。
 * 交互：指针命中最近顶点显示 .hover-ring、淡出其余系列并浮层展示维度 / 系列 / 数值，
 * 点击派发 x-select；cycle 展平全部有效顶点逐个轮播高亮。
 */

import { define, type PropertyOptions } from '../../core/element.js';
import {
  XChartElement,
  type ChartColor,
  type ChartLegendItem,
  type ChartSelectDetail,
  finiteOrNull,
  resolveColor,
  svgEl,
} from '../core/chart-base.js';
import { LabelPlacer, createDataLabel, estimateTextWidth } from '../core/label.js';
import { polarPoint, polygonPath, type Pt } from '../core/path.js';
import { formatTick, formatValue, niceScale } from '../core/scale.js';
import '../../tokens/index.js';

export interface RadarSeries {
  name?: string;
  data: Array<number | null | undefined>;
  color?: ChartColor;
}

interface RadarVertex {
  seriesIndex: number;
  axisIndex: number;
  seriesName: string;
  axisLabel: string;
  value: number;
  cx: number;
  cy: number;
  color: string;
}

interface RadarCtx {
  width: number;
  height: number;
  vertices: RadarVertex[];
  seriesGroups: SVGGElement[];
  svg: SVGSVGElement;
  hoverLayer: SVGGElement;
  hoverRing: SVGCircleElement;
}

interface RadarTooltipRow {
  color?: string;
  label: string;
  value: string;
}

class XRadarChart extends XChartElement {
  static tag = 'x-radar-chart';

  static properties: Record<string, PropertyOptions> = {
    /** 图表高度（任意 CSS 长度或纯数字按 px）；缺省 240px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 填充数据多边形（半透明面积）；关闭后仅绘制轮廓与顶点（反射） */
    area: { type: 'Boolean', reflect: true, default: true },
    /** 显示图例（默认不显示；写 legend 属性或设 legend=true 才显示，未命名系列回退「系列 N」）（反射） */
    legend: { type: 'Boolean', reflect: true, default: false },
    /** 常驻显示每个顶点的数值标注，冲突自动跳过（反射） */
    values: { type: 'Boolean', reflect: true, default: false },
    /** 动效总开关：关闭后入场 / 氛围 / 轮播全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow`（多边形高光）/ `pulse`（各系列峰值顶点脉冲），可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
    /** 自动轮播高亮有效顶点并切换锚定提示（反射） */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒（反射） */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static dataProps = ['labels', 'series', 'data'];

  declare height: string;
  declare label: string;
  declare area: boolean;
  declare legend: boolean;
  declare values: boolean;

  private __labels: string[] = [];
  private __series: RadarSeries[] = [];
  private __hover: RadarCtx | null = null;

  private __normalize(v: unknown): RadarSeries[] {
    if (!Array.isArray(v)) return [];
    const out: RadarSeries[] = [];
    for (const raw of v) {
      if (!raw || typeof raw !== 'object') continue;
      const s = raw as RadarSeries;
      if (!Array.isArray(s.data)) continue;
      out.push({ ...s, data: s.data.map((x) => finiteOrNull(x)) });
    }
    return out;
  }

  /** x 轴维度标签 */
  get labels(): string[] {
    return this.__labels;
  }
  set labels(v: string[]) {
    this.__labels = Array.isArray(v)
      ? v.map((x) => (x === null || x === undefined ? '' : String(x)))
      : [];
    this.requestDataUpdate();
  }

  /** 多系列数据 */
  get series(): RadarSeries[] {
    return this.__series;
  }
  set series(v: RadarSeries[]) {
    this.__series = this.__normalize(v);
    this.requestDataUpdate();
  }

  /** 单系列数字简写（等价于 series = [{ data }]） */
  get data(): Array<number | null | undefined> {
    return this.__series[0]?.data ?? [];
  }
  set data(v: Array<number | null | undefined>) {
    this.series = [{ data: v }];
  }

  protected summary(): string {
    return '雷达图';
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

  private __seriesName(s: RadarSeries, i: number, count: number): string {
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

    let n = this.__labels.length;
    for (const s of series) n = Math.max(n, s.data.length);
    if (n < 3) {
      this.setEmpty(true);
      return;
    }

    let maxVal = -Infinity;
    let finiteCount = 0;
    for (const s of series) {
      for (let i = 0; i < n; i++) {
        const v = finiteOrNull(s.data[i]);
        if (v === null) continue;
        finiteCount += 1;
        if (v > maxVal) maxVal = v;
      }
    }
    if (!finiteCount) {
      this.setEmpty(true);
      return;
    }
    this.setEmpty(false);

    const scale = niceScale(0, maxVal > 0 ? maxVal : 1, 4);
    const scopeMax = scale.max > 0 ? scale.max : 1;
    const ringTicks = scale.ticks.filter((t) => t > 0);

    const axisLabels: string[] = [];
    for (let i = 0; i < n; i++) axisLabels.push(this.__labels[i]?.trim() || `维度 ${i + 1}`);
    let labelW = 0;
    for (const s of axisLabels) labelW = Math.max(labelW, estimateTextWidth(s, 11));
    const sidePad = Math.min(Math.max(26, labelW + 20), Math.max(26, w * 0.34));
    const vPad = 28;
    const R = Math.min((w - sidePad * 2) / 2, (h - vPad * 2) / 2);
    if (R <= 8) return;
    const cx = w / 2;
    const cy = h / 2;
    const angleAt = (i: number): number => -Math.PI / 2 + (Math.PI * 2 * i) / n;
    const stagger = this.staggerMs();
    const placer = this.values ? new LabelPlacer({ x: 2, y: 2, w: w - 4, h: h - 4 }) : null;

    /* 网格环与轴线 */
    const grid = svgEl('g', { class: 'radar-grid' });
    ringTicks.forEach((tick, ti) => {
      const rr = (R * tick) / scopeMax;
      const pts: Pt[] = [];
      for (let i = 0; i < n; i++) pts.push(polarPoint(cx, cy, rr, angleAt(i)));
      grid.appendChild(
        svgEl('path', {
          d: polygonPath(pts),
          class: ti === ringTicks.length - 1 ? 'radar-ring outer' : 'radar-ring',
        }),
      );
    });
    for (let i = 0; i < n; i++) {
      const p = polarPoint(cx, cy, R, angleAt(i));
      grid.appendChild(svgEl('line', { class: 'radar-spoke', x1: cx, y1: cy, x2: p.x, y2: p.y }));
    }
    svg.appendChild(grid);

    /* 轴标签与刻度（先建节点并预留避让盒，绘制顺序放在数据系列之后，避免被面积覆盖） */
    const axes = svgEl('g', { class: 'axes' });
    for (const tick of ringTicks) {
      const rr = (R * tick) / scopeMax;
      const p = polarPoint(cx, cy, rr, -Math.PI / 2);
      const content = formatTick(tick);
      const text = svgEl('text', { class: 'radar-tick', x: p.x + 4, y: p.y + 3, 'text-anchor': 'start' });
      text.textContent = content;
      axes.appendChild(text);
      if (placer) placer.tryPlace(content, p.x + 4, p.y + 3, 'start', 10);
    }
    for (let i = 0; i < n; i++) {
      const angle = angleAt(i);
      const pos = polarPoint(cx, cy, R + 14, angle);
      const dx = Math.cos(angle);
      const anchor = dx > 0.25 ? 'start' : dx < -0.25 ? 'end' : 'middle';
      const ly = pos.y + 4;
      const text = svgEl('text', {
        class: 'axis-text radar-axis-label',
        x: pos.x,
        y: ly,
        'text-anchor': anchor,
      });
      text.textContent = axisLabels[i];
      axes.appendChild(text);
      if (placer) placer.tryPlace(axisLabels[i], pos.x, ly, anchor, 11);
    }

    /* 数据系列 */
    const labelsG = this.values ? svgEl('g', { class: 'labels-layer' }) : null;
    const seriesGroups: SVGGElement[] = [];
    const vertices: RadarVertex[] = [];
    const pulsePoints: Array<{ x: number; y: number; color?: string }> = [];

    series.forEach((s, si) => {
      const color = resolveColor(s.color, si);
      const seriesName = this.__seriesName(s, si, series.length);
      const pts: Pt[] = [];
      const axisData: Array<{ v: number | null; x: number; y: number; r: number; angle: number }> = [];
      for (let i = 0; i < n; i++) {
        const raw = finiteOrNull(s.data[i]);
        const ratio = raw === null ? 0 : Math.max(0, Math.min(1, raw / scopeMax));
        const r = R * ratio;
        const angle = angleAt(i);
        const p = polarPoint(cx, cy, r, angle);
        pts.push(p);
        axisData.push({ v: raw, x: p.x, y: p.y, r, angle });
      }
      const g = svgEl('g', { class: 'radar-series', 'data-series': si });
      const d = polygonPath(pts);
      if (this.area) {
        const area = svgEl('path', {
          d,
          part: 'area',
          class: animate ? 'chart-radar anim-fade' : 'chart-radar',
          'data-series': si,
        });
        area.style.fill = color;
        area.style.fillOpacity = '0.18';
        area.style.stroke = color;
        area.style.strokeWidth = '2';
        area.style.strokeLinejoin = 'round';
        if (animate) area.style.animationDelay = `${Math.min(si * stagger, 200)}ms`;
        g.appendChild(area);
      }
      const line = svgEl('path', {
        d,
        part: 'line',
        class: animate ? 'chart-radar-line anim-fade' : 'chart-radar-line',
        'data-series': si,
        fill: 'none',
      });
      line.style.stroke = color;
      line.style.strokeWidth = '2';
      line.style.strokeLinejoin = 'round';
      if (animate) line.style.animationDelay = `${Math.min(si * stagger, 200)}ms`;
      g.appendChild(line);

      let best: RadarVertex | null = null;
      for (let i = 0; i < n; i++) {
        const ad = axisData[i];
        if (ad.v === null) continue;
        const dot = svgEl('circle', {
          cx: ad.x,
          cy: ad.y,
          r: 3,
          part: 'point',
          class: animate ? 'dot radar-point anim-fade' : 'dot radar-point',
          'data-series': si,
          'data-axis': i,
        });
        dot.style.fill = color;
        if (animate) dot.style.animationDelay = `${Math.min((si * n + i) * stagger, 240)}ms`;
        g.appendChild(dot);

        const vertex: RadarVertex = {
          seriesIndex: si,
          axisIndex: i,
          seriesName,
          axisLabel: axisLabels[i],
          value: ad.v,
          cx: ad.x,
          cy: ad.y,
          color,
        };
        vertices.push(vertex);
        if (!best || vertex.value > best.value) best = vertex;

        if (placer && labelsG) {
          const text = this.labelText(vertex.value, {
            index: i,
            label: axisLabels[i],
            seriesIndex: si,
            seriesName,
          });
          if (text) {
            const out = polarPoint(cx, cy, ad.r + 10, ad.angle);
            const dx = Math.cos(ad.angle);
            const anchor = dx > 0.3 ? 'start' : dx < -0.3 ? 'end' : 'middle';
            const ly = out.y + 4;
            if (placer.tryPlace(text, out.x, ly, anchor, 11)) {
              const delay = animate ? Math.min((si * n + i) * stagger, 240) : 0;
              labelsG.appendChild(createDataLabel(text, out.x, ly, { anchor, animate, delayMs: delay }));
            }
          }
        }
      }
      if (best) pulsePoints.push({ x: best.cx, y: best.cy, color: best.color });
      seriesGroups.push(g);
      svg.appendChild(g);
    });

    svg.appendChild(axes);
    if (labelsG && labelsG.childElementCount) svg.appendChild(labelsG);
    this.effectMeta = { pulsePoints };

    /* 悬停高亮层与命中层 */
    const hoverLayer = svgEl('g', { class: 'hover-layer' });
    hoverLayer.style.display = 'none';
    const hoverRing = svgEl('circle', { class: 'hover-ring', cx: 0, cy: 0, r: 6 });
    hoverLayer.appendChild(hoverRing);
    svg.appendChild(hoverLayer);
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', 'pointer-events': 'all' }));

    this.__hover = { width: w, height: h, vertices, seriesGroups, svg, hoverLayer, hoverRing };
  }

  protected bindInteraction(svg: SVGSVGElement): void {
    svg.addEventListener('pointermove', (e) => this.__onMove(e as PointerEvent));
    svg.addEventListener('pointerleave', () => this.__clearHover());
    svg.addEventListener('click', (e) => this.__onClick(e as MouseEvent));
  }

  private __pointAt(clientX: number, clientY: number): RadarVertex | null {
    const ctx = this.__hover;
    if (!ctx) return null;
    const rect = ctx.svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const px = ((clientX - rect.left) / rect.width) * ctx.width;
    const py = ((clientY - rect.top) / rect.height) * ctx.height;
    let best: RadarVertex | null = null;
    let bestD = Infinity;
    for (const v of ctx.vertices) {
      const d = Math.hypot(v.cx - px, v.cy - py);
      if (d <= 16 && d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private __title(v: RadarVertex): string {
    return v.axisLabel;
  }

  private __rows(v: RadarVertex): RadarTooltipRow[] {
    const rows: RadarTooltipRow[] = [];
    if (v.seriesName) rows.push({ label: '系列', value: v.seriesName });
    rows.push({
      color: v.color,
      label: '数值',
      value: this.labelText(
        v.value,
        { index: v.axisIndex, label: v.axisLabel, seriesIndex: v.seriesIndex, seriesName: v.seriesName },
        formatValue(v.value),
      ),
    });
    return rows;
  }

  private __applyActive(v: RadarVertex): void {
    const ctx = this.__hover;
    if (!ctx) return;
    ctx.hoverLayer.style.display = '';
    ctx.hoverRing.setAttribute('cx', String(v.cx));
    ctx.hoverRing.setAttribute('cy', String(v.cy));
    ctx.hoverRing.setAttribute('r', '6');
    ctx.hoverRing.style.stroke = v.color;
    ctx.seriesGroups.forEach((g, i) => g.classList.toggle('dim', i !== v.seriesIndex));
  }

  private __onMove(e: PointerEvent): void {
    const v = this.__pointAt(e.clientX, e.clientY);
    if (!v) {
      this.__clearHover();
      return;
    }
    this.__applyActive(v);
    this.showTooltip(e.clientX, e.clientY, this.__title(v), this.__rows(v));
  }

  protected override cycleLength(): number {
    return this.__hover ? this.__hover.vertices.length : 0;
  }

  protected override showCycle(index: number): void {
    const ctx = this.__hover;
    if (!ctx || index < 0 || index >= ctx.vertices.length) return;
    const v = ctx.vertices[index];
    this.__applyActive(v);
    this.showTooltipAt(v.cx, v.cy - 8, this.__title(v), this.__rows(v));
    ctx.hoverLayer.classList.remove('is-switch');
    void ctx.hoverLayer.getBoundingClientRect();
    ctx.hoverLayer.classList.add('is-switch');
  }

  protected override clearCycle(): void {
    this.__clearHover();
  }

  private __onClick(e: MouseEvent): void {
    const v = this.__pointAt(e.clientX, e.clientY);
    if (!v) return;
    const detail: ChartSelectDetail = {
      index: v.axisIndex,
      label: v.axisLabel,
      value: v.value,
      seriesIndex: v.seriesIndex,
      seriesName: v.seriesName || undefined,
      item: {
        label: v.axisLabel,
        value: v.value,
        axisIndex: v.axisIndex,
        seriesIndex: v.seriesIndex,
        seriesName: v.seriesName || undefined,
      },
    };
    this.emitEvent('x-select', detail);
  }

  private __clearHover(): void {
    if (this.__hover) {
      this.__hover.hoverLayer.style.display = 'none';
      for (const g of this.__hover.seriesGroups) g.classList.remove('dim');
    }
    this.hideTooltip();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-radar-chart': XRadarChart;
  }
}

export { XRadarChart };
export default define(XRadarChart);
