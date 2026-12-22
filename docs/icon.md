---
id: "icon"
title: "Icon 图标"
category: "basic"
categoryLabel: "基础组件"
tag: "x-icon"
source: "demo-vue/src/pages/Icon.vue"
---

# Icon 图标

本 UI 库自用图标的集中出口。出于组件库体积考虑，`x-icon` 内置注册表只收录各组件实际用到的少量 SVG（见下方“全部内置图标”），不预置海量图标。业务 / 装饰图标请用 `window.Xui.registerIcon(s)` 运行时自行注册（见下方“注册自己的图标”）。描边统一使用 currentColor，随文本色与主题联动。

## 引入

```js
import '@xie-work/xie-ui';
```

## 内置图标

因为组件库体积限制，内置图标有意只保留下面这几枚（都是组件内部消费所需：箭头/关闭/勾选/主题/眼睛等）。名称即 `name` 属性取值；需要更多图标请看下方“注册自己的图标”与“精选图标”。推荐图标集：[Solar（iconify）](https://icon-sets.iconify.design/solar)，本库内置图标即取自其 `-linear` 变体（CC BY 4.0）。

### 全部内置图标 · 实时读取内部 icons.ts 注册表，当前共 27 枚；名称即 name 属性取值，点击格子复制完整用法片段

动态取值：`chevron-right`、`chevron-left`、`chevrons-right`、`menu`、`user`、`close`、`chevron-down`、`check`、`check-circle`、`alert-triangle`、`info`、`x-circle`、`eye`、`eye-off`、`upload`、`file`、`sun`、`moon`、`settings`、`play`、`pause`、`replay`、`volume`、`volume-off`、`fullscreen`、`fullscreen-exit`、`picture-in-picture`

```html
<x-icon name="chevron-right" size="24px"></x-icon>
<x-icon name="chevron-left" size="24px"></x-icon>
<x-icon name="chevrons-right" size="24px"></x-icon>
<x-icon name="menu" size="24px"></x-icon>
<x-icon name="user" size="24px"></x-icon>
<x-icon name="close" size="24px"></x-icon>
…
```

## 示例

### 颜色跟随 currentColor

继承所在文字颜色；放进主题色容器即随主题色

```html
<div class="demo-stage" style="font-size: 22px">
  <span style="color: var(--xie-color-fg)"><x-icon name="moon"></x-icon></span>
  <span style="color: var(--xie-color-primary)"><x-icon name="moon"></x-icon></span>
  <span style="color: var(--xie-color-success)"><x-icon name="moon"></x-icon></span>
  <span style="color: var(--xie-color-danger)"><x-icon name="moon"></x-icon></span>
  <span style="color: var(--xie-color-warning)"><x-icon name="moon"></x-icon></span>
</div>
```

### 尺寸 size

size 接收任意 CSS 长度；默认 1em 随字号

```html
<div class="demo-stage">
  <x-icon name="sun" size="1em"></x-icon>
  <x-icon name="sun" size="16px"></x-icon>
  <x-icon name="sun" size="24px"></x-icon>
  <x-icon name="sun" size="36px"></x-icon>
</div>
```

### 内部消费：单一图标源

chevron-right→菜单分组折叠；close→抽屉关闭；sun/moon→外观开关；user→头像占位。此处 x-menu-group 折叠指示器即复用同一枚 chevron-right

```html
<x-menu style="max-width: 220px">
  <x-menu-group label="分组" collapsible>
    <x-menu-item value="a">项目 A</x-menu-item>
    <x-menu-item value="b">项目 B</x-menu-item>
  </x-menu-group>
</x-menu>
```

## 注册自己的图标

内置之外的图标，通过全局入口 `window.Xui`（引入库后自动创建）在运行时注入，`x-icon` 会立即重绘页面上同名实例。只需提供 viewBox 0 0 24 24 坐标系下的 &lt;svg&gt; 内部标记（不必带外层 &lt;svg&gt;），建议直接取自 [iconify Solar](https://icon-sets.iconify.design/solar) 等图标集。

```js
// 单个：svg 传 viewBox 0 0 24 24 坐标系下的内部标记（不含外层 <svg>）
window.Xui?.registerIcon('search', '`<circle cx="11" cy="11" r="7"/><path d="M20 20L16.5 16.5"/>`');

// 之后即可在任意组件里使用
// <x-icon name="search" size="20px"></x-icon>
```

```js
// 批量：一个对象一次灌入，返回 { registered, skipped }
const { registered, skipped } = window.Xui?.registerIcons({
  home: '`<path d="M4 11L12 4L20 11"/>`',
  bell: '`<path d="M18 15V10C18 6.7 15.3 4 12 4 ..."/>`',
}) ?? { registered: [], skipped: [] };

// 同名默认不覆盖，需要覆盖内置/旧图标时传 force=true
window.Xui?.registerIcons({ close: '`...`' }, true);

// 判断某名是否已登记（内置或已注册）
window.Xui?.hasIcon('search'); // true
```

提示：注册需在 `import '@xie-work/xie-ui'`（或按需入口）之后才能拿到 `window.Xui`；图标名只允许字母 / 数字 / 下划线 / 短横线，不合法会被忽略并告警。建议封装到自己项目的图标入口文件里，启动时统一注册。

## 精选图标

点击图标即可复制它的注册片段。图标描边统一使用 currentColor，可用下面控件实时预览颜色。

## API · x-icon

### 属性 Properties

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `name` | 注册表中的图标名；未登记渲染为空 svg（不报错） | string | '' |
| `size` | CSS 长度，驱动宽高（写入内部 --_icon-size） | string | ''（= 1em） |
| `label` | 无障碍名称（aria-label）；留空视为装饰（aria-hidden="true"） | string | '' |

### 样式部件 Parts

| part | 说明 |
| --- | --- |
| `svg` | 内部 &lt;svg&gt;，供外部覆盖 stroke-width 等 |

## 设计约定

注册表 icons.ts 为内部实现，不作为包公开 API 导出（仅 x-icon 组件是外部出口）。新增图标流程：先在 icons.ts 增加 name → 内部 SVG 条目，再在需要的组件模板里用 `<x-icon name>`。

统一约定：viewBox 0 0 24 24；fill="none"；stroke="currentColor"；stroke-width 2；stroke-linecap / stroke-linejoin round。所有条目均为单色描边图标，随主题明暗 / 主色即时联动。

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Icon.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
