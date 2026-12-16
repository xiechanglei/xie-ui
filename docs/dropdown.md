---
id: "dropdown"
title: "Dropdown 下拉菜单"
category: "feedback"
categoryLabel: "反馈与浮层"
tag: "x-dropdown"
source: "demo-vue/src/pages/Dropdown.vue"
---

# Dropdown 下拉菜单

「点一下、选一行的」下拉菜单：`x-popover` 的菜单化子集——面板贴触发件底沿起边对齐、宽度至少跟触发件一致、菜单行默认纵向铺满、点中任意一行即视为选完派发 `x-select` 并自动收起。行用配套部件 `x-dropdown-content` 归组（不用写 slot 魔法串、不用套 div），行内放什么元素仍由你定。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-dropdown / x-dropdown-content` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

触发件放默认插槽、菜单行归组进 x-dropdown-content；普通元素直接当行零样式即得菜单默认皮肤（对齐 Select 选项行），监听 x-select 拿被点的行

```html
<div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding: 48px 0 8px">
  <x-dropdown id="dd-basic">
    <x-button variant="outline">操作 ▾</x-button>
    <x-dropdown-content>
      <button>✏️ 重命名</button>
      <button>📋 复制</button>
      <button>📦 归档</button>
      <button style="color: var(--xie-color-danger)">🗑 删除</button>
    </x-dropdown-content>
  </x-dropdown>
  <span id="dd-basic-status" style="font-size: 13px; color: var(--xie-color-muted)">还没选</span>
</div>
```

```js
const dd = document.querySelector("#dd-basic");
dd.addEventListener("x-select", (e) => console.log(e.detail.item)); // detail.item 即被点的行
```

### 分隔与分组

面板只收口成菜单容器（4px 内边距、超高滚动），行间加 hr/分组标题随便拼；行内样式（如主题色）直接写 style 即可覆盖默认皮肤；也可不裹容器、直接把多个元素挂 slot="content"（同样默认纵排）

```html
<div style="padding: 48px 0 8px">
  <x-dropdown>
    <x-button variant="soft">排序 ▾</x-button>
    <x-dropdown-content>
      <button>名称</button>
      <button>大小</button>
      <button>修改时间</button>
      <hr style="border: 0; border-top: 1px solid var(--xie-color-border); margin: 4px 0">
      <button style="color: var(--xie-color-primary)">升序 ↑</button>
      <button style="color: var(--xie-color-primary)">降序 ↓</button>
    </x-dropdown-content>
  </x-dropdown>
</div>
```

### 四向落位

placement 同 x-popover（bottom 默认），空间不足自动翻到对侧

```html
<div style="display: flex; align-items: center; gap: 18px; flex-wrap: wrap; padding: 32px 0">
  <x-dropdown placement="top">
    <x-button variant="soft">top</x-button>
    <x-dropdown-content><button>上面</button><button>的面板</button></x-dropdown-content>
  </x-dropdown>
  <x-dropdown placement="bottom">
    <x-button variant="soft">bottom（默认）</x-button>
    <x-dropdown-content><button>下面</button><button>的面板</button></x-dropdown-content>
  </x-dropdown>
  <x-dropdown placement="left">
    <x-button variant="soft">left</x-button>
    <x-dropdown-content><button>左边</button><button>的面板</button></x-dropdown-content>
  </x-dropdown>
  <x-dropdown placement="right">
    <x-button variant="soft">right</x-button>
    <x-dropdown-content><button>右边</button><button>的面板</button></x-dropdown-content>
  </x-dropdown>
