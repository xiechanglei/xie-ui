# xie-ui 后续规划（plan）

> 盘点时点：2026-10-28（最近更新 2026-12-17：图表第三批扩充——新增 `x-gauge-chart` 仪表盘、`x-combo-chart` 柱线组合图与 `x-treemap-chart` 矩形树图（含标注/动效/轮播/交互，仪表盘不支持轮播），core 增 `arcPath` / `squarify`，effects 支持仪表盘进度弧高光与树图叶子扫描、脉冲端点圆点与最大叶子矩形，三页 demo 与 docs 61 篇同步；此前 2026-12-16 图表第二批扩充——新增 `x-heatmap-chart` 热力图与 `x-radar-chart` 雷达图（含标注/动效/轮播/交互），core 增 `polygonPath`、effects 支持雷达多边形与热力单元格/矩形脉冲，八页 demo 与 docs 58 篇同步；同日早些时候图表第一批扩充——Line 堆叠/阶梯、Bar 横向条形、Pie 玫瑰，并新增 `x-scatter-chart` 散点/气泡图 与 `x-funnel-chart` 漏斗图（含标注/动效/轮播/交互），六页 demo 与 docs 56 篇同步；随后 2026-12-16 早先交付图表附加子包 `@xie-work/xie-ui/charts` 及常驻标注体系与可扩展动效体系（flow/pulse、cycle 节点轮播与锚定切换提示、视口/悬停/reduced-motion 暂停规则）；此前已交 spinner/tag + popover/dropdown + progress/divider/alert + tabs/accordion + breadcrumb + pagination 六批，另交 carousel/collapse 等；table 全量交付——列配置/本地远程/分页 wiring/排序/行选择/三态/外观旋钮 + demo 接入；select 可搜索体系 filterable/delay/loading；context-menu 右键菜单三件套——行件 API 已收口为 `note` 备注 + `color` 语义色轴，文档站图标走精选集运行时注册；x-pagination 补每页条数选择 `page-size-options`（内嵌 x-select））。已完成 59 个组件条目（含图表子包 11 件），
> M0–M3 基本落地，M4 已交 menu 三件套 + tabs 三件套 + accordion 两件 + breadcrumb 两件 + table 两件，M5 仅文档站；主入口包体积基线 **292.63 kB / gzip 63.77 kB**（图表子包独立产物 124.28 kB / gzip 33.49 kB）。
> 本文是下一阶段的候选规划，按「先还债、再补全、后攻坚」排序，动哪个以当期讨论为准。

## 现状快照

