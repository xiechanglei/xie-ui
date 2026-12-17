/**
 * x-line-chart —— 折线图（支持平滑 / 阶梯 / 面积 / 堆叠 / 数据点 / 网格 / 图例）。
 *
 * 数据走 property（数组不进 attribute）：
 *  - labels: string[]                             横轴分类标签
 *  - series: { name?, data, color? }[]            多系列（含 null 可断线）
 *  - data: (number | null)[]                      单系列简写
 *
 * 交互：指针移入绘图区按横坐标吸附最近分类，浮层列出各系列数值；点击派发 x-select。
 * 颜色缺省按系列序取 --_chart-1..6（跟随主题令牌，切换明暗零重绘）。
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
  addAreaGradient,
  nextChartId,
  svgEl,
} from '../core/chart-base.js';
import { LabelPlacer, createDataLabel } from '../core/label.js';
import { bandAreaPath, linePath, type Pt } from '../core/path.js';
import { formatTick, niceScale } from '../core/scale.js';
import '../../tokens/index.js';

interface LineHoverCtx {
  width: number;
  xs: number[];
  labels: string[];
  series: ChartSeries[];
  colors: string[];
  yAt: (v: number) => number;
  /** 各系列每个分类的绘制 y 坐标（堆叠时为累计顶部；null 为断点） */
  pointYs: Array<Array<number | null>>;
  padT: number;
  plotH: number;
  svg: SVGSVGElement;
  hoverLayer: SVGGElement;
  hoverLine: SVGLineElement;
  hoverDots: SVGCircleElement[];
}

class XLineChart extends XChartElement {
  static tag = 'x-line-chart';

