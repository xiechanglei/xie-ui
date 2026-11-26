/**
 * x-pagination —— 分页（导航分类，独立件；亦作未来 x-table 的 slot="pagination" 内容源）。
 *
 * 数据口径：`total`（总条数）÷ `pageSize`（每页条数）→ 内部算 `pageCount`；`page`（当前页，反射）是**单源**，
 * 点页码 / 上一步下一步 → 置 page 并派发可取消的 `x-change`（消费者 `preventDefault()` 即拦下、page 自动回退，
 * 供未来 table 的守卫式翻页），改由外部写 `el.page` 只同步高亮不派发（避免回环，与 x-tabs 同口径）。
 *
 * 页码省略采用 MUI 同款窗口算法：首尾恒在、当前页左右各铺 `siblingCount` 格、够不着处填「…」。
 * 单页（pageCount≤1）默认整体隐藏（`always-visible` 可强制常驻）；首/末页时上一步/下一步自动禁用。
 * 首/末双箭头钮暂不做——注册表只有 `chevron-left/right`、无 `chevrons-left`，按「图标只收库内实际用到的」策略不新增。
 *
 * 属性：
 *  - total           总条数（默认 0）
 *  - page            当前页（反射，1..pageCount，读取时夹紧）
 *  - page-size       每页条数（默认 10，<=0 视同 1）
 *  - sibling-count   当前页左右各留几格页码（MUI siblingCount，默认 1）
 *  - variant         样式变体（反射）：text（缺省，无框 ghost，当前页实底主色）/ soft（淡底簇，当前页主色 soft）/ outline（描边框）
 *  - size            尺寸（反射）：sm / md（缺省）/ lg
 *  - disabled        禁用整条分页（反射）
 *  - always-visible  pageCount≤1 时是否仍常驻（反射，默认 false=隐藏）
 *
 * 事件：
 *  - x-change  翻页后派发（bubbles+composed+cancelable），detail:{ page, pageSize, pageCount }
 *              —— preventDefault() 取消：page 回退到翻页前
 *
 * 方法：`next()` / `prev()`（等价点下一步/上一步，会派发 x-change）；只读 `pageCount`。
 * 无障碍：nav aria-label、当前页 aria-current="page"、上/下一步 aria-label；省略号为纯文本不进 Tab 序。
 * 定制：暴露 part="nav" / "pages" / "prev" / "next" / "page" / "ellipsis"。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import '../icon/index.js';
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
  declare siblingCount: number;
  declare variant: 'text' | 'soft' | 'outline';
  declare size: 'sm' | 'md' | 'lg';
  declare disabled: boolean;
  declare alwaysVisible: boolean;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    // 上/下一步为静态壳（含 x-icon），显隐随 disabled/page/pageCount 反应式翻转；页码序列在 .pages 里命令式重建
    return html`<nav class="pg" part="nav" aria-label="分页">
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
    this.__sync();
  }

  protected override updated(): void {
    this.__sync();
  }

  /** 总页数（只读）：至少 1，防 total=0 时除零/空跑 */
  get pageCount(): number {
    const size = this.pageSize > 0 ? this.pageSize : 1;
    const total = this.total > 0 ? this.total : 0;
    return Math.max(1, Math.ceil(total / size));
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
    // 单页：alwaysVisible 关时隐藏整条（display 交 :host 属性选择器，此处只切 attribute）
    this.toggleAttribute('sparse', this.pageCount <= 1 && !this.alwaysVisible);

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
