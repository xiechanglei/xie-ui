/**
 * x-tree —— 树形控件根容器（导航分类）。
 *
 * 结构全在 light DOM：`<x-tree>` 只是 `role="tree"` 壳 + 一个 `<slot>`，层级由 `x-tree-node`
 * 的 DOM 嵌套本身表达。本组件承担四件事：
 *  1. 联动中枢 —— 拦节点的 `x-tree-node-check`/`x-tree-node-toggle` 内部事件，做父子勾选
 *     级联（cascade）与自底向上半选聚合，再转成公共 `x-change`/`x-toggle`（同 x-accordion 口径）；
 *  2. 属性下沉 —— `checkable` 照 x-checkbox-group 的「条件下沉」模式推给节点，用户写过的保留；
 *  3. 异步自愈 —— slotchange + MutationObserver（只观察 childList）双保险，节点晚到也能补键、
 *     重算聚合；`__sync()` 幂等可反复调；
 *  4. roving tabindex —— 整棵树一个 tab 停靠点，↑↓/→←/Home/End/Space 键盘导航（焦点在行上）。
 *
 * 嵌套防串：所有事件处理先验 `target.closest('x-tree') === this`，内嵌的另一棵树自理。
 * 程序化调用（setCheckedKeys/expandAll/collapseAll 及 `checked` 直写）一律静默，不派发事件。
 *
 * 属性：
 *  - checkable 显示复选框（反射）：下推给所有节点
 *  - cascade   父子联动（反射）：默认 true；false 时各节点独立勾选
 *
 * 方法：
 *  - getCheckedKeys(includeHalf?) 按文档序返回勾中节点的 value；includeHalf 时把半选祖先一并返回
 *  - setCheckedKeys(keys)         先清空再置入（cascade 时整棵后代跟勾），最后重算聚合；不派发事件
 *  - expandAll() / collapseAll()  静默批量展开/收起
 *
 * 事件：
 *  - x-change 用户勾选后派发（bubbles+composed），detail:{ value, half, source, checked }
 *  - x-toggle 用户展开/收起后派发（bubbles+composed），detail:{ value, expanded }
 *
 * 定制：part="tree"
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import { treeChildNodes, type TreeNodeLike } from './x-tree-node.js';
import treeStyles from './x-tree.css?inline';

/** 只借 x-checkbox 的受控切换入口（键盘 Space/Enter 走与点击完全相同的事件路径） */
interface CheckboxLike extends HTMLElement {
  toggle(force?: boolean): void;
}

class XTree extends XBaseElement {
  static tag = 'x-tree';

  static properties: Record<string, PropertyOptions> = {
    checkable: { type: 'Boolean', reflect: true, default: false },
    cascade: { type: 'Boolean', reflect: true, default: true },
  };

  static styles = [treeStyles];

  declare checkable: boolean;
  declare cascade: boolean;

