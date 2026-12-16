---
id: "tree"
title: "Tree 树形控件"
category: "nav"
categoryLabel: "导航组件"
tag: "x-tree"
source: "demo-vue/src/pages/Tree.vue"
---

# Tree 树形控件

树形两件套：`<x-tree>` 是 `role="tree"` 壳，负责勾选联动、半选聚合与键盘导航；`<x-tree-node>` 是一个「箭头 + 复选框（可选）+ 标题」节点行，子节点直接嵌套在其内——**DOM 嵌套即树结构**，组件不另存一份数据，异步晚到的节点也能自愈。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-tree / x-tree-node` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础树

纯嵌套 + label，根节点写 expanded；层级由嵌套深度自动缩进并带引导线，点行折叠/展开

```html
<x-tree style="max-width: 360px">
  <x-tree-node value="docs" label="文档" expanded>
    <x-tree-node value="docs-start" label="快速开始"></x-tree-node>
    <x-tree-node value="docs-design" label="设计指南"></x-tree-node>
  </x-tree-node>
  <x-tree-node value="comp" label="组件" expanded>
    <x-tree-node value="comp-basic" label="基础"></x-tree-node>
    <x-tree-node value="comp-form" label="表单">
      <x-tree-node value="comp-input" label="Input"></x-tree-node>
      <x-tree-node value="comp-select" label="Select"></x-tree-node>
    </x-tree-node>
  </x-tree-node>
  <x-tree-node value="about" label="关于"></x-tree-node>
</x-tree>
```

### 勾选联动（checkable）

勾父整棵后代跟勾、partial 勾选父呈半选；x-change 回显全勾/半选集，「含半选祖先」即权限提交集；按钮演示 setCheckedKeys 静默回填

```html
<div style="display: flex; gap: 16px; align-items: flex-start; width: 100%">
  <x-tree checkable style="flex: 1 1 auto; max-width: 320px">
    <x-tree-node value="sys" label="系统管理" expanded>
      <x-tree-node value="sys:user" label="用户管理"></x-tree-node>
      <x-tree-node value="sys:role" label="角色管理"></x-tree-node>
      <x-tree-node value="sys:menu" label="菜单管理"></x-tree-node>
    </x-tree-node>
    <x-tree-node value="order" label="订单中心" expanded>
      <x-tree-node value="order:list" label="订单列表"></x-tree-node>
      <x-tree-node value="order:after" label="售后审核"></x-tree-node>
    </x-tree-node>
    <x-tree-node value="report" label="报表统计"></x-tree-node>
  </x-tree>
  <div style="flex: 0 0 auto; display: flex; flex-direction: column; gap: 8px; font-size: var(--xie-font-size-sm)">
    <div id="tree-check-status" style="color: var(--xie-color-muted); max-width: 320px; line-height: 1.7">勾选：无<br />半选：无</div>
    <button id="tree-check-btn">回填「用户管理 + 订单列表」</button>
  </div>
</div>
```

```js
const tree = document.querySelector("x-tree");
tree.addEventListener("x-change", (e) => {
  console.log(e.detail.value, e.detail.half, e.detail.source, e.detail.checked);
});
tree.setCheckedKeys(["sys:user", "order:list"]); // 程序化回填，不派发事件
```

### 复杂行（slot="header"）

不加 checkable，标题区塞「名称 / 类型徽标 / 权限码 / 操作按钮」；点按钮只触发按钮，不会折叠节点（交互控件自带豁免）

```html
<x-tree style="max-width: 560px">
  <x-tree-node value="m1" expanded>
    <div slot="header" style="display: flex; align-items: center; gap: 8px; flex: 1 1 auto; min-width: 0">
      <span style="font-weight: 500">系统管理</span>
      <span style="font-size: 12px; color: var(--xie-color-info); border: 1px solid currentColor; border-radius: var(--xie-radius-sm); padding: 0 6px">目录</span>
      <span style="flex: 1 1 auto"></span>
      <button>编辑</button>
      <button>删除</button>
    </div>
    <x-tree-node value="m1-1">
      <div slot="header" style="display: flex; align-items: center; gap: 8px; flex: 1 1 auto; min-width: 0">
        <span>用户管理</span>
        <span style="font-size: 12px; color: var(--xie-color-success); border: 1px solid currentColor; border-radius: var(--xie-radius-sm); padding: 0 6px">菜单</span>
        <code style="font-size: 12px; color: var(--xie-color-muted)">sys:user:list</code>
        <span style="flex: 1 1 auto"></span>
        <button>编辑</button>
        <button>删除</button>
      </div>
    </x-tree-node>
    <x-tree-node value="m1-2">
      <div slot="header" style="display: flex; align-items: center; gap: 8px; flex: 1 1 auto; min-width: 0">
        <span>新增用户</span>
        <span style="font-size: 12px; color: var(--xie-color-warning); border: 1px solid currentColor; border-radius: var(--xie-radius-sm); padding: 0 6px">按钮</span>
        <code style="font-size: 12px; color: var(--xie-color-muted)">sys:user:add</code>
        <span style="flex: 1 1 auto"></span>
        <button>编辑</button>
        <button>删除</button>
      </div>
    </x-tree-node>
  </x-tree-node>
