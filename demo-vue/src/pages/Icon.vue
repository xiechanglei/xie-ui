<script setup lang="ts">
// Icon 图标：注册表约定 + x-icon 用法 + API。画廊数据驱动，用 Vue v-for 渲染（属「交互/动态由 Vue 实现」）。
import { ref } from 'vue';
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';
// 直接读内部注册表源，画廊与 icons.ts 永远同步（仅文档站自用）
import { ICONS } from '../../../src/components/icon/icons';
// 精选图标（文档站自用整理，见 demo-vue/src/icons/icon.ts），非库内置
import { CURATED_ICONS } from '../icons/icon';

const names = Object.keys(ICONS);
const copiedName = ref('');
async function copyUsage(name: string) {
  try {
    await navigator.clipboard?.writeText(`<x-icon name="${name}"></x-icon>`);
    copiedName.value = name;
    setTimeout(() => (copiedName.value = ''), 1000);
  } catch {
    copiedName.value = name + '__fail';
    setTimeout(() => (copiedName.value = ''), 1000);
  }
}

// 精选图标：点击复制一条可直接粘贴的注册片段（不做可见反馈）
function copyRegister(icon: { name: string; svg: string }) {
  navigator.clipboard?.writeText(`window.Xui?.registerIcon('${icon.name}', \`${icon.svg}\`);`);
}

// 精选图标：图标描边统一吃 currentColor，改容器 color 即改图标色（置空则回退跟随主题前景）
const iconColor = ref('');
const COLOR_PRESETS = [
  ['默认前景', 'var(--xie-color-fg)'],
  ['primary', 'var(--xie-color-primary)'],
  ['success', 'var(--xie-color-success)'],
  ['warning', 'var(--xie-color-warning)'],
  ['danger', 'var(--xie-color-danger)'],
  ['info', 'var(--xie-color-info)'],
] as const;

// 示例代码与 API 表数据（含引号，故放脚本常量；模板属性里写 " 或 &quot; 会被属性扫描截断）
const galleryCode = names.slice(0, 6).map((n) => `<x-icon name="${n}" size="24px"></x-icon>`).join('\n') + '\n…';
const ICON_PROPS_ROWS = [
  ['name', '注册表中的图标名；未登记渲染为空 svg（不报错）', 'string', "''"],
  ['size', 'CSS 长度，驱动宽高（写入内部 --_icon-size）', 'string', "''（= 1em）"],
  ['label', '无障碍名称（aria-label）；留空视为装饰（aria-hidden="true"）', 'string', "''"],
];
const ICON_PARTS_ROWS = [['svg', '内部 <svg>，供外部覆盖 stroke-width 等']];

// 注册示例代码（含反引号与引号，放脚本常量避免模板属性截断）
const REGISTER_ONE_CODE = `// 单个：svg 传 viewBox 0 0 24 24 坐标系下的内部标记（不含外层 <svg>）
window.Xui?.registerIcon('search', '\`<circle cx="11" cy="11" r="7"/><path d="M20 20L16.5 16.5"/>\`');

// 之后即可在任意组件里使用
// <x-icon name="search" size="20px"></x-icon>`;
const REGISTER_BATCH_CODE = `// 批量：一个对象一次灌入，返回 { registered, skipped }
const { registered, skipped } = window.Xui?.registerIcons({
  home: '\`<path d="M4 11L12 4L20 11"/>\`',
  bell: '\`<path d="M18 15V10C18 6.7 15.3 4 12 4 ..."/>\`',
}) ?? { registered: [], skipped: [] };

// 同名默认不覆盖，需要覆盖内置/旧图标时传 force=true
window.Xui?.registerIcons({ close: '\`...\`' }, true);

// 判断某名是否已登记（内置或已注册）
window.Xui?.hasIcon('search'); // true`;
</script>

<template>
  <div>
    <h1>Icon 图标</h1>
    <p class="lead">本 UI 库自用图标的集中出口。出于组件库体积考虑，<code>x-icon</code> 内置注册表只收录各组件实际用到的少量 SVG（见下方“全部内置图标”），不预置海量图标。业务 / 装饰图标请用 <code>window.Xui.registerIcon(s)</code> 运行时自行注册（见下方“注册自己的图标”）。描边统一使用 currentColor，随文本色与主题联动。</p>

    <h2>引入</h2>
    <CodeBlock code="import '@xie-work/xie-ui';" lang="javascript" />

    <h2>内置图标</h2>
    <p>因为组件库体积限制，内置图标有意只保留下面这几枚（都是组件内部消费所需：箭头/关闭/勾选/主题/眼睛等）。名称即 <code>name</code> 属性取值；需要更多图标请看下方“注册自己的图标”与“精选图标”。推荐图标集：<a href="https://icon-sets.iconify.design/solar" target="_blank" rel="noopener">Solar（iconify）</a>，本库内置图标即取自其 <code>-linear</code> 变体（CC BY 4.0）。</p>

    <div class="demo-card">
      <div class="demo-card__preview">
        <div class="icon-gallery">
          <div
            v-for="n in names"
            :key="n"
            class="icon-gallery__cell"
            title="点击复制 <x-icon> 用法片段"
            @click="copyUsage(n)"
          >
            <x-icon :name="n" :label="n" size="22px"></x-icon>
            <span class="icon-gallery__name">{{ copiedName === n ? '片段已复制 ✓' : copiedName === n + '__fail' ? '复制失败' : n }}</span>
          </div>
        </div>
      </div>
      <div class="demo-card__title">全部内置图标 · 实时读取内部 icons.ts 注册表，当前共 {{ names.length }} 枚；名称即 name 属性取值，点击格子复制完整用法片段</div>
    </div>
    <CodeBlock :code="galleryCode" lang="xml" />

    <h2>示例</h2>

    <Demo
      title="颜色跟随 currentColor"
      desc="继承所在文字颜色；放进主题色容器即随主题色"
      :source='`
