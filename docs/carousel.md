---
id: "carousel"
title: "Carousel 轮播图"
category: "nav"
categoryLabel: "导航组件"
tag: "x-carousel"
source: "demo-vue/src/pages/Carousel.vue"
---

# Carousel 轮播图

`<x-carousel>` + `<x-carousel-item>` 整幅滑动浏览内容（banner / 图片组 / 功能介绍）。实现走**原生 scroll-snap**：触屏拖拽、触控板横扫、惯性滚动都是浏览器原生能力，JS 只做翻页协调。可配循环（loop）、自动播放（interval）、左右钮（arrows）与指示器（indicator）。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-carousel / x-carousel-item` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

缺省 dot 指示器 + 左右钮；非 loop 到端点箭头置灰；也可用触控板横扫/触屏拖拽

```html
<x-carousel style="height: 240px">
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #6366f1, #22d3ee); color: #fff; font-size: 26px; font-weight: 600">第 1 张</div></x-carousel-item>
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #f59e0b, #ef4444); color: #fff; font-size: 26px; font-weight: 600">第 2 张</div></x-carousel-item>
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #10b981, #0ea5e9); color: #fff; font-size: 26px; font-weight: 600">第 3 张</div></x-carousel-item>
</x-carousel>
```

### 循环 + 自动播放

loop 无限滚动：首尾克隆哨兵，环绕只挪一步、落定同位瞬移真张；interval 毫秒数即节奏；悬停、聚焦内部、切走页签自动暂停，移开恢复

```html
<x-carousel loop interval="1800" style="height: 240px">
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #6366f1, #22d3ee); color: #fff; font-size: 26px; font-weight: 600">第 1 张</div></x-carousel-item>
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #f59e0b, #ef4444); color: #fff; font-size: 26px; font-weight: 600">第 2 张</div></x-carousel-item>
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #10b981, #0ea5e9); color: #fff; font-size: 26px; font-weight: 600">第 3 张</div></x-carousel-item>
</x-carousel>
```

### 指示器与按钮形态

indicator：dot（缺省）/ line / none；示例下方轮播在脚本里设 el.arrows = false 收掉左右钮（默认 true，标准布尔属性只表达出现即真）

```html
<div style="margin-bottom: 4px; color: var(--xie-color-muted)">line 指示器：</div>
<x-carousel indicator="line" style="height: 240px">
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #6366f1, #22d3ee); color: #fff; font-size: 26px; font-weight: 600">第 1 张</div></x-carousel-item>
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #f59e0b, #ef4444); color: #fff; font-size: 26px; font-weight: 600">第 2 张</div></x-carousel-item>
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #10b981, #0ea5e9); color: #fff; font-size: 26px; font-weight: 600">第 3 张</div></x-carousel-item>
</x-carousel>
<div style="height: 12px"></div>
<div style="margin-bottom: 4px; color: var(--xie-color-muted)">无指示器、无按钮（纯拖拽 / 程序驱动）：</div>
<x-carousel id="car-plain" indicator="none" style="height: 240px">
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #6366f1, #22d3ee); color: #fff; font-size: 26px; font-weight: 600">第 1 张</div></x-carousel-item>
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #f59e0b, #ef4444); color: #fff; font-size: 26px; font-weight: 600">第 2 张</div></x-carousel-item>
</x-carousel>
```

```js
const car = document.querySelector("#car-plain");
car.arrows = false; // 默认 true；关闭写 property（Vue 用 :arrows="false"）
```

### 程序化控制

next()/prev()/goTo(i)；写 value 属性即滚向该张；滚动落定统一派发 x-change

```html
<x-carousel loop style="height: 240px">
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #6366f1, #22d3ee); color: #fff; font-size: 26px; font-weight: 600">第 1 张</div></x-carousel-item>
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #f59e0b, #ef4444); color: #fff; font-size: 26px; font-weight: 600">第 2 张</div></x-carousel-item>
  <x-carousel-item><div style="height: 100%; min-height: 220px; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #10b981, #0ea5e9); color: #fff; font-size: 26px; font-weight: 600">第 3 张</div></x-carousel-item>
</x-carousel>
<div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 8px">
  <x-button id="car-prev" variant="outline" size="sm">prev()</x-button>
  <x-button id="car-next" variant="outline" size="sm">next()</x-button>
  <x-button id="car-goto" variant="outline" size="sm">goTo(2)</x-button>
  <x-button id="car-value" variant="outline" size="sm">value = 0</x-button>
  <x-button id="car-auto" variant="outline" size="sm">自动播放开/关</x-button>
</div>
<div id="car-log" style="margin-top: 8px; color: var(--xie-color-muted); font-size: 13px">x-change：等待…</div>
```

```js
const car = document.querySelector("x-carousel");
car.next();           // 前进一张（loop 关到头不动，开则经哨兵一步环绕）
car.goTo(2);          // 直接跳第 3 张
car.value = 0;        // 写属性同样滚过去；落定都派发 x-change
car.interval = 1200;  // 随时开关自动播放（0 = 关）
car.addEventListener("x-change", (e) => console.log("当前", e.detail.value));
```

## 说明

实现取舍：滑轨是 `overflow-x:auto + scroll-snap-type:x mandatory`，每张自声明 `flex:0 0 100% + scroll-snap-align:start + scroll-snap-stop:always`（快速甩动也被迫逐站停靠，一次手势只翻一张），JS 不做平移几何。loop 的无限滚动用经典克隆哨兵：首尾各深克隆一张缓冲（aria-hidden + inert，不可交互不进无障碍树），落进哨兵区即同位瞬移真张。高度由消费方给（`style="height:…"`）或由张内容撑开。裁切圆角跟随主题圆角旋钮；`prefers-reduced-motion` 下切张为瞬移。键盘不截 ←→（翻页键易误伤），左右钮与指示器 Tab 可达。

## API · x-carousel

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `value` | 当前张序（0 起，不反射）。写它即滚向该张；拖拽落定后组件也会回写并派发 x-change | number | 0 |
| `loop` | 无限循环：首尾各挂一张克隆哨兵，环绕/拖过端点都只挪一步再同位无缝换张；关则端点箭头禁用、自动播放停在末张 | boolean | false |
| `interval` | 自动播放间隔 ms；0 = 不播。悬停/聚焦/页签隐藏时暂停，恢复后重新计时 | number | 0 |
| `arrows` | 左右圆钮开关；默认 true，关闭写 el.arrows = false（Vue 用 :arrows="false"） | boolean | true |
| `indicator` | 指示器：dot（小圆点）/ line（短条）/ none | string | 'dot' |
| `label` | 无障碍区域名（role=region 的 aria-label）；每张的「第 n 张，共 m 张」由根自动回写 | string | '轮播图' |

### 方法 / 事件 / Part

| 名称 | 说明 |
| --- | --- |
| `next() / prev()` | 相对当前张前进/后退（端点行为跟 loop） |
| `goTo(i)` | 滚向第 i 张（越界夹紧） |
| `x-change` | 滚动落定且张序变化时派发（bubbles+composed），detail:{ value }；任何来源同一条路径 |
| `part` | track / prev / next / indicators（张内 part="base" 在 x-carousel-item） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Carousel.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
