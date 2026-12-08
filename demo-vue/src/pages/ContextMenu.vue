<script setup lang="ts">
// ContextMenu 右键菜单：x-popover 的「跟手」子集——宿主区域内右击，在指针处弹出菜单。
// 三件套语义自成一套：x-context-menu（宿主）/ x-context-content（归组容器）/ x-context-item（菜单行）。
// 「基础用法」监听 x-select 回显被点的行、「动态菜单」用 x-open 按命中行改写、「整体停用」用 checkbox 切 disabled，均由 setup 实现。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';
// 菜单行图标取自文档站精选图标集（demo-vue/src/icons/icon.ts），按用途起语义别名后运行时注册
import { CURATED_ICON_MAP } from '../icons/icon';

/** 别名 → 精选图标编号（名字即语义，页面源码里读得懂；库里只内置组件自用那几枚，业务图标一律运行时注册） */
const CM_ICON_ALIAS: Record<string, string> = {
  'cm-copy': 'icon-00054', // 两个叠合方块
  'cm-link': 'icon-00064', // 链条
  'cm-download': 'icon-00072', // 盒子下箭头
  'cm-rename': 'icon-00048', // 铅笔 + 尺
  'cm-trash': 'icon-00012', // 垃圾桶
  'cm-share': 'icon-00044', // 分享节点
  'cm-archive': 'icon-00071', // 归档盒
  'cm-translate': 'icon-00037', // 文A
  'cm-check': 'icon-00082', // 方框勾选
  'cm-settings': 'icon-00089', // 齿轮
  'cm-plus': 'icon-00001', // 加号
  'cm-table': 'icon-00034', // 四宫格
  'cm-image': 'icon-00062', // 图片
  'cm-code': 'icon-00027', // 尖括号
  'cm-heart': 'icon-00080', // 心形
};
window.Xui?.registerIcons(
  Object.fromEntries(
    Object.entries(CM_ICON_ALIAS).map(([alias, src]) => [alias, CURATED_ICON_MAP[src] ?? '']),
  ),
);

const BASIC_SOURCE = `<div style="display: flex; align-items: flex-start; gap: 16px; flex-wrap: wrap">
  <x-context-menu id="cm-basic">
    <div style="width: 300px; min-height: 130px; padding: 12px 16px; border: 1px dashed var(--xie-color-border); border-radius: var(--xie-radius-md); font-size: 13px; line-height: 1.8; color: var(--xie-color-muted)">
      在这片区域里点右键 🖱<br />
      菜单弹在指针处，贴手不偏移；选中一段文字后再右击也不与文本选择冲突。
    </div>
    <x-context-content>
      <x-context-item value="copy" note="⌘C"><x-icon slot="icon" name="cm-copy" size="16px"></x-icon>复制</x-context-item>
      <x-context-item value="copy-link"><x-icon slot="icon" name="cm-link" size="16px"></x-icon>复制链接</x-context-item>
      <x-context-item value="export"><x-icon slot="icon" name="cm-download" size="16px"></x-icon>导出…</x-context-item>
      <hr />
      <x-context-item value="delete" note="⌫" color="danger"><x-icon slot="icon" name="cm-trash" size="16px"></x-icon>删除</x-context-item>
    </x-context-content>
  </x-context-menu>
  <span id="cm-basic-status" style="font-size: 13px; color: var(--xie-color-muted)">还没选</span>
</div>`;

const setupContextMenuSelect = (root: HTMLElement) => {
  const cm = root.querySelector('#cm-basic');
  const status = root.querySelector('#cm-basic-status');
  if (!cm || !status) return;
  cm.addEventListener('x-select', (e) => {
    const item = (e as CustomEvent<{ item: HTMLElement }>).detail.item;
    // 取行自身的文本（剔掉 slot="icon" 的图标节点），动作标识读 value
    const text = Array.from(item.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent)
      .join('')
      .trim();
    status.textContent = '点了「' + (item.getAttribute('value') || '') + ' · ' + text + '」（菜单已收起）';
  });
};

