/**
 * x-gauge-chart —— 仪表盘（240° 开口圆弧 / 阈值分段 / 刻度 / 中心数值）。
 *
 * 数据走属性与 property：
 *  - value / min / max：当前值与量程（反射）
 *  - unit / caption：数值后缀与中心名称（反射）
 *  - ranges：阈值分段 [{ to, color?, label? }]（property，数组不进 attribute）
 *
 * 交互：指针悬停弧段显示浮层（当前值 / 占比 / 区间），点击派发 x-select；
 * 中心默认绘制数值与名称，放入默认插槽内容时改由插槽接管中心区域。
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
import { arcPath, polarPoint } from '../core/path.js';
import { formatTick, formatValue } from '../core/scale.js';
import '../../tokens/index.js';

export interface GaugeRange {
  /** 区间上限（含），从量程下限起按数组顺序连续分段 */
  to: number;
  color?: ChartColor;
  label?: string;
}

interface GaugeState {
  width: number;
  height: number;
  cx: number;
  cy: number;
  arcR: number;
  arcW: number;
  start: number;
  sweep: number;
  value: number;
  min: number;
  max: number;
  percent: number;
  progressColor: string;
  activeRange: GaugeRange | null;
  valueText: string;
  svg: SVGSVGElement;
}

const START_ANGLE = (Math.PI * 5) / 6;
const SWEEP_ANGLE = (Math.PI * 4) / 3;

class XGaugeChart extends XChartElement {
  static tag = 'x-gauge-chart';

