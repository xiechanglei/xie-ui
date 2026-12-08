/**
 * x-pagination —— 分页（导航分类，独立件；亦作未来 x-table 的 slot="pagination" 内容源）。
 *
 * 数据口径：`total`（总条数）÷ `pageSize`（每页条数）→ 内部算 `pageCount`；`page`（当前页，反射）是**单源**，
 * 点页码 / 上一步下一步 → 置 page 并派发可取消的 `x-change`（消费者 `preventDefault()` 即拦下、page 自动回退，
 * 供未来 table 的守卫式翻页），改由外部写 `el.page` 只同步高亮不派发（避免回环，与 x-tabs 同口径）。
 *
 * 页码省略采用 MUI 同款窗口算法：首尾恒在、当前页左右各铺 `siblingCount` 格、够不着处填「…」。
 * 单页（pageCount≤1）默认整体隐藏（`always-visible` 可强制常驻）；首/末页时上一步/下一步自动禁用。
 * 开了 `page-size-options` 时条首多挂一只每页条数选择器（内嵌 x-select），此时不再自动隐藏——
 * 条上带着用户要用的控件，不能因为只剩一页就把它抹掉。
 * 首/末双箭头钮暂不做——注册表只有 `chevron-left/right`、无 `chevrons-left`，按「图标只收库内实际用到的」策略不新增。
 *
 * 属性：
 *  - total             总条数（默认 0）
 *  - page              当前页（反射，1..pageCount，读取时夹紧）
 *  - page-size         每页条数（默认 10，<=0 视同 1）
 *  - page-size-options 每页条数候选（反射）：`"10,20,50,100"`（逗号/空格分隔，也接受数组赋值）；
 *                      非空即显示选择器，留空/不写 = 不显示。当前 pageSize 不在候选里会自动并进去，
 *                      免得选择器回显一个选不中的值
 *  - sibling-count     当前页左右各留几格页码（MUI siblingCount，默认 1）
 *  - variant           样式变体（反射）：text（缺省，无框 ghost，当前页实底主色）/ soft（淡底簇，当前页主色 soft）/ outline（描边框）
 *  - size              尺寸（反射）：sm / md（缺省）/ lg
 *  - disabled          禁用整条分页（反射）
 *  - always-visible    pageCount≤1 时是否仍常驻（反射，默认 false=隐藏）
 *
 * 事件：
 *  - x-change             翻页后派发（bubbles+composed+cancelable），detail:{ page, pageSize, pageCount }
 *                          —— preventDefault() 取消：page 回退到翻页前
 *  - x-page-size-change   换档后派发（bubbles+composed+cancelable），detail:{ pageSize, previousPageSize,
 *                          page, previousPage, pageCount }——page 是换档后落到的页（按「原页首条仍可见」换算，
 *                          MUI TablePagination 口径）。一次动作只派这一个事件（不再补 x-change，免消费者取两次数）；
 *                          preventDefault() 取消：pageSize 与 page 双双不改。外部写 `el.pageSize` 不派发（避免回环）
 *
 * 方法：`next()` / `prev()`（等价点下一步/上一步，会派发 x-change）；只读 `pageCount`。
 * 无障碍：nav aria-label、当前页 aria-current="page"、上/下一步 aria-label；省略号为纯文本不进 Tab 序。
 * 定制：暴露 part="nav" / "sizes" / "size-select" / "pages" / "prev" / "next" / "page" / "ellipsis"。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import '../icon/index.js';
import '../select/index.js';
import paginationStyles from './x-pagination.css?inline';

/** 省略符哨兵（页码序列里以此标记「…」占位） */
const ELLIPSIS = -1;
/** 首屏一次性铺开的页码上限：超过才启用省略窗口，避免大 total 下建出成百上千按钮 */
const FLAT_LIMIT = 7;

class XPagination extends XBaseElement {
  static tag = 'x-pagination';

  static properties: Record<string, PropertyOptions> = {
    total: { type: 'Number', default: 0 },
    page: { type: 'Number', reflect: true, default: 1 },
    pageSize: { type: 'Number', default: 10 },
    pageSizeOptions: { type: 'String', reflect: true, default: '' },
    siblingCount: { type: 'Number', default: 1 },
    variant: { type: 'String', reflect: true, default: 'text' },
    size: { type: 'String', reflect: true, default: 'md' },
    disabled: { type: 'Boolean', reflect: true, default: false },
    alwaysVisible: { type: 'Boolean', reflect: true, default: false },
  };

  static styles = [paginationStyles];

  declare total: number;
  declare page: number;
  declare pageSize: number;
  declare pageSizeOptions: string;
  declare siblingCount: number;
  declare variant: 'text' | 'soft' | 'outline';
  declare size: 'sm' | 'md' | 'lg';
  declare disabled: boolean;
  declare alwaysVisible: boolean;