const ROW_SOURCE = `<x-context-menu id="cm-row">
  <table style="border-collapse: collapse; font-size: 13px">
    <thead>
      <tr style="text-align: left; color: var(--xie-color-muted)">
        <th style="padding: 6px 14px; border-bottom: 1px solid var(--xie-color-border)">文件名</th>
        <th style="padding: 6px 14px; border-bottom: 1px solid var(--xie-color-border)">大小</th>
      </tr>
    </thead>
    <tbody>
      <tr><td style="padding: 6px 14px">report.pdf</td><td style="padding: 6px 14px">2.1 MB</td></tr>
      <tr><td style="padding: 6px 14px">notes.md</td><td style="padding: 6px 14px">4 KB</td></tr>
      <tr data-locked="true"><td style="padding: 6px 14px">archive.zip 🔒</td><td style="padding: 6px 14px">88 MB</td></tr>
    </tbody>
  </table>
  <x-context-content>
    <x-context-item value="rename"><x-icon slot="icon" name="cm-rename" size="16px"></x-icon>重命名</x-context-item>
    <x-context-item value="download"><x-icon slot="icon" name="cm-download" size="16px"></x-icon>下载</x-context-item>
    <x-context-item value="share"><x-icon slot="icon" name="cm-share" size="16px"></x-icon>分享</x-context-item>
    <hr />
    <x-context-item value="delete" color="danger"><x-icon slot="icon" name="cm-trash" size="16px"></x-icon>删除</x-context-item>
  </x-context-content>
</x-context-menu>`;

const setupRowMenu = (root: HTMLElement) => {
  const cm = root.querySelector('#cm-row');
  if (!cm) return;
  const items = Array.from(cm.querySelectorAll('x-context-item'));
  cm.addEventListener('x-open', (e) => {
    const detail = (e as CustomEvent<{ target: Element }>).detail;
    const row = detail.target?.closest?.('#cm-row tbody tr') as HTMLElement | undefined;
    // 表头、表格外的空白：本次不弹出（原生菜单此时已被压制，想交回原生用 disabled）
    if (!row) {
      e.preventDefault();
      return;
    }
    // 弹出前同步改写行：label 属性覆盖默认插槽，锁定行的下载项禁用
    items[0]?.setAttribute('label', '重命名「' + (row.querySelector('td')?.textContent || '').trim() + '」');
    if (items[1]) row.dataset.locked === 'true' ? items[1].setAttribute('disabled', '') : items[1].removeAttribute('disabled');
  });
};

const GROUPED_SOURCE = `<div style="display: flex; gap: 18px; flex-wrap: wrap; align-items: flex-start">
  <x-context-menu>
    <div style="padding: 14px 22px; border: 1px dashed var(--xie-color-border); border-radius: var(--xie-radius-md); font-size: 13px; color: var(--xie-color-muted)">分节标题（label）</div>
    <x-context-content label="插入">
      <x-context-item value="table"><x-icon slot="icon" name="cm-table" size="16px"></x-icon>表格</x-context-item>
      <x-context-item value="image"><x-icon slot="icon" name="cm-image" size="16px"></x-icon>图片</x-context-item>
      <x-context-item value="code"><x-icon slot="icon" name="cm-code" size="16px"></x-icon>代码块</x-context-item>
    </x-context-content>
    <x-context-content label="转换">
      <x-context-item value="md">转为 Markdown</x-context-item>
      <x-context-item value="plain" note="⌘⇧V">转为纯文本</x-context-item>
    </x-context-content>
  </x-context-menu>

  <x-context-menu>
    <div style="padding: 14px 22px; border: 1px dashed var(--xie-color-border); border-radius: var(--xie-radius-md); font-size: 13px; color: var(--xie-color-muted)">平铺写法（不裹容器）</div>
    <x-context-item slot="content" value="a">A 项</x-context-item>
    <x-context-item slot="content" value="b" label="B 项（走 label 属性）" note="⌘B"></x-context-item>
    <x-context-item slot="content" value="c" disabled>C 项（禁用）</x-context-item>
  </x-context-menu>
</div>`;

