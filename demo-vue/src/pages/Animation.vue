<script setup lang="ts">
// Animation 动效包裹件：把内容包进 <x-animation>，按预设动画运转（旋转/3D/果冻/浮动…）。纯展示。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

// Playground：一张展示面 + 下拉框实时调节动画属性（交互由 Demo setup 接线；script 为展示用原生等价写法）
const PG_NAMES = ['spin', 'flip-x', 'flip-y', 'pulse', 'float', 'bounce', 'jelly', 'shake', 'wobble', 'none'];
const pgOpts = (list: [string, string][]) => list.map(([v, t]) => `<option value="${v}">${t}</option>`).join('\n      ');
const pgSelect = (label: string, key: string, list: [string, string][], def: string) =>
  `<x-flex direction="column" gap="xs">
    <x-text variant="caption">${label}</x-text>
    <x-select id="anim-pg-${key}" value="${def}" style="min-width: 150px">
      ${pgOpts(list)}
    </x-select>
  </x-flex>`;
// 「预设」是占位项：选中即把属性置空，交回各预设自带节奏
const withPreset = (vals: string[]): [string, string][] => [['preset', '预设'], ...vals.map((v) => [v, v] as [string, string])];

const PLAYGROUND_DEMO = `<x-flex direction="column" gap="md" style="width: 100%">
  <x-flex gap="md" wrap style="width: 100%">
    ${pgSelect('name 动画', 'name', PG_NAMES.map((n) => [n, n]), 'spin')}
    ${pgSelect('duration 时长', 'duration', withPreset(['0.5s', '1s', '2s', '4s']), 'preset')}
    ${pgSelect('easing 缓动', 'easing', withPreset(['linear', 'ease-in-out', 'ease-out', 'cubic-bezier(.3, 1.6, .5, 1)']), 'preset')}
    ${pgSelect('iterations 次数', 'iterations', withPreset(['1', '2', 'infinite']), 'preset')}
    ${pgSelect('trigger 触发', 'trigger', [['always', 'always'], ['hover', 'hover'], ['click', 'click']], 'always')}
  </x-flex>
  <x-box variant="soft" padding="xl" style="text-align: center">
    <x-animation id="anim-pg-target" name="spin">
      <x-box variant="gradient" color="primary" padding="md" width="fit" style="display: inline-block">动起来的卡片</x-box>
    </x-animation>
  </x-box>
</x-flex>`;

const PG_SCRIPT = `const target = document.getElementById('anim-pg-target');
const bind = (key) => {
  document.getElementById(\`anim-pg-\${key}\`).addEventListener('x-change', (e) => {
    const v = e.detail.value; // 「预设」是占位项：置空属性即交回预设档
    target[key] = v === 'preset' ? '' : v;
  });
};
['name', 'duration', 'easing', 'iterations', 'trigger'].forEach(bind);`;

/** 真实交互接线（与 PG_SCRIPT 展示的原生片段同构） */
function playgroundSetup(root: HTMLElement) {
  const target = root.querySelector('#anim-pg-target') as unknown as Record<string, string>;
  const bind = (key: string) => {
    root.querySelector(`#anim-pg-${key}`)?.addEventListener('x-change', (e: Event) => {
      const v = (e as CustomEvent).detail?.value ?? '';
      target[key] = v === 'preset' ? '' : v;
    });
  };
  ['name', 'duration', 'easing', 'iterations', 'trigger'].forEach(bind);
}

// 一次性抖动类：trigger="click"，点一下重放一轮
const JELLY_NAMES = ['jelly', 'shake', 'wobble'];
const jellyCard = (n: string) => `<x-animation name="${n}" trigger="click" style="flex: 1 1 150px; text-align: center">
    <x-box variant="gradient" color="warning" padding="md">点我一下 · ${n}</x-box>
  </x-animation>`;
const JELLY_DEMO = `<x-flex gap="lg" wrap>\n  ${JELLY_NAMES.map(jellyCard).join('\n  ')}\n</x-flex>`;

// 触发方式三档对比（同一 jelly 动画）
const TRIGGER_DEMO = `<x-flex gap="lg" wrap>
  <x-animation name="pulse">
    <x-box variant="soft" padding="md" width="fit">always（缺省，挂载即动）</x-box>
  </x-animation>
  <x-animation name="jelly" trigger="hover">
    <x-box variant="soft" padding="md" width="fit">hover（悬停才动）</x-box>
  </x-animation>
  <x-animation name="shake" trigger="click">
    <x-box variant="soft" padding="md" width="fit">click（点击重放）</x-box>
  </x-animation>
</x-flex>`;

