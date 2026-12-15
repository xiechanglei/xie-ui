/**
 * XTable / XTableColumn —— x-table 的 Vue 包装组件（把组件岛收编进模板语法）。
 *
 * 背景：x-table 的 <td> 在自身 shadow 内按行数据命令式生成，Vue 的模板编译器跨不过去，
 * 裸 Web Component 想放 Vue 组件只能走列的 `cell` 工厂 + `mountIsland` / `cleanup`。
 * 本包装层把这段胶水收进库内部，消费者直接写正常 Vue 模板：
 *
 * ```vue
 * <script setup>
 * import { XTable, XTableColumn } from '@xie-work/xie-ui/vue';
 * const rows = [{ host: 'web-01', state: 'online' }];
 * </script>
 *
 * <template>
 *   <XTable :data="rows" page-size="5">
 *     <XTableColumn field="host" title="服务器" />
 *     <XTableColumn field="state" title="状态">
 *       <template #cell="{ value, row, index }">
 *         <StatusBadge :kind="value" :row="row" />
 *       </template>
 *     </XTableColumn>
 *     <x-pagination slot="pagination" />
 *   </XTable>
 * </template>
 * ```
 *
 * 工作机制：
 * - XTable 渲染原生 <x-table>，把 props 同步成元素 property、把 emits 接到原生事件；
 * - XTableColumn 渲染原生 <x-table-column>，mounted 时向父表登记自己；
 * - 父表若发现该列有 `#cell` 作用域插槽，就把列的 `cell` 工厂设为「按行调用插槽 → mountIsland」，
 *   `cleanup` 自动接 unmountIsland。翻页/排序/换数据时核心仍走「先回收旧岛再生成新岛」，
 *   岛内组件的 onUnmounted / effect cleanup 正常触发，用户无需感知岛的存在；
 * - 没有 `#cell` 的列不接管，原生 `<template>` 插值 / `formatter` 直读属性通道照旧可用。
 *
 * 注意：`#cell` 插槽里的组件由独立的 Vue 岛渲染，响应式依赖（ref/computed）照常追踪更新；
 * 但插槽结构变化（如 v-if 分支）在岛渲染周期内由响应式驱动，无需表格重建。
 */
import {
  defineComponent,
  h,
  inject,
  provide,
  ref,
  watch,
  onMounted,
  onUpdated,
  onBeforeUnmount,
  Fragment,
  type InjectionKey,
  type PropType,
  type VNode,
} from 'vue';
import { mountIsland, unmountIsland } from './island.js';
import type { TableLoadSource, XTable as XTableElement } from '../../components/table/x-table.js';
import type { XTableRow } from '../../components/table/x-table-column.js';

export type { XTableRow } from '../../components/table/x-table-column.js';

/** `#cell` 作用域插槽入参：本格字段值 / 整行对象 / 当前页行号（0 起） */
export interface XTableCellScope {
  value: unknown;
  row: XTableRow;
  index: number;
}

type CellSlot = (scope: XTableCellScope) => VNode[];

interface ColumnElement extends HTMLElement {
  cell?: unknown;
  cleanup?: unknown;
  __xieCellGetter?: () => CellSlot | undefined;
}

interface TableCtx {
  registerColumn(el: ColumnElement, getSlot: () => CellSlot | undefined): void;
  unregisterColumn(el: ColumnElement): void;
}

const TABLE_CTX: InjectionKey<TableCtx> = Symbol('xie-table');

/**
 * 岛内宿主组件：在「组件 render 内」调用插槽函数，让插槽里直接读取的响应式数据
 * 也能建立依赖并触发重渲染（在 render 外直接调插槽会丢依赖并被 Vue 警告）。
 */
const CellHost = defineComponent({
  name: 'XTableCellHost',
  props: {
    getSlot: { type: Function as PropType<() => CellSlot | undefined>, required: true },
    scope: { type: Object as PropType<XTableCellScope>, required: true },
  },
  setup(props) {
    return () => {
      const slot = props.getSlot();
      return slot ? h(Fragment, null, slot(props.scope)) : null;
    };
  },
});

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

/** 可在渲染同拍写入元素 property 的列属性（元素已声明同名访问器，未连接时写入不排队更新） */
const COLUMN_RENDER_KEYS = ['field', 'title', 'width', 'align', 'sortable', 'visible'] as const;