const COLOR_SOURCE = `<x-context-menu id="cm-color">
  <div style="padding: 14px 22px; border: 1px dashed var(--xie-color-border); border-radius: var(--xie-radius-md); font-size: 13px; color: var(--xie-color-muted)">右击看七档语义色（含留空的缺省态）</div>
  <x-context-content>
    <x-context-item><x-icon slot="icon" name="cm-copy" size="16px"></x-icon>缺省（跟随前景）</x-context-item>
    <x-context-item color="primary"><x-icon slot="icon" name="cm-plus" size="16px"></x-icon>primary</x-context-item>
    <x-context-item color="secondary"><x-icon slot="icon" name="cm-heart" size="16px"></x-icon>secondary</x-context-item>
    <x-context-item color="success" note="已完成"><x-icon slot="icon" name="cm-check" size="16px"></x-icon>success</x-context-item>
    <x-context-item color="warning"><x-icon slot="icon" name="cm-settings" size="16px"></x-icon>warning</x-context-item>
    <x-context-item color="danger" note="⌫"><x-icon slot="icon" name="cm-trash" size="16px"></x-icon>danger</x-context-item>
    <x-context-item color="info"><x-icon slot="icon" name="cm-archive" size="16px"></x-icon>info</x-context-item>
  </x-context-content>
</x-context-menu>`;

const OFF_SOURCE = `<div style="display: flex; flex-direction: column; gap: 10px; align-items: flex-start">
  <x-checkbox-item id="cm-off-toggle" label="禁用这个右键菜单（disabled）"></x-checkbox-item>
  <x-context-menu id="cm-off">
    <div style="width: 300px; min-height: 90px; padding: 12px 16px; border: 1px dashed var(--xie-color-border); border-radius: var(--xie-radius-md); font-size: 13px; line-height: 1.8; color: var(--xie-color-muted)">
      这块区域的菜单可被整体关掉。
    </div>
    <x-context-content>
      <x-context-item value="copy"><x-icon slot="icon" name="cm-copy" size="16px"></x-icon>复制</x-context-item>
      <x-context-item value="favorite"><x-icon slot="icon" name="cm-heart" size="16px"></x-icon>收藏</x-context-item>
    </x-context-content>
  </x-context-menu>
  <span id="cm-off-status" style="font-size: 13px; color: var(--xie-color-muted)">当前：菜单开着 —— 右击弹自定义菜单</span>
</div>`;

const setupOffMenu = (root: HTMLElement) => {
  const cm = root.querySelector('#cm-off');
  const toggle = root.querySelector('#cm-off-toggle');
  const status = root.querySelector('#cm-off-status');
  if (!cm || !toggle || !status) return;
  toggle.addEventListener('x-change', (e) => {
    const off = (e as CustomEvent<{ checked: boolean }>).detail.checked;
    off ? cm.setAttribute('disabled', '') : cm.removeAttribute('disabled');
    status.textContent = off
      ? '当前：disabled —— 右击交回浏览器原生菜单（组件完全不介入）'
      : '当前：菜单开着 —— 右击弹自定义菜单';
  });
};