</div>
```

### 悬停触发（菜单栏）

trigger="hover" 得到经典菜单栏手感：移开有 150ms 宽限，横扫相邻菜单不断

```html
<div style="display: flex; gap: 4px; padding: 8px; border: 1px solid var(--xie-color-border); border-radius: var(--xie-radius-md)">
  <x-dropdown trigger="hover">
    <x-button variant="soft">文件</x-button>
    <x-dropdown-content>
      <button>新建</button>
      <button>打开…</button>
      <button>保存</button>
      <hr style="border: 0; border-top: 1px solid var(--xie-color-border); margin: 4px 0">
      <button>退出</button>
    </x-dropdown-content>
  </x-dropdown>
  <x-dropdown trigger="hover">
    <x-button variant="soft">编辑</x-button>
    <x-dropdown-content>
      <button>撤销</button>
      <button>重做</button>
    </x-dropdown-content>
  </x-dropdown>
  <span style="align-self: center; font-size: 12px; color: var(--xie-color-muted); margin-left: 8px">移开 150ms 自动收，连续横扫不误关</span>
</div>
```

### 宽度跟随触发件

面板 minWidth 自动取触发件宽度；内容更宽时自行撑开

```html
<div style="padding: 48px 0 8px">
  <x-dropdown>
    <x-button variant="outline" style="width: 260px; justify-content: space-between">宽触发件 → 面板至少一样宽 ▾</x-button>
    <x-dropdown-content>
      <button>面板宽度不小于触发件</button>
      <button>内容更长则自动撑开</button>
    </x-dropdown-content>
  </x-dropdown>
</div>
```

## 设计要点

dropdown 是 popover 的**子类**而非拷贝：只覆盖四个旋钮（交叉轴 `start` 对齐、宽度跟手、`closeOnChoose`、`haspopup=menu`），开合/Esc 栈/外部点关/焦点归还/fixed 落位全部继承，与 `x-dialog-header` 继承 `x-drawer-header` 同一套路。菜单行用 **`x-dropdown-content` 归组**：它连接时若没写 slot 会自动挂 `slot="content"` 进面板，消费者不用记魔法串。容器提供**默认行皮肤**（`::slotted`，参数对齐 `x-select` 选项行：32px 行高、中性字色、hover 底色、禁用态）：普通元素当行零样式即协调；行内放 `x-button` 等自带外观的组件则豁免不干涉，light DOM 行内样式永远可覆盖。监听 **`x-select` 拿 `detail.item`** 即被点的行，行内带什么数据（dataset/value/图标）自己取。需要完整 `role=menu/menuitem` 键盘漫游的场景请显式给行加 ARIA 或改用 `x-menu`。

## API

### x-dropdown · 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `open` | 面板开合（反射，可编程读写） | boolean | false |
| `placement` | 弹出方位（反射；起边对齐 + 宽度跟手已内置） | 'top' \| 'bottom' \| 'left' \| 'right' | 'bottom' |
| `trigger` | click 点开合 / hover 悬停开移开延时关 | 'click' \| 'hover' | 'click' |

### 方法 Methods

| 方法 | 说明 |
| --- | --- |
| `show() / hide() / toggle()` | 继承自 x-popover，等价于写 open 属性 |

### 事件 Events

| 事件 | 说明 |
| --- | --- |
| `x-select` | 点中面板内容时派发（收起面板前，bubbles/composed），detail:{ item }，item = 被点的行元素（x-dropdown-content 的直接子级；平铺写法则为宿主直接子级） |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 触发内容（常见为一个 x-button） |
| `content` | 菜单面板内容：主范式放一个 x-dropdown-content（它自动挂此插槽）；轻量写法也可直接把多个元素挂此插槽（同样默认纵排） |

### x-dropdown-content · 菜单行容器

| 要点 | 说明 |
| --- | --- |
| `定位` | 纯容器不带行为：归组菜单行、自动挂 slot="content"（已显式写 slot 则尊重）、:host 默认 flex 纵排逐行铺满 |
| `内容` | 直接子元素即菜单行，结构不预设（button / hr / 分组标题…）；普通元素吃容器默认行皮肤，x-button 等自带外观的组件豁免 |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `panel` | x-dropdown | 菜单面板（容器 4px 内边距、max-height 320px 超高滚动） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Dropdown.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
