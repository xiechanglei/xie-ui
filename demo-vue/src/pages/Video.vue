<script setup lang="ts">
// Video 视频播放器：只面向 MP4，美化原生 <video> 并补充控制条与手势。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

type VideoHost = Element & {
  src: string;
  poster: string;
  autoplay: boolean;
  loop: boolean;
  muted: boolean;
  volume: number;
  currentTime: number;
  playbackRate: number;
  fastRate: number;
  brightness: number;
  label: string;
  paused: boolean;
  ended: boolean;
  duration: number;
  buffered: number;
  fullscreen: boolean;
  fast: boolean;
  play: () => Promise<void>;
  pause: () => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  seekBy: (delta: number) => void;
  toggleMute: () => void;
  requestFullscreen: (options?: FullscreenOptions) => Promise<void>;
  exitFullscreen: () => void;
  toggleFullscreen: () => void;
  togglePictureInPicture: () => void;
};

// ---------- 基础播放器 ----------
const BASIC_DEMO = `<x-video id="video-basic" src="./media/demo.mp4" poster="./media/demo-poster.jpg" style="max-width: 720px"></x-video>
<x-text id="video-basic-out" variant="caption" style="display: block; margin-top: 10px">事件回报：等待操作…</x-text>`;

const BASIC_SCRIPT = `const video = document.getElementById('video-basic');
const out = document.getElementById('video-basic-out');
const fmt = (t) => {
  const total = Math.floor(t || 0);
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
};
video.addEventListener('x-play', (e) => {
  out.textContent = 'x-play · ' + fmt(e.detail.currentTime) + ' / ' + fmt(e.detail.duration);
});
video.addEventListener('x-pause', (e) => {
  out.textContent = 'x-pause · ' + fmt(e.detail.currentTime);
});
video.addEventListener('x-seek', (e) => {
  out.textContent = 'x-seek · 来源 ' + e.detail.source + ' · 跳到 ' + fmt(e.detail.currentTime);
});
video.addEventListener('x-ended', () => {
  out.textContent = 'x-ended · 已播完（再点播放键会从头重播）';
});`;

function basicSetup(root: HTMLElement) {
  const video = root.querySelector('#video-basic') as VideoHost | null;
  const out = root.querySelector('#video-basic-out') as HTMLElement | null;
  if (!video || !out) return;
  const fmt = (t: number) => {
    const total = Math.floor(t || 0);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  };
  video.addEventListener('x-play', (e: Event) => {
    const d = (e as CustomEvent<{ currentTime: number; duration: number }>).detail;
    out.textContent = `x-play · ${fmt(d.currentTime)} / ${fmt(d.duration)}`;
  });
  video.addEventListener('x-pause', (e: Event) => {
    const d = (e as CustomEvent<{ currentTime: number }>).detail;
    out.textContent = `x-pause · ${fmt(d.currentTime)}`;
  });
  video.addEventListener('x-seek', (e: Event) => {
    const d = (e as CustomEvent<{ currentTime: number; source: string }>).detail;
    out.textContent = `x-seek · 来源 ${d.source} · 跳到 ${fmt(d.currentTime)}`;
  });
  video.addEventListener('x-ended', () => {
    out.textContent = 'x-ended · 已播完（再点播放键会从头重播）';
  });
}

// ---------- 移动端手势与紧凑布局 ----------
const GESTURE_DEMO = `<x-video
  id="video-gesture"
  src="./media/demo.mp4"
  poster="./media/demo-poster.jpg"
  fast-rate="2"
  style="max-width: 360px"
></x-video>
<x-text id="video-gesture-out" variant="caption" style="display: block; margin-top: 10px">触屏手势：轻点播放暂停 · 双点全屏 · 长按 2x 加速 · 横滑调进度 · 左半屏上下滑音量 · 右半屏上下滑亮度</x-text>`;

