---
id: "badge"
title: "Badge 徽标"
category: "basic"
categoryLabel: "基础组件"
tag: "x-badge"
source: "demo-vue/src/pages/Badge.vue"
---

# Badge 徽标

小号状态标记：不塞内容时是行内胶囊/圆点（独立模式，当微标签用），塞了内容就浮到其四角（锚定模式，带背景色环与所附内容分隔）。数字超过 max 折叠为 `${max}+`，值为 0 默认隐藏。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-badge` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 独立用法

不写子内容即行内胶囊；value 为文本或数字，dot 收成圆点

```html
<div class="demo-stage">
  <x-badge value="5"></x-badge>
  <x-badge value="41"></x-badge>
  <x-badge value="128" max="99"></x-badge>
  <x-badge value="new" color="danger"></x-badge>
  <x-badge value="HOT" color="primary" size="lg"></x-badge>
  <x-badge dot></x-badge>
</div>
```

### 锚定到内容四角

往 &lt;x-badge&gt; 里放任意元素即进入锚定态，placement 选角（默认 top-right）

```html
<div class="demo-stage" style="gap: 32px">
  <x-badge value="6" placement="top-right"><x-avatar text="X" color="primary" shape="rounded"></x-avatar></x-badge>
  <x-badge value="6" placement="top-left"><x-avatar text="X" color="primary" shape="rounded"></x-avatar></x-badge>
  <x-badge value="6" placement="bottom-right"><x-avatar text="X" color="primary" shape="rounded"></x-avatar></x-badge>
  <x-badge value="6" placement="bottom-left"><x-avatar text="X" color="primary" shape="rounded"></x-avatar></x-badge>
</div>
```

### 数字溢出与 0 值

纯数字超过 max 折叠为 ${max}+；value="0" 默认隐藏，show-zero 强制显示

```html
<div class="demo-stage" style="gap: 24px">
  <x-badge value="99" max="99"></x-badge>
  <x-badge value="100" max="99"></x-badge>
  <x-badge value="9999" max="999"></x-badge>
  <x-badge value="0"></x-badge>
  <x-badge value="0" show-zero></x-badge>
</div>
```

### 语义色

color 走全库统一 7 角色；default 为中性反色实底，随主题明暗联动

```html
<div class="demo-stage">
  <x-badge value="●" color="default"></x-badge>
  <x-badge value="8" color="primary"></x-badge>
  <x-badge value="8" color="secondary"></x-badge>
  <x-badge value="8" color="success"></x-badge>
  <x-badge value="8" color="warning"></x-badge>
  <x-badge value="8" color="danger"></x-badge>
  <x-badge value="8" color="info"></x-badge>
</div>
```

### 尺寸

size 三档 sm/md/lg，胶囊高与圆点、字号一并联动

```html
<div class="demo-stage">
  <x-badge value="12" size="sm"></x-badge>
  <x-badge value="12" size="md"></x-badge>
  <x-badge value="12" size="lg"></x-badge>
</div>
```

### 动态计数

改 value 即时更新；归零后徽标自动消失（max=9 演示溢出）

```html
<div class="demo-stage" style="gap: 20px">
  <x-badge id="badge-dyn" value="0" max="9" color="danger"><x-icon name="settings" size="24px"></x-icon></x-badge>
  <x-button id="badge-inc" variant="soft" color="success">+1</x-button>
  <x-button id="badge-dec" variant="soft" color="secondary">-1</x-button>
  <x-button id="badge-zero" variant="outline">归零（看它消失）</x-button>
</div>
```

```js
const b = document.querySelector("#badge-dyn");
let count = 0;
const paint = () => b.value = String(count);
document.querySelector("#badge-inc").addEventListener("click", () => { count++; paint(); });
document.querySelector("#badge-dec").addEventListener("click", () => { count = Math.max(0, count - 1); paint(); });
document.querySelector("#badge-zero").addEventListener("click", () => { count = 0; paint(); });
```

## 设计要点

徽标本身**不带交互**：它是纯展示标记，点击等交互应由其锚定的宿主元素承担。锚定/独立两态由内部检测 slot 是否有实际内容自动切换（`data-anchored`），无需手动开关。数字折叠只对**纯数字**字符串生效，`"new"` / `"12k+"` 等原样展示。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `value` | 徽标内容（数字或短文本）；空且非 dot 时整体隐藏 | string | '' |
| `max` | 纯数字超过 max 显示 `${max}+`；0 = 不设上限 | number | 99 |
| `dot` | 圆点模式：只显示小圆点，忽略 value 文本 | boolean | false |
| `show-zero` | value 为 "0" 时是否仍显示（默认隐藏） | boolean | false |
| `color` | 语义色（反射） | 'default' \| 'primary' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'info' | 'default' |
| `placement` | 锚定角（反射，仅锚定态有意义） | 'top-right' \| 'top-left' \| 'bottom-right' \| 'bottom-left' | 'top-right' |
| `size` | 尺寸档位（反射） | 'sm' \| 'md' \| 'lg' | 'md' |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 放入任意元素即进入锚定态，徽标浮到其角上；不放内容则为独立胶囊/圆点 |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `badge` | x-badge | 徽标本体（胶囊/圆点） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Badge.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
