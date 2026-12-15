/**
 * XTable / XTableColumn —— x-table 的 React 包装组件（与 /vue 子包对称）。
 *
 * 背景：x-table 的 <td> 在自身 shadow 内按行数据命令式生成，React 声明树跨不过去，裸 Web Component
 * 放 React 组件只能走列的 `cell` 工厂 + `mountIsland` / `cleanup`。本包装层把 island 胶水收进库内部，
 * 模板里直接写 JSX：
 *
 * ```tsx
 * import { XTable, XTableColumn } from '@xie-work/xie-ui/react';
 *
 * <XTable data={rows} pageSize={5} onSort={(e) => ...}>
 *   <XTableColumn field="host" title="服务器" />
 *   <XTableColumn
 *     field="state"
 *     title="状态"
 *     cell={({ value, row, index }) => <StatusBadge kind={String(value)} />}
 *   />
 * </XTable>
 * ```
 *
 * 工作机制：XTable 渲染原生 <x-table>（props 同步成元素 property、事件经 addEventListener 接上）；
 * XTableColumn 渲染原生 <x-table-column>，其 cell 回调自动经 mountIsland 挂岛、cleanup 自动接
 * unmountIsland，表格重建时先回收旧岛再生成新岛，岛内 effect cleanup 正常触发。
 * ref 指向底层原生元素，可直接调 load/reload 等方法。
 */
import * as React from 'react';
import { forwardRef, useEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { mountIsland, unmountIsland } from './island.js';
import type { XTable as XTableElement } from '../../components/table/x-table.js';
import type { XTableRow } from '../../components/table/x-table-column.js';

export type { XTableRow } from '../../components/table/x-table-column.js';

/** React 包装层的事件回调入参：仍是原生 CustomEvent（detail 照常取） */
export type XTableEvent = CustomEvent;

export interface XTableProps {
  data?: XTableRow[];
  page?: number;
  pageSize?: number;
  total?: number;
  sortBy?: string;
  sortDir?: string;
  loading?: boolean;
  error?: boolean;
  selection?: 'none' | 'single' | 'multiple';
  rowKey?: string;
  bordered?: boolean;
  sticky?: boolean;
  density?: 'default' | 'compact' | 'loose';
  /** 对应原生 x-load（可取消） */
  onLoad?: (event: XTableEvent) => void;
  /** 对应原生 x-loaded */
  onLoaded?: (event: XTableEvent) => void;
  /** 对应原生 x-load-error */
  onLoadError?: (event: XTableEvent) => void;
  /** 对应原生 x-page-change（可取消） */
  onPageChange?: (event: XTableEvent) => void;
  /** 对应原生 x-page-size-change（可取消） */
  onPageSizeChange?: (event: XTableEvent) => void;
  /** 对应原生 x-sort（可取消） */
  onSort?: (event: XTableEvent) => void;
  /** 对应原生 x-selection-change（可取消） */
  onSelectionChange?: (event: XTableEvent) => void;
  id?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

const SCALAR_KEYS = [
  'page',
  'pageSize',
  'total',
  'sortBy',
  'sortDir',
  'loading',
  'error',
  'selection',
  'rowKey',
  'bordered',
  'sticky',
  'density',
] as const;
type ScalarKey = (typeof SCALAR_KEYS)[number];

export const XTable = forwardRef<XTableElement, XTableProps>(function XTable(props, ref) {
  const {
    onLoad,
    onLoaded,
    onLoadError,
    onPageChange,
    onPageSizeChange,
    onSort,
    onSelectionChange,
    id,
    className,
    style,
    children,
  } = props;

  const elRef = useRef<XTableElement | null>(null);
  const setRef = (node: XTableElement | null) => {
    elRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: XTableElement | null }).current = node;
  };

  // props → 元素 property：逐项只在本值变化时写入，避免覆盖表格交互产生的内部状态
  const prevProps = useRef<Partial<Record<ScalarKey | 'data', unknown>>>({});
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const target = el as unknown as Record<string, unknown>;
    const prev = prevProps.current;
    for (const key of SCALAR_KEYS) {
      const value = props[key];
      if (value === undefined || prev[key] === value) continue;
      prev[key] = value;
      target[key] = value;
    }
    if (props.data !== undefined && prev.data !== props.data) {
      prev.data = props.data;
      el.data = props.data;
    }
  });

  // 事件：自定义事件用 addEventListener 接（React 合成事件不认 x-* 事件名）
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const offs: Array<() => void> = [];
    const bind = (name: string, handler?: (event: XTableEvent) => void) => {
      if (!handler) return;
      const listener = handler as unknown as EventListener;
      el.addEventListener(name, listener);
      offs.push(() => el.removeEventListener(name, listener));
    };
    bind('x-load', onLoad);
    bind('x-loaded', onLoaded);
    bind('x-load-error', onLoadError);
    bind('x-page-change', onPageChange);
    bind('x-page-size-change', onPageSizeChange);
    bind('x-sort', onSort);
    bind('x-selection-change', onSelectionChange);
    return () => offs.forEach((off) => off());
  }, [onLoad, onLoaded, onLoadError, onPageChange, onPageSizeChange, onSort, onSelectionChange]);

  return React.createElement('x-table', { ref: setRef, id, className, style }, children);
});

