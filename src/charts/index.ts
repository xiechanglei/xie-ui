/**
 * xie-ui 图表子包入口（`@xie-work/xie-ui/charts`）。
 *
 * 与主入口使用方式一致：只做「注入令牌 + 注册全部图表组件」，一次引入全部加载、自包含零额外依赖。
 * 可单独引入（独立自包含产物 dist/charts/index.js），也可与 `@xie-work/xie-ui` 同时引入（令牌与已注册标签幂等）。
 * 类型经 `export type *` 聚合（编译期擦除，不产生运行时导出）。
 */
import '../tokens/index.js';
import { registerChartEffect, prefersReducedMotion } from './core/motion.js';
import './line-chart/index.js';
import './bar-chart/index.js';
import './pie-chart/index.js';
import './sparkline/index.js';
import './scatter-chart/index.js';
import './funnel-chart/index.js';
import './heatmap-chart/index.js';
import './radar-chart/index.js';
import './gauge-chart/index.js';
import './combo-chart/index.js';
import './treemap-chart/index.js';

export { registerChartEffect, prefersReducedMotion };
export type * from './core/motion.js';
export type * from './core/label.js';
export type * from './core/chart-base.js';
export type * from './line-chart/x-line-chart.js';
export type * from './bar-chart/x-bar-chart.js';
export type * from './pie-chart/x-pie-chart.js';
export type * from './sparkline/x-sparkline.js';
export type * from './scatter-chart/x-scatter-chart.js';
export type * from './funnel-chart/x-funnel-chart.js';
export type * from './heatmap-chart/x-heatmap-chart.js';
export type * from './radar-chart/x-radar-chart.js';
export type * from './gauge-chart/x-gauge-chart.js';
export type * from './combo-chart/x-combo-chart.js';
export type * from './treemap-chart/x-treemap-chart.js';