<div class="demo-stage" style="font-size: 22px">
  <span style="color: var(--xie-color-fg)"><x-icon name="moon"></x-icon></span>
  <span style="color: var(--xie-color-primary)"><x-icon name="moon"></x-icon></span>
  <span style="color: var(--xie-color-success)"><x-icon name="moon"></x-icon></span>
  <span style="color: var(--xie-color-danger)"><x-icon name="moon"></x-icon></span>
  <span style="color: var(--xie-color-warning)"><x-icon name="moon"></x-icon></span>
</div>
`'
    />

    <Demo
      title="尺寸 size"
      desc="size 接收任意 CSS 长度；默认 1em 随字号"
      :source='`
<div class="demo-stage">
  <x-icon name="sun" size="1em"></x-icon>
  <x-icon name="sun" size="16px"></x-icon>
  <x-icon name="sun" size="24px"></x-icon>
  <x-icon name="sun" size="36px"></x-icon>
</div>
`'
    />

    <Demo
      title="内部消费：单一图标源"
      desc="chevron-right→菜单分组折叠；close→抽屉关闭；sun/moon→外观开关；user→头像占位。此处 x-menu-group 折叠指示器即复用同一枚 chevron-right"
      :source='`
<x-menu style="max-width: 220px">
  <x-menu-group label="分组" collapsible>
    <x-menu-item value="a">项目 A</x-menu-item>
    <x-menu-item value="b">项目 B</x-menu-item>
  </x-menu-group>
</x-menu>
`'
    />

    <h2>注册自己的图标</h2>
    <p>内置之外的图标，通过全局入口 <code>window.Xui</code>（引入库后自动创建）在运行时注入，<code>x-icon</code> 会立即重绘页面上同名实例。只需提供 viewBox 0 0 24 24 坐标系下的 &lt;svg&gt; 内部标记（不必带外层 &lt;svg&gt;），建议直接取自 <a href="https://icon-sets.iconify.design/solar" target="_blank" rel="noopener">iconify Solar</a> 等图标集。</p>
    <CodeBlock :code="REGISTER_ONE_CODE" lang="javascript" />
    <CodeBlock :code="REGISTER_BATCH_CODE" lang="javascript" />
    <p>提示：注册需在 <code>import '@xie-work/xie-ui'</code>（或按需入口）之后才能拿到 <code>window.Xui</code>；图标名只允许字母 / 数字 / 下划线 / 短横线，不合法会被忽略并告警。建议封装到自己项目的图标入口文件里，启动时统一注册。</p>

    <h2>精选图标</h2>
    <p>点击图标即可复制它的注册片段。图标描边统一使用 currentColor，可用下面控件实时预览颜色。</p>

    <div class="curated-toolbar">
      <label class="curated-color">
        <input
          type="color"
          :value="iconColor || '#18181b'"
          @input="iconColor = ($event.target as HTMLInputElement).value"
        />
        <span>取色</span>
      </label>
      <button
        v-for="[label, value] in COLOR_PRESETS"
        :key="label"
        class="curated-swatch"
        :class="{ 'is-active': iconColor === value }"
        :style="{ background: value }"
        :title="label"
        @click="iconColor = value"
      ></button>
      <button v-if="iconColor" class="curated-reset" @click="iconColor = ''">跟随主题</button>
    </div>

    <div class="curated-gallery" :style="iconColor ? { color: iconColor } : undefined">
      <div
        v-for="ic in CURATED_ICONS"
        :key="ic.name"
        class="curated-gallery__cell"
        @click="copyRegister(ic)"
      >
        <svg
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          v-html="ic.svg"
        ></svg>
      </div>
    </div>

    <h2>API · x-icon</h2>
    <ApiTable title="属性 Properties" :columns="['属性', '说明', '类型', '默认值']" :rows="ICON_PROPS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '说明']" :rows="ICON_PARTS_ROWS" />

    <h2>设计约定</h2>
    <p>注册表 icons.ts 为内部实现，不作为包公开 API 导出（仅 x-icon 组件是外部出口）。新增图标流程：先在 icons.ts 增加 name → 内部 SVG 条目，再在需要的组件模板里用 <code>&lt;x-icon name&gt;</code>。</p>
    <p>统一约定：viewBox 0 0 24 24；fill="none"；stroke="currentColor"；stroke-width 2；stroke-linecap / stroke-linejoin round。所有条目均为单色描边图标，随主题明暗 / 主色即时联动。</p>
  </div>
</template>
