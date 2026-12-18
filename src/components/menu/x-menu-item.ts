/**
 * x-menu-item —— 菜单项（叶子），导航菜单分类。
 *
 * 整行可点击，基于原生 <button role="menuitem">，天然可 Tab 聚焦、Enter/Space 触发。
 * `disabled` 控制是否可点击（如"规划中"项）；`active`（反射）为选中态；`note` 为右侧备注，
 * 也可用 slot="note" 放自定义徽标；slot="icon" 放图标（缺省不占位）。
 * rail 窄栏态：有图标显图标；无图标时自动以「短标签徽标」兜底（默认取标签前两字符，
 * 可用 `abbr` 自定义），文字 sr-only 保留可访问名，按钮 title 悬停显示全名。
 * 点击（未禁用时）向上冒泡内部事件 `x-menu-item-activate`，由祖先 <x-menu> 统一协调单选。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import menuItemStyles from './x-menu-item.css?inline';

class XMenuItem extends XBaseElement {
  static tag = 'x-menu-item';

  static properties: Record<string, PropertyOptions> = {
    /** 菜单项键值（点击激活时回报给 x-menu，反射） */
    value: { type: 'String', reflect: true, default: '' },
    /** 右侧弱化备注文本（如快捷键或状态词） */
    note: { type: 'String', default: '' },
    /** 禁用该菜单项（反射） */
    disabled: { type: 'Boolean', reflect: true, default: false },
    /** 当前激活态（由 x-menu 协调，反射） */
    active: { type: 'Boolean', reflect: true, default: false },
    /** 窄栏轨道态（隐藏文字只留图标或短标签徽标，反射） */
    rail: { type: 'Boolean', reflect: true, default: false },
    /** 窄栏无图标时的短标签（留空自动取标签文本前两字符） */
    abbr: { type: 'String', reflect: true, default: '' },
  };

  static styles = [menuItemStyles];

  declare value: string;
  declare note: string;
  declare disabled: boolean;
  declare active: boolean;
  declare rail: boolean;
  declare abbr: string;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    return html`<button
      class="base"
      part="base"
      type="button"
      role="menuitem"
      disabled=${this.derive(() => this.disabled)}
      aria-current=${this.derive(() => (this.active ? 'page' : undefined))}
    ><slot name="icon"></slot><span class="abbr" part="abbr" aria-hidden="true"></span><span class="label" part="label"><slot></slot></span><span class="note" part="note">${this.derive(() => this.note)}<slot name="note"></slot></span></button>`;
  }

  protected firstUpdated(): void {
    this.shadowRoot!.querySelector('.base')!.addEventListener('click', this.__onClick);
    this.shadowRoot!.querySelectorAll('slot').forEach((s) => s.addEventListener('slotchange', this.__onSlotChange));
    this.__syncRail();
  }

  protected override updated(): void {
    this.__syncRail();
  }

  override disconnectedCallback(): void {
    const base = this.shadowRoot?.querySelector('.base');
    if (base) base.removeEventListener('click', this.__onClick);
    this.shadowRoot?.querySelectorAll('slot').forEach((s) => s.removeEventListener('slotchange', this.__onSlotChange));
    super.disconnectedCallback();
  }

  /** 未禁用时冒泡内部激活事件（不 composed，仅在同一 light DOM 树内由 x-menu 接住） */
  private __onClick = (): void => {
    if (this.disabled) return;
    this.dispatchEvent(
      new CustomEvent('x-menu-item-activate', { bubbles: true, detail: { value: this.value } }),
    );
  };

  /**
   * rail 窄栏态：记录是否提供图标（data-has-icon），无图标时填短标签徽标；
   * 文字改用 sr-only 保留可访问名，按钮补 title 悬停显示完整标签。
   */
  private __syncRail(): void {
    const base = this.shadowRoot?.querySelector('.base');
    if (!base) return;
    const hasIcon = !!this.querySelector(':scope > [slot="icon"]');
    this.toggleAttribute('data-has-icon', hasIcon);
    const abbr = this.shadowRoot?.querySelector('.abbr');
    if (abbr) abbr.textContent = hasIcon ? '' : this.__abbrText();
    const label = this.__labelText();
    if (this.rail && label) base.setAttribute('title', label);
    else base.removeAttribute('title');
  }

  private __onSlotChange = (): void => {
    this.__syncRail();
  };

  /** 短标签：优先 abbr 属性；否则取标签首词的前两字符（中文取两字，英文取前两字母） */
  private __abbrText(): string {
    const custom = (this.abbr || '').trim();
    if (custom) return custom;
    const label = this.__labelText();
    if (!label) return '';
    const first = label.split(' ')[0] || label;
    if (/^[\x20-\x7e]+$/.test(first)) {
      const alnum = first.replace(/[^A-Za-z0-9]/g, '');
      if (alnum) return alnum.charAt(0).toUpperCase() + alnum.slice(1, 2).toLowerCase();
    }
    return Array.from(first).slice(0, 2).join('');
  }

  /** 取默认插槽（标签）文本：跳过带 slot 属性的光 DOM 子节点（图标/备注） */
  private __labelText(): string {
    let out = '';
    for (const node of Array.from(this.childNodes)) {
      if (node.nodeType === Node.ELEMENT_NODE && (node as Element).hasAttribute('slot')) continue;
      out += node.textContent || '';
    }
    return out.replace(/\s+/g, ' ').trim();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-menu-item': XMenuItem;
  }
}

export { XMenuItem };
export default define(XMenuItem);
