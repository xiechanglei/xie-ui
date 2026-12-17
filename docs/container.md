---
id: "container"
title: "Container 布局容器"
category: "layout"
categoryLabel: "布局组件"
tag: "x-container"
source: "demo-vue/src/pages/Container.vue"
---

# Container 布局容器

面向后台常见的「侧栏 + 内容」应用外壳：可选 header、sidebar 侧栏、默认主内容、可选 footer。侧栏可折叠为窄栏（rail），rail 由容器单源下沉给 x-logo 与 x-menu，驱动它们各自的窄栏形态。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-container` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础外壳（左侧栏 + 可折叠）

sidebar 放 x-logo + x-menu，点内置小钮折叠

```html
<x-container collapsible style="height: 320px; border: 1px solid var(--xie-color-border); border-radius: 10px; overflow: hidden">
    <div slot="sidebar" style="display: flex; flex-direction: column; gap: 6px; padding: 12px 0; min-width: 0">
      <x-logo mark="X" title="控制台" subtitle="Admin" style="padding: 2px 16px 10px"></x-logo>
      <x-menu>
        <x-menu-group label="概览" collapsible>
          <x-menu-item value="dash">仪表盘</x-menu-item>
          <x-menu-item value="stat">数据统计</x-menu-item>
        </x-menu-group>
        <x-menu-group label="管理" collapsible>
          <x-menu-item value="user">用户</x-menu-item>
          <x-menu-item value="set">设置</x-menu-item>
        </x-menu-group>
      </x-menu>
    </div>
    <div style="padding: 24px; min-height: 100%">
      <h3 style="margin: 0 0 8px">主内容区</h3>
      <p style="margin: 0; color: var(--xie-color-muted)">点侧栏右下角骑跨分隔线的小钮折叠侧栏：logo 只剩首字母、菜单项文字隐去。</p>
    </div>
</x-container>
```

### 侧栏在右

side="right"

```html
<x-container side="right" collapsible style="height: 320px; border: 1px solid var(--xie-color-border); border-radius: 10px; overflow: hidden">
    <div slot="sidebar" style="display: flex; flex-direction: column; gap: 6px; padding: 12px 0; min-width: 0">
      <x-logo mark="X" title="控制台" subtitle="Admin" style="padding: 2px 16px 10px"></x-logo>
      <x-menu>
        <x-menu-group label="概览" collapsible>
          <x-menu-item value="dash">仪表盘</x-menu-item>
          <x-menu-item value="stat">数据统计</x-menu-item>
        </x-menu-group>
        <x-menu-group label="管理" collapsible>
          <x-menu-item value="user">用户</x-menu-item>
          <x-menu-item value="set">设置</x-menu-item>
        </x-menu-group>
      </x-menu>
    </div>
    <div style="padding: 24px; min-height: 100%">
      <h3 style="margin: 0 0 8px">主内容区</h3>
      <p style="margin: 0; color: var(--xie-color-muted)">点侧栏右下角骑跨分隔线的小钮折叠侧栏：logo 只剩首字母、菜单项文字隐去。</p>
    </div>
</x-container>
```

### 自定义侧栏宽度

sidebar-width="220px"

```html
<x-container collapsible sidebar-width="220px" style="height: 320px; border: 1px solid var(--xie-color-border); border-radius: 10px; overflow: hidden">
    <div slot="sidebar" style="display: flex; flex-direction: column; gap: 6px; padding: 12px 0; min-width: 0">
      <x-logo mark="X" title="控制台" subtitle="Admin" style="padding: 2px 16px 10px"></x-logo>
      <x-menu>
        <x-menu-group label="概览" collapsible>
          <x-menu-item value="dash">仪表盘</x-menu-item>
          <x-menu-item value="stat">数据统计</x-menu-item>
        </x-menu-group>
        <x-menu-group label="管理" collapsible>
          <x-menu-item value="user">用户</x-menu-item>
          <x-menu-item value="set">设置</x-menu-item>
        </x-menu-group>
      </x-menu>
    </div>
    <div style="padding: 24px; min-height: 100%">
      <h3 style="margin: 0 0 8px">主内容区</h3>
      <p style="margin: 0; color: var(--xie-color-muted)">点侧栏右下角骑跨分隔线的小钮折叠侧栏：logo 只剩首字母、菜单项文字隐去。</p>
    </div>
