/**
 * x-bar-chart —— 柱状图 / 条形图（分组 / 堆叠 / 横向，支持负值与网格、图例）。
 *
 * 数据走 property（数组不进 attribute）：
 *  - labels: string[]                             分类标签（竖向为横轴、横向为纵轴）
 *  - series: { name?, data, color? }[]            多系列
 *  - data: (number | null)[]                      单系列简写
 *
 * stacked 开启后同分类正负分别累加，仅最外层一段做圆角；horizontal 交换坐标轴，
 * 分类沿 y 轴、数值沿 x 轴。交互：指针移入高亮整组分类并浮层列出各系列数值；
 * 点击派发 x-select。
 */

import { define, type PropertyOptions } from '../../core/element.js';
import {
  XChartElement,
  type ChartLegendItem,
  type ChartSelectDetail,
  type ChartSeries,
  finiteOrNull,
  normalizeSeries,
  resolveColor,
  seriesDisplayName,
  svgEl,
} from '../core/chart-base.js';
import { LabelPlacer, createDataLabel, estimateTextWidth } from '../core/label.js';
import { barPath, barPathH } from '../core/path.js';
import { formatTick, niceScale, type NiceScale } from '../core/scale.js';
import '../../tokens/index.js';

interface BarHoverCtx {
  orientation: 'vertical' | 'horizontal';
  width: number;
  height: number;
  padL: number;
  padT: number;
  plotW: number;
  plotH: number;
  /** 竖向为分类带宽（沿 x）；横向为分类带宽（沿 y） */
  bandSize: number;
  stacked: boolean;
  labels: string[];
  series: ChartSeries[];
  colors: string[];
  /** 数值轴坐标：竖向为 y、横向为 x */
  axisAt: (v: number) => number;
  svg: SVGSVGElement;
  hoverLayer: SVGGElement;
  hoverBand: SVGRectElement;
}

class XBarChart extends XChartElement {
  static tag = 'x-bar-chart';

