# 需求：在 xie-ui 库新增 `x-tree` / `x-tree-node` 树形控件

> 交接对象：在 **xie-ui 仓库**（`/home/xie/code-work-space/js/xie-ui`）里工作的 AI。
> 你的产物只有代码 + 一次构建。消费方（`xie-ui-admin` 的 React 后台）由另一位开发者接在你之后改造，所以**第 4 节的「冻结契约」不能改一个字**。

---

## 1. 背景与目标

`xie-ui-admin` 项目里有两处手写的权限树（角色分配弹窗、权限维护页），实现是 `flattenTree()` 拍平 + `paddingLeft = depth * 22px` + 原生 `<input type="checkbox">`，缺陷：不能折叠、无父子联动、无半选态、没有键盘操作、样式硬编码。

要在库里补一个正经的树组件族替代它们。两个真实使用场景决定了 API 形状：

| 场景 | 用法 |
| --- | --- |
| 角色「分配权限」弹窗 | 勾选树：`checkable` + 父子联动 + 半选；提交时要「勾中的 + 半选的祖先」（后端权限树需要父链齐全），打开时要回填已授予的 id 集合 |
| 权限维护页 | 只读展示 + 行内操作按钮：**不要复选框**，节点标题区要塞进「名称 / 类型徽标 / 权限码 / 路由 / 状态 / 编辑·删除按钮」这种复杂行，且点按钮不能触发折叠 |

数据都是异步到达的（接口回来才渲染 children），所以**节点增删必须能自愈**，不能只在首次渲染算一次。

### 参考

`https://flyonui.com/docs/components/accordion/#tree-view` —— 它的 tree-view 本质是 accordion 嵌套：每层一个 `role=group` 容器，节点 `role=treeitem` + `aria-expanded`，嵌套层加 `tree-view-space` 做缩进与引导线，切换按钮里的图标 `:active:rotate-45`，另有 `accordion-selectable` 表示可选中项。**我们借用它的结构与无障碍语义（嵌套即层级、缩进引导线、箭头旋转、grid 高度动画），但不借用「accordion 单开互斥」那套语义**（树不该互斥折叠），也**不做 selectable**（见第 8 节）。勾选与父子/半选联动 flyonui 根本没有，这部分是我们自己的核心需求。

---

## 2. 仓库硬约定（先读这些文件再动手）

动手前务必读：`src/core/element.ts`（基类 + 模板引擎）、`src/components/accordion/x-accordion.ts` 与 `x-accordion-item.ts(.css)`、`src/components/checkbox/x-checkbox.ts`、`src/components/checkbox/x-checkbox-group.ts`、`src/tokens/tokens.css`、`src/categories/nav/index.ts`。风格（中文块注释、分节注释、命名）向 accordion 看齐。

必须遵守的：

