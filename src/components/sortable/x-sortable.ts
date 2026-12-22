/**
 * x-sortable —— 可拖动排序容器（布局分类）：直接子元素即为可拖动项，拖拽重排；
 * 同 group 的多个容器之间可互相拖入/拖出（排序 + 跨容器迁移同一套手势）。
 *
 * 职责单一：只管「子项顺序/归属」这一条行为轴，不带面板外观与排布——排布交给消费者
 * （flex/grid/block 均可），块外观照常往子项里放 x-box 等。
 *
 * 实现要点：
 *  - 原 item 留在 DOM 中跟随指针实时换位（充当占位，::slotted([data-sort-dragging]) 半透明虚线框），
 *    另克隆一份 fixed 幽灵层跟随指针（放大 1.02 + 阴影浮起），松手时幽灵动画落回占位再显形。
 *  - 兄弟换位用 FLIP：DOM 变更前记录各子项视觉矩形，变更后按差值做 WAAPI `translate` 过渡
 *    （不碰 transform，不与消费者 transform/transition 打架）；duration="0" 或 reduced-motion 跳过。
 *  - 跨容器目标按指针坐标在所有同 group 且未禁用的 x-sortable 中命中（嵌套取面积最小者）。
 *  - 命中容器内按布局自动判定插入点：单列按中线纵向 / 单行按中线横向 / 多行网格按最近行 + 行内横向；
 *    也可用 direction 显式指定。被拖项在容器外时目标容器不含它，逻辑一致。
 *  - Esc / pointercancel / 窗口失焦 / 源容器被禁用或移除：取消并还原原容器原位置（带 FLIP 动画）。
 *
 * 属性：
 *  - group      容器分组（默认 ''）：空 = 只允许自身内部排序；非空且相同 = 可跨容器互拖
 *  - handle     把手 CSS 选择器（匹配 item 内 light DOM 后代；空 = 整项可拖）
 *  - direction  插入点判定（反射）：auto(默认，按子项几何自动) | vertical | horizontal
 *  - threshold  起拖阈值 px（默认 4）：按下后移动超过它才真正起拖，避免误触吞点击
 *  - duration   FLIP / 落下动画时长 ms（默认 200；0 关闭动画）
 *  - disabled   禁用本容器（反射）：本容器内不可起拖，也拒绝其它容器拖入；拖拽中被禁用则取消并还原
 *
 * 子项约定：
 *  - 直接子元素默认都是可排序项；标 `[data-sort-ignore]` 的子元素不参与排序（静态头/尾等）。
 *  - item 内部默认排除交互元素（a/button/input、库内表单组件…）与 `[data-sort-ignore]` 区域；
 *    写了 handle 后只有把手区域起拖（把手本身可为 button/x-button），把手里再套的交互件仍不触发。
 *  - item 自身即使可交互（如直接放 x-button）仍可作为整项拖起（仅拦截其后代交互件）。
 *  - 触屏：无 handle 且未禁用时容器给可拖子项设 touch-action: none；用 handle 时请自行给把手加
 *    `touch-action: none; cursor: grab`。
 *  - 嵌套 x-sortable：指针落在内层容器区域时由内层处理，外层不抢。
 *
 * 事件（均 bubbles + composed，派发在源容器 from 上；跨容器场景可在 document 或公共祖先监听）：
 *  - x-sort-start   越过阈值正式起拖前；可取消（preventDefault 则本次不启动）
 *                   detail { item, from, fromIndex, originalEvent }
 *  - x-sort-change  拖拽中 item 所在容器或索引变化时（实时 DOM 已更新）
 *                   detail { item, from, to, fromIndex, toIndex, originalEvent }
 *  - x-sort-end     结束；detail { item, from, to, fromIndex, toIndex, moved, canceled, originalEvent }
 *                   取消时已还原原位（to=from、toIndex=fromIndex、moved=false、canceled=true）
 *  - 拖拽期间源容器带 `data-sort-active`，当前命中容器带 `data-sort-over`（供消费方做高亮样式）；
 *    被拖项带 `data-sort-dragging`，幽灵克隆带 `data-sort-ghost`。
 *
 * 无障碍：拖拽为指针交互，不提供键盘排序（如需键盘可达，请在 item 内放上移/下移按钮）。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import sortableStyles from './x-sortable.css?inline';

/** 插入点判定方向：auto 按几何自动 / vertical 单列纵向 / horizontal 单行横向 */
export type SortableDirection = 'auto' | 'vertical' | 'horizontal';

