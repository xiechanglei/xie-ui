---
id: "animation"
title: "Animation 动效"
category: "layout"
categoryLabel: "布局组件"
tag: "x-animation"
source: "demo-vue/src/pages/Animation.vue"
---

# Animation 动效包裹件

把任意内容包进 `<x-animation>`，内容就按预设动画运转：无限旋转、3D 翻转、果冻抖动、浮动呼吸……与外观件职责正交——x-box 管面、x-flex 管排布、本件只管「施加在内容上的动效」，不关心被包的是什么。旋钮全部是纯 CSS，仅「点击重放」用到一点 JS。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-animation` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### Playground：下拉框实时调参

一张展示面，name / duration / easing / iterations / trigger 五档下拉即选即生效；选「预设」交回各动画自带节奏；trigger 切到 hover/click 后到卡片上悬停、点击体验门控

```html
<x-flex direction="column" gap="md" style="width: 100%">
  <x-flex gap="md" wrap style="width: 100%">
    <x-flex direction="column" gap="xs">
    <x-text variant="caption">name 动画</x-text>
    <x-select id="anim-pg-name" value="spin" style="min-width: 150px">
      <option value="spin">spin</option>
      <option value="flip-x">flip-x</option>
      <option value="flip-y">flip-y</option>
      <option value="pulse">pulse</option>
      <option value="float">float</option>
      <option value="bounce">bounce</option>
      <option value="jelly">jelly</option>
      <option value="shake">shake</option>
      <option value="wobble">wobble</option>
      <option value="none">none</option>
    </x-select>
  </x-flex>
    <x-flex direction="column" gap="xs">
    <x-text variant="caption">duration 时长</x-text>
    <x-select id="anim-pg-duration" value="preset" style="min-width: 150px">
      <option value="preset">预设</option>
      <option value="0.5s">0.5s</option>
      <option value="1s">1s</option>
      <option value="2s">2s</option>
      <option value="4s">4s</option>
    </x-select>
  </x-flex>
    <x-flex direction="column" gap="xs">
    <x-text variant="caption">easing 缓动</x-text>
    <x-select id="anim-pg-easing" value="preset" style="min-width: 150px">
      <option value="preset">预设</option>
      <option value="linear">linear</option>
      <option value="ease-in-out">ease-in-out</option>
      <option value="ease-out">ease-out</option>
      <option value="cubic-bezier(.3, 1.6, .5, 1)">cubic-bezier(.3, 1.6, .5, 1)</option>
    </x-select>
  </x-flex>
    <x-flex direction="column" gap="xs">
    <x-text variant="caption">iterations 次数</x-text>
    <x-select id="anim-pg-iterations" value="preset" style="min-width: 150px">
      <option value="preset">预设</option>
      <option value="1">1</option>
      <option value="2">2</option>
      <option value="infinite">infinite</option>
    </x-select>
  </x-flex>
    <x-flex direction="column" gap="xs">
    <x-text variant="caption">trigger 触发</x-text>
    <x-select id="anim-pg-trigger" value="always" style="min-width: 150px">
      <option value="always">always</option>
      <option value="hover">hover</option>
      <option value="click">click</option>
    </x-select>
  </x-flex>
  </x-flex>
  <x-box variant="soft" padding="xl" style="text-align: center">
    <x-animation id="anim-pg-target" name="spin">
      <x-box variant="gradient" color="primary" padding="md" width="fit" style="display: inline-block">动起来的卡片</x-box>
    </x-animation>
  </x-box>
</x-flex>
```

```js
const target = document.getElementById('anim-pg-target');
const bind = (key) => {
  document.getElementById(`anim-pg-${key}`).addEventListener('x-change', (e) => {
    const v = e.detail.value; // 「预设」是占位项：置空属性即交回预设档
    target[key] = v === 'preset' ? '' : v;
  });
};
['name', 'duration', 'easing', 'iterations', 'trigger'].forEach(bind);
```

### 一次性抖动（点击重放）

jelly 果冻挤压 / shake 左右抖 / wobble 摇摆回正；预设缺省只播 1 轮，配 trigger="click" 点一下重放一下

```html
<x-flex gap="lg" wrap>
  <x-animation name="jelly" trigger="click" style="flex: 1 1 150px; text-align: center">
    <x-box variant="gradient" color="warning" padding="md">点我一下 · jelly</x-box>
  </x-animation>
  <x-animation name="shake" trigger="click" style="flex: 1 1 150px; text-align: center">
    <x-box variant="gradient" color="warning" padding="md">点我一下 · shake</x-box>
  </x-animation>
  <x-animation name="wobble" trigger="click" style="flex: 1 1 150px; text-align: center">
    <x-box variant="gradient" color="warning" padding="md">点我一下 · wobble</x-box>
  </x-animation>
