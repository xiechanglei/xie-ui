---
id: "logo"
title: "Logo 品牌标识"
category: "basic"
categoryLabel: "基础组件"
tag: "x-logo"
source: "demo-vue/src/pages/Logo.vue"
---

# Logo 品牌标识

站点 / 侧栏顶部的品牌块：标识方块（mark）+ 名称（title）+ 副标题（subtitle）。mark 底色吃主色令牌随主题联动；rail 窄栏态只显首字母，配合 x-container 侧栏折叠使用。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-logo` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 完整形态

mark + title + subtitle

```html
<x-logo mark="X" title="xie-ui" subtitle="v0.0.1"></x-logo>
```

### 仅名称

省略 subtitle

```html
<x-logo mark="xie" title="xie-ui"></x-logo>
```

### 图片标识 src

logo 的 mark 复用 x-avatar，src 有值则显品牌图片（无图回退字母）

```html
<x-logo src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%232563eb'/%3E%3Ctext x='20' y='27' font-size='22' font-weight='700' fill='white' text-anchor='middle'%3EX%3C/text%3E%3C/svg%3E" title="xie-ui" subtitle="v0.0.1"></x-logo>
```

### 窄栏态 rail

隐藏 title/subtitle，mark 只显示首字母（大写）并居中

```html
<x-logo mark="xie-ui" title="xie-ui" subtitle="v0.0.1" rail></x-logo>
```

说明：rail 通常**不由手写**，而由父级 `x-container` 在侧栏折叠时自动下沉；单独使用时手动加 `rail` 属性即可预览效果。折叠动画期内侧栏轨道宽度是缓动的，而文字块的显隐是一帧切换的，因此 title/subtitle 固定单行不折行、文字块 `overflow:hidden` 随轨道宽裁切。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `mark` | 标识文字（方块内容；rail 时取其首字母） | string | '' |
| `src` | 品牌图片地址（传给内部 x-avatar；留空显字母） | string | '' |
| `title` | 名称 | string | '' |
| `subtitle` | 副标题（版本号 / 标语） | string | '' |
| `rail` | 窄栏态：隐藏文字、只显首字母（一般由 x-container 设置） | boolean | false |

### CSS 部分 Part

| part | 说明 |
| --- | --- |
| `mark` | 标识方块（内嵌 x-avatar） |
| `text` | 文字容器（title + subtitle） |
| `title` | 名称文本 |
| `subtitle` | 副标题文本 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Logo.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
