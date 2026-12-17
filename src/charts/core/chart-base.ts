/**
 * 图表核心基类 XChartElement。
 *
 * 所有 `x-*-chart` 共享：
 *  - 静态骨架（图例 / 绘图区 / SVG / 空态 / 中心插槽 / tooltip）；
 *  - ResizeObserver 按容器真实像素重绘（不用 viewBox 缩放文字）；
 *  - 首绘与数据变更后的轻量入场动画（reduced-motion 由 CSS 停用）；
 *  - tooltip 定位夹紧、图例同步、空态、aria-label；
 *  - 颜色只存 CSS 变量引用（主题 / 明暗切换零重绘）。
 *
 * 子类实现 drawChart 完成具体绘制，可挂钩 bindInteraction / legendItems / summary。
 * 数据类字段（labels / series / data / items）不进 attribute，走 property + requestDataUpdate()。
 */

import { XBaseElement, html, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import baseStyles from './chart-base.css?inline';
import './effects.js';
import { formatValue } from './scale.js';
import { getChartEffect, prefersReducedMotion, type ChartEffectName } from './motion.js';

/* -------------------------------------------------------------------------- */
/*                                    类型                                     */
/* -------------------------------------------------------------------------- */

export type ChartColorRole = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'default';
/** 语义角色提供自动补全，同时保留任意 CSS 变量 / 颜色值（string & {} 不吞掉字面量候选） */
export type ChartColor = ChartColorRole | (string & {});

export interface ChartSeries {
  name?: string;
  data: Array<number | null | undefined>;
  color?: ChartColor;
}

export interface ChartLegendItem {
  label: string;
  color: string;
}

export interface ChartTooltipRow {
  color?: string;
  label: string;
  value: string;
}

/** 数值标注/格式化上下文 */
export interface ChartLabelContext {
  index: number;
  label: string;
  seriesIndex?: number;
  seriesName?: string;
  percent?: number;
}

/** 数值文本格式化函数（property，不参与 attribute 反射） */
export type ChartValueFormatter = (value: number, ctx: ChartLabelContext) => string;

export interface ChartSelectValue {
  seriesIndex: number;
  seriesName?: string;
  value: number | null;
}

export interface ChartSelectDetail {
  index: number;
  label: string;
  value: number | null;
  seriesIndex?: number;
  seriesName?: string;
  values?: ChartSelectValue[];
  item?: Record<string, unknown>;
  percent?: number;
}

export interface PieItem {
  label: string;
  value: number;
  color?: ChartColor;
}

/* -------------------------------------------------------------------------- */
/*                                  颜色与数据                                  */
/* -------------------------------------------------------------------------- */

const ROLE_MAP: Record<ChartColorRole, string> = {
  primary: 'var(--xie-color-primary)',
  secondary: 'var(--xie-color-secondary)',
  success: 'var(--xie-color-success)',
  warning: 'var(--xie-color-warning)',
  danger: 'var(--xie-color-danger)',
  info: 'var(--xie-color-info)',
  default: 'var(--xie-color-fg)',
};

/** 颜色解析：语义角色 → 令牌变量；`--xxx` → var(--xxx)；其余 CSS 颜色透传；缺省按序号取 --_chart-N */
export function resolveColor(color: ChartColor | undefined, index = 0): string {
  if (color && Object.prototype.hasOwnProperty.call(ROLE_MAP, color)) {
    return ROLE_MAP[color as ChartColorRole];
  }
  if (color && color.startsWith('--')) return `var(${color})`;
  if (color) return color;
  return `var(--_chart-${(index % 6) + 1})`;
}

/** 归一化系列入参：单系列可用 data 简写；过滤非法项并拷贝数组，避免外部原地修改后图表不知情 */
export function normalizeSeries(
  series?: ChartSeries[] | null,
  data?: Array<number | null | undefined> | null,
): ChartSeries[] {
  if (Array.isArray(series) && series.length) {
    return series
      .filter((s) => s && Array.isArray(s.data))
      .map((s) => ({
        ...s,
        data: s.data.slice(),
      }));
  }
  if (Array.isArray(data)) return [{ data: data.slice() }];
  return [];
}

/** 系列展示名：显式 name 优先；多系列缺省「系列 N」；单系列无名返回空串（图例/提示里不制造噪声） */
export function seriesDisplayName(series: ChartSeries, index: number, count: number): string {
  const name = series.name?.trim();
  if (name) return name;
  return count > 1 ? `系列 ${index + 1}` : '';
}

export function finiteOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** 纯数字补单位（'240' → '240px'）；已带单位/变量原样透传；空值返回空串 */
export function numOrUnit(v: string | undefined | null, unit: string): string {
  if (!v) return '';
  return /^\d*\.?\d+$/.test(v) ? v + unit : v;
}

/* -------------------------------------------------------------------------- */
/*                                   SVG 工具                                   */
/* -------------------------------------------------------------------------- */

const SVG_NS = 'http://www.w3.org/2000/svg';

export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | number | undefined | null>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
  }
  return el;
}