1. **基座**：`class XTree extends XBaseElement`，写 `static tag`、`static properties: Record<string, PropertyOptions>`、`static styles = [cssText]`（`import xStyles from './x-tree.css?inline'`），构造函数里 `this.attachShadow({ mode: 'open' })`，`render()` 返回 `html` 模板，末尾 `declare global { interface HTMLElementTagNameMap }` + `export { XTree }; export default define(XTree);`。
2. **模板引擎只支持属性插值与文本插值，不支持结构级条件渲染**（见 `render()`/`applyAttr`）。所以「按需显示」的元素要**始终渲染**，用 `hidden` / `data-*` / 属性存在性表达状态。`applyAttr` 语义：`null | undefined | false → 移除属性`，`true → 设空串`。
3. **布尔属性一律 `reflect: true`**，因为全库样式靠 `:host([expanded])` 这类存在性选择器；基类还会把 `flag="false"` 这类字面量假值摘除规范化。
4. **副作用清理走 `this.__disposers.push(() => ...)`**（基类 `disconnectedCallback` 会统一执行，参考 `x-divider.ts:64`），不要为此重写 `disconnectedCallback`。
5. **颜色/尺寸/圆角只用令牌**，禁止硬编码任何颜色值：`--xie-color-{bg,fg,border,muted,surface}`、`--xie-color-{primary,secondary,success,warning,danger,info}{,-hover,-active,-soft,-fg}`、`--xie-space-1..5`(4/8/12/16/20)、`--xie-radius-{none,sm,md,lg,full}`、`--xie-size-{sm,md,lg}`、`--xie-font-size-{sm,md,lg}`、`--xie-font-family`、`--xie-shadow-1..3`。
6. **图标只能用库内置名**：`chevron-right chevron-left chevrons-right user close chevron-down check check-circle alert-triangle info x-circle eye eye-off upload sun moon settings icons`。本组件用 `chevron-right`。**禁止 emoji、禁止新增图标资产**（业务图标是应用侧 `window.Xui.registerIcons()` 的事）。
7. **最小导出原则**：入口只做「注入令牌 + 注册组件」，运行时能力走 `window.Xui`。新组件不要往 `src/index.ts` 加任何运行时导出。
8. **零依赖**：不装任何 npm 包，不改 `core/`、不改其他组件、不动 `package.json`。
9. 事件命名沿用库习惯：对外公共事件叫 `x-change` / `x-toggle`；组件间内部协调事件用带组件名的 `x-tree-node-*`，**`bubbles: true` 但不 `composed`**（参考 `x-accordion-item` 的 `x-accordion-item-toggle`）。

---

## 3. 交付清单

新增：

- `src/components/tree/x-tree-node.ts`
- `src/components/tree/x-tree-node.css`
- `src/components/tree/x-tree.ts`
- `src/components/tree/x-tree.css`
- `src/components/tree/index.ts`（照 `src/components/accordion/index.ts` 三行式：import 两个 js + `export * from` 两个模块）
- `demo-vue/src/pages/Tree.vue`

修改：

- `src/categories/nav/index.ts`：加 `import '../../components/tree/index.js';` 与 `export type { XTree } from '../../components/tree/x-tree.js'; export type { XTreeNode } from '../../components/tree/x-tree-node.js';`
- `demo-vue/src/menu.ts`：`nav` 分组（第 74-86 行那个 group）的 `items` 里追加一条 `{ id: 'tree', label: 'Tree 树形控件', tag: 'x-tree', status: 'done' }`。路由页是 `import.meta.glob('../pages/*.vue')` 按 basename 归一化自动匹配的，`tree` ↔ `Tree.vue` 已对上，**不用改 router**。

完成后必须跑：

```bash
cd /home/xie/code-work-space/js/xie-ui
npm run type-check      # tsc --noEmit -p tsconfig.json
npm run build           # vite build，产出 dist/（消费方通过 link 吃 dist，必须构建）
npm run type-check:demo:vue   # 若改了 demo-vue
```

`dist/` 在 `.gitignore` 里，不要提交产物。

---

## 4. 冻结契约（消费方按这个写，不得改名）

### `x-tree`

| 项 | 定义 |
| --- | --- |
| 属性 `checkable` | Boolean，reflect，默认 `false`。为真时**下推**给所有 `x-tree-node`（它们才显示复选框） |
| 属性 `cascade` | Boolean，reflect，默认 `true`。父子联动：勾父→全选后代，子→聚合半选；`false` 时各节点独立 |
| 方法 `getCheckedKeys(includeHalf = false): string[]` | 按文档序返回勾中节点的 `value`。`includeHalf=true` 时把**半选的祖先也一并按文档序返回**（权限提交集需要父链齐全） |
| 方法 `setCheckedKeys(keys: string[]): void` | 先清空全部（含 `indeterminate`），再置入给定键；`cascade` 时命中节点的整棵后代跟着勾上；最后重算聚合。**程序化调用不派发事件**（与 `x-accordion` 同口径） |
| 方法 `expandAll(): void` / `collapseAll(): void` | 静默批量展开/收起，不派发 `x-toggle` |
| 事件 `x-change` | 用户勾选导致状态变化后派发，`bubbles + composed`，`detail: { value: string[], half: string[], source: string, checked: boolean }`。`value`=当前全勾集合，`half`=当前半选集合，`source`/`checked` 是本次被点的节点 |
| 事件 `x-toggle` | 用户展开/收起后派发，`bubbles + composed`，`detail: { value: string, expanded: boolean }` |
| 无障碍 | 宿主内层 `role="tree"` + `aria-multiselectable="true"`；整棵树**只有一个 tab 停靠点**（roving tabindex），方向键移动 |
| part | `tree` |