// 参数调节：duration / iterations / easing
const PARAM_DEMO = `<x-flex gap="lg" wrap align="center">
  <x-animation name="spin" duration="6s">
    <x-box variant="solid" color="info" padding="md" width="fit">spin · duration="6s"</x-box>
  </x-animation>
  <x-animation name="jelly" iterations="3">
    <x-box variant="solid" color="success" padding="md" width="fit">jelly · iterations="3"</x-box>
  </x-animation>
  <x-animation name="bounce" easing="cubic-bezier(.3, 1.6, .5, 1)">
    <x-box variant="solid" color="danger" padding="md" width="fit">bounce · 弹性 easing</x-box>
  </x-animation>
</x-flex>`;

// API 表数据（严格对齐 src/components/animation/x-animation.ts）
const ANIM_PROPS_ROWS = [
  ['name', '动画预设（反射）；缺省不写即 none 静止', "'none' | 'spin' | 'flip-x' | 'flip-y' | 'pulse' | 'float' | 'bounce' | 'jelly' | 'shake' | 'wobble'", "'none'"],
  ['duration', '时长，任意 CSS 时间（非法值忽略，回落预设）；缺省吃预设自带节奏', "<CSS time>，如 '2s' / '600ms'", '预设值'],
  ['delay', '延迟，同上（非法值忽略）', '<CSS time>', "'0s'"],
  ['easing', '缓动函数（非法值忽略）', "'linear' | 'ease-in-out' | <cubic-bezier(…)> 等", '预设值'],
  ['iterations', '播放次数（非法值忽略）', "'infinite' | <number>", "预设值（连续档 infinite、一次性档 1）"],
  ['trigger', '触发方式（反射）', "'always' | 'hover' | 'click'", "'always'"],
  ['pause', '定格动画于当前帧（反射）', 'boolean', 'false'],
  ['block', '宿主 display:block（反射）；缺省 inline-block 包住内容', 'boolean', 'false'],
];
const ANIM_SLOTS_ROWS = [['default', '任意内容（组件、文字、图片…）——被包裹后整体运转']];
</script>

<template>
  <div>
    <h1>Animation 动效包裹件</h1>
    <p class="lead">把任意内容包进 <code>&lt;x-animation&gt;</code>，内容就按预设动画运转：无限旋转、3D 翻转、果冻抖动、浮动呼吸……与外观件职责正交——x-box 管面、x-flex 管排布、本件只管「施加在内容上的动效」，不关心被包的是什么。旋钮全部是纯 CSS，仅「点击重放」用到一点 JS。</p>

    <h2>引入</h2>
    <p>入口只做注册，引入后可直接在模板里书写 <code>x-animation</code> 标签（Vue 侧配置见「介绍」页）。</p>
    <CodeBlock code="import '@xie-work/xie-ui';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="Playground：下拉框实时调参"
      desc="一张展示面，name / duration / easing / iterations / trigger 五档下拉即选即生效；选「预设」交回各动画自带节奏；trigger 切到 hover/click 后到卡片上悬停、点击体验门控"
      :column="true"
      :source="PLAYGROUND_DEMO"
      :script="PG_SCRIPT"
      :setup="playgroundSetup"
    />

    <Demo
      title="一次性抖动（点击重放）"
      desc="jelly 果冻挤压 / shake 左右抖 / wobble 摇摆回正；预设缺省只播 1 轮，配 trigger=&quot;click&quot; 点一下重放一下"
      :column="true"
      :source="JELLY_DEMO"
    />

    <Demo title="触发方式 trigger" desc="always（缺省）/ hover 悬停才动 / click 点击重放一轮" :column="true" :source="TRIGGER_DEMO" />

    <Demo title="参数调节" desc="duration / iterations / easing 覆盖预设档；预设自带的节奏见 API 表" :column="true" :source="PARAM_DEMO" />

    <Demo
      title="与其它组件组合"
      desc="包裹对象不限：图标、头像、统计卡皆可；需要充满弹性容器时写 block 或自定宽度"
      :column="true"
      :source='`
<x-flex gap="lg" wrap align="center">
  <x-animation name="spin" duration="3s"><x-icon name="settings"></x-icon></x-animation>
  <x-animation name="bounce"><x-avatar text="张" color="primary"></x-avatar></x-animation>
  <x-animation name="pulse" block style="flex: 1 1 240px">
    <x-box variant="gradient" color="success">被 pulse 的整张渐变统计卡（block 撑满）</x-box>
  </x-animation>
</x-flex>
`'
    />

    <h2>注意事项</h2>
    <p>包裹层天然多出一个小盒子（<code>display:contents</code> 无盒子、无法承载 transform 动画），缺省 <code>inline-block</code> 包住内容；放进弹性/网格容器需要撑满时显式写 <code>block</code>。动画纯装饰不影响语义；用户开启「减弱动态效果」偏好时所有预设自动静止。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes" :columns="['属性', '说明', '类型', '默认值']" :rows="ANIM_PROPS_ROWS" />
    <ApiTable title="插槽 Slots" :columns="['插槽', '说明']" :rows="ANIM_SLOTS_ROWS" />
  </div>
</template>