  /** 上一次下发给内嵌选择器的候选串（变了才重建 options，免逐次刷新） */
  private __sizesKey?: string;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    // 上/下一步为静态壳（含 x-icon），显隐随 disabled/page/pageCount 反应式翻转；页码序列在 .pages 里命令式重建
    // 每页条数选择器常驻在模板里（候选是数组，只能命令式喂 x-select.options），显隐走 has-sizes 宿主标记
    return html`<nav class="pg" part="nav" aria-label="分页">
      <div class="sizes" part="sizes"><span class="sizes-text">每页</span><x-select class="size-select" part="size-select" size="sm" variant="outline" label="每页条数"></x-select><span class="sizes-text">条</span></div>
      <button type="button" class="step prev" part="prev" aria-label="上一页" disabled=${this.derive(() => this.disabled || this.__clamped() <= 1)}><x-icon name="chevron-left" size="18px"></x-icon></button>
      <div class="pages" part="pages"></div>
      <button type="button" class="step next" part="next" aria-label="下一页" disabled=${this.derive(() => this.disabled || this.__clamped() >= this.pageCount)}><x-icon name="chevron-right" size="18px"></x-icon></button>
    </nav>`;
  }

  protected firstUpdated(): void {
    this.shadowRoot!.querySelector('.prev')!.addEventListener('click', this.__onPrev);
    this.shadowRoot!.querySelector('.next')!.addEventListener('click', this.__onNext);
    // 页码按钮命令式重建，用事件委托接一次点击，免逐钮挂卸
    this.shadowRoot!.querySelector('.pages')!.addEventListener('click', this.__onPagesClick as EventListener);
    this.shadowRoot!.querySelector('.size-select')!.addEventListener('x-change', this.__onSizePick as EventListener);
    this.__sync();
  }

  protected override updated(): void {
    this.__sync();
  }

  /** 总页数（只读）：至少 1，防 total=0 时除零/空跑 */
  get pageCount(): number {
    return this.__pageCountFor(this.pageSize);
  }

  /** 按指定档算总页数（换档事件要在写入前就把新档的 pageCount 交给消费者） */
  private __pageCountFor(size: number): number {
    return Math.max(1, Math.ceil((this.total > 0 ? this.total : 0) / (size > 0 ? size : 1)));
  }

  /** 当前页夹紧到 [1, pageCount]（读取用，不回写） */
  private __clamped(): number {
    const p = this.page > 0 ? Math.floor(this.page) : 1;
    return Math.min(p, this.pageCount);
  }

  /** 翻到指定页：夹紧、去重、置 page、派发可取消 x-change，被 veto 则回退 */
  private __goto(raw: number): void {
    if (this.disabled) return;
    const next = Math.min(Math.max(1, Math.floor(raw)), this.pageCount);
    const prev = this.__clamped();
    if (next === prev) return;
    this.page = next; // 触发 reflect + updated → __sync（DOM 高亮随后进 updated 微任务刷新）
    const ok = this.dispatchEvent(
      new CustomEvent('x-change', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { page: next, pageSize: this.pageSize, pageCount: this.pageCount },
      }),
    );
    if (!ok) this.page = prev; // 被取消：回退单源，updated 再同步回原高亮
  }

  private __onPrev = (): void => this.__goto(this.__clamped() - 1);
  private __onNext = (): void => this.__goto(this.__clamped() + 1);
  private __onPagesClick = (event: Event): void => {
    const btn = (event.target as HTMLElement).closest?.<HTMLButtonElement>('button[data-page]');
    if (btn && btn.dataset.page) this.__goto(Number(btn.dataset.page));
  };

  /** 命令式翻页（会派发 x-change） */
  next(): void {
    this.__onNext();
  }
  prev(): void {
    this.__onPrev();
  }

  /* ------------------------------ 每页条数选择器 ------------------------------ */

  /** 解析候选：字符串按逗号/空格（含中文顿号）分隔，也接受数组/数字直写；去重升序、只留正整数 */
  private __parseSizes(): number[] {
    const raw = this.pageSizeOptions as unknown;
    const parts = (Array.isArray(raw) ? raw : String(raw ?? '').split(/[,，、\s]+/)) as unknown[];
    const out = new Set<number>();
    for (const p of parts) {
      const n = Math.floor(Number(p));
      if (Number.isFinite(n) && n > 0) out.add(n);
    }
    return [...out].sort((a, b) => a - b);
  }

  /** 换档后落在哪一页：让「原页首条」仍可见（MUI TablePagination 口径），再夹紧到新档页数 */
  private __pageForSize(next: number): number {
    const oldSize = this.pageSize > 0 ? this.pageSize : 1;
    const first = (this.__clamped() - 1) * oldSize;
    return Math.min(Math.max(1, Math.floor(first / next) + 1), this.__pageCountFor(next));
  }

  /** 改档：先派可取消的 x-page-size-change，放行才一次写入 pageSize+page（被取消则两值都不动） */
  private __applySize(raw: number): boolean {
    if (this.disabled) return false;
    const next = Math.floor(Number(raw));
    if (!Number.isFinite(next) || next <= 0) return true; // 脏值：不改档也不拦（选择器保持自身一致）
    if (next === this.pageSize) return true;
    const previousPage = this.__clamped();
    const page = this.__pageForSize(next);
    const ok = this.dispatchEvent(
      new CustomEvent('x-page-size-change', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: {
          pageSize: next,
          previousPageSize: this.pageSize,
          page,
          previousPage,
          pageCount: this.__pageCountFor(next),
        },
      }),
    );
    if (!ok) return false;
    this.pageSize = next; // 触发 reflect + updated → __sync（重建页码窗口 + 回写选择器值）
    this.page = page;
    return true;
  }

  /**
   * 内嵌 x-select 的选中回调：本件把它翻译成 x-page-size-change。
   * stopPropagation 是必需的——select 的 x-change 也叫这名、detail 却是 {value}，
   * 任其透出宿主会与分页自身的 x-change 撞名；被上游取消则顺手 preventDefault，让 select 自己回退选中值。
   */
  private __onSizePick = (event: Event): void => {
    event.stopPropagation();
    const value = (event as CustomEvent<{ value: string }>).detail?.value;
    if (!this.__applySize(Number(value))) event.preventDefault();
  };

  /** 同步选择器：候选（变了才重建）、回显值、尺寸映射（sm/md→sm、lg→md）、禁用态 */
  private __syncSizes(list: number[]): void {
    const sel = this.shadowRoot?.querySelector('x-select');
    if (!sel) return;
    // 当前档不在候选里就并进去：否则选择器回显一个列表中选不中的值
    const cur = Math.floor(this.pageSize > 0 ? this.pageSize : 1);
    const opts = list.includes(cur) ? list : [...list, cur].sort((a, b) => a - b);
    const key = opts.join(',');
    if (key !== this.__sizesKey) {
      this.__sizesKey = key;
      sel.options = opts.map((n) => ({ value: String(n), label: String(n) }));
    }
    const value = String(this.pageSize > 0 ? Math.floor(this.pageSize) : 1);
    if (sel.value !== value) sel.value = value;
    sel.size = this.size === 'lg' ? 'md' : 'sm';
    sel.disabled = this.disabled;
  }

  /** 依 MUI 窗口算法算出页码序列（ELLIPSIS 代表「…」） */
  private __range(): number[] {
    const total = this.pageCount;
    const current = this.__clamped();
    const sibling = this.siblingCount > 0 ? Math.floor(this.siblingCount) : 0;
    if (total <= FLAT_LIMIT + sibling * 2) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const left = Math.max(2, current - sibling);
    const right = Math.min(total - 1, current + sibling);
    const out: number[] = [1];
    if (left > 2) out.push(ELLIPSIS);
    for (let p = left; p <= right; p++) out.push(p);
    if (right < total - 1) out.push(ELLIPSIS);
    if (total > 1) out.push(total);
    return out;
  }

  /** 重建 .pages 内的页码/省略按钮；单页且未强制常驻则整条隐藏 */
  private __sync(): void {
    const root = this.shadowRoot;
    if (!root) return;
    const pages = root.querySelector<HTMLElement>('.pages');
    if (!pages) return;
    const sizes = this.__parseSizes();
    this.toggleAttribute('has-sizes', sizes.length > 0);
    this.__syncSizes(sizes);
    // 单页：alwaysVisible 关时隐藏整条（display 交 :host 属性选择器，此处只切 attribute）；
    // 开了选择器则不隐藏——控件本身不能因为只剩一页就消失
    this.toggleAttribute('sparse', this.pageCount <= 1 && !this.alwaysVisible && sizes.length === 0);

    const current = this.__clamped();
    const frag = document.createDocumentFragment();
    for (const it of this.__range()) {
      if (it === ELLIPSIS) {
        const span = document.createElement('span');
        span.className = 'ellipsis';
        span.setAttribute('part', 'ellipsis');
        span.setAttribute('aria-hidden', 'true');
        span.textContent = '…';
        frag.appendChild(span);
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'page';
        btn.setAttribute('part', 'page');
        btn.dataset.page = String(it);
        btn.textContent = String(it);
        btn.setAttribute('aria-label', `第 ${it} 页`);
        if (it === current) {
          btn.setAttribute('aria-current', 'page');
          btn.toggleAttribute('active', true);
        }
        frag.appendChild(btn);
      }
    }
    pages.replaceChildren(frag);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-pagination': XPagination;
  }
}

export { XPagination };
export default define(XPagination);