</x-flex>
```

### 触发方式 trigger

always（缺省）/ hover 悬停才动 / click 点击重放一轮

```html
<x-flex gap="lg" wrap>
  <x-animation name="pulse">
    <x-box variant="soft" padding="md" width="fit">always（缺省，挂载即动）</x-box>
  </x-animation>
  <x-animation name="jelly" trigger="hover">
    <x-box variant="soft" padding="md" width="fit">hover（悬停才动）</x-box>
  </x-animation>
  <x-animation name="shake" trigger="click">
    <x-box variant="soft" padding="md" width="fit">click（点击重放）</x-box>
  </x-animation>
</x-flex>
```

### 参数调节

duration / iterations / easing 覆盖预设档；预设自带的节奏见 API 表

```html
<x-flex gap="lg" wrap align="center">
  <x-animation name="spin" duration="6s">
    <x-box variant="solid" color="info" padding="md" width="fit">spin · duration="6s"</x-box>
  </x-animation>
  <x-animation name="jelly" iterations="3">
    <x-box variant="solid" color="success" padding="md" width="fit">jelly · iterations="3"</x-box>
  </x-animation>
  <x-animation name="bounce" easing="cubic-bezier(.3, 1.6, .5, 1)">
    <x-box variant="solid" color="danger" padding="md" width="fit">bounce · 弹性 easing</x-box>
  </x-animation>
</x-flex>
```

### 与其它组件组合

包裹对象不限：图标、头像、统计卡皆可；需要充满弹性容器时写 block 或自定宽度

```html
<x-flex gap="lg" wrap align="center">
  <x-animation name="spin" duration="3s"><x-icon name="settings"></x-icon></x-animation>
  <x-animation name="bounce"><x-avatar text="张" color="primary"></x-avatar></x-animation>
  <x-animation name="pulse" block style="flex: 1 1 240px">
    <x-box variant="gradient" color="success">被 pulse 的整张渐变统计卡（block 撑满）</x-box>
  </x-animation>
</x-flex>
```

## 注意事项

包裹层天然多出一个小盒子（`display:contents` 无盒子、无法承载 transform 动画），缺省 `inline-block` 包住内容；放进弹性/网格容器需要撑满时显式写 `block`。动画纯装饰不影响语义；用户开启「减弱动态效果」偏好时所有预设自动静止。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `name` | 动画预设（反射）；缺省不写即 none 静止 | 'none' \| 'spin' \| 'flip-x' \| 'flip-y' \| 'pulse' \| 'float' \| 'bounce' \| 'jelly' \| 'shake' \| 'wobble' | 'none' |
| `duration` | 时长，任意 CSS 时间（非法值忽略，回落预设）；缺省吃预设自带节奏 | &lt;CSS time&gt;，如 '2s' / '600ms' | 预设值 |
| `delay` | 延迟，同上（非法值忽略） | &lt;CSS time&gt; | '0s' |
| `easing` | 缓动函数（非法值忽略） | 'linear' \| 'ease-in-out' \| &lt;cubic-bezier(…)&gt; 等 | 预设值 |
| `iterations` | 播放次数（非法值忽略） | 'infinite' \| &lt;number&gt; | 预设值（连续档 infinite、一次性档 1） |
| `trigger` | 触发方式（反射） | 'always' \| 'hover' \| 'click' | 'always' |
| `pause` | 定格动画于当前帧（反射） | boolean | false |
| `block` | 宿主 display:block（反射）；缺省 inline-block 包住内容 | boolean | false |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 任意内容（组件、文字、图片…）——被包裹后整体运转 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Animation.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