| 路线图 | 状态 |
| --- | --- |
| M0 地基（core/tokens/demo/button/icon） | ✅ 完成 |
| M1 基础（input/textarea/checkbox/radio/badge/avatar） | 🔶 spinner ✅、tag ✅、progress ✅（P1 第三批）；缺 space |
| M2 表单系统（form/select/switch/slider/upload + FCCE） | ✅ 完成（date-picker 未做、校验规则面窄） |
| M3 反馈与浮层（dialog/toast/tooltip/drawer） | 🔶 alert ✅（P1 第三批）、popover/dropdown ✅（P1 第二批，首吃 P0-1 基建）、context-menu ✅（右键菜单三件套，dropdown 的锚点分支）；焦点管理 ✅（P0-1 已做）；divider ✅ |
| M4 导航与数据展示（menu/tabs/accordion/breadcrumb/pagination/table） | ✅ menu 三件套 ✅、tabs 三件套 ✅、accordion 两件 ✅（P1 第四批）、breadcrumb 两件 ✅（P1 第五批）、pagination ✅（P1 第六批提前，含 `page-size-options` 每页条数选择）；table 两件 ✅（M4，列配置/本地远程/分页 wiring/排序/行选择/三态/外观旋钮全量落地 + demo） |
| M5 工程化 | 🔶 仅文档站；无 CI / 自动化测试 / 发布流程 |
| 图表附加子包（`@xie-work/xie-ui/charts`） | ✅ 2026-12-16 交付 Line / Bar / Pie / Sparkline 四件并同日扩充两批：第一批 Line 加 `stacked`/`step`、Bar 加 `horizontal` 横向条形、Pie 加 `rose` 玫瑰，新增 `x-scatter-chart`（散点/气泡，双数值轴/气泡半径/hover-ring/flow dot/cycle）与 `x-funnel-chart`（等高分带连续梯形/两行中心标注/占比与转化率/flow/cycle）；第二批新增 `x-heatmap-chart`（二维矩阵 min–max 强度色阶/色阶图例/空单元格/中心标注/heat-hover/flow 扫描/pulse 矩形脉冲/cycle）与 `x-radar-chart`（多边形网格环与辐条/nice 量程/多系列叠加/area 轮廓切换/顶点标注/最近顶点命中与系列 dim/flow 多边形/pulse 峰值/cycle）；第三批（2026-12-17）新增 `x-gauge-chart`（240° 开口弧/阈值分段 ranges/刻度/中心文本与插槽/arcPath/flow 进度弧高光/pulse 端点圆点，不支持 cycle）、`x-combo-chart`（柱线混排/左右双轴各自 niceScale/折线平滑与渐变面积/null 断线/LabelPlacer 标注/分类悬停与 x-select/flow 扫光流光/pulse 各系列焦点/cycle）与 `x-treemap-chart`（树形数据/squarify 递归切分/分组底色与标题/叶子裁切标注/悬停描边与其余 dim/flow 叶子扫描/pulse 最大叶子矩形/cycle）；自包含独立构建（124.28 kB / gzip 33.49 kB）；共享图表基类 + 手写 SVG 几何/刻度/样式；缩放观测重绘、悬停浮层、`x-select`、暗色主题令牌联动、reduced-motion；**常驻标注底层** `core/label.ts` + `values`/`formatter`（pie 外置引导线避让）；**动效体系** `core/motion.ts`+`effects.ts`（`registerChartEffect` 注册表、内置 `flow`/`pulse`、`animated`/`effects`/`cycle`/`cycleInterval`、锚定轮播提示与悬停/视口/可见性暂停）；demo 十一页 + docs 61 篇 + IDE 元数据 83 组件包含） |

## P0 · 收尾性技术债（优先，拖越久返工越大）

### P0-1 浮层焦点管理统一策略 ✅（已完成）
- 从 toast 交付起挂账：dialog/drawer 无焦点陷阱（Tab 可跑出弹层）、关闭后不归还焦点；tooltip 无 Esc 关闭。
- `core/overlay.ts` 已有滚动锁 + Esc 栈，补齐另外一半：
  - 打开时记录来源焦点 → Tab 循环锁在面板内（首个/末个可聚焦件衔接）→ 关闭归还焦点；
  - Esc 统一经 overlay 栈判定（一次只关最上层）；
  - 一套基建 dialog / drawer 共享，popover / dropdown / date-picker / table 行内编辑全部踩在这个地基上，先行 = 后面零返工。
- **落地要点**：
  - `overlay.ts` 新增 `trapFocus(panel, scope)` / `releaseFocus(scope)`，可聚焦集合按「组合序」递归穿透 shadow
    （面板件 + slot 分布进来的 light DOM 件 + 内嵌组件 shadow 里的真实原生件），与 `document.activeElement` 用同口径
    的 deepActiveElement 比对定位首/末，故 x-button 这类「宿主包内层 button」不会漏判；
  - dialog/drawer 在 `__sync` 里随 open 幂等激活/释放（与 Esc 栈同一入口），面板补 `tabindex=-1` 作无内件套时的兑底；
  - 踩坑：dialog 面板居于 visibility 渐变的 `.scrim` 内，开浮层首帧 visibility 仍 hidden 致自动聚焦静默落空——
    修正浮层 CSS 为「开即显、关延迟隐」（visibility 不参渐变，只 opacity 渐变），dialog/drawer 同步修；
  - tooltip 补 Esc 关闭并置压制态（移开/失焦前不再重弹）；无头探针（.tmp-check/focus.html + cdp-probe.mjs）8 条断言全绿。

### P0-2 表单自定义校验规则 ✅（已完成）
- 原倾向的「声明式规则引擎」（`x-form-item.rules` + 内建 min/max/pattern + validate-on 状态机）经讨论认为与本库
  「简单化」定位相冲，**最终改为函数式 `form.validate(rules)`，非声明式规则引擎**。