### `x-tree-node`

| 项 | 定义 |
| --- | --- |
| 属性 | `value`(String, reflect, `''`)、`label`(String, 不反射, `''`)、`expanded`(Boolean, reflect)、`checked`(Boolean, reflect)、`indeterminate`(Boolean, reflect)、`disabled`(Boolean, reflect)、`checkable`(Boolean, reflect) |
| 插槽 | 默认插槽 = 子节点（**DOM 嵌套即树结构**，组件不另存一份数据）；`slot="header"` = 自定义标题行内容，优先于 `label` |
| 方法 | `toggle(force?: boolean, fromUser = true): void`、`setChecked(on: boolean): void`（不派发事件）、`setTabbable(on: boolean): void`、`focusSelf(): void` |
| 内部事件 | `x-tree-node-check` `{ value, checked }`、`x-tree-node-toggle` `{ value, expanded }`；均 `bubbles: true` 且**不 composed** |
| 无障碍 | 宿主内层 `.row` 上 `role="treeitem"` + `aria-expanded`（叶子不输出）+ `aria-disabled`；子容器 `role="group"` |
| part | `row` / `toggle` / `box` / `label` / `children` / `children-inner` / `children-pad` |

`x-tree-node` 要能脱离 `x-tree` 单独使用（自己管 `expanded`/`checked`，只是没有联动）。

---

## 5. `x-tree-node`：已定稿实现（照抄即可，然后按第 4 节核对）

```ts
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
    this.shadowRoot!.querySelector('x-checkbox')?.shadowRoot?.querySelector('input')?.setAttribute('tabindex', '-1');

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
```

### `x-tree-node.css`

```css
/* x-tree-node —— 树节点行。颜色/间距/圆角只消费全局令牌，随主题联动。
   层级不靠 JS 算 depth：缩进与引导线写在「子容器」这一层，DOM 嵌套多深就自动缩进多深。
   注意：初始默认值不反射成宿主 attribute，故缺省态一律写在基座，属性选择器只做覆盖。 */
:host {
  display: block;
  box-sizing: border-box;
  font-family: var(--xie-font-family);
  font-size: var(--xie-font-size-md);
}
:host([hidden]) {
  display: none;
}

/* ---------------- 行 ---------------- */
.row {
  display: flex;
  align-items: center;
  gap: var(--xie-space-2);
  box-sizing: border-box;
  min-height: 28px;
  padding: 3px var(--xie-space-2);
  border-radius: var(--xie-radius-sm);
  color: var(--xie-color-fg);
  cursor: pointer;
  transition: background 0.15s ease;
}
.row:hover {
  background: var(--xie-color-surface);
}
.row:focus-visible {
  outline: 2px solid var(--xie-color-primary);
  outline-offset: -2px;
}
/* 勾中/半选给一点底色，长列表里好定位 */
.row[data-checked] {
  background: var(--xie-color-primary-soft);
}
.row[data-checked]:hover {
  background: color-mix(in oklab, var(--xie-color-primary-soft), var(--xie-color-primary) 6%);
}
:host([disabled]) .row {
  color: var(--xie-color-muted);
  cursor: not-allowed;
}
:host([disabled]) .row:hover {
  background: transparent;
}
/* 不可展开又不可勾选的叶子没有可交互语义，别装出可点的样子 */
:host(:not([checkable])) .row[data-leaf] {
  cursor: default;
}
:host(:not([checkable])) .row[data-leaf]:hover {
  background: transparent;
}

/* ---------------- 展开箭头：收起朝右，展开转 90°；叶子占位隐身，保证同层标题对齐 ---------------- */
.toggle {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  color: var(--xie-color-muted);
  transition: transform 0.2s ease;
}
.toggle x-icon {
  width: 14px;
  height: 14px;
}
:host([expanded]) .toggle {
  transform: rotate(90deg);
}
.row[data-leaf] .toggle {
  visibility: hidden;
}

.box {
  flex: 0 0 auto;
}

/* ---------------- 标题区：slot=header 优先，label 属性是快捷路径 ---------------- */
.label {
  flex: 1 1 auto;
  min-width: 0;
}
.preset {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ---------------- 子容器折叠动画：grid 0fr↔1fr（与 x-accordion-item 同款） ----------------
   横向的缩进/引导线可以放在 .children（容器自身，不影响轨道高度）；
   但纵向 padding 必须放在裁切区更内一层（.children-pad）：若写在 grid 轨道项 .children-inner 上，
   纵向 padding 会计入项的 min-content，抬高 0fr 轨道下限，导致收起的子树回不了零。 */
.children {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.25s ease;
  margin-left: 15px; /* 对齐到父行箭头中心（行内边距 8 + 箭头 14 的一半） */
  border-left: 1px solid var(--xie-color-border);
}
:host([expanded]) .children {
  grid-template-rows: 1fr;
}
.children-inner {
  overflow: hidden;
  min-height: 0;
  visibility: hidden;
  transition: visibility 0s 0.25s;
}
:host([expanded]) .children-inner {
  visibility: visible;
  transition: visibility 0s;
}
.children-pad {
  padding-left: var(--xie-space-3);
}

@media (prefers-reduced-motion: reduce) {
  .children,
  .toggle,
  .row {
    transition: none;
  }
}
```