  /** 记录「本树往某节点下发过哪些属性」，以便取消 checkable 时精准摘除、不碰用户自写的 */
  private readonly __granted = new WeakMap<Element, Set<string>>();
  private __observer: MutationObserver | null = null;
  /** 微任务去抖标志：一批 DOM 变更只触发一次 __sync（微任务无法取消，靠 isConnected 早退兜底） */
  private __syncQueued = false;
  /** roving 停靠点 */
  private __active: TreeNodeLike | null = null;
  /** 聚合 x-change 的去抖：一批勾选变更只派发一次，记录末次被点节点 */
  private __changeMeta: { source: string; checked: boolean } | null = null;
  private __changeQueued = false;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    return html`<div class="tree" part="tree" role="tree" aria-multiselectable="true"><slot></slot></div>`;
  }

  protected firstUpdated(): void {
    this.addEventListener('x-tree-node-check', this.__onCheck as EventListener);
    this.addEventListener('x-tree-node-toggle', this.__onToggle as EventListener);
    this.addEventListener('keydown', this.__onKeydown as EventListener);
    this.__disposers.push(() => {
      this.removeEventListener('x-tree-node-check', this.__onCheck as EventListener);
      this.removeEventListener('x-tree-node-toggle', this.__onToggle as EventListener);
      this.removeEventListener('keydown', this.__onKeydown as EventListener);
    });

    const slot = this.shadowRoot!.querySelector('slot')!;
    slot.addEventListener('slotchange', this.__queueSync);
    this.__disposers.push(() => slot.removeEventListener('slotchange', this.__queueSync));

    // 异步数据自愈：只观察 childList/subtree —— 开 attributes 会被自己写 value/checkable 触发成环
    this.__observer = new MutationObserver(this.__queueSync);
    this.__observer.observe(this, { childList: true, subtree: true });
    this.__disposers.push(() => {
      this.__observer?.disconnect();
      this.__observer = null;
    });

    this.__sync();
  }

  /** 属性级变化（checkable/cascade 反射）后重新同步：同 x-checkbox-group 的 updated 口径，__sync 幂等不成环 */
  protected override updated(): void {
    this.__sync();
  }

  /* ------------------------------- 公共 API ------------------------------- */

  /** 按文档序返回勾中节点的 value；includeHalf=true 时把半选祖先也一并返回 */
  getCheckedKeys(includeHalf = false): string[] {
    const out: string[] = [];
    for (const n of this.__nodes()) {
      if (n.checked) out.push(n.value);
      else if (includeHalf && n.indeterminate) out.push(n.value);
    }
    return out;
  }

  /** 回填勾选集（供权限弹窗打开时灌已授予 id）：清空→置入→cascade 整棵后代跟勾→重算聚合；全程静默 */
  setCheckedKeys(keys: string[]): void {
    const all = this.__nodes();
    for (const n of all) {
      n.checked = false;
      n.indeterminate = false;
    }
    const wanted = new Set(keys);
    for (const n of all) {
      if (!wanted.has(n.value)) continue;
      n.setChecked(true);
      if (this.cascade) this.__cascadeDown(n, true);
    }
    this.__sync();
  }

  /** 全部展开 / 收起（静默，不派发 x-toggle；disabled 节点由 node.toggle 自行挡下） */
  expandAll(): void {
    for (const n of this.__nodes()) n.toggle(true, false);
    this.__sync();
  }

  collapseAll(): void {
    for (const n of this.__nodes()) n.toggle(false, false);
    this.__sync();
  }

  /* ------------------------------- 节点遍历 ------------------------------- */

  /** 文档序深度优先；只认 X-TREE-NODE 直接子元素，嵌套进节点里的另一棵树天然被排除 */
  private __nodes(): TreeNodeLike[] {
    const out: TreeNodeLike[] = [];
    const walk = (parent: Element): void => {
      for (const child of treeChildNodes(parent)) {
        out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }

  /** 同 __nodes 的文档序，但祖先链上任一节点未 expanded 就排除（折叠子树不参与键盘/焦点） */
  private __visible(): TreeNodeLike[] {
    const out: TreeNodeLike[] = [];
    const walk = (parent: Element): void => {
      for (const child of treeChildNodes(parent)) {
        out.push(child);
        if (child.expanded) walk(child);
      }
    };
    walk(this);
    return out;
  }

  private __parent(node: Element): TreeNodeLike | null {
    const p = node.parentElement;
    return p && p.tagName === 'X-TREE-NODE' && this.contains(p) ? (p as TreeNodeLike) : null;
  }

  /* ------------------------------- 同步与聚合 ------------------------------- */

  /** 微任务去抖：observer/slotchange 高频变更只同步一次 */
  private __queueSync = (): void => {
    if (this.__syncQueued) return;
    this.__syncQueued = true;
    queueMicrotask(() => {
      this.__syncQueued = false;
      if (this.isConnected) this.__sync();
    });
  }

  /** 幂等主流程：补键 → checkable 下沉 → 重算聚合 → 复选框退 tab 序 → roving 停靠点 */
  private __sync(): void {
    const nodes = this.__nodes();

    // 缺键节点按文档序补 t0/t1…：走 setAttribute，反射属性、x-checkbox 的 value 与事件 detail 自动一致
    nodes.forEach((n, i) => {
      if (!n.value) n.setAttribute('value', `t${i}`);
    });

    this.__pushCheckable(nodes);
    this.__recompute(nodes);

    for (const n of nodes) {
      // 节点可能先在本树外离线构建（x-tree-node 的 firstUpdated 时 checkbox 还没渲染），这里兜底补一次
      const input = n.shadowRoot?.querySelector('x-checkbox')?.shadowRoot?.querySelector('input');
      if (input && !input.hasAttribute('tabindex')) input.setAttribute('tabindex', '-1');
    }

    // roving：保证恰好一个可见节点停靠，优先保留当前位（仍可见且未禁用），否则落到第一个可见非禁用节点
    const visible = this.__visible();
    const keep = this.__active && visible.includes(this.__active) && !this.__active.disabled ? this.__active : null;
    const anchor = keep ?? visible.find((n) => !n.disabled) ?? null;
    for (const n of nodes) n.setTabbable(n === anchor);
    this.__active = anchor;
  }

  /** checkable 条件下沉（照 x-checkbox-group 的 MANAGED + granted 模式，只此一个属性） */
  private __pushCheckable(nodes: TreeNodeLike[]): void {
    const groupHas = this.hasAttribute('checkable');
    for (const el of nodes) {
      const granted = this.__granted.get(el) ?? new Set<string>();
      if (!groupHas) {
        if (granted.has('checkable')) {
          el.removeAttribute('checkable');
          granted.delete('checkable');
        }
      } else if (!el.hasAttribute('checkable') || granted.has('checkable')) {
        el.setAttribute('checkable', '');
        granted.add('checkable');
      }
      this.__granted.set(el, granted);
    }
  }

  /** 自底向上全量重算半选（cascade 为假时各节点独立，不重算）。disabled 节点整体跳过：既不被写，也不入兄弟分母 */
  private __recompute(nodes: TreeNodeLike[]): void {
    if (!this.cascade) return;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      const kids = treeChildNodes(n).filter((h) => !h.disabled);
      if (n.disabled) continue;
      if (!kids.length) {
        n.indeterminate = false; // 叶子无半选
        continue;
      }
      const allChecked = kids.every((h) => h.checked && !h.indeterminate);
      const anyPartial = kids.some((h) => h.indeterminate || h.checked);
      n.checked = allChecked;
      n.indeterminate = !allChecked && anyPartial;
    }
  }

  /** 向下级联：整棵后代同态，disabled 节点连其子树一起跳过 */
  private __cascadeDown(node: TreeNodeLike, on: boolean): void {
    for (const kid of treeChildNodes(node)) {
      if (kid.disabled) continue;
      kid.setChecked(on);
      this.__cascadeDown(kid, on);
    }
  }

  /** 聚合 x-change：一批变更微任务里只派发一次，source/checked 记末次被点节点 */
  private __queueChange(source: string, checked: boolean): void {
    this.__changeMeta = { source, checked };
    if (this.__changeQueued) return;
    this.__changeQueued = true;
    queueMicrotask(() => {
      this.__changeQueued = false;
      const meta = this.__changeMeta;
      this.__changeMeta = null;
      if (!meta || !this.isConnected) return;
      this.dispatchEvent(
        new CustomEvent('x-change', {
          bubbles: true,
          composed: true,
          detail: {
            value: this.getCheckedKeys(),
            half: this.__nodes().filter((n) => n.indeterminate).map((n) => n.value),
            source: meta.source,
            checked: meta.checked,
          },
        }),
      );
    });
  }

  /* ------------------------------- 事件处理 ------------------------------- */

  /** 勾选联动：源节点态已自落，cascade 时向下级联 + 向上聚合，最后派发一次公共 x-change */
  private __onCheck = (event: CustomEvent<{ value: string; checked: boolean }>): void => {
    const target = event.target as Element;
    if (target.closest('x-tree') !== this) return; // 嵌套树防串：不是我的节点就不拦也不改
    event.stopPropagation();
    const node = target as TreeNodeLike;
    const on = !!event.detail?.checked;
    if (this.cascade) {
      this.__cascadeDown(node, on);
      this.__recompute(this.__nodes());
    }
    this.__queueChange(node.value, on);
  };

  /** 展开/收起：不做互斥，只转公共事件；停靠点可能随展开态失效，交给 __sync 重挑 */
  private __onToggle = (event: CustomEvent<{ value: string; expanded: boolean }>): void => {
    const target = event.target as Element;
    if (target.closest('x-tree') !== this) return;
    event.stopPropagation();
    this.__sync();
    this.dispatchEvent(
      new CustomEvent('x-toggle', {
        bubbles: true,
        composed: true,
        detail: { value: event.detail.value, expanded: event.detail.expanded },
      }),
    );
  };

  /* ------------------------------- 键盘 roving ------------------------------- */

  /**
   * 原生键盘事件 composed 穿过节点 shadow 后，在 x-tree 眼里 target 被重定向成 x-tree-node 宿主，
   * 直接用它定位当前节点（x-tabs/x-menu 有同类先例）。焦点落在行内控件（如 header 按钮）时不劫持。
   */
  private __onKeydown = (event: KeyboardEvent): void => {
    const target = event.target as Element;
    if (!(target instanceof HTMLElement) || target.tagName !== 'X-TREE-NODE') return;
    if (target.closest('x-tree') !== this) return;
    const node = target as TreeNodeLike;

    const focus = (next: TreeNodeLike | null | undefined): void => {
      if (!next) return;
      this.__activate(next);
    };
    const enabledVisible = this.__visible().filter((n) => !n.disabled);
    const idx = enabledVisible.indexOf(node);

    switch (event.key) {
      case 'ArrowDown':
        focus(enabledVisible[Math.min(idx + 1, enabledVisible.length - 1)]);
        break;
      case 'ArrowUp':
        focus(enabledVisible[Math.max(idx - 1, 0)]);
        break;
      case 'Home':
        focus(enabledVisible[0]);
        break;
      case 'End':
        focus(enabledVisible[enabledVisible.length - 1]);
        break;
      case 'ArrowRight': {
        if (node.disabled) return;
        const kids = treeChildNodes(node).filter((k) => !k.disabled);
        if (!kids.length) return;
        if (!node.expanded) node.toggle(true, true); // 用户键盘操作，走公共 x-toggle
        else focus(kids[0]);
        break;
      }
      case 'ArrowLeft': {
        if (node.disabled) return;
        if (node.expanded) node.toggle(false, true);
        else focus(this.__parent(node));
        break;
      }
      case ' ':
      case 'Enter': {
        if (node.disabled) return;
        if (node.checkable) {
          // 走 x-checkbox 的受控切换：与鼠标点击同一条事件链（含取消/联动/聚合）
          node.shadowRoot?.querySelector<CheckboxLike>('x-checkbox')?.toggle();
        } else {
          node.toggle(undefined, true);
        }
        break;
      }
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  /** 移动焦点 = 旧停靠点摘 tabindex、新节点落位并聚焦 */
  private __activate(node: TreeNodeLike): void {
    if (this.__active && this.__active !== node) this.__active.setTabbable(false);
    this.__active = node;
    node.setTabbable(true);
    node.focusSelf();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-tree': XTree;
  }
}

export { XTree };
export default define(XTree);
