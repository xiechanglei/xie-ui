/**
 * x-drawer —— 通用抽屉浮层（反馈与浮层分类）。
 *
 * 从视口边缘（默认右）滑入的面板 + 遮罩，用于承载设置面板、详情、表单等浮层内容。
 * 通过 `open` 属性（反射）驱动显隐；点遮罩 / 按 Esc / header 关闭按钮触发可取消的 `x-close`。
 * footer 里的按钮不必手写 click 派发：`<x-button command="close">` 即向上递交、由本件认领后 hide()。
 * 面板为纵向 flex 容器，直接子元素排布：`<x-drawer-header>` / `<x-drawer-footer>` 固定顶/底，
 * 其余内容占据中部并自动滚动、内衬留白（见组件 CSS 的 ::slotted 规则）。
 * 面板视觉（背景/阴影/宽度）由全局令牌驱动，随主题实时联动。
 *
 * 快捷用法：只写 `title` / `subtitle`（不放 header 子元素）时，抽屉自动生成一个带关闭按钮的
 * `<x-drawer-header>`；一旦 light DOM 里出现了显式 `<x-drawer-header>`，自动头部让位（hidden）。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
// 滚动锁、Esc 关闭栈与焦点陷阱与对话框共用（计数/栈/陷阱必须在浮层之间唯一，见 core/overlay.ts）
import {
  lockPageScroll,
  unlockPageScroll,
  popOverlayCloser,
  pushOverlayCloser,
  releaseFocus,
  trapFocus,
} from '../../core/overlay.js';
import '../../tokens/index.js';
// 自动头部依赖 x-drawer-header（副作用注册）：其关闭按钮向上递交 close 命令、由本件认领后 hide()
import './x-drawer-header.js';
import drawerStyles from './x-drawer.css?inline';

export type DrawerPlacement = 'left' | 'right';

class XDrawer extends XBaseElement {
  static tag = 'x-drawer';

  static properties: Record<string, PropertyOptions> = {
    /** 是否打开（反射，受控显隐开关） */
    open: { type: 'Boolean', reflect: true, default: false },
    /** 滑入方向（left / right，默认 right） */
    placement: { type: 'String', reflect: true, default: 'right' },
    /** 抽屉宽度（CSS 长度，默认 440px） */
    width: { type: 'String', default: '440px' },
    /** 打开时锁定页面滚动（默认 true） */
    lockScroll: { type: 'Boolean', default: true },
    /** 抽屉无障碍名（role=dialog 的 aria-label） */
    label: { type: 'String', default: '' },
    /** 快捷头部标题（也可用 XDrawerHeader 插槽） */
    title: { type: 'String', default: '' },
    /** 快捷头部副标题 */
    subtitle: { type: 'String', default: '' },
  };

  static styles = [drawerStyles];

  /** 认领 close 命令（见 core/command.ts）：footer 里的 `<x-button command="close">` 与头部关闭按钮都走这条回到 hide() */
  static commands = { close: 'hide' };

  declare open: boolean;
  declare placement: DrawerPlacement;
  declare width: string;
  declare lockScroll: boolean;
  declare label: string;
  /** 快捷头部标题（也可通过 property 赋值） */
  declare title: string;
  /** 快捷头部副标题 */
  declare subtitle: string;

  private __locked = false;

  /** light DOM 里是否已有显式 <x-drawer-header>（有则自动头部让位） */
  private __hasSlottedHeader = this.__signal<boolean>(false);

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    return html`<div class="scrim" part="scrim"></div>
      <div
        class="panel"
        part="panel"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        aria-label=${this.derive(() => this.label || this.title || undefined)}
      >
        <x-drawer-header
          class="auto-header"
          part="header"
          show-close
          subtitle=${this.derive(() => this.subtitle)}
          hidden=${this.derive(
            () => (this.__hasSlottedHeader.value || !(this.title || this.subtitle) ? '' : undefined),
          )}
          >${this.derive(() => this.title)}</x-drawer-header
        >
        <slot></slot>
      </div>`;
  }

  /** title 与原生全局属性同名：把值搬进 property 后立刻移除宿主 attribute，
      否则浏览器会把抽屉标题当 tooltip 浮在内容上（无障碍命名走 panel 的 aria-label）。
      因此 attribute 置 null 的回写不能进基类，否则会把刚拿到的值清掉。 */
  override attributeChangedCallback(name: string, _old: string | null, value: string | null): void {
    if (name === 'title') {
      if (value !== null) {
        this.title = value;
        this.removeAttribute('title');
      }
      return;
    }
    super.attributeChangedCallback(name, _old, value);
  }

  protected firstUpdated(): void {
    this.__scrim().addEventListener('click', () => this.hide());
    // 监听默认插槽：显式 header 可能是后续动态插入的
    const slot = this.shadowRoot!.querySelector('slot')!;
    slot.addEventListener('slotchange', () => this.__syncHeader());
    this.__syncHeader();
    this.__sync();
  }

  protected override updated(): void {
    this.__sync();
  }

  override disconnectedCallback(): void {
    popOverlayCloser(this.__closeByUser);
    this.__releaseLock();
    releaseFocus(this);
    super.disconnectedCallback();
  }

  /** 打开抽屉 */
  show(): void {
    if (!this.open) this.open = true;
  }

  /** 关闭抽屉：先派发可取消的 x-close，未被 preventDefault 才真正关闭 */
  hide(): void {
    if (!this.open) return;
    const ok = this.dispatchEvent(
      new CustomEvent('x-close', { bubbles: true, composed: true, cancelable: true }),
    );
    if (!ok) return;
    this.open = false;
  }

  toggle(): void {
    this.open ? this.hide() : this.show();
  }

  /**
   * 用户请求关闭的唯一入口（Esc 走浮层栈回调）。
   * 抽屉没有 closable 旋钮，故等价于 hide()；抽出来是为了与对话框共用一套 Esc 栈。
   */
  private __closeByUser = (): void => {
    this.hide();
  };

  /** 取得 shadow 内的遮罩层 */
  private __scrim(): HTMLElement {
    return this.shadowRoot!.querySelector('.scrim')!;
  }

  /** 取得 shadow 内的面板（焦点陷阱的聚焦兑底对象，tabindex=-1） */
  private __panel(): HTMLElement {
    return this.shadowRoot!.querySelector('.panel')!;
  }

  /** 登记 light DOM 里是否存在显式 header（信号驱动自动头部 hidden） */
  private __syncHeader(): void {
    const slot = this.shadowRoot!.querySelector('slot')!;
    this.__hasSlottedHeader.value = slot
      .assignedElements()
      .some((el) => el.tagName === 'X-DRAWER-HEADER');
  }

  /** 依据 open / width 同步内联宽度变量、Esc 栈与滚动锁 */
  private __sync(): void {
    this.style.setProperty('--_drawer-width', this.width || '440px');
    // 打开即入栈、关闭即出栈：一次 Esc 只关最上面那层浮层（入栈幂等，updated 多次调用无妨）
    if (this.open) {
      pushOverlayCloser(this.__closeByUser);
      // 焦点陷阱同样幂等，由 overlay 内部按实例去重；打开锁 Tab + 自动聚焦，关闭归还来源焦点
      trapFocus(this.__panel(), this);
    } else {
      popOverlayCloser(this.__closeByUser);
      releaseFocus(this);
    }
    if (!this.lockScroll) {
      this.__releaseLock();
      return;
    }
    if (this.open && !this.__locked) {
      this.__locked = true;
      lockPageScroll();
    } else if (!this.open && this.__locked) {
      this.__releaseLock();
    }
  }

  private __releaseLock(): void {
    if (this.__locked) {
      this.__locked = false;
      unlockPageScroll();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-drawer': XDrawer;
  }
}

export { XDrawer };
export default define(XDrawer);
