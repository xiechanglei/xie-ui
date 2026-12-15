/**
 * @xie-work/xie-ui/react —— React 接入助手子包（应用 import 'react'/'react-dom'，需 ≥ 18）。
 *
 * 收编三块 React 使用本库时的胶水（与 /vue 子包定位对称）：
 * - JSX 类型增强（声明合并，零运行时）：TSX 里写 `<x-button>` 编译不过、没有属性提示——
 *   React 的 JSX 不读取 `HTMLElementTagNameMap`（Vue 读），需要把全部 `x-*` 标签映射进
 *   `JSX.IntrinsicElements`。从主入口的全局标签增强自动派生，随组件类型更新，无需手工维护清单。
 * - `XTable` / `XTableColumn`：x-table 的 React 包装组件——列上写 `cell={({ value, row }) => ...}`
 *   即可放 React 组件，岛胶水与生命周期回收自动接管；
 * - `mountIsland` / `unmountIsland`：底层组件岛胶水（createRoot 封装，WeakMap 记根句柄；
 *   包装组件内部使用，裸 WC 混用时才需手写）。
 *
 * 用法：
 * ```tsx
 * import '@xie-work/xie-ui';        // 注册组件（运行时）
 * import '@xie-work/xie-ui/react';  // JSX 标签/属性类型（编译期）+ 组件岛胶水
 *
 * const ref = useRef<HTMLElementTagNameMap['x-input']>(null);
 * useEffect(() => {
 *   const el = ref.current!;
 *   const on = (e: Event) => console.log((e as CustomEvent).detail.value);
 *   el.addEventListener('x-change', on);
 *   return () => el.removeEventListener('x-change', on);
 * }, []);
 * return <x-input ref={ref} value={v} placeholder="名字" />;
 * ```
 *
 * 边界（当前刻意不做，见 README「框架中使用 / React」）：
 * - 除 x-table 包装组件外，其余组件的自定义事件（x-change 等）仍需 ref + addEventListener——通用 wrap 工厂在规划中；
 * - React 18 对象/数组属性会被 JSX 字符串化，复杂 prop 请用 ref 设 property（React 19+ 正常）；
 * - `v-model` 类双向绑定请自写 useState + 事件回写的小 hook。
 */
import type * as React from 'react';
// TS2664：declare module 增强要求目标模块先被解析进程序——三个入口各引一次（纯类型，编译期擦除）
import type {} from 'react/jsx-runtime';
import type {} from 'react/jsx-dev-runtime';

/** 本库全部 x-* 标签（主入口 d.ts 的全局 HTMLElementTagNameMap 增强汇入后自动出现） */
type XTags = Extract<keyof HTMLElementTagNameMap, `x-${string}`>;

/**
 * 组件自有实例成员 → 可选 JSX prop（camelCase，与 React 19 自定义元素「非字符串值走
 * property」的行为对齐）；减掉 HTMLElement 标准成员避免与 HTMLAttributes 打架。
 */
type XInstanceProps<E extends HTMLElement> = Partial<Omit<E, keyof HTMLElement>>;

/** kebab/任意 HTML attribute 逃生舱（class、page-size-options、data-* 等一律放行） */
type XLooseAttrs = { [key: string]: unknown };

type XElementProps<K extends XTags> = Omit<
  React.HTMLAttributes<HTMLElementTagNameMap[K]>,
  'ref' | 'children'
> &
  XInstanceProps<HTMLElementTagNameMap[K]> &
  XLooseAttrs & {
    ref?: React.Ref<HTMLElementTagNameMap[K]>;
    children?: React.ReactNode;
  };

type XIntrinsicElements = { [K in XTags]: XElementProps<K> };

/* React 18 的 JSX 命名空间挂在 'react'，React 19+ 迁到 'react/jsx-runtime' /
   'react/jsx-dev-runtime'，三处同时增强覆盖新旧版本。 */
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements extends XIntrinsicElements {}
  }
}
declare module 'react/jsx-runtime' {
  namespace JSX {
    interface IntrinsicElements extends XIntrinsicElements {}
  }
}
declare module 'react/jsx-dev-runtime' {
  namespace JSX {
    interface IntrinsicElements extends XIntrinsicElements {}
  }
}

export { mountIsland, unmountIsland } from './island.js';
export { XTable, XTableColumn } from './table.js';
export type {
  XTableColumnProps,
  XTableCellScope,
  XTableEvent,
  XTableProps,
  XTableRow,
} from './table.js';
