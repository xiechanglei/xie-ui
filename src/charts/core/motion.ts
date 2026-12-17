/**
 * 图表动效核心：环境效果注册表 + 减动效探测。
 *
 * 内置效果（flow / pulse）与第三方扩展走同一套 registerChartEffect 注册机制：
 * 工厂收到本次绘制的 svg 与几何 meta，可创建附加图层/动画并返回清理函数，
 * 基类在重绘、断连或切换 effects 属性时统一回收。
 */

export interface ChartEffectContext {
  /** 本次重绘的 SVG 画布 */
  svg: SVGSVGElement;
  /** 图表类型标识：line / bar / pie / sparkline */
  type: string;
  /** 画布真实像素尺寸 */
  width: number;
  height: number;
  /** 宿主元素，便于读取属性/样式 */
  chart: HTMLElement;
  /** 子类在 drawChart 期间写入的几何信息（如 pulsePoints） */
  meta: Record<string, unknown>;
}

/** 内置氛围效果名（effects 属性按空格分隔可组合多个，也支持 registerChartEffect 扩展） */
export type ChartEffectName = 'flow' | 'pulse';

export type ChartEffectCleanup = () => void;

export interface ChartEffectHandle {
  destroy?: () => void;
}

export type ChartEffectFactory = (
  ctx: ChartEffectContext,
) => void | ChartEffectCleanup | ChartEffectHandle;

// 主入口与 charts 子包各自打包时各有一份模块实例，注册表挂在 globalThis 上共享
const REGISTRY_KEY = Symbol.for('xie-ui.chartEffects');
const globalRoot = globalThis as unknown as Record<symbol, Map<string, ChartEffectFactory> | undefined>;
const registry = (globalRoot[REGISTRY_KEY] ??= new Map<string, ChartEffectFactory>());

/** 注册/覆盖一个氛围效果；effects 属性按空格分隔的名单逐项解析 */
export function registerChartEffect(name: string, factory: ChartEffectFactory): void {
  const key = name.trim();
  if (!key) return;
  registry.set(key, factory);
}

/** 查询已注册效果（不存在返回 undefined） */
export function getChartEffect(name: string): ChartEffectFactory | undefined {
  return registry.get(name);
}

/** 系统是否偏好减少动态效果 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