export interface SortStartDetail {
  item: Element;
  from: XSortable;
  fromIndex: number;
  originalEvent: Event;
}

export interface SortChangeDetail {
  item: Element;
  from: XSortable;
  to: XSortable;
  fromIndex: number;
  toIndex: number;
  originalEvent: Event;
}

export interface SortEndDetail {
  item: Element;
  from: XSortable;
  to: XSortable;
  fromIndex: number;
  toIndex: number;
  moved: boolean;
  canceled: boolean;
  originalEvent: Event | null;
}

/** 一次拖拽手势的现场快照 */
interface SortGesture {
  pointerId: number;
  item: Element;
  source: XSortable;
  originParent: XSortable;
  originNext: Element | null;
  originChildIndex: number;
  fromIndex: number;
  startClientX: number;
  startClientY: number;
  dragging: boolean;
  group: string;
  ghost: HTMLElement | null;
  ghostStartRect: DOMRect | null;
  ghostDx: number;
  ghostDy: number;
  target: XSortable;
  lastTarget: XSortable;
  lastIndex: number;
}

/** 落回动画进行中的幽灵记录（模块级单例：任意新拖拽/卸载会立即收尾） */
interface SettleRecord {
  clone: HTMLElement;
  item: Element;
  anim: Animation;
  source: XSortable;
}

/** 已连接的 x-sortable 注册表：跨容器拖拽时按指针坐标查找可接收目标 */
const registry = new Set<XSortable>();
/** 当前持有手势的容器（同一时刻只允许一个指针拖拽） */
let activeOwner: XSortable | null = null;
/** 正在播放落回动画的幽灵 */
let activeSettle: SettleRecord | null = null;

const FLIP_EASING = 'cubic-bezier(0.2, 0, 0, 1)';

/** 表单/交互元素选择器：命中则不作为拖动起点（除非它本身就是 handle） */
const INTERACTIVE =
  'a[href],area[href],button,input,select,textarea,option,label,summary,' +
  '[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"],' +
  '[role="button"],[role="slider"],[role="checkbox"],[role="switch"],[role="link"],[role="tab"],' +
  '[role="menuitem"],[role="textbox"],[role="combobox"],' +
  'x-button,x-input,x-textarea,x-select,x-checkbox,x-radio,x-checkbox-item,x-radio-item,' +
  'x-slider,x-switch,x-otp,x-file-input,x-filter';

/** 立即收尾正在播放的落回动画（下一次拖拽 / 容器卸载时调用） */
function finishActiveSettle(): void {
  const s = activeSettle;
  if (!s) return;
  activeSettle = null;
  try {
    s.anim.cancel();
  } catch {
    /* ignore */
  }
  s.clone.remove();
  s.item.removeAttribute('data-sort-dragging');
}

class XSortable extends XBaseElement {
  static tag = 'x-sortable';

  static properties: Record<string, PropertyOptions> = {
    group: { type: 'String', default: '' },
    handle: { type: 'String', default: '' },
    direction: { type: 'String', reflect: true, default: 'auto' },
    threshold: { type: 'Number', default: 4 },
    duration: { type: 'Number', default: 200 },
    disabled: { type: 'Boolean', reflect: true, default: false },
  };

  static styles = [sortableStyles];

  declare group: string;
  declare handle: string;
  declare direction: SortableDirection;
  declare threshold: number;
  declare duration: number;
  declare disabled: boolean;

