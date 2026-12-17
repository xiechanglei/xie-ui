/**
 * x-funnel-chart —— 漏斗图（阶段转化，等高分带 + 连续梯形 + 中心标签）。
 *
 * 数据走 property：items（或 data 别名）= [{ label, value, color? }]，
 * value <= 0 或非有限的项自动忽略；无有效项进空态。
 * 阶段宽度按 value / max(value) 比例映射，每段梯形下沿与下一段上沿宽度衔接。
 *
 * 交互：悬停阶段高亮并浮层展示数值 / 占比（相对首阶段）/ 转化率（相对上一阶段），
 * 点击派发 x-select（含 index / label / value / percent / item）；cycle 逐阶段轮播。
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
import { createDataLabel } from '../core/label.js';
import { formatValue } from '../core/scale.js';
import '../../tokens/index.js';

export interface FunnelItem {
  label: string;
  value: number;
  color?: ChartColor;
}

interface FunnelStage {
  origIndex: number;
  index: number;
  label: string;
  value: number;
  color: string;
  /** 相对首阶段的占比 0–100 */
  percent: number;
  /** 相对上一阶段的转化率 0–100；首阶段为 null */
  conversion: number | null;
  cx: number;
  yTop: number;
  height: number;
  topW: number;
  bottomW: number;
}

interface FunnelTooltipRow {
  color?: string;
  label: string;
  value: string;
}

class XFunnelChart extends XChartElement {
  static tag = 'x-funnel-chart';

  static properties: Record<string, PropertyOptions> = {
    /** 图表高度（任意 CSS 长度或纯数字按 px）；缺省 240px */
    height: { type: 'String', default: '' },
    /** 无障碍名；缺省自动生成摘要 */
    label: { type: 'String', default: '' },
    /** 常驻显示阶段数值与占比（反射） */
    values: { type: 'Boolean', reflect: true, default: false },
    /** 动效总开关：关闭后入场 / 氛围 / 轮播全停（反射） */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 `flow`，可注册扩展（反射） */
    effects: { type: 'String', reflect: true, default: '' },
    /** 自动轮播高亮阶段并切换锚定提示（反射） */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒（反射） */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static dataProps = ['items', 'data'];

  declare height: string;
  declare label: string;
  declare values: boolean;
  /** 漏斗图仅内置 flow（其余图表另有 pulse），可扩展注册其他效果 */
  declare effects: 'flow' | (string & {});

  private __items: FunnelItem[] = [];
  private __stages: FunnelStage[] = [];
  private __stageGroups: SVGGElement[] = [];

  /** 阶段数据 */
  get items(): FunnelItem[] {
    return this.__items;
  }
  set items(v: FunnelItem[]) {
    this.__items = Array.isArray(v)
      ? v.filter((it) => it && typeof it === 'object').map((it) => ({ ...it }))
      : [];
    this.requestDataUpdate();
  }

  /** items 别名（与 line/bar 的 data 命名习惯保持一致） */
  get data(): FunnelItem[] {
    return this.__items;
  }
  set data(v: FunnelItem[]) {
    this.items = v;
  }

  protected summary(): string {
    return '漏斗图';
  }

  protected legendItems(): ChartLegendItem[] {
    return [];
  }

  protected drawChart(svg: SVGSVGElement, w: number, h: number, animate: boolean): void {
    this.__stages = [];
    this.__stageGroups = [];

    const items = this.__items;
    const valid: Array<{ it: FunnelItem; index: number }> = [];
    for (let index = 0; index < items.length; index++) {
      const it = items[index];
      if (!it || typeof it !== 'object') continue;
      const v = it.value;
      if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) continue;
      valid.push({ it, index });
    }
    if (!valid.length) {
      this.setEmpty(true);
      return;
    }
    this.setEmpty(false);

    const n = valid.length;
    const firstValue = valid[0].it.value;
    let maxVal = 0;
    for (const { it } of valid) if (it.value > maxVal) maxVal = it.value;
    const stagger = this.staggerMs();
    const pre = valid.map(({ it, index }, fi) => {
      const label = it.label === undefined || it.label === null ? '' : String(it.label);
      const percent = Math.round((it.value / firstValue) * 10000) / 100;
      const prev = fi > 0 ? valid[fi - 1].it.value : null;
      const conversion = prev && prev > 0 ? Math.round((it.value / prev) * 10000) / 100 : null;
      const color = resolveColor(it.color, fi);
      const valueText = this.labelText(
        it.value,
        { index, label, seriesIndex: fi, percent },
        `${formatValue(it.value)} (${formatValue(percent)}%)`,
      );
      return { index, fi, label, value: it.value, color, percent, conversion, valueText };
    });

    const padX = Math.min(24, w * 0.06);
    const padT = 8;
    const padB = 8;
    const plotW = w - padX * 2;
    const plotH = h - padT - padB;
    if (plotW < 10 || plotH < 10) return;

    const gap = n > 1 ? Math.min(4, plotH * 0.04) : 0;
    const stageH = (plotH - gap * (n - 1)) / n;
    const widths = pre.map((p) => Math.max(6, (plotW * p.value) / maxVal));
    const cx = w / 2;
    const g = svgEl('g', { class: 'funnel' });

    for (let i = 0; i < n; i++) {
      const p = pre[i];
      const yTop = padT + i * (stageH + gap);
      const topW = widths[i];
      const bottomW = i < n - 1 ? widths[i + 1] : widths[i];
      const yBot = yTop + stageH;
      const x1 = cx - topW / 2;
      const x2 = cx + topW / 2;
      const x3 = cx + bottomW / 2;
      const x4 = cx - bottomW / 2;
      const d =
        `M ${x1.toFixed(2)} ${yTop.toFixed(2)} ` +
        `L ${x2.toFixed(2)} ${yTop.toFixed(2)} ` +
        `L ${x3.toFixed(2)} ${yBot.toFixed(2)} ` +
        `L ${x4.toFixed(2)} ${yBot.toFixed(2)} Z`;

      const stageG = svgEl('g', { class: 'funnel-stage', 'data-stage': String(i) });
      const path = svgEl('path', {
        d,
        part: 'stage',
        class: animate ? 'chart-funnel anim-fade' : 'chart-funnel',
        'data-stage': String(i),
      });
      path.style.fill = p.color;
      if (animate) path.style.animationDelay = `${Math.min(i * stagger, 240)}ms`;
      stageG.appendChild(path);

      const centerY = yTop + stageH / 2;
      const delay = animate ? Math.min(i * stagger, 240) : 0;
      const name = p.label || `阶段 ${i + 1}`;
      if (this.values && stageH >= 34) {
        stageG.appendChild(
          createDataLabel(name, cx, centerY - 4, {
            anchor: 'middle',
            className: 'data-label-name',
            animate,
            delayMs: delay,
          }),
        );
        stageG.appendChild(
          createDataLabel(p.valueText, cx, centerY + 12, {
            anchor: 'middle',
            className: 'data-label-value',
            animate,
            delayMs: delay,
          }),
        );
      } else {
        const text = this.values ? `${name} · ${p.valueText}` : name;
        stageG.appendChild(createDataLabel(text, cx, centerY + 4, { anchor: 'middle', animate, delayMs: delay }));
      }

      g.appendChild(stageG);
      this.__stageGroups.push(stageG);
      this.__stages.push({
        origIndex: p.index,
        index: i,
        label: p.label,
        value: p.value,
        color: p.color,
        percent: p.percent,
        conversion: p.conversion,
        cx,
        yTop,
        height: stageH,
        topW,
        bottomW,
      });
    }
    svg.appendChild(g);
    this.effectMeta = { pulsePoints: [] };
  }

