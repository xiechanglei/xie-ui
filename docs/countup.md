---
id: "countup"
title: "CountUp 数字渐变"
category: "basic"
categoryLabel: "基础组件"
tag: "x-count-up"
source: "demo-vue/src/pages/CountUp.vue"
---

# CountUp 数字渐变

`<x-count-up>` 把数字从起点快速补间到目标值（打开页面时「从 0 涨上去」的统计效果）。核心语义是监听 `value`：目标值变化时从当前显示值续滚到新目标，中途改值不回跳。零依赖，rAF 驱动，等宽数字不抖宽。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-count-up` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

挂载即从 0 滚到 value；落定派发 x-finish

```html
<x-count-up value="87654" style="font-size: 28px; font-weight: 600"></x-count-up>
```

```js
const el = document.querySelector("x-count-up");
el.addEventListener("x-finish", (e) => console.log("落定", e.detail.value));
```

### 监听 value · 续滚语义

改 value 即从当前显示值滚向新值；滚动中途再改也不回跳，从画面上接着走

```html
<x-count-up id="cu-roll" value="500" duration="1200" style="font-size: 28px; font-weight: 600"></x-count-up>
<div class="demo-stage">
  <x-button id="cu-set1500" variant="outline" size="sm">改成 1500</x-button>
  <x-button id="cu-random" variant="outline" size="sm">快速连点看中途改值</x-button>
</div>
<div id="cu-roll-status" class="demo-status">当前 value = 500（等第一段落定）</div>
```

```js
const el = document.querySelector("#cu-roll");
el.value = 1500; // 从当前显示值（如已落定的 500）滚到 1500
el.value = 9999; // 滚动中途再改：从画面上的数字接着走，不回跳、不重播
```

### 前后缀 · 小数 · 分组

prefix/suffix 挂前后缀；decimals 缺省自动跟随目标值小数位；grouping 默认开，脚本里设 el.grouping = false 关掉千分位

```html
<div class="demo-stage" style="font-size: 28px; font-weight: 600">
  <x-count-up value="1289564" prefix="¥"></x-count-up>
  <x-count-up value="62.5" suffix="%" duration="1000"></x-count-up>
  <x-count-up value="-12345.6" duration="1000"></x-count-up>
  <x-count-up id="cu-no-group" value="1234567" suffix=" 人次"></x-count-up>
</div>
```

```js
const el = document.querySelector("#cu-no-group");
el.grouping = false; // 默认 true；关闭写 property（Vue 用 :grouping="false"）
```

### 尺寸与排版随上下文

组件是纯内联文本，字号/字重/颜色直接吃外层 CSS，可嵌进任何排版里

```html
<div style="font-size: 34px; font-weight: 700"><x-count-up value="98.6" suffix=" 分"></x-count-up></div>
<div style="margin-top: 8px; color: var(--xie-color-muted)">今天访问 <x-count-up value="1024" style="color: var(--xie-color-primary); font-weight: 600"></x-count-up> 人</div>
```

### 触发方式 trigger 与手动方法

mount 缺省即挂即滚；visible 首次进入视口才滚。play / reset / immediate 三个方法可随时干预

```html
<x-count-up id="cu-manual" value="2048" style="font-size: 28px; font-weight: 600"></x-count-up>
<div class="demo-stage">
  <x-button id="cu-play" variant="outline" size="sm">play()</x-button>
  <x-button id="cu-play8888" variant="outline" size="sm">play(8888)</x-button>
  <x-button id="cu-reset" variant="outline" size="sm">reset()</x-button>
  <x-button id="cu-immediate" variant="outline" size="sm">immediate()</x-button>
</div>
<div id="cu-manual-log" class="demo-status">mount 加载时已自动滚过一轮——先 reset 再 play 即可重播</div>
```

```js
el.play();       // visible 首播强启 / reset 后重播：滚向 value
el.play(8888);   // 带目标：等价于先 el.value = 8888 再滚，一步到位
el.reset();      // 退回 0 并停止（无参）；之后改 value 仍自动续滚
el.immediate();  // 无动画落定；也可 el.immediate(8888) 带目标
```

## API · x-count-up

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `value` | 目标数字（反射）。变更后从当前显示值续滚到新目标；首播固定从 0 滚起，初始不写即显示 0 | number | 0 |
| `duration` | 滚动时长（ms） | number | 1500 |
| `easing` | 缓动：linear / ease-out（先快后慢）/ ease-in-out | string | 'ease-out' |
| `decimals` | 小数位数；-1 = 自动跟随目标值小数位 | number | -1 |
| `grouping` | 千分位分隔开关（反射）；默认 true，关闭写 el.grouping = false（Vue 用 :grouping="false"） | boolean | true |
| `separator` | 千分位符 | string | ',' |
| `prefix / suffix` | 前缀 / 后缀文本（如 ¥、%、人） | string | '' |
| `trigger` | 起播方式（反射）：mount（缺省，即挂即滚）/ visible（首次进视口才滚）；未知值按 mount 兜底 | string | 'mount' |

| 方法 / 事件 / Part | 说明 |
| --- | --- |
| `play(target?)` | 启动滚动：从当前显示值滚向 target（缺省取当前 value）。传 target 等价于先写 value 再滚（含反射） |
| `reset()` | 无参数。退回 0 并停止；起播状态不丢，之后改 value 仍会自动续滚 |
| `immediate(target?)` | 无动画直接落定 target（缺省取当前 value） |
| `改目标` | 两条等价路径：写属性 el.value = 1500（已起播则自动续滚）；或一步 el.play(1500) |
| `x-finish` | 滚动落定时派发（bubbles+composed），detail:{ value } |
| `part` | num |

## 说明

实现细节：requestAnimationFrame 补间、零依赖；数字用 `tabular-nums` 等宽渲染，滚动过程宽度不抖动；`prefers-reduced-motion: reduce` 下不做动画直接落定目标值（同样派发 `x-finish`）。首播总是从 0 起滚，需要「从旧值滚向新值」时用 `el.immediate(400); el.play(500)` 组合。

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/CountUp.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