---

## 6. `x-tree`：需要你实现的规格

模板极薄，只做 `role="tree"` 壳 + 一个 `<slot>`（结构全在 light DOM 节点上）：

```ts
html`<div class="tree" part="tree" role="tree" aria-multiselectable="true"><slot></slot></div>`;
```

`x-tree.css` 只需要 `:host { display: block; box-sizing: border-box; font-family: var(--xie-font-family); }`、`:host([hidden]) { display: none; }`、`.tree { display: block; }`。

### 必须实现的六件事

**(1) 节点遍历**
- `__nodes()`：**文档序**深度优先，从 `this.children` 起，只递归 `tagName === 'X-TREE-NODE'` 的直接子元素（忽略其它元素，比如消费方塞的分隔线）。
- `__visible()`：同样文档序，但**祖先链上任一节点未 `expanded` 就排除**（折叠起来的子树不参与 Tab / 方向键，也不该被 `focus` 到）。
- 父子关系现取现用（`node.parentElement` / `treeChildNodes(node)`），**不要维护第二份树数据结构**——两份真相迟早不一致。

**(2) 同步 `__sync()`（幂等，可反复调）**
- 给没写 `value` 的节点按文档序补键（形如 `t0`、`t1`…），补上的用 `setAttribute('value', …)`，这样反射属性、`x-checkbox` 的 value 与事件 detail 自动一致。
- **`checkable` 条件下沉**：照抄 `x-checkbox-group.ts` 的 `MANAGED + WeakMap granted` 模式——只写用户没显式写过的子节点，用户写过的保留自身值；`x-tree` 上的 `checkable` 取消时把曾下发过的摘掉。`disabled`/`size` 之类这次**不做**下发，保持最小面。
- 重算聚合（见 (4)）。
- 初始化 roving：保证**恰好一个**可见节点 `setTabbable(true)`（优先保持当前停靠点，没有就落到第一个可见节点）。
- 触发时机：`firstUpdated` 一次；默认插槽 `slotchange`；以及下面的 MutationObserver。

**(3) 异步渲染自愈**
- `MutationObserver` 监听 `this`，**只要 `childList: true, subtree: true`**（不要 `attributes`，否则自己写 `value`/`checkable` 会自激成环）；回调里用微任务去抖（`if (this.__pending) return; this.__pending = queueMicrotask(() => { this.__pending = null; this.__sync(); })`）。
- observer 在 `connectedCallback` 建、`disconnectedCallback` 关（关的时候 `disconnect()` + 取消防抖），不能只建不关。

