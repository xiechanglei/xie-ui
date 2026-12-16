---
id: "avatar"
title: "Avatar 头像"
category: "basic"
categoryLabel: "基础组件"
tag: "x-avatar"
source: "demo-vue/src/pages/Avatar.vue"
---

# Avatar 头像

定尺寸、可圆角、带底色的头像方块。内容回退链：图片（src）&gt; 文字（text）&gt; 姓名首字（name）&gt; 占位图标。底色/文字吃角色令牌，随主题实时联动。logo 的标识方块即复用本组件。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-avatar` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 图片头像

src 有值且加载成功则显示图片（object-fit:cover）

```html
<x-avatar src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%236366f1'/%3E%3Ccircle cx='20' cy='15' r='7' fill='white'/%3E%3Cpath d='M6 38a14 14 0 0 1 28 0' fill='white'/%3E%3C/svg%3E" alt="示例头像"></x-avatar>
```

### 文字 / 姓名首字

无图时显 text；仅有 name 时自动取第一个字（同 logo）

```html
<x-avatar text="AB" color="primary"></x-avatar>
<x-avatar name="Ada Lovelace" color="success"></x-avatar>
<x-avatar name="Linus Torvalds"></x-avatar>
```

### 占位图标

既无图又无文字/name 时显示内置 user 占位

```html
<x-avatar color="secondary"></x-avatar>
```

### 加载失败回退

src 加载失败自动回退到文字，保证不出现破图

```html
<x-avatar src="/no-such-image.png" text="ZP" color="danger"></x-avatar>
```

### 形状 shape

default（不写即是，跟随主题面板全局圆角档位）/ circle / rounded / square

```html
<x-avatar text="随"></x-avatar>
<x-avatar text="圆" shape="circle"></x-avatar>
<x-avatar text="角" shape="rounded" color="warning"></x-avatar>
<x-avatar text="方" shape="square" color="info"></x-avatar>
```

### 尺寸 size

令牌 sm / md（默认）/ lg 或任意长度（如 56px）

```html
<x-avatar text="S" size="sm" color="primary"></x-avatar>
<x-avatar text="M" size="md" color="primary"></x-avatar>
<x-avatar text="L" size="lg" color="primary"></x-avatar>
<x-avatar text="XL" size="56px" color="primary"></x-avatar>
```

### 配色角色 color

文字态底色吃 --xie-color-{role}/-fg 令牌

```html
<x-avatar text="D" color="default"></x-avatar>
<x-avatar text="P" color="primary"></x-avatar>
<x-avatar text="S" color="secondary"></x-avatar>
<x-avatar text="S" color="success"></x-avatar>
<x-avatar text="W" color="warning"></x-avatar>
<x-avatar text="D" color="danger"></x-avatar>
<x-avatar text="I" color="info"></x-avatar>
```

提示：图片加载失败、或 src 为空时，会依次回退到 `text` → `name` 首字母 → 占位图标；深浅色与主色切换时底色/字色自动联动。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `src` | 图片地址（有且加载成功则显示图片） | string | '' |
| `alt` | 图片无障碍名 | string | '' |
| `text` | 无图时显示的文字（首字母 / emoji） | string | '' |
| `name` | text 为空时从姓名取第一个字（大写） | string | '' |
| `size` | 尺寸：令牌别名或 CSS 长度 | 'sm' \| 'md' \| 'lg' \| &lt;长度&gt; | 'md' |
| `shape` | 形状：default 跟随全局圆角档位（吃 --xie-radius-md） | 'default' \| 'circle' \| 'rounded' \| 'square' | 'default' |
| `color` | 文字态底色角色（default 为中性缺省态，非强调角色） | 'default' \| 'primary' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'info' | 'default' |

### CSS 部分 Part

| part | 说明 |
| --- | --- |
| `base` | 内部包裹盒（display:contents 定制钩子） |
| `image` | 图片元素 |
| `text` | 文字元素 |
| `placeholder` | 占位图标（x-icon） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Avatar.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