  static properties: Record<string, PropertyOptions> = {
    /** 图表高度（任意 CSS 长度或纯数字按 px）；缺省 240px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 堆叠模式（同分类多系列累加） */
    stacked: { type: 'Boolean', reflect: true, default: false },
    /** 横向条形模式：分类轴在 y、数值轴在 x（反射） */
    horizontal: { type: 'Boolean', reflect: true, default: false },
    /** 显示横向网格线 */
    grid: { type: 'Boolean', reflect: true, default: true },
    /** 显示图例（默认不显示；写 legend 属性或设 legend=true 才显示）（反射） */
    legend: { type: 'Boolean', reflect: true, default: false },
    /** 常驻显示数值标注：分组柱逐柱、堆叠柱显示整组总量（反射） */
    values: { type: 'Boolean', reflect: true, default: false },
    /** 动效总开关：关闭后入场 / 氛围 / 轮播全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow` / `pulse`，可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
    /** 自动轮播高亮分类并切换锤定提示（反射） */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒（反射） */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static dataProps = ['labels', 'series', 'data'];

  declare height: string;
  declare label: string;
  declare stacked: boolean;
  declare horizontal: boolean;
  declare grid: boolean;
  declare legend: boolean;
  declare values: boolean;

  private __labels: string[] = [];
  private __series: ChartSeries[] = [];
  private __hover: BarHoverCtx | null = null;

  /** 横轴分类标签 */
  get labels(): string[] {
    return this.__labels;
  }
  set labels(v: string[]) {
    this.__labels = Array.isArray(v) ? v.map((x) => (x === null || x === undefined ? '' : String(x))) : [];
    this.requestDataUpdate();
  }

  /** 多系列数据 */
  get series(): ChartSeries[] {
    return this.__series;
  }
  set series(v: ChartSeries[]) {
    this.__series = normalizeSeries(v);
    this.requestDataUpdate();
  }

  /** 单系列数据简写（等价于 series = [{ data }]） */
  get data(): Array<number | null | undefined> {
    return this.__series[0]?.data ?? [];
  }
  set data(v: Array<number | null | undefined>) {
    this.__series = normalizeSeries(undefined, v);
    this.requestDataUpdate();
  }

  protected summary(): string {
    return this.horizontal ? '条形图' : '柱状图';
  }

  protected legendItems(): ChartLegendItem[] {
    if (!this.legend) return [];
    const series = this.__series.filter((s) => s && Array.isArray(s.data));
    const count = series.length;
    if (!count) return [];
    const items: ChartLegendItem[] = [];
    series.forEach((s, i) => {
      const label = seriesDisplayName(s, i, count) || `系列 ${i + 1}`;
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
    const series = this.__series.filter((s) => s && Array.isArray(s.data));
    let n = this.__labels.length;
    for (const s of series) if (s.data.length > n) n = s.data.length;
    if (!series.length || n <= 0) {
      this.setEmpty(true);
      return;
    }

    let minRaw = 0;
    let maxRaw = 0;
    let hasValue = false;
    if (this.stacked) {
      for (let i = 0; i < n; i++) {
        let pos = 0;
        let neg = 0;
        for (const s of series) {
          const v = finiteOrNull(s.data[i]);
          if (v === null) continue;
          hasValue = true;
          if (v > 0) pos += v;
          else if (v < 0) neg += v;
        }
        if (pos > maxRaw) maxRaw = pos;
        if (neg < minRaw) minRaw = neg;
      }
    } else {
      for (const s of series) {
        for (let i = 0; i < n; i++) {
          const v = finiteOrNull(s.data[i]);
          if (v === null) continue;
          hasValue = true;
          if (v < minRaw) minRaw = v;
          if (v > maxRaw) maxRaw = v;
        }
      }
    }
    if (!hasValue) {
      this.setEmpty(true);
      return;
    }
    this.setEmpty(false);

    const scale = niceScale(minRaw, maxRaw, 4);
    const tickLabels = scale.ticks.map(formatTick);
    let maxTickLen = 1;
    for (const t of tickLabels) if (t.length > maxTickLen) maxTickLen = t.length;
    if (this.horizontal) {
      this.__drawHorizontal(svg, w, h, animate, series, n, scale, tickLabels);
      return;
    }
    const padL = Math.min(Math.max(34, maxTickLen * 7 + 14), w * 0.35);
    const padR = this.values ? 20 : 14;
    const padT = this.values ? 24 : 10;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    if (plotW < 10 || plotH < 10) return;

    const labels = this.__buildLabels(n);
    const span = scale.max - scale.min || 1;
    const yAt = (v: number): number => padT + plotH * (1 - (v - scale.min) / span);
    const y0 = yAt(0);

    /* 坐标轴与网格 */
    const axes = svgEl('g', { class: 'axes' });
    if (this.grid) {
      for (const t of scale.ticks) {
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
    }
    scale.ticks.forEach((t, i) => {
      const text = svgEl('text', { class: 'axis-text', x: padL - 8, y: yAt(t) + 4, 'text-anchor': 'end' });
      text.textContent = tickLabels[i];
      axes.appendChild(text);
    });
    const bandW = plotW / n;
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
    const sCount = series.length;
    const groupW = Math.max(2, Math.min(bandW * 0.66, 56));
    const gap = sCount > 1 ? Math.min(3, groupW * 0.06) : 0;
    const barW = this.stacked ? groupW : Math.max(1, (groupW - gap * (sCount - 1)) / sCount);
    const radius = Math.min(4, barW / 2);

    let lastPos: number[] | null = null;
    let lastNeg: number[] | null = null;
    if (this.stacked) {
      lastPos = new Array<number>(n).fill(-1);
      lastNeg = new Array<number>(n).fill(-1);
      for (let i = 0; i < n; i++) {
        for (let si = 0; si < sCount; si++) {
          const v = finiteOrNull(series[si].data[i]);
          if (v === null || v === 0) continue;
          if (v > 0) lastPos[i] = si;
          else lastNeg[i] = si;
        }
      }
    }

    const barsG = svgEl('g', { class: 'bars' });
    const stagger = this.staggerMs();
    const labelCandidates: Array<{ text: string; x: number; baseline: number; delay: number }> = [];
    let pulseBest: { x: number; y: number; color: string; value: number } | null = null;
    const pushTotalLabel = (i: number, value: number, baseline: number, x: number): void => {
      if (!this.values) return;
      const text = this.labelText(value, { index: i, label: labels[i] });
      if (!text) return;
      labelCandidates.push({ text, x, baseline, delay: animate ? Math.min(i * stagger, 240) : 0 });
    };
    for (let i = 0; i < n; i++) {
      const center = padL + (i + 0.5) * bandW;
      const groupLeft = center - groupW / 2;
      if (this.stacked) {
        let posBase = 0;
        let negBase = 0;
        for (let si = 0; si < sCount; si++) {
          const v = finiteOrNull(series[si].data[i]);
          if (v === null || v === 0) continue;
          let yTop: number;
          let barH: number;
          let round: 'top' | 'bottom' | 'none';
          let cls: string | undefined;
          if (v > 0) {
            const topV = posBase + v;
            const yT = yAt(topV);
            const yB = yAt(posBase);
            posBase = topV;
            yTop = yT;
            barH = yB - yT;
            round = lastPos && lastPos[i] === si ? 'top' : 'none';
            cls = animate ? 'anim-bar' : undefined;
            if (!pulseBest || topV > pulseBest.value) {
              pulseBest = { x: groupLeft + barW / 2, y: yT, color: colors[si], value: topV };
            }
          } else {
            const bottomV = negBase + v;
            const yT = yAt(negBase);
            const yB = yAt(bottomV);
            negBase = bottomV;
            yTop = yT;
            barH = yB - yT;
            round = lastNeg && lastNeg[i] === si ? 'bottom' : 'none';
            cls = animate ? 'anim-fade' : undefined;
          }
          if (barH <= 0) continue;
          const path = svgEl('path', {
            d: barPath(groupLeft, yTop, barW, barH, radius, round),
            part: 'bar',
            class: cls ? `chart-bar ${cls}` : 'chart-bar',
          });
          path.style.fill = colors[si];
          if (animate) path.style.animationDelay = `${Math.min(i * stagger, 320)}ms`;
          barsG.appendChild(path);
        }
        if (posBase > 0) pushTotalLabel(i, posBase, Math.max(12, yAt(posBase) - 6), center);
        if (negBase < 0) pushTotalLabel(i, negBase, Math.min(h - 2, yAt(negBase) + 13), center);
      } else {
        for (let si = 0; si < sCount; si++) {
          const v = finiteOrNull(series[si].data[i]);
          if (v === null || v === 0) continue;
          const x = groupLeft + si * (barW + gap);
          const yV = yAt(v);
          const yTop = Math.min(yV, y0);
          const barH = Math.abs(yV - y0);
          if (barH <= 0) continue;
          const cls = animate ? (v > 0 ? 'anim-bar' : 'anim-fade') : undefined;
          const path = svgEl('path', {
            d: barPath(x, yTop, barW, barH, radius, v > 0 ? 'top' : 'bottom'),
            part: 'bar',
            class: cls ? `chart-bar ${cls}` : 'chart-bar',
          });
          path.style.fill = colors[si];
          if (animate) path.style.animationDelay = `${Math.min(i * stagger, 320)}ms`;
          barsG.appendChild(path);
          if (v > 0 && (!pulseBest || v > pulseBest.value)) {
            pulseBest = { x: x + barW / 2, y: yTop, color: colors[si], value: v };
          }
          if (this.values) {
            const seriesName = seriesDisplayName(series[si], si, sCount);
            const text = this.labelText(v, { index: i, label: labels[i], seriesIndex: si, seriesName });
            if (text) {
              const baseline = v > 0 ? Math.max(12, yTop - 6) : Math.min(h - 2, yTop + barH + 13);
              labelCandidates.push({
                text,
                x: x + barW / 2,
                baseline,
                delay: animate ? Math.min(i * stagger, 240) : 0,
              });
            }
          }
        }
      }
    }
    svg.appendChild(barsG);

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
    this.effectMeta = {
      pulsePoints: pulseBest ? [{ x: pulseBest.x, y: pulseBest.y, color: pulseBest.color }] : [],
    };

    /* hover 层与命中层 */
    const hoverLayer = svgEl('g', { class: 'hover-layer' });
    hoverLayer.style.display = 'none';
    const hoverBand = svgEl('rect', { class: 'hover-band', x: padL, y: padT, width: bandW, height: plotH });
    hoverLayer.appendChild(hoverBand);
    svg.appendChild(hoverLayer);
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', 'pointer-events': 'all' }));

    this.__hover = {
      orientation: 'vertical',
      width: w,
      height: h,
      padL,
      padT,
      plotW,
      plotH,
      bandSize: bandW,
      stacked: !!this.stacked,
      labels,
      series,
      colors,
      axisAt: yAt,
      svg,
      hoverLayer,
      hoverBand,
    };
  }

  private __drawHorizontal(
    svg: SVGSVGElement,
    w: number,
    h: number,
    animate: boolean,
    series: ChartSeries[],
    n: number,
    scale: NiceScale,
    tickLabels: string[],
  ): void {
    const stacked = this.stacked;
    const labels = this.__buildLabels(n);
    let maxCatW = 1;
    for (const l of labels) {
      const tw = estimateTextWidth(l, 11);
      if (tw > maxCatW) maxCatW = tw;
    }
    const padL = Math.min(Math.max(34, maxCatW + 14), w * 0.35);
    const padR = this.values ? 46 : 16;
    const padT = 12;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    if (plotW < 10 || plotH < 10) return;

    const span = scale.max - scale.min || 1;
    const axisAt = (v: number): number => padL + plotW * ((v - scale.min) / span);
    const x0 = axisAt(0);
    const bandH = plotH / n;

    /* 坐标轴与网格（竖向网格线 + 底部数值刻度 + 左侧分类标签） */
    const axes = svgEl('g', { class: 'axes' });
    if (this.grid) {
      for (const t of scale.ticks) {
        const x = axisAt(t);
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
    scale.ticks.forEach((t, i) => {
      const text = svgEl('text', {
        class: 'axis-text',
        x: axisAt(t),
        y: h - padB + 18,
        'text-anchor': 'middle',
      });
      text.textContent = tickLabels[i];
      axes.appendChild(text);
    });
    const maxCatLabels = Math.max(1, Math.floor(plotH / 22));
    const labelStep = Math.max(1, Math.ceil(n / maxCatLabels));
    for (let i = 0; i < n; i += labelStep) {
      const label = labels[i];
      if (!label) continue;
      const text = svgEl('text', {
        class: 'axis-text',
        x: padL - 8,
        y: padT + (i + 0.5) * bandH + 4,
        'text-anchor': 'end',
      });
      text.textContent = label;
      axes.appendChild(text);
    }
    svg.appendChild(axes);

    const colors = series.map((s, i) => resolveColor(s.color, i));
    const sCount = series.length;
    const groupH = Math.max(2, Math.min(bandH * 0.66, 40));
    const gap = sCount > 1 ? Math.min(3, groupH * 0.06) : 0;
    const barH = stacked ? groupH : Math.max(1, (groupH - gap * (sCount - 1)) / sCount);
    const radius = Math.min(4, barH / 2);

    let lastPos: number[] | null = null;
    let lastNeg: number[] | null = null;
    if (stacked) {
      lastPos = new Array<number>(n).fill(-1);
      lastNeg = new Array<number>(n).fill(-1);
      for (let i = 0; i < n; i++) {
        for (let si = 0; si < sCount; si++) {
          const v = finiteOrNull(series[si].data[i]);
          if (v === null || v === 0) continue;
          if (v > 0) lastPos[i] = si;
          else lastNeg[i] = si;
        }
      }
    }

    const barsG = svgEl('g', { class: 'bars' });
    const stagger = this.staggerMs();
    const labelCandidates: Array<{
      text: string;
      x: number;
      baseline: number;
      anchor: 'start' | 'middle' | 'end';
      delay: number;
    }> = [];
    let pulseBest: { x: number; y: number; color: string; value: number } | null = null;
    const pushTotalLabel = (i: number, value: number, baseline: number, x: number, anchor: 'start' | 'end'): void => {
      if (!this.values) return;
      const text = this.labelText(value, { index: i, label: labels[i] });
      if (!text) return;
      labelCandidates.push({ text, x, baseline, anchor, delay: animate ? Math.min(i * stagger, 240) : 0 });
    };
    for (let i = 0; i < n; i++) {
      const centerY = padT + (i + 0.5) * bandH;
      const groupTop = centerY - groupH / 2;
      if (stacked) {
        let posBase = 0;
        let negBase = 0;
        for (let si = 0; si < sCount; si++) {
          const v = finiteOrNull(series[si].data[i]);
          if (v === null || v === 0) continue;
          let x: number;
          let barW: number;
          let round: 'right' | 'left' | 'none';
          let cls: string | undefined;
          if (v > 0) {
            const topV = posBase + v;
            x = axisAt(posBase);
            barW = axisAt(topV) - x;
            posBase = topV;
            round = lastPos && lastPos[i] === si ? 'right' : 'none';
            cls = animate ? 'anim-bar-h' : undefined;
            if (!pulseBest || topV > pulseBest.value) {
              pulseBest = { x: axisAt(topV), y: centerY, color: colors[si], value: topV };
            }
          } else {
            const bottomV = negBase + v;
            x = axisAt(bottomV);
            barW = axisAt(negBase) - x;
            negBase = bottomV;
            round = lastNeg && lastNeg[i] === si ? 'left' : 'none';
            cls = animate ? 'anim-bar-h-neg' : undefined;
          }
          if (barW <= 0) continue;
          const path = svgEl('path', {
            d: barPathH(x, groupTop, barW, barH, radius, round),
            part: 'bar',
            class: cls ? `chart-bar chart-bar-h ${cls}` : 'chart-bar chart-bar-h',
          });
          path.style.fill = colors[si];
          if (animate) path.style.animationDelay = `${Math.min(i * stagger, 320)}ms`;
          barsG.appendChild(path);
        }
        if (posBase > 0) pushTotalLabel(i, posBase, centerY + 4, axisAt(posBase) + 6, 'start');
        if (negBase < 0) pushTotalLabel(i, negBase, centerY + 4, axisAt(negBase) - 6, 'end');
      } else {
        for (let si = 0; si < sCount; si++) {
          const v = finiteOrNull(series[si].data[i]);
          if (v === null || v === 0) continue;
          const y = groupTop + si * (barH + gap);
          const xV = axisAt(v);
          const xLeft = Math.min(xV, x0);
          const barW = Math.abs(xV - x0);
          if (barW <= 0) continue;
          const cls = animate ? (v > 0 ? 'anim-bar-h' : 'anim-bar-h-neg') : undefined;
          const path = svgEl('path', {
            d: barPathH(xLeft, y, barW, barH, radius, v > 0 ? 'right' : 'left'),
            part: 'bar',
            class: cls ? `chart-bar chart-bar-h ${cls}` : 'chart-bar chart-bar-h',
          });
          path.style.fill = colors[si];
          if (animate) path.style.animationDelay = `${Math.min(i * stagger, 320)}ms`;
          barsG.appendChild(path);
          if (v > 0 && (!pulseBest || v > pulseBest.value)) {
            pulseBest = { x: xV, y: y + barH / 2, color: colors[si], value: v };
          }
          if (this.values) {
            const seriesName = seriesDisplayName(series[si], si, sCount);
            const text = this.labelText(v, { index: i, label: labels[i], seriesIndex: si, seriesName });
            if (text) {
              const pos = v > 0;
              labelCandidates.push({
                text,
                x: pos ? xV + 6 : xV - 6,
                baseline: y + barH / 2 + 4,
                anchor: pos ? 'start' : 'end',
                delay: animate ? Math.min(i * stagger, 240) : 0,
              });
            }
          }
        }
      }
    }
    svg.appendChild(barsG);

    if (this.values && labelCandidates.length) {
      const placer = new LabelPlacer({ x: 2, y: 2, w: w - 4, h: h - 4 });
      const labelsG = svgEl('g', { class: 'labels-layer' });
      for (const c of labelCandidates) {
        if (!placer.tryPlace(c.text, c.x, c.baseline, c.anchor, 11)) continue;
        labelsG.appendChild(
          createDataLabel(c.text, c.x, c.baseline, { anchor: c.anchor, animate, delayMs: c.delay }),
        );
      }
      if (labelsG.childElementCount) svg.appendChild(labelsG);
    }
    this.effectMeta = {
      pulsePoints: pulseBest ? [{ x: pulseBest.x, y: pulseBest.y, color: pulseBest.color }] : [],
    };

    /* hover 层与命中层 */
    const hoverLayer = svgEl('g', { class: 'hover-layer' });
    hoverLayer.style.display = 'none';
    const hoverBand = svgEl('rect', { class: 'hover-band', x: padL, y: padT, width: plotW, height: bandH });
    hoverLayer.appendChild(hoverBand);
    svg.appendChild(hoverLayer);
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', 'pointer-events': 'all' }));

    this.__hover = {
      orientation: 'horizontal',
      width: w,
      height: h,
      padL,
      padT,
      plotW,
      plotH,
      bandSize: bandH,
      stacked,
      labels,
      series,
      colors,
      axisAt,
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

  private __indexAt(clientX: number, clientY: number): number {
    const ctx = this.__hover;
    if (!ctx) return -1;
    const rect = ctx.svg.getBoundingClientRect();
    if (ctx.orientation === 'horizontal') {
      if (!rect.height) return -1;
      const py = ((clientY - rect.top) / rect.height) * ctx.height;
      const raw = Math.floor((py - ctx.padT) / ctx.bandSize);
      return Math.max(0, Math.min(ctx.labels.length - 1, raw));
    }
    if (!rect.width) return -1;
    const px = ((clientX - rect.left) / rect.width) * ctx.width;
    const raw = Math.floor((px - ctx.padL) / ctx.bandSize);
    return Math.max(0, Math.min(ctx.labels.length - 1, raw));
  }

  private __rowsAt(ctx: BarHoverCtx, idx: number): Array<{ color: string; label: string; value: string }> {
    const count = ctx.series.length;
    return ctx.series.map((s, si) => {
      const seriesName = seriesDisplayName(s, si, count);
      const v = finiteOrNull(s.data[idx]);
      return {
        color: ctx.colors[si],
        label: seriesName || '数值',
        value: this.labelText(v, { index: idx, label: ctx.labels[idx] ?? '', seriesIndex: si, seriesName }),
      };
    });
  }

  private __applyActive(ctx: BarHoverCtx, idx: number): void {
    ctx.hoverLayer.style.display = '';
    if (ctx.orientation === 'horizontal') {
      ctx.hoverBand.setAttribute('y', String(ctx.padT + idx * ctx.bandSize));
    } else {
      ctx.hoverBand.setAttribute('x', String(ctx.padL + idx * ctx.bandSize));
    }
  }

  private __restartSwitch(el: Element): void {
    el.classList.remove('is-switch');
    void el.getBoundingClientRect();
    el.classList.add('is-switch');
  }

  private __onMove(e: PointerEvent): void {
    const ctx = this.__hover;
    const idx = this.__indexAt(e.clientX, e.clientY);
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
    const zero = ctx.axisAt(0);
    if (ctx.orientation === 'horizontal') {
      const centerY = ctx.padT + (index + 0.5) * ctx.bandSize;
      let tipX = zero;
      if (ctx.stacked) {
        let pos = 0;
        let neg = 0;
        for (const s of ctx.series) {
          const v = finiteOrNull(s.data[index]);
          if (v === null) continue;
          if (v > 0) pos += v;
          else if (v < 0) neg += v;
        }
        if (Math.abs(pos) >= Math.abs(neg)) tipX = ctx.axisAt(pos);
        else tipX = ctx.axisAt(neg);
      } else {
        let best = 0;
        for (const s of ctx.series) {
          const v = finiteOrNull(s.data[index]);
          if (v === null) continue;
          if (Math.abs(v) > Math.abs(best)) best = v;
        }
        tipX = ctx.axisAt(best);
      }
      this.showTooltipAt(tipX, centerY - 4, ctx.labels[index] ?? '', this.__rowsAt(ctx, index));
      this.__restartSwitch(ctx.hoverLayer);
      return;
    }
    let topY = zero;
    for (const s of ctx.series) {
      const v = finiteOrNull(s.data[index]);
      if (v === null) continue;
      topY = Math.min(topY, ctx.axisAt(v), zero);
    }
    const x = ctx.padL + (index + 0.5) * ctx.bandSize;
    this.showTooltipAt(x, topY - 4, ctx.labels[index] ?? '', this.__rowsAt(ctx, index));
    this.__restartSwitch(ctx.hoverLayer);
  }

  protected override clearCycle(): void {
    this.__clearHover();
  }

  private __onClick(e: MouseEvent): void {
    const ctx = this.__hover;
    const idx = this.__indexAt(e.clientX, e.clientY);
    if (!ctx || idx < 0) return;
    const count = ctx.series.length;
    const values = ctx.series.map((s, si) => {
      const name = seriesDisplayName(s, si, count);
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
    'x-bar-chart': XBarChart;
  }
}

export { XBarChart };
export default define(XBarChart);