let uid = 0;

/** 阴影内 DOM id 防撞（渐变等 defs 引用需要唯一 id） */
export function nextChartId(prefix = 'x-chart'): string {
  uid += 1;
  return `${prefix}-${uid}`;
}

/** 面积渐变：顶部系列色（淡）→ 底部透明。颜色以 CSS 变量写入 stop-style，主题切换即时联动 */
export function addAreaGradient(defs: SVGDefsElement, id: string, color: string, opacity = 0.24): void {
  const grad = svgEl('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
  const top = svgEl('stop', { offset: '0%', 'stop-opacity': opacity });
  top.style.stopColor = color;
  const bottom = svgEl('stop', { offset: '100%', 'stop-opacity': 0 });
  bottom.style.stopColor = color;
  grad.append(top, bottom);
  defs.appendChild(grad);
}

/* -------------------------------------------------------------------------- */
/*                                    基类                                     */
/* -------------------------------------------------------------------------- */

export abstract class XChartElement extends XBaseElement {
  /** 声明为 property-only 的数据字段名：构造时捕获升级前 expando 并回放 */
  static dataProps: string[] = [];

  static properties: Record<string, PropertyOptions> = {
    height: { type: 'String', default: '' },
    label: { type: 'String', default: '' },
    /** 动效总开关：关闭后入场 / 氛围 / 轮播全停 */
    animated: { type: 'Boolean', reflect: true, default: true },
    /** 氛围效果名单（空格分隔）：内置 flow / pulse，可注册扩展 */
    effects: { type: 'String', reflect: true, default: '' },
    /** 自动轮播高亮节点并切换锚定提示 */
    cycle: { type: 'Boolean', reflect: true, default: false },
    /** 轮播间隔毫秒 */
    cycleInterval: { type: 'String', reflect: true, default: '2400' },
  };

  static styles: (CSSStyleSheet | string)[] = [baseStyles];

  declare height: string;
  declare label: string;
  declare animated: boolean;
  declare effects: ChartEffectName | (string & {});
  declare cycle: boolean;
  declare cycleInterval: string;

  /** 数值格式化器：同时作用于常驻数值标注与 tooltip 数值（通过 property 赋值） */
  private __formatter?: ChartValueFormatter;

  /** 数值格式化器：同时作用于常驻数值标注与 tooltip 数值（通过 property 赋值） */
  get formatter(): ChartValueFormatter | undefined {
    return this.__formatter;
  }
  set formatter(fn: ChartValueFormatter | undefined) {
    this.__formatter = typeof fn === 'function' ? fn : undefined;
    this.requestUpdate();
  }

  /** 上次测量到的绘图区像素尺寸 */
  protected __width = 0;
  protected __height = 0;
  /** 本次绘制写入的几何信息，供 effects 工厂消费（重绘前清空） */
  protected effectMeta: Record<string, unknown> = {};
  /** 下一次重绘是否播放入场动画（首绘 / 数据变更置真，重绘后消费置假） */
  private __animate = false;
  private __ro: ResizeObserver | null = null;
  private __preData?: Record<string, unknown>;
  private __tooltipOpen = false;
  private __tooltipKey = '';
  private __effectCleanups: Array<() => void> = [];
  /* 轮播调度状态 */
  private __cycleTimer: number | null = null;
  private __cycleIndex = -1;
  private __pointerInside = false;
  private __inViewport = true;
  private __hostBound = false;
  private __io: IntersectionObserver | null = null;

  private __onHostEnter = (): void => {
    this.__pointerInside = true;
    this.__cancelCycleTimer();
  };
  private __onHostLeave = (): void => {
    this.__pointerInside = false;
    this.__resumeCycle(700);
  };
  private __onDocVisibility = (): void => {
    const hidden = typeof document !== 'undefined' && document.hidden;
    this.__pauseAmbient(hidden || !this.__inViewport);
    if (hidden || !this.__inViewport) this.__cancelCycleTimer();
    else this.__resumeCycle(450);
  };

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    const dataProps = (this.constructor as typeof XChartElement).dataProps;
    for (const p of dataProps) {
      if (Object.hasOwn(this, p)) {
        (this.__preData ??= {})[p] = (this as unknown as Record<string, unknown>)[p];
        delete (this as unknown as Record<string, unknown>)[p];
      }
    }
    if (Object.hasOwn(this, 'formatter')) {
      (this.__preData ??= {}).formatter = (this as unknown as Record<string, unknown>).formatter;
      delete (this as unknown as Record<string, unknown>).formatter;
    }
  }

  override connectedCallback(): void {
    const pre = this.__preData;
    if (pre) {
      this.__preData = undefined;
      for (const [k, v] of Object.entries(pre)) {
        (this as unknown as Record<string, unknown>)[k] = v;
      }
    }
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    this.__ro?.disconnect();
    this.__ro = null;
    this.__io?.disconnect();
    this.__io = null;
    this.__inViewport = true;
    this.__pointerInside = false;
    this.__cancelCycleTimer();
    this.clearCycle();
    this.__cleanupEffects();
    this.hideTooltip();
    if (this.__hostBound) {
      this.__hostBound = false;
      this.removeEventListener('pointerenter', this.__onHostEnter);
      this.removeEventListener('pointerleave', this.__onHostLeave);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.__onDocVisibility);
    }
    super.disconnectedCallback();
  }

  protected render(): TemplateResult {
    return html`<div class="base" part="base">
      <div class="legend" part="legend" hidden></div>
      <div class="plot" part="plot">
        <svg class="svg" part="svg" xmlns="http://www.w3.org/2000/svg"></svg>
        <div class="empty" part="empty" hidden>暂无数据</div>
        <div class="center" part="center" hidden><slot></slot></div>
      </div>
      <div class="tooltip" part="tooltip" hidden></div>
    </div>`;
  }

  protected firstUpdated(): void {
    const root = this.shadowRoot;
    if (!root) return;
    this.setAttribute('role', 'img');
    const svg = root.querySelector('.svg') as SVGSVGElement | null;
    const plot = root.querySelector('.plot') as HTMLElement | null;
    if (!svg || !plot) return;
    this.bindInteraction(svg);
    if (!this.__hostBound) {
      this.__hostBound = true;
      this.addEventListener('pointerenter', this.__onHostEnter);
      this.addEventListener('pointerleave', this.__onHostLeave);
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.__onDocVisibility);
    }
    if (typeof IntersectionObserver !== 'undefined' && !this.__io) {
      this.__io = new IntersectionObserver((entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        this.__inViewport = entry.isIntersecting;
        const hidden = typeof document !== 'undefined' && document.hidden;
        this.__pauseAmbient(!this.__inViewport || hidden);
        if (!this.__inViewport || hidden) this.__cancelCycleTimer();
        else this.__resumeCycle(450);
      });
      this.__io.observe(this);
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.__ro = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (!rect) return;
        this.__measure(rect.width, rect.height);
        this.__redraw();
      });
      this.__ro.observe(plot);
    }
    const rect = plot.getBoundingClientRect();
    this.__measure(rect.width, rect.height);
    this.__animate = true;
    this.__redraw();
  }

  protected updated(): void {
    this.__redraw();
  }

  /** 数据 setter 调用：标记需要播放一次入场动画并排队重绘 */
  protected requestDataUpdate(): void {
    this.__animate = true;
    this.requestUpdate();
  }

  private __measure(width: number, height: number): void {
    this.__width = Math.max(0, Math.round(width * 100) / 100);
    this.__height = Math.max(0, Math.round(height * 100) / 100);
  }

  private __redraw(): void {
    const root = this.shadowRoot;
    if (!root) return;
    this.__cancelCycleTimer();
    this.clearCycle();
    this.__cleanupEffects();
    this.__syncHeightVar();
    this.__syncAriaLabel();
    this.hideTooltip();
    let cycleDelay = 450;
    const svg = root.querySelector('.svg') as SVGSVGElement | null;
    if (svg && this.__width > 0 && this.__height > 0) {
      const animate = this.__animate && this.animated;
      this.__animate = false;
      cycleDelay = animate ? 650 : 450;
      svg.textContent = '';
      svg.setAttribute('viewBox', `0 0 ${this.__width} ${this.__height}`);
      svg.setAttribute('width', String(this.__width));
      svg.setAttribute('height', String(this.__height));
      this.effectMeta = {};
      this.drawChart(svg, this.__width, this.__height, animate);
      this.__applyEffects(svg);
      if (!this.__inViewport || (typeof document !== 'undefined' && document.hidden)) {
        this.__pauseAmbient(true);
      }
    }
    this.__syncLegend(root);
    this.__cycleIndex = -1;
    this.__resumeCycle(cycleDelay);
  }

  private __syncHeightVar(): void {
    const h = numOrUnit(this.height, 'px');
    if (h) this.style.setProperty('--_chart-height', h);
    else this.style.removeProperty('--_chart-height');
  }

  private __syncAriaLabel(): void {
    this.setAttribute('aria-label', this.label || this.summary());
  }

  private __syncLegend(root: ShadowRoot): void {
    const el = root.querySelector('.legend') as HTMLElement | null;
    if (!el) return;
    const items = this.legendItems();
    el.textContent = '';
    el.hidden = items.length === 0;
    if (!items.length) return;
    for (const item of items) {
      const wrap = document.createElement('span');
      wrap.className = 'legend-item';
      const dot = document.createElement('span');
      dot.className = 'legend-dot';
      dot.style.background = item.color;
      const label = document.createElement('span');
      label.textContent = item.label;
      wrap.append(dot, label);
      el.appendChild(wrap);
    }
  }

  /* ------------------------------- 子类挂钩 ------------------------------- */

  /** 子类核心绘制：清空后的 svg 内按真实像素尺寸 w×h 构建图元 */
  protected abstract drawChart(svg: SVGSVGElement, w: number, h: number, animate: boolean): void;

  /** 首次连接后绑定指针交互（svg 持久引用，重绘不清空其监听） */
  protected bindInteraction(_svg: SVGSVGElement): void {}

  /** 图例条目；空数组即隐藏图例 */
  protected legendItems(): ChartLegendItem[] {
    return [];
  }

  /** 无障碍摘要（未显式设置 label 时使用） */
  protected summary(): string {
    return '图表';
  }

  /** 轮播目标数量；<= 0 表示当前状态不参与轮播 */
  protected cycleLength(): number {
    return 0;
  }

  /** 轮播激活某一下标：由子类绘制高亮并显示锚定提示 */
  protected showCycle(_index: number): void {}

  /** 清除轮播高亮与提示 */
  protected clearCycle(): void {}

  /* ------------------------------- 子类工具 ------------------------------- */

  /** 控制空态：show=true 显示文案（text 为空则只留白隐藏 svg）；show=false 恢复 svg */
  protected setEmpty(show: boolean, text = '暂无数据'): void {
    const root = this.shadowRoot;
    if (!root) return;
    const el = root.querySelector('.empty') as HTMLElement | null;
    const svg = root.querySelector('.svg') as SVGElement | null;
    if (el) {
      el.hidden = !show || !text;
      el.textContent = text;
    }
    if (svg) svg.style.visibility = show ? 'hidden' : '';
  }

  /** 读取 --xie-chart-stagger（毫秒）；用于标注/数据点的错峰延迟 */
  protected staggerMs(): number {
    let raw = '';
    try {
      raw = getComputedStyle(this).getPropertyValue('--xie-chart-stagger').trim();
    } catch {
      raw = '';
    }
    if (!raw) return 16;
    const n = parseFloat(raw);
    if (!Number.isFinite(n)) return 16;
    if (raw.endsWith('ms')) return n;
    if (raw.endsWith('s')) return n * 1000;
    return n;
  }

  /** 统一数值文本：优先 formatter property，其次 fallback 或千分位 formatValue */
  protected labelText(value: number | null | undefined, ctx: ChartLabelContext, fallback?: string): string {
    if (this.__formatter && typeof this.__formatter === 'function' && typeof value === 'number' && Number.isFinite(value)) {
      const out = this.__formatter(value, ctx);
      return out === undefined || out === null ? '' : String(out);
    }
    return fallback ?? formatValue(value);
  }

  private __chartType(): string {
    const tag = (this.constructor as typeof XChartElement).tag || '';
    return tag.replace(/^x-/, '').replace(/-chart$/, '') || 'chart';
  }

  private __applyEffects(svg: SVGSVGElement): void {
    if (!this.animated || prefersReducedMotion()) return;
    const tokens = (this.effects || '')
      .split(/\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!tokens.length) return;
    const ctx = {
      svg,
      type: this.__chartType(),
      width: this.__width,
      height: this.__height,
      chart: this as unknown as HTMLElement,
      meta: this.effectMeta,
    };
    for (const name of tokens) {
      const factory = getChartEffect(name);
      if (!factory) continue;
      try {
        const ret = factory(ctx);
        if (typeof ret === 'function') {
          this.__effectCleanups.push(ret);
        } else if (ret && typeof ret === 'object' && typeof ret.destroy === 'function') {
          const handle = ret;
          this.__effectCleanups.push(() => handle.destroy?.());
        }
      } catch (err) {
        console.warn(`[xie-ui] chart effect "${name}" failed`, err);
      }
    }
  }

  private __cleanupEffects(): void {
    while (this.__effectCleanups.length) {
      const cleanup = this.__effectCleanups.pop();
      if (!cleanup) continue;
      try {
        cleanup();
      } catch {
        /* 清理失败不阻塞重绘 */
      }
    }
  }

  /** 页面不可见 / 滚出视口时暂停无限循环的氛围动画（保留入场等有限动画） */
  private __pauseAmbient(paused: boolean): void {
    const svg = this.shadowRoot?.querySelector('.svg') as SVGSVGElement | null;
    if (!svg || typeof svg.getAnimations !== 'function') return;
    let anims: Animation[] = [];
    try {
      anims = svg.getAnimations({ subtree: true });
    } catch {
      return;
    }
    for (const a of anims) {
      const effect = a.effect;
      const timing = effect && 'getTiming' in effect ? effect.getTiming() : null;
      if (!timing || timing.iterations !== Infinity) continue;
      try {
        if (paused) a.pause();
        else a.play();
      } catch {
        /* 忽略已失效动画 */
      }
    }
  }

  /* -------------------------------- 轮播调度 -------------------------------- */

  private __cycleIntervalMs(): number {
    const raw = Number(this.cycleInterval);
    if (!Number.isFinite(raw) || raw <= 0) return 2400;
    return Math.max(400, Math.min(60000, raw));
  }

  private __cycleEligible(): boolean {
    if (!this.isConnected || !this.animated || !this.cycle) return false;
    if (this.__pointerInside || !this.__inViewport) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    if (prefersReducedMotion()) return false;
    return this.cycleLength() > 0;
  }

  private __cancelCycleTimer(): void {
    if (this.__cycleTimer !== null) {
      window.clearTimeout(this.__cycleTimer);
      this.__cycleTimer = null;
    }
  }

  private __resumeCycle(delay: number): void {
    if (!this.__cycleEligible() || this.__cycleTimer !== null) return;
    this.__cycleTimer = window.setTimeout(() => {
      this.__cycleTimer = null;
      if (!this.__cycleEligible()) return;
      this.__cycleStep();
    }, Math.max(0, delay));
  }

  private __cycleStep(): void {
    const len = this.cycleLength();
    if (len <= 0) return;
    this.__cycleIndex = (this.__cycleIndex + 1) % len;
    this.showCycle(this.__cycleIndex);
    this.__cancelCycleTimer();
    this.__cycleTimer = window.setTimeout(() => {
      this.__cycleTimer = null;
      if (!this.__cycleEligible()) return;
      this.__cycleStep();
    }, this.__cycleIntervalMs());
  }

  protected showTooltip(clientX: number, clientY: number, title: string, rows: ChartTooltipRow[]): void {
    this.__positionTooltip(clientX, clientY, title, rows, 'pointer');
  }

  /** 以 SVG 坐标系中的锚点显示提示（轮播用）：优先放在锚点上方并夹紧在宿主内 */
  protected showTooltipAt(x: number, y: number, title: string, rows: ChartTooltipRow[]): void {
    const svg = this.shadowRoot?.querySelector('.svg') as SVGSVGElement | null;
    const host = this.getBoundingClientRect();
    let clientX: number;
    let clientY: number;
    if (svg) {
      const rect = svg.getBoundingClientRect();
      const w = this.__width || rect.width || 1;
      const h = this.__height || rect.height || 1;
      clientX = rect.left + (x / w) * (rect.width || w);
      clientY = rect.top + (y / h) * (rect.height || h);
    } else {
      clientX = host.left + x;
      clientY = host.top + y;
    }
    this.__positionTooltip(clientX, clientY, title, rows, 'anchor');
  }

  private __fillTooltip(tip: HTMLElement, title: string, rows: ChartTooltipRow[]): void {
    tip.textContent = '';
    if (title) {
      const titleEl = document.createElement('div');
      titleEl.className = 'tt-title';
      titleEl.textContent = title;
      tip.appendChild(titleEl);
    }
    for (const row of rows) {
      const rowEl = document.createElement('div');
      rowEl.className = 'tt-row';
      if (row.color) {
        const dot = document.createElement('span');
        dot.className = 'tt-dot';
        dot.style.background = row.color;
        rowEl.appendChild(dot);
      }
      const label = document.createElement('span');
      label.className = 'tt-label';
      label.textContent = row.label;
      rowEl.appendChild(label);
      const val = document.createElement('span');
      val.className = 'tt-value';
      val.textContent = row.value;
      rowEl.appendChild(val);
      tip.appendChild(rowEl);
    }
  }

  private __positionTooltip(
    clientX: number,
    clientY: number,
    title: string,
    rows: ChartTooltipRow[],
    mode: 'pointer' | 'anchor',
  ): void {
    const root = this.shadowRoot;
    if (!root) return;
    const tip = root.querySelector('.tooltip') as HTMLElement | null;
    if (!tip) return;
    const key = `${title}\u0001${rows.map((r) => `${r.label}\u0002${r.value}`).join('\u0001')}`;
    const wasOpen = this.__tooltipOpen && !tip.hidden;
    const changed = wasOpen && key !== this.__tooltipKey;
    this.__fillTooltip(tip, title, rows);
    tip.hidden = false;
    this.__tooltipOpen = true;
    tip.classList.remove('tt-switch');
    if (changed) {
      void tip.offsetWidth;
      tip.classList.add('tt-switch');
    }
    this.__tooltipKey = key;
    const host = this.getBoundingClientRect();
    const tipW = tip.offsetWidth;
    const tipH = tip.offsetHeight;
    const ax = clientX - host.left;
    const ay = clientY - host.top;
    let x: number;
    let y: number;
    if (mode === 'pointer') {
      x = ax + 14;
      y = ay + 14;
      if (x + tipW > host.width) x = ax - tipW - 14;
      if (y + tipH > host.height) y = ay - tipH - 14;
    } else {
      x = ax - tipW / 2;
      y = ay - tipH - 10;
      if (y < 0) y = ay + 12;
    }
    x = Math.max(0, Math.min(x, Math.max(0, host.width - tipW)));
    y = Math.max(0, Math.min(y, Math.max(0, host.height - tipH)));
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  }

  protected hideTooltip(): void {
    if (!this.__tooltipOpen) return;
    this.__tooltipOpen = false;
    const tip = this.shadowRoot?.querySelector('.tooltip') as HTMLElement | null;
    if (tip) {
      tip.hidden = true;
      tip.classList.remove('tt-switch');
    }
  }


  protected emitEvent<T>(name: string, detail: T): void {
    this.dispatchEvent(new CustomEvent<T>(name, { detail, bubbles: true, composed: true }));
  }
}