- **落地要点**：
  - `validate(rules?)` 接「字段名 → 断言函数」：`(value, values) => true/undefined 通过 | 非空 string 不通过（即错误消息）`，
    第二参 `values` 为整表单聚合值→跨字段校验；结果可为 Promise；
  - **破坏性契约**：`validate()` 由 `boolean` 改 `Promise<boolean>`，`__onSubmit` 改 `await validate()` 后才派发 `x-submit`（加 `__submitting` 防重入）；
  - 流水线：手动 `error` > 控件原生 `checkValidity()`（required/type/maxlength 镜像保留）> `rules[name]`；原生失败时自定义不跑；
  - item 只加 `validate(validator?)` 可选入参 + 记住函数供实时消错 + `__seq` 防竞态 + 新信号 `__ruleMessage`，不改属性面、不回写 internals；
  - 无头 Chrome CDP 探针（.tmp-check/validation.html + cdp-validation.mjs）9 条断言全绿；gzip 33.47→33.77 kB。

## P1 · 低成本高频小件（清 M1/M3/M4 尾巴，单件半天内）

| 组件 | 分类 | 说明 |
| --- | --- | --- |
| `x-spinner` ✅ | basic | 已交（P1 首批）：x-button 内部 spinner CSS 抽出即得（顺带兑现 todo-1「内置动画」），x-button loading 改内嵌 `<x-spinner>` |
| `x-progress` ✅ | basic | 已交（P1 第三批）：线性进度条，定值 value（0–100 夹紧）/不确定扫动双模式，与 spinner 分工；7 角色色、size 圆角联动、填充条宽细粒度 style 直写 |
| `x-divider` ✅ | layout | 已交（P1 第三批）：横/纵 + 插槽文字断线（label-placement 锚位）+ dashed；纵线 align-self:stretch 吃父高，虚线用 background 渐变保两段相位一致 |
| `x-tag` ✅ | basic | 已交（P1 首批）：双轴范式直接套（variant × color）+ size/round/closable |
| `x-alert` ✅ | feedback | 已交（P1 第三批）：toast 常驻版，双轴 variant×color + title 分层 + 富内容插槽 + closable（x-close 同 x-tag 契约），图标名跟随 color 同表 |
| `x-tabs` ✅ | nav | 已交（P1 第四批）：标签页三件套 x-tabs/x-tab/x-tab-panel，按 value 配对单选；tab 自动挂 slot=tab（同 dropdown-content）、panel 显隐由根挂/摘 hidden；键盘 roving+方向键漫游即时激活、fill 等分；初次协调靠 slotchange（解析期反应队列父先于子，微任务会落空） |
| `x-accordion` ✅ | nav/layout | 已交（P1 第四批）：x-accordion + x-accordion-item，折叠复用 x-menu-group 的 grid 0fr↔1fr；根协调单开互斥（multiple 可关）+ 派发 x-change，item 可独立使用；程序化改 expanded 不触发互斥/事件 |
| `x-breadcrumb` ✅ | nav | 已交（P1 第五批）：x-breadcrumb + x-breadcrumb-item 两件套。根单源下沉 `separator`（slash/chevron/none，chevron 复用内部 chevron-right）+ 末项回写 `current`；`max-items` 收纳长路径（首项与末项恒在、中间折成「…」挂到第一个被折叠项、点它全展开并派发 `x-toggle`）；item 写了 `href` 即真链接，点击先派可取消 `x-select`（`preventDefault()` 即换前端路由） |
| `x-pagination` ✅ | nav | 已交（P1 第六批提前，先于 table 交付）：分页独立件，`total`÷`page-size` 算 `pageCount`、`page`（反射）单源，MUI 同款页码省略窗口，可取消 `x-change`（veto 即回退）、程序化写不派发；作未来 x-table 的 `slot="pagination"` 内容源；无头探针 15 项→**31 项**全绿。**追加（2026-12-08）**：每页条数选择 `page-size-options`——内嵌库内 `<x-select>`（候选自动并入当前档、88px 定宽防抖行），换档先派可取消 `x-page-size-change`（veto 双双不动、成功才按 MUI 锚定换算 `page` 且不补发 `x-change`）；顺带修 x-select 的 `__committed` 回退基线不追平外部直写 `value`、x-table 同名事件去重（外层一次动作只收一份），并补回触发件换型时丢失的 `.chevron` 展开箭头（只改模板、CSS 不动，探针 3 + 1 条锁住），表探针 78 项全绿 |
| `x-popover` / `x-dropdown` ✅ | feedback | 已交（P1 第二批）：新增 `core/anchor.ts` 落位公用（fixed 面板四向/翻转/夹紧），popover 吃 P0-1 焦点陷阱 + Esc 栈，dropdown 继承 popover 只覆盖四旋钮；~~反哺 select 弹层~~ 已评估**不做**（见下方「已评估不做的事」） |
| `x-context-menu` ✅（三件套） | feedback | 已交（2026-12-08）：右键菜单 x-context-menu + x-context-content + x-context-item。同为 popover 子类，只多一个**锚点旋钮**（`anchorRect()` 换成指针零尺寸矩形 + `anchorGap=0`）与右击触发；`x-open`（可取消）作动态菜单入口、`closeOnScroll` 即关、`trapScope()` 把陷阱收到面板；行件语义自洽不借 dropdown 件（见下方「已评估不做的事」与 design.md 记账） |

