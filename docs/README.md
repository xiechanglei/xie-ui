# xie-ui 文档索引（Markdown）

> 本目录由 `scripts/gen-docs.mjs` 从 demo-vue 文档站自动提取生成，与页面示例、API 表同源；请通过 `npm run gen:docs` 更新。
>
> 适合离线阅读、全文检索与 AI 上下文注入。每个页面一个 Markdown 文件，文件名即文档站路由 id。

## 快速入口

- 组件库总览 / 安装 / Vue & React 接入：[start.md](./start.md)
- 使用须知（布尔属性 / TS querySelector / property 分工 / IDE 提示）：[usage.md](./usage.md)
- 命令体系（command 协议）：[command.md](./command.md)
- 主题定制（设计令牌）：[theme.md](./theme.md)
- 项目说明：[README.md](../README.md) · 架构设计：[design.md](../design.md) · 路线图：[plan.md](../plan.md)

## 组件标签速查

| 标签 | 组件 / 指南 | 文档 |
| --- | --- | --- |
| `x-theme-panel` | 主题定制 | [theme.md](./theme.md) |
| `x-button` | Button 按钮 | [button.md](./button.md) |
| `x-icon` | Icon 图标 | [icon.md](./icon.md) |
| `x-text` | Typography 排版 | [text.md](./text.md) |
| `x-logo` | Logo 品牌标识 | [logo.md](./logo.md) |
| `x-avatar` | Avatar 头像 | [avatar.md](./avatar.md) |
| `x-badge` | Badge 徽标 | [badge.md](./badge.md) |
| `x-status` | Status 状态灯 | [status.md](./status.md) |
| `x-spinner` | Spinner 加载中 | [spinner.md](./spinner.md) |
| `x-progress` | Progress 进度条 | [progress.md](./progress.md) |
| `x-radial-progress` | Radial Progress 圆环进度 | [radial-progress.md](./radial-progress.md) |
| `x-count-up` | CountUp 数字渐变 | [countup.md](./countup.md) |
| `x-tag` | Tag 标签 | [tag.md](./tag.md) |
| `x-timeline` | Timeline 时间线 | [timeline.md](./timeline.md) |
| `x-chat-bubble` | Chat Bubble 聊天气泡 | [chat-bubble.md](./chat-bubble.md) |
| `x-video` | Video 视频播放器 | [video.md](./video.md) |
| `x-flex` | Flex 弹性布局 | [flex.md](./flex.md) |
| `x-box` | Box 通用容器 | [box.md](./box.md) |
| `x-container` | Container 布局容器 | [container.md](./container.md) |
| `x-divider` | Divider 分割线 | [divider.md](./divider.md) |
| `x-animation` | Animation 动效 | [animation.md](./animation.md) |
| `x-draggable` | Draggable 拖动容器 | [draggable.md](./draggable.md) |
| `x-sortable` | Sortable 排序容器 | [sortable.md](./sortable.md) |
| `x-switch` | Switch 开关 | [switch.md](./switch.md) |
| `x-slider` | Slider 滑块 | [slider.md](./slider.md) |
| `x-input` | Input 输入框 | [input.md](./input.md) |
| `x-otp` | OTP 验证码 | [otp.md](./otp.md) |
| `x-textarea` | Textarea 文本域 | [textarea.md](./textarea.md) |
| `x-checkbox` | Checkbox 复选 | [checkbox.md](./checkbox.md) |
| `x-radio` | Radio 单选 | [radio.md](./radio.md) |
| `x-select` | Select 选择器 | [select.md](./select.md) |
| `x-file-input` | FileUpload 上传 | [file.md](./file.md) |
| `x-filter` | Filter 筛选器 | [filter.md](./filter.md) |
| `x-form` | Form 表单 | [form.md](./form.md) |
| `x-menu` | Menu 菜单 | [menu.md](./menu.md) |
| `x-tabs` | Tabs 标签页 | [tabs.md](./tabs.md) |
| `x-accordion` | Accordion 折叠面板 | [accordion.md](./accordion.md) |
| `x-collapse` | Collapse 折叠区域 | [collapse.md](./collapse.md) |
| `x-breadcrumb` | Breadcrumb 面包屑 | [breadcrumb.md](./breadcrumb.md) |
| `x-carousel` | Carousel 轮播图 | [carousel.md](./carousel.md) |
| `x-pagination` | Pagination 分页 | [pagination.md](./pagination.md) |
| `x-tree` | Tree 树形控件 | [tree.md](./tree.md) |
| `x-table` | Table 数据表格 | [table.md](./table.md) |
| `x-line-chart` | Line Chart 折线图 | [line-chart.md](./line-chart.md) |
| `x-bar-chart` | Bar Chart 柱状图 | [bar-chart.md](./bar-chart.md) |
| `x-pie-chart` | Pie Chart 饼图 | [pie-chart.md](./pie-chart.md) |
| `x-sparkline` | Sparkline 迷你趋势图 | [sparkline.md](./sparkline.md) |
| `x-scatter-chart` | Scatter Chart 散点图 | [scatter-chart.md](./scatter-chart.md) |
| `x-funnel-chart` | Funnel Chart 漏斗图 | [funnel-chart.md](./funnel-chart.md) |
| `x-heatmap-chart` | Heatmap Chart 热力图 | [heatmap-chart.md](./heatmap-chart.md) |
| `x-radar-chart` | Radar Chart 雷达图 | [radar-chart.md](./radar-chart.md) |
| `x-gauge-chart` | Gauge Chart 仪表盘 | [gauge-chart.md](./gauge-chart.md) |
| `x-combo-chart` | Combo Chart 组合图 | [combo-chart.md](./combo-chart.md) |
| `x-treemap-chart` | Treemap Chart 矩形树图 | [treemap-chart.md](./treemap-chart.md) |
| `x-drawer` | Drawer 抽屉 | [drawer.md](./drawer.md) |
| `x-dialog` | Dialog 对话框 | [dialog.md](./dialog.md) |
| `x-toast` | Toast 轻提示 | [toast.md](./toast.md) |
| `x-alert` | Alert 警告提示 | [alert.md](./alert.md) |
| `x-tooltip` | Tooltip 文字提示 | [tooltip.md](./tooltip.md) |
| `x-popover` | Popover 气泡卡片 | [popover.md](./popover.md) |
| `x-dropdown` | Dropdown 下拉菜单 | [dropdown.md](./dropdown.md) |
| `x-context-menu` | ContextMenu 右键菜单 | [context-menu.md](./context-menu.md) |

