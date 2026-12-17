/**
 * x-menu-group —— 菜单分组（分类 / 子菜单），导航菜单分类。
 *
 * 头部是分组标签（`label` + 可选 slot="icon"），`collapsible`（默认 false，需显式开启）时可点击折叠，
 * `collapsed`（反射）驱动 grid 0fr↔1fr 高度自适应动画；内容通过默认插槽承载，可再嵌套 x-menu-group 形成子菜单。
 * 折叠切换时派发 `x-toggle`（detail:{ collapsed }），供外部持久化折叠状态。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
// 依赖图标组件（副作用注册 x-icon）：折叠指示箭头统一取自内置图标注册表
import '../icon/x-icon.js';
import menuGroupStyles from './x-menu-group.css?inline';

class XMenuGroup extends XBaseElement {
  static tag = 'x-menu-group';

  static properties: Record<string, PropertyOptions> = {
    /** 分组标题 */
    label: { type: 'String', default: '' },
    /** 可折叠分组（显示折叠箭头钮，反射） */
    collapsible: { type: 'Boolean', reflect: true, default: false },
    /** 折叠态（仅 collapsible 时生效，反射） */
    collapsed: { type: 'Boolean', reflect: true, default: false },
    /** 窄栏轨道态（反射） */
    rail: { type: 'Boolean', reflect: true, default: false },
  };

  static styles = [menuGroupStyles];

  declare label: string;
  declare collapsible: boolean;
  declare collapsed: boolean;
  declare rail: boolean;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    return html`<div class="group" part="group">
      <button
        class="header"
        part="header"
        type="button"
        aria-expanded=${this.derive(() => (this.collapsible ? String(!this.collapsed) : undefined))}
        tabindex=${this.derive(() => (this.collapsible ? undefined : '-1'))}
      ><slot name="icon"></slot><span class="mini" part="mini" aria-hidden="true"></span><span class="h-label" part="label">${this.derive(() => this.label)}</span><span class="chevron" part="indicator" aria-hidden="true"><x-icon name="chevron-right"></x-icon></span></button>
      <div class="content" part="content"><div class="content-inner" part="content-inner"><slot></slot></div></div>
    </div>`;
  }

  protected firstUpdated(): void {
    this.shadowRoot!.querySelector('.header')!.addEventListener('click', this.__onHeader);
    this.__syncRail();
  }

  protected override updated(): void {
    this.__syncRail();
  }

  override disconnectedCallback(): void {
    const header = this.shadowRoot?.querySelector('.header');
    if (header) header.removeEventListener('click', this.__onHeader);
    super.disconnectedCallback();
  }

  /** 展开 / 收起（仅可折叠时生效） */
  toggle(force?: boolean): void {
    if (!this.collapsible) return;
    this.collapsed = force ?? !this.collapsed;
    this.dispatchEvent(
      new CustomEvent('x-toggle', { bubbles: true, composed: true, detail: { collapsed: this.collapsed } }),
    );
  }

  private __onHeader = (): void => {
    this.toggle();
  };

  /**
   * rail 窄栏态：头部仅显图标（有）或首字兼底（无）；隐藏分组文字与折叠箭头。
   */
  private __syncRail(): void {
    const sr = this.shadowRoot!;
    const mini = sr.querySelector('.mini');
    if (!mini) return;
    const hasIcon = !!this.querySelector('[slot="icon"]');
    this.toggleAttribute('data-has-icon', hasIcon);
    if (this.rail && !hasIcon) {
      mini.textContent = (this.label || '').trim().charAt(0).toUpperCase();
    } else {
      mini.textContent = '';
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-menu-group': XMenuGroup;
  }
}

export { XMenuGroup };
export default define(XMenuGroup);