**(4) 勾选联动**
- 接内部事件：在 `this` 上监听 `x-tree-node-check`、`x-tree-node-toggle`；先 `event.stopPropagation()`（别让它们穿出 x-tree），再处理，最后派发公共事件——这套「拦内部事件、转公共事件」的写法照 `x-accordion.ts:74-90`。
- **嵌套树防串**：处理前判 `(event.target as Element).closest('x-tree') === this`，不是自己的树就 return（不拦也不改状态）。
- 勾选流程（`cascade` 为真时）：
  1. 源节点 `setChecked(on)`；
  2. 向下递归把**整棵后代**置为同一态，**跳过 `disabled` 节点**（连它的子树一起跳过）；
  3. 自底向上重算每个祖先：`kids` = 直接子节点里**非 disabled** 的那些；
     - `allChecked = kids.length > 0 && kids.every((h) => h.checked && !h.indeterminate)`
     - `anyPartial = kids.some((h) => h.indeterminate || h.checked)`
     - `node.checked = allChecked`；`node.indeterminate = !allChecked && anyPartial`
     - 叶子节点 `indeterminate` 恒为 `false`
  4. 微任务里派发**一次**聚合 `x-change`（一批变更合并，避免逐个节点刷事件）。
- `cascade` 为假：只改被点节点，不碰父子，但 `getCheckedKeys` 语义不变。

**(5) 展开/收起**
- 接 `x-tree-node-toggle` → 派发公共 `x-toggle`；**不做互斥**（树可以同时展开任意多个节点）。
- 展开状态变化后 roving 可能失效（停靠点被藏进折叠子树），要重挑停靠点。

**(6) 键盘与 roving**
- `keydown` 监听在 `this` 上。原生键盘事件是 composed 的，穿过节点 shadow 后在 x-tree 眼里 `event.target` 就被重定向成 `x-tree-node` 宿主，直接用它定位当前节点即可（这条在 `x-tabs`/`x-menu` 里有同类先例）。
- 键位：`ArrowDown`/`ArrowUp` 在 `__visible()` 序列里前后移；`ArrowRight` 展开当前（有子且未展开），已展开则移到第一个子节点；`ArrowLeft` 收起当前（已展开时），否则移到父节点；`Home`/`End` 首尾；`Space`/`Enter` 在 `checkable` 时切换勾选、否则切换展开。移动焦点 = `node.focusSelf()` + 更新 roving（旧的 `setTabbable(false)`、新的 `true`）。`disabled` 节点跳过。

### 代码骨架

```ts
class XTree extends XBaseElement {
  static tag = 'x-tree';
  static properties: Record<string, PropertyOptions> = {
    checkable: { type: 'Boolean', reflect: true, default: false },
    cascade: { type: 'Boolean', reflect: true, default: true },
  };
  static styles = [treeStyles];

  private readonly __granted = new WeakMap<Element, Set<string>>();
  private __observer: MutationObserver | null = null;
  private __pending: number | null = null;
  private __active: TreeNodeLike | null = null; // roving 停靠点

  // render / firstUpdated(事件+slotchange+observer) / connectedCallback / disconnectedCallback
  // getCheckedKeys / setCheckedKeys / expandAll / collapseAll
  // __nodes / __visible / __children / __parents / __sync / __pushCheckable / __cascadeDown / __aggregate / __emitChange
  // __onCheck / __onToggle / __onKeydown
}
```

---

## 7. 已踩过的坑（请逐条避开）

