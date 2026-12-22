/**
 * x-draggable —— 拖动容器（布局分类）：按住整个容器或指定把手拖动，改变其位置（x/y 位移）。
 *
 * 职责单一：只管「拖动位移」这一条行为轴，与外观件正交——x-box 管面、x-flex 管排布、
 * 本件管位置交互；不内置背景/圆角/阴影，浮窗观感请往默认插槽里放 x-box 或直接覆写宿主。
 *
 * 位移实现：宿主 position: relative（流内相对偏移，不破坏布局），`fixed` 切 position: fixed
 * （视口定位，浮窗场景）；位置由宿主内联 CSS 变量 `--_x` / `--_y` 驱动 left/top——不用 transform，
 * 避免 transform 生成 fixed 包含块把内部浮层（dialog/dropdown 等）钉在宿主里。
 * 注意：位置由 x/y 全权控制，请勿在宿主上直接写 inline left/top（会被 --_x/--_y 规则让位/覆盖）。
 *
 * 属性：
 *  - x / y      当前位移（Number，默认 0，px）；可作 attribute 初值，但不反射（拖拽每帧只写
 *               property 与 CSS 变量，不 setAttribute）；程序化写入不派发事件（如越界会被 bounds 夹回）
 *  - axis       轴向锁定（反射）：both(默认) | x(仅横) | y(仅纵)
 *  - handle     把手 CSS 选择器（匹配 light DOM 后代；空 = 整个容器可拖）
 *  - bounds     边界约束（空 / none 无约束；viewport 视口；parent 父元素；或任意 CSS 选择器）
 *  - grid       网格吸附步长 px（0 = 不吸附），对可动轴按绝对值取整吸附
 *  - threshold  拖拽启动阈值 px（默认 3）：按下后移动超过它才真正起拖，避免误触吞点击
 *  - fixed      宿主 position: fixed（视口定位，此时 x/y 即相对视口左上角的坐标）
 *  - disabled   禁用拖动（反射）
 *
 * 交互与过滤：
 *  - 无 handle 时整容器可拖，但自动排除交互元素（a/button/input、库内表单组件…）与
 *    `[data-drag-ignore]` 标记区域；写了 handle 时只有把手区域起拖（把手本身可为 button/x-button），
 *    把手里再套的交互件同样不触发拖动。
 *  - pointer capture + window 级监听：指针拖出容器/窗口仍跟手；Esc、pointercancel、窗口失焦
 *    取消本次拖拽并还原到起点位置；拖拽结束后紧跟的一次 click 会被拦截（防拖完误触内部按钮）。
 *  - 拖拽结束后、程序化改 x/y、窗口 resize 时，若设了 bounds 会自动把容器夹回边界内。
 *  - 触屏：无 handle 时由宿主设 touch-action: none；用 handle 时请给把手元素加
 *    `touch-action: none; cursor: grab`（组件选择器无法跨 shadow 命中 light DOM 把手）。
 *
 * 事件（均 bubbles + composed）：
 *  - x-drag-start  可取消（preventDefault 则本次不启动拖拽）；detail { x, y, originalEvent }
 *  - x-drag        拖拽过程（位置变化时）；detail { x, y, dx, dy, originalEvent }，dx/dy 为相对本次起点的偏移
 *  - x-drag-end    结束；detail { x, y, canceled, originalEvent }（取消时已还原起点位置）
 *
 * 无障碍：拖动为指针交互，不提供键盘移动（如需键盘可达，请在内容里放按钮调 x/y 或 reset()）。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import draggableStyles from './x-draggable.css?inline';

/** 轴向锁定：both 双轴 / x 仅横向 / y 仅纵向 */
export type DraggableAxis = 'both' | 'x' | 'y';

/** 一次拖拽手势的现场快照 */
interface DragGesture {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  dragging: boolean;
  startRect: DOMRect | null;
  boundsRect: DOMRect | null;
}

/** 表单/交互元素选择器：命中则不作为拖动起点（除非它本身就是 handle） */
const INTERACTIVE =
  'a[href],area[href],button,input,select,textarea,option,label,summary,' +
  '[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"],' +
  '[role="button"],[role="slider"],[role="checkbox"],[role="switch"],[role="link"],[role="tab"],' +
  '[role="menuitem"],[role="textbox"],[role="combobox"],' +
  'x-button,x-input,x-textarea,x-select,x-checkbox,x-radio,x-checkbox-item,x-radio-item,' +
  'x-slider,x-switch,x-otp,x-file-input,x-filter';

