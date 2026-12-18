---
id: "container"
title: "Container 布局容器"
category: "layout"
categoryLabel: "布局组件"
tag: "x-container"
source: "demo-vue/src/pages/Container.vue"
---

# Container 布局容器

面向后台常见的「侧栏 + 内容」应用外壳：可选 header、sidebar 侧栏、默认主内容、可选 footer。桌面宽度下侧栏可折叠为窄栏（rail，菜单项有图标显图标，无图标自动以短标签徽标兜底）；宿主变窄到断点以下时侧栏自动切换为 off-canvas 抽屉（汉堡钮 + 遮罩 + Esc 关闭）。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-container` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础外壳（左侧栏 + 可折叠）

sidebar 放 x-logo + x-menu；菜单项无需图标，桌面点内置小钮折叠后自动显示短标签徽标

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
      <p style="margin: 0; color: var(--xie-color-muted)">桌面宽度下点侧栏右上角骑跨分隔线的小钮折叠：logo 居中只剩首字母，菜单收成短标签列（无须图标，悬停看完整名称）；宿主变窄时自动切为抽屉。</p>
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
      <p style="margin: 0; color: var(--xie-color-muted)">桌面宽度下点侧栏右上角骑跨分隔线的小钮折叠：logo 居中只剩首字母，菜单收成短标签列（无须图标，悬停看完整名称）；宿主变窄时自动切为抽屉。</p>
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
      <p style="margin: 0; color: var(--xie-color-muted)">桌面宽度下点侧栏右上角骑跨分隔线的小钮折叠：logo 居中只剩首字母，菜单收成短标签列（无须图标，悬停看完整名称）；宿主变窄时自动切为抽屉。</p>
    </div>
</x-container>
```

### 移动端抽屉（容器宽度 &lt; 768px 自动切换）

容器自身宽度低于 mobileBreakpoint 即切为单列 + off-canvas 抽屉：顶部出现汉堡钮，打开后遮罩可点、Esc 可关、选中菜单项自动关闭；拉宽回到桌面后恢复原 rail 状态

```html
<x-container collapsible style="width: 360px; max-width: 100%; height: 360px; border: 1px solid var(--xie-color-border); border-radius: 10px; overflow: hidden">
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
      <p style="margin: 0; color: var(--xie-color-muted)">桌面宽度下点侧栏右上角骑跨分隔线的小钮折叠：logo 居中只剩首字母，菜单收成短标签列（无须图标，悬停看完整名称）；宿主变窄时自动切为抽屉。</p>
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
      <p style="margin: 0; color: var(--xie-color-muted)">桌面宽度下点侧栏右上角骑跨分隔线的小钮折叠：logo 居中只剩首字母，菜单收成短标签列（无须图标，悬停看完整名称）；宿主变窄时自动切为抽屉。</p>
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

交互：桌面端内置折叠钮（`collapsible` 时显示）切换 rail 并派发 `x-rail-change`，rail 会被容器下沉给子树里的 `x-logo` 与 `x-menu`，菜单再扇出到每一项——rail 下菜单项有 `slot="icon"` 显图标，无图标则由 `x-menu-item` 自动取标签前两字符作为短标签徽标兜底（也可用 `abbr` 自定义），文字保留在无障碍树并以 `title` 悬停显示全名。宿主宽度小于 `mobileBreakpoint`（默认 768px，按容器自身宽度而非视口）时进入移动模式：侧栏变成覆盖抽屉，由 header 行的汉堡钮 / `toggleSidebar()` 开合，开合派发 `x-sidebar-change`，抽屉内始终显示完整菜单（不受桌面 rail 影响）。选中态仍由 `x-menu` 负责，容器不含路由/菜单逻辑。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `rail` | 桌面侧栏是否折叠为窄栏（下沉给 logo/menu）；菜单项有图标显图标，无图标自动使用短标签徽标 | boolean | false |
| `side` | 侧栏方位 | 'left' \| 'right' | 'left' |
| `sidebar-width` | 侧栏展开宽度（property sidebarWidth） | CSS 长度 | '260px' |
| `rail-width` | 侧栏折叠宽度（property railWidth） | CSS 长度 | '68px' |
| `collapsible` | 是否显示内置触发钮（桌面折叠钮 / 移动端抽屉汉堡钮）；默认 true，关闭写 el.collapsible = false（Vue 用 :collapsible="false"；只影响按钮显隐，rail/sidebarOpen 与 toggle*() 仍可用） | boolean | true |
| `sidebar-open` | 移动端抽屉是否打开（property sidebarOpen，反射） | boolean | false |
| `mobile-breakpoint` | 移动断点：宿主自身宽度低于该值切为抽屉模式；0 关闭移动模式（property mobileBreakpoint） | number(px) | 768 |
| `close-on-select` | 移动端抽屉内选中菜单项（x-select）后自动关闭；默认 true，关闭写 property el.closeOnSelect = false | boolean | true |

### 方法 Methods

| 方法 | 说明 |
| --- | --- |
| `toggleRail(force?)` | 桌面端切换侧栏折叠；移动端为空操作 |
| `showSidebar()` | 移动端打开侧栏抽屉（桌面端为空操作） |
| `hideSidebar()` | 移动端关闭侧栏抽屉（桌面端为空操作） |
| `toggleSidebar()` | 移动端开合抽屉；桌面端等价 toggleRail() |
| `scrollContentTop()` | 主内容区滚动回顶部 |

### 事件 Events

| 事件 | 说明 | 回调参数 |
| --- | --- | --- |
| `x-rail-change` | 桌面折叠态变化时触发（供外部持久化） | { rail } |
| `x-sidebar-change` | 移动抽屉开合变化时触发（供外部持久化） | { open, mode } |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `header` | 顶部区（存在才渲染；移动端内置汉堡钮也在这一行） |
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
| `rail-toggle` | 桌面内置折叠按钮 |
| `mobile-toggle` | 移动端内置抽屉触发按钮（汉堡钮） |
| `scrim` | 移动端抽屉遮罩 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Container.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