## 全部文档

### 指南

- [介绍](./start.md)
- [使用须知](./usage.md)
- [命令体系](./command.md)
- [主题定制](./theme.md)（`x-theme-panel`）

### 基础组件

- [Button 按钮](./button.md)（`x-button`）
- [Icon 图标](./icon.md)（`x-icon`）
- [Typography 排版](./text.md)（`x-text`）
- [Logo 品牌标识](./logo.md)（`x-logo`）
- [Avatar 头像](./avatar.md)（`x-avatar`）
- [Badge 徽标](./badge.md)（`x-badge`）
- [Status 状态灯](./status.md)（`x-status`）
- [Spinner 加载中](./spinner.md)（`x-spinner`）
- [Progress 进度条](./progress.md)（`x-progress`）
- [Radial Progress 圆环进度](./radial-progress.md)（`x-radial-progress`）
- [CountUp 数字渐变](./countup.md)（`x-count-up`）
- [Tag 标签](./tag.md)（`x-tag`）
- [Timeline 时间线](./timeline.md)（`x-timeline`）
- [Chat Bubble 聊天气泡](./chat-bubble.md)（`x-chat-bubble`）
- [Video 视频播放器](./video.md)（`x-video`）

### 布局组件

- [Flex 弹性布局](./flex.md)（`x-flex`）
- [Box 通用容器](./box.md)（`x-box`）
- [Container 布局容器](./container.md)（`x-container`）
- [Divider 分割线](./divider.md)（`x-divider`）
- [Animation 动效](./animation.md)（`x-animation`）
- [Draggable 拖动容器](./draggable.md)（`x-draggable`）
- [Sortable 排序容器](./sortable.md)（`x-sortable`）