  static properties: Record<string, PropertyOptions> = {
    /** 图表高度（任意 CSS 长度或纯数字按 px）；缺省 240px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 开启面积渐变填充 */
    area: { type: 'Boolean', reflect: true, default: false },
    /** 单调三次平滑曲线（不过冲） */
    smooth: { type: 'Boolean', reflect: true, default: false },
    /** 堆叠模式：同分类多系列按正负分别累加绘制（反射） */
    stacked: { type: 'Boolean', reflect: true, default: false },
    /** 阶梯线：水平-垂直步进（优先于 smooth）（反射） */
    step: { type: 'Boolean', reflect: true, default: false },
    /** 显示数据点 */
    dots: { type: 'Boolean', reflect: true, default: true },
    /** 显示横向网格线 */
    grid: { type: 'Boolean', reflect: true, default: true },
    /** 显示图例（默认不显示；写 legend 属性或设 legend=true 才显示）（反射） */
    legend: { type: 'Boolean', reflect: true, default: false },
    /** 常驻显示每个数据点的数值标注（反射） */
    values: { type: 'Boolean', reflect: true, default: false },
    /** 动效总开关：关闭后入场 / 氛围 / 轮播全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow` / `pulse`，可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
    /** 自动轮播高亮节点并切换锚定提示（反射） */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒（反射） */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static dataProps = ['labels', 'series', 'data'];

  declare height: string;
  declare label: string;
  declare area: boolean;
  declare smooth: boolean;
  declare stacked: boolean;
  declare step: boolean;
  declare dots: boolean;
  declare grid: boolean;
  declare legend: boolean;
  declare values: boolean;

  private __labels: string[] = [];
  private __series: ChartSeries[] = [];
  private __hover: LineHoverCtx | null = null;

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
    return '折线图';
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
    /* 逐分类正负分别累加（堆叠模式），得到各系列顶部值与基线值 */
    const stacked = this.stacked;
    const topVals: Array<Array<number | null>> = series.map(() => new Array<number | null>(n).fill(null));
    const baseVals: Array<Array<number | null>> = series.map(() => new Array<number | null>(n).fill(null));
    if (stacked) {
      for (let i = 0; i < n; i++) {
        let pos = 0;
        let neg = 0;
        for (let si = 0; si < series.length; si++) {
          const v = finiteOrNull(series[si].data[i]);
          if (v === null) continue;
          if (v >= 0) {
            baseVals[si][i] = pos;
            pos += v;
            topVals[si][i] = pos;
          } else {
            baseVals[si][i] = neg;
            neg += v;
            topVals[si][i] = neg;
          }
        }
      }
    } else {
      for (let si = 0; si < series.length; si++) {
        for (let i = 0; i < n; i++) {
          const v = finiteOrNull(series[si].data[i]);
          topVals[si][i] = v;
          baseVals[si][i] = v === null ? null : 0;
        }
      }
    }

    let minRaw = 0;
    let maxRaw = 0;
    let hasValue = false;
    for (const arr of topVals) {
      for (const v of arr) {
        if (v === null) continue;
        hasValue = true;
        if (v < minRaw) minRaw = v;
        if (v > maxRaw) maxRaw = v;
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
    const padL = Math.min(Math.max(34, maxTickLen * 7 + 14), w * 0.35);
    const padR = this.values ? 22 : 14;
    const padT = this.values ? 24 : 10;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    if (plotW < 10 || plotH < 10) return;

    const labels = this.__buildLabels(n);
    const inset = Math.min(4, plotW * 0.1);
    const xs: number[] = [];
    for (let i = 0; i < n; i++) {
      xs.push(n === 1 ? padL + plotW / 2 : padL + inset + (plotW - inset * 2) * (i / (n - 1)));
    }
    const span = scale.max - scale.min || 1;
    const yAt = (v: number): number => padT + plotH * (1 - (v - scale.min) / span);
    const pointYs: Array<Array<number | null>> = topVals.map((arr) =>
      arr.map((v) => (v === null ? null : yAt(v))),
    );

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
    const maxLabels = Math.max(1, Math.floor(plotW / 52));
    const step = Math.max(1, Math.ceil(n / maxLabels));
    for (let i = 0; i < n; i += step) {
      const label = labels[i];
      if (!label) continue;
      const text = svgEl('text', { class: 'axis-text', x: xs[i], y: h - padB + 18, 'text-anchor': 'middle' });
      text.textContent = label;
      axes.appendChild(text);
    }
    svg.appendChild(axes);

    const defs = svgEl('defs');
    if (this.area) svg.appendChild(defs);

    const colors = series.map((s, i) => resolveColor(s.color, i));
    const smooth = this.smooth;
    const stepMode = this.step;
    series.forEach((_s, si) => {
      const color = colors[si];
      const segments: Array<{ top: Pt[]; base: Pt[] }> = [];
      let cur: { top: Pt[]; base: Pt[] } = { top: [], base: [] };
      for (let i = 0; i < n; i++) {
        const topV = topVals[si][i];
        const baseV = baseVals[si][i];
        if (topV === null || baseV === null) {
          if (cur.top.length) {
            segments.push(cur);
            cur = { top: [], base: [] };
          }
          continue;
        }
        cur.top.push({ x: xs[i], y: yAt(topV) });
        cur.base.push({ x: xs[i], y: yAt(baseV) });
      }
      if (cur.top.length) segments.push(cur);

      const g = svgEl('g', { class: 'series' });
      if (this.area) {
        for (const seg of segments) {
          if (seg.top.length < 2) continue;
          const gid = nextChartId('chart-line-area');
          addAreaGradient(defs, gid, color, 0.24);
          g.appendChild(
            svgEl('path', {
              d: bandAreaPath(seg.top, seg.base, smooth, stepMode),
              fill: `url(#${gid})`,
              part: 'area',
              class: animate ? 'chart-area anim-fade' : 'chart-area',
            }),
          );
        }
      }
      for (const seg of segments) {
        if (seg.top.length >= 2) {
          const attrs: Record<string, string | number | undefined> = {
            d: linePath(seg.top, smooth, stepMode),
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
        } else if (seg.top.length === 1) {
          const pt = seg.top[0];
          const dot = svgEl('circle', {
            cx: pt.x,
            cy: pt.y,
            r: 2.5,
            part: 'dot',
            class: animate ? 'chart-dot dot anim-fade' : 'chart-dot dot',
          });
          dot.style.fill = color;
          g.appendChild(dot);
        }
      }
      if (this.dots) {
        for (let i = 0; i < n; i++) {
          const py = pointYs[si][i];
          if (py === null) continue;
          const dot = svgEl('circle', {
            cx: xs[i],
            cy: py,
            r: 3,
            part: 'dot',
            class: animate ? 'chart-dot dot anim-fade' : 'chart-dot dot',
          });
          dot.style.fill = color;
          if (animate) dot.style.animationDelay = `${Math.min(i * this.staggerMs(), 240)}ms`;
          g.appendChild(dot);
        }
      }
      svg.appendChild(g);
    });

    /* 常驻数值标注（统一避让：先到先得，冲突跳过） */
    if (this.values) {
      const placer = new LabelPlacer({ x: 2, y: 2, w: w - 4, h: h - 4 });
      const labelsG = svgEl('g', { class: 'labels-layer' });
      const stagger = this.staggerMs();
      for (let i = 0; i < n; i++) {
        for (let si = 0; si < series.length; si++) {
          const s = series[si];
          const v = finiteOrNull(s.data[i]);
          if (v === null) continue;
          const seriesName = seriesDisplayName(s, si, series.length);
          const text = this.labelText(v, { index: i, label: labels[i], seriesIndex: si, seriesName });
          if (!text) continue;
          const py = pointYs[si][i];
          if (py === null) continue;
          const ly = Math.max(12, py - 8);
          if (!placer.tryPlace(text, xs[i], ly, 'middle', 11)) continue;
          const delay = animate ? Math.min(i * stagger, 240) : 0;
          labelsG.appendChild(createDataLabel(text, xs[i], ly, { anchor: 'middle', animate, delayMs: delay }));
        }
      }
      if (labelsG.childElementCount) svg.appendChild(labelsG);
    }

    /* pulse 效果锚点：各序列最后一个有效点 */
    const pulsePoints: Array<{ x: number; y: number; color?: string }> = [];
    series.forEach((s, si) => {
      for (let i = n - 1; i >= 0; i--) {
        const v = finiteOrNull(s.data[i]);
        if (v === null) continue;
        const py = pointYs[si][i];
        if (py === null) continue;
        pulsePoints.push({ x: xs[i], y: py, color: colors[si] });
        break;
      }
    });
    this.effectMeta = { pulsePoints };

    /* hover 层与命中层 */
    const hoverLayer = svgEl('g', { class: 'hover-layer' });
    hoverLayer.style.display = 'none';
    const hoverLine = svgEl('line', { class: 'hover-line', y1: padT, y2: padT + plotH });
    hoverLayer.appendChild(hoverLine);
    const hoverDots: SVGCircleElement[] = [];
    for (let si = 0; si < series.length; si++) {
      const dot = svgEl('circle', { class: 'hover-dot', r: 4.5 });
      dot.style.fill = colors[si];
      dot.style.display = 'none';
      hoverDots.push(dot);
      hoverLayer.appendChild(dot);
    }
    svg.appendChild(hoverLayer);
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', 'pointer-events': 'all' }));

    this.__hover = { width: w, xs, labels, series, colors, yAt, pointYs, padT, plotH, svg, hoverLayer, hoverLine, hoverDots };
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
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < ctx.xs.length; i++) {
      const d = Math.abs(ctx.xs[i] - px);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  private __rowsAt(ctx: LineHoverCtx, idx: number): Array<{ color: string; label: string; value: string }> {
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

  private __applyActive(ctx: LineHoverCtx, idx: number): void {
    const x = ctx.xs[idx];
    ctx.hoverLayer.style.display = '';
    ctx.hoverLine.setAttribute('x1', String(x));
    ctx.hoverLine.setAttribute('x2', String(x));
    ctx.hoverDots.forEach((dot, si) => {
      const py = ctx.pointYs[si]?.[idx];
      if (py === null || py === undefined) {
        dot.style.display = 'none';
        return;
      }
      dot.style.display = '';
      dot.setAttribute('cx', String(x));
      dot.setAttribute('cy', String(py));
    });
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
    let anchorY = ctx.padT + ctx.plotH;
    let found = false;
    for (let si = 0; si < ctx.series.length; si++) {
      const y = ctx.pointYs[si]?.[index];
      if (y === null || y === undefined) continue;
      if (!found || y < anchorY) {
        anchorY = y;
        found = true;
      }
    }
    this.showTooltipAt(
      ctx.xs[index],
      (found ? anchorY : ctx.padT) - 4,
      ctx.labels[index] ?? '',
      this.__rowsAt(ctx, index),
    );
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
    'x-line-chart': XLineChart;
  }
}

export { XLineChart };
export default define(XLineChart);
