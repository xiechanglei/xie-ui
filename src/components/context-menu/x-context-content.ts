/**
 * x-context-content —— 右键菜单内容容器（反馈分类，x-context-menu 的配套部件）。
 *
 * 把菜单行归组：`<x-context-item>` 们收进本容器，容器自动挂 `slot="content"`（即面板槽，同
 * x-dropdown-content 那套约定；宿主默认插槽留给「可被右击的区域内容」），
 * 并声明 `role="menu"`（行件自带 role="menuitem"，两者配成合法 ARIA 结构）。
 * `label` 可选：给一段分组小标题（长菜单分节，如「编辑」「插入」）；容器也可嵌在另一个容器里，
 * 此时不再挂面板槽而是落进父容器的默认插槽。
 *
 * 纯容器不带开关行为：点击判定、`x-select` 派发与收起由宿主 x-context-menu 负责，
 * 届时的 detail.item 是被点的 x-context-item（本容器的直接子级），不是本容器。
 *
 * 兼容：不裹本容器、直接把 `<x-context-item>` 们挂 `slot="content"` 的平铺写法同样有效。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import contentStyles from './x-context-content.css?inline';

class XContextContent extends XBaseElement {
  static tag = 'x-context-content';

  static properties: Record<string, PropertyOptions> = {
    /** 分节标题文本（可省略） */
    label: { type: 'String', reflect: true, default: '' },
  };

  static styles = [contentStyles];

  declare label: string;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  /**
   * 面板槽声明只在「宿主的直属子级」时自动挂（x-context-menu 沿用 x-popover 结构：content 即面板内容）。
   * 嵌在另一个容器里（分节套分节）时必须走父容器的默认插槽——留着 slot="content" 会因父容器内
   * 没有同名插槽而整节不进渲染树（子项全部不可见）。
   */
  connectedCallback(): void {
    const parent = this.parentElement;
    const underHost = !parent || parent.tagName === 'X-CONTEXT-MENU';
    if (underHost) {
      if (!this.hasAttribute('slot')) this.setAttribute('slot', 'content');
    } else {
      this.removeAttribute('slot');
    }
    super.connectedCallback();
  }

  protected render(): TemplateResult {
    return html`<div class="group" part="group" role="menu"
      ><span class="title" part="title">${this.derive(() => this.label)}</span
      ><slot></slot
    ></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-context-content': XContextContent;
  }
}

export { XContextContent };
export default define(XContextContent);
