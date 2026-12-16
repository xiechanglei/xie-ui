---
id: "slider"
title: "Slider 滑块"
category: "form"
categoryLabel: "表单组件"
tag: "x-slider"
source: "demo-vue/src/pages/Slider.vue"
---

# Slider 滑块

离散选项滑块：在若干等距档位间拖动或点选，手柄自动吸附到最近档位。适合「少量预设档位」的选择（如主题面板的圆角 / 尺寸 / 阴影），比一排分段按钮更紧凑。`value` 是选中档位下标。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-slider` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

options 逗号分隔档位标签，value 为下标；拖动实时 x-input、松手 x-change

```html
<x-slider id="slider-base" options="紧凑,标准,宽松" value="1" label="尺寸" style="max-width: 260px"></x-slider>
<span id="slider-base-out" style="margin-left: 16px; font-size: 13px; color: var(--xie-color-muted)">当前：标准</span>
```

```js
const s = document.querySelector("#slider-base");
const out = document.querySelector("#slider-base-out");
s.addEventListener("x-change", (e) => {
  out.textContent = "当前：" + e.detail.value;
});
```

### 多档位

档位数量不限，标签自动均分对齐到手柄下方

```html
<x-slider options="直角,小,中,大,圆" value="2" label="圆角" style="max-width: 300px"></x-slider>
```

### 禁用

disabled 让手柄不可拖动/聚焦

```html
<x-slider options="A,B,C,D" value="1" disabled label="禁用示例" style="max-width: 240px"></x-slider>
```

### 受控联动：拖动改整页圆角

监听 x-input 实时把档位映射到 data-xie-radius，所见即所得

```html
<x-slider id="slider-radius" options="直角,小,中,大,圆" value="2" label="整页圆角" style="max-width: 300px"></x-slider>
```

```js
const slider = document.querySelector("#slider-radius");
slider.addEventListener("x-input", (e) => {
  const map = ["none", "sm", "md", "lg", "full"];
  document.documentElement.setAttribute("data-xie-radius", map[e.detail.index]);
});
```

## 键盘与指针

手柄聚焦后方向键 ←/→/↑/↓ 逐档移动（首/末档停止）。指针：轨道点按定位、按住拖动跨档吸附。程序化设置 `value` 不派发事件，可作受控组件。当前不做 PageUp/Down/Home/End（MVP）。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `options` | 档位标签，逗号分隔；项数即档位数（反射） | string | '' |
| `value` | 选中档位下标（反射，0 ~ 项数-1） | number | 0 |
| `disabled` | 是否禁用（不可拖动/聚焦） | boolean | false |
| `label` | 无障碍名称（aria-label，无视觉表现） | string | '' |
| `name` | 表单字段名（FCCE 的 FormData 键，反射） | string | '' |

### 事件 Events

| 事件 | 说明 | 回调参数 |
| --- | --- | --- |
| `x-input` | 拖动过程中档位变化实时派发（composed） | { index, value } |
| `x-change` | 松手 / 键盘换档提交时派发（composed） | { index, value } |

### 样式部件 Parts

| part | 说明 |
| --- | --- |
| `part` | base / track / fill / stops / thumb / labels |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Slider.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
