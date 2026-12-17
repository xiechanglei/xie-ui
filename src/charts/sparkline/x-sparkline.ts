/**
 * x-sparkline —— 迷你趋势图（无坐标轴 / 无图例 / 无浮层，适合塞进表格单元格与卡片）。
 *
 * 数据走 property：data（单系列简写）或 series（取首个系列）；支持 area 面积与 smooth 平滑。
 * 指针点击按横坐标吸附最近数据点并派发 x-select。
 */

import { define, type PropertyOptions } from '../../core/element.js';
import {
  XChartElement,
  type ChartColor,
  type ChartSelectDetail,
  type ChartSeries,
  addAreaGradient,
  finiteOrNull,
  nextChartId,
  normalizeSeries,
  resolveColor,
  seriesDisplayName,
  svgEl,
} from '../core/chart-base.js';
import { areaPath, linePath, type Pt } from '../core/path.js';
import '../../tokens/index.js';
import sparkStyles from './x-sparkline.css?inline';

interface SparkCtx {
  width: number;
  xs: number[];
  values: Array<number | null | undefined>;
  seriesName: string;
  svg: SVGSVGElement;
}

class XSparkline extends XChartElement {
  static tag = 'x-sparkline';

  static properties: Record<string, PropertyOptions> = {
    /** 高度（任意 CSS 长度或纯数字按 px）；缺省 56px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 开启面积渐变填充 */
    area: { type: 'Boolean', reflect: true, default: false },
    /** 单调三次平滑曲线（不过冲） */
    smooth: { type: 'Boolean', reflect: true, default: false },
    /** 指定线色（语义角色 / CSS 变量 / 任意 CSS 颜色）；缺省取 --_chart-1 */
    color: { type: 'String', reflect: true, default: '' },
    /** 动效总开关：关闭后入场 / 氛围全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow` / `pulse`，可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
    /** 轮播开关（迷你图不做轮播，保留以与基类属性一致）（反射） */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒（迷你图不做轮播）（反射） */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static dataProps = ['data', 'series'];

  static styles = [...XChartElement.styles, sparkStyles];

  declare height: string;
  declare label: string;
  declare area: boolean;
  declare smooth: boolean;
  declare color: ChartColor;
  declare animated: boolean;
  declare effects: 'flow' | 'pulse' | (string & {});
  declare cycle: boolean;
  declare cycleInterval: string;

  private __series: ChartSeries[] = [];
  private __ctx: SparkCtx | null = null;

  /** 单系列数据简写 */
  get data(): Array<number | null | undefined> {
    return this.__series[0]?.data ?? [];
  }
  set data(v: Array<number | null | undefined>) {
    this.__series = normalizeSeries(undefined, v);
    this.requestDataUpdate();
  }

  /** 系列数据（迷你图只绘制首个系列） */
  get series(): ChartSeries[] {
    return this.__series;
  }
  set series(v: ChartSeries[]) {
    this.__series = normalizeSeries(v);
    this.requestDataUpdate();
  }

  protected summary(): string {
    return '迷你趋势图';
  }

  protected drawChart(svg: SVGSVGElement, w: number, h: number, animate: boolean): void {
    this.__ctx = null;
    const series = this.__series.filter((s) => s && Array.isArray(s.data));
    const first = series[0];
    if (!first) {
      this.setEmpty(true, '');
      return;
    }
    const values = first.data;
    const n = values.length;
    if (n <= 0) {
      this.setEmpty(true, '');
      return;
    }
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < n; i++) {
      const v = finiteOrNull(values[i]);
      if (v === null) continue;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      this.setEmpty(true, '');
      return;
    }
    this.setEmpty(false, '');
    if (min === max) {
      const pad = Math.max(Math.abs(min) * 0.1, 1);
      min -= pad;
      max += pad;
    }

    const padX = 4;
    const padY = 4;
    const plotW = w - padX * 2;
    const plotH = h - padY * 2;
    if (plotW <= 0 || plotH <= 0) return;

    const xs: number[] = [];
    for (let i = 0; i < n; i++) {
      xs.push(n === 1 ? w / 2 : padX + (plotW * i) / (n - 1));
    }
    const span = max - min;
    const yAt = (v: number): number => padY + plotH * (1 - (v - min) / span);

    const color = resolveColor(this.color || first.color, 0);
    const segments: Pt[][] = [];
    let cur: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const v = finiteOrNull(values[i]);
      if (v === null) {
        if (cur.length) {
          segments.push(cur);
          cur = [];
        }
        continue;
      }
      cur.push({ x: xs[i], y: yAt(v) });
    }
    if (cur.length) segments.push(cur);

