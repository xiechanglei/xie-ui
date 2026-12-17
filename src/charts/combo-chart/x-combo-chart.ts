/**
 * x-combo-chart —— 柱线组合图（柱 + 折线混排，支持左右双数值轴）。
 *
 * 数据走 property（数组不进 attribute）：
 *  - labels: string[]                分类标签
 *  - series: ComboSeries[]           系列列表，每项 { name?, type?: 'bar'|'line', axis?: 'left'|'right', data, color?, smooth?, area? }
 *  - data: (number|null)[]           单柱系列简写（等价于 series = [{ type: 'bar', data }]）
 *
 * 左右轴各自按所辖系列计算 nice 刻度；若仅一侧有系列则借用对侧量程。
 * 交互：指针移入按横坐标吸附分类，浮层列出各系列数值；点击派发 x-select。
 */

import { define, type PropertyOptions } from '../../core/element.js';
import {
  XChartElement,
  type ChartColor,
  type ChartLegendItem,
  type ChartSelectDetail,
  type ChartTooltipRow,
  finiteOrNull,
  resolveColor,
  addAreaGradient,
  nextChartId,
  svgEl,
} from '../core/chart-base.js';
import { LabelPlacer, createDataLabel } from '../core/label.js';
import { areaPath, barPath, linePath, type Pt } from '../core/path.js';
import { formatTick, niceScale, type NiceScale } from '../core/scale.js';
import '../../tokens/index.js';

export type ComboSeriesType = 'bar' | 'line';
export type ComboAxis = 'left' | 'right';

export interface ComboSeries {
  name?: string;
  /** 系列类型：bar（柱）/ line（线），缺省 bar */
  type?: ComboSeriesType;
  /** 归属数值轴：left（左轴）/ right（右轴），缺省 left */
  axis?: ComboAxis;
  data: Array<number | null | undefined>;
  color?: ChartColor;
  /** 折线平滑（仅 line 生效） */
  smooth?: boolean;
  /** 折线下方面积渐变（仅 line 生效） */
  area?: boolean;
}

interface ComboHoverCtx {
  width: number;
  height: number;
  padL: number;
  padT: number;
  plotW: number;
  plotH: number;
  bandW: number;
  labels: string[];
  series: ComboSeries[];
  colors: string[];
  topYs: number[];
  svg: SVGSVGElement;
  hoverLayer: SVGGElement;
  hoverBand: SVGRectElement;
}

interface ComboLabelCandidate {
  text: string;
  x: number;
  baseline: number;
  delay: number;
}

function normalizeComboSeries(v: unknown): ComboSeries[] {
  if (!Array.isArray(v)) return [];
  const out: ComboSeries[] = [];
  for (const raw of v) {
    if (!raw || typeof raw !== 'object') continue;
    const s = raw as ComboSeries;
    if (!Array.isArray(s.data)) continue;
    out.push({
      ...s,
      type: s.type === 'line' ? 'line' : 'bar',
      axis: s.axis === 'right' ? 'right' : 'left',
      data: s.data.map((x) => finiteOrNull(x)),
    });
  }
  return out;
}

class XComboChart extends XChartElement {
  static tag = 'x-combo-chart';

