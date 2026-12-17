/**
 * x-table —— 数据表格根件（数据展示分类）。
 *
 * 数据驱动模型（见 plan.md P2-1 ①）：消费者用若干 <x-table-column> 声明「列」、用 `data` 喂「行」，
 * 本件把两者交叉编排成 thead/tbody 的单元格流，全部落在**单一 shadow**里——表格列宽靠浏览器在同一棵
 * <table> 内互相钳制，拆进各自子件 shadow 会散架，故 thead/tbody/tr/td 皆为本件内部生成、不对外注册。
 * 模板引擎无列表迭代指令，故 thead/tbody 走命令式建 DOM（同 x-select.__populate），仅局部重建不整树 diff。
 *
 * ── 两种数据模式（plan.md P2-1 ④）──────────────────────────────────────────
 *  · 本地（喂 `data`）：非受控。data 为**全量行**，本件按 page/pageSize 内切当前页渲染，total 自动 = data.length。
 *  · 远程（调 `load()`）：受控。load 回来即当前页数据，本件按服务端 total 交分页翻页；翻页/排序/刷新走 reload。
 *  两者互斥：`data=` 走本地、`load()` 走远程，后写者接管视图。
 *
 * ── 分页 wiring（独立 x-pagination 已先期交付）───────────────────────────────
 *  放 `<x-pagination slot="pagination">` 进本件 light DOM 即自动：① 单向下发 total/pageSize/page（程序化写不回环）；
 *  ② 接住对端 x-change → 派发可取消 `x-page-change`（preventDefault 即 snap 回）；③ 未取消则本地重切 / 远程 reload。
 *  对端开了 `page-size-options` 时同理接住 `x-page-size-change` → 转成本件同名可取消事件（改档即换页，
 *  页码按「原页首条仍可见」跟着走；远程模式重取）。同名所以内层那路由本件吞掉转译，外层一次动作只收到一份。
 *  宿主按「有无被分发 x-pagination」切 `has-pagination` 标记供页脚排版。
 *
 * ── 排序 ─────────────────────────────────────────────────────────────────
 *  `x-table-column sortable` 的表头可点击/键盘（Enter/Space）循环 none→asc→desc→none。本地用 cmpVal 排全量再切页；
 *  远程把 sortBy/sortDir 注入 load 参数并回到第 1 页重取。事件 `x-sort`（可取消）。
 *
 * ── 行选择 ────────────────────────────────────────────────────────────────
 *  `selection="single|multiple"` 时自动在最前追加一列选择控件（复用 x-checkbox，方框视觉）；整行可点选中，
 *  控件本身 pointer-events:none（点行即选中，避免双触发）。`row-key`（点路径）给行一个稳定身份 → 选中跨页/跨刷新保持；
 *  未设 row-key 时按行对象身份（本地够用，远程翻页会丢）。事件 `x-selection-change`（可取消，veto 即回退）。
 *
 * ── 三态富覆盖 ──────────────────────────────────────────────────────────────
 *  `slot="loading" / "empty" / "error"` 可各自投一块自定义面板；未投则用内置缺省（loading=x-spinner、
 *  empty=「暂无数据」、error=「加载失败」）。优先级 loading > error > empty，由内部据状态切显隐。
 *
 * ── 外观旋钮（纯 CSS，反射属性驱动）──────────────────────────────────────────
 *  `bordered` 行间实线（默认仅外框+行间虚线）、`density=default|compact|loose` 行高内距、`sticky` 固定表头（需宿主给高）。
 *
 * ── 富单元格（template + cell 工厂双通道）───────────────────────────────
 *  template：列内放原生 `<template>`，每行克隆+插值 `{{value}}` / `{{index}}` / `{{row.a.b}}`（文本+属性）；
 *  cell：列 property `(value,row,index)=>Node|string|null`，动态逻辑/框架组件岛入口（配 cleanup 重建前回收）。
 *  优先级 cell > template > formatter > 原值字符串化。模板/节点里的组件标签正常升级、吃主题联动（innerHTML 字符串做不到）。
 *  重建时每行重新生成（template 重克隆、cell 重调用），消费者侧 cell 工厂须是纯函数。
 *  行选择开启时，格内交互件（按钮/链接/输入等，见 CELL_INTERACTIVE）点击不触发行选中，操作列天然安全。
 *
 * 属性：
 *  - data       行数组（property，不走 attribute——数组经基类 String() 化必失真，同 x-select.options）
 *  - page       当前页（反射，1 起，读取时按 total/pageSize 夹紧）
 *  - pageSize   每页条数（反射，默认 10）
 *  - total      总条数（反射）：本地自动 = data.length；远程由 load 回填
 *  - sortBy     当前排序列 field（反射，''=未排序）
 *  - sortDir    排序方向 asc|desc（反射，''=未排序）；sortBy 非空时生效
 *  - loading    加载中（反射）：load 期间置真
 *  - error      错误态（反射）：load 失败置真、下次取数自动清；配合 slot="error"
 *  - selection  选择模式 none(默认)|single|multiple（反射）
 *  - rowKey     行唯一键字段（反射，支持点路径）：给定则选中/跨页按值身份保持
 *  - bordered / sticky  外观开关（反射布尔）：全网格实线 / 固定表头
 *  - density    行高密度 default(默认)|compact|loose（反射）
 *
 * 方法：
 *  - load(source?, params?)  source 为 url 或 (params)=>Promise|行 的函数；带 source 重置到第 1 页；返回 Promise
 *  - reload()                按当前 page/排序用上次 source 重取（不重置页码）
 *  - setRows(rows)           等价 `data = rows`，链式
 *  - clearSelection()        清空选中（程序化，不派发）；返回 this
 *  - selectRows(rows)        程序化设置选中行数组（不派发）
 *  - get selectedRows / selectedKeys  只读：当前选中（keys 仅在设了 rowKey 时有值）
 *
 * 事件（均 bubbles+composed，标注 cancelable 者可被 preventDefault 否决并回退）：
 *  - x-load            取数发起前（cancelable）：detail:{ params, source }
 *  - x-loaded          取数成功落定：detail:{ rows, total, page }
 *  - x-load-error      取数失败：detail:{ error, params }（loading 复位、旧数据保留、error 置真）
 *  - x-page-change     翻页前（cancelable）：detail:{ page, pageSize }
 *  - x-page-size-change 改每页条数前（cancelable）：detail:{ pageSize, previousPageSize, page }
 *                      ——来自内嵌分页的同名事件不外泄，监听本件只会收到本件翻译后的一份
 *  - x-sort            排序变更前（cancelable）：detail:{ sortBy, sortDir }
 *  - x-selection-change 选中变更前（cancelable）：detail:{ row, selected, rows, keys }
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import '../checkbox/index.js'; //  行选择控件复用 x-checkbox（注册副作用）
import '../spinner/index.js'; //  loading 缺省态复用 x-spinner（注册副作用）
import '../icon/x-icon.js'; //  可排序表头箭头复用 x-icon（注册副作用）
import { XTableColumn, type XTableRow } from './x-table-column.js';
import './x-table-column.js'; //  side-effect：注册配置件
import tableStyles from './x-table.css?inline';

/** 选择模式 */
export type TableSelection = 'none' | 'single' | 'multiple';
/** 行高密度 */
export type TableDensity = 'default' | 'compact' | 'loose';
/** 排序方向（'' 表示未排序） */
export type TableSortDir = '' | 'asc' | 'desc';
/** 取数源：远端 URL，或自封装（含鉴权/改写）的异步函数——入参为翻页排序参数，返回行数组或 {rows,total} */
export type TableLoadSource =
  | string
  | ((params: TableLoadParams) => TableLoadResult | Promise<TableLoadResult>);
