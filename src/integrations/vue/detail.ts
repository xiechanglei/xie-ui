/**
 * xDetail / onXDetail —— 模板事件 detail 的类型通道。
 *
 * 本库事件统一「载荷在 event.detail」，但框架模板把 DOM 事件的回调参数定为 Event，
 * detail 落到 unknown——每处都要手写 `(e as CustomEvent<{ value: string }>).detail`。
 * 这两个函数把这段样板收敛成一次泛型调用：
 *
 * ```vue
 * <x-input @x-change="(e) => (name = xDetail<XInputDetail>(e).value)" />
 * <x-select @x-change="onXDetail<{ value: string }>(({ value }) => pick(value))" />
 * ```
 *
 * v-model 覆盖的场景无需事件监听（宿主 input/change 桥已内建，见 core/model.ts）；
 * 本工具服务的是 veto、旁听日志、x-search / x-command 等非 model 事件。
 */

/* -------------------------------- 工具函数 -------------------------------- */

/** 取 CustomEvent 的 detail（替代手写 `(e as CustomEvent).detail` 断言） */
export function xDetail<D = unknown>(event: Event): D {
  return (event as CustomEvent<D>).detail;
}

/** 高阶函数：产出直接可挂 `@x-*` 的处理器，回调首参即类型化 detail */
export function onXDetail<D = unknown>(
  fn: (detail: D, event: CustomEvent<D>) => void,
): (event: Event) => void {
  return (event) => {
    const ce = event as CustomEvent<D>;
    fn(ce.detail, ce);
  };
}

/* ------------------------------ 通用 detail 形状 ------------------------------ */
/* 各组件精确 detail 类型以标签文档为准；这里收编跨组件复用的几类通用形状。 */

/** x-input / x-search 等键入类：{ value } */
export interface XValueDetail<V = string> {
  value: V;
}

/** 值型 x-change：{ value, previousValue }（previousValue 供 veto 回退提示/日志） */
export interface XChangeDetail<V = string> {
  value: V;
  previousValue?: V;
}

/** 布尔型 x-change（x-checkbox / x-switch / x-radio）：{ checked, value } */
export interface XCheckedDetail {
  checked: boolean;
  value: string;
}

/** 选项型 x-select（x-tabs / x-dropdown / x-context-menu）：{ value, item } */
export interface XSelectItemDetail<V = string> {
  value: V;
  item?: Element;
}

/** 右键菜单 x-open：{ x, y, target, originalEvent } */
export interface XOpenDetail {
  x: number;
  y: number;
  target?: Element;
  originalEvent?: MouseEvent;
}