## 已评估不做的事（留档防反复重提）

| 事项 | 结论与理由 |
| --- | --- |
| **x-select 弹层迁移到 `core/anchor.ts` / 继承 x-popover** | **不做**（本轮经用户提出并重新评估后定案）。四条结构性理由：① **焦点模型不同**——select 是 combobox pattern（焦点始终留在触发件 + `aria-activedescendant` 指高亮项），popover/dropdown 是 dialog/menu pattern（焦点进面板 + `trapFocus`，关闭归还来源）；继承就得给父类开一个「不要陷阱、焦点留外面」的旋钮，等于把 P0-1 刚做的核心卖点变成可选，抽象当场失效。② **面板内容来源不同**——popover 面板是 `slot=content` 收宿主写的 light DOM，select 面板是自己按 `options`/`<option>` 双源构建的 `<li>` 列表（按下标维护 `data-active`/`data-selected`/`aria-selected`/`scrollIntoView`）；塞进 slot 反而让 listbox 逃出自身 shadow，样式与键盘导航都要跨边界回查。③ **落位语义有专属一档**——`placePanel` 只算 left/top、不管宽度（popover 侧只有 `minWidth`），select 要的是与触发件**严格等宽**（listbox 惯例），且翻转判据是「上下谁更宽裕」而非「对侧放得下就翻」，等宽面板也无需交叉轴夹紧；为省约 40 行去扩公共 API 违反「≥ 2 个真实调用方且语义一致才抽」的既有判据。④ **差异面只会更大**——select 本质是「带面板的表单控件」（FCCE + 校验 + FormData + 单/多选），dropdown 是纯展示浮层；后续要长搜索框/分组/多选 chip/级联树形，继承关系会让每次扩展都得同时改父类与子类。真到做「带搜索的下拉」时大概率是新组件（`x-autocomplete`/`x-combobox`），它与 select 共享的是「采集 + 过滤 + 高亮」这套 listbox 逻辑，而不是与 popover 共享落位。**代价核算**：重复仅 `__position` 18 行 + 外部点关/滚动挂卸约 20 行 ≈ 40 行，gzip < 0.1 kB。 |
| **context-menu 的子菜单/级联 与 面板内 ↑↓ 键盘漫游** | 本轮**不做**（2026-12-08 与用户确认收口）。① 子菜单：需要第二层浮层归属、嵌套 Esc 栈与 hover 延时开合三套策略，而本库尚无一个真实调用场景（dropdown 同样没做），先不拆饼；② ↑↓ 漫游：行件是真实 `<button role=menuitem>`，Tab 环已可用、Enter/Space 已能触发，原生菜单的 ↑↓ 手感属加分项而非可用性缺口；真要加也应与 dropdown/x-menu 的 roving tabindex 一起抽公用（已有 x-tabs 那套可参照），单为一件开写不划算。未来有真实需求再评估。 |
| **`loadMenuMode`（菜单由数据/API 生成）进库** | 不做进库（详见 P4）：路由/菜单生成器属应用层，与本库「简单化、不做框架」定位冲突；可抽成独立 `xie-ui-admin` 模板包或直接写在 docs 层。 |

## P2 · 攻坚件（先纸面设计、后开发——沿用 x-form「先讨论后写」的成功经验）