  protected bindInteraction(svg: SVGSVGElement): void {
    svg.addEventListener('pointermove', (e) => this.__onMove(e as PointerEvent));
    svg.addEventListener('pointerleave', () => this.__clearHover());
    svg.addEventListener('click', (e) => this.__onClick(e as MouseEvent));
  }

  private __stageIndexAt(target: EventTarget | null): number {
    const el = target as Element | null;
    if (!el || typeof el.closest !== 'function') return -1;
    const host = el.closest('[data-stage]');
    const attr = host ? host.getAttribute('data-stage') : null;
    if (attr === null || attr === '') return -1;
    const idx = Number(attr);
    return Number.isInteger(idx) && idx >= 0 && idx < this.__stages.length ? idx : -1;
  }

  private __highlight(fi: number, restart = false): void {
    this.__stageGroups.forEach((g, i) => {
      g.classList.toggle('dim', fi >= 0 && i !== fi);
      if (restart) g.classList.remove('is-switch');
    });
    if (restart && fi >= 0) {
      const active = this.__stageGroups[fi];
      if (active) {
        void active.getBoundingClientRect();
        active.classList.add('is-switch');
      }
    }
  }

  private __title(stage: FunnelStage): string {
    return stage.label || `阶段 ${stage.index + 1}`;
  }

  private __rows(stage: FunnelStage): FunnelTooltipRow[] {
    const valText = this.labelText(
      stage.value,
      { index: stage.origIndex, label: stage.label, seriesIndex: stage.index, percent: stage.percent },
      formatValue(stage.value),
    );
    const rows: FunnelTooltipRow[] = [
      { color: stage.color, label: '数值', value: valText },
      { label: '占比', value: `${formatValue(stage.percent)}%` },
    ];
    if (stage.conversion !== null) rows.push({ label: '转化率', value: `${formatValue(stage.conversion)}%` });
    return rows;
  }

  private __onMove(e: PointerEvent): void {
    const idx = this.__stageIndexAt(e.target);
    if (idx < 0) {
      this.__clearHover();
      return;
    }
    const stage = this.__stages[idx];
    if (!stage) return;
    this.__highlight(idx);
    this.showTooltip(e.clientX, e.clientY, this.__title(stage), this.__rows(stage));
  }

  protected override cycleLength(): number {
    return this.__stages.length;
  }

  protected override showCycle(index: number): void {
    const stage = this.__stages[index];
    if (!stage) return;
    this.__highlight(index, true);
    this.showTooltipAt(stage.cx, stage.yTop + 2, this.__title(stage), this.__rows(stage));
  }

  protected override clearCycle(): void {
    this.__highlight(-1);
    this.hideTooltip();
  }

  private __onClick(e: MouseEvent): void {
    const idx = this.__stageIndexAt(e.target);
    if (idx < 0) return;
    const stage = this.__stages[idx];
    if (!stage) return;
    const raw = this.__items[stage.origIndex];
    const detail: ChartSelectDetail = {
      index: stage.origIndex,
      label: stage.label,
      value: stage.value,
      percent: stage.percent,
      item: raw ? { ...raw } : { label: stage.label, value: stage.value },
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
    'x-funnel-chart': XFunnelChart;
  }
}

export { XFunnelChart };
export default define(XFunnelChart);