/** 注入给取数源的分页/排序参数（page 从 1 起；sortBy/sortDir 由表头排序置入，未排序时为 null） */
export interface TableLoadParams {
  page: number;
  pageSize: number;
  sortBy: string | null;
  sortDir: 'asc' | 'desc' | null;
  [key: string]: unknown;
}
/** 取数返回：行数组，或 { rows|items|data|list, total? } 包装 */
export type TableLoadResult = XTableRow[] | { [k: string]: unknown };

/** 结构型引用被分发的 x-pagination（不 import 其模块，保持两件解耦） */
interface PaginationLike extends HTMLElement {
  total: number;
  pageSize: number;
  page: number;
}

/** 结构型引用内部选择控件 x-checkbox（只用到这两个布尔反射属性，不 import 其类型） */
interface CheckboxLike extends HTMLElement {
  checked: boolean;
  indeterminate: boolean;
}

/** 从返回体里挑出行数组：裸数组，或按 rows/items/data/list 键取其一 */
function pickRows(res: unknown): XTableRow[] {
  if (Array.isArray(res)) return res as XTableRow[];
  if (res && typeof res === 'object') {
    const o = res as Record<string, unknown>;
    for (const k of ['rows', 'items', 'data', 'list']) {
      if (Array.isArray(o[k])) return o[k] as XTableRow[];
    }
  }
  return [];
}
/** 从返回体里挑出总条数：total/count/totalCount，取不到返回 undefined（由调用方兜底为行数） */
function pickTotal(res: unknown): number | undefined {
  if (res && typeof res === 'object' && !Array.isArray(res)) {
    const o = res as Record<string, unknown>;
    for (const k of ['total', 'count', 'totalCount']) {
      if (typeof o[k] === 'number') return o[k] as number;
    }
  }
  return undefined;
}
/** 按点路径从行读值（与 x-table-column.readPath 同口径；row-key 允许指向非列字段，故本地自带） */
function getPath(row: XTableRow, path: string): unknown {
  if (!path) return undefined;
  if (path.indexOf('.') === -1) return row[path];
  let cur: unknown = row;
  for (const seg of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}
/** 本地排序比较器：两空相等、空值垫底；皆数字按数值，否则按中文+数字感知字符串比较 */
function cmpVal(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), 'zh-Hans-CN', { numeric: true });
}