1. **别把纵向 padding 写在 grid 轨道项上** —— 收起后子树缩不回零，动画结束留一条缝。见 §5 CSS 里的注释（这是 `x-accordion-item` 当初真踩过的）。
2. **别指望模板做条件渲染** —— 引擎只支持属性/文本插值。要「按需显示」就始终渲染 + `hidden` / `data-*` 属性驱动 CSS。
3. **布尔属性必须 reflect**，否则 `:host([expanded])` 一类选择器全不生效。
4. **`x-checkbox` 的 `x-change` 是 `bubbles + composed`**，不拦就会一路穿到 x-tree 外面变成假公共事件；节点内 `stopPropagation` 后换成 `x-tree-node-check` 上抛。
5. **内部事件不要设 `composed: true`** —— 跨 shadow 边界会让外层页面收到一堆 `x-tree-node-*` 噪音；light DOM 链上 x-tree 接得到。
6. **点击判断用 `event.composedPath()`**，不能用 `event.target`：`slot="header"` 里的内容在 shadow 内监听者眼里 target 会被重定向成 `<slot>`，用 `target` 会漏掉所有按钮/链接，导致点「删除」同时把节点折叠了。
7. **`x-checkbox` 内部原生 input 默认在 tab 序里**，会让每个节点多一个停靠点；按 §5 把它 `tabindex="-1"`，焦点统一交给 `.row`。
8. **`x-tree-node.focus()` 会被 `x-checkbox` 的 `delegatesFocus` 抢走**，聚焦一律走 `focusSelf()`（直取 shadow 里的 `.row`）。
9. **MutationObserver 别开 `attributes: true`** —— `__sync()` 自己就要写 attribute，会自激。
10. **异步数据到达后节点是「后来才出现」的**，只在 `firstUpdated` 算一次会漏联动/漏半选；必须 `slotchange` + MutationObserver 双保险。
11. 组件 CSS 里**不许出现任何硬编码颜色**，包括 `#fff`；需要前景色就用 `var(--xie-color-primary-fg, #fff)` 这种令牌回退形式（照 `x-checkbox.css` 的写法）。

---

## 8. 明确不做（别扩范围）

- **不做 selectable / 单选高亮 / 当前选中项**：两个消费场景都不需要，加了就是第二套语义。flyonui 的 `accordion-selectable` 这次不借鉴。
- 不做虚拟滚动、不做树内搜索/过滤、不做拖拽排序、不做节点自定义渲染模板。
- 不做 `checkStrictly` 之类的额外开关；就 `cascade` 一个布尔。
- 不改 `x-checkbox` / `x-accordion` / `core/` 任何现有文件。
- 不加图标、不加依赖、不往 `src/index.ts` 加运行时导出。

---

## 9. demo 文档页（`demo-vue/src/pages/Tree.vue`）

照 `Accordion.vue` 的骨架：`<script setup lang="ts">` 引 `Demo` / `CodeBlock` / `ApiTable` 三件套 → `<template>` 里 `h1` + `.lead` + 「引入」+「示例」若干 `<Demo>` + 「说明」+ 每组件两张 `ApiTable`。需要覆盖的示例：

1. **基础树**：纯嵌套 `x-tree-node` + `label`，根节点写 `expanded`，展示缩进与引导线、点击行折叠。
2. **勾选联动**：`<x-tree checkable>`，旁边一个状态回显区（`:setup` 里 `addEventListener('x-change', ...)` 打 `e.detail.value` 与 `e.detail.half`），演示半选聚合。
3. **复杂行（`slot="header"`）**：行里塞徽标 + 权限码 + 右侧操作按钮（`<button>`），说明点按钮不会触发展开。**示例里禁止用 emoji 当图标**（Accordion 页里那几个 📦💰✅ 是历史遗留，别照抄），要图标就用 `<x-icon name="...">`，没有合适名字就纯文本。
4. **禁用节点**：`disabled` 的节点在联动里被跳过（勾父不勾它，聚合分母也不含它）。
5. **API 表**：`x-tree` 属性 `checkable`/`cascade`、方法 `getCheckedKeys`/`setCheckedKeys`/`expandAll`/`collapseAll`、事件 `x-change`/`x-toggle`；`x-tree-node` 的 7 个属性、4 个方法、两个插槽、part 清单。

菜单里加 `{ id: 'tree', label: 'Tree 树形控件', tag: 'x-tree', status: 'done' }`（`nav` 分组）。跑 `npm run type-check:demo:vue` 过一遍。

---

## 10. 验收清单（逐条自查后再交）