### P2-1 table（todo.md 第 4 条）
- 全库最复杂组件，2026-11-20 讨论定稿设计底稿；**同日两项拍板已定**：① 数据驱动、**第一版砍掉声明式兜底**；② **分页独立、x-pagination 提前交付**。据此起工：

- **① 驱动模式（✅ 已拍板）**：数据驱动（`columns × data` 由根生成 thead/tbody 单元格流），
  **第一版不做声明式兜底**（不注册 x-table-row/x-table-cell，无手写 tr/td 通路），减小首版面积与两套渲染路径的维护面。
  理由：`load()` 回来数据要能自动填表，只有数据驱动成立。
  - **`x-table-column` 定为不可见配置件**（field/title/width/align/sortable…），不做渲染件；
  - **`<table>` 列宽钳制坑**：浏览器原生表格布局要求 thead/tr/td 同在一棵表格，拆进各自 shadow 列宽即散。
    故根开**单一 shadow**，单元格流由根统一编排（属性直写 + 局部重渲，沿用 x-progress 填充条范式）。

- **② 组件切分（✅ 已拍板）**：对外注册件收敛为 **`x-table` + `x-table-column`** 两件，
  thead/tbody/tr/td 全部为根内部生成、不对外注册。
  **`x-table-pagination` 不做**——`x-pagination` 保持独立 nav 件且**提到 table 之前先交付**（P1 第六批提前），
  table 只开 `slot="pagination"` 挂载点 + 根自动 wiring（page 变更 → 翻页），避免两套分页 API 打架。

- **③ API 面**：
  - 属性：`data`（行数组，property+信号，不走 attribute，同 x-select.options）、`loading`（反射）、`page-size`、`total`、`row-key`；
  - 方法：`load(url | (params)=>Promise, params?)`（自动注入 `{page, pageSize, sortBy, sortDir}`，回填 data/total、期间置 loading）、
    `reload()`、`setData(rows)`、`select(keys)` / `clearSelection()`、`sort(field, dir)`；
  - 事件：`x-load` / `x-loaded` / **`x-load-error`**（异步 API 错误面别漏）、`x-sort-change`、`x-page-change`、`x-page-size-change`（换每页条数，✅ 随 page-size-options 落地）、
    `x-row-click`（detail:{row,index,originalEvent}）、`x-selection-change`；可取消契约沿用 x-close/x-select 惯例。

- **④ 排序 / 筛选 / 分页：受控 or 非受控**（原挂账问题）——建议随 ① 联动：本地数据模式非受控（根内排/内切页），
  `load()` 远程模式受控（事件发出后由消费者改参数调 `reload()`），两模式行为差异写进头注释。

- **⑤ 版本切分**：
  - **MVP**：三态（loading / 空数据 / 失败，各开 slot 覆盖）、`sticky` 固定表头（容器内滚动 + max-height）、
    `stripe` / `bordered` / `density`、单元格 align/wrap/溢出省略、真 `<table>` 语义 + `aria-sort`；
  - **第二批**：行选择（单/多选 + `row-key` 跨页保持）、本地/远程排序、分页 wiring（依赖 x-pagination 先交付）；
  - **暂缓留档**：列宽拖拽、固定列、树形展开、行内编辑（依赖 P0-2 校验引擎已具备）、虚拟滚动（后台千行内可接受，留接口）、列显隐配置器、声明式兜底（本次砍掉，未来有真实需求再评估）。