/** 单元格模板插值 token：`{{ ... }}`，内层表达式不含花括号 */
const CELL_TOKEN = /\{\{\s*([^{}]+?)\s*\}\}/g;
/** 单串插值：value/index/row.路径三类；未知 token 原样保留（便于排查拼错） */
function cellTokens(text: string, value: unknown, row: XTableRow, index: number): string {
  return text.replace(CELL_TOKEN, (whole, expr: string) => {
    const e = expr.trim();
    let out: unknown;
    if (e === 'value') out = value;
    else if (e === 'index') out = index;
    else if (e.startsWith('row.')) out = getPath(row, e.slice(4));
    else return whole;
    return out == null ? '' : String(out);
  });
}
/** 递归插值一棵克隆来的片段：文本节点换 data，元素换属性值；嵌套 template 的 content 不在 childNodes 里，天然不碰 */
function cellInterpolate(node: Node, value: unknown, row: XTableRow, index: number): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const t = node as Text;
    t.data = cellTokens(t.data, value, row, index);
  } else if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as Element;
    for (const attr of Array.from(el.attributes)) {
      if (attr.value.indexOf('{{') !== -1) el.setAttribute(attr.name, cellTokens(attr.value, value, row, index));
    }
  }
  for (const child of Array.from(node.childNodes)) cellInterpolate(child, value, row, index);
}

/** 格内交互件：行选择开启时，点落在这些元素（或其内部）不触发行选中；`data-x-no-select` 供消费者显式挂点 */
const CELL_INTERACTIVE =
  'a[href],button,input,select,textarea,summary,x-button,x-checkbox,x-radio,x-switch,x-slider,x-select,x-file-input,[data-x-no-select]';

/** cell 格的回收登记：td → 产出上下文；重建/卸载丢弃旧格前据此调列 cleanup，消费完即删 */
const renderCells = new WeakMap<HTMLTableCellElement, { cell: Node; col: XTableColumn; row: XTableRow; index: number }>();

class XTable extends XBaseElement {
  static tag = 'x-table';

  static properties: Record<string, PropertyOptions> = {
    loading: { type: 'Boolean', reflect: true, default: false },
    error: { type: 'Boolean', reflect: true, default: false },
    page: { type: 'Number', reflect: true, default: 1 },
    pageSize: { type: 'Number', reflect: true, default: 10 },
    total: { type: 'Number', reflect: true, default: 0 },
    sortBy: { type: 'String', reflect: true, default: '' },
    sortDir: { type: 'String', reflect: true, default: '' },
    selection: { type: 'String', reflect: true, default: 'none' },
    rowKey: { type: 'String', reflect: true, default: '' },
    bordered: { type: 'Boolean', reflect: true, default: false },
    /** 固定表头（需宿主给定高度并允许内部滚动，反射） */
    sticky: { type: 'Boolean', reflect: true, default: false },
    density: { type: 'String', reflect: true, default: 'default' },
  };

  static styles = [tableStyles];

  declare loading: boolean;
  declare error: boolean;
  declare page: number;
  declare pageSize: number;
  declare total: number;
  declare sortBy: string;
  declare sortDir: TableSortDir;
  declare selection: TableSelection;
  declare rowKey: string;
  declare bordered: boolean;
  declare sticky: boolean;
  declare density: TableDensity;

  /** 本地全量行（仅非远程模式用于切片） */
  private __all: XTableRow[] = [];
  /** 远程模式下服务端返回的当前页行（直接渲染、不再切片） */
  private __view: XTableRow[] = [];
  /** 是否远程模式：load() 成功置真、data= 置假 */
  private __remote = false;
  /** 当前视图（页）正在渲染的行，供点击委派反查 row（与 tr.dataset.ri 对齐） */
  private __currentRows: XTableRow[] = [];
  /** 选中集合：设了 rowKey 存键值字符串，否则存行对象引用 */
  private __selected = new Set<unknown>();

  /** 取数源与附加参数（load 记录，reload/翻页/排序复用） */
  private __src?: TableLoadSource;
  private __params: Record<string, unknown> = {};
  /** 取数控序号：只认最后一次发起的响应，防翻页竞态覆盖（同 x-form.__seq） */
  private __seq = 0;
  /** 当前接线的分页元素（被分发进 slot=pagination 的那个） */
  private __pg: PaginationLike | null = null;
  /** 当前参与渲染的可见列（文档序），由 __collect 刷新 */
  private __columns: XTableColumn[] = [];
  /** 是否有尚未被显式 __sync 消化的响应式属性变更（供 updated 去重，见 requestUpdate） */
  private __needsSync = false;