    const defs = svgEl('defs');
    if (this.area) svg.appendChild(defs);

    const baselineY = h - padY;
    const lastSeg = segments.length - 1;
    segments.forEach((seg, segIdx) => {
      if (seg.length >= 2) {
        if (this.area) {
          const gid = nextChartId('chart-spark-area');
          addAreaGradient(defs, gid, color, 0.22);
          svg.appendChild(
            svgEl('path', {
              d: areaPath(seg, baselineY, this.smooth),
              fill: `url(#${gid})`,
              part: 'area',
              class: animate ? 'chart-area anim-fade' : 'chart-area',
            }),
          );
        }
        const attrs: Record<string, string | number | undefined> = {
          d: linePath(seg, this.smooth),
          fill: 'none',
          'stroke-width': 1.75,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          part: 'line',
          class: animate ? 'chart-line anim-line' : 'chart-line',
        };
        if (animate) attrs.pathLength = 1;
        const path = svgEl('path', attrs);
        path.style.stroke = color;
        svg.appendChild(path);
      } else if (seg.length === 1 && segIdx !== lastSeg) {
        const pt = seg[0];
        const dot = svgEl('circle', { cx: pt.x, cy: pt.y, r: 2, part: 'dot', class: animate ? 'dot anim-fade' : 'dot' });
        dot.style.fill = color;
        svg.appendChild(dot);
      }
    });

    /* 末点强调 + pulse 效果锚点 */
    const lastSegPoints = segments[lastSeg];
    const pulsePoints: Array<{ x: number; y: number; color?: string }> = [];
    if (lastSegPoints && lastSegPoints.length) {
      const end = lastSegPoints[lastSegPoints.length - 1];
      const endDot = svgEl('circle', { cx: end.x, cy: end.y, r: 2.5, part: 'dot', class: animate ? 'dot anim-fade' : 'dot' });
      endDot.style.fill = color;
      svg.appendChild(endDot);
      pulsePoints.push({ x: end.x, y: end.y, color });
    }
    this.effectMeta = { pulsePoints };

    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: w, height: h, fill: 'none', 'pointer-events': 'all' }));
    this.__ctx = {
      width: w,
      xs,
      values,
      seriesName: seriesDisplayName(first, 0, 1),
      svg,
    };
  }

  protected bindInteraction(svg: SVGSVGElement): void {
    svg.addEventListener('click', (e) => this.__onClick(e as MouseEvent));
  }

  private __onClick(e: MouseEvent): void {
    const ctx = this.__ctx;
    if (!ctx) return;
    const rect = ctx.svg.getBoundingClientRect();
    if (!rect.width) return;
    const px = ((e.clientX - rect.left) / rect.width) * ctx.width;
    let idx = 0;
    let bestD = Infinity;
    for (let i = 0; i < ctx.xs.length; i++) {
      const d = Math.abs(ctx.xs[i] - px);
      if (d < bestD) {
        bestD = d;
        idx = i;
      }
    }
    const value = finiteOrNull(ctx.values[idx]);
    const label = String(idx + 1);
    const values = [{ seriesIndex: 0, seriesName: ctx.seriesName || undefined, value }];
    const detail: ChartSelectDetail = {
      index: idx,
      label,
      value,
      seriesIndex: 0,
      seriesName: ctx.seriesName || undefined,
      values,
      item: { label, values },
    };
    this.emitEvent('x-select', detail);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-sparkline': XSparkline;
  }
}

export { XSparkline };
export default define(XSparkline);
