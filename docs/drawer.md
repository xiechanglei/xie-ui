---
id: "drawer"
title: "Drawer 抽屉"
category: "feedback"
categoryLabel: "反馈与浮层"
tag: "x-drawer"
source: "demo-vue/src/pages/Drawer.vue"
---

# Drawer 抽屉

从视口边缘滑入的浮动面板，自带遮罩、Esc 关闭与滚动锁。两种写法：快捷只给 title / subtitle（抽屉自动生成带关闭按钮的头部），或显式组合 `<x-drawer-header>` / `<x-drawer-footer>`（与内容无分隔线，中部内容自动滚动）。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-drawer / x-drawer-header / x-drawer-footer` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 快捷用法（title / subtitle）

不放 header 子元素时，抽屉自动生成一个 show-close 的头部；适合「一句话拉起一个抽屉」的临时场景

```html
<x-button id="dr-quick-btn" variant="soft" color="primary">打开快捷抽屉（只写 title）</x-button>
<x-drawer id="dr-quick" title="快捷抽屉" subtitle="仅靠 title / subtitle 自动生成头部" label="快捷抽屉">
  <div>
    <p style="margin: 0; color: var(--xie-color-muted); line-height: 1.7">这里只写了 title / subtitle 两个属性，没有手写「x-drawer-header」：抽屉自动补出带关闭按钮的头部（title 会被转入 property，故不会冒出原生 tooltip）。</p>
  </div>
</x-drawer>
```

```js
const btn = document.querySelector("#dr-quick-btn");
const drawer = document.querySelector("#dr-quick");
btn.addEventListener("click", () => drawer.show());
```

### 基础用法（header + footer 子组件）

需要定制头部内容（富标题、标签、图标）或去掉关闭按钮时，回到显式 x-drawer-header；此时内部自动头部让位。footer 按钮只写 command="close"，无需拿引用绑 click

```html
<x-button id="dr-base-btn" variant="solid">打开右侧抽屉</x-button>
<x-drawer id="dr-base" label="右侧抽屉示例">
  <x-drawer-header show-close subtitle="管理此工作区的提醒方式">通知设置</x-drawer-header>
  <div>
    <p style="margin: 0; color: var(--xie-color-muted); line-height: 1.7">这里是抽屉主体（默认内容）。header / footer 是独立子组件，与内容之间没有分隔线；中部内容自动填满剩余高度并可滚动。</p>
  </div>
  <x-drawer-footer>
    <x-button command="close">取消</x-button>
    <x-button command="close" variant="solid">确定</x-button>
  </x-drawer-footer>
</x-drawer>
<div id="dr-base-log" style="margin-top: 8px; color: var(--xie-color-muted)">事件：无</div>
```

```js
const btn = document.querySelector("#dr-base-btn");
const drawer = document.querySelector("#dr-base");
btn.addEventListener("click", () => drawer.show());
drawer.addEventListener("x-close", () => console.log("抽屉已关闭"));
```

### 左侧 & 不显示关闭按钮

placement="left" + width，header 不加 show-close 即无关闭按钮、无 footer

```html
<x-button id="dr-left-btn" variant="outline">打开左侧抽屉（无关闭按钮 · 320px）</x-button>
<x-drawer id="dr-left" placement="left" width="320px" label="左侧抽屉">
  <x-drawer-header>左侧抽屉</x-drawer-header>
  <div>
    <p style="margin: 0; color: var(--xie-color-muted); line-height: 1.7">placement="left" + width，header 不加 show-close 即无关闭按钮、也没有 footer。</p>
  </div>
</x-drawer>
```

```js
const btn = document.querySelector("#dr-left-btn");
const drawer = document.querySelector("#dr-left");
btn.addEventListener("click", () => drawer.show());
```

## 关闭的接线方式

footer 里的按钮不必拿到抽屉的引用、也不必绑 click：写 `command="close"` 即向上递交关闭意图，链上最近的 `x-drawer` / `x-dialog` 认领后走 `hide()`（仍会先派发可取消的 `x-close`）。同理 `x-drawer-header` 的关闭按钮也不认宿主，所以它与 `x-dialog-header` 能共用一份实现。

## 配合主题面板

`x-theme-panel` 即基于本抽屉构建——标题与关闭按钮取自 `<x-drawer-header show-close>`，底部「恢复默认」取自 `<x-drawer-footer>`。见左侧「指南 · 主题定制」。

## API

### x-drawer · 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `open` | 是否展开（反射属性） | boolean | false |
| `placement` | 滑入方向 | 'left' \| 'right' | 'right' |
| `width` | 面板宽度 | string (CSS 长度) | '440px' |
| `lock-scroll` | 展开时锁定页面滚动 | boolean | true |
| `label` | 无障碍名称（aria-label）；留空时回退用 title | string | '' |
| `title` | 快捷头部主标题：无显式 header 时自动生成带头部；属性会被转入 property（不留原生 title attribute） | string | '' |
| `subtitle` | 快捷头部副标题（自动头部内以 x-text caption 排于主标题下方） | string | '' |

### x-drawer-header · 属性

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `show-close` | 显示右上角关闭按钮（点击向上递交 close 命令，由所属抽屉认领后关闭） | boolean | false |
| `subtitle` | 主标题下方的次要说明行（复用 x-text variant="caption"）；留空不渲染 | string | '' |

### 结构 Composition

| 标签 | 说明 |
| --- | --- |
| `x-drawer-header` | 头部：默认插槽放标题；subtitle 放副标题；show-close 控制关闭按钮；与内容无分隔线 |
| `（普通元素）` | 中部主体：作为 x-drawer 直接子元素，自动占据剩余高度并可滚动、留白（建议用单个包裹元素） |
| `x-drawer-footer` | 底部操作区：内容右对齐、贴底；与内容无分隔线 |

### 方法 Methods（x-drawer）

| 方法 | 说明 |
| --- | --- |
| `show()` | 打开抽屉 |
| `hide()` | 关闭抽屉（先派发可取消的 x-close） |
| `toggle()` | 切换 |

### 事件 Events

| 事件 | 说明 | detail |
| --- | --- | --- |
| `x-close` | 遮罩点击 / Esc / header 关闭按钮 / hide() 时派发，cancelable | 无 |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `panel` | x-drawer | 滑入的面板容器 |
| `scrim` | x-drawer | 半透明遮罩 |
| `header` | x-drawer | 自动生成的头部（仅快捷用法） |
| `title` | x-drawer-header | 标题文字容器 |
| `subtitle` | x-drawer-header | 副标题（x-text） |
| `close` | x-drawer-header | 关闭按钮 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Drawer.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