  /** 行数据：本地模式读写全量、写下 total/夹紧/重渲；远程模式读到的是当前页 */
  get data(): XTableRow[] {
    return this.__remote ? this.__view : this.__all;
  }
  set data(rows: XTableRow[]) {
    this.__remote = false;
    this.__all = Array.isArray(rows) ? rows : [];
    this.total = this.__all.length;
    this.__clampPage();
    this.__sync();
    this.__pushPg();
  }

  /** 链式设置本地行数据（等价 data setter） */
  setRows(rows: XTableRow[]): this {
    this.data = rows;
    return this;
  }

  /** 当前选中行（本地从全量筛、远程从当前页筛；跨页选中的未加载行不在此列） */
  get selectedRows(): XTableRow[] {
    const src = this.__remote ? this.__view : this.__all;
    return src.filter((r) => this.__selected.has(this.__key(r)));
  }
  /** 当前选中键（仅在设了 row-key 时有意义，否则返回空数组） */
  get selectedKeys(): string[] {
    return this.rowKey ? Array.from(this.__selected).map(String) : [];
  }

  /** 程序化清空选中（不派发事件） */
  clearSelection(): this {
    this.__selected.clear();
    this.__sync();
    return this;
  }
  /** 程序化设置选中行集合（不派发事件） */
  selectRows(rows: XTableRow[]): this {
    this.__selected = new Set((Array.isArray(rows) ? rows : []).map((r) => this.__key(r)));
    this.__sync();
    return this;
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    return html`
      <div class="scroll" part="scroll">
        <table class="table" part="table">
          <thead class="thead" part="thead"></thead>
          <tbody class="tbody" part="tbody"></tbody>
        </table>
        <!-- 三态覆盖：loading 绝对浮层（压在当前数据上），empty/error 走文档流（表体无行时占位） -->
        <div class="state-loading" part="state-loading" hidden
          ><slot name="loading"><span class="state-default"><x-spinner size="20"></x-spinner>加载中…</span></slot
        ></div>
        <div class="state-empty" part="state-empty" hidden><slot name="empty"><span class="state-default">暂无数据</span></slot></div>
        <div class="state-error" part="state-error" hidden
          ><slot name="error"><span class="state-default state-default-error">加载失败</span></slot
        ></div>
      </div>
      <div class="footer" part="footer"><slot name="pagination"></slot></div>
      <!-- 列配置件的默认落位：light DOM 子件挂这，本身 display:none 不占视口 -->
      <slot class="columns"></slot>
    `;
  }

  protected firstUpdated(): void {
    // 列变更由子件轻推（升级即触发，规避解析期父先于子升级读不到属性的时序坑，同 x-tabs）
    this.addEventListener('x-table-column-change', this.__onColumns as EventListener);
    const cols = this.shadowRoot!.querySelector('slot.columns');
    cols?.addEventListener('slotchange', this.__onColumns as EventListener);
    // 分页元素接线：靠 slot=pagination 的 slotchange 认领（动态挂载/卸载都覆盖）
    const pgSlot = this.shadowRoot!.querySelector('slot[name="pagination"]');
    pgSlot?.addEventListener('slotchange', this.__reattachPg);
    // 表头交互：排序（click/keydown）与「全选」勾选（click/keydown）都委派到常驻 thead（th 每次重建免重绑）
    const thead = this.shadowRoot!.querySelector('thead.thead');
    thead?.addEventListener('click', this.__onSortActivate as EventListener);
    thead?.addEventListener('keydown', this.__onSortActivate as EventListener);
    thead?.addEventListener('click', this.__onHeadSelect as EventListener);
    thead?.addEventListener('keydown', this.__onHeadSelect as EventListener);
    // 行选择：整行点击委派到常驻 tbody
    const tbody = this.shadowRoot!.querySelector('tbody.tbody');
    tbody?.addEventListener('click', this.__onRowClick as EventListener);
    this.__collect();
    this.__sync();
    this.__reattachPg();
  }

  /**
   * 属性信号变更标记脏位：多数变更路径（data setter / 分页事件等）已同步显式 __sync，
   * updated 只补做尚未被消化的那一份，避免同一拍内重复整表重建（会无谓卸了再挂 cell 组件岛）。
   */
  override requestUpdate(): void {
    this.__needsSync = true;
    super.requestUpdate();
  }

  protected override updated(): void {
    // page / pageSize / total / loading / error / selection 等变更统一在此重渲 + 下发分页（无副作用、不触发送数）
    if (this.__needsSync) this.__sync();
    this.__pushPg();
  }

  override disconnectedCallback(): void {
    // 宿主被整体移出文档（如 SPA 卸页）：现存 cell 格的组件岛也要回收，防跨页面泄漏
    this.__disposeRenderCells(this.shadowRoot ?? this);
    this.removeEventListener('x-table-column-change', this.__onColumns as EventListener);
    if (this.__pg) {
      this.__pg.removeEventListener('x-change', this.__onPgChange as EventListener);
      this.__pg.removeEventListener('x-page-size-change', this.__onPgSize as EventListener);
    }
    super.disconnectedCallback();
  }

