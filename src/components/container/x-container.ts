/**
 * x-container —— 应用外壳 / 布局容器（布局分类）。
 *
 * 面向后台常见的「侧栏 + 内容」骨架：可选 header、sidebar 侧栏、默认（主内容）、可选 footer。
 * 交互模型按宽度拆成两套，互不混用：
 *
 *  - 桌面（宿主宽度 ≥ mobileBreakpoint）：
 *      `rail` 是侧栏持久折叠为窄栏（rail 轨道态）的唯一数据源，下沉给子树里的 x-logo 与
 *      x-menu（它们各自再响应 / 扇出），全链路用「反射布尔属性 + :host([rail]) CSS」。
 *      rail 是「图标导航态」：菜单项有 slot="icon" 时显图标，无图标时由 x-menu-item
 *      自动以短标签徽标（前两字符，可用 abbr 自定义）兜底，不要求为了折叠强加图标。
 *  - 移动（宿主宽度 < mobileBreakpoint，内部挂在宿主上的 data-mobile 标记）：
 *      侧栏改为 off-canvas 抽屉（覆盖层 + 遮罩），不占网格列；`sidebarOpen` 控开合，
 *      抽屉内始终按完整菜单渲染（忽略桌面 rail），默认关闭，打开时登记浮层栈（Esc 关）
 *      + 焦点陷阱，关闭路径：遮罩 / Esc / 选中菜单项（closeOnSelect）/ 外部调用。
 *
 * 插槽：
 *  - header    顶部区（存在才渲染容器，用 slotchange 检测）
 *  - sidebar   侧栏（放 x-logo + x-menu 等）
 *  - (默认)    主内容区（自身滚动）
 *  - footer    底部区（存在才渲染）
 *
 * 属性：
 *  - rail             桌面侧栏是否折叠为窄栏（Boolean 反射，默认 false）
 *  - side             侧栏方位（'left' | 'right'，默认 left，反射）
 *  - sidebarWidth     展开宽度（默认 '260px'）
 *  - railWidth        折叠宽度（默认 '68px'）
 *  - collapsible      是否显示内置触发按钮（Boolean 反射，默认 true；关闭请写 property
 *                     `el.collapsible = false`，Vue 用 `:collapsible="false"`；只隐按钮——
 *                     rail / sidebarOpen 与 toggle*() 照常可用）
 *  - sidebarOpen      移动端抽屉是否打开（Boolean 反射，默认 false；属性 sidebar-open）
 *  - mobileBreakpoint 移动断点（宿主自身宽度的像素阈值，默认 768；设 0 关闭移动模式）
 *  - closeOnSelect    移动端抽屉内选中菜单项（x-select）后自动关闭（Boolean 默认 true）
 *
 * 方法：
 *  - toggleRail(force?)  桌面端切换折叠（移动端为空操作）
 *  - showSidebar() / hideSidebar() / toggleSidebar()
 *      移动端开合抽屉；桌面端 toggleSidebar() 等价 toggleRail()
 *  - scrollContentTop()  主内容区回到顶部
 *
 * 事件：
 *  - x-rail-change    桌面折叠态变化（detail:{ rail }）
 *  - x-sidebar-change 移动抽屉开合变化（detail:{ open, mode:'drawer' }）
 *  均 composed bubbles，供外部持久化。
 *
 * 高度约定：宿主 `height:100%` 吃满父元素，要求祖先链给出确定高度（应用外壳典型做法：
 * `html,body{height:100%}`，或把容器放进定高的 grid/flex 区域）。内部用
 * `grid-template-rows: auto minmax(0,1fr) auto` 把中间行严格锁在剩余空间——若写成 `1fr`
 * （= minmax(auto,1fr)），auto 最小值会让该行长到内容高、撑破宿主产生整页滚动条；
 * 溢出全部交给 .main / .sidebar__scroll 内部滚动。两处滚动条用 `scrollbar-gutter: stable`
 * 常驻预留轨道槽，内容在可滚/不可滚阈值间切换时不回流、不抖动。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import { popOverlayCloser, pushOverlayCloser, releaseFocus, trapFocus } from '../../core/overlay.js';
import '../../tokens/index.js';
// 依赖图标组件（副作用注册 x-icon）：折叠钮箭头与移动端汉堡钮取自内置图标注册表
import '../icon/x-icon.js';
import containerStyles from './x-container.css?inline';

export type ContainerSide = 'left' | 'right';

class XContainer extends XBaseElement {
  static tag = 'x-container';

  static properties: Record<string, PropertyOptions> = {
    rail: { type: 'Boolean', reflect: true, default: false },
    side: { type: 'String', reflect: true, default: 'left' },
    sidebarWidth: { type: 'String', default: '260px' },
    railWidth: { type: 'String', default: '68px' },
    collapsible: { type: 'Boolean', reflect: true, default: true },
    sidebarOpen: { type: 'Boolean', reflect: true, default: false },
    mobileBreakpoint: { type: 'Number', default: 768 },
    closeOnSelect: { type: 'Boolean', default: true },
  };

  static styles = [containerStyles];

  declare rail: boolean;
  declare side: ContainerSide;
  declare sidebarWidth: string;
  declare railWidth: string;
  declare collapsible: boolean;
  declare sidebarOpen: boolean;
  declare mobileBreakpoint: number;
  declare closeOnSelect: boolean;

  /** 宿主观测到的宽度（px，0 表示尚未测量/隐藏） */
  private __width = 0;
  /** 当前是否处于移动（抽屉）模式 */
  private __mobile = false;
  private __ro?: ResizeObserver;
  /** 抽屉当前是否处于打开态（内部镜像，用于识别开合边沿） */
  private __drawerOpen = false;
  /** 打开抽屉前的来源焦点（穿透 shadow 的真实可聚焦件），关闭时归还 */
  private __opener: HTMLElement | null = null;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    return html`<div class="grid" part="base">
      <header class="header" part="header">
        <button class="mobile-toggle" part="mobile-toggle" type="button" aria-label="打开侧栏" aria-expanded=${this.derive(() => (this.sidebarOpen ? 'true' : 'false'))}><x-icon name="menu"></x-icon></button>
        <div class="header__inner"><slot name="header"></slot></div>
      </header>
      <aside class="sidebar" part="sidebar" tabindex="-1">
        <div class="sidebar__scroll"><slot name="sidebar"></slot></div>
        <button
          class="rail-toggle"
          part="rail-toggle"
          type="button"
          aria-label=${this.derive(() => (this.rail ? '展开侧栏' : '折叠侧栏'))}
          hidden=${this.derive(() => (this.collapsible ? undefined : ''))}
        ><x-icon name="chevrons-right"></x-icon></button>
      </aside>
      <div class="scrim" part="scrim"></div>
      <main class="main" part="main"><slot></slot></main>
      <footer class="footer" part="footer"><slot name="footer"></slot></footer>
    </div>`;
  }

  protected firstUpdated(): void {
    const sr = this.shadowRoot!;
    sr.querySelector('.rail-toggle')!.addEventListener('click', this.__onToggle);
    sr.querySelector('.scrim')!.addEventListener('click', this.__onScrimClick);
    sr.querySelector('.mobile-toggle')!.addEventListener('click', this.__onMobileToggle);
    this.addEventListener('x-select', this.__onSelect);
    const header = sr.querySelector('slot[name="header"]')!;
    const footer = sr.querySelector('slot[name="footer"]')!;
    header.addEventListener('slotchange', this.__syncFilled);
    footer.addEventListener('slotchange', this.__syncFilled);
    // 初始宽度同步读取一次，避免首帧先按桌面布局再跳成移动抽屉
    this.__width = this.getBoundingClientRect().width;
    if (typeof ResizeObserver !== 'undefined') {
      this.__ro = new ResizeObserver((entries) => {
        const w = entries[entries.length - 1]?.contentRect.width ?? 0;
        if (w <= 0) return; // 隐藏/未布局时忽略，避免误判进移动模式
        this.__width = w;
        this.__sync();
      });
      this.__ro.observe(this);
    }
    this.removeAttribute('data-ready');
    this.__sync();
    // 首帧先关闭过渡让初始态无动画落地（尤其移动端抽屉初始隐藏），再放开后续交互过渡
    void this.offsetWidth;
    this.toggleAttribute('data-ready', true);
  }

  protected override updated(): void {
    this.__sync();
  }

  override disconnectedCallback(): void {
    const sr = this.shadowRoot;
    sr?.querySelector('.rail-toggle')?.removeEventListener('click', this.__onToggle);
    sr?.querySelector('.scrim')?.removeEventListener('click', this.__onScrimClick);
    sr?.querySelector('.mobile-toggle')?.removeEventListener('click', this.__onMobileToggle);
    this.removeEventListener('x-select', this.__onSelect);
    sr?.querySelector('slot[name="header"]')?.removeEventListener('slotchange', this.__syncFilled);
    sr?.querySelector('slot[name="footer"]')?.removeEventListener('slotchange', this.__syncFilled);
    this.__ro?.disconnect();
    this.__ro = undefined;
    popOverlayCloser(this.__closeByUser);
    const sidebar = this.shadowRoot?.querySelector<HTMLElement>('.sidebar');
    if (sidebar) releaseFocus(sidebar);
    if (this.__mobile) {
      this.__mobile = false;
      this.removeAttribute('data-mobile');
      this.removeAttribute('data-mobile-trigger');
    }
    this.__drawerOpen = false;
    this.__opener = null;
    this.removeAttribute('data-ready');
    if (this.sidebarOpen) this.sidebarOpen = false;
    super.disconnectedCallback();
  }

  /** 切换桌面侧栏折叠；force 可显式指定目标态（移动端为空操作） */
  toggleRail(force?: boolean): void {
    if (this.__mobile) return;
    this.rail = force ?? !this.rail;
    this.dispatchEvent(
      new CustomEvent('x-rail-change', { bubbles: true, composed: true, detail: { rail: this.rail } }),
    );
  }

  /** 移动端打开侧栏抽屉（桌面端为空操作；桌面折叠请用 toggleRail） */
  showSidebar(): void {
    if (!this.__mobile) return;
    this.__setDrawerOpen(true);
  }

  /** 移动端关闭侧栏抽屉（桌面端为空操作） */
  hideSidebar(): void {
    if (!this.__mobile) return;
    this.__setDrawerOpen(false);
  }

  /** 统一开关：移动端开合抽屉，桌面端切换 rail */
  toggleSidebar(): void {
    if (!this.__mobile) {
      this.toggleRail();
      return;
    }
    this.__setDrawerOpen(!this.sidebarOpen);
  }

  /** 主内容区滚动回顶部 */
  scrollContentTop(): void {
    const main = this.shadowRoot?.querySelector('.main');
    if (main) main.scrollTop = 0;
  }

  /** 打开/关闭移动端抽屉并派发 x-sidebar-change */
  private __setDrawerOpen(open: boolean): void {
    if (this.sidebarOpen === open) return;
    this.sidebarOpen = open;
    this.dispatchEvent(
      new CustomEvent('x-sidebar-change', {
        bubbles: true,
        composed: true,
        detail: { open, mode: 'drawer' },
      }),
    );
  }

  /** 依据 header/footer 是否有内容，开关宿主上的 data-* 标记（CSS 据此显隐其容器） */
  private __syncFilled = (): void => {
    const sr = this.shadowRoot!;
    const has = (name: string) =>
      (sr.querySelector(`slot[name="${name}"]`) as HTMLSlotElement | null)
        ?.assignedNodes({ flatten: true })
        .some((n) => n.nodeType === Node.ELEMENT_NODE || (n.nodeType === Node.TEXT_NODE && !!n.textContent?.trim()));
    this.toggleAttribute('data-header', !!has('header'));
    this.toggleAttribute('data-footer', !!has('footer'));
  };

  /** 同步模式/宽度/rail 下沉/抽屉浮层状态 */
  private __sync(): void {
    // 1) 依据宿主自身宽度切换桌面/移动模式（容器可嵌在局部区域，比视口媒体查询更准确）
    const bp = Number(this.mobileBreakpoint) || 0;
    const mobile = bp > 0 && this.__width > 0 && this.__width < bp;
    if (mobile !== this.__mobile) {
      this.__mobile = mobile;
      this.toggleAttribute('data-mobile', mobile);
      // 模式切换收敛：进入移动端或回到桌面时抽屉都从关闭开始（桌面 rail 状态保持不变）
      if (this.sidebarOpen) this.sidebarOpen = false;
    }
    this.toggleAttribute('data-mobile-trigger', this.__mobile && this.collapsible);

    // 2) rail 下沉（移动端抽屉内始终按展开状态渲染完整菜单，忽略桌面 rail）
    const effRail = !this.__mobile && this.rail;

    // 3) 侧栏轨道宽度（移动抽屉始终按展开宽度渲染完整菜单）
    const w = this.__mobile
      ? this.sidebarWidth || '260px'
      : effRail
        ? this.railWidth || '68px'
        : this.sidebarWidth || '260px';
    this.style.setProperty('--_side-w', w);
    this.__syncFilled();
    this.__syncRail(effRail);

    // 4) 移动端抽屉打开时登记浮层栈（Esc 关）与焦点陷阱；开合边沿负责记/还来源焦点
    const open = this.__mobile && this.sidebarOpen;
    const sidebar = this.shadowRoot?.querySelector<HTMLElement>('.sidebar');
    if (!sidebar) return;
    const wasOpen = this.__drawerOpen;
    this.__drawerOpen = open;
    if (open) {
      if (!wasOpen) this.__captureOpener();
      pushOverlayCloser(this.__closeByUser);
      trapFocus(sidebar, sidebar);
    } else {
      popOverlayCloser(this.__closeByUser);
      releaseFocus(sidebar);
      if (wasOpen) this.__restoreOpener();
    }
  }

  /** 记录打开抽屉前焦点所在的真实可聚焦件（仅限容器自身 shadow 或 light DOM 内） */
  private __captureOpener(): void {
    let el: Element | null = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    const inside =
      !!el &&
      (this.contains(el) || (this.shadowRoot?.contains(el) ?? false)) &&
      el !== this;
    this.__opener = inside && el instanceof HTMLElement ? el : null;
  }

  /** 关闭抽屉后把焦点还给来源件（通常是 header 里的汉堡钮） */
  private __restoreOpener(): void {
    const el = this.__opener;
    this.__opener = null;
    if (el && el.isConnected && el.getClientRects().length) el.focus();
  }

  /**
   * 把 rail 下沉给「侧栏插槽」内的 x-logo / x-menu（限缩到 sidebar，避免误伤主内容区里的示例）。
   * 只走 sidebar 插槽的 assignedElements 及其子树，默认插槽（正文）里的菜单不受影响。
   */
  private __syncRail(rail: boolean): void {
    const slot = this.shadowRoot?.querySelector('slot[name="sidebar"]') as HTMLSlotElement | null;
    if (!slot) return;
    const targets: HTMLElement[] = [];
    slot.assignedElements({ flatten: true }).forEach((node) => {
      const el = node as HTMLElement;
      if (el.matches?.('x-logo, x-menu')) targets.push(el);
      el.querySelectorAll?.('x-logo, x-menu').forEach((child) => targets.push(child as HTMLElement));
    });
    targets.forEach((el) => {
      (el as unknown as { rail: boolean }).rail = rail;
    });
  }

  /** 浮层栈回调：用户按 Esc 请求关闭抽屉 */
  private __closeByUser = (): void => {
    this.__setDrawerOpen(false);
  };

  private __onToggle = (): void => {
    this.toggleRail();
  };

  private __onMobileToggle = (): void => {
    this.__setDrawerOpen(true);
  };

  private __onScrimClick = (): void => {
    this.__setDrawerOpen(false);
  };

  private __onSelect = (): void => {
    if (this.closeOnSelect && this.__mobile && this.sidebarOpen) this.__setDrawerOpen(false);
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'x-container': XContainer;
  }
}

export { XContainer };
export default define(XContainer);