  static properties: Record<string, PropertyOptions> = {
    /** 图表高度（任意 CSS 长度或纯数字按 px）；缺省 240px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 显示横向网格线（反射） */
    grid: { type: 'Boolean', reflect: true, default: true },
    /** 显示图例（默认不显示；写 legend 属性或设 legend=true 才显示，未命名系列回退「系列 N」）（反射） */
    legend: { type: 'Boolean', reflect: true, default: false },
    /** 常驻显示数值标注（反射） */
    values: { type: 'Boolean', reflect: true, default: false },
    /** 动效总开关：关闭后入场 / 氛围 / 轮播全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow` / `pulse`，可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
    /** 自动轮播高亮分类并切换锚定提示（反射） */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒（反射） */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static dataProps = ['labels', 'series', 'data'];

  declare height: string;
  declare label: string;
  declare grid: boolean;
  declare legend: boolean;
  declare values: boolean;

  private __labels: string[] = [];
  private __series: ComboSeries[] = [];
  private __hover: ComboHoverCtx | null = null;

  /** 横轴分类标签 */
  get labels(): string[] {
    return this.__labels;
  }
  set labels(v: string[]) {
    this.__labels = Array.isArray(v) ? v.map((x) => (x === null || x === undefined ? '' : String(x))) : [];
    this.requestDataUpdate();
  }

  /** 多系列数据（柱 / 线混合，可指定左右轴） */
  get series(): ComboSeries[] {
    return this.__series;
  }
  set series(v: ComboSeries[]) {
    this.__series = normalizeComboSeries(v);
    this.requestDataUpdate();
  }

  /** 单柱系列简写（等价于 series = [{ type: 'bar', data }]） */
  get data(): Array<number | null | undefined> {
    return this.__series[0]?.data ?? [];
  }
  set data(v: Array<number | null | undefined>) {
    this.__series = normalizeComboSeries([{ type: 'bar', axis: 'left', data: v }]);
    this.requestDataUpdate();
  }

  protected summary(): string {
    return '柱线组合图';
  }

  private __seriesName(s: ComboSeries, index: number, count: number): string {
    const name = s.name?.trim();
    if (name) return name;
    return count > 1 ? `系列 ${index + 1}` : '';
  }

  protected legendItems(): ChartLegendItem[] {
    if (!this.legend) return [];
    const series = this.__series;
    const count = series.length;
    if (!count) return [];
    const items: ChartLegendItem[] = [];
    series.forEach((s, i) => {
      const label = this.__seriesName(s, i, count) || `系列 ${i + 1}`;
      items.push({ label, color: resolveColor(s.color, i) });
    });
    return items;
  }

  private __buildLabels(n: number): string[] {
    const raw = this.__labels;
    const out: string[] = new Array(n);
    for (let i = 0; i < n; i++) {
      const l = raw[i];
      if (l !== undefined && l !== null && l !== '') out[i] = String(l);
      else out[i] = raw.length ? '' : String(i + 1);
    }
    return out;
  }

  protected drawChart(svg: SVGSVGElement, w: number, h: number, animate: boolean): void {
    this.__hover = null;
    const series = this.__series;
    let n = this.__labels.length;
    for (const s of series) if (s.data.length > n) n = s.data.length;
    if (!series.length || n <= 0) {
      this.setEmpty(true);
      return;
    }
    let hasValue = false;
    for (const s of series) {
      for (let i = 0; i < n; i++) {
        if (finiteOrNull(s.data[i]) !== null) {
          hasValue = true;
          break;
        }
      }
      if (hasValue) break;
    }
    if (!hasValue) {
      this.setEmpty(true);
      return;
    }
    this.setEmpty(false);

    const hasLeft = series.some((s) => s.axis !== 'right');
    const hasRight = series.some((s) => s.axis === 'right');
    const buildScale = (predicate: (s: ComboSeries) => boolean): NiceScale | null => {
      let minRaw = 0;
      let maxRaw = 0;
      let found = false;
      for (const s of series) {
        if (!predicate(s)) continue;
        found = true;
        for (let i = 0; i < n; i++) {
          const v = finiteOrNull(s.data[i]);
          if (v === null) continue;
          if (v < minRaw) minRaw = v;
          if (v > maxRaw) maxRaw = v;
        }
      }
      return found ? niceScale(minRaw, maxRaw, 4) : null;
    };
    const leftScale = buildScale((s) => s.axis !== 'right');
    const rightScale = buildScale((s) => s.axis === 'right');
    const gridScale = leftScale ?? rightScale ?? niceScale(0, 1, 4);

    const tickLabelTexts = (sc: NiceScale | null): string[] => (sc ? sc.ticks.map(formatTick) : []);
    const leftTickTexts = tickLabelTexts(leftScale);
    const rightTickTexts = tickLabelTexts(rightScale);
    const maxTextLen = (arr: string[]): number => arr.reduce((m, t) => Math.max(m, t.length), 1);
    const leftLen = maxTextLen(leftTickTexts);
    const rightLen = maxTextLen(rightTickTexts);

    const padL = hasLeft ? Math.min(Math.max(34, leftLen * 7 + 14), w * 0.35) : 14;
    const padR = hasRight
      ? Math.min(Math.max(34, rightLen * 7 + 14), w * 0.35)
      : this.values
        ? 20
        : 14;
    const padT = this.values ? 24 : 10;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    if (plotW < 10 || plotH < 10) return;

    const yAtScale = (sc: NiceScale, v: number): number =>
      padT + plotH * (1 - (v - sc.min) / (sc.max - sc.min || 1));
    const axisSelector: Array<(v: number) => number> = series.map((s) => {
      if (s.axis === 'right' && rightScale) return (v) => yAtScale(rightScale, v);
      if (s.axis !== 'right' && leftScale) return (v) => yAtScale(leftScale, v);
      const sc = (rightScale ?? leftScale)!;
      return (v) => yAtScale(sc, v);
    });

    const labels = this.__buildLabels(n);
    const bandW = plotW / n;

    /* 坐标轴与网格 */
    const axes = svgEl('g', { class: 'axes' });
    if (this.grid) {
      for (const t of gridScale.ticks) {
        const y = yAtScale(gridScale, t);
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
    }
    if (leftScale) {
      leftScale.ticks.forEach((t, i) => {
        const text = svgEl('text', {
          class: 'axis-text',
          x: padL - 8,
          y: yAtScale(leftScale, t) + 4,
          'text-anchor': 'end',
        });
        text.textContent = leftTickTexts[i];
        axes.appendChild(text);
      });
    }
    if (rightScale) {
      rightScale.ticks.forEach((t, i) => {
        const text = svgEl('text', {
          class: 'axis-text',
          x: w - padR + 8,
          y: yAtScale(rightScale, t) + 4,
          'text-anchor': 'start',
        });
        text.textContent = rightTickTexts[i];
        axes.appendChild(text);
      });
    }
    const maxLabels = Math.max(1, Math.floor(plotW / 56));
    const step = Math.max(1, Math.ceil(n / maxLabels));
    for (let i = 0; i < n; i += step) {
      const label = labels[i];
      if (!label) continue;
      const text = svgEl('text', {
        class: 'axis-text',
        x: padL + (i + 0.5) * bandW,
        y: h - padB + 18,
        'text-anchor': 'middle',
      });
      text.textContent = label;
      axes.appendChild(text);
    }
    svg.appendChild(axes);

    const colors = series.map((s, i) => resolveColor(s.color, i));
    const stagger = this.staggerMs();
    const labelCandidates: ComboLabelCandidate[] = [];
    const pulsePoints: Array<{ x: number; y: number; color?: string }> = [];

    /* 柱系列：同类柱分组并排（仅统计 type === 'bar'） */
    const barEntries = series
      .map((s, si) => ({ s, si }))
      .filter((e) => e.s.type !== 'line');
    const barCount = barEntries.length;
    const groupW = Math.max(2, Math.min(bandW * 0.66, 56));
    const barGap = barCount > 1 ? Math.min(3, groupW * 0.06) : 0;
    const barW = barCount > 0 ? Math.max(1, (groupW - barGap * (barCount - 1)) / barCount) : 0;
    const radius = Math.min(4, barW / 2);
    const barBest: Array<{ x: number; y: number; color: string; value: number } | null> =
      barEntries.map(() => null);

    if (barCount > 0) {
      const barsG = svgEl('g', { class: 'bars' });
      for (let i = 0; i < n; i++) {
        const center = padL + (i + 0.5) * bandW;
        const groupLeft = center - groupW / 2;
        for (let bi = 0; bi < barCount; bi++) {
          const { s, si } = barEntries[bi];
          const v = finiteOrNull(s.data[i]);
          if (v === null || v === 0) continue;
          const axisY = axisSelector[si];
          const y0 = axisY(0);
          const yV = axisY(v);
          const yTop = Math.min(yV, y0);
          const barH = Math.abs(yV - y0);
          if (barH <= 0) continue;
          const x = groupLeft + bi * (barW + barGap);
          const cls = animate ? (v > 0 ? 'anim-bar' : 'anim-fade') : undefined;
          const path = svgEl('path', {
            d: barPath(x, yTop, barW, barH, radius, v > 0 ? 'top' : 'bottom'),
            part: 'bar',
            class: cls ? `chart-bar ${cls}` : 'chart-bar',
          });
          path.style.fill = colors[si];
          if (animate) path.style.animationDelay = `${Math.min(i * stagger, 320)}ms`;
          barsG.appendChild(path);
          if (v > 0) {
            const best = barBest[bi];
            if (!best || v > best.value) {
              barBest[bi] = { x: x + barW / 2, y: yTop, color: colors[si], value: v };
            }
          }
          if (this.values) {
            const seriesName = this.__seriesName(s, si, series.length);
            const text = this.labelText(v, { index: i, label: labels[i], seriesIndex: si, seriesName });
            if (text) {
              labelCandidates.push({
                text,
                x: x + barW / 2,
                baseline: v > 0 ? Math.max(12, yTop - 6) : Math.min(h - 2, yTop + barH + 13),
                delay: animate ? Math.min(i * stagger, 240) : 0,
              });
            }
          }
        }
      }
      svg.appendChild(barsG);
    }
    for (const best of barBest) {
      if (best) pulsePoints.push({ x: best.x, y: best.y, color: best.color });
    }

    /* 线系列：面积 / 折线 / 数据点（null 处断线） */
    const lineEntries = series
      .map((s, si) => ({ s, si }))
      .filter((e) => e.s.type === 'line');
    if (lineEntries.length) {
      const defs = svgEl('defs');
      let defsUsed = false;
      lineEntries.forEach(({ s, si }) => {
        const color = colors[si];
        const axisY = axisSelector[si];
        const smooth = !!s.smooth;
        let gradId = '';
        if (s.area) {
          gradId = nextChartId('chart-combo-area');
          addAreaGradient(defs, gradId, color, 0.24);
          defsUsed = true;
        }
        const segments: Array<Array<Pt & { i: number; v: number }>> = [];
        let cur: Array<Pt & { i: number; v: number }> = [];
        for (let i = 0; i < n; i++) {
          const v = finiteOrNull(s.data[i]);
          if (v === null) {
            if (cur.length) {
              segments.push(cur);
              cur = [];
            }
            continue;
          }
          cur.push({ x: padL + (i + 0.5) * bandW, y: axisY(v), i, v });
        }
        if (cur.length) segments.push(cur);

        const g = svgEl('g', { class: 'series' });
        for (const seg of segments) {
          if (seg.length >= 2) {
            if (s.area && gradId) {
              g.appendChild(
                svgEl('path', {
                  d: areaPath(seg, axisY(0), smooth),
                  fill: `url(#${gradId})`,
                  part: 'area',
                  class: animate ? 'chart-area anim-fade' : 'chart-area',
                }),
              );
            }
            const attrs: Record<string, string | number | undefined> = {
              d: linePath(seg, smooth),
              fill: 'none',
              'stroke-width': 2,
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              part: 'line',
              class: animate ? 'chart-line anim-line' : 'chart-line',
            };
            if (animate) attrs.pathLength = 1;
            const path = svgEl('path', attrs);
            path.style.stroke = color;
            g.appendChild(path);
          }
        }
        const seriesName = this.__seriesName(s, si, series.length);
        let lastPoint: Pt | null = null;
        for (const seg of segments) {
          for (const pt of seg) {
            const dot = svgEl('circle', {
              cx: pt.x,
              cy: pt.y,
              r: 3,
              part: 'point',
              class: animate ? 'chart-dot dot anim-fade' : 'chart-dot dot',
            });
            dot.style.fill = color;
            if (animate) dot.style.animationDelay = `${Math.min(pt.i * stagger, 240)}ms`;
            g.appendChild(dot);
            lastPoint = { x: pt.x, y: pt.y };
            if (this.values) {
              const text = this.labelText(pt.v, {
                index: pt.i,
                label: labels[pt.i],
                seriesIndex: si,
                seriesName,
              });
              if (text) {
                labelCandidates.push({
                  text,
                  x: pt.x,
                  baseline: Math.max(12, pt.y - 8),
                  delay: animate ? Math.min(pt.i * stagger, 240) : 0,
                });
              }
            }
          }
        }
        if (lastPoint) pulsePoints.push({ x: lastPoint.x, y: lastPoint.y, color });
        svg.appendChild(g);
      });
      if (defsUsed) svg.appendChild(defs);
    }

    /* 常驻数值标注（统一避让） */
    if (this.values && labelCandidates.length) {
      const placer = new LabelPlacer({ x: 2, y: 2, w: w - 4, h: h - 4 });
      const labelsG = svgEl('g', { class: 'labels-layer' });
      for (const c of labelCandidates) {
        if (!placer.tryPlace(c.text, c.x, c.baseline, 'middle', 11)) continue;
        labelsG.appendChild(
          createDataLabel(c.text, c.x, c.baseline, { anchor: 'middle', animate, delayMs: c.delay }),
        );
      }
      if (labelsG.childElementCount) svg.appendChild(labelsG);
    }
    this.effectMeta = { pulsePoints };

    /* 各分类顶部 y（轮播提示锚点） */
    const topYs: number[] = [];
    for (let i = 0; i < n; i++) {
      let top = padT + plotH;
      series.forEach((s, si) => {
        const axisY = axisSelector[si];
        top = Math.min(top, axisY(0));
        const v = finiteOrNull(s.data[i]);
        if (v !== null) top = Math.min(top, axisY(v));
      });
      topYs.push(top);
    }

    /* hover 层与命中层 */
    const hoverLayer = svgEl('g', { class: 'hover-layer' });
    hoverLayer.style.display = 'none';
    const hoverBand = svgEl('rect', { class: 'hover-band', x: padL, y: padT, width: bandW, height: plotH });
    hoverLayer.appendChild(hoverBand);
    svg.appendChild(hoverLayer);
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', 'pointer-events': 'all' }));

    this.__hover = {
      width: w,
      height: h,
      padL,
      padT,
      plotW,
      plotH,
      bandW,
      labels,
      series,
      colors,
      topYs,
      svg,
      hoverLayer,
      hoverBand,
    };
  }

  protected bindInteraction(svg: SVGSVGElement): void {
    svg.addEventListener('pointermove', (e) => this.__onMove(e as PointerEvent));
    svg.addEventListener('pointerleave', () => this.__clearHover());
    svg.addEventListener('click', (e) => this.__onClick(e as MouseEvent));
  }

  private __indexAt(clientX: number): number {
    const ctx = this.__hover;
    if (!ctx) return -1;
    const rect = ctx.svg.getBoundingClientRect();
    if (!rect.width) return -1;
    const px = ((clientX - rect.left) / rect.width) * ctx.width;
    const raw = Math.floor((px - ctx.padL) / ctx.bandW);
    return Math.max(0, Math.min(ctx.labels.length - 1, raw));
  }

  private __rowsAt(ctx: ComboHoverCtx, idx: number): ChartTooltipRow[] {
    const count = ctx.series.length;
    return ctx.series.map((s, si) => {
      const seriesName = this.__seriesName(s, si, count);
      const v = finiteOrNull(s.data[idx]);
      return {
        color: ctx.colors[si],
        label: seriesName || '数值',
        value: this.labelText(v, { index: idx, label: ctx.labels[idx] ?? '', seriesIndex: si, seriesName }),
      };
    });
  }

  private __applyActive(ctx: ComboHoverCtx, idx: number): void {
    ctx.hoverLayer.style.display = '';
    ctx.hoverBand.setAttribute('x', String(ctx.padL + idx * ctx.bandW));
  }

  private __restartSwitch(el: Element): void {
    el.classList.remove('is-switch');
    void el.getBoundingClientRect();
    el.classList.add('is-switch');
  }

  private __onMove(e: PointerEvent): void {
    const ctx = this.__hover;
    const idx = this.__indexAt(e.clientX);
    if (!ctx || idx < 0) {
      this.__clearHover();
      return;
    }
    this.__applyActive(ctx, idx);
    this.showTooltip(e.clientX, e.clientY, ctx.labels[idx] ?? '', this.__rowsAt(ctx, idx));
  }

  protected override cycleLength(): number {
    return this.__hover ? this.__hover.labels.length : 0;
  }

  protected override showCycle(index: number): void {
    const ctx = this.__hover;
    if (!ctx || index < 0 || index >= ctx.labels.length) return;
    this.__applyActive(ctx, index);
    const x = ctx.padL + (index + 0.5) * ctx.bandW;
    this.showTooltipAt(x, ctx.topYs[index] - 4, ctx.labels[index] ?? '', this.__rowsAt(ctx, index));
    this.__restartSwitch(ctx.hoverLayer);
  }

  protected override clearCycle(): void {
    this.__clearHover();
  }

  private __onClick(e: MouseEvent): void {
    const ctx = this.__hover;
    const idx = this.__indexAt(e.clientX);
    if (!ctx || idx < 0) return;
    const count = ctx.series.length;
    const values = ctx.series.map((s, si) => {
      const name = this.__seriesName(s, si, count);
      return { seriesIndex: si, seriesName: name || undefined, value: finiteOrNull(s.data[idx]) };
    });
    const primary = values[0];
    const label = ctx.labels[idx] ?? '';
    const detail: ChartSelectDetail = {
      index: idx,
      label,
      value: primary ? primary.value : null,
      seriesIndex: 0,
      seriesName: primary?.seriesName,
      values,
      item: { label, values },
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
    'x-combo-chart': XComboChart;
  }
}

export { XComboChart };
export default define(XComboChart);
