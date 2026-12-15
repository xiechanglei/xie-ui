/**
 * @xie-work/xie-ui/vue —— Vue 接入助手子包（应用 import 'vue'，需装好 vue ≥ 3.4）。
 *
 * 定位：v-model **不需要**本包——表单控件宿主已内建原生样式 input/change 桥
 * （见 src/core/model.ts 契约），配好 isCustomElement 后 `v-model="foo"` 直接可用；
 * 本包收编的是官方文档里原本要「复制源码」的三块胶水：
 * - `xDetail` / `onXDetail` + 通用 detail 类型：模板事件回调的类型通道；
 * - `XTable` / `XTableColumn`：x-table 的 Vue 包装组件——模板里直接写 `#cell` 作用域插槽，
 *   单元格内容与生命周期由 Vue 原生管理，不再手写 cell 工厂与组件岛；
 * - `mountIsland` / `unmountIsland`：底层组件岛胶水（包装组件内部使用；裸 WC 混用时才需手写）。
 */
export { xDetail, onXDetail } from './detail.js';
export { XTable, XTableColumn } from './table.js';
export type { XTableCellScope, XTableRow } from './table.js';
export type {
  XValueDetail,
  XChangeDetail,
  XCheckedDetail,
  XSelectItemDetail,
  XOpenDetail,
} from './detail.js';
export { mountIsland, unmountIsland } from './island.js';