  static properties: Record<string, PropertyOptions> = {
    /** 图表高度（任意 CSS 长度或纯数字按 px）；缺省 240px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 当前值（反射） */
    value: { type: 'Number', reflect: true, default: 0 },
    /** 量程下限（反射） */
    min: { type: 'Number', reflect: true, default: 0 },
    /** 量程上限（反射） */
    max: { type: 'Number', reflect: true, default: 100 },
    /** 数值后缀单位（反射） */
    unit: { type: 'String', reflect: true, default: '' },
    /** 中心数值下方的名称（反射） */
    caption: { type: 'String', reflect: true, default: '' },
    /** 刻度数量（含两端，2–12）（反射） */
    ticks: { type: 'Number', reflect: true, default: 5 },
    /** 进度色（语义角色 / CSS 变量 / 任意 CSS 颜色）；配置 ranges 时由区间色优先（反射） */
    color: { type: 'String', reflect: true, default: '' },
    /** 动效总开关：关闭后入场 / 氛围全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow` / `pulse`，可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
  };

  static dataProps = ['ranges'];

  declare height: string;
  declare label: string;
  declare value: number;
  declare min: number;
  declare max: number;
  declare unit: string;
  declare caption: string;
  declare ticks: number;
  declare color: ChartColor;

  private __ranges: GaugeRange[] = [];
  private __hasData = false;
  private __centerPos: { x: number; y: number } | null = null;
  private __state: GaugeState | null = null;
  private __lastKey = '';

  /** 阈值分段（按 to 升序连续分段） */
  get ranges(): GaugeRange[] {
    return this.__ranges;
  }
  set ranges(v: GaugeRange[]) {
    this.__ranges = Array.isArray(v)
      ? v
          .filter((r) => r && typeof r === 'object' && Number.isFinite(Number(r.to)))
          .map((r) => ({ ...r, to: Number(r.to) }))
      : [];
    this.requestDataUpdate();
  }

  protected summary(): string {
    return this.caption || '仪表盘';
  }

  protected legendItems(): ChartLegendItem[] {
    return [];
  }

  protected override firstUpdated(): void {
    super.firstUpdated();
    this.__lastKey = this.__renderKey();
    const slot = this.shadowRoot?.querySelector('slot');
    slot?.addEventListener('slotchange', () => this.__syncCenter());
    this.__syncCenter();
  }

  private __renderKey(): string {
    return [this.value, this.min, this.max, this.unit, this.caption, this.ticks, this.color, this.height, JSON.stringify(this.__ranges)].join('|');
  }

  protected override updated(): void {
    const key = this.__renderKey();
    if (key !== this.__lastKey) {
      this.__lastKey = key;
      this.requestDataUpdate();
      return;
    }
    super.updated();
  }

  private __hasSlotContent(): boolean {
    const slot = this.shadowRoot?.querySelector('slot') as HTMLSlotElement | null;
    return !!slot && slot.assignedNodes({ flatten: false }).length > 0;
  }

  private __syncCenter(): void {
    const center = this.shadowRoot?.querySelector('.center') as HTMLElement | null;
    if (!center) return;
    const show = this.__hasData && !!this.__centerPos && this.__hasSlotContent();
    center.hidden = !show;
    if (!show || !this.__centerPos) return;
    center.style.left = `${this.__centerPos.x}px`;
    center.style.top = `${this.__centerPos.y}px`;
  }

  protected drawChart(svg: SVGSVGElement, w: number, h: number, animate: boolean): void {
    this.__hasData = false;
    this.__centerPos = null;
    this.__state = null;

    const min = Number(this.min);
    const max = Number(this.max);
    const value = Number(this.value);
    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min || !Number.isFinite(value)) {
      this.setEmpty(true);
      this.__syncCenter();
      return;
    }
    this.setEmpty(false);

    const start = START_ANGLE;
    const sweep = SWEEP_ANGLE;
    const cx = w / 2;
    const R = Math.max(24, Math.min((w - 28) / 2, (h - 18) / 1.6));
    const cy = 10 + R;
    const arcW = Math.max(8, Math.min(22, R * 0.16));
    const arcR = R - arcW / 2;
    const span = max - min;
    const clamped = Math.max(min, Math.min(max, value));
    const percent = Math.round(((clamped - min) / span) * 10000) / 100;
    const angleAt = (v: number): number => start + Math.max(0, Math.min(1, (v - min) / span)) * sweep;

    /* 区间分段与当前区间 */
    const ranges = this.__ranges;
    let activeRange: GaugeRange | null = null;
    let activeRangeIndex = -1;
    if (ranges.length) {
      for (let i = 0; i < ranges.length; i++) {
        if (value <= ranges[i].to) {
          activeRange = ranges[i];
          activeRangeIndex = i;
          break;
        }
      }
      if (!activeRange) {
        activeRange = ranges[ranges.length - 1];
        activeRangeIndex = ranges.length - 1;
      }
    }
    const progressColor =
      activeRange && activeRangeIndex >= 0
        ? resolveColor(activeRange.color, activeRangeIndex)
        : resolveColor(this.color, 0);

    /* 轨道 */
    svg.appendChild(
      svgEl('path', {
        class: 'gauge-track',
        part: 'track',
        d: arcPath(cx, cy, arcR, start, start + sweep),
        'stroke-width': arcW,
        fill: 'none',
        'stroke-linecap': 'round',
      }),
    );

    /* 阈值区间底弧 */
    if (ranges.length) {
      let prev = min;
      ranges.forEach((r, i) => {
        const to = Math.max(prev, Math.min(max, r.to));
        if (to <= prev) return;
        const p = svgEl('path', {
          class: 'gauge-range',
          part: 'range',
          d: arcPath(cx, cy, arcR, angleAt(prev), angleAt(to)),
          'stroke-width': arcW,
          fill: 'none',
          'stroke-linecap': 'butt',
        });
        p.style.stroke = resolveColor(r.color, i);
        svg.appendChild(p);
        prev = to;
      });
    }

    /* 刻度线与刻度文字 */
    const tickCount = Math.max(2, Math.min(12, Math.round(Number(this.ticks)) || 5));
    const ticksG = svgEl('g', { class: 'gauge-ticks' });
    const rOuter = arcR + arcW / 2;
    const rInner = arcR - arcW / 2;
    const showTickLabels = R >= 54;
    for (let i = 0; i < tickCount; i++) {
      const frac = i / (tickCount - 1);
      const angle = start + sweep * frac;
      const p1 = polarPoint(cx, cy, rOuter + 2, angle);
      const p2 = polarPoint(cx, cy, rOuter + 6, angle);
      ticksG.appendChild(
        svgEl('line', {
          class: 'gauge-tick',
          x1: p1.x,
          y1: p1.y,
          x2: p2.x,
          y2: p2.y,
        }),
      );
      if (!showTickLabels) continue;
      const labelR = rInner - 9;
      if (labelR < 12) continue;
      const lp = polarPoint(cx, cy, labelR, angle);
      const cos = Math.cos(angle);
      const anchor = cos > 0.35 ? 'start' : cos < -0.35 ? 'end' : 'middle';
      const text = svgEl('text', {
        class: 'gauge-tick-label',
        x: lp.x,
        y: lp.y + 3.5,
        'text-anchor': anchor,
      });
      text.textContent = formatTick(min + span * frac);
      ticksG.appendChild(text);
    }
    svg.appendChild(ticksG);

    /* 进度弧 */
    const endAngle = angleAt(clamped);
    const progressD = arcPath(cx, cy, arcR, start, endAngle);
    if (progressD) {
      const attrs: Record<string, string | number | undefined> = {
        class: animate ? 'chart-gauge anim-line' : 'chart-gauge',
        part: 'arc',
        d: progressD,
        'stroke-width': arcW,
        fill: 'none',
      };
      if (animate) attrs.pathLength = 1;
      const path = svgEl('path', attrs);
      path.style.stroke = progressColor;
      svg.appendChild(path);
    }

    /* 端点圆点 */
    const dotPos = polarPoint(cx, cy, arcR, endAngle);
    const dot = svgEl('circle', {
      class: animate ? 'gauge-dot anim-fade' : 'gauge-dot',
      part: 'arc',
      cx: dotPos.x,
      cy: dotPos.y,
      r: Math.max(4, Math.min(8, arcW * 0.42)),
    });
    dot.style.fill = progressColor;
    svg.appendChild(dot);

    const unit = this.unit || '';
    const caption = this.caption || '';
    const valueText = this.labelText(
      value,
      { index: 0, label: caption || '值', percent },
      `${formatValue(value)}${unit}`,
    );

    /* 中心数值与名称（有插槽内容时交给插槽） */
    const useSlot = this.__hasSlotContent();
    if (!useSlot) {
      const valueFont = Math.max(20, Math.min(40, R * 0.34));
      const valueY = cy + valueFont * 0.32;
      const valueEl = svgEl('text', {
        class: 'gauge-value',
        part: 'value-label',
        x: cx,
        y: valueY,
        'font-size': valueFont,
        'text-anchor': 'middle',
      });
      valueEl.textContent = valueText;
      svg.appendChild(valueEl);
      if (caption) {
        const captionEl = svgEl('text', {
          class: 'gauge-caption',
          x: cx,
          y: valueY + 20,
          'text-anchor': 'middle',
        });
        captionEl.textContent = caption;
        svg.appendChild(captionEl);
      }
    }

    /* 命中层（几何命中，透明覆盖全图） */
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', 'pointer-events': 'all' }));

    this.__state = {
      width: w,
      height: h,
      cx,
      cy,
      arcR,
      arcW,
      start,
      sweep,
      value,
      min,
      max,
      percent,
      progressColor,
      activeRange,
      valueText,
      svg,
    };
    this.effectMeta = {
      pulsePoints: [{ x: dotPos.x, y: dotPos.y, color: progressColor }],
    };
    this.__hasData = true;
    this.__centerPos = { x: cx, y: cy };
    this.__syncCenter();
  }