/** `cell` 回调入参：本格字段值 / 整行对象 / 当前页行号（0 起） */
export interface XTableCellScope {
  value: unknown;
  row: XTableRow;
  index: number;
}

export interface XTableColumnProps {
  field?: string;
  title?: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  visible?: boolean;
  formatter?: (value: unknown, row: XTableRow, index: number) => string;
  /** 单元格 JSX：自动经 mountIsland 挂岛，生命周期随表格重建自动回收；不传则保留原生 template/formatter 通道 */
  cell?: (scope: XTableCellScope) => ReactNode;
  id?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

const COLUMN_PROP_KEYS = [
  'field',
  'title',
  'width',
  'align',
  'sortable',
  'visible',
  'formatter',
] as const;

/** 可随渲染同拍写到元素上的标量列属性（formatter/cell 由 effect 接，避免被当 attribute 字符串化） */
const COLUMN_ELEMENT_KEYS = ['field', 'title', 'width', 'align', 'sortable', 'visible'] as const;

type ColumnElement = HTMLElement & {
  cell?: unknown;
  cleanup?: unknown;
};

export const XTableColumn = forwardRef<HTMLElement, XTableColumnProps>(function XTableColumn(props, ref) {
  const { cell, id, className, style, children } = props;
  const elRef = useRef<ColumnElement | null>(null);
  const setRef = (node: ColumnElement | null) => {
    elRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLElement | null }).current = node;
  };

  // 列属性 → 元素 property（逐项变化才写；布尔 false 同样要写，visible=false 才会隐藏列）
  const prevProps = useRef<Partial<Record<(typeof COLUMN_PROP_KEYS)[number], unknown>>>({});
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const target = el as unknown as Record<string, unknown>;
    const prev = prevProps.current;
    for (const key of COLUMN_PROP_KEYS) {
      const value = props[key];
      if (value === undefined || prev[key] === value) continue;
      prev[key] = value;
      target[key] = value;
    }
  });

  // cell 回调 → 原生 cell/cleanup：岛胶水收在此处，用户只写 JSX
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if (!cell) {
      if (el.cell) {
        el.cell = undefined;
        el.cleanup = undefined;
        el.dispatchEvent(new CustomEvent('x-table-column-change', { bubbles: true }));
      }
      return;
    }
    el.cell = (value: unknown, row: XTableRow, index: number) =>
      mountIsland(React.createElement(React.Fragment, null, cell({ value, row, index })));
    el.cleanup = (node: Node) => {
      if (node instanceof HTMLElement) unmountIsland(node);
    };
    el.dispatchEvent(new CustomEvent('x-table-column-change', { bubbles: true }));
  }, [cell]);

  // 标量列属性随渲染同拍落到元素上（React 对自定义元素命中 key in el 走 property，且在插入文档前完成，
  // 不会排队 updated 触发多余的 x-table-column-change 整表重建）；formatter/cell 由下方 effect 接。
  const columnProps: Record<string, unknown> = { ref: setRef, id, className, style };
  for (const key of COLUMN_ELEMENT_KEYS) {
    if (props[key] !== undefined) columnProps[key] = props[key];
  }
  return React.createElement('x-table-column', columnProps, children);
});