const GESTURE_SCRIPT = `const video = document.getElementById('video-gesture');
const out = document.getElementById('video-gesture-out');
// 触屏手势在 pointer 层实现；松手提交时分别派发 x-seek / x-volumechange
video.addEventListener('x-seek', (e) => {
  if (e.detail.source !== 'gesture') return;
  out.textContent = '手势跳转 → ' + e.detail.currentTime.toFixed(1) + 's';
});
video.addEventListener('x-volumechange', (e) => {
  out.textContent = '音量 → ' + Math.round(e.detail.volume * 100) + '%' + (e.detail.muted ? '（静音）' : '');
});
// 亮度没有单独事件，写 property 读回即可
// video.brightness = 0.7;`;

function gestureSetup(root: HTMLElement) {
  const video = root.querySelector('#video-gesture') as VideoHost | null;
  const out = root.querySelector('#video-gesture-out') as HTMLElement | null;
  if (!video || !out) return;
  video.addEventListener('x-seek', (e: Event) => {
    const d = (e as CustomEvent<{ currentTime: number; source: string }>).detail;
    if (d.source !== 'gesture') return;
    out.textContent = `手势跳转 → ${d.currentTime.toFixed(1)}s`;
  });
  video.addEventListener('x-volumechange', (e: Event) => {
    const d = (e as CustomEvent<{ volume: number; muted: boolean }>).detail;
    out.textContent = `音量 → ${Math.round(d.volume * 100)}%${d.muted ? '（静音）' : ''}`;
  });
}

// ---------- 外部控制与 API ----------
const API_DEMO = `<x-video id="video-api" src="./media/demo.mp4" poster="./media/demo-poster.jpg" style="max-width: 720px"></x-video>
<div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 10px">
  <x-button id="video-btn-toggle" variant="outline" size="sm">togglePlay()</x-button>
  <x-button id="video-btn-back" variant="outline" size="sm">seekBy(-3)</x-button>
  <x-button id="video-btn-fwd" variant="outline" size="sm">seekBy(3)</x-button>
  <x-button id="video-btn-mute" variant="outline" size="sm">toggleMute()</x-button>
  <x-button id="video-btn-fs" variant="outline" size="sm">toggleFullscreen()</x-button>
</div>
<x-text id="video-api-out" variant="caption" style="display: block; margin-top: 8px">状态：等待操作…</x-text>`;

const API_SCRIPT = `const video = document.getElementById('video-api');
const out = document.getElementById('video-api-out');
const state = () => {
  out.textContent = (video.paused ? '已暂停' : '播放中')
    + ' · ' + video.currentTime.toFixed(1) + ' / ' + video.duration.toFixed(1) + 's'
    + ' · 音量 ' + Math.round(video.volume * 100) + '%'
    + (video.muted ? '（静音）' : '')
    + ' · 全屏 ' + video.fullscreen
    + ' · 倍速 ' + video.playbackRate + 'x';
};
document.getElementById('video-btn-toggle').addEventListener('click', () => video.togglePlay());
document.getElementById('video-btn-back').addEventListener('click', () => video.seekBy(-3));
document.getElementById('video-btn-fwd').addEventListener('click', () => video.seekBy(3));
document.getElementById('video-btn-mute').addEventListener('click', () => video.toggleMute());
document.getElementById('video-btn-fs').addEventListener('click', () => video.toggleFullscreen());
for (const name of ['x-play', 'x-pause', 'x-seek', 'x-volumechange', 'x-ratechange', 'x-fullscreenchange', 'x-ended']) {
  video.addEventListener(name, state);
}`;