class XDraggable extends XBaseElement {
  static tag = 'x-draggable';

  static properties: Record<string, PropertyOptions> = {
    x: { type: 'Number', default: 0 },
    y: { type: 'Number', default: 0 },
    axis: { type: 'String', reflect: true, default: 'both' },
    handle: { type: 'String', default: '' },
    bounds: { type: 'String', default: '' },
    grid: { type: 'Number', default: 0 },
    threshold: { type: 'Number', default: 3 },
    fixed: { type: 'Boolean', reflect: true, default: false },
    disabled: { type: 'Boolean', reflect: true, default: false },
  };

  static styles = [draggableStyles];

  declare x: number;
  declare y: number;
  declare axis: DraggableAxis;
  declare handle: string;
  declare bounds: string;
  declare grid: number;
  declare threshold: number;
  declare fixed: boolean;
  declare disabled: boolean;

  /** 当前手势现场（pointerdown 即建，越过阈值才 dragging=true） */
  private __gesture: DragGesture | null = null;
  /** 拖拽期间临时改写的 body 样式原值（结束/取消时还原） */
  private __savedBody: { cursor: string; userSelect: string } | null = null;
  /** 拖拽结束后待拦截的一次 click */
  private __clickGuard = false;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.addEventListener('pointerdown', this.__onPointerDown);
    this.addEventListener('dragstart', this.__onDragStart);
  }

  /** 是否正在拖拽中（只读） */
  get dragging(): boolean {
    return !!this.__gesture?.dragging;
  }

  /** 复位：中止进行中的拖拽并把 x/y 归 0（程序化写入，不派发事件） */
  reset(): void {
    if (this.__gesture) this.__finishDrag(true, null);
    this.x = 0;
    this.y = 0;
    this.__applyPosition();
  }

  protected render(): TemplateResult {
    return html`<slot></slot>`;
  }

  protected firstUpdated(): void {
    this.__syncHandleFlag();
    this.__applyPosition();
    this.__reclamp();
  }

  protected override updated(): void {
    this.__syncHandleFlag();
    // 拖拽中被禁用：立即取消并还原
    if (this.disabled && this.__gesture) this.__finishDrag(true, null);
    this.__applyPosition();
    this.__reclamp();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('resize', this.__onResize);
  }

  override disconnectedCallback(): void {
    window.removeEventListener('resize', this.__onResize);
    this.__cleanupGesture(true);
    this.__clearClickGuard();
    super.disconnectedCallback();
  }

  /** 镜像「是否配置了 handle」给 CSS：有把手时不整容器设 grab 光标与 touch-action */
  private __syncHandleFlag(): void {
    this.toggleAttribute('data-has-handle', !!(this.handle || '').trim());
  }

  /** 把 x/y 写到宿主内联变量，驱动 :host 的 left/top */
  private __applyPosition(): void {
    const x = Number.isFinite(this.x) ? this.x : 0;
    const y = Number.isFinite(this.y) ? this.y : 0;
    this.style.setProperty('--_x', `${x}px`);
    this.style.setProperty('--_y', `${y}px`);
  }

  /** 规范化轴向（非法值回落 both） */
  private __axis(): DraggableAxis {
    return this.axis === 'x' || this.axis === 'y' ? this.axis : 'both';
  }

  /** 解析 bounds 为边界矩形（无约束返回 null） */
  private __boundsRect(): DOMRect | null {
    const raw = (this.bounds || '').trim();
    if (!raw || raw === 'none') return null;
    if (raw === 'viewport') return new DOMRect(0, 0, window.innerWidth, window.innerHeight);
    if (raw === 'parent') {
      const parent = this.parentElement;
      return parent ? parent.getBoundingClientRect() : null;
    }
    try {
      const root = this.getRootNode() as Document | ShadowRoot;
      const el = (root.querySelector?.(raw) as Element | null) ?? document.querySelector(raw);
      return el ? el.getBoundingClientRect() : null;
    } catch {
      // 非法选择器当作无约束，不抛错打断消费者
      return null;
    }
  }

  /** 非拖拽时把越界位移夹回 bounds 内（程序化写 x/y、窗口 resize、bounds 变更后自动收敛） */
  private __reclamp(): void {
    if (this.__gesture?.dragging) return;
    const B = this.__boundsRect();
    if (!B) return;
    const rect = this.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return; // 未渲染/隐藏时不测量
    const axis = this.__axis();
    const x = Number.isFinite(this.x) ? this.x : 0;
    const y = Number.isFinite(this.y) ? this.y : 0;
    let nx = x;
    let ny = y;
    if (axis !== 'y') {
      const d = XDraggable.__clampDeltaTo(B.left - rect.left, B.right - rect.right);
      if (Math.abs(d) > 0.01) nx = x + d;
    }
    if (axis !== 'x') {
      const d = XDraggable.__clampDeltaTo(B.top - rect.top, B.bottom - rect.bottom);
      if (Math.abs(d) > 0.01) ny = y + d;
    }
    if (nx !== x || ny !== y) {
      this.x = nx;
      this.y = ny;
      this.__applyPosition();
    }
  }

  /** 给定可位移区间 [lo, hi]（相对当前位置的 Δ），返回应施加的 Δ：越界拉回；容器大于边界时贴左/上 */
  private static __clampDeltaTo(lo: number, hi: number): number {
    if (lo > hi) return lo;
    if (lo > 0) return lo;
    if (hi < 0) return hi;
    return 0;
  }

  /** 判断事件路径是否落在可拖区域内（handle 命中 / 整容器且不在交互件上） */
  private __isDragRegion(path: EventTarget[]): boolean {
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
      if (node === this) break;
      if (!(node instanceof Element)) continue;
      // 穿透组件 shadow 内部（只按 light DOM 里的宿主判交互），slot 本身也跳过
      if (node.getRootNode() !== root) continue;
      if (node.hasAttribute('data-drag-ignore')) return false;
      if (!handleMatcher) {
        if (this.__isInteractive(node)) return false;
      } else if (!matched) {
        if (handleMatcher(node)) matched = true;
        else if (this.__isInteractive(node)) return false;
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

  /** 是否已越过启动阈值（按可动轴算距离：锁单轴时只看该轴） */
  private __pastThreshold(dx: number, dy: number): boolean {
    const t = Number.isFinite(this.threshold) && this.threshold > 0 ? this.threshold : 0;
    const axis = this.__axis();
    const dist = axis === 'x' ? Math.abs(dx) : axis === 'y' ? Math.abs(dy) : Math.hypot(dx, dy);
    return dist >= t;
  }

  /* ------------------------------ 指针手势 ------------------------------ */

  private __onPointerDown = (event: PointerEvent): void => {
    if (this.disabled || this.__gesture) return;
    if (event.button !== 0 || event.isPrimary === false) return;
    if (event.defaultPrevented) return;
    if (!this.__isDragRegion(event.composedPath())) return;
    this.__gesture = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: Number.isFinite(this.x) ? this.x : 0,
      originY: Number.isFinite(this.y) ? this.y : 0,
      dragging: false,
      startRect: null,
      boundsRect: null,
    };
    window.addEventListener('pointermove', this.__onPointerMove);
    window.addEventListener('pointerup', this.__onPointerUp);
    window.addEventListener('pointercancel', this.__onPointerCancel);
  };

  /** 手势进行中拦掉原生 HTML5 拖拽（图片/链接/选区），否则浏览器会吞掉 pointermove */
  private __onDragStart = (event: DragEvent): void => {
    if (this.__gesture) event.preventDefault();
  };

  private __onPointerMove = (event: PointerEvent): void => {
    const g = this.__gesture;
    if (!g || event.pointerId !== g.pointerId) return;
    const dx = event.clientX - g.startClientX;
    const dy = event.clientY - g.startClientY;
    if (!g.dragging) {
      if (!this.__pastThreshold(dx, dy)) return;
      this.__beginDrag(event);
      if (!this.__gesture?.dragging) return; // x-drag-start 被取消
    }
    event.preventDefault();
    this.__moveDrag(event);
  };

  private __onPointerUp = (event: PointerEvent): void => {
    const g = this.__gesture;
    if (!g || event.pointerId !== g.pointerId) return;
    this.__finishDrag(false, event);
  };

  private __onPointerCancel = (event: PointerEvent): void => {
    const g = this.__gesture;
    if (!g || event.pointerId !== g.pointerId) return;
    this.__finishDrag(true, event);
  };

  private __onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    if (!this.__gesture?.dragging) return;
    // 拖拽中 Esc 只用于取消本次拖拽，不外泄给外层浮层
    event.preventDefault();
    event.stopPropagation();
    this.__finishDrag(true, event);
  };

  private __onWindowBlur = (): void => {
    if (this.__gesture?.dragging) this.__finishDrag(true, null);
  };

  /** 窗口尺寸变化：非拖拽时把越界位置夹回 bounds（如贴右下的浮窗在窗口缩小后收回可视区） */
  private __onResize = (): void => {
    if (this.__gesture?.dragging) return;
    this.__reclamp();
  };

  private __preventSelect = (event: Event): void => {
    if (this.__gesture?.dragging) event.preventDefault();
  };

  /** 越过阈值：正式起拖（捕获指针、置状态、派发可取消 x-drag-start、缓存几何） */
  private __beginDrag(event: PointerEvent): void {
    const g = this.__gesture!;
    g.dragging = true;
    try {
      this.setPointerCapture(g.pointerId);
    } catch {
      /* 指针已失效时忽略 */
    }
    this.setAttribute('data-dragging', '');
    this.__saveBody();
    window.addEventListener('keydown', this.__onKeyDown, true);
    window.addEventListener('blur', this.__onWindowBlur);
    window.addEventListener('selectstart', this.__preventSelect, true);
    g.startRect = this.getBoundingClientRect();
    g.boundsRect = this.__boundsRect();
    const startEvent = new CustomEvent('x-drag-start', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { x: this.x, y: this.y, originalEvent: event },
    });
    if (!this.dispatchEvent(startEvent)) {
      this.__cleanupGesture(true);
    }
  }

  /** 按指针位移计算新 x/y：轴向锁定 → 网格吸附 → 边界夹紧，写回并派发 x-drag */
  private __moveDrag(event: PointerEvent): void {
    const g = this.__gesture;
    if (!g || !g.dragging) return;
    const axis = this.__axis();
    let nx = g.originX + (event.clientX - g.startClientX);
    let ny = g.originY + (event.clientY - g.startClientY);
    // 轴向锁定
    if (axis === 'x') ny = g.originY;
    else if (axis === 'y') nx = g.originX;
    // 网格吸附（只对可动轴）
    const grid = this.grid;
    if (Number.isFinite(grid) && grid > 0) {
      if (axis !== 'y') nx = Math.round(nx / grid) * grid;
      if (axis !== 'x') ny = Math.round(ny / grid) * grid;
    }
    // 边界夹紧：以起拖时的 rect 与边界 rect 换算允许的 x/y 区间
    const B = g.boundsRect;
    const r = g.startRect;
    if (B && r) {
      if (axis !== 'y') {
        const lo = g.originX + (B.left - r.left);
        const hi = g.originX + (B.right - r.right);
        nx = lo > hi ? lo : Math.min(Math.max(nx, lo), hi);
      }
      if (axis !== 'x') {
        const lo = g.originY + (B.top - r.top);
        const hi = g.originY + (B.bottom - r.bottom);
        ny = lo > hi ? lo : Math.min(Math.max(ny, lo), hi);
      }
    }
    if (nx === this.x && ny === this.y) return;
    this.x = nx;
    this.y = ny;
    this.__applyPosition();
    this.dispatchEvent(
      new CustomEvent('x-drag', {
        bubbles: true,
        composed: true,
        detail: {
          x: nx,
          y: ny,
          dx: nx - g.originX,
          dy: ny - g.originY,
          originalEvent: event,
        },
      }),
    );
  }

  /** 结束/取消本次拖拽：清理现场 → （取消则还原起点位置）→ 派发 x-drag-end */
  private __finishDrag(canceled: boolean, originalEvent: Event | null): void {
    const g = this.__gesture;
    if (!g) return;
    const wasDragging = g.dragging;
    this.__cleanupGesture(canceled);
    if (!wasDragging) return;
    // 拖完紧跟的 click 多为误触（尤其把手是按钮时），拦掉一次
    this.__armClickGuard();
    this.dispatchEvent(
      new CustomEvent('x-drag-end', {
        bubbles: true,
        composed: true,
        detail: { x: this.x, y: this.y, canceled, originalEvent },
      }),
    );
  }

  /** 清理手势现场：摘 window 监听、释放指针捕获、恢复 body 样式与宿主位置（按需） */
  private __cleanupGesture(restore: boolean): void {
    const g = this.__gesture;
    if (!g) return;
    this.__gesture = null;
    window.removeEventListener('pointermove', this.__onPointerMove);
    window.removeEventListener('pointerup', this.__onPointerUp);
    window.removeEventListener('pointercancel', this.__onPointerCancel);
    if (!g.dragging) return;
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
    this.removeAttribute('data-dragging');
    this.__restoreBody();
    if (restore) {
      this.x = g.originX;
      this.y = g.originY;
      this.__applyPosition();
    }
  }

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
    'x-draggable': XDraggable;
  }
}

export { XDraggable };
export default define(XDraggable);