  private __onColumns = (event?: Event): void => {
    const prev = this.__columns;
    this.__collect();
    // slotchange 在首次连接/插槽初分配时会异步补吼一次，但可见列集合与首屏 __collect 完全相同：
    // 这次重复 __sync 会白重建整表（cell 组件岛被卸了再挂），故集合未变则直接略过。
    // 列自身属性变化走 x-table-column-change（另一种 event），不受此跳过影响。
    if (
      event?.type === 'slotchange' &&
      prev.length === this.__columns.length &&
      prev.every((col, i) => col === this.__columns[i])
    ) {
      return;
    }
    this.__sync();
  };

  /** 收集可见列（文档序）；未升级到带 textOf 的实例先跳过，避免误读 undefined 属性 */
  private __collect(): void {
    this.__columns = Array.from(this.querySelectorAll<XTableColumn>('x-table-column')).filter(
      (c) => typeof c.textOf === 'function' && c.visible,
    );
  }

  /* ------------------------------ 取数：load / reload ------------------------------ */

  /** 发起取数。带 source 则记源并回到第 1 页；不带则复用上次源重取当前页。 */
  async load(source?: TableLoadSource, params?: Record<string, unknown>): Promise<void> {
    if (source !== undefined) this.__src = source;
    if (params !== undefined) this.__params = { ...params };
    if (!this.__src) throw new Error('[x-table] load() 需要 url 或函数（且此前未设过源）');
    // 注意：不在此处切 __remote——留到取数成功那一刻，使失败时旧视图（本地数据或上一页）不被清空
    this.page = 1;
    this.__pushPg();
    await this.__fetch();
  }

  /** 按当前页/排序参数用上次源重取（不重置页码）。无源时静默返回。 */
  reload(): Promise<void> {
    if (!this.__src) return Promise.resolve();
    return this.__fetch();
  }

  /** 真正跑一次取数：拼参数 → x-load(可取消) → loading → 取 → seq 防竞态 → 回填/派发 x-loaded | x-load-error */
  private async __fetch(): Promise<void> {
    const src = this.__src;
    if (!src) return;
    const params: TableLoadParams = {
      ...this.__params,
      page: this.page,
      pageSize: this.pageSize,
      sortBy: this.sortBy || null,
      sortDir: this.sortDir === 'asc' || this.sortDir === 'desc' ? this.sortDir : null,
    };
    // 发起前问一次：被取消则中止、不动 loading、不发后续事件
    const go = this.dispatchEvent(
      new CustomEvent('x-load', { bubbles: true, composed: true, cancelable: true, detail: { params, source: src } }),
    );
    if (!go) return;

    const seq = ++this.__seq;
    this.error = false; // 新一轮取数清旧错误态
    this.loading = true;
    try {
      const res = await this.__runFetch(src, params);
      if (seq !== this.__seq) return; // 已被更新的取数取代，丢弃这次结果
      const rows = pickRows(res);
      const total = pickTotal(res);
      this.__remote = true; // 成功落定才切远程视图（失败则保留旧数据，见上）
      this.__view = rows;
      if (typeof total === 'number') this.total = total;
      // 远程未回 total 且本地也未设过 → 兜底为当前行数（等价单页）
      else if (!this.total) this.total = rows.length;
      this.loading = false;
      this.__clampPage();
      this.__sync();
      this.__pushPg();
      this.dispatchEvent(
        new CustomEvent('x-loaded', { bubbles: true, composed: true, detail: { rows, total: this.total, page: this.page } }),
      );
    } catch (error) {
      if (seq !== this.__seq) return;
      this.loading = false; // 失败复位 loading，保留旧数据不清屏
      this.error = true; // 进入错误态（配 slot="error" 展示）
      this.dispatchEvent(
        new CustomEvent('x-load-error', { bubbles: true, composed: true, detail: { error, params } }),
      );
    }
  }