function apiSetup(root: HTMLElement) {
  const video = root.querySelector('#video-api') as VideoHost | null;
  const out = root.querySelector('#video-api-out') as HTMLElement | null;
  if (!video || !out) return;
  const state = () => {
    out.textContent = `${video.paused ? '已暂停' : '播放中'} · ${video.currentTime.toFixed(1)} / ${video.duration.toFixed(1)}s · 音量 ${Math.round(video.volume * 100)}%${video.muted ? '（静音）' : ''} · 全屏 ${video.fullscreen} · 倍速 ${video.playbackRate}x`;
  };
  const bind = (id: string, fn: () => void) => {
    const b = root.querySelector(id);
    if (b) b.addEventListener('click', fn);
  };
  bind('#video-btn-toggle', () => video.togglePlay());
  bind('#video-btn-back', () => video.seekBy(-3));
  bind('#video-btn-fwd', () => video.seekBy(3));
  bind('#video-btn-mute', () => video.toggleMute());
  bind('#video-btn-fs', () => video.toggleFullscreen());
  for (const name of ['x-play', 'x-pause', 'x-seek', 'x-volumechange', 'x-ratechange', 'x-fullscreenchange', 'x-ended']) {
    video.addEventListener(name, state);
  }
}

// API 表数据（严格对齐 src/components/video/x-video.ts）
const VIDEO_PROPS_ROWS = [
  ['src', 'MP4 视频地址（空 = 无视频占位）', 'string', "''"],
  ['poster', '封面图地址（交给原生 poster）', 'string', "''"],
  ['autoplay', '自动播放（反射 Boolean；浏览器通常要求同时 muted）', 'boolean', 'false'],
  ['loop', '循环播放（反射 Boolean）', 'boolean', 'false'],
  ['muted', '静音（反射 Boolean）', 'boolean', 'false'],
  ['volume', '音量 0–1（越界自动夹紧）', 'number', '1'],
  ['currentTime', '当前播放时间（秒）；写它即跳转', 'number', '0'],
  ['playbackRate', '播放倍速', 'number', '1'],
  ['fastRate', '长按加速倍率；≤1 或非法值时禁用长按加速', 'number', '2'],
  ['brightness', '画面亮度倍率 0.2–1（CSS filter 实现，右半屏上下滑调整）', 'number', '1'],
  ['label', '无障碍区域名', 'string', "'视频播放器'"],
];
const VIDEO_METHODS_ROWS = [
  ['play()', '播放；已播完会从 0 重播；浏览器拒绝自动播放等失败时静默忽略'],
  ['pause()', '暂停'],
  ['togglePlay()', '播放 / 暂停切换'],
  ['seek(seconds)', '跳到指定秒（夹紧到 0–duration），派发 x-seek（source: "api"）'],
  ['seekBy(delta)', '相对当前时间前后跳 delta 秒，同样派发 x-seek'],
  ['toggleMute()', '静音 / 取消静音切换（取消时恢复上次非零音量）'],
  ['requestFullscreen(options?)', '进入全屏；原生失败或不支持时自动回退 CSS 伪全屏（data-fullscreen="pseudo"）'],
  ['exitFullscreen()', '退出全屏（原生与伪全屏均可）'],
  ['toggleFullscreen()', '切换全屏'],
  ['togglePictureInPicture()', '切换画中画（浏览器不支持时画中画按钮隐藏）'],
  ['paused / ended / duration / buffered / fullscreen / fast（只读）', '播放状态 / 是否结束 / 总时长（秒）/ 已缓冲时间（秒）/ 是否全屏 / 是否长按加速中'],
];
const VIDEO_EVENTS_ROWS = [
  ['x-play', '开始播放时派发', '{ currentTime, duration }'],
  ['x-pause', '暂停时派发（播完只发 x-ended）', '{ currentTime, duration }'],
  ['x-timeupdate', '播放时间更新时派发', '{ currentTime, duration }'],
  ['x-seek', '完成一次跳转时派发（api / keyboard / progress / gesture）', '{ currentTime, duration, source }'],
  ['x-ended', '播放结束时派发', '{ currentTime, duration }'],
  ['x-volumechange', '音量或静音变化时派发', '{ volume, muted }'],
  ['x-ratechange', '用户在倍速菜单中选择倍速时派发', '{ playbackRate }'],
  ['x-fullscreenchange', '进入或退出全屏时派发', '{ fullscreen }'],
  ['x-error', '加载或解码失败时派发', '{ code, message }'],
];
const VIDEO_SLOTS_ROWS = [['（无）', '不提供插槽；控制条与状态层均由 Shadow DOM 内置']];
const VIDEO_PARTS_ROWS = [
  ['part', 'video / stage / surface / center / spinner / hud / error / controls / progress / play-button / mute-button / volume-slider / rate-button / pip-button / fullscreen-button / rate-menu'],
  ['状态镜像', '宿主 data-playing / data-paused / data-ended / data-loading / data-error / data-muted / data-empty / data-fullscreen（空串=原生，pseudo=伪全屏）/ data-idle / data-fast / data-gesture（seek|volume|brightness|fast）/ data-seeking / data-pip'],
];
</script>