### 表单组件

- [Switch 开关](./switch.md)（`x-switch`）
- [Slider 滑块](./slider.md)（`x-slider`）
- [Input 输入框](./input.md)（`x-input`）
- [OTP 验证码](./otp.md)（`x-otp`）
- [Textarea 文本域](./textarea.md)（`x-textarea`）
- [Checkbox 复选](./checkbox.md)（`x-checkbox`）
- [Radio 单选](./radio.md)（`x-radio`）
- [Select 选择器](./select.md)（`x-select`）
- [FileUpload 上传](./file.md)（`x-file-input`）
- [Filter 筛选器](./filter.md)（`x-filter`）
- [Form 表单](./form.md)（`x-form`）

### 导航组件

- [Menu 菜单](./menu.md)（`x-menu`）
- [Tabs 标签页](./tabs.md)（`x-tabs`）
- [Accordion 折叠面板](./accordion.md)（`x-accordion`）
- [Collapse 折叠区域](./collapse.md)（`x-collapse`）
- [Breadcrumb 面包屑](./breadcrumb.md)（`x-breadcrumb`）
- [Carousel 轮播图](./carousel.md)（`x-carousel`）
- [Pagination 分页](./pagination.md)（`x-pagination`）
- [Tree 树形控件](./tree.md)（`x-tree`）

### 数据展示

- [Table 数据表格](./table.md)（`x-table`）

### 图表组件

- [Line Chart 折线图](./line-chart.md)（`x-line-chart`）
- [Bar Chart 柱状图](./bar-chart.md)（`x-bar-chart`）
- [Pie Chart 饼图](./pie-chart.md)（`x-pie-chart`）
- [Sparkline 迷你趋势图](./sparkline.md)（`x-sparkline`）
- [Scatter Chart 散点图](./scatter-chart.md)（`x-scatter-chart`）
- [Funnel Chart 漏斗图](./funnel-chart.md)（`x-funnel-chart`）
- [Heatmap Chart 热力图](./heatmap-chart.md)（`x-heatmap-chart`）
- [Radar Chart 雷达图](./radar-chart.md)（`x-radar-chart`）
- [Gauge Chart 仪表盘](./gauge-chart.md)（`x-gauge-chart`）
- [Combo Chart 组合图](./combo-chart.md)（`x-combo-chart`）
- [Treemap Chart 矩形树图](./treemap-chart.md)（`x-treemap-chart`）

### 反馈与浮层

- [Drawer 抽屉](./drawer.md)（`x-drawer`）
- [Dialog 对话框](./dialog.md)（`x-dialog`）
- [Toast 轻提示](./toast.md)（`x-toast`）
- [Alert 警告提示](./alert.md)（`x-alert`）
- [Tooltip 文字提示](./tooltip.md)（`x-tooltip`）
- [Popover 气泡卡片](./popover.md)（`x-popover`）
- [Dropdown 下拉菜单](./dropdown.md)（`x-dropdown`）
- [ContextMenu 右键菜单](./context-menu.md)（`x-context-menu`）

## 约定

- 属性 / 事件 / 插槽 / CSS 变量：见各组件文档的 API 表格；API 列数据与文档站 `<ApiTable>` 完全一致。
- 示例代码：`<Demo>` 的 `source` 即可直接复制的原生 HTML/自定义元素标记；部分交互示例附带的 JS 片段为原生写法参考。
- Vue 侧配置（`isCustomElement`）、`v-model` 约定、`XTable` / `XTableColumn` 包装组件等见 [start.md](./start.md)。