const LONG_SOURCE = `<div style="display: flex; align-items: flex-start; gap: 16px; flex-wrap: wrap">
  <x-context-menu id="cm-long">
    <div style="width: 300px; min-height: 110px; padding: 12px 16px; border: 1px dashed var(--xie-color-border); border-radius: var(--xie-radius-md); font-size: 13px; line-height: 1.8; color: var(--xie-color-muted)">
      右击看超长菜单：面板高度封顶后<b style="color: var(--xie-color-fg)">内部滚动</b>；<br />
      菜单开着滚动页面 → <b style="color: var(--xie-color-fg)">菜单即关</b>（指针锚点跟随无意义）。
    </div>
    <x-context-content>
      <x-context-item value="new"><x-icon slot="icon" name="cm-plus" size="16px"></x-icon>新建</x-context-item>
      <x-context-item value="copy" note="⌘C"><x-icon slot="icon" name="cm-copy" size="16px"></x-icon>复制</x-context-item>
      <x-context-item value="rename"><x-icon slot="icon" name="cm-rename" size="16px"></x-icon>重命名</x-context-item>
      <x-context-item value="download"><x-icon slot="icon" name="cm-download" size="16px"></x-icon>下载</x-context-item>
      <x-context-item value="share"><x-icon slot="icon" name="cm-share" size="16px"></x-icon>分享</x-context-item>
      <x-context-item value="archive"><x-icon slot="icon" name="cm-archive" size="16px"></x-icon>归档</x-context-item>
      <x-context-item value="translate"><x-icon slot="icon" name="cm-translate" size="16px"></x-icon>翻译</x-context-item>
      <x-context-item value="synced" color="success"><x-icon slot="icon" name="cm-check" size="16px"></x-icon>已同步</x-context-item>
      <x-context-item value="settings"><x-icon slot="icon" name="cm-settings" size="16px"></x-icon>设置</x-context-item>
      <x-context-item value="delete" color="danger"><x-icon slot="icon" name="cm-trash" size="16px"></x-icon>删除</x-context-item>
    </x-context-content>
  </x-context-menu>
  <span style="font-size: 13px; color: var(--xie-color-muted); max-width: 260px; line-height: 1.8">靠近视口右下沿右击，面板会自动翻到指针左/上方，始终留在视口内。</span>
</div>`;

// API
const CM_PROPS_ROWS = [
  ['open', '面板开合（继承 x-popover，反射，可编程读写）', 'boolean', 'false'],
  ['placement', '相对指针的弹出方位（反射；空间不足自动翻到对侧并夹紧视口）', "'top' | 'bottom' | 'left' | 'right'", "'bottom'"],
  ['disabled', '整体停用：右击不再弹出，也<b>不压制浏览器原生菜单</b>', 'boolean', 'false'],
];
const CM_METHODS_ROWS = [['show() / hide() / toggle()', '继承自 x-popover；无右击记录时（编程式调用）退回按宿主元素矩形定位']];
const CM_EVENTS_ROWS = [
  ['x-open', '右击命中、即将弹出时派发（bubbles/composed，<b>cancelable</b>），detail:{ x, y, target, originalEvent }。动态菜单的唯一入口：处理器里按 target 同步改行（增删/禁用/改文案）；preventDefault() 则本次不弹出（原生菜单此时已被压制）'],
  ['x-select', '点中菜单行时派发（收起前，bubbles/composed），detail:{ item, originalEvent }。item 即被点的 <x-context-item>（读 value/label 判动作），originalEvent 是那次 contextmenu（需要原始命中点时自取）'],
];
const CM_SLOTS_ROWS = [
  ['default', '可被右击的宿主内容（整块区域都是触发面，无需单独触发件）'],
  ['content', '菜单面板内容：主范式放 <x-context-content>（自动挂此插槽）；平铺写法直接把 <x-context-item> 们挂此插槽'],
];
const CM_CONTENT_ROWS = [
  ['定位', '菜单行归组容器：作为宿主<b>直属子级</b>连接时若没写 slot 自动挂 slot="content"，并声明 role="menu"（与行件的 role="menuitem" 配成合法结构）'],
  ['可嵌套', '容器可以嵌在另一个容器里（比如整组统一禁用/改写）：此时它不挂插槽，改走父容器的默认插槽，只有宿主 <x-context-menu> 的直属子容器才自动挂 slot="content"'],
  ['label', '可选分组小标题（长菜单分节，如「插入」「转换」）；不写则不占位。一个菜单里可并排多个容器分组，组间用 <hr> 分隔'],
  ['内容', '只装 <x-context-item>（外加 <hr> 分隔线）：不提供「任意元素当行」的兜底皮肤，避免两种观感混在同一个菜单里——那是 x-dropdown-content 的定位'],
];
const CM_ITEM_ROWS = [
  ['value', '动作标识（反射），供 x-select 回调侧识别，免比对 DOM 文本', 'string', "''"],
  ['label', '标签文本；写了即优先于默认插槽（默认插槽隐藏，免两处叠显）——动态改写行文案走这个', 'string', "''"],
  ['note', '右侧弱化备注（快捷键提示 ⌘C、数量、状态词皆可）——<b>纯展示</b>，组件不代为绑定任何按键；也可用 slot="note" 放自定义徽标，两者都空则不占位', 'string', "''"],
  ['color', '语义色轴（与全库同一套）：整行文字与图标取该色，hover 底换成同色淡化；留空则跟随默认前景。删除等不可逆动作用 danger', "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | ''（反射）", "''"],
  ['disabled', '禁用（反射）：透传到内部原生 button，点击根本不派发 x-select、菜单保持打开', 'boolean', 'false'],
  ['slot', 'default = 标签文本；icon = 左侧图标（16px 盒，缺省不占位）；note = 右侧备注徽标'],
];
const CM_PARTS_ROWS = [
  ['anchor / panel', 'x-context-menu', '宿主包裹层 / 菜单面板（4px 内边距、160px 起宽、max-height min(320px,70vh) 内滚动）'],
  ['group / title', 'x-context-content', '分组行容器 / 分组小标题'],
  ['base / label / note', 'x-context-item', '整行 button / 标签区 / 备注区（icon 槽在 base 内）'],
];
</script>