- **⑥ 分批落地进度（均 tsc+build 全绿 + 无头 CDP 探针）**：新建 `src/components/table/`（`x-table.ts`/`x-table.css`/`x-table-column.ts`/`x-table-column.css`/`index.ts`），已接入 `categories/nav`。
  - **列属性面（2026-11-20 首批）**：`x-table-column` 不可见配置件——`field`（支持 `a.b.c` 点路径）/`title`/`width`（纯数字补 px，`cssWidth` 归一）/`align`（反射）/`sortable`（反射，仅置开关+aria-sort）/`visible`（反射）；非观察 `formatter(value,row,index)=>string`；只读 `valueOf/textOf/cssWidth`；`:host display:none`，变更轻推内部 `x-table-column-change`。
  - **根骨架（首批）**：单一 shadow 内**命令式**建 thead/tbody（模板引擎无迭代指令，同 x-select.__populate）；`data` 为非观察数组字段（不走 attribute，免被 String化）；列认领走 `slotchange` + 子件轻推双通道（规避解析期父先于子升级时序坑，同 x-tabs）。
  - **load/reload + 分页 wiring（2026-11-20 第二批，探针 23 项全绿）**：本地/远程双模式（`data=` 本地内切、`load()` 远程受控，后写接管）；`load(url|fn, params?)` 自动注入 `{page,pageSize,sortBy,sortDir}`、回填 rows/total（`pickRows/pickTotal` 兼容 rows|items|data|list + total|count）、`reload()` 保页重取；`__seq` 防翻页竞态；事件 `x-load`(cancelable)/`x-loaded`/`x-load-error`/`x-page-change`(cancelable)；**失败/取消保留旧视图**（`__remote` 只在取数成功那刻切）；分页 wiring 靠 `slot=pagination` 的 `slotchange` 认领 x-pagination，单向下发 total/pageSize/page（程序化写不回环）、接住 `x-change` 转表层可取消 `x-page-change`（veto 即 snap 回），`has-pagination` 宿主标记驱页脚排版。**补（2026-12-08）**：同步接住分页的换档事件并转为表层可取消 `x-page-size-change`（本地重切页 + MUI 换算页码、远程注入 `pageSize` 重取），且分页自身那条同名事件沿 light DOM 冒泡进表时**就地 `stopPropagation()`**——外层一次动作只收到一份。
  - **排序行为（2026-11-20 第三批，探针 32 项全绿）**：`sortBy`/`sortDir` 升为反射属性（''=未排序）；可排序表头经委派（常驻 thead 接 click/keydown，th 每次重建免重绑）循环 none→asc→desc→none；本地用 `cmpVal`（空值垫底、皆数字按数值、否则中文+`numeric:true` 感知字符串）排全量后切页；远程置入 sortBy/sortDir 且回第 1 页后 `__fetch`；表头渲染 aria-sort/data-sort(驱 CSS 箭头)/tabIndex；事件 `x-sort`（cancelable，veto 即不改状态）。
  - **三态 + 外观旋钮（2026-11-20 第四批）**：三态——`loading`（绝对浮层叠 spinner 于当前数据上）/空态/`error`（文档流占位，`load` 失败置真、下次取数自动清）各带缺省面板 + `slot=loading/empty/error` 富覆盖（`toggleAttribute('hidden')` 路由）；外观——`stripe`（`:nth-child(even)`）/`bordered`（th/td 全网格）/`density=default|compact|loose`（改 padding）/`sticky`（`.thead th position:sticky`）均为反射属性驱 CSS；`:host` 改 flex 列 + `.scroll` flex 项（`min-height:0`）使宿主限高时 sticky 可滚。
  - **行选择（2026-11-20 第五批，探针 52 项全绿）**：`selection=none|single|multiple` + `row-key`（支持点路径，`__key` 定行身份）均反射；`__selected:Set` 存选中键，multiple 表头全选列带 indeterminate、single 每行 radio（shape=circle）；选择控件（`x-checkbox`，`pointer-events:none`，不 import 对方模块走 `CheckboxLike` 结构接口），点整行即选无双触发；`row-key` 给定则选中跨页/跨重取保持；`selectedRows/selectedKeys` 只读 getter + `clearSelection()/selectRows()`（均不派发）；事件 `x-selection-change`（cancelable，veto 即回退）。
  - **demo 接入（2026-11-20）**：新建 `demo-vue/src/pages/Table.vue`（基础/分页排序/行选择/远程/三态/外观六例 + API 表）与 `Pagination.vue`（六例），`menu.ts` 将 pagination 入 nav、新增 data 组装 table；构后 dist-demo-vue CDP 烟雾两页零运行时报错、行选择交互 P2-1 全链路验收。

### P2-2 date-picker（todo.md 第 5 条）
- 结论倾向：**短期包原生 `input[type=date]`**——零体积、键盘 / 本地化 / 无障碍全白送，
  与 select 当初包原生 select 同一哲学；仅当观感不可接受时才自绘日历面板
  （面板 + 键盘导航 + locale 成本全库最高，不值当为单组件付）。

## P3 · 工程化（M5，决定「别人能不能用」）

