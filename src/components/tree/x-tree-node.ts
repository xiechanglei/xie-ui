/**
 * x-tree-node —— 树节点（导航分类，x-tree 的配套件）。
 *
 * 一行「展开箭头 + 复选框（可选） + 标题」，默认插槽放子节点：层级由 DOM 嵌套本身表达，
 * 缩进与引导线靠每层子容器自带的边距/左边框，不需要 JS 计算 depth。
 * 父子关系直接读 light DOM（子节点的 parentElement 即父节点），组件不另存一份树结构，避免两处真相。
 * 权威态在 node 上：checked/indeterminate/expanded 都是它的属性；内部 x-checkbox 只是呈现与输入口。
 * 单独使用也能勾选/展开（脱离 x-tree 时没有联动而已）。
 *
 * 属性：
 *  - value        节点键（反射）：供 x-tree 联动与事件回报；缺省由 x-tree 按序号补
 *  - label        标题文本（不反射）：快捷路径，被 slot="header" 内容覆盖
 *  - expanded     展开态（反射）：驱动子容器 grid 0fr↔1fr
 *  - checked      勾选态（反射）
 *  - indeterminate 半选态（反射）：由 x-tree 自底向上聚合算出，本件不自行推断
 *  - disabled     禁用（反射）：不可点、不可展开，且被 x-tree 的联动跳过
 *  - checkable    显示复选框（反射）：通常由 x-tree 下发
 *
 * 事件（内部协调，bubbles 不 composed，只给父 x-tree 接）：
 *  - x-tree-node-check  { value, checked }
 *  - x-tree-node-toggle { value, expanded }
 *
 * 用法：
 *  <x-tree>
 *    <x-tree-node value="a" label="节点A" expanded>
 *      <x-tree-node value="a1" label="子节点A1"></x-tree-node>
 *    </x-tree-node>
 *  </x-tree>
 *
 * 无障碍：宿主 role=treeitem + aria-expanded（叶子不输出），子容器 role=group；
 * roving tabindex 由 x-tree 调度（整棵树一个停靠点 + 方向键移动）。定制：part="row"/"toggle"/"box"/"label"/"children"
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import '../icon/x-icon.js';
import '../checkbox/x-checkbox.js';
import nodeStyles from './x-tree-node.css?inline';

/** 点这些元素不触发展开：交互控件自己消化点击（含 slot="header" 里塞的按钮/链接） */
const NO_TOGGLE = 'input,button,a,label,select,textarea,x-checkbox,[role="button"],[data-x-no-toggle]';

/** 结构型引用，避免跨模块循环依赖 */
export interface TreeNodeLike extends HTMLElement {
  value: string;
  checked: boolean;
  indeterminate: boolean;
  expanded: boolean;
  disabled: boolean;
  checkable: boolean;
  toggle(force?: boolean, fromUser?: boolean): void;
  setChecked(on: boolean): void;
  setTabbable(on: boolean): void;
  focusSelf(): void;
}

/** 直接子节点（light DOM 嵌套即树结构） */
export function treeChildNodes(node: Element): TreeNodeLike[] {
  return Array.from(node.children).filter((el) => el.tagName === 'X-TREE-NODE') as TreeNodeLike[];
}

class XTreeNode extends XBaseElement {
  static tag = 'x-tree-node';

  static properties: Record<string, PropertyOptions> = {
    value: { type: 'String', reflect: true, default: '' },
    label: { type: 'String', default: '' },
    expanded: { type: 'Boolean', reflect: true, default: false },
    checked: { type: 'Boolean', reflect: true, default: false },
    indeterminate: { type: 'Boolean', reflect: true, default: false },
    disabled: { type: 'Boolean', reflect: true, default: false },
    checkable: { type: 'Boolean', reflect: true, default: false },
  };

  static styles = [nodeStyles];

  declare value: string;
  declare label: string;
  declare expanded: boolean;
  declare checked: boolean;
  declare indeterminate: boolean;
  declare disabled: boolean;
  declare checkable: boolean;