</x-container>
```

### 不要内置折叠钮：collapsible = false

内置折叠钮默认开；在脚本里设 el.collapsible = false 即隐藏小钮（标准布尔属性只表达出现即真，关默认开走 property / Vue :collapsible="false"）；折叠能力没消失，用 rail 属性或 toggleRail() 由宿主自己接管

```html
<x-container id="cont-demo" style="height: 320px; border: 1px solid var(--xie-color-border); border-radius: 10px; overflow: hidden">
    <div slot="sidebar" style="display: flex; flex-direction: column; gap: 6px; padding: 12px 0; min-width: 0">
      <x-logo mark="X" title="控制台" subtitle="Admin" style="padding: 2px 16px 10px"></x-logo>
      <x-menu>
        <x-menu-group label="概览" collapsible>
          <x-menu-item value="dash">仪表盘</x-menu-item>
          <x-menu-item value="stat">数据统计</x-menu-item>
        </x-menu-group>
        <x-menu-group label="管理" collapsible>
          <x-menu-item value="user">用户</x-menu-item>
          <x-menu-item value="set">设置</x-menu-item>
        </x-menu-group>
      </x-menu>
    </div>
    <div style="padding: 24px; min-height: 100%">
      <h3 style="margin: 0 0 8px">主内容区</h3>
      <p style="margin: 0; color: var(--xie-color-muted)">点侧栏右下角骑跨分隔线的小钮折叠侧栏：logo 只剩首字母、菜单项文字隐去。</p>
    </div>
</x-container>
<x-button id="cont-btn" size="sm" style="margin-top: 12px">宿主自己的折叠钮</x-button>
<span id="cont-status" style="margin-left: 12px; font-size: 13px; color: var(--xie-color-muted)">rail=false</span>
```

```js
const cont = document.querySelector("#cont-demo");
cont.collapsible = false; // 默认 true；关闭写 property（Vue 用 :collapsible="false"）
document.querySelector("#cont-btn").addEventListener("click", () => cont.toggleRail());
cont.addEventListener("x-rail-change", (e) => console.log("rail =", e.detail.rail));
```

交互：容器底部内置折叠按钮（`collapsible` 时显示），点击切换 rail 并派发 `x-rail-change`。rail 会被容器下沉给子树里的 `x-logo` 与 `x-menu`，菜单再扇出到每一项。选中态仍由 `x-menu` 负责，容器不含路由/菜单逻辑。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `rail` | 侧栏是否折叠为窄栏（下沉给 logo/menu） | boolean | false |
| `side` | 侧栏方位 | 'left' \| 'right' | 'left' |
| `sidebar-width` | 侧栏展开宽度（property sidebarWidth） | CSS 长度 | '260px' |
| `rail-width` | 侧栏折叠宽度（property railWidth） | CSS 长度 | '68px' |
| `collapsible` | 是否显示内置折叠按钮；默认 true，关闭写 el.collapsible = false（Vue 用 :collapsible="false"；只影响按钮显隐，rail/toggleRail() 仍可用） | boolean | true |

### 方法 Methods

| 方法 | 说明 |
| --- | --- |
| `toggleRail(force?)` | 切换侧栏折叠；force 可显式指定目标态 |
| `scrollContentTop()` | 主内容区滚动回顶部 |

### 事件 Events

| 事件 | 说明 | 回调参数 |
| --- | --- | --- |
| `x-rail-change` | 折叠态变化时触发（供外部持久化） | { rail } |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `header` | 顶部区（存在才渲染） |
| `sidebar` | 侧栏（放 x-logo + x-menu 等） |
| `(默认)` | 主内容区（自身滚动） |
| `footer` | 底部区（存在才渲染） |

### CSS 部分 Part

| part | 说明 |
| --- | --- |
| `base` | 整体网格容器 |
| `header` | 顶部容器 |
| `sidebar` | 侧栏容器 |
| `main` | 主内容容器 |
| `footer` | 底部容器 |
| `rail-toggle` | 内置折叠按钮 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Container.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