<template>
  <div>
    <h1>Video 视频播放器</h1>
    <p class="lead"><code>&lt;x-video&gt;</code> 只做 MP4 播放：底层就是原生 <code>&lt;video&gt;</code>，不接管解码、不集成 HLS/FLV。在原生能力之上自绘影院风底部控制条（播放/进度/时间/音量/倍速/画中画/全屏）与状态层（中央播放键、缓冲 spinner、错误重试、手势 HUD），并补上桌面与移动端手势：长按加速、触屏横滑调进度、左右半屏纵滑调音量/亮度、双击全屏、键盘快捷键、控制条自动隐藏。舞台高度按视频比例自适应（读取 <code>videoWidth / videoHeight</code> 写入 <code>--_v-aspect</code>），浏览器不支持原生全屏时自动回退 CSS 伪全屏。</p>

    <h2>引入</h2>
    <p>入口只做注册，引入后可直接在模板里书写 <code>x-video</code> 标签（Vue 侧配置见「介绍」页）。</p>
    <CodeBlock code="import '@xie-work/xie-ui';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础播放器"
      desc="传入 MP4 与封面即可。单击画面播放/暂停、双击画面全屏；底部控制条含进度拖动、音量/静音、倍速菜单、画中画与全屏；播放中 2.5s 无操作自动隐藏"
      :column="true"
      :source="BASIC_DEMO"
      :script="BASIC_SCRIPT"
      :setup="basicSetup"
    />

    <Demo
      title="移动端手势与紧凑布局"
      desc="宽度收窄到 360px 时音量滑块自动收起（container query）。触屏：轻点播放/暂停、双点全屏、长按 300ms 按 fast-rate 加速（松手恢复）、横滑调进度（实时拖动画面）、左半屏上下滑调音量、右半屏上下滑调亮度；桌面端长按同样触发加速"
      :column="true"
      :source="GESTURE_DEMO"
      :script="GESTURE_SCRIPT"
      :setup="gestureSetup"
    />

    <Demo
      title="外部控制与 API"
      desc="用按钮调用 togglePlay / seekBy / toggleMute / toggleFullscreen，并监听播放器事件回报状态；当前时间、音量、全屏等状态也可通过只读属性读取"
      :column="true"
      :source="API_DEMO"
      :script="API_SCRIPT"
      :setup="apiSetup"
    />

    <h2>设计要点与注意事项</h2>
    <p><b>只面向 MP4</b>：组件内部只挂一个原生 <code>&lt;video playsinline preload="metadata"&gt;</code>，格式支持范围即浏览器的原生范围（MP4/H.264 + AAC 最通用）。不内置封面兜底、字幕轨、HLS/FLV 等扩展，需要时请用原生能力或自行外挂。没有 light DOM 插槽，避免控制层与外部内容打架。</p>
    <p><b>手势状态机</b>：画面上按下进入 <code>pressing</code>；300ms 内未移动且正在播放则进入 <code>fast</code>，按 <code>fast-rate</code> 播放（默认 2x，≤1 禁用），松手或暂停立即恢复。触屏/笔移动超过 10px 后锁轴：横向优先 → 调进度（<code>seek</code>，实时写 <code>video.currentTime</code> 并显示时间气泡）；纵向按起始点所在半屏分派：左半屏调音量（<code>volume</code>，含静音归零）、右半屏调亮度（<code>brightness</code>，CSS <code>filter: brightness()</code>，下限 0.2）。松手才提交并派发 <code>x-seek</code>（source: gesture）/ <code>x-volumechange</code>；取消或失焦则还原基线。鼠标不参与触屏手势，但保留单击/双击与长按加速；进度条与音量滑块是独立可拖控件，鼠标触屏均可使用。</p>
    <p><b>全屏与画中画</b>：优先调用宿主自身的 <code>requestFullscreen()</code>；浏览器不支持、被拒绝或抛错时退化为 CSS 伪全屏（宿主加 <code>data-fullscreen="pseudo"</code>：<code>position:fixed; inset:0; z-index:9999</code>），Esc 或再次点击全屏键退出。事件 <code>x-fullscreenchange</code> 在两种全屏下都会派发。画中画用 <code>requestPictureInPicture()</code>，不支持时画中画按钮自动隐藏。</p>
    <p><b>键盘与无障碍</b>：舞台可聚焦。Space/K 播放暂停，←/J 后退 5s，→/L 前进 5s，↑/↓ 音量 ±10%，M 静音，F 全屏，Home/End 跳到首尾，Esc 关闭倍速菜单 / 取消进行中的拖拽或手势 / 退出全屏；倍速菜单打开时 ↑↓ 在菜单项间移动、Enter 选中。宿主 <code>role="region"</code>，进度与音量滑块 <code>role="slider"</code> 并维护 <code>aria-valuenow</code>；按钮均有 <code>aria-label</code>，焦点可见描边，<code>prefers-reduced-motion</code> 下关闭过渡。</p>
    <p><b>状态与事件</b>：宿主持续镜像 <code>data-*</code> 状态属性（见下表）方便外部写 CSS；播放/暂停/时间/跳转/音量/倍速/全屏/错误均派发 <code>bubbles + composed</code> 的自定义事件。写 <code>currentTime</code> property 或调用 <code>seek()/seekBy()</code> 会夹紧到 0–duration 并派发 <code>x-seek</code>（api）；由键盘、进度条拖动、触屏手势产生的跳转各自标明 source。播放结束只派发 <code>x-ended</code> 不补发 <code>x-pause</code>；结束后再播放会从头开始。加载/解码失败显示错误遮罩与「重新加载」按钮并派发 <code>x-error { code, message }</code>。</p>
    <p><b>控制条自动隐藏</b>：播放中且鼠标/触摸/键盘 2.5s 无操作后宿主标记 <code>data-idle</code> 淡出控制条并隐藏光标；暂停、加载、错误、手势进行中、拖拽进度/音量、倍速菜单打开时保持显示。宿主为黑色影院底色，圆角取 <code>--xie-radius-lg</code>，主色取 <code>--xie-color-primary</code>，可用 <code>::part()</code> 进一步定制。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes" :columns="['属性', '说明', '类型', '默认值']" :rows="VIDEO_PROPS_ROWS" />
    <ApiTable title="方法与只读属性" :columns="['名称', '说明']" :rows="VIDEO_METHODS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明', 'detail']" :rows="VIDEO_EVENTS_ROWS" />
    <ApiTable title="插槽 Slots" :columns="['插槽', '说明']" :rows="VIDEO_SLOTS_ROWS" />
    <ApiTable title="Part 与状态镜像" :columns="['类别', '内容']" :rows="VIDEO_PARTS_ROWS" />
  </div>
</template>
