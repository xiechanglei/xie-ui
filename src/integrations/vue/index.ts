/**
 * @xie-work/xie-ui/vue —— Vue 接入助手子包（应用 import 'vue'，需装好 vue ≥ 3.4）。
 *
 * 定位：v-model **不需要**本包——表单控件宿主已内建原生样式 input/change 桥
 * （见 src/core/model.ts 契约），配好 isCustomElement 后 `v-model="foo"` 直接可用；
 * 本包收编的是官方文档里原本要「复制源码」的两块胶水：
 * - `xDetail` / `onXDetail` + 通用 detail 类型：模板事件回调的类型通道；
 * - `mountIsland` / `unmountIsland`：x-table 富单元格挂 Vue 组件岛。
 */
export { xDetail, onXDetail } from './detail.js';
export type {
  XValueDetail,
  XChangeDetail,
  XCheckedDetail,
  XSelectItemDetail,
  XOpenDetail,
} from './detail.js';
export { mountIsland, unmountIsland } from './island.js';
