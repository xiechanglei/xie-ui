/**
 * x-pie-chart —— 饼图 / 圆环图 / 南丁格尔玫瑰图。
 *
 * 数据走 property：items（或 data 别名）= [{ label, value, color? }]，
 * value <= 0 或非有限的项自动忽略；总和 <= 0 进空态。
 * donut 开启镂空中心并支持默认插槽；rose 开启等角玫瑰图（半径按 sqrt(value/max) 映射）。
 *
 * 交互：悬停扇区高亮并浮层展示数值与占比，点击派发 x-select（含 index / label / value / percent / item）。
 */

import { define, type PropertyOptions } from '../../core/element.js';
import {
  XChartElement,
  type ChartLegendItem,
  type ChartSelectDetail,
  type PieItem,
  resolveColor,
  svgEl,
} from '../core/chart-base.js';
import {
  createDataLabel,
  estimateTextWidth,
  layoutPieCallouts,
  pieCalloutPath,
} from '../core/label.js';
import { slicePath } from '../core/path.js';
import { formatValue } from '../core/scale.js';
import '../../tokens/index.js';
import pieStyles from './x-pie-chart.css?inline';

interface PieSlice {
  /** 原始 items 下标（已过滤无效项） */
  origIndex: number;
  label: string;
  value: number;
  color: string;
  /** 占比 0–100，保留两位小数 */
  percent: number;
  /** 扇区中点角（弧度，用于呼出位置/引导线） */
  midAngle: number;
  /** 该扇区实际外半径（玫瑰图各扇区不同） */
  outerR: number;
}

class XPieChart extends XChartElement {
  static tag = 'x-pie-chart';