  /** 按源类型分派：函数直接 await；URL 拼 query 走 fetch 并 JSON 解析（非 2xx 抛错交给 __fetch 的 catch） */
  private __runFetch(src: TableLoadSource, params: TableLoadParams): Promise<unknown> {
    if (typeof src === 'function') return Promise.resolve(src(params));
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== null && v !== undefined) q.set(k, String(v));
    }
    const url = src + (src.includes('?') ? '&' : '?') + q.toString();
    return fetch(url).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });
  }

  /* ------------------------------ 分页 wiring（x-pagination） ------------------------------ */

  /** 认领被分发的 x-pagination：换绑监听、切 has-pagination 标记、初次下发状态 */
  private __reattachPg = (): void => {
    const slot = this.shadowRoot!.querySelector('slot[name="pagination"]') as HTMLSlotElement | null;
    const found =
      (slot?.assignedElements().find((e) => e.tagName === 'X-PAGINATION') as PaginationLike | undefined) ||
      (this.querySelector('x-pagination') as PaginationLike | null);
    if (this.__pg === found) {
      this.__pushPg();
      return;
    }
    if (this.__pg) {
      this.__pg.removeEventListener('x-change', this.__onPgChange as EventListener);
      this.__pg.removeEventListener('x-page-size-change', this.__onPgSize as EventListener);
    }
    this.__pg = found ?? null;
    this.toggleAttribute('has-pagination', !!this.__pg);
    if (this.__pg) {
      this.__pg.addEventListener('x-change', this.__onPgChange as EventListener);
      this.__pg.addEventListener('x-page-size-change', this.__onPgSize as EventListener);
    }
    this.__pushPg();
  };

  /** 单向下发状态给分页元素（程序化写 page 不触发其事件，无回环） */
  private __pushPg(): void {
    const pg = this.__pg;
    if (!pg) return;
    pg.total = this.total;
    pg.pageSize = this.pageSize > 0 ? this.pageSize : 1;
    if (pg.page !== this.page) pg.page = this.page;
  }

  /** 接住分页 x-change：先转成可取消的 x-page-change；被任一层取消则把页码 snap 回本件当前值 */
  private __onPgChange = (event: Event): void => {
    const detail = (event as CustomEvent<{ page: number }>).detail;
    const next = Number(detail?.page);
    if (!Number.isFinite(next) || next === this.page) return;
    // 对端自身那层已被 veto（有监听者 preventDefault 了 x-pagination 的 x-change）：直接 snap 回，不再处理
    if (event.defaultPrevented) {
      this.__pushPg();
      return;
    }
    const ok = this.dispatchEvent(
      new CustomEvent('x-page-change', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { page: next, pageSize: this.pageSize },
      }),
    );
    if (!ok) {
      this.__pushPg(); // 本件层被取消：把分页元素页码拉回 this.page
      return;
    }
    this.page = next; // 触发 reflect + updated；远程模式下 updated 不送数，故下面显式处理
    if (this.__remote) void this.__fetch();
    else {
      this.__clampPage();
      this.__sync();
      this.__pushPg();
    }
  };

  /**
   * 接住分页的 x-page-size-change（对端在写入前派发，故本层否决能直接顺传上去）：
   * 转成可取消的同名表层事件；被取消则 preventDefault 对端事件令其不改档，放行那么本件接档并重切/重取。
   */
  private __onPgSize = (event: Event): void => {
    // 同名事件（分页自身那条也会沿 light DOM 冒泡进本件）：就地吞掉，外层只收本件翻译后的一份，
    // 免得监听表分页变化的消费方一次动作收到两遍（stopPropagation 不影响 preventDefault 顺传链）
    event.stopPropagation();
    const detail = (event as CustomEvent<{ pageSize: number; page: number }>).detail;
    const next = Number(detail?.pageSize);
    if (!Number.isFinite(next) || next <= 0 || next === this.pageSize) return;
    if (event.defaultPrevented) {
      this.__pushPg();
      return;
    }
    const ok = this.dispatchEvent(
      new CustomEvent('x-page-size-change', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { pageSize: next, previousPageSize: this.pageSize, page: Number(detail?.page) || 1 },
      }),
    );
    if (!ok) {
      event.preventDefault(); // 本件层被取消：连对端一起拦下（其 pageSize/page 尚未写入，不会留下半改状态）
      return;
    }
    this.pageSize = next;
    const page = Number(detail?.page);
    if (Number.isFinite(page) && page >= 1) this.page = page;
    if (this.__remote) void this.__fetch();
    else {
      this.__clampPage();
      this.__sync();
      this.__pushPg();
    }
  };

  /* ------------------------------ 排序（本地内切 / 远程 reload） ------------------------------ */

  /** 表头激活：委派 click 与 keydown(Enter/Space) 到常驻 thead；命中可排序 th 即循环 none→asc→desc→none */
  private __onSortActivate = (event: Event): void => {
    if (event.type === 'keydown') {
      const ke = event as KeyboardEvent;
      if (ke.key !== 'Enter' && ke.key !== ' ') return;
      ke.preventDefault();
    }
    const th = (event.target as Element | null)?.closest?.('th[data-sortable]') as HTMLElement | null;
    if (!th) return;
    const field = th.dataset.field || '';
    if (!field) return;
    const cur = this.sortBy === field ? this.sortDir : '';
    const next = cur === 'asc' ? 'desc' : cur === 'desc' ? '' : 'asc';
    // 派发可取消的 x-sort：被 veto 则不改状态（表头箭头按现状渲染，自然回弹）
    const ok = this.dispatchEvent(
      new CustomEvent('x-sort', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { sortBy: next ? field : null, sortDir: next || null },
      }),
    );
    if (!ok) return;
    this.sortBy = next ? field : '';
    this.sortDir = next; // reflect + updated 触发本地重切；远程在此显式回第 1 页并送数
    if (this.__remote) {
      this.page = 1;
      void this.__fetch();
    }
  };

  /* ------------------------------ 行选择（本地/远程、跨页保持） ------------------------------ */

  /** 行的选中身份：设了 row-key 取键值（稳定、跨页跨刷新保持），否则用行对象引用（本地够用） */
  private __key(row: XTableRow): unknown {
    return this.rowKey ? String(getPath(row, this.rowKey)) : row;
  }

  /** 整行点击：命中当前页某行即切换其选中（控件 pointer-events:none，点落到 tr）；格内交互件豁免 */
  private __onRowClick = (event: Event): void => {
    if (this.selection === 'none') return;
    // 富单元格里常有操作按钮：点落在交互件（含显式 data-x-no-select）上不切换选中
    const hit = event.target as Element | null;
    if (hit?.closest?.(CELL_INTERACTIVE)) return;
    const tr = (event.target as Element | null)?.closest?.('tbody tr') as HTMLElement | null;
    if (!tr) return;
    const ri = Number(tr.dataset.ri);
    if (!Number.isFinite(ri)) return;
    const row = this.__currentRows[ri];
    if (row === undefined) return;
    this.__toggleRow(row);
  };

  /** 表头「全选」勾选：click / keydown(Enter/Space) 命中 th[data-selectall] 即整页反选 */
  private __onHeadSelect = (event: Event): void => {
    if (event.type === 'keydown') {
      const ke = event as KeyboardEvent;
      if (ke.key !== 'Enter' && ke.key !== ' ') return;
      ke.preventDefault();
    }
    if (this.selection !== 'multiple') return;
    const th = (event.target as Element | null)?.closest?.('th[data-selectall]') as HTMLElement | null;
    if (!th) return;
    const rows = this.__currentRows;
    const allSelected = rows.length > 0 && rows.every((r) => this.__selected.has(this.__key(r)));
    this.__setAll(!allSelected);
  };

  /** 切换单行选中：single 点已选中的保持不取消（radio 语义）；multiple 反选。派发可取消的 x-selection-change，veto 即回退 */
  private __toggleRow(row: XTableRow): void {
    const key = this.__key(row);
    const willSelect = !this.__selected.has(key);
    if (this.selection === 'single' && !willSelect) return; // 单选：已选中的再点不取消
    const prev = new Set(this.__selected);
    if (this.selection === 'single') {
      this.__selected = new Set([key]);
    } else if (willSelect) {
      this.__selected.add(key);
    } else {
      this.__selected.delete(key);
    }
    if (!this.__emitSelection(row, willSelect)) this.__selected = prev;
    this.__sync();
  }

  /** 整页全选 / 全不选（仅 multiple）。同样走可取消事件 */
  private __setAll(on: boolean): void {
    const prev = new Set(this.__selected);
    for (const row of this.__currentRows) {
      const key = this.__key(row);
      if (on) this.__selected.add(key);
      else this.__selected.delete(key);
    }
    if (!this.__emitSelection(null, on)) this.__selected = prev;
    this.__sync();
  }

  /** 派发 x-selection-change（可取消）；detail 附变更后的选中行/键快照 */
  private __emitSelection(row: XTableRow | null, selected: boolean): boolean {
    return this.dispatchEvent(
      new CustomEvent('x-selection-change', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { row, selected, rows: this.selectedRows, keys: this.selectedKeys },
      }),
    );
  }

  /* ------------------------------ 视图渲染 ------------------------------ */

  /** 当前页夹紧到 [1, maxPage]（total/pageSize 决定上限；远程模式不夹，服务端说了算） */
  private __clampPage(): void {
    if (this.__remote) {
      if (this.page < 1) this.page = 1;
      return;
    }
    const size = this.pageSize > 0 ? this.pageSize : 1;
    const maxPage = Math.max(1, Math.ceil((this.total || this.__all.length) / size));
    if (this.page > maxPage) this.page = maxPage;
    else if (this.page < 1) this.page = 1;
  }

  /** 当前要渲染的行：本地按 sortBy/sortDir 排序全量再切页；远程直取服务端页（服务端说了算，不再本地排） */
  private __viewRows(): XTableRow[] {
    if (this.__remote) return this.__view;
    let arr = this.__all;
    const col = this.sortBy ? this.__columns.find((c) => c.field === this.sortBy) : undefined;
    if (col && (this.sortDir === 'asc' || this.sortDir === 'desc')) {
      const dir = this.sortDir === 'asc' ? 1 : -1;
      arr = [...arr].sort((x, y) => cmpVal(col.valueOf(x), col.valueOf(y)) * dir);
    }
    const size = this.pageSize > 0 ? this.pageSize : 1;
    const start = (Math.max(1, this.page) - 1) * size;
    return arr.slice(start, start + size);
  }

  /** 造一个选择用 x-checkbox（视觉指示：pointer-events 关，点由行/表头统一处理） */
  private __makeCheckbox(): CheckboxLike {
    const box = document.createElement('x-checkbox') as unknown as CheckboxLike;
    box.setAttribute('size', 'sm');
    box.style.pointerEvents = 'none';
    return box;
  }

  /** cell 格回收：对 scope 内登记过的格调列 cleanup；消费即删、cleanup 抛错不阻断（重建/卸载路径共用） */
  private __disposeRenderCells(scope: ParentNode): void {
    for (const td of Array.from(scope.querySelectorAll<HTMLTableCellElement>('td'))) {
      const rec = renderCells.get(td);
      if (!rec) continue;
      renderCells.delete(td);
      try {
        rec.col.cleanup?.(rec.cell, rec.col.valueOf(rec.row), rec.row, rec.index);
      } catch {
        /* 回收失败不拦正事 */
      }
    }
  }

  /** 命令式重建 thead/tbody：列 × 当前页行交叉，含选择列与三态覆盖。首版全量重建（后台千行内可接受）。 */
  private __sync(): void {
    const root = this.shadowRoot;
    if (!root) return;
    const thead = root.querySelector('.thead');
    const tbody = root.querySelector('.tbody');
    if (!thead || !tbody) return;
    this.__needsSync = false;

    const rows = this.__viewRows();
    this.__currentRows = rows;
    const sel = this.selection;
    // 当前页选中数（供全选态与行态判定）
    const selInView = sel === 'none' ? 0 : rows.filter((r) => this.__selected.has(this.__key(r))).length;

    // ── 表头行 ──
    const hr = document.createElement('tr');
    if (sel !== 'none') {
      const th = document.createElement('th');
      th.className = 'col-select';
      th.scope = 'col';
      if (sel === 'multiple') {
        th.dataset.selectall = '';
        th.tabIndex = 0;
        const box = this.__makeCheckbox();
        box.checked = rows.length > 0 && selInView === rows.length;
        box.indeterminate = selInView > 0 && selInView < rows.length;
        box.setAttribute('aria-label', '全选本页');
        th.appendChild(box);
      }
      hr.appendChild(th);
    }
    for (const col of this.__columns) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = col.title || col.field;
      th.style.textAlign = col.align;
      const w = col.cssWidth;
      if (w) th.style.width = w;
      if (col.sortable) {
        th.dataset.sortable = '';
        th.dataset.field = col.field;
        const dir = col.field === this.sortBy ? this.sortDir : '';
        th.dataset.sort = dir; // 'asc' | 'desc' | ''，CSS 据此旋转箭头图标
        th.setAttribute('aria-sort', dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none');
        th.tabIndex = 0; // 纳入 Tab 序，Enter/Space 经委派触发排序
        const icon = document.createElement('x-icon');
        icon.name = 'chevron-down';
        icon.className = 'sort-icon';
        icon.setAttribute('aria-hidden', 'true');
        th.appendChild(icon);
      }
      hr.appendChild(th);
    }
    thead.replaceChildren(hr);

    // ── 数据行（仅当前页）──
    // 先回收旧 cell 格（丢弃前调列 cleanup）再生成新格：任何时刻框架组件岛不瞬时翻倍
    this.__disposeRenderCells(tbody);
    const trs = rows.map((row, index) => {
      const tr = document.createElement('tr');
      tr.dataset.ri = String(index); // 供点击委派反查 row
      const checked = sel !== 'none' && this.__selected.has(this.__key(row));
      if (checked) tr.dataset.selected = '';
      if (sel !== 'none') {
        const td = document.createElement('td');
        td.className = 'cell-select';
        const box = this.__makeCheckbox();
        box.checked = checked;
        td.appendChild(box);
        tr.appendChild(td);
      }
      for (const col of this.__columns) {
        const td = document.createElement('td');
        td.style.textAlign = col.align;
        // 优先级：cell > template > formatter > 原值（cell 工厂返 null/undefined 视同未接管，继续落回）
        const out = col.cell ? col.cell(col.valueOf(row), row, index) : undefined;
        if (out == null) {
          const tpl = col.templateEl;
          if (tpl) {
            // 富单元格（template 通道）：每行从原模板重新克隆+插值，模板本体不被消耗、重建可重复
            const frag = tpl.content.cloneNode(true) as DocumentFragment;
            cellInterpolate(frag, col.valueOf(row), row, index);
            td.appendChild(frag);
          } else {
            td.textContent = col.textOf(row, index);
          }
        } else if (typeof out === 'string') {
          td.textContent = out;
        } else {
          td.appendChild(out);
          renderCells.set(td, { cell: out, col, row, index }); // 挂了组件岛才需登记回收
        }
        tr.appendChild(td);
      }
      return tr;
    });
    tbody.replaceChildren(...trs);

    // ── 三态覆盖：loading > error > empty ──
    const showLoading = this.loading;
    const showError = !showLoading && this.error;
    const showEmpty = !showLoading && !showError && trs.length === 0;
    const box = (cls: string) => root.querySelector<HTMLElement>('.state-' + cls);
    const on = (el: HTMLElement | null, show: boolean) => el?.toggleAttribute('hidden', !show);
    on(box('loading'), showLoading);
    on(box('empty'), showEmpty);
    on(box('error'), showError);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-table': XTable;
  }
}

export { XTable };
export default define(XTable);