  protected bindInteraction(svg: SVGSVGElement): void {
    svg.addEventListener('pointermove', (e) => this.__onMove(e as PointerEvent));
    svg.addEventListener('pointerleave', () => this.hideTooltip());
    svg.addEventListener('click', (e) => this.__onClick(e as MouseEvent));
  }

  private __hit(clientX: number, clientY: number): GaugeState | null {
    const st = this.__state;
    if (!st) return null;
    const rect = st.svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const px = ((clientX - rect.left) / rect.width) * st.width;
    const py = ((clientY - rect.top) / rect.height) * st.height;
    const dx = px - st.cx;
    const dy = py - st.cy;
    const dist = Math.hypot(dx, dy);
    if (Math.abs(dist - st.arcR) > st.arcW / 2 + 8) return null;
    const ang = Math.atan2(dy, dx);
    const twoPi = Math.PI * 2;
    const s = (((ang - st.start) % twoPi) + twoPi) % twoPi;
    if (s > st.sweep) return null;
    return st;
  }

  private __title(): string {
    return this.caption || '仪表盘';
  }

  private __tooltipRows(st: GaugeState): ChartTooltipRow[] {
    const rows: ChartTooltipRow[] = [
      { color: st.progressColor, label: '当前值', value: st.valueText },
      { label: '占比', value: `${formatValue(st.percent)}%` },
    ];
    if (st.activeRange?.label) rows.push({ label: '区间', value: String(st.activeRange.label) });
    return rows;
  }

  private __onMove(e: PointerEvent): void {
    const st = this.__hit(e.clientX, e.clientY);
    if (!st) {
      this.hideTooltip();
      return;
    }
    this.showTooltip(e.clientX, e.clientY, this.__title(), this.__tooltipRows(st));
  }

  private __onClick(e: MouseEvent): void {
    const st = this.__hit(e.clientX, e.clientY);
    if (!st) return;
    const detail: ChartSelectDetail = {
      index: 0,
      label: this.__title(),
      value: st.value,
      percent: st.percent,
      item: {
        value: st.value,
        min: st.min,
        max: st.max,
        percent: st.percent,
      },
    };
    this.emitEvent('x-select', detail);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-gauge-chart': XGaugeChart;
  }
}

export { XGaugeChart };
export default define(XGaugeChart);
