/**
 * x-table-column —— 列配置件（数据展示分类，x-table 的配套件，本身不可见）。
 *
 * 一个纯元数据载体：不渲染任何可见内容，只声明「一列」的字段绑定与呈现口径。根件 x-table 读取
 * 本件的属性 + `data` 数组，统一编排 thead/tbody 的单元格流（数据驱动，见 plan.md P2-1 ①）。
 * 因此它挂在哪都行、脱离 x-table 单独摆放也不产生任何输出（:host display:none）。
 *
 * 属性（除 field 外都有合理缺省，缺省列 = 左对齐、自适应宽、不可排、可见）：
 *  - field     绑定的数据键；支持点路径 `a.b.c` 读嵌套值（数据驱动的取值锚点，通常必填）
 *  - title     表头文本（富表头 / 自定义排序图标等留后续阶段，首版仅此纯文本）
 *  - width     列宽：CSS 长度（`120px` / `20%` / `12rem`）或纯数字（按 px 补，见 cssWidth）；空=自适应
 *  - align     水平对齐 left(默认)|center|right（反射）。与 x-box 双轴「不互窥」同理：
 *              写了 align 只影响对齐，不会顺带改表头/内容其它口径
 *  - sortable  本列可排序（反射）：表头呈现排序交互（箭头/aria-sort/可聚焦），参入根件本地或远程排序
 *  - visible   本列是否参与渲染（反射，默认真）：关闭写 property `el.visible = false`（Vue `:visible="false"`）即整列隐藏
 *              （列显隐配置器暂缓，这里只留最小静态开关，无交互面板）
 *
 * 非观察 property（函数/对象不走 attribute，与 x-select.options 同范式）：
 *  - formatter?: (value, row, index) => string   单元格文本格式化（金额/日期/枚举→文案）；
 *              缺省则对 field 原值做字符串化。仅影响文本，不接管整格渲染。
 *  - 富单元格（template 通道）：在列内放一个原生 `<template>`，根件每行克隆它作单元格内容，
 *              支持三种插值：`{{value}}`（本列字段值）、`{{index}}`（行号，当前页内 0 起）、
 *              `{{row.a.b}}`（行数据点路径）；覆盖文本节点与属性值。模板里的组件标签（如 x-badge）
 *              会正常升级、吃主题联动。
 *  - 富单元格（cell 工厂通道，逻辑式）：`cell` 每行调用一次，返回 Node 直接进格、返回字符串走
 *              textContent、返回 null/undefined 落回 template/formatter。动态逻辑（按值换组件、闭包绑监听）
 *              走这条；Vue/React 场景用它挂「组件岛」（mount helper 产出真 DOM），配 `cleanup` 回收。
 *              重建（翻页/排序/换数据）会重复调用，必须是纯工厂、每次返回新节点。
 *              注：名字是 cell 不是 render——render 已被基类模板方法占用，同名 property 会 shadow 它。
 *  - 优先级：cell > template > formatter > 原值字符串化。
 *  - cleanup?: (cell, value, row, index) => void   仅 cell 工厂产出的 Node 格：根件丢弃旧格**前**调用，
 *              cell 即工厂当初返回的那个 Node；用于卸载组件岛（root.unmount / render(null, container)）防泄漏。
 *              template/文本格不走 cleanup（DOM 直接回收，无此必要）。
 *
 * 对外只读方法（供 x-table 内部消费，非消费者 API）：
 *  - valueOf(row)         取本列在该行的原始值（走 field 点路径）
 *  - textOf(row, index)   经 formatter 处理后的展示文本
 *  - cssWidth             width 归一化为 CSS 长度（纯数字补 px，其余原样，空串=不自律宽）
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import columnStyles from './x-table-column.css?inline';

/** 水平对齐轴 */
export type TableColumnAlign = 'left' | 'center' | 'right';

/** 行数据类型：x-table 侧统一按「键值袋」处理，消费者可自带更窄类型 */
export type XTableRow = Record<string, unknown>;

/**
 * 按点路径从对象读值：`'a.b.c'` → row.a.b.c；任一段为 null/undefined 即安全返回 undefined。
 * 无点则等价直接取键。数组下标以数字段书写（`'items.0.name'`）也走得通（JS 属性访问天然支持）。
 */
function readPath(row: XTableRow, path: string): unknown {
  if (!path) return undefined;
  if (path.indexOf('.') === -1) return row[path];
  let cur: unknown = row;
  for (const seg of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}

class XTableColumn extends XBaseElement {
  static tag = 'x-table-column';

  static properties: Record<string, PropertyOptions> = {
    field: { type: 'String', default: '' },
    title: { type: 'String', default: '' },
    width: { type: 'String', default: '' },
    align: { type: 'String', reflect: true, default: 'left' },
    sortable: { type: 'Boolean', reflect: true, default: false },
    visible: { type: 'Boolean', reflect: true, default: true },
  };

  static styles = [columnStyles];

  declare field: string;
  declare title: string;
  declare width: string;
  declare align: TableColumnAlign;
  declare sortable: boolean;
  declare visible: boolean;

  /** 单元格文本格式化（仅 property，函数不上 attribute）；缺省字符串化原值 */
  formatter?: (value: unknown, row: XTableRow, index: number) => string;

  /** 富单元格工厂（cell 通道）：Node 直接进格 / 字符串走 textContent / null|undefined 落回 template/formatter；纯工厂，重建会重复调用 */
  cell?: (value: unknown, row: XTableRow, index: number) => Node | string | null | undefined;

  /** cell 格回收钩子：根件丢弃旧 cell Node 格前调用；template/文本格不调 */
  cleanup?: (cell: Node, value: unknown, row: XTableRow, index: number) => void;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    // 配置件无可见输出：shadow 里只留一个隐藏 slot 兜住任何误放内容，:host 已 display:none
    return html`<slot></slot>`;
  }

  protected firstUpdated(): void {
    this.__notify();
  }

  protected override updated(): void {
    // 任一属性变更都轻推根件重收列（不含 composed：只在 light DOM 冒泡被 x-table 接住，不外泄）
    this.__notify();
  }

  private __notify(): void {
    this.dispatchEvent(new CustomEvent('x-table-column-change', { bubbles: true }));
  }

  /** 取本列在某行的原始值（走 field 点路径） */
  valueOf(row: XTableRow): unknown {
    return readPath(row, this.field);
  }

  /** 经 formatter 处理后的展示文本；无 formatter 时对原值做安全字符串化 */
  textOf(row: XTableRow, index: number): string {
    const raw = this.valueOf(row);
    if (typeof this.formatter === 'function') {
      const out = this.formatter(raw, row, index);
      return out == null ? '' : String(out);
    }
    return raw == null ? '' : String(raw);
  }

  /** width 归一化为 CSS 长度：纯数字补 px，带单位/百分比原样，空串表示不自律宽 */
  get cssWidth(): string {
    const w = (this.width || '').trim();
    if (!w) return '';
    // 纯数字（可含小数）→ 补 px；其余（120px/20%/12rem/auto…）交浏览器解析
    return /^-?\d*\.?\d+$/.test(w) ? `${w}px` : w;
  }

  /** 富单元格模板（template 通道）：取本列 light DOM 里第一个原生 <template>；无则 null（落回文本口径） */
  get templateEl(): HTMLTemplateElement | null {
    return this.querySelector('template');
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-table-column': XTableColumn;
  }
}

export { XTableColumn };
export default define(XTableColumn);