  private __state: SortGesture | null = null;
  private __savedBody: { cursor: string; userSelect: string } | null = null;
  private __clickGuard = false;
  /** 本容器当前在播的兄弟 FLIP 动画（同一元素只保留最新一条） */
  private readonly __flips = new WeakMap<Element, Animation>();

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.addEventListener('pointerdown', this.__onPointerDown);
    this.addEventListener('dragstart', this.__onDragStart);
  }

  /** 是否正在拖拽中（只读，仅源容器为 true） */
  get dragging(): boolean {
    return !!this.__state?.dragging;
  }

  protected render(): TemplateResult {
    return html`<slot></slot>`;
  }

  protected override updated(): void {
    this.__syncHandleFlag();
    // 拖拽中源容器被禁用：立即取消并还原
    if (this.disabled && this.__state) this.__finishDrag(true, null);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    registry.add(this);
    this.__syncHandleFlag();
  }

  override disconnectedCallback(): void {
    registry.delete(this);
    // 被移除的容器若正作为当前拖拽目标（item 在其内部），让源容器取消收尾
    if (activeOwner && activeOwner !== this && activeOwner.__state && this.contains(activeOwner.__state.item)) {
      activeOwner.__finishDrag(true, null);
    }
    if (this.__state) this.__finishDrag(true, null);
    if (activeSettle && activeSettle.source === this) finishActiveSettle();
    this.__clearClickGuard();
    super.disconnectedCallback();
  }

  /** 镜像「是否配置了 handle」给 CSS：有把手时不整项设 grab 光标与 touch-action */
  private __syncHandleFlag(): void {
    this.toggleAttribute('data-has-handle', !!(this.handle || '').trim());
  }

  /** 动画时长：非法/<=0 或系统 reduced-motion 返回 0（跳过全部动画） */
  private __animDuration(): number {
    const d = Number(this.duration);
    if (!Number.isFinite(d) || d <= 0) return 0;
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
    return d;
  }

  /** 可直接参与排序的子项：直接子元素中排除幽灵与 [data-sort-ignore] */
  private static __eligibleChildren(host: Element): Element[] {
    return Array.from(host.children).filter(
      (el) => !el.hasAttribute('data-sort-ghost') && !el.hasAttribute('data-sort-ignore'),
    );
  }

  /** 路径上是否穿过内层 x-sortable（嵌套容器时由内层处理，外层不抢手势） */
  private __hasNestedSortable(path: EventTarget[]): boolean {
    for (const node of path) {
      if (node === this) break;
      if (node instanceof Element && node.localName === 'x-sortable') return true;
    }
    return false;
  }

  /** 从事件路径找本容器的直接子项，并截出「目标 → 该 item」的路径片段 */
  private __resolveItem(path: EventTarget[]): { item: Element; path: EventTarget[] } | null {
    const itemPath: EventTarget[] = [];
    for (const node of path) {
      if (node === this) break;
      itemPath.push(node);
      if (node instanceof Element && node.parentElement === this) return { item: node, path: itemPath };
    }
    return null;
  }

  /** 判断事件路径是否落在可拖区域内（handle 命中 / 整项且不在交互件上），范围截止到 item */
  private __isDragRegion(item: Element, path: EventTarget[]): boolean {
    const handle = (this.handle || '').trim();
    const root = this.getRootNode();
    let matched = false;
    let handleMatcher: ((el: Element) => boolean) | null = null;
    if (handle) {
      try {
        this.matches(handle); // 先校验选择器合法性（matches 内联到回调里抛错不会被外层 catch 接住）
        handleMatcher = (el) => el.matches(handle);
      } catch {
        return false; // 非法选择器不启用拖动
      }
    }
    for (const node of path) {
      if (!(node instanceof Element)) continue;
      // 穿透组件 shadow 内部（只按 light DOM 里的宿主判交互），slot 本身也跳过
      if (node.getRootNode() !== root) continue;
      if (node.hasAttribute('data-sort-ignore')) return false;
      if (!handleMatcher) {
        // item 自身允许是交互件（整项可拖），只拦截 item 内部的交互后代
        if (node !== item && this.__isInteractive(node)) return false;
      } else if (!matched) {
        if (handleMatcher(node)) matched = true;
        else if (node !== item && this.__isInteractive(node)) return false;
      }
    }
    return handleMatcher ? matched : true;
  }

  private __isInteractive(el: Element): boolean {
    try {
      return el.matches(INTERACTIVE);
    } catch {
      return false;
    }
  }

  /* ------------------------------ 指针手势 ------------------------------ */

  private __onPointerDown = (event: PointerEvent): void => {
    if (this.disabled || this.__state) return;
    if (event.button !== 0 || event.isPrimary === false) return;
    if (event.defaultPrevented) return;
    const path = event.composedPath();
    if (this.__hasNestedSortable(path)) return;
    const found = this.__resolveItem(path);
    if (!found) return;
    const item = found.item;
    if (item.hasAttribute('data-sort-ignore')) return;
    if (!this.__isDragRegion(item, found.path)) return;
    const eligible = XSortable.__eligibleChildren(this);
    const originIndex = eligible.indexOf(item);
    if (originIndex < 0) return;
    finishActiveSettle();
    this.__state = {
      pointerId: event.pointerId,
      item,
      source: this,
      originParent: this,
      originNext: item.nextElementSibling,
      originChildIndex: Array.prototype.indexOf.call(this.children, item),
      fromIndex: originIndex,
      startClientX: event.clientX,
      startClientY: event.clientY,
      dragging: false,
      group: (this.group || '').trim(),
      ghost: null,
      ghostStartRect: null,
      ghostDx: 0,
      ghostDy: 0,
      target: this,
      lastTarget: this,
      lastIndex: originIndex,
    };
    activeOwner = this;
    window.addEventListener('pointermove', this.__onPointerMove);
    window.addEventListener('pointerup', this.__onPointerUp);
    window.addEventListener('pointercancel', this.__onPointerCancel);
  };

  /** 手势进行中拦掉原生 HTML5 拖拽（图片/链接/选区），否则浏览器会吞掉 pointermove */
  private __onDragStart = (event: DragEvent): void => {
    if (this.__state) event.preventDefault();
  };

  private __onPointerMove = (event: PointerEvent): void => {
    const g = this.__state;
    if (!g || event.pointerId !== g.pointerId) return;
    const dx = event.clientX - g.startClientX;
    const dy = event.clientY - g.startClientY;
    if (!g.dragging) {
      const t = Number.isFinite(this.threshold) && this.threshold > 0 ? this.threshold : 0;
      if (Math.hypot(dx, dy) < t) return;
      this.__beginDrag(event);
      if (!this.__state?.dragging) return; // x-sort-start 被取消
    }
    event.preventDefault();
    this.__moveDrag(this.__state!, event, dx, dy);
  };

  private __onPointerUp = (event: PointerEvent): void => {
    const g = this.__state;
    if (!g || event.pointerId !== g.pointerId) return;
    this.__finishDrag(false, event);
  };

  private __onPointerCancel = (event: PointerEvent): void => {
    const g = this.__state;
    if (!g || event.pointerId !== g.pointerId) return;
    this.__finishDrag(true, event);
  };

  private __onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    if (!this.__state?.dragging) return;
    // 拖拽中 Esc 只用于取消本次拖拽，不外泄给外层浮层
    event.preventDefault();
    event.stopPropagation();
    this.__finishDrag(true, event);
  };

  private __onWindowBlur = (): void => {
    if (this.__state?.dragging) this.__finishDrag(true, null);
  };

  private __preventSelect = (event: Event): void => {
    if (this.__state?.dragging) event.preventDefault();
  };

  /** 越过阈值：正式起拖（捕获指针、派发可取消 x-sort-start、建幽灵、置状态） */
  private __beginDrag(event: PointerEvent): void {
    const g = this.__state!;
    g.dragging = true;
    try {
      this.setPointerCapture(g.pointerId);
    } catch {
      /* 指针已失效时忽略 */
    }
    const startEvent = new CustomEvent('x-sort-start', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { item: g.item, from: g.source, fromIndex: g.fromIndex, originalEvent: event },
    });
    if (!this.dispatchEvent(startEvent)) {
      this.__abortGesture(g);
      return;
    }
    const rect = g.item.getBoundingClientRect();
    g.ghostStartRect = rect;
    g.ghost = this.__createGhost(g.item, rect);
    g.item.setAttribute('data-sort-dragging', '');
    this.setAttribute('data-sort-active', '');
    this.setAttribute('data-sort-over', '');
    g.target = this;
    g.lastTarget = this;
    g.lastIndex = g.fromIndex;
    this.__saveBody();
    window.addEventListener('keydown', this.__onKeyDown, true);
    window.addEventListener('blur', this.__onWindowBlur);
    window.addEventListener('selectstart', this.__preventSelect, true);
  }

  /** x-sort-start 被取消：撤退手势（尚无幽灵/body 改写/额外监听） */
  private __abortGesture(g: SortGesture): void {
    window.removeEventListener('pointermove', this.__onPointerMove);
    window.removeEventListener('pointerup', this.__onPointerUp);
    window.removeEventListener('pointercancel', this.__onPointerCancel);
    if (this.hasPointerCapture?.(g.pointerId)) {
      try {
        this.releasePointerCapture(g.pointerId);
      } catch {
        /* ignore */
      }
    }
    this.__state = null;
    if (activeOwner === this) activeOwner = null;
  }

  /** 依据被测 item 视觉矩形克隆一个 fixed 幽灵层（去掉 id 防重复，inert + aria-hidden） */
  private __createGhost(item: Element, rect: DOMRect): HTMLElement {
    const clone = item.cloneNode(true) as HTMLElement;
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    clone.removeAttribute('data-sort-dragging');
    clone.removeAttribute('data-sort-ignore');
    clone.setAttribute('data-sort-ghost', '');
    clone.setAttribute('aria-hidden', 'true');
    (clone as HTMLElement & { inert?: boolean }).inert = true;
    const s = clone.style;
    s.position = 'fixed';
    s.left = `${rect.left}px`;
    s.top = `${rect.top}px`;
    s.width = `${rect.width}px`;
    s.height = `${rect.height}px`;
    s.margin = '0';
    s.boxSizing = 'border-box';
    s.pointerEvents = 'none';
    s.zIndex = '10000';
    s.transition = 'none';
    s.transformOrigin = 'center';
    s.cursor = 'grabbing';
    s.boxShadow = 'var(--xie-shadow-3, 0 10px 28px rgb(0 0 0 / 18%))';
    s.transform = 'translate(0px, 0px) scale(1.02)';
    document.body.appendChild(clone);
    return clone;
  }

  /** 拖拽过程：幽灵跟手 → 找命中容器 → 算插入点 → 实时换位 */
  private __moveDrag(g: SortGesture, event: PointerEvent, dx: number, dy: number): void {
    g.ghostDx = dx;
    g.ghostDy = dy;
    if (g.ghost) g.ghost.style.transform = `translate(${dx}px, ${dy}px) scale(1.02)`;
    const target = this.__findTarget(g, event.clientX, event.clientY);
    if (!target) return; // 指针在所有容器之外：保持当前落点
    if (target !== g.target) {
      g.target.removeAttribute('data-sort-over');
      g.target = target;
      target.setAttribute('data-sort-over', '');
    }
    const before = target.__insertionBefore(event.clientX, event.clientY, g.item);
    this.__moveItem(g, target, before, event);
  }

  /** 查找指针命中的可接收容器：同 group（空 group 仅自身）、未禁用、取面积最小者（嵌套优先内层） */
  private __findTarget(g: SortGesture, clientX: number, clientY: number): XSortable | null {
    let best: XSortable | null = null;
    let bestArea = Infinity;
    for (const s of registry) {
      if (s.disabled || !s.isConnected) continue;
      if (s !== g.source) {
        if (!g.group) continue;
        if ((s.group || '').trim() !== g.group) continue;
      }
      const r = s.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) continue;
      const area = r.width * r.height;
      if (area < bestArea) {
        best = s;
        bestArea = area;
      }
    }
    return best;
  }

  /* ------------------------------ 插入点计算 ------------------------------ */

  /** 读取元素布局矩形：剔除本组件在播的 translate FLIP，避免动画中的视觉偏移干扰命中 */
  private __layoutRect(el: Element): DOMRect {
    const r = el.getBoundingClientRect();
    const tr = getComputedStyle(el).getPropertyValue('translate').trim();
    if (!tr || tr === 'none') return r;
    const parts = tr.split(/\s+/);
    const tx = parseFloat(parts[0]) || 0;
    const ty = parseFloat(parts[1] ?? '0') || 0;
    if (tx === 0 && ty === 0) return r;
    return new DOMRect(r.left - tx, r.top - ty, r.width, r.height);
  }

  /** 判定当前排布：显式 direction 优先；auto 按子项几何识别单行 / 单列 / 多行网格 */
  private __layoutMode(rects: DOMRect[]): 'vertical' | 'horizontal' | 'grid' {
    const dir = this.direction;
    if (dir === 'vertical') return 'vertical';
    if (dir === 'horizontal') return 'horizontal';
    if (rects.length <= 1) return 'vertical';
    const first = rects[0];
    const singleRow = rects.every((r) => r.top < first.bottom && r.bottom > first.top);
    if (singleRow) return 'horizontal';
    const singleCol = rects.every((r) => r.left < first.right && r.right > first.left);
    if (singleCol) return 'vertical';
    return 'grid';
  }

  /** 计算指针在容器内的插入参考节点：返回「插到该子项之前」的引用，null 表示放到最后一个可排序项之后 */
  private __insertionBefore(clientX: number, clientY: number, dragged: Element): Element | null {
    const items = XSortable.__eligibleChildren(this).filter((el) => el !== dragged);
    if (!items.length) return null;
    const rects = items.map((el) => this.__layoutRect(el));
    const mode = this.__layoutMode(rects);
    if (mode === 'vertical') {
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        if (clientY < r.top + r.height / 2) return items[i];
      }
      return null;
    }
    if (mode === 'horizontal') {
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        if (clientX < r.left + r.width / 2) return items[i];
      }
      return null;
    }
    // grid：按行分组（顶边相近归同一行）→ 选纵向最近行 → 行内按中线比较
    const rows: { rect: DOMRect; index: number; top: number; bottom: number }[][] = [];
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      const lastRow = rows[rows.length - 1];
      if (lastRow) {
        const ref = lastRow[0].rect;
        const tol = Math.max(4, Math.min(r.height, ref.height) * 0.5);
        if (Math.abs(r.top - ref.top) <= tol) {
          lastRow.push({ rect: r, index: i, top: r.top, bottom: r.bottom });
          continue;
        }
      }
      rows.push([{ rect: r, index: i, top: r.top, bottom: r.bottom }]);
    }
    let bestRow = rows[0];
    let bestDist = Infinity;
    for (const row of rows) {
      const top = Math.min(...row.map((c) => c.top));
      const bottom = Math.max(...row.map((c) => c.bottom));
      const dist = clientY < top ? top - clientY : clientY > bottom ? clientY - bottom : 0;
      if (dist < bestDist) {
        bestDist = dist;
        bestRow = row;
      }
    }
    for (const cell of bestRow) {
      const mid = cell.rect.left + cell.rect.width / 2;
      if (clientX < mid) return items[cell.index];
    }
    const lastIdx = bestRow[bestRow.length - 1].index;
    return items[lastIdx + 1] ?? null;
  }

  /* ------------------------------ DOM 换位与 FLIP ------------------------------ */

  /** 拖拽中把 item 移到目标容器的指定位置；位置变化时 FLIP 动画 + 派发 x-sort-change */
  private __moveItem(g: SortGesture, target: XSortable, before: Element | null, event: Event): void {
    const item = g.item;
    const without = XSortable.__eligibleChildren(target).filter((el) => el !== item);
    let desired = before ? without.indexOf(before) : without.length;
    if (desired < 0) {
      desired = without.length;
      before = null;
    }
    const parent = item.parentElement;
    if (parent === target) {
      const current = XSortable.__eligibleChildren(target).indexOf(item);
      if (current === desired) return;
    }
    const place = (): void => {
      if (before && before.parentElement === target) {
        target.insertBefore(item, before);
      } else {
        const last = without[without.length - 1];
        if (last) last.after(item);
        else target.appendChild(item);
      }
    };
    this.__withFlip(item, [g.source, parent, target], place);
    const toIndex = XSortable.__eligibleChildren(target).indexOf(item);
    if (target === g.lastTarget && toIndex === g.lastIndex) return;
    g.lastTarget = target;
    g.lastIndex = toIndex;
    g.source.dispatchEvent(
      new CustomEvent('x-sort-change', {
        bubbles: true,
        composed: true,
        detail: {
          item,
          from: g.source,
          to: target,
          fromIndex: g.fromIndex,
          toIndex,
          originalEvent: event,
        } satisfies SortChangeDetail,
      }),
    );
  }

  /** 执行 DOM 变更并对受影响容器的其余直接子项做 FLIP（capture → 取消旧动画 → mutate → 按视觉差值过渡） */
  private __withFlip(item: Element, containers: (Element | null | undefined)[], mutate: () => void): void {
    const scope = new Set<Element>();
    for (const c of containers) if (c) scope.add(c);
    const oldRects = new Map<Element, DOMRect>();
    for (const c of scope) {
      for (const ch of Array.from(c.children)) {
        if (ch === item || ch.hasAttribute('data-sort-ghost')) continue;
        oldRects.set(ch, ch.getBoundingClientRect());
      }
    }
    for (const el of oldRects.keys()) this.__cancelFlip(el);
    mutate();
    const duration = this.__animDuration();
    if (duration <= 0) return;
    for (const [el, oldRect] of oldRects) {
      if (!el.isConnected || typeof el.animate !== 'function') continue;
      const nr = el.getBoundingClientRect();
      const dx = oldRect.left - nr.left;
      const dy = oldRect.top - nr.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      const from = { translate: `${dx}px ${dy}px` } as unknown as Keyframe;
      const to = { translate: '0px 0px' } as unknown as Keyframe;
      const anim = el.animate([from, to], { duration, easing: FLIP_EASING });
      this.__flips.set(el, anim);
      anim.finished.then(
        () => {
          if (this.__flips.get(el) === anim) this.__flips.delete(el);
        },
        () => {
          /* 被新动画取消时忽略 */
        },
      );
    }
  }

  private __cancelFlip(el: Element): void {
    const anim = this.__flips.get(el);
    if (!anim) return;
    this.__flips.delete(el);
    try {
      anim.cancel();
    } catch {
      /* ignore */
    }
  }

  /* ------------------------------ 结束 / 取消 / 落回 ------------------------------ */

  private __finishDrag(canceled: boolean, originalEvent: Event | null): void {
    const g = this.__state;
    if (!g) return;
    const wasDragging = g.dragging;
    window.removeEventListener('pointermove', this.__onPointerMove);
    window.removeEventListener('pointerup', this.__onPointerUp);
    window.removeEventListener('pointercancel', this.__onPointerCancel);
    if (!wasDragging) {
      this.__state = null;
      if (activeOwner === this) activeOwner = null;
      return;
    }
    window.removeEventListener('keydown', this.__onKeyDown, true);
    window.removeEventListener('blur', this.__onWindowBlur);
    window.removeEventListener('selectstart', this.__preventSelect, true);
    if (this.hasPointerCapture?.(g.pointerId)) {
      try {
        this.releasePointerCapture(g.pointerId);
      } catch {
        /* ignore */
      }
    }
    this.__restoreBody();
    this.removeAttribute('data-sort-active');
    this.removeAttribute('data-sort-over');
    g.target.removeAttribute('data-sort-over');
    g.source.removeAttribute('data-sort-over');
    if (canceled) this.__restoreOrigin(g);
    const finalParent = g.item.parentElement;
    const finalContainer = finalParent instanceof XSortable ? finalParent : g.originParent;
    const finalIndex = XSortable.__eligibleChildren(finalContainer).indexOf(g.item);
    const moved = !canceled && (finalContainer !== g.originParent || finalIndex !== g.fromIndex);
    const toIndex = canceled ? g.fromIndex : finalIndex;
    this.__state = null;
    if (activeOwner === this) activeOwner = null;
    // 拖完紧跟的 click 多为误触（如 item 内可点区域），拦掉一次
    this.__armClickGuard();
    this.__settleGhost(g);
    this.dispatchEvent(
      new CustomEvent('x-sort-end', {
        bubbles: true,
        composed: true,
        detail: {
          item: g.item,
          from: g.originParent,
          to: canceled ? g.originParent : finalContainer,
          fromIndex: g.fromIndex,
          toIndex,
          moved,
          canceled,
          originalEvent,
        } satisfies SortEndDetail,
      }),
    );
  }

  /** 取消时把 item 精确还原回原容器原位置（originNext 仍在时插回它之前，否则按原子索引兜底） */
  private __restoreOrigin(g: SortGesture): void {
    const item = g.item;
    const parent = g.originParent;
    if (item.parentElement === parent && item.nextElementSibling === g.originNext) return;
    this.__withFlip(item, [g.source, item.parentElement, parent], () => {
      if (g.originNext && g.originNext.parentElement === parent) {
        parent.insertBefore(item, g.originNext);
      } else if (!g.originNext) {
        parent.appendChild(item);
      } else {
        const rest = Array.from(parent.children).filter((el) => el !== item);
        const ref = rest[g.originChildIndex] ?? null;
        if (ref) parent.insertBefore(item, ref);
        else parent.appendChild(item);
      }
    });
  }

  /** 松手后幽灵层动画落回占位矩形并显形；结束后移除幽灵与 data-sort-dragging */
  private __settleGhost(g: SortGesture): void {
    const clone = g.ghost;
    const startRect = g.ghostStartRect;
    const item = g.item;
    g.ghost = null;
    finishActiveSettle();
    if (!clone || !startRect) {
      item.removeAttribute('data-sort-dragging');
      return;
    }
    const duration = this.__animDuration();
    if (duration <= 0 || typeof clone.animate !== 'function') {
      clone.remove();
      item.removeAttribute('data-sort-dragging');
      return;
    }
    const targetRect = item.getBoundingClientRect();
    const toDx = targetRect.left - startRect.left;
    const toDy = targetRect.top - startRect.top;
    const anim = clone.animate(
      [
        { transform: `translate(${g.ghostDx}px, ${g.ghostDy}px) scale(1.02)` },
        { transform: `translate(${toDx}px, ${toDy}px) scale(1)` },
      ],
      { duration, easing: FLIP_EASING },
    );
    const record: SettleRecord = { clone, item, anim, source: g.source };
    activeSettle = record;
    const done = (): void => {
      if (activeSettle !== record) return;
      activeSettle = null;
      clone.remove();
      item.removeAttribute('data-sort-dragging');
    };
    anim.finished.then(done, done);
  }

  /* ------------------------------ 全局状态与兜底 ------------------------------ */

  /** 拖拽期间临时压掉全局光标/选区（保存原值，结束精确还原，不破坏消费者样式） */
  private __saveBody(): void {
    const body = document.body;
    if (!body || this.__savedBody) return;
    this.__savedBody = { cursor: body.style.cursor, userSelect: body.style.userSelect };
    body.style.cursor = 'grabbing';
    body.style.userSelect = 'none';
  }

  private __restoreBody(): void {
    const saved = this.__savedBody;
    this.__savedBody = null;
    if (!saved || !document.body) return;
    document.body.style.cursor = saved.cursor;
    document.body.style.userSelect = saved.userSelect;
  }

  /** 拦截拖拽结束后紧跟的一次 click（捕获阶段，本次事件循环内未出现 click 则自动撤防） */
  private __armClickGuard(): void {
    this.__clickGuard = true;
    window.addEventListener('click', this.__onClickCapture, true);
    setTimeout(() => this.__clearClickGuard(), 0);
  }

  private __clearClickGuard(): void {
    if (!this.__clickGuard) return;
    this.__clickGuard = false;
    window.removeEventListener('click', this.__onClickCapture, true);
  }

  private __onClickCapture = (event: Event): void => {
    if (!this.__clickGuard) return;
    this.__clickGuard = false;
    window.removeEventListener('click', this.__onClickCapture, true);
    event.preventDefault();
    event.stopPropagation();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'x-sortable': XSortable;
  }
}

export { XSortable };
export default define(XSortable);
