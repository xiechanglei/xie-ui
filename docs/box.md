---
id: "box"
title: "Box 通用容器"
category: "layout"
categoryLabel: "布局组件"
tag: "x-box"
source: "demo-vue/src/pages/Box.vue"
---

# Box 通用容器

一块「有外观的面」：背景、描边、圆角、内边距、阴影。外观沿用 Button 的双轴范式（variant × color 正交），横向可选充满父元素或只包住子元素。缺省形态是 `ghost`（全透明）。它不管内部怎么排（交给 x-flex）、不当页面骨架（交给 x-container）。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-box` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 形态 variant

ghost（缺省，全透明只留间距）/ solid（实底色面）/ soft（淡底）/ outline（描边）/ gradient（左起渐隐底，见下）

```html
<x-flex gap="md" wrap>
  <x-box variant="solid" style="flex: 1 1 200px"><strong>Solid</strong><p style="margin: 6px 0 0">显式写 solid：中性卡面 surface 底 + 正文色，随主题翻转</p></x-box>
  <x-box variant="soft" style="flex: 1 1 200px"><strong>Soft</strong><p style="margin: 6px 0 0">淡色底，适合次级分区</p></x-box>
  <x-box variant="outline" style="flex: 1 1 200px"><strong>Outline</strong><p style="margin: 6px 0 0">透明底 + 描边，经典线框卡</p></x-box>
  <x-box style="flex: 1 1 200px"><strong>缺省</strong><p style="margin: 6px 0 0">不写 variant 即 ghost：全透明，只保留内边距与圆角</p></x-box>
</x-flex>
```

### 语义色 color

default（缺省中性）+ 6 强调角色，与形态正交；color 不会反推 variant

```html
<x-flex direction="column" gap="md">
  <x-flex gap="sm" wrap align="center">
  <x-box color="primary" variant="solid" width="fit" padding="sm">primary</x-box>
  <x-box color="secondary" variant="solid" width="fit" padding="sm">secondary</x-box>
  <x-box color="success" variant="solid" width="fit" padding="sm">success</x-box>
  <x-box color="warning" variant="solid" width="fit" padding="sm">warning</x-box>
  <x-box color="danger" variant="solid" width="fit" padding="sm">danger</x-box>
  <x-box color="info" variant="solid" width="fit" padding="sm">info</x-box>
</x-flex>
  <x-flex gap="sm" wrap align="center">
  <x-box color="primary" variant="soft" width="fit" padding="sm">primary soft</x-box>
  <x-box color="secondary" variant="soft" width="fit" padding="sm">secondary soft</x-box>
  <x-box color="success" variant="soft" width="fit" padding="sm">success soft</x-box>
  <x-box color="warning" variant="soft" width="fit" padding="sm">warning soft</x-box>
  <x-box color="danger" variant="soft" width="fit" padding="sm">danger soft</x-box>
  <x-box color="info" variant="soft" width="fit" padding="sm">info soft</x-box>
</x-flex>
</x-flex>
```

### 渐变 gradient

135° 斜向由角色色淡洗渐隐，叠在 surface/bg 混合实卡面上，左缘附一条角色色竖条；典型用于统计/概览卡，color 轴照常生效

```html
<x-flex gap="md" wrap style="width: 100%">
  <x-box variant="gradient" color="primary" style="flex: 1 1 220px">
    <x-flex direction="column" gap="xs">
      <x-text variant="caption">企业总数</x-text>
      <x-text variant="title" style="font-size: 28px; font-weight: 700">1</x-text>
      <x-text variant="caption">待审核 0 家</x-text>
    </x-flex>
  </x-box>
  <x-box variant="gradient" color="success" style="flex: 1 1 220px">
    <x-flex direction="column" gap="xs">
      <x-text variant="caption">师傅总数</x-text>
      <x-text variant="title" style="font-size: 28px; font-weight: 700">3</x-text>
      <x-text variant="caption">待审核 0 人</x-text>
    </x-flex>
  </x-box>
  <x-box variant="gradient" color="warning" style="flex: 1 1 220px">
    <x-flex direction="column" gap="xs">
      <x-text variant="caption">工单总数</x-text>
      <x-text variant="title" style="font-size: 28px; font-weight: 700">3</x-text>
      <x-text variant="caption">待派单 0 单</x-text>
    </x-flex>
  </x-box>
</x-flex>
```

### 宽度：充满 / 包住内容

width="full"（默认）block 横向充满父元素；width="fit" 只包住子元素

```html
<x-flex direction="column" gap="md">
  <x-box variant="solid">width="full"（缺省）：block 横向充满父元素</x-box>
  <x-box variant="solid" width="fit">width="fit"：只包住子元素</x-box>