</x-tree>
```

### 禁用节点

disabled 节点不可点、不可勾选展开；勾父时它不跟勾，聚合分母也不含它——其兄弟全勾后父即成全选

```html
<x-tree checkable style="max-width: 360px">
  <x-tree-node value="plan" label="套餐权限" expanded>
    <x-tree-node value="plan:read" label="读取"></x-tree-node>
    <x-tree-node value="plan:write" label="写入"></x-tree-node>
    <x-tree-node value="plan:admin" label="管理员（不可分配）" disabled></x-tree-node>
  </x-tree-node>
</x-tree>
```

## 说明

结构与无障碍借用 flyonui tree-view 的做法（嵌套即层级、缩进引导线、箭头旋转、grid 高度动画），但**不借 accordion 的单开互斥**——树可同时展开任意多个节点；也不做 selectable。勾选/父子/半选联动是本组件的核心自有能力：`getCheckedKeys(true)` 一次拿到「勾中 + 半选祖先」的完整提交集，`setCheckedKeys()` 静默回填已授予 id。数据异步到达时由 `slotchange` + MutationObserver 双保险自愈，晚到的节点自动补键、参与联动。键盘为 roving tabindex：整棵树只有一个 Tab 停靠点，进入后 ↑↓ 移动、→ 展开/进子、← 收起/回父、Home/End 首尾、Space/Enter 切换勾选（非 checkable 时切换展开）。`x-tree-node` 可脱离 `x-tree` 单独使用（自管展开/勾选，只是没有联动）。

## API · x-tree

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `checkable` | 显示复选框（反射）：为真时下推给所有节点；用户写在节点上的值保留 | boolean | false |
| `cascade` | 父子联动（反射）：勾父全选后代、子聚合半选；false 时各节点独立 | boolean | true |

### 方法 / 事件 / Part

| 名称 | 说明 |
| --- | --- |
| `getCheckedKeys(includeHalf?)` | 按文档序返回勾中节点的 value；includeHalf=true 时把半选祖先一并返回（权限提交集需父链齐全） |
| `setCheckedKeys(keys)` | 先清空（含半选）再置入；cascade 时命中节点整棵后代跟勾，最后重算聚合。程序化调用不派发事件 |
| `expandAll() / collapseAll()` | 静默批量展开/收起，不派发 x-toggle |
| `x-change` | 用户勾选后派发（bubbles+composed），detail:{ value, half, source, checked }——value 全勾集、half 半选集、source/checked 本次被点节点 |
| `x-toggle` | 用户展开/收起后派发（bubbles+composed），detail:{ value, expanded } |
| `part` | tree |

## API · x-tree-node

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `value` | 节点键（反射）：供联动与事件回报；缺省由 x-tree 按文档序补 t0/t1… | string | '' |
| `label` | 标题文本（不反射）：快捷路径，单行省略；被 slot="header" 内容覆盖 | string | '' |
| `expanded` | 展开态（反射）：驱动子容器 grid 0fr↔1fr 高度动画 | boolean | false |
| `checked` | 勾选态（反射） | boolean | false |
| `indeterminate` | 半选态（反射）：由 x-tree 自底向上聚合算出 | boolean | false |
| `disabled` | 禁用（反射）：不可点不可展开，联动整体跳过（不入聚合分母） | boolean | false |
| `checkable` | 显示复选框（反射）：通常由 x-tree 下发 | boolean | false |

### 方法 / 插槽 / Part

| 名称 | 说明 |
| --- | --- |
| `toggle(force?, fromUser?)` | 展开/收起；叶子与禁用节点忽略；fromUser=false 静默（供 expandAll 等程序化调用） |
| `setChecked(on)` | 写勾选态（取消时清半选），不派发事件 |
| `setTabbable(on) / focusSelf()` | roving 停靠位写入 / 聚焦到行本身（绕开复选框的焦点委托） |
| `slot=(默认)` | 子节点（DOM 嵌套即树结构） |
| `slot=header` | 自定义标题行任意内容（徽标/权限码/操作按钮等）：优先于 label，点其中的交互控件不会触发展开 |
| `part` | row / toggle / box / label / children / children-inner / children-pad |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Tree.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
