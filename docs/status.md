---
id: "status"
title: "Status 状态灯"
category: "basic"
categoryLabel: "基础组件"
tag: "x-status"
source: "demo-vue/src/pages/Status.vue"
---

# Status 状态灯

`<x-status>` 是一颗表示当前状态的小圆点（在线/离线/运行中/异常），常与文字并排。颜色走全库统一 7 角色，缺省 `currentColor` 随上下文文字色联动；可选呼吸灯（pulse）与雷达波（halo）两种动画表达「活跃」与「强提醒」。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-status` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 语义色

color 与 button/badge/spinner 同一套 7 角色；default 不强行染色，跟随上下文文字色

```html
<p style="margin: 0"><x-status color="success"></x-status> 在线</p>
<p style="margin: 0"><x-status color="warning"></x-status> 空闲</p>
<p style="margin: 0"><x-status color="danger"></x-status> 离线</p>
<p style="margin: 0"><x-status></x-status> 中性（随文字色）</p>
```

### 尺寸 size

xs(4px) / sm(6px) / md(缺省 8px) / lg(12px)，行内小点与文字基线居中对齐

```html
<div class="demo-stage">
  <span><x-status size="xs"></x-status> xs</span>
  <span><x-status size="sm" color="success"></x-status> sm</span>
  <span><x-status size="md" color="primary"></x-status> md</span>
  <span><x-status size="lg" color="danger"></x-status> lg</span>
</div>
```

### 动画 pulse / halo

pulse 呼吸灯=「活跃/正在发生」；halo 雷达波=「告警/呼叫」级强提醒；prefers-reduced-motion 下自动静止

```html
<div class="demo-stage">
  <span><x-status color="info" pulse></x-status> 正在同步…</span>
  <span><x-status color="danger" halo></x-status> 服务器已离线</span>
</div>
```

### 组合场景 · 成员列表

与 x-avatar 等其他基础件并排使用；label 属性给读屏的状态名（不写则纯装饰，语义交给旁边文字）

```html
<div style="display: flex; align-items: center; gap: 10px; padding: 6px 0; border-bottom: 1px solid var(--xie-color-border)">
  <x-avatar size="sm" name="张三"></x-avatar>
  <span style="min-width: 64px">张三</span>
  <span style="display: inline-flex; align-items: center; gap: 6px; color: var(--xie-color-muted); font-size: 13px"><x-status color="success" label="在线"></x-status> 在线</span>
</div>
<div style="display: flex; align-items: center; gap: 10px; padding: 6px 0; border-bottom: 1px solid var(--xie-color-border)">
  <x-avatar size="sm" name="李四"></x-avatar>
  <span style="min-width: 64px">李四</span>
  <span style="display: inline-flex; align-items: center; gap: 6px; color: var(--xie-color-muted); font-size: 13px"><x-status color="warning" label="忙碌"></x-status> 忙碌</span>
</div>
<div style="display: flex; align-items: center; gap: 10px; padding: 6px 0">
  <x-avatar size="sm" name="王五"></x-avatar>
  <span style="min-width: 64px">王五</span>
  <span style="display: inline-flex; align-items: center; gap: 6px; color: var(--xie-color-muted); font-size: 13px"><x-status color="default" label="离线"></x-status> 离线</span>
</div>
```

## API · x-status

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `color` | 语义色（反射）：default（currentColor 随上下文）/ primary / secondary / success / warning / danger / info | string | 'default' |
| `size` | 直径档位（反射）：xs 4px / sm 6px / md 8px / lg 12px | string | 'md' |
| `pulse` | 呼吸灯动画（反射 Boolean）：透明度脉动，表示「活跃/正在发生」 | boolean | false |
| `halo` | 雷达波动画（反射 Boolean）：向外扩散渐隐涟漪，强提醒 | boolean | false |
| `label` | 无障碍名：写了才有 role="img" + aria-label；缺省 aria-hidden 纯装饰 | string | '' |

| 定制 | 说明 |
| --- | --- |
| `part` | dot |
| `--_st-color` | 任意色逃生舱：不占 color 属性位，x-status{ --_st-color:#e11 } 直接覆写 |

## 说明

与 `x-badge` 的 `dot` 模式分工：badge 的圆点是「有未读/有更新」的角标信号（锚定在内容四角），status 是文档流里的状态灯，常与文字并排读作「● 在线」。动画实现为纯 CSS，零 JS 参与；`prefers-reduced-motion: reduce` 下自动静止。

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Status.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