</x-flex>
```

### 内边距 padding

令牌别名或任意 CSS 长度

```html
<x-flex gap="sm" wrap align="center">
  <x-box padding="none" variant="outline" width="fit">none</x-box>
  <x-box padding="xs" variant="outline" width="fit">xs</x-box>
  <x-box padding="sm" variant="outline" width="fit">sm</x-box>
  <x-box padding="md" variant="outline" width="fit">md</x-box>
  <x-box padding="lg" variant="outline" width="fit">lg（默认）</x-box>
  <x-box padding="28px" variant="outline" width="fit">28px 任意长度</x-box>
</x-flex>
```

### 圆角 radius

别名或任意长度；默认吃 --xie-radius 旋钮，随主题面板联动

```html
<x-flex gap="sm" wrap align="center">
  <x-box radius="none" color="primary" variant="solid" width="fit" padding="sm">none</x-box>
  <x-box radius="sm" color="primary" variant="solid" width="fit" padding="sm">sm</x-box>
  <x-box radius="md" color="primary" variant="solid" width="fit" padding="sm">md（默认）</x-box>
  <x-box radius="lg" color="primary" variant="solid" width="fit" padding="sm">lg</x-box>
  <x-box radius="full" color="primary" variant="solid" width="fit" padding="sm">full 胶囊</x-box>
</x-flex>
```

### 阴影 shadow

三档吃全局阴影令牌（强度旋钮 / 主题联动）

```html
<x-flex gap="lg" wrap align="center">
  <x-box shadow="none" width="fit" padding="sm" variant="outline">none</x-box>
  <x-box shadow="sm" width="fit" padding="sm" variant="solid">sm</x-box>
  <x-box shadow="md" width="fit" padding="sm" variant="solid">md</x-box>
  <x-box shadow="lg" width="fit" padding="sm" variant="solid">lg</x-box>
</x-flex>
```

### 可点暗示 hoverable

悬停浮起（阴影升档 + 微位移）并置 cursor:pointer；只给视觉，点击语义仍由消费者自理

```html
<x-flex gap="md" wrap>
  <x-box hoverable variant="solid" shadow="sm" width="fit" padding="md"><strong>悬停我</strong><p style="margin: 6px 0 0">阴影升档 + 微浮起，可点暗示</p></x-box>
  <x-box hoverable variant="outline" color="primary" width="fit" padding="md">outline + hoverable</x-box>
</x-flex>
```

### 组合：面 + 排布 + 排版

典型分工：x-box 出面（要卡面显式 solid），x-flex 排布，x-text / x-avatar / x-button 填内容

```html
<x-box variant="solid" shadow="md" padding="xl" style="flex: 1 1 100%">
  <x-flex align="center" gap="sm">
    <x-avatar text="张" color="primary"></x-avatar>
    <x-flex direction="column" gap="xs">
      <x-text variant="title">张三</x-text>
      <x-text variant="caption">前端工程师 · 在线</x-text>
    </x-flex>
    <x-flex style="margin-left: auto; gap: 8px">
      <x-button size="sm" variant="outline" color="default">发消息</x-button>
      <x-button size="sm">关注</x-button>
    </x-flex>
  </x-flex>
</x-box>
```

## 与其它布局件的边界

`x-box` 只管**面**（背景/描边/圆角/间距/阴影），内部要弹性排布用 `x-flex` 套在 slot 里；页面级骨架（侧栏/头部）用 `x-container`。需要整张卡可点击时 `hoverable` 只给视觉暗示——语义上请再包一层 `<a>` 或自行绑事件补 `tabindex`。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `variant` | 形态（填充样式，反射）；缺省不写即 ghost | 'ghost' \| 'solid' \| 'outline' \| 'soft' \| 'gradient' | 'ghost' |
| `color` | 语义色（与形态正交，反射）；default 为中性，仅 solid/soft/outline/gradient 下看得出差异 | 'default' \| 'primary' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'info' | 'default' |
| `width` | 横向尺寸（反射）：full 充满父元素 / fit 只包住子元素 | 'full' \| 'fit' | 'full' |
| `padding` | 内边距：令牌别名或任意 CSS 长度 | 'none' \| 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| &lt;length&gt; | 'lg'（16px） |
| `radius` | 圆角：别名或任意长度；默认吃 --xie-radius 旋钮，随主题面板联动 | 'none' \| 'sm' \| 'md' \| 'lg' \| 'full' \| &lt;length&gt; | 'md' |
| `shadow` | 阴影档位（反射），吃全局阴影令牌 | 'none' \| 'sm' \| 'md' \| 'lg' | 'none' |
| `hoverable` | 可点暗示：cursor:pointer + 悬停浮起（反射） | boolean | false |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 任意内容（文字、组件、x-flex 排布…） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Box.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