  /** 有无子节点：决定箭头是否隐藏、aria-expanded 是否输出 */
  private readonly __hasChild = this.__signal(false);
  /** roving tabindex 的当前停靠位 */
  private readonly __tabbable = this.__signal(false);

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    return html`<div
        class="row"
        part="row"
        role="treeitem"
        tabindex=${this.derive(() => (this.__tabbable.value ? '0' : '-1'))}
        aria-expanded=${this.derive(() => (this.__hasChild.value ? String(!!this.expanded) : undefined))}
        aria-disabled=${this.derive(() => (this.disabled ? 'true' : undefined))}
        data-leaf=${this.derive(() => (this.__hasChild.value ? undefined : ''))}
        data-checked=${this.derive(() => (this.checked ? 'true' : this.indeterminate ? 'mixed' : undefined))}
      ><span class="toggle" part="toggle" aria-hidden="true"><x-icon name="chevron-right"></x-icon></span
      ><x-checkbox
        class="box"
        part="box"
        size="sm"
        checked=${this.derive(() => this.checked)}
        indeterminate=${this.derive(() => this.indeterminate)}
        disabled=${this.derive(() => this.disabled)}
        value=${this.derive(() => this.value || undefined)}
        hidden=${this.derive(() => (this.checkable ? undefined : true))}
      ></x-checkbox
      ><span class="label" part="label"
        ><slot name="header"><span class="preset">${this.derive(() => this.label)}</span></slot></span
      ></div>
      <div class="children" part="children" role="group"><div class="children-inner" part="children-inner"><div class="children-pad" part="children-pad"><slot></slot></div></div></div>`;
  }

  protected firstUpdated(): void {
    const row = this.shadowRoot!.querySelector<HTMLDivElement>('.row')!;
    row.addEventListener('click', this.__onClick);
    this.__disposers.push(() => row.removeEventListener('click', this.__onClick));

    const slot = this.shadowRoot!.querySelector('slot:not([name])')!;
    slot.addEventListener('slotchange', this.__syncChildFlag);
    this.__disposers.push(() => slot.removeEventListener('slotchange', this.__syncChildFlag));
    this.__syncChildFlag();

    // 复选框退出 tab 序：树是「row 一个停靠点 + 方向键移动」，留着内部原生 input 会多出一个停靠点
    // （离线构建的节点首次连接时 checkbox 可能尚未渲染，故判空；父 x-tree 的 __sync 会兜底重补）
    const input = this.shadowRoot!.querySelector('x-checkbox')?.shadowRoot?.querySelector('input');
    if (input) input.setAttribute('tabindex', '-1');

    const box = this.shadowRoot!.querySelector('x-checkbox')!;
    box.addEventListener('x-change', this.__onCheck as EventListener);
    this.__disposers.push(() => box.removeEventListener('x-change', this.__onCheck as EventListener));
  }

  /** 展开 / 收起（force 可强制指定）；叶子与禁用节点忽略。用户主动切换才上抛内部事件 */
  toggle(force?: boolean, fromUser = true): void {
    if (this.disabled || !this.__hasChild.value) return;
    const next = force ?? !this.expanded;
    if (next === this.expanded) return;
    this.expanded = next;
    if (fromUser) this.__emit('x-tree-node-toggle', { expanded: next });
  }

  /** 写勾选态（供 x-tree 联动调用，不派发事件）：取消时一并清半选 */
  setChecked(on: boolean): void {
    this.checked = on;
    if (!on) this.indeterminate = false;
  }

  setTabbable(on: boolean): void {
    this.__tabbable.value = on;
  }

  /** 聚焦到行本身（宿主 focus 会被 x-checkbox 的焦点委托抢走，故直取 shadow 内的 row） */
  focusSelf(): void {
    this.shadowRoot!.querySelector<HTMLElement>('.row')!.focus();
  }

  private __syncChildFlag = (): void => {
    this.__hasChild.value = treeChildNodes(this).length > 0;
  };

  private __onClick = (event: MouseEvent): void => {
    // 用 composedPath 而非 event.target：slot 内容在 shadow 监听者眼里会被重定向成 <slot>
    const hit = (event.composedPath() as Element[]).some(
      (el) => el !== this && el instanceof Element && el.matches(NO_TOGGLE),
    );
    if (hit) return;
    this.toggle(undefined, true);
  };

  private __onCheck = (event: CustomEvent<{ checked: boolean }>): void => {
    // 名字与 x-tree 的公共 x-change 冲突，且复选框在本件 shadow 内（composed 会一路穿出去），
    // 故就地拦下，换成树专用内部事件上抛
    event.stopPropagation();
    const next = !!event.detail?.checked;
    this.checked = next;
    this.indeterminate = false;
    this.__emit('x-tree-node-check', { checked: next });
  };

  private __emit(name: string, extra: Record<string, unknown>): void {
    this.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: { value: this.value, ...extra } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-tree-node': XTreeNode;
  }
}

export { XTreeNode };
export default define(XTreeNode);