- **自动化测试**：把历轮会话手写的无头探针固化成 CI 可跑的 e2e（headless Chrome 脚本 + 断言清单），
  每组件保 3–5 条核心交互断言，防回归。注意既有约束：effect 微任务语义（写后等一拍再读）、
  dist 产物每轮重建（`.tmp-check/serve.mjs` 已统一发 `Cache-Control: no-store`，不再靠手工 cache-buster；
  自带静态服务的脚本走 8299，与 8199 互不冲突，但被强杀后会遗留占用 8299 的 node 使下一个脚本 EADDRINUSE，需先清）。现有探针清单可直接收编：cdp-pg（分页 31 条）/ cdp-tb（表 78 条）/ cdp-select-search / cdp-select-page / cdp-pg-size（每页条数几何与交互）/ cdp-sweep-all（全量页面巡检）43 页 clean。
- **CI**：lint + tsc + build + e2e 一条龙。
- **体积护栏**：size-limit 进 CI，gzip 预算设线（基线 61.63 kB），防无意识膨胀。
- **发布**：semver 流程，P0 + 部分 P1 完成后发第一个 beta，拿真实项目试吃。
- **框架互操作子包（✅ 2026-12-14 已交付；✅ 2026-12-15 补表格包装组件）**：组件层 v-model 宿主事件桥（`src/core/model.ts`，十个表单控件）+ `@xie-work/xie-ui/vue`（xDetail/onXDetail + `XTable`/`XTableColumn` 包装组件 + mountIsland/unmountIsland）+ `@xie-work/xie-ui/react`（JSX 类型增强 + `XTable`/`XTableColumn` 包装组件 + mountIsland/unmountIsland 组件岛，与 vue 对称）。表格包装组件把 x-table 的组件岛收编进模板/JSX 语法（Vue `#cell` 作用域插槽 / React `cell` 回调，生命周期自动管理），原生 HTML 用法不变；详见 design.md 更新记录与 README「在框架中使用」。
- **React wrapper（通用件）**：除 x-table 包装组件外，其余组件的 `createElement`/`defineComponent` 一行封装（事件 props、受控一体化），Web Components 框架中立红利所在。类型与事件桥、表格包装已由上条解决，本条只剩其他组件「事件当 props 写」的糖，优先级可降低、维持 P3。
- **IDE 元数据（✅ 2026-12-14 已交付；✅ 2026-12-17 增强）**：`scripts/gen-ide-metadata.mjs` 从组件源码静态抽取（static properties + JSDoc + 事件派发点 + `<slot>`），产出 `dist/web-types.json`（JetBrains）+ `dist/vscode-html-custom-data.json`（VSCode/Volar），package.json `web-types` / `html.customData` 声明，应用侧装包即生效；已接进 build 链。2026-12-17 修复组件/属性说明提取（首行冒号简介、TypeReference 别名 JSDoc）与枚举开放联合会话（`(string & {})` 不再折叠成 string，图表 `effects` 等显示候选）、事件移入 `js.events`；全部 demo 按标准布尔属性语义清理并按 property 关闭默认 true 开关；新增「指南 → 使用须知」页沉淀布尔属性、TS `querySelector`、property 分工与 IDE 提示说明；详见 design.md 更新记录与 README「IDE 补全」。

## P4 · docs 反哺（对应 todo.md 第 2、3、7 条）

- **菜单 icon（todo-3）**：应用级 icon 放 demo 代码、不进库（符合「图标只收库内实际用到的」登记策略），顺手可做。
- **loadMenuMode（todo-2）**：建议**不做进库**——路由/菜单生成器属应用层，与本库「简单化、不做框架」定位冲突；
  可抽成独立 `xie-ui-admin` 模板包或直接写在 docs 层。
- **menu 默认展开态（todo-7）**：给 `x-menu-group` 补 `default-open`（或受控 `collapsed` + 事件），小修。
- 远期：文档站组件 playground（可编辑实时预览）。

## 建议节奏

```
P0（焦点管理 → 校验引擎）
  → P1 挑高频（spinner / tabs / popover / tag）
    → 发 beta 真实项目试吃
      → 期间纸面设计 table（P2-1）
  P3（测试 + CI）随 beta 前跟上；P4 随任意一轮顺手带上
```

> 本文件与 [design.md](./design.md#7-组件路线图分期) 的原始路线图互补：design.md 记「承诺过的分期」，
> plan.md 记「当下讨论出的优先序与决策倾向」。动手前以最新讨论为准。