export const XTable = defineComponent({
  name: 'XTable',
  inheritAttrs: false,
  props: {
    data: { type: Array as unknown as PropType<XTableRow[] | undefined>, default: undefined },
    page: { type: Number as unknown as PropType<number | undefined>, default: undefined },
    pageSize: { type: Number as unknown as PropType<number | undefined>, default: undefined },
    total: { type: Number as unknown as PropType<number | undefined>, default: undefined },
    sortBy: { type: String as unknown as PropType<string | undefined>, default: undefined },
    sortDir: { type: String as unknown as PropType<string | undefined>, default: undefined },
    loading: { type: Boolean as unknown as PropType<boolean | undefined>, default: undefined },
    error: { type: Boolean as unknown as PropType<boolean | undefined>, default: undefined },
    selection: {
      type: String as unknown as PropType<'none' | 'single' | 'multiple' | undefined>,
      default: undefined,
    },
    rowKey: { type: String as unknown as PropType<string | undefined>, default: undefined },
    bordered: { type: Boolean as unknown as PropType<boolean | undefined>, default: undefined },
    sticky: { type: Boolean as unknown as PropType<boolean | undefined>, default: undefined },
    density: {
      type: String as unknown as PropType<'default' | 'compact' | 'loose' | undefined>,
      default: undefined,
    },
  },
  emits: [
    'x-load',
    'x-loaded',
    'x-load-error',
    'x-page-change',
    'x-page-size-change',
    'x-sort',
    'x-selection-change',
  ],
  setup(props, { attrs, slots, emit, expose }) {
    const elRef = ref<XTableElement | null>(null);
    const columns = new Map<ColumnElement, () => CellSlot | undefined>();

    /** 向表格轻推列变更（cell 不在 x-table-column 的观察属性里，需手动触发重收列 + 重渲） */
    const notifyColumn = (el: ColumnElement) => {
      el.dispatchEvent(new CustomEvent('x-table-column-change', { bubbles: true }));
    };

    /** 把某列的 #cell 插槽接成列元素的 cell/cleanup；无插槽则保持原生通道不接管 */
    const bindColumn = (el: ColumnElement, getSlot: () => CellSlot | undefined) => {
      const hasSlot = !!getSlot();
      if (!hasSlot) {
        if (el.__xieCellGetter) {
          el.cell = undefined;
          el.cleanup = undefined;
          el.__xieCellGetter = undefined;
          notifyColumn(el);
        }
        return;
      }
      if (el.__xieCellGetter === getSlot) return;
      el.__xieCellGetter = getSlot;
      el.cell = (value: unknown, row: XTableRow, index: number): Node | null => {
        if (!getSlot()) return null;
        return mountIsland(() => h(CellHost, { getSlot, scope: { value, row, index } }));
      };
      el.cleanup = (node: Node) => {
        if (node instanceof HTMLElement) unmountIsland(node);
      };
      notifyColumn(el);
    };

    const ctx: TableCtx = {
      registerColumn(el, getSlot) {
        columns.set(el, getSlot);
        bindColumn(el, getSlot);
      },
      unregisterColumn(el) {
        columns.delete(el);
      },
    };
    provide(TABLE_CTX, ctx);

    // ── props → 元素 property（每项只在自身值变化时写，避免覆盖用户交互产生的内部状态）──
    const writeScalar = (el: XTableElement, key: (typeof SCALAR_KEYS)[number], value: unknown) => {
      if (value === undefined) return;
      (el as unknown as Record<string, unknown>)[key] = value;
    };

    onMounted(() => {
      const el = elRef.value;
      if (!el) return;
      for (const key of SCALAR_KEYS) writeScalar(el, key, props[key]);
      if (props.data !== undefined) el.data = props.data;
    });

    for (const key of SCALAR_KEYS) {
      watch(
        () => props[key],
        (value) => {
          const el = elRef.value;
          if (el) writeScalar(el, key, value);
        },
      );
    }
    watch(
      () => props.data,
      (value) => {
        if (elRef.value && value !== undefined) elRef.value.data = value;
      },
    );

    // 模板 ref 可直接拿到核心方法（另暴露原生元素 el 供访问其余能力）
    expose({
      get el(): XTableElement | null {
        return elRef.value;
      },
      load(source?: TableLoadSource, params?: Record<string, unknown>) {
        return elRef.value?.load(source, params) ?? Promise.resolve();
      },
      reload() {
        return elRef.value?.reload() ?? Promise.resolve();
      },
      setRows(rows: XTableRow[]) {
        elRef.value?.setRows(rows);
        return elRef.value;
      },
      clearSelection() {
        elRef.value?.clearSelection();
        return elRef.value;
      },
      selectRows(rows: XTableRow[]) {
        elRef.value?.selectRows(rows);
        return elRef.value;
      },
      get selectedRows(): XTableRow[] {
        return elRef.value?.selectedRows ?? [];
      },
      get selectedKeys(): string[] {
        return elRef.value?.selectedKeys ?? [];
      },
    });

    return () =>
      h(
        'x-table',
        {
          ...attrs,
          ref: elRef,
          onXLoad: (event: Event) => emit('x-load', event),
          onXLoaded: (event: Event) => emit('x-loaded', event),
          onXLoadError: (event: Event) => emit('x-load-error', event),
          onXPageChange: (event: Event) => emit('x-page-change', event),
          onXPageSizeChange: (event: Event) => emit('x-page-size-change', event),
          onXSort: (event: Event) => emit('x-sort', event),
          onXSelectionChange: (event: Event) => emit('x-selection-change', event),
        },
        slots.default?.(),
      );
  },
});