<template>
  <div>
    <h1>ContextMenu 右键菜单</h1>
    <p class="lead">在内容上<b>点右键</b>就地弹出的菜单：<code>x-popover</code> 的「跟手」子集——开合/Esc 栈/外部点关/焦点归还全部继承，只把锚点从触发件矩形换成<b>指针</b>（零尺寸虚拟锚点、间距 0），并改为右击触发、滚动即关。三件套各司其职：<code>x-context-menu</code> 包住可右击的区域、<code>x-context-content</code> 归组并分节、<code>x-context-item</code> 是一行操作（图标/备注/语义色/禁用都在件上）。按上下文改写菜单项走可取消的 <code>x-open</code>，选中结果由 <code>x-select</code> 回报。</p>

    <h2>引入</h2>
    <p>入口只做注册，引入后可直接在模板里书写 <code>x-context-menu / x-context-content / x-context-item</code> 标签（Vue 侧配置见「介绍」页）。</p>
    <CodeBlock code="import '@xie-work/xie-ui';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础用法"
      desc="宿主区域内右击即在指针处弹出；监听 x-select 拿被点的 x-context-item（读 value 判动作），图标走 slot=&quot;icon&quot;、右侧备注走 note、删除等不可逆动作用 color=&quot;danger&quot;"
      :source="BASIC_SOURCE"
      :script='`
const cm = document.querySelector("#cm-basic");
cm.addEventListener("x-open", (e) => console.log(e.detail.x, e.detail.y, e.detail.target)); // 弹出前：指针位置与命中目标
cm.addEventListener("x-select", (e) => console.log(e.detail.item.value));                    // detail.item 即被点的 x-context-item
`'
      :setup="setupContextMenuSelect"
    />

    <Demo
      title="按上下文动态改写（表格行）"
      desc="x-open 处理器里按 detail.target 找命中行、同步改行文案与禁用态；非目标区域 preventDefault() 本次就不弹出。改写在弹出前完成，面板一次落位、不会二次跳动"
      :source="ROW_SOURCE"
      :script='`
