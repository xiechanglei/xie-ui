/**
 * x-context-item —— 右键菜单项（反馈分类，x-context-menu 的行件）。
 *
 * 一行即一个上下文操作：基于原生 <button role="menuitem">，天然可 Tab 聚焦、Enter/Space 触发、
 * disabled 后不吃点击（事件根本不派发，菜单保持打开——与 dropdown 的禁用行同一口径）。
 * 标签二选一：写了 `label` 属性就吃属性（默认插槽隐藏，免重复），否则取默认插槽文本；
 * `value` 供 x-select 回调侧识别动作（免比对 DOM）；`note` 为右侧弱化备注（快捷键提示 ⌘C、数量、状态词皆可），
 * 也可用 slot="note" 放自定义徽标——纯展示，组件不代为绑定按键；slot="icon" 放图标（缺省不占位）；
 * `color` 走全库语义色轴（danger 删除、success 完成…），缺省跟随前景。
 *
 * 纯展示件不带开关逻辑：点击判定、`x-select` 派发与收起都由宿主 x-context-menu 负责，
 * 届时 detail.item 就是本件（不是内部 button）。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import itemStyles from './x-context-item.css?inline';

/** 行色轴：与全库一致的语义色；'' 表示跟随前景（默认观感） */
export type ContextItemColor = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | '';

class XContextItem extends XBaseElement {
  static tag = 'x-context-item';

  static properties: Record<string, PropertyOptions> = {
    /** 操作值（x-select 事件的 detail.item.value） */
    value: { type: 'String', reflect: true, default: '' },
    /** 行文本（写了则隐藏默认插槽，优先取属性） */
    label: { type: 'String', default: '' },
    /** 右侧弱化备注（快捷键提示、数量、状态词等） */
    note: { type: 'String', default: '' },
    /** 语义色（缺省跟随前景） */
    color: { type: 'String', reflect: true, default: '' },
    /** 禁用该行（点击不触发、不收起菜单） */
    disabled: { type: 'Boolean', reflect: true, default: false },
  };

  static styles = [itemStyles];

  declare value: string;
  declare label: string;
  declare note: string;
  declare color: ContextItemColor | '';
  declare disabled: boolean;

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
    ><slot name="icon"></slot><span class="label" part="label"><slot></slot>${this.derive(
      () => this.label,
    )}</span><span class="note" part="note"><slot name="note"></slot>${this.derive(
      () => this.note,
    )}</span></button>`;
  }

  protected firstUpdated(): void {
    this.__syncSlots();
  }

  protected override updated(): void {
    this.__syncSlots();
  }

  /** 备注区是否有内容（属性或 slot 节点任一）：无则不渲染该档，免留空边距 */
  private __syncSlots(): void {
    this.toggleAttribute('data-has-note', !!this.note || !!this.querySelector('[slot="note"]'));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-context-item': XContextItem;
  }
}

export { XContextItem };
export default define(XContextItem);