export const XTableColumn = defineComponent({
  name: 'XTableColumn',
  inheritAttrs: false,
  props: {
    field: { type: String as unknown as PropType<string | undefined>, default: undefined },
    title: { type: String as unknown as PropType<string | undefined>, default: undefined },
    width: { type: String as unknown as PropType<string | undefined>, default: undefined },
    align: {
      type: String as unknown as PropType<'left' | 'center' | 'right' | undefined>,
      default: undefined,
    },
    sortable: { type: Boolean as unknown as PropType<boolean | undefined>, default: undefined },
    visible: { type: Boolean as unknown as PropType<boolean | undefined>, default: undefined },
    formatter: {
      type: Function as unknown as PropType<
        ((value: unknown, row: XTableRow, index: number) => string) | undefined
      >,
      default: undefined,
    },
  },
  setup(props, { attrs, slots }) {
    const elRef = ref<ColumnElement | null>(null);
    const table = inject(TABLE_CTX, null);
    const getSlot = (): CellSlot | undefined => slots.cell as CellSlot | undefined;

    const syncColumn = () => {
      const el = elRef.value;
      if (!el) return;
      const target = el as unknown as Record<string, unknown>;
      if (props.field !== undefined) target.field = props.field;
      if (props.title !== undefined) target.title = props.title;
      if (props.width !== undefined) target.width = props.width;
      if (props.align !== undefined) target.align = props.align;
      if (props.sortable !== undefined) target.sortable = props.sortable;
      if (props.visible !== undefined) target.visible = props.visible;
      if (props.formatter !== undefined) target.formatter = props.formatter;
    };

    let hadSlot = false;
    onMounted(() => {
      syncColumn();
      hadSlot = !!slots.cell;
      if (elRef.value) table?.registerColumn(elRef.value, getSlot);
    });
    // 插槽从无到有 / 从有到无时重新登记（插槽内容变化由岛内响应式自行处理，无需重建列）
    onUpdated(() => {
      const has = !!slots.cell;
      if (has !== hadSlot) {
        hadSlot = has;
        if (elRef.value) table?.registerColumn(elRef.value, getSlot);
      }
    });
    onBeforeUnmount(() => {
      if (elRef.value) table?.unregisterColumn(elRef.value);
    });

    watch(
      () => [props.field, props.title, props.width, props.align, props.sortable, props.visible],
      syncColumn,
    );
    watch(
      () => props.formatter,
      (value) => {
        const el = elRef.value;
        if (el && value !== undefined) (el as unknown as Record<string, unknown>).formatter = value;
      },
    );

    return () => {
      const columnProps: Record<string, unknown> = { ...attrs, ref: elRef };
      // 初值与渲染同拍写入元素 property：此时元素尚未插入文档（未连接），信号变更不会排队 updated，
      // 避免首屏列属性回写触发多次 x-table-column-change 导致整表重复重建（重复卸挂 cell 组件岛）。
      for (const key of COLUMN_RENDER_KEYS) {
        if (props[key] !== undefined) columnProps[key] = props[key];
      }
      return h('x-table-column', columnProps, slots.default?.());
    };
  },
});