  static properties: Record<string, PropertyOptions> = {
    /** 图表高度（任意 CSS 长度或纯数字按 px）；缺省 240px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 圆环模式（中间镂空，可放默认插槽内容） */
    donut: { type: 'Boolean', reflect: true, default: false },
    /** 南丁格尔玫瑰图：等角扇区，半径按 √(value/max) 映射（反射） */
    rose: { type: 'Boolean', reflect: true, default: false },
    /** 显示图例（默认不显示；写 legend 属性或设 legend=true 才显示）（反射） */
    legend: { type: 'Boolean', reflect: true, default: false },
    /** 显示常驻数值标注：扇区向外引导线 + 名称/数值/占比（反射） */
    values: { type: 'Boolean', reflect: true, default: false },
    /** 动效总开关：关闭后入场 / 氛围 / 轮播全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow` / `pulse`，可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
    /** 自动轮播高亮扇区并切换锤定提示（反射） */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒（反射） */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static dataProps = ['items', 'data'];

  static styles = [...XChartElement.styles, pieStyles];

  declare height: string;
  declare label: string;
  declare donut: boolean;
  declare rose: boolean;
  declare legend: boolean;
  declare values: boolean;

  private __items: PieItem[] = [];
  private __slices: PieSlice[] = [];
  private __paths: SVGPathElement[] = [];
  private __legend: ChartLegendItem[] = [];
  private __hasData = false;
  private __centerPos: { x: number; y: number } | null = null;
  private __slicesGroup: SVGGElement | null = null;
  private __geom: { cx: number; cy: number; outerR: number } | null = null;

  /** 扇区数据 */
  get items(): PieItem[] {
    return this.__items;
  }
  set items(v: PieItem[]) {
    this.__items = Array.isArray(v)
      ? v.filter((it) => it && typeof it === 'object').map((it) => ({ ...it }))
      : [];
    this.requestDataUpdate();
  }

  /** items 别名（与 line/bar 的 data 命名习惯保持一致） */
  get data(): PieItem[] {
    return this.__items;
  }
  set data(v: PieItem[]) {
    this.items = v;
  }

  protected summary(): string {
    return this.rose ? '玫瑰图' : this.donut ? '圆环图' : '饼图';
  }

  protected legendItems(): ChartLegendItem[] {
    return this.legend ? this.__legend : [];
  }

  protected override firstUpdated(): void {
    super.firstUpdated();
    const slot = this.shadowRoot?.querySelector('slot');
    slot?.addEventListener('slotchange', () => this.__syncCenter());
    this.__syncCenter();
  }

  private __hasSlotContent(): boolean {
    const slot = this.shadowRoot?.querySelector('slot') as HTMLSlotElement | null;
    return !!slot && slot.assignedNodes({ flatten: false }).length > 0;
  }

  private __syncCenter(): void {
    const center = this.shadowRoot?.querySelector('.center') as HTMLElement | null;
    if (!center) return;
    const show = this.donut && this.__hasData && !!this.__centerPos && this.__hasSlotContent();
    center.hidden = !show;
    if (!show || !this.__centerPos) return;
    center.style.left = `${this.__centerPos.x}px`;
    center.style.top = `${this.__centerPos.y}px`;
  }

  protected drawChart(svg: SVGSVGElement, w: number, h: number, animate: boolean): void {
    this.__hasData = false;
    this.__centerPos = null;
    this.__slices = [];
    this.__paths = [];
    this.__legend = [];
    this.__slicesGroup = null;
    this.__geom = null;

    const items = this.__items;
    let total = 0;
    const valid: Array<{ it: PieItem; index: number }> = [];
    items.forEach((it, index) => {
      if (!it || typeof it !== 'object') return;
      const v = it.value;
      if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return;
      total += v;
      valid.push({ it, index });
    });
    if (!valid.length || total <= 0) {
      this.setEmpty(true);
      this.__syncCenter();
      return;
    }
    this.setEmpty(false);

    const stagger = this.staggerMs();
    const pre = valid.map(({ it, index }, fi) => {
      const label = it.label === undefined || it.label === null ? '' : String(it.label);
      const percent = Math.round((it.value / total) * 10000) / 100;
      const color = resolveColor(it.color, fi);
      const valueText = this.labelText(
        it.value,
        { index, label, seriesIndex: fi, percent },
        `${formatValue(it.value)} (${formatValue(percent)}%)`,
      );
      return { index, fi, label, value: it.value, color, percent, valueText };
    });

    const maxTextW = this.values
      ? Math.min(
          w * 0.34,
          pre.reduce(
            (m, p) => Math.max(m, estimateTextWidth(p.label || '未命名', 11), estimateTextWidth(p.valueText, 11)),
            0,
          ),
        )
      : 0;
    const availW = Math.max(28, w - (this.values ? 2 * (maxTextW + 30) : 20));
    const availH = Math.max(28, h - 20);
    const outerR = Math.max(10, Math.min(availW, availH) / 2);
    const cx = w / 2;
    const cy = h / 2;
    const innerR = this.donut ? outerR * 0.62 : 0;

    const g = svgEl('g', { class: 'slices' });
    const rose = this.rose;
    let roseMax = 0;
    if (rose) for (const p of pre) if (p.value > roseMax) roseMax = p.value;
    let angle = -Math.PI / 2;
    pre.forEach((p) => {
      const sweep = rose ? (Math.PI * 2) / pre.length : (p.value / total) * Math.PI * 2;
      const gap = pre.length > 1 ? Math.min(0.018, sweep * 0.15) : 0;
      const start = angle + gap / 2;
      const end = angle + sweep - gap / 2;
      angle += sweep;
      const sliceR = rose
        ? innerR + (outerR - innerR) * (0.42 + 0.58 * Math.sqrt(roseMax > 0 ? p.value / roseMax : 0))
        : outerR;
      const path = svgEl('path', {
        d: slicePath(cx, cy, sliceR, innerR, start, end),
        class: animate ? 'slice chart-slice anim-fade' : 'slice chart-slice',
        part: 'slice',
        'data-slice': p.fi,
      });
      path.style.fill = p.color;
      if (animate) path.style.animationDelay = `${Math.min(p.fi * stagger, 240)}ms`;
      g.appendChild(path);
      this.__paths.push(path);
      this.__slices.push({
        origIndex: p.index,
        label: p.label,
        value: p.value,
        color: p.color,
        percent: p.percent,
        midAngle: (start + end) / 2,
        outerR: sliceR,
      });
    });
    svg.appendChild(g);
    this.__slicesGroup = g;

    /* 外置引导线标注：两侧推挤避让 + 两行文字（名称 / 数值与占比） */
    if (this.values && pre.length) {
      const layouts = layoutPieCallouts({
        cx,
        cy,
        outerR,
        width: w,
        height: h,
        items: pre.map((p) => ({
          index: p.fi,
          midAngle: this.__slices[p.fi]?.midAngle ?? -Math.PI / 2,
          label: p.label,
          valueText: p.valueText,
          weight: p.value,
          color: p.color,
          outerR: this.__slices[p.fi]?.outerR,
        })),
      });
      const calloutsG = svgEl('g', { class: 'callouts' });
      for (const lo of layouts) {
        const color = lo.color ?? resolveColor(undefined, lo.index);
        const delay = animate ? Math.min(lo.index * stagger, 240) : 0;
        const cg = svgEl('g', { class: 'callout', 'data-callout': String(lo.index) });
        const line = svgEl('path', {
          d: pieCalloutPath(lo),
          class: animate ? 'leader-line anim-fade' : 'leader-line',
          part: 'leader',
        });
        if (animate) line.style.animationDelay = `${delay}ms`;
        line.style.stroke = color;
        const dot = svgEl('circle', {
          cx: lo.start.x,
          cy: lo.start.y,
          r: 2,
          class: animate ? 'leader-dot anim-fade' : 'leader-dot',
          part: 'leader',
        });
        if (animate) dot.style.animationDelay = `${delay}ms`;
        dot.style.fill = color;
        const nameEl = createDataLabel(lo.label, lo.textX, lo.labelY, {
          anchor: lo.anchor,
          className: 'data-label-name',
          animate,
          delayMs: delay,
        });
        const valueEl = createDataLabel(lo.valueText, lo.textX, lo.valueY, {
          anchor: lo.anchor,
          className: 'data-label-value',
          animate,
          delayMs: delay,
        });
        cg.append(line, dot, nameEl, valueEl);
        calloutsG.appendChild(cg);
      }
      if (calloutsG.childElementCount) svg.appendChild(calloutsG);
    }

    this.__legend = this.__slices.map((s) => ({ label: s.label || '未命名', color: s.color }));
    this.__hasData = true;
    this.__centerPos = this.donut ? { x: cx, y: cy } : null;
    this.__geom = { cx, cy, outerR };
    this.effectMeta = { pulsePoints: [] };
    this.__syncCenter();
  }

  protected bindInteraction(svg: SVGSVGElement): void {
    svg.addEventListener('pointermove', (e) => this.__onMove(e as PointerEvent));
    svg.addEventListener('pointerleave', () => this.__clearHover());
    svg.addEventListener('click', (e) => this.__onClick(e as MouseEvent));
  }

  private __sliceIndexAt(target: EventTarget | null): number {
    const el = target as Element | null;
    const attr = el && typeof el.getAttribute === 'function' ? el.getAttribute('data-slice') : null;
    if (attr === null || attr === '') return -1;
    const fi = Number(attr);
    return Number.isInteger(fi) && fi >= 0 && fi < this.__slices.length ? fi : -1;
  }

  private __highlight(fi: number): void {
    this.__paths.forEach((p, i) => p.classList.toggle('dim', fi >= 0 && i !== fi));
    this.__slicesGroup?.classList.toggle('is-dimmed', fi >= 0);
    const callouts = this.shadowRoot?.querySelectorAll('.callout');
    if (callouts) {
      callouts.forEach((el) => {
        const idx = Number(el.getAttribute('data-callout'));
        el.classList.toggle('dim', fi >= 0 && idx !== fi);
      });
    }
  }

  private __rows(slice: PieSlice): Array<{ color?: string; label: string; value: string }> {
    const fi = this.__slices.indexOf(slice);
    const valText = this.labelText(
      slice.value,
      { index: slice.origIndex, label: slice.label, seriesIndex: fi, percent: slice.percent },
      formatValue(slice.value),
    );
    return [
      { color: slice.color, label: '数值', value: valText },
      { label: '占比', value: `${formatValue(slice.percent)}%` },
    ];
  }

  private __onMove(e: PointerEvent): void {
    const fi = this.__sliceIndexAt(e.target);
    if (fi < 0) {
      this.__clearHover();
      return;
    }
    const slice = this.__slices[fi];
    if (!slice) return;
    this.__highlight(fi);
    this.showTooltip(e.clientX, e.clientY, slice.label || '未命名', this.__rows(slice));
  }

  protected override cycleLength(): number {
    return this.__slices.length;
  }

  protected override showCycle(index: number): void {
    const slice = this.__slices[index];
    const geom = this.__geom;
    if (!slice || !geom) return;
    this.__highlight(index);
    const r = slice.outerR || geom.outerR;
    const ax = geom.cx + Math.cos(slice.midAngle) * r * 0.95;
    const ay = geom.cy + Math.sin(slice.midAngle) * r * 0.95;
    this.showTooltipAt(ax, ay, slice.label || '未命名', this.__rows(slice));
  }

  protected override clearCycle(): void {
    this.__highlight(-1);
    this.hideTooltip();
  }

  private __onClick(e: MouseEvent): void {
    const fi = this.__sliceIndexAt(e.target);
    if (fi < 0) return;
    const slice = this.__slices[fi];
    if (!slice) return;
    const raw = this.__items[slice.origIndex];
    const detail: ChartSelectDetail = {
      index: slice.origIndex,
      label: slice.label,
      value: slice.value,
      percent: slice.percent,
      item: raw ? { ...raw } : { label: slice.label, value: slice.value },
    };
    this.emitEvent('x-select', detail);
  }

  private __clearHover(): void {
    this.__highlight(-1);
    this.hideTooltip();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-pie-chart': XPieChart;
  }
}

export { XPieChart };
export default define(XPieChart);