结构
- [ ] `x-tree` / `x-tree-node` 在 `src/categories/nav/index.ts` 注册，`npm run build` 后 `dist/` 里能找到这两个标签的注册代码
- [ ] `npm run type-check` 与 `npm run build` 全绿，无新增依赖、未改 `core/` 与其它组件

功能
- [ ] 点节点行 → 展开/收起带 0.25s 高度动画；收起后子树完全不可见、不可聚焦、不占高度
- [ ] 叶子节点没有箭头（隐身占位），行标题与同层对齐；叶子行不显示手型光标
- [ ] `checkable` 下复选框出现；非 `checkable` 时复选框不占位
- [ ] 勾父 → 整棵后代勾上；取消父 → 整棵后代取消；部分子选中 → 父为半选，`getCheckedKeys()` 不含父，`getCheckedKeys(true)` 含父
- [ ] `disabled` 节点不可点不可展开；勾父时它不被勾，且不计入聚合分母
- [ ] 点 `slot="header"` 里的按钮：只触发按钮，**不折叠节点**
- [ ] `setCheckedKeys([...])` 回填后再 `getCheckedKeys(true)`，结果与输入等价（幂等），且程序化调用**不派发** `x-change`
- [ ] 数据延迟 300ms 再塞进树（demo 里可临时加个定时器验证），勾选联动与半选依然正确
- [ ] 一棵 `x-tree` 嵌在另一棵的节点里时，两边的勾选/展开互不干扰
- [ ] Tab 进树只停一个点；↑↓ 在可见节点间移动，→ 展开/进子，← 收起/回父，Home/End 首尾，Space 切换勾选；焦点环清晰可见（`outline` 走 `--xie-color-primary`）
- [ ] 系统开「减弱动态效果」时折叠与箭头动画自动关掉

无障碍
- [ ] a11y 树里是 `tree` → `treeitem` →（展开时）`group` → `treeitem` 的层级
- [ ] 展开节点有 `aria-expanded="true"`，叶子无 `aria-expanded`，禁用节点 `aria-disabled="true"`

主题
- [ ] 切明暗 / 切主色 / 切圆角滑杆时，树的颜色与圆角跟着变（CSS 里搜不到硬编码色值）

---

## 11. 消费方写法（给你核对 API 是否够用，不用你实现）

React 19 侧（`admin-web`）大致会这么用，若下列任一项做不到，说明 API 有缺口，请在交付说明里指出：

```tsx
// 角色分配权限弹窗
const treeRef = useRef<XTree>(null);
// 打开：把已授予的 id 灌进去
useEffect(() => { treeRef.current?.setCheckedKeys(grantedIds); }, [grantedIds]);
// 保存：提交「勾中 + 半选祖先」的完整集合
const ids = treeRef.current?.getCheckedKeys(true) ?? [];

<x-tree ref={treeRef} checkable cascade style={{ maxHeight: 420, overflow: 'auto' }}>
  {renderNodes(tree)}   {/* 递归渲染 <x-tree-node value={id} label={name}> */}
</x-tree>

// 权限维护页：无复选框，行内容自定义 + 行内操作
<x-tree>
  <x-tree-node value={id} expanded>
    <div slot="header" className="perm-row">
      <span>{name}</span>
      <span className="perm-type">{permType === 1 ? '菜单' : '操作'}</span>
      <code>{code}</code>
      <x-button x-click={...}>编辑</x-button>   {/* 点它不能折叠节点 */}
    </div>
    {children}
  </x-tree-node>
</x-tree>
```

React 侧的 JSX 类型桥接（`admin-web/src/xui/tags.d.ts` 里补 `'x-tree'` / `'x-tree-node'`）与 CustomEvent 监听由我这边处理，**你不用管应用仓库**。

---

## 12. 交付时要回给我的信息

1. 新增/修改的文件清单（路径即可）；
2. `type-check` / `build` 的结果；
3. 第 10 节里**没做到**或**你改过设计**的条目，逐条写明原因；
4. 如果你不得不改了 §4 的任何一个属性名/方法名/事件 detail 字段，务必显著标出——我这边已经按冻结契约在写调用方代码。