cm.addEventListener("x-open", (e) => {
  const row = e.detail.target.closest("tbody tr");
  if (!row) return e.preventDefault();            // 不在行上：不弹
  renameItem.label = "重命名「" + row.querySelector("td").textContent.trim() + "」";
  downloadItem.disabled = row.dataset.locked === "true";
});
cm.addEventListener("x-select", (e) => doAction(e.detail.item.value, row));
`'
      :setup="setupRowMenu"
    />

    <Demo
      title="分节与平铺"
      desc="多个 x-context-content 各带 label 即为分节菜单（组间可插 hr）；不想裹容器、直接把 x-context-item 挂 slot=&quot;content&quot; 的平铺写法同样有效（行件里的 label 属性优先于默认插槽）"
      :source="GROUPED_SOURCE"
    />

    <Demo
      title="语义色（color）"
      desc="行件用全库同一套 7 档语义色轴：文字与图标取该色、hover 底换成同色淡化；不写 color 则保持中性缺省态。删除/归档/成功/提醒都能在同一组件里表达，不再只有一个 danger 开关"
      :source="COLOR_SOURCE"
    />

    <Demo
      title="整体停用（交回原生菜单）"
      desc="disabled 后组件完全不介入：不弹自定义菜单，也不压制浏览器原生右键菜单。注意这与 x-open 里 preventDefault() 不同 —— 后者是「原生已被压制、这次也不弹」的静默否决"
      :source="OFF_SOURCE"
      :script='`
cm.disabled = true; // 右击回到浏览器原生菜单
`'
      :setup="setupOffMenu"
    />

    <Demo
      title="长菜单与视口落位"
      desc="面板高度封顶 min(320px, 70vh) 后内部滚动；贴近视口边缘右击时自动翻到指针左/上方并夹紧，始终留在视口内。菜单开着滚动页面则菜单关闭（指针锚点无法跟随重定位）"
      :source="LONG_SOURCE"
    />

    <h2>设计要点</h2>
    <p>context-menu 与 dropdown 是 popover 的两个兄弟子类，分野只在<b>锚点</b>：dropdown 贴触发件矩形（gap 8、滚动跟随），本件贴<b>指针</b>——覆写 <code>anchorRect()</code> 返回右击处的零尺寸矩形并把 <code>anchorGap</code> 置 0，翻转与视口夹紧照旧由 <code>placePanel</code> 兜。触发不用 <code>for</code> 选择器也不开 <code>showAt()</code> 双轨：宿主区域整体就是触发面（默认插槽），一次右击记一个指针点。<b><code>x-open</code> 先派发再落位</b>是刻意的时序——开发者在处理器里同步改完行，本帧之后面板尺寸即新内容，不会先弹旧菜单再抖一下。焦点陷阱的<b>范围收在面板</b>（覆写 <code>trapScope()</code>）：宿主那块区域是被操作的正文/目标内容，不该混进 Tab 环。<b>行件语义明确</b>是它区别于 dropdown 的关键收益：<code>x-select</code> 的 <code>detail.item</code> 恒为 <code>x-context-item</code> 本体（而非某个 button 或容器子级），value/label/note/color 都读得到。<code>role="menu"</code> 由容器声明、<code>role="menuitem"</code> 由行件自带，无需消费者补 ARIA。已知边界：iOS Safari 长按不派发 <code>contextmenu</code>（触屏需自备长按逻辑）；子菜单/级联与面板内 ↑↓ 漫游未做（见 plan.md）。</p>

    <h2>API</h2>
    <ApiTable title="x-context-menu · 属性 Attributes" :columns="['属性', '说明', '类型', '默认值']" :rows="CM_PROPS_ROWS" />
    <ApiTable title="方法 Methods" :columns="['方法', '说明']" :rows="CM_METHODS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明']" :rows="CM_EVENTS_ROWS" />
    <ApiTable title="插槽 Slots" :columns="['插槽', '说明']" :rows="CM_SLOTS_ROWS" />
    <ApiTable title="x-context-content · 归组容器" :columns="['要点', '说明']" :rows="CM_CONTENT_ROWS" />
    <ApiTable title="x-context-item · 菜单行" :columns="['属性 / 插槽', '说明', '类型', '默认值']" :rows="CM_ITEM_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '所属', '说明']" :rows="CM_PARTS_ROWS" />
  </div>
</template>
