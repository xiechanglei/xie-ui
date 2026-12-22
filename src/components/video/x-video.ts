/**
 * x-video —— MP4 视频播放器（基础分类）：直接播放视频地址，只做原生 <video> 的美化与交互增强，不接管解码。
 *
 * 仅面向 MP4（H.264/AAC 等浏览器原生可播放格式），不引入 flv/hls 等额外协议。
 * 自绘底部控制条（播放/进度/音量/倍速/画中画/全屏），无插槽；支持桌面与移动端手势。
 *
 * 手势与交互：
 *  - 单击（或触屏轻点）播放/暂停，双击（或触屏双点）切换全屏，结束后点中央或播放键重播。
 *  - 长按画面加速播放（默认 2 倍，由 fastRate 指定），松手恢复原倍速，暂停态不触发。
 *  - 触屏左右滑动调整进度（实时拖动画面，松手提交），左半屏上下滑调音量、右半屏上下滑调亮度。
 *  - 进度条可点击/拖动，悬停显示时间提示；音量滑块可点击/拖动；倍速菜单可选 0.5x–2.0x。
 *  - 键盘：Space/K 播放暂停、←/J 后退 5s、→/L 前进 5s、↑/↓ 音量 ±10%、M 静音、F 全屏、
 *    Home/End 跳到首尾、Esc 关闭倍速菜单/取消手势/退出全屏。
 *  - 播放中控制条 2.5s 无操作自动隐藏，鼠标移动、键盘或触控操作恢复显示。
 *
 * 属性：
 *  - src           MP4 视频地址（空 = 无视频占位）
 *  - poster        封面图地址（交给原生 poster）
 *  - autoplay      自动播放（反射 Boolean，浏览器通常要求同时 muted）
 *  - loop          循环播放（反射 Boolean）
 *  - muted         静音（反射 Boolean）
 *  - volume        音量 0–1（默认 1，越界自动夹紧）
 *  - currentTime   当前播放时间（秒），写它即跳转，也可用 seek()/seekBy() 派发 x-seek
 *  - playbackRate  播放倍速（默认 1）
 *  - fastRate      长按加速倍率（默认 2），≤1 或非法值时禁用长按加速
 *  - brightness    画面亮度倍率 0.2–1（默认 1，CSS filter 实现，右半屏上下滑调整）
 *  - label         无障碍区域名（默认「视频播放器」）
 *
 * 方法：
 *  - play() / pause() / togglePlay()
 *  - seek(seconds) / seekBy(delta)
 *  - toggleMute()
 *  - requestFullscreen() / exitFullscreen() / toggleFullscreen()（原生失败自动回退 CSS 伪全屏）
 *  - togglePictureInPicture()
 * 只读：paused / ended / duration / buffered / fullscreen / fast
 *
 * 事件（均 bubbles + composed）：
 *  - x-play 开始播放时派发，detail { currentTime, duration }
 *  - x-pause 暂停时派发（播完只发 x-ended），detail { currentTime, duration }
 *  - x-timeupdate 播放时间更新时派发，detail { currentTime, duration }
 *  - x-seek 完成一次跳转时派发，detail { currentTime, duration, source }（api/keyboard/progress/gesture）
 *  - x-ended 播放结束时派发，detail { currentTime, duration }
 *  - x-volumechange 音量或静音变化时派发，detail { volume, muted }
 *  - x-ratechange 用户在倍速菜单中选择倍速时派发，detail { playbackRate }
 *  - x-fullscreenchange 进入或退出全屏时派发，detail { fullscreen }
 *  - x-error 加载或解码失败时派发，detail { code, message }
 *
 * 状态镜像（宿主属性，便于外部样式定制）：data-playing / data-paused / data-ended / data-loading /
 * data-error / data-muted / data-empty / data-fullscreen（'' 或 'pseudo'）/ data-idle / data-fast /
 * data-gesture（seek|volume|brightness|fast）/ data-seeking / data-pip。
 *
 * 无障碍：宿主 role=region，底部按钮与滑块带 aria-label / aria-valuenow；舞台可聚焦。
 * 定制：暴露 part="video / stage / surface / center / spinner / hud / error / controls / progress /
 * play-button / mute-button / volume-slider / rate-button / pip-button / fullscreen-button / rate-menu"。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import '../icon/index.js';
import '../spinner/index.js';
import videoStyles from './x-video.css?inline';

/** 跳转来源：API 调用 / 键盘 / 进度条拖动 / 触屏手势 */
export type VideoSeekSource = 'api' | 'keyboard' | 'progress' | 'gesture';

export interface VideoTimeDetail {
  currentTime: number;
  duration: number;
}

export interface VideoSeekDetail extends VideoTimeDetail {
  source: VideoSeekSource;
}

export interface VideoVolumeDetail {
  volume: number;
  muted: boolean;
}

export interface VideoRateDetail {
  playbackRate: number;
}

export interface VideoFullscreenDetail {
  fullscreen: boolean;
}

export interface VideoErrorDetail {
  code: number;
  message: string;
}

/** 画面手势状态机：idle 空闲 / pressing 按下待判定 / fast 长按加速 / seek 横滑 / volume 左半屏纵滑 / brightness 右半屏纵滑 */
type PointerMode = 'idle' | 'pressing' | 'fast' | 'seek' | 'volume' | 'brightness';
type GestureKind = 'seek' | 'volume' | 'brightness' | 'fast';

interface PointerGesture {
  id: number;
  type: 'mouse' | 'touch' | 'pen';
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  downAt: number;
  rect: DOMRect;
  baseTime: number;
  baseVolume: number;
  baseMuted: boolean;
  baseBrightness: number;
  targetTime: number;
  targetVolume: number;
  targetBrightness: number;
  moved: boolean;
  locked: 'seek' | 'volume' | 'brightness' | null;
}

interface ProgressDrag {
  id: number;
  rect: DOMRect;
  baseTime: number;
  targetTime: number;
}

interface VolDrag {
  id: number;
  rect: DOMRect;
  volume: number;
  muted: boolean;
  changed: boolean;
}

const LONG_PRESS_MS = 300;
const GESTURE_START_PX = 10;
const DOUBLE_TAP_MS = 320;
const DOUBLE_TAP_DIST = 40;
const IDLE_MS = 2500;
const SEEK_STEP = 5;
const VOLUME_STEP = 0.1;
const BRIGHTNESS_MIN = 0.2;
const RATE_MIN = 0.0625;
const RATE_MAX = 16;

const ERROR_MESSAGES: Record<number, string> = {
  1: '视频加载已中止',
  2: '网络错误，视频加载失败',
  3: '视频解码失败',
  4: '不支持的视频格式或地址无法播放',
};

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

function clampRate(v: number): number {
  return clamp(v, RATE_MIN, RATE_MAX);
}

function clampBrightness(v: number): number {
  return clamp(v, BRIGHTNESS_MIN, 1);
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

/** 秒 → m:ss / h:mm:ss */
function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const total = Math.floor(sec + 1e-6);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${ss}`;
  return `${m}:${ss}`;
}

/** 倍速文案：整数补一位小数（1 → 1.0x），小数原样（0.75 → 0.75x） */
function formatRate(rate: number): string {
  const s = Number.isInteger(rate) ? rate.toFixed(1) : String(rate);
  return `${s}x`;
}

class XVideo extends XBaseElement {
  static tag = 'x-video';

  static properties: Record<string, PropertyOptions> = {
    /** MP4 视频地址（空 = 无视频占位） */
    src: { type: 'String', default: '' },
    /** 封面图地址（交给原生 video poster） */
    poster: { type: 'String', default: '' },
    /** 自动播放（反射 Boolean；浏览器通常要求同时 muted） */
    autoplay: { type: 'Boolean', reflect: true, default: false },
    /** 循环播放（反射 Boolean） */
    loop: { type: 'Boolean', reflect: true, default: false },
    /** 静音（反射 Boolean） */
    muted: { type: 'Boolean', reflect: true, default: false },
    /** 音量 0–1（默认 1，越界自动夹紧） */
    volume: { type: 'Number', default: 1 },
    /** 当前播放时间（秒）；写它即跳转 */
    currentTime: { type: 'Number', default: 0 },
    /** 播放倍速（默认 1） */
    playbackRate: { type: 'Number', default: 1 },
    /** 长按加速倍率（默认 2）；≤1 或非法值时禁用长按加速 */
    fastRate: { type: 'Number', default: 2 },
    /** 画面亮度倍率 0.2–1（默认 1，CSS filter 实现） */
    brightness: { type: 'Number', default: 1 },
    /** 无障碍区域名（默认「视频播放器」） */
    label: { type: 'String', default: '视频播放器' },
  };

  static styles = [videoStyles];

  declare src: string;
  declare poster: string;
  declare autoplay: boolean;
  declare loop: boolean;
  declare muted: boolean;
  declare volume: number;
  declare currentTime: number;
  declare playbackRate: number;
  declare fastRate: number;
  declare brightness: number;
  declare label: string;

  /* ------------------------------ DOM 引用 ------------------------------ */
  private __stage: HTMLElement | null = null;
  private __video: HTMLVideoElement | null = null;
  private __surface: HTMLElement | null = null;
  private __center: HTMLElement | null = null;
  private __centerIcon: Element | null = null;
  private __spinner: HTMLElement | null = null;
  private __hud: HTMLElement | null = null;
  private __hudIcon: Element | null = null;
  private __hudMain: HTMLElement | null = null;
  private __hudSub: HTMLElement | null = null;
  private __hudMeter: HTMLElement | null = null;
  private __hudMeterFill: HTMLElement | null = null;
  private __errorEl: HTMLElement | null = null;
  private __errorMsg: HTMLElement | null = null;
  private __retryBtn: HTMLButtonElement | null = null;
  private __progress: HTMLElement | null = null;
  private __progressTrack: HTMLElement | null = null;
  private __progressBuffered: HTMLElement | null = null;
  private __progressPlayed: HTMLElement | null = null;
  private __progressThumb: HTMLElement | null = null;
  private __progressTip: HTMLElement | null = null;
  private __curEl: HTMLElement | null = null;
  private __durEl: HTMLElement | null = null;
  private __playBtn: HTMLButtonElement | null = null;
  private __playIcon: Element | null = null;
  private __muteBtn: HTMLButtonElement | null = null;
  private __muteIcon: Element | null = null;
  private __volSlider: HTMLElement | null = null;
  private __volTrack: HTMLElement | null = null;
  private __volFill: HTMLElement | null = null;
  private __volThumb: HTMLElement | null = null;
  private __rateBtn: HTMLButtonElement | null = null;
  private __pipBtn: HTMLButtonElement | null = null;
  private __fsBtn: HTMLButtonElement | null = null;
  private __fsIcon: Element | null = null;
  private __rateMenu: HTMLElement | null = null;
  private __rateItems: HTMLButtonElement[] = [];

  /* ------------------------------ 运行态 ------------------------------ */
  private __paused = true;
  private __ended = false;
  private __loading = false;
  private __error: VideoErrorDetail | null = null;
  private __duration = 0;
  private __buffered = 0;
  private __fullscreen = false;
  private __pseudoFullscreen = false;
  private __fast = false;
  private __idle = false;
  private __rateOpen = false;
  private __gesture: GestureKind | '' = '';
  private __seeking = false;
  private __pip = false;
  private __lastVolume = 1;
  private __pendingSeek: number | null = null;
  private __suppressClickUntil = 0;
  private __ignoreClickUntil = 0;
  private __menuDismissPress = false;
  private __idleTimer = 0;
  private __longPressTimer = 0;
  private __lastTap: { t: number; x: number; y: number } | null = null;
  private __mode: PointerMode = 'idle';
  private __pointer: PointerGesture | null = null;
  private __progressPointer: ProgressDrag | null = null;
  private __volDrag: VolDrag | null = null;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  /* ------------------------------ 只读状态 ------------------------------ */

  /** 当前是否处于暂停状态（只读） */
  get paused(): boolean {
    return this.__paused;
  }

  /** 当前是否已播放结束（只读） */
  get ended(): boolean {
    return this.__ended;
  }

  /** 视频总时长（秒；未知时为 0，只读） */
  get duration(): number {
    return this.__duration > 0 && Number.isFinite(this.__duration) ? this.__duration : 0;
  }

  /** 已缓冲到的最大时间点（秒，只读） */
  get buffered(): number {
    return this.__buffered;
  }

  /** 当前是否处于全屏（原生或伪全屏，只读） */
  get fullscreen(): boolean {
    return this.__fullscreen;
  }

  /** 当前是否处于长按加速中（只读） */
  get fast(): boolean {
    return this.__fast;
  }

  protected render(): TemplateResult {
    const label = this.label || '视频播放器';
    return html`<div class="stage" part="stage" tabindex="0" role="group" aria-label=${label}>
        <video class="video" part="video" playsinline preload="metadata" draggable="false"></video>
        <div class="surface" part="surface"></div>
        <div class="center" part="center" hidden><x-icon name="play" size="34px"></x-icon></div>
        <div class="spinner" part="spinner" hidden><x-spinner size="30px" label=""></x-spinner></div>
        <div class="hud" part="hud" hidden>
          <div class="hud-pill">
            <x-icon class="hud-icon" name="volume" size="18px"></x-icon>
            <div class="hud-body">
              <div class="hud-main"></div>
              <div class="hud-sub"></div>
              <div class="hud-meter"><i></i></div>
            </div>
          </div>
        </div>
        <div class="error" part="error" hidden>
          <x-icon name="alert-triangle" size="30px"></x-icon>
          <div class="error-msg">视频加载失败</div>
          <button type="button" class="retry">重新加载</button>
        </div>
        <div class="controls" part="controls">
          <div
            class="progress"
            part="progress"
            role="slider"
            tabindex="0"
            aria-label="播放进度"
            aria-valuemin="0"
            aria-valuemax="0"
            aria-valuenow="0"
          >
            <div class="progress-track">
              <div class="progress-buffered"></div>
              <div class="progress-played"></div>
              <div class="progress-thumb"></div>
            </div>
            <div class="progress-tip" hidden></div>
          </div>
          <div class="bar">
            <button type="button" class="icon-btn play-btn" part="play-button" aria-label="播放">
              <x-icon name="play" size="20px"></x-icon>
            </button>
            <div class="time"><span class="cur">0:00</span><span class="sep">/</span><span class="dur">0:00</span></div>
            <div class="spacer"></div>
            <div class="volume">
              <button type="button" class="icon-btn mute-btn" part="mute-button" aria-label="静音">
                <x-icon name="volume" size="20px"></x-icon>
              </button>
              <div
                class="vol-slider"
                part="volume-slider"
                role="slider"
                tabindex="0"
                aria-label="音量"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow="100"
              >
                <div class="vol-track">
                  <div class="vol-fill"></div>
                  <div class="vol-thumb"></div>
                </div>
              </div>
            </div>
            <button
              type="button"
              class="icon-btn rate-btn"
              part="rate-button"
              aria-label="播放速度"
              aria-haspopup="menu"
              aria-expanded="false"
            >
              1.0x
            </button>
            <button type="button" class="icon-btn pip-btn" part="pip-button" aria-label="画中画" hidden>
              <x-icon name="picture-in-picture" size="20px"></x-icon>
            </button>
            <button type="button" class="icon-btn fs-btn" part="fullscreen-button" aria-label="全屏">
              <x-icon name="fullscreen" size="20px"></x-icon>
            </button>
          </div>
        </div>
        <div class="rate-menu" part="rate-menu" role="menu" aria-label="播放速度" hidden>
          <button type="button" role="menuitemradio" aria-checked="false" data-rate="0.5">0.5x</button>
          <button type="button" role="menuitemradio" aria-checked="false" data-rate="0.75">0.75x</button>
          <button type="button" role="menuitemradio" aria-checked="true" data-rate="1">1.0x</button>
          <button type="button" role="menuitemradio" aria-checked="false" data-rate="1.25">1.25x</button>
          <button type="button" role="menuitemradio" aria-checked="false" data-rate="1.5">1.5x</button>
          <button type="button" role="menuitemradio" aria-checked="false" data-rate="2">2.0x</button>
        </div>
      </div>`;
  }

  protected firstUpdated(): void {
    const root = this.shadowRoot;
    if (!root) return;
    const q = <T extends Element>(sel: string): T | null => root.querySelector<T>(sel);

    const stage = q<HTMLElement>('.stage');
    const video = q<HTMLVideoElement>('.video');
    const surface = q<HTMLElement>('.surface');
    const center = q<HTMLElement>('.center');
    const spinner = q<HTMLElement>('.spinner');
    const hud = q<HTMLElement>('.hud');
    const errorEl = q<HTMLElement>('.error');
    const controls = q<HTMLElement>('.controls');
    const progress = q<HTMLElement>('.progress');
    const progressTrack = q<HTMLElement>('.progress-track');
    const volSlider = q<HTMLElement>('.vol-slider');
    const rateMenu = q<HTMLElement>('.rate-menu');

    this.__stage = stage;
    this.__video = video;
    this.__surface = surface;
    this.__center = center;
    this.__centerIcon = center?.querySelector('x-icon') ?? null;
    this.__spinner = spinner;
    this.__hud = hud;
    this.__hudIcon = hud?.querySelector('.hud-icon') ?? null;
    this.__hudMain = hud?.querySelector('.hud-main') ?? null;
    this.__hudSub = hud?.querySelector('.hud-sub') ?? null;
    this.__hudMeter = hud?.querySelector('.hud-meter') ?? null;
    this.__hudMeterFill = hud?.querySelector('.hud-meter i') ?? null;
    this.__errorEl = errorEl;
    this.__errorMsg = errorEl?.querySelector('.error-msg') ?? null;
    this.__retryBtn = errorEl?.querySelector<HTMLButtonElement>('.retry') ?? null;
    this.__progress = progress;
    this.__progressTrack = progressTrack;
    this.__progressBuffered = progress?.querySelector('.progress-buffered') ?? null;
    this.__progressPlayed = progress?.querySelector('.progress-played') ?? null;
    this.__progressThumb = progress?.querySelector('.progress-thumb') ?? null;
    this.__progressTip = progress?.querySelector('.progress-tip') ?? null;
    this.__curEl = controls?.querySelector('.cur') ?? null;
    this.__durEl = controls?.querySelector('.dur') ?? null;
    this.__playBtn = controls?.querySelector<HTMLButtonElement>('.play-btn') ?? null;
    this.__playIcon = this.__playBtn?.querySelector('x-icon') ?? null;
    this.__muteBtn = controls?.querySelector<HTMLButtonElement>('.mute-btn') ?? null;
    this.__muteIcon = this.__muteBtn?.querySelector('x-icon') ?? null;
    this.__volSlider = volSlider;
    this.__volTrack = volSlider?.querySelector('.vol-track') ?? null;
    this.__volFill = volSlider?.querySelector('.vol-fill') ?? null;
    this.__volThumb = volSlider?.querySelector('.vol-thumb') ?? null;
    this.__rateBtn = controls?.querySelector<HTMLButtonElement>('.rate-btn') ?? null;
    this.__pipBtn = controls?.querySelector<HTMLButtonElement>('.pip-btn') ?? null;
    this.__fsBtn = controls?.querySelector<HTMLButtonElement>('.fs-btn') ?? null;
    this.__fsIcon = this.__fsBtn?.querySelector('x-icon') ?? null;
    this.__rateMenu = rateMenu;
    this.__rateItems = rateMenu ? Array.from(rateMenu.querySelectorAll<HTMLButtonElement>('button[data-rate]')) : [];

    if (video) {
      video.addEventListener('loadedmetadata', this.__onLoadedMetadata);
      video.addEventListener('loadeddata', this.__onMediaReady);
      video.addEventListener('canplay', this.__onMediaReady);
      video.addEventListener('play', this.__onPlay);
      video.addEventListener('playing', this.__onPlaying);
      video.addEventListener('pause', this.__onPause);
      video.addEventListener('ended', this.__onEnded);
      video.addEventListener('waiting', this.__onWaiting);
      video.addEventListener('timeupdate', this.__onTimeUpdate);
      video.addEventListener('durationchange', this.__onDurationChange);
      video.addEventListener('progress', this.__onProgress);
      video.addEventListener('emptied', this.__onEmptied);
      video.addEventListener('seeked', this.__onSeeked);
      video.addEventListener('volumechange', this.__onNativeVolumeChange);
      video.addEventListener('error', this.__onMediaError);
      video.addEventListener('enterpictureinpicture', this.__onEnterPip);
      video.addEventListener('leavepictureinpicture', this.__onLeavePip);
    }

    if (surface) {
      surface.addEventListener('pointerdown', this.__onSurfacePointerDown);
      surface.addEventListener('click', this.__onSurfaceClick);
    }
    stage?.addEventListener('pointermove', this.__onStagePointerMove);
    controls?.addEventListener('pointerdown', this.__onControlsPointerDown, { passive: true });
    this.__playBtn?.addEventListener('click', this.__onPlayClick);
    this.__muteBtn?.addEventListener('click', this.__onMuteClick);
    this.__fsBtn?.addEventListener('click', this.__onFsClick);
    this.__pipBtn?.addEventListener('click', this.__onPipClick);
    this.__rateBtn?.addEventListener('click', this.__onRateBtnClick);
    this.__retryBtn?.addEventListener('click', this.__onRetryClick);
    rateMenu?.addEventListener('click', this.__onRateMenuClick);

    progress?.addEventListener('pointerdown', this.__onProgressDown);
    progress?.addEventListener('pointermove', this.__onProgressHover);
    progress?.addEventListener('pointerleave', this.__onProgressLeave);
    volSlider?.addEventListener('pointerdown', this.__onVolDown);

    this.addEventListener('keydown', this.__onHostKeyDown);
    window.addEventListener('pointermove', this.__onWindowPointerMove);
    window.addEventListener('pointerup', this.__onWindowPointerUp);
    window.addEventListener('pointercancel', this.__onWindowPointerCancel);
    window.addEventListener('blur', this.__onWindowBlur);
    window.addEventListener('keydown', this.__onWindowKeyDown);
    document.addEventListener('pointerdown', this.__onDocPointerDown, true);
    document.addEventListener('fullscreenchange', this.__onFullscreenChange);
    document.addEventListener('visibilitychange', this.__onVisibilityChange);

    this.__syncUI();
    // 首连时没有任何属性变更会触发 updated（基类不像 Lit 自动跑首轮），主动踢一轮把 src/音量等灌给 video
    this.requestUpdate();
  }

  protected override updated(): void {
    const v = this.__video;

    // 1. 宿主无障碍
    this.setAttribute('role', 'region');
    const label = this.label || '视频播放器';
    if (this.getAttribute('aria-label') !== label) this.setAttribute('aria-label', label);
    this.__stage?.setAttribute('aria-label', label);

    // 2. poster / autoplay / loop
    if (v) {
      if (this.poster) {
        if (v.getAttribute('poster') !== this.poster) v.setAttribute('poster', this.poster);
      } else if (v.hasAttribute('poster')) {
        v.removeAttribute('poster');
      }
      v.autoplay = !!this.autoplay;
      v.loop = !!this.loop;
    }

    // 3. 音量 / 静音（先于 src 灌入，autoplay + muted 首帧才不被浏览器拦截）
    const rawVol = Number(this.volume);
    const vol = Number.isFinite(rawVol) ? clamp01(rawVol) : 1;
    if (vol !== this.volume) this.volume = vol;
    const m = !!this.muted;
    if (v) {
      if (Math.abs(v.volume - vol) > 1e-4) v.volume = vol;
      if (v.muted !== m) v.muted = m;
    }
    if (vol > 0) this.__lastVolume = vol;

    // 4. 亮度
    const rawB = Number(this.brightness);
    const b = Number.isFinite(rawB) ? clampBrightness(rawB) : 1;
    if (b !== this.brightness) this.brightness = round3(b);
    this.__paintBrightness(b);

    // 5. 倍速
    const rawRate = Number(this.playbackRate);
    const rate = Number.isFinite(rawRate) && rawRate > 0 ? clampRate(rawRate) : 1;
    if (rate !== this.playbackRate) this.playbackRate = rate;
    this.__applyEffectiveRate();

    // 6. src
    let srcChanged = false;
    if (v) {
      const wantSrc = this.src || '';
      const curSrc = v.getAttribute('src') || '';
      if (wantSrc !== curSrc) {
        srcChanged = true;
        if (this.__pointer) this.__finishPrimaryPointer(true, null);
        if (this.__progressPointer) this.__finishProgressDrag(true);
        if (this.__volDrag) this.__finishVolDrag(true);
        if (this.__rateOpen) this.__closeRateMenu(false);
        this.__error = null;
        this.__ended = false;
        this.__paused = true;
        this.__fast = false;
        this.__loading = !!wantSrc;
        this.__duration = 0;
        this.__buffered = 0;
        this.__pendingSeek = null;
        this.__applyEffectiveRate();
        if (wantSrc) v.setAttribute('src', wantSrc);
        else v.removeAttribute('src');
        try {
          v.load();
        } catch {
          /* ignore */
        }
        this.style.removeProperty('--_v-aspect');
        if (this.currentTime !== 0) this.currentTime = 0;
        this.__paintProgress(0);
      }
    }

    // 7. currentTime（外部写入或内部跳转统一在此灌给 video；拖动中不覆盖）
    if (v && !srcChanged) {
      const rawT = Number(this.currentTime);
      const vDur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
      const max = vDur || this.duration;
      let t = Number.isFinite(rawT) ? Math.max(0, rawT) : 0;
      if (max > 0) t = Math.min(t, max);
      if (t !== this.currentTime) this.currentTime = round3(t);
      const dragging = !!this.__progressPointer || this.__mode === 'seek';
      if (!dragging) {
        if (v.readyState >= 1) {
          if (Math.abs(v.currentTime - t) > 0.05) {
            try {
              v.currentTime = t;
            } catch {
              /* ignore */
            }
          }
          this.__pendingSeek = null;
        } else if (t > 0) {
          this.__pendingSeek = t;
        }
      }
    }

    this.__syncRateUI();
    this.__syncUI();
  }

  override disconnectedCallback(): void {
    this.__cancelAllInteractions();
    window.removeEventListener('pointermove', this.__onWindowPointerMove);
    window.removeEventListener('pointerup', this.__onWindowPointerUp);
    window.removeEventListener('pointercancel', this.__onWindowPointerCancel);
    window.removeEventListener('blur', this.__onWindowBlur);
    window.removeEventListener('keydown', this.__onWindowKeyDown);
    document.removeEventListener('pointerdown', this.__onDocPointerDown, true);
    document.removeEventListener('fullscreenchange', this.__onFullscreenChange);
    document.removeEventListener('visibilitychange', this.__onVisibilityChange);
    this.removeEventListener('keydown', this.__onHostKeyDown);
    if (document.fullscreenElement === this) {
      try {
        const p = document.exitFullscreen();
        if (p && typeof p.then === 'function') void p.catch(() => {});
      } catch {
        /* ignore */
      }
    }
    this.__fullscreen = false;
    this.__pseudoFullscreen = false;
    this.removeAttribute('data-fullscreen');
    this.__pip = false;
    this.removeAttribute('data-pip');
    this.__setIdle(false);
    this.__video = null;
    super.disconnectedCallback();
  }

  /* ------------------------------ 公开方法 ------------------------------ */

  play(): Promise<void> {
    const v = this.__video;
    if (!v || !this.src) return Promise.resolve();
    if (v.ended || this.__ended) {
      this.__ended = false;
      try {
        v.currentTime = 0;
      } catch {
        /* ignore */
      }
      if (this.currentTime !== 0) this.currentTime = 0;
      this.__paintProgress(0);
    }
    try {
      const p = v.play();
      if (p && typeof p.then === 'function') {
        return p.then(
          () => undefined,
          () => undefined,
        );
      }
    } catch {
      /* ignore */
    }
    return Promise.resolve();
  }

  pause(): void {
    const v = this.__video;
    if (!v) return;
    try {
      v.pause();
    } catch {
      /* ignore */
    }
    this.__paused = true;
    this.__syncUI();
    this.__noteActivity();
  }

  togglePlay(): void {
    const v = this.__video;
    if (!v || !this.src) return;
    if (v.paused || v.ended || this.__ended) {
      void this.play();
    } else {
      this.pause();
    }
    this.__noteActivity();
  }

  seek(seconds: number): void {
    const t = Number(seconds);
    this.__seekTo(Number.isFinite(t) ? t : 0, 'api', true);
    this.__noteActivity();
  }

  seekBy(delta: number): void {
    const d = Number(delta);
    if (!Number.isFinite(d)) return;
    const cur = this.__video?.currentTime ?? (Number(this.currentTime) || 0);
    this.__seekTo(cur + d, 'api', true);
    this.__noteActivity();
  }

  toggleMute(): void {
    if (this.__mutedEffective()) {
      const restore = this.__lastVolume > 0 ? clamp01(this.__lastVolume) : 0.5;
      this.__applyVolume(restore, false, true);
    } else {
      this.__applyVolume(clamp01(Number(this.volume) || 0), true, true);
    }
  }

  override requestFullscreen(options?: FullscreenOptions): Promise<void> {
    if (this.__fullscreen) return Promise.resolve();
    const native = HTMLElement.prototype.requestFullscreen;
    if (typeof native === 'function') {
      try {
        const ret = native.call(this, options);
        if (ret && typeof ret.then === 'function') {
          return ret.then(
            () => {
              this.__setFullscreen(true, false);
            },
            () => {
              this.__enterPseudoFullscreen();
            },
          );
        }
        this.__setFullscreen(true, false);
        return Promise.resolve();
      } catch {
        this.__enterPseudoFullscreen();
        return Promise.resolve();
      }
    }
    this.__enterPseudoFullscreen();
    return Promise.resolve();
  }

  exitFullscreen(): void {
    if (this.__pseudoFullscreen) {
      this.__setFullscreen(false, false);
      return;
    }
    if (!this.__fullscreen) return;
    if (document.fullscreenElement === this && typeof document.exitFullscreen === 'function') {
      try {
        const p = document.exitFullscreen();
        if (p && typeof p.then === 'function') void p.catch(() => {});
      } catch {
        /* ignore */
      }
    }
    this.__setFullscreen(false, false);
  }

  toggleFullscreen(): void {
    if (this.__fullscreen) this.exitFullscreen();
    else void this.requestFullscreen();
  }

  togglePictureInPicture(): void {
    const v = this.__video;
    if (!v || !this.__pipSupported()) return;
    const doc = document as Document & { pictureInPictureElement?: Element | null; exitPictureInPicture?: () => Promise<void> };
    if (doc.pictureInPictureElement === v) {
      try {
        const p = doc.exitPictureInPicture?.();
        if (p && typeof p.then === 'function') void p.catch(() => {});
      } catch {
        /* ignore */
      }
      return;
    }
    if (v.readyState < 1) return;
    const media = v as HTMLVideoElement & { requestPictureInPicture?: () => Promise<unknown> };
    try {
      const p = media.requestPictureInPicture?.();
      if (p && typeof p.then === 'function') void p.catch(() => {});
    } catch {
      /* ignore */
    }
  }

 /* ------------------------------ 媒体事件 ------------------------------ */

  private __timeDetail(): VideoTimeDetail {
    const v = this.__video;
    return {
      currentTime: round3(v ? v.currentTime : Number(this.currentTime) || 0),
      duration: this.duration,
    };
  }

  private __onLoadedMetadata = (): void => {
    const v = this.__video;
    if (!v) return;
    this.__loading = false;
    const raw = v.duration;
    const dur = Number.isFinite(raw) && raw > 0 ? raw : 0;
    if (this.__duration !== dur) this.__duration = dur;
    if (v.videoWidth > 0 && v.videoHeight > 0) {
      this.style.setProperty('--_v-aspect', `${v.videoWidth} / ${v.videoHeight}`);
    }
    if (this.__pendingSeek != null) {
      const t = dur > 0 ? clamp(this.__pendingSeek, 0, dur) : Math.max(0, this.__pendingSeek);
      this.__pendingSeek = null;
      if (Math.abs(v.currentTime - t) > 0.005) {
        try {
          v.currentTime = t;
        } catch {
          /* ignore */
        }
      }
      if (Math.abs((Number(this.currentTime) || 0) - t) > 1e-4) this.currentTime = round3(t);
    }
    this.__refreshBuffered();
    this.__syncUI();
    this.__armIdle();
  };

  private __onMediaReady = (): void => {
    if (this.__error) return;
    if (this.__loading) {
      this.__loading = false;
      this.__syncUI();
    }
    this.__armIdle();
  };

  private __onPlay = (): void => {
    this.__paused = false;
    this.__ended = false;
    this.__syncUI();
    this.__emit('x-play', this.__timeDetail());
    this.__armIdle();
  };

  private __onPlaying = (): void => {
    if (this.__loading) {
      this.__loading = false;
      this.__syncUI();
    }
    this.__armIdle();
  };

  private __onPause = (): void => {
    const v = this.__video;
    const wasFast = this.__mode === 'fast' || this.__fast;
    this.__paused = true;
    const dur = this.duration;
    const atEnd = !!v && (v.ended || this.__ended || (dur > 0 && v.currentTime >= dur - 0.05));
    const ready = !!v && v.readyState >= 1;
    this.__syncUI();
    if (this.src && !this.__error && !atEnd && (!this.__loading || ready)) {
      this.__emit('x-pause', this.__timeDetail());
    }
    if (wasFast) this.__finishPrimaryPointer(false, null);
    this.__setIdle(false);
    this.__armIdle();
  };

  private __onEnded = (): void => {
    const wasFast = this.__mode === 'fast' || this.__fast;
    this.__paused = true;
    this.__ended = true;
    this.__fast = false;
    this.__applyEffectiveRate();
    if (wasFast) this.__finishPrimaryPointer(false, null);
    this.__syncUI();
    this.__emit('x-ended', this.__timeDetail());
    this.__setIdle(false);
    this.__armIdle();
  };

  private __onWaiting = (): void => {
    if (!this.__video || !this.src || this.__error) return;
    if (!this.__loading) {
      this.__loading = true;
      this.__syncUI();
    }
  };

  private __onTimeUpdate = (): void => {
    const v = this.__video;
    if (!v) return;
    if (this.__progressPointer || this.__mode === 'seek') {
      this.__syncUI();
      return;
    }
    const t = v.currentTime;
    if (Math.abs((Number(this.currentTime) || 0) - t) > 1e-4) this.currentTime = round3(t);
    this.__paintProgress(t);
    this.__emit('x-timeupdate', this.__timeDetail());
  };

  private __onDurationChange = (): void => {
    const v = this.__video;
    if (!v) return;
    const raw = v.duration;
    this.__duration = Number.isFinite(raw) && raw > 0 ? raw : 0;
    this.__refreshBuffered();
    this.__syncUI();
    this.__armIdle();
  };

  private __onProgress = (): void => {
    this.__refreshBuffered();
    if (!this.__progressPointer && this.__mode !== 'seek') {
      const v = this.__video;
      this.__paintProgress(v ? v.currentTime : Number(this.currentTime) || 0);
    }
  };

  private __onEmptied = (): void => {
    this.__duration = 0;
    this.__buffered = 0;
    this.__syncUI();
  };

  private __onSeeked = (): void => {
    if (this.__progressPointer || this.__mode === 'seek') return;
    const v = this.__video;
    if (!v) return;
    const t = v.currentTime;
    if (Math.abs((Number(this.currentTime) || 0) - t) > 1e-4) this.currentTime = round3(t);
    this.__refreshBuffered();
    this.__paintProgress(t);
  };

  private __onNativeVolumeChange = (): void => {
    const v = this.__video;
    if (!v) return;
    const vp = Number(this.volume) || 0;
    const mp = !!this.muted;
    if (!(Math.abs(v.volume - vp) < 1e-3 && v.muted === mp)) {
      if (Math.abs(v.volume - vp) > 1e-3) this.volume = round3(clamp01(v.volume));
      if (v.muted !== mp) this.muted = v.muted;
      if (!v.muted && v.volume > 0) this.__lastVolume = round3(clamp01(v.volume));
      this.__syncUI();
      this.__emit('x-volumechange', {
        volume: round3(clamp01(v.volume)),
        muted: this.__mutedEffective(),
      });
    } else {
      if (!v.muted && v.volume > 0) this.__lastVolume = round3(clamp01(v.volume));
      this.__syncUI();
    }
  };

  private __onMediaError = (): void => {
    const v = this.__video;
    if (!v || !this.src) return;
    if (this.__pointer) this.__finishPrimaryPointer(true, null);
    if (this.__progressPointer) this.__finishProgressDrag(true);
    if (this.__volDrag) this.__finishVolDrag(true);
    const code = v.error?.code ?? 0;
    const message = ERROR_MESSAGES[code] ?? '视频加载失败';
    this.__fast = false;
    this.__applyEffectiveRate();
    this.__error = { code, message };
    this.__loading = false;
    this.__paused = true;
    this.__ended = false;
    this.__hideHud();
    this.__setGesture('');
    this.__syncUI();
    this.__emit('x-error', { code, message });
    this.__armIdle();
  };

  private __onEnterPip = (): void => {
    this.__pip = true;
    this.__syncUI();
  };

  private __onLeavePip = (): void => {
    this.__pip = false;
    this.__syncUI();
  };

  private __onFullscreenChange = (): void => {
    if (document.fullscreenElement === this) {
      this.__setFullscreen(true, false);
      return;
    }
    if (this.__pseudoFullscreen) return;
    if (this.__fullscreen) this.__setFullscreen(false, false);
  };

  private __onVisibilityChange = (): void => {
    if (!document.hidden) this.__noteActivity();
  };

  /* ------------------------------ 画面手势 ------------------------------ */

  private __canFast(): boolean {
    const v = this.__video;
    if (!v || v.paused || v.ended || this.__error || !this.src) return false;
    const fr = Number(this.fastRate);
    return Number.isFinite(fr) && fr > 1;
  }

  private __baseRate(): number {
    const r = Number(this.playbackRate);
    return Number.isFinite(r) && r > 0 ? clampRate(r) : 1;
  }

  private __fastMultiplier(): number {
    const fr = Number(this.fastRate);
    return Number.isFinite(fr) && fr > 1 ? clamp(fr, 1, RATE_MAX) : 1;
  }

  private __effectiveRate(): number {
    const base = this.__baseRate();
    return this.__fast ? clampRate(base * this.__fastMultiplier()) : base;
  }

  private __applyEffectiveRate(): void {
    const v = this.__video;
    if (!v) return;
    const want = this.__effectiveRate();
    if (Math.abs(v.playbackRate - want) > 1e-4) {
      try {
        v.playbackRate = want;
      } catch {
        /* ignore */
      }
    }
  }

  private __onSurfacePointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.__pointer) return;
    if (this.__menuDismissPress) {
      this.__menuDismissPress = false;
      return;
    }
    if (this.__error) return;
    const surface = this.__surface;
    if (!surface) return;
    this.__suppressClickUntil = 0;
    const type: PointerGesture['type'] = e.pointerType === 'touch' ? 'touch' : e.pointerType === 'pen' ? 'pen' : 'mouse';
    const v = this.__video;
    const baseTime = v ? v.currentTime : Number(this.currentTime) || 0;
    const baseVolume = clamp01(Number(this.volume) || 0);
    const baseMuted = !!this.muted;
    const baseBrightness = clampBrightness(Number.isFinite(Number(this.brightness)) ? Number(this.brightness) : 1);
    const g: PointerGesture = {
      id: e.pointerId,
      type,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      downAt: Date.now(),
      rect: surface.getBoundingClientRect(),
      baseTime,
      baseVolume,
      baseMuted,
      baseBrightness,
      targetTime: baseTime,
      targetVolume: baseMuted ? 0 : baseVolume,
      targetBrightness: baseBrightness,
      moved: false,
      locked: null,
    };
    this.__pointer = g;
    this.__mode = 'pressing';
    this.__setIdle(false);
    try {
      surface.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    this.__clearLongPress();
    this.__longPressTimer = window.setTimeout(() => {
      this.__longPressTimer = 0;
      if (this.__pointer !== g || this.__mode !== 'pressing') return;
      if (!this.__canFast()) return;
      this.__enterFast();
    }, LONG_PRESS_MS);
  };

  private __enterFast(): void {
    this.__mode = 'fast';
    this.__fast = true;
    this.__applyEffectiveRate();
    this.__setGesture('fast');
    this.__showHud({
      icon: 'chevrons-right',
      main: `${formatRate(this.__effectiveRate())} 快进中`,
      sub: '松开恢复',
      meter: null,
    });
    this.__setIdle(false);
    this.__syncUI();
  }

  private __updateGesture(g: PointerGesture, e: PointerEvent): void {
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    g.lastX = e.clientX;
    g.lastY = e.clientY;
    if (this.__mode === 'fast') return;
    if (this.__mode === 'pressing') {
      if (g.type === 'mouse') {
        if (Math.hypot(dx, dy) > 4) {
          g.moved = true;
          this.__clearLongPress();
        }
        return;
      }
      if (Math.hypot(dx, dy) < GESTURE_START_PX) return;
      this.__clearLongPress();
      g.moved = true;
      if (Math.abs(dx) >= Math.abs(dy) && this.duration > 0) {
        g.locked = 'seek';
        this.__mode = 'seek';
        this.__setSeeking(true);
        this.__updateSeekGesture(g);
      } else {
        const mid = g.rect.left + g.rect.width / 2;
        g.locked = g.startX < mid ? 'volume' : 'brightness';
        this.__mode = g.locked;
        if (g.locked === 'volume') this.__updateVolumeGesture(g);
        else this.__updateBrightnessGesture(g);
      }
      return;
    }
    if (this.__mode === 'seek') this.__updateSeekGesture(g);
    else if (this.__mode === 'volume') this.__updateVolumeGesture(g);
    else if (this.__mode === 'brightness') this.__updateBrightnessGesture(g);
  }

  private __updateSeekGesture(g: PointerGesture): void {
    const dur = this.duration;
    if (dur <= 0) return;
    const width = Math.max(1, g.rect.width);
    const delta = ((g.lastX - g.startX) / width) * dur;
    const target = clamp(g.baseTime + delta, 0, dur);
    g.targetTime = target;
    const v = this.__video;
    if (v && Math.abs(v.currentTime - target) > 0.02) {
      try {
        v.currentTime = target;
      } catch {
        /* ignore */
      }
    }
    if (Math.abs((Number(this.currentTime) || 0) - target) > 1e-4) this.currentTime = round3(target);
    if (this.__ended && target < dur - 0.05) this.__ended = false;
    this.__paintProgress(target);
    const diff = Math.round(target - g.baseTime);
    const sign = diff > 0 ? '+' : diff < 0 ? '-' : '';
    this.__setGesture('seek');
    this.__showHud({
      icon: null,
      main: diff === 0 ? '0s' : `${sign}${Math.abs(diff)}s`,
      sub: `${formatTime(target)} / ${formatTime(dur)}`,
      meter: null,
    });
  }

  private __updateVolumeGesture(g: PointerGesture): void {
    const height = Math.max(1, g.rect.height);
    const delta = -((g.lastY - g.startY) / height);
    const start = g.baseMuted ? 0 : g.baseVolume;
    const vol = clamp01(start + delta);
    g.targetVolume = vol;
    this.__applyVolume(vol, vol <= 0, false);
    this.__setGesture('volume');
    const pct = Math.round(vol * 100);
    this.__showHud({
      icon: pct <= 0 ? 'volume-off' : 'volume',
      main: pct <= 0 ? '已静音' : `音量 ${pct}%`,
      sub: '',
      meter: vol,
    });
  }

  private __updateBrightnessGesture(g: PointerGesture): void {
    const height = Math.max(1, g.rect.height);
    const delta = -((g.lastY - g.startY) / height);
    const b = clampBrightness(g.baseBrightness + delta);
    g.targetBrightness = b;
    this.__applyBrightness(b);
    this.__setGesture('brightness');
    this.__showHud({
      icon: 'sun',
      main: `亮度 ${Math.round(b * 100)}%`,
      sub: '',
      meter: (b - BRIGHTNESS_MIN) / (1 - BRIGHTNESS_MIN),
    });
  }

  private __handleTouchTap(x: number, y: number): void {
    const now = Date.now();
    const last = this.__lastTap;
    if (last && now - last.t <= DOUBLE_TAP_MS && Math.hypot(x - last.x, y - last.y) <= DOUBLE_TAP_DIST) {
      this.__lastTap = null;
      this.togglePlay();
      this.toggleFullscreen();
    } else {
      this.__lastTap = { t: now, x, y };
      this.togglePlay();
    }
    this.__noteActivity();
  }

  private __onSurfaceClick = (e: MouseEvent): void => {
    if (Date.now() <= this.__suppressClickUntil) {
      this.__suppressClickUntil = 0;
      return;
    }
    if (Date.now() <= this.__ignoreClickUntil) {
      this.__ignoreClickUntil = 0;
      return;
    }
    const detail = e.detail === 0 ? 1 : e.detail;
    if (detail === 1) {
      this.togglePlay();
      this.__noteActivity();
    } else if (detail === 2) {
      this.togglePlay();
      this.toggleFullscreen();
      this.__noteActivity();
    }
  };

  private __finishPrimaryPointer(cancel: boolean, e: PointerEvent | null): void {
    const g = this.__pointer;
    if (!g) return;
    this.__clearLongPress();
    const mode = this.__mode;
    this.__pointer = null;
    this.__mode = 'idle';
    try {
      this.__surface?.releasePointerCapture(g.id);
    } catch {
      /* ignore */
    }
    if (mode === 'fast') {
      this.__fast = false;
      this.__applyEffectiveRate();
      this.__setGesture('');
      this.__hideHud();
      this.__suppressClickUntil = Date.now() + 400;
      if (g.type !== 'mouse') this.__ignoreClickUntil = Date.now() + 600;
      this.__syncUI();
      this.__armIdle();
      return;
    }
    if (mode === 'pressing') {
      if (g.type !== 'mouse' && !cancel) {
        const x = e?.clientX ?? g.lastX;
        const y = e?.clientY ?? g.lastY;
        this.__handleTouchTap(x, y);
      }
      if (g.type !== 'mouse') this.__ignoreClickUntil = Date.now() + 600;
      this.__armIdle();
      return;
    }
    if (mode === 'seek' || mode === 'volume' || mode === 'brightness') {
      if (mode === 'seek') {
        this.__setSeeking(false);
        if (cancel) {
          const dur = this.duration;
          const base = dur > 0 ? clamp(g.baseTime, 0, dur) : Math.max(0, g.baseTime);
          const v = this.__video;
          if (v) {
            try {
              v.currentTime = base;
            } catch {
              /* ignore */
            }
          }
          if (Math.abs((Number(this.currentTime) || 0) - base) > 1e-4) this.currentTime = round3(base);
          this.__paintProgress(base);
        } else if (Math.abs(g.targetTime - g.baseTime) > 0.01) {
          this.__emit('x-seek', {
            currentTime: round3(g.targetTime),
            duration: this.duration,
            source: 'gesture',
          });
        }
      } else if (mode === 'volume') {
        if (cancel) {
          this.__applyVolume(g.baseVolume, g.baseMuted, false);
        } else {
          const startEff = g.baseMuted ? 0 : g.baseVolume;
          const startMuted = g.baseMuted || startEff <= 0;
          const endMuted = g.targetVolume <= 0;
          const changed = Math.abs(g.targetVolume - startEff) > 0.001 || endMuted !== startMuted;
          if (changed) {
            this.__emit('x-volumechange', {
              volume: round3(clamp01(Number(this.volume) || 0)),
              muted: this.__mutedEffective(),
            });
          }
        }
      } else if (cancel) {
        this.__applyBrightness(g.baseBrightness);
      }
      this.__setGesture('');
      this.__hideHud();
      this.__suppressClickUntil = Date.now() + 400;
      if (g.type !== 'mouse') this.__ignoreClickUntil = Date.now() + 600;
      this.__syncUI();
      this.__armIdle();
      return;
    }
    this.__armIdle();
  }

  /* ------------------------------ 全局指针与键盘兜底 ------------------------------ */

  private __onWindowPointerMove = (e: PointerEvent): void => {
    if (this.__progressPointer && e.pointerId === this.__progressPointer.id) {
      this.__updateProgressDrag(e);
      return;
    }
    if (this.__volDrag && e.pointerId === this.__volDrag.id) {
      this.__updateVolDrag(e);
      return;
    }
    const g = this.__pointer;
    if (!g || e.pointerId !== g.id) return;
    this.__updateGesture(g, e);
  };

  private __onWindowPointerUp = (e: PointerEvent): void => {
    if (this.__progressPointer && e.pointerId === this.__progressPointer.id) {
      this.__finishProgressDrag(false);
      return;
    }
    if (this.__volDrag && e.pointerId === this.__volDrag.id) {
      this.__finishVolDrag(false);
      return;
    }
    if (this.__pointer && e.pointerId === this.__pointer.id) this.__finishPrimaryPointer(false, e);
  };

  private __onWindowPointerCancel = (e: PointerEvent): void => {
    if (this.__progressPointer && e.pointerId === this.__progressPointer.id) {
      this.__finishProgressDrag(true);
      return;
    }
    if (this.__volDrag && e.pointerId === this.__volDrag.id) {
      this.__finishVolDrag(true);
      return;
    }
    if (this.__pointer && e.pointerId === this.__pointer.id) this.__finishPrimaryPointer(true, null);
  };

  private __onWindowBlur = (): void => {
    this.__finishProgressDrag(true);
    this.__finishVolDrag(true);
    this.__finishPrimaryPointer(true, null);
  };

  private __onStagePointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    if (this.__mode !== 'idle' || this.__pointer || this.__progressPointer || this.__volDrag) return;
    this.__noteActivity();
  };

  private __onControlsPointerDown = (): void => {
    this.__noteActivity();
  };

  /* ------------------------------ 进度条 ------------------------------ */

  private __progressRatio(clientX: number, rect?: DOMRect): number {
    const el = this.__progressTrack ?? this.__progress;
    const r = rect ?? el?.getBoundingClientRect();
    if (!r || r.width <= 0) return 0;
    return clamp01((clientX - r.left) / r.width);
  }

  private __onProgressDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.duration <= 0) return;
    e.preventDefault();
    e.stopPropagation();
    this.__noteActivity();
    if (this.__rateOpen) this.__closeRateMenu(false);
    const el = this.__progress;
    const track = this.__progressTrack ?? el;
    if (!el || !track) return;
    el.focus({ preventScroll: true });
    const v = this.__video;
    const base = v ? v.currentTime : Number(this.currentTime) || 0;
    this.__progressPointer = {
      id: e.pointerId,
      rect: track.getBoundingClientRect(),
      baseTime: base,
      targetTime: base,
    };
    el.classList.add('dragging');
    this.__setSeeking(true);
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    this.__updateProgressDrag(e);
  };

  private __updateProgressDrag(e: PointerEvent): void {
    const p = this.__progressPointer;
    if (!p) return;
    const dur = this.duration;
    const ratio = this.__progressRatio(e.clientX, p.rect);
    const target = dur > 0 ? clamp(ratio * dur, 0, dur) : 0;
    p.targetTime = target;
    const v = this.__video;
    if (v && Math.abs(v.currentTime - target) > 0.02) {
      try {
        v.currentTime = target;
      } catch {
        /* ignore */
      }
    }
    if (Math.abs((Number(this.currentTime) || 0) - target) > 1e-4) this.currentTime = round3(target);
    if (this.__ended && dur > 0 && target < dur - 0.05) this.__ended = false;
    this.__paintProgress(target);
    this.__showProgressTip(target, ratio);
  }

  private __finishProgressDrag(cancel: boolean): void {
    const p = this.__progressPointer;
    if (!p) return;
    this.__progressPointer = null;
    const el = this.__progress;
    el?.classList.remove('dragging');
    try {
      el?.releasePointerCapture(p.id);
    } catch {
      /* ignore */
    }
    this.__hideProgressTip();
    this.__setSeeking(false);
    const dur = this.duration;
    if (cancel) {
      const base = dur > 0 ? clamp(p.baseTime, 0, dur) : Math.max(0, p.baseTime);
      const v = this.__video;
      if (v) {
        try {
          v.currentTime = base;
        } catch {
          /* ignore */
        }
      }
      if (Math.abs((Number(this.currentTime) || 0) - base) > 1e-4) this.currentTime = round3(base);
      this.__paintProgress(base);
      this.__syncUI();
    } else if (Math.abs(p.targetTime - p.baseTime) > 0.01) {
      this.__emit('x-seek', {
        currentTime: round3(p.targetTime),
        duration: dur,
        source: 'progress',
      });
    }
    this.__armIdle();
  }

  private __onProgressHover = (e: PointerEvent): void => {
    if (this.__progressPointer || this.__mode !== 'idle') return;
    const dur = this.duration;
    if (dur <= 0) {
      this.__hideProgressTip();
      return;
    }
    const ratio = this.__progressRatio(e.clientX);
    this.__showProgressTip(ratio * dur, ratio);
  };

  private __onProgressLeave = (): void => {
    if (!this.__progressPointer) this.__hideProgressTip();
  };

  private __showProgressTip(time: number, ratio: number): void {
    const tip = this.__progressTip;
    if (!tip) return;
    tip.textContent = formatTime(time);
    tip.style.left = `${clamp(ratio * 100, 6, 94)}%`;
    tip.hidden = false;
  }

  private __hideProgressTip(): void {
    if (this.__progressTip) this.__progressTip.hidden = true;
  }

  /* ------------------------------ 音量滑块 ------------------------------ */

  private __onVolDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    this.__noteActivity();
    if (this.__rateOpen) this.__closeRateMenu(false);
    const el = this.__volSlider;
    const track = this.__volTrack ?? el;
    if (!el || !track) return;
    el.focus({ preventScroll: true });
    this.__volDrag = {
      id: e.pointerId,
      rect: track.getBoundingClientRect(),
      volume: clamp01(Number(this.volume) || 0),
      muted: !!this.muted,
      changed: false,
    };
    el.classList.add('dragging');
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    this.__updateVolDrag(e);
  };

  private __updateVolDrag(e: PointerEvent): void {
    const d = this.__volDrag;
    if (!d) return;
    const ratio = d.rect.width > 0 ? clamp01((e.clientX - d.rect.left) / d.rect.width) : 0;
    const vol = Math.round(ratio * 1000) / 1000;
    const muted = vol <= 0;
    this.__applyVolume(vol, muted, false);
    const start = d.muted ? 0 : d.volume;
    d.changed = Math.abs(vol - start) > 0.001 || muted !== (d.muted || start <= 0);
  }

  private __finishVolDrag(cancel: boolean): void {
    const d = this.__volDrag;
    if (!d) return;
    this.__volDrag = null;
    const el = this.__volSlider;
    el?.classList.remove('dragging');
    try {
      el?.releasePointerCapture(d.id);
    } catch {
      /* ignore */
    }
    if (cancel) {
      this.__applyVolume(d.volume, d.muted, false);
    } else if (d.changed) {
      this.__emit('x-volumechange', {
        volume: round3(clamp01(Number(this.volume) || 0)),
        muted: this.__mutedEffective(),
      });
    }
    this.__syncUI();
    this.__armIdle();
  }

  /* ------------------------------ 控制条按钮与倍速菜单 ------------------------------ */

  private __onPlayClick = (): void => {
    this.__noteActivity();
    this.togglePlay();
  };

  private __onMuteClick = (): void => {
    this.__noteActivity();
    this.toggleMute();
  };

  private __onFsClick = (): void => {
    this.__noteActivity();
    this.toggleFullscreen();
  };

  private __onPipClick = (): void => {
    this.__noteActivity();
    this.togglePictureInPicture();
  };

  private __onRetryClick = (e: MouseEvent): void => {
    e.stopPropagation();
    this.__noteActivity();
    this.__retry();
  };

  private __retry(): void {
    const v = this.__video;
    if (!v || !this.src) return;
    this.__error = null;
    this.__ended = false;
    this.__paused = true;
    this.__loading = true;
    this.__pendingSeek = null;
    if (this.currentTime !== 0) this.currentTime = 0;
    this.__syncUI();
    try {
      v.load();
    } catch {
      /* ignore */
    }
    this.__armIdle();
  }

  private __onRateBtnClick = (e: MouseEvent): void => {
    e.stopPropagation();
    this.__noteActivity();
    if (this.__rateOpen) this.__closeRateMenu(false);
    else this.__openRateMenu(e.detail === 0);
  };

  private __openRateMenu(focusCurrent: boolean): void {
    const menu = this.__rateMenu;
    if (!menu) return;
    this.__rateOpen = true;
    menu.hidden = false;
    this.__rateBtn?.setAttribute('aria-expanded', 'true');
    this.__clearIdleTimer();
    this.__setIdle(false);
    this.__syncRateUI();
    if (focusCurrent) {
      const current = menu.querySelector<HTMLButtonElement>('button[data-rate][aria-checked="true"]');
      current?.focus({ preventScroll: true });
    }
  }

  private __closeRateMenu(focusBtn: boolean): void {
    if (!this.__rateOpen) return;
    this.__rateOpen = false;
    if (this.__rateMenu) this.__rateMenu.hidden = true;
    this.__rateBtn?.setAttribute('aria-expanded', 'false');
    if (focusBtn) this.__rateBtn?.focus({ preventScroll: true });
    this.__armIdle();
  }

  private __onRateMenuClick = (e: MouseEvent): void => {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    let btn: HTMLButtonElement | null = null;
    for (const n of path) {
      if (n instanceof HTMLButtonElement && n.dataset.rate != null) {
        btn = n;
        break;
      }
    }
    if (!btn) return;
    const rate = Number(btn.dataset.rate);
    if (!Number.isFinite(rate) || rate <= 0) return;
    this.playbackRate = rate;
    this.__applyEffectiveRate();
    this.__syncRateUI();
    this.__closeRateMenu(true);
    this.__noteActivity();
    this.__emit('x-ratechange', { playbackRate: rate });
  };

 /* ------------------------------ 键盘 ------------------------------ */

  private __onHostKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    const key = e.key;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const root = this.shadowRoot;
    const menu = this.__rateMenu;
    const inMenu = !!menu && path.includes(menu);
    const inVol = !!this.__volSlider && path.includes(this.__volSlider);
    const inButton = path.some((n) => n instanceof HTMLElement && n.tagName === 'BUTTON');

    if (this.__rateOpen) {
      if (key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.__closeRateMenu(true);
        return;
      }
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        e.preventDefault();
        const items = this.__rateItems;
        if (items.length) {
          const active = root?.activeElement as HTMLElement | null;
          let idx = active ? items.indexOf(active as HTMLButtonElement) : -1;
          if (idx < 0) {
            const base = this.__baseRate();
            idx = items.findIndex((b) => Math.abs(Number(b.dataset.rate) - base) < 1e-6);
            if (idx < 0) idx = 0;
          } else {
            idx = (idx + (key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
          }
          items[idx].focus({ preventScroll: true });
        }
        this.__noteActivity();
        return;
      }
      if (inMenu && (key === ' ' || key === 'Enter')) return;
    }

    if (key === ' ' || key === 'Spacebar') {
      if (inButton) return;
      e.preventDefault();
      this.togglePlay();
      this.__noteActivity();
      return;
    }
    if (key === 'k' || key === 'K') {
      e.preventDefault();
      this.togglePlay();
      this.__noteActivity();
      return;
    }
    if (key === 'Escape') {
      let acted = false;
      if (this.__progressPointer) {
        this.__finishProgressDrag(true);
        acted = true;
      } else if (this.__volDrag) {
        this.__finishVolDrag(true);
        acted = true;
      } else if (this.__pointer) {
        this.__finishPrimaryPointer(true, null);
        acted = true;
      } else if (this.__pseudoFullscreen || this.__fullscreen) {
        this.exitFullscreen();
        acted = true;
      }
      if (acted) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
    if (key === 'ArrowLeft' || key === 'j' || key === 'J') {
      if (inVol && key === 'ArrowLeft') this.__stepVolume(-VOLUME_STEP);
      else this.__stepSeek(-SEEK_STEP);
      e.preventDefault();
      this.__noteActivity();
      return;
    }
    if (key === 'ArrowRight' || key === 'l' || key === 'L') {
      if (inVol && key === 'ArrowRight') this.__stepVolume(VOLUME_STEP);
      else this.__stepSeek(SEEK_STEP);
      e.preventDefault();
      this.__noteActivity();
      return;
    }
    if (key === 'ArrowUp') {
      this.__stepVolume(VOLUME_STEP);
      e.preventDefault();
      this.__noteActivity();
      return;
    }
    if (key === 'ArrowDown') {
      this.__stepVolume(-VOLUME_STEP);
      e.preventDefault();
      this.__noteActivity();
      return;
    }
    if (key === 'm' || key === 'M') {
      this.toggleMute();
      e.preventDefault();
      this.__noteActivity();
      return;
    }
    if (key === 'f' || key === 'F') {
      this.toggleFullscreen();
      e.preventDefault();
      this.__noteActivity();
      return;
    }
    if (key === 'Home') {
      this.__seekTo(0, 'keyboard', true);
      e.preventDefault();
      this.__noteActivity();
      return;
    }
    if (key === 'End') {
      if (this.duration > 0) this.__seekTo(this.duration, 'keyboard', true);
      e.preventDefault();
      this.__noteActivity();
    }
  };

  private __onWindowKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.key !== 'Escape') return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    if (path.includes(this)) return;
    let acted = false;
    if (this.__progressPointer) {
      this.__finishProgressDrag(true);
      acted = true;
    } else if (this.__volDrag) {
      this.__finishVolDrag(true);
      acted = true;
    } else if (this.__pointer) {
      this.__finishPrimaryPointer(true, null);
      acted = true;
    } else if (this.__pseudoFullscreen || this.__fullscreen) {
      this.exitFullscreen();
      acted = true;
    }
    if (acted) e.preventDefault();
  };

  private __onDocPointerDown = (e: PointerEvent): void => {
    if (!this.__rateOpen) return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const menu = this.__rateMenu;
    const btn = this.__rateBtn;
    if ((menu && path.includes(menu)) || (btn && path.includes(btn))) return;
    const includesSurface = !!this.__surface && path.includes(this.__surface);
    this.__closeRateMenu(false);
    this.__suppressClickUntil = Date.now() + 400;
    this.__menuDismissPress = includesSurface;
  };

  /* ------------------------------ 全屏 / 画中画 ------------------------------ */

  private __setFullscreen(active: boolean, pseudo: boolean): void {
    const nextPseudo = active && pseudo;
    if (this.__fullscreen === active && this.__pseudoFullscreen === nextPseudo) return;
    this.__fullscreen = active;
    this.__pseudoFullscreen = nextPseudo;
    if (active) this.setAttribute('data-fullscreen', nextPseudo ? 'pseudo' : '');
    else this.removeAttribute('data-fullscreen');
    this.__setIdle(false);
    this.__syncUI();
    this.__emit('x-fullscreenchange', { fullscreen: active });
    this.__armIdle();
  }

  private __enterPseudoFullscreen(): void {
    this.__setFullscreen(true, true);
  }

  private __pipSupported(): boolean {
    if (typeof document === 'undefined' || typeof HTMLVideoElement === 'undefined') return false;
    const d = document as Document & { pictureInPictureEnabled?: boolean };
    return !!d.pictureInPictureEnabled && 'requestPictureInPicture' in HTMLVideoElement.prototype;
  }

  /* ------------------------------ 状态与界面同步 ------------------------------ */

  private __mutedEffective(): boolean {
    return !!this.muted || clamp01(Number(this.volume) || 0) <= 0;
  }

  private __applyVolume(v: number, muted: boolean, emit: boolean): void {
    const vol = clamp01(Number.isFinite(v) ? v : 0);
    const m = !!muted;
    if (Math.abs((Number(this.volume) || 0) - vol) > 1e-4) this.volume = round3(vol);
    if (!!this.muted !== m) this.muted = m;
    const vd = this.__video;
    if (vd) {
      if (Math.abs(vd.volume - vol) > 1e-4) vd.volume = vol;
      if (vd.muted !== m) vd.muted = m;
    }
    if (!m && vol > 0) this.__lastVolume = round3(vol);
    this.__syncUI();
    if (emit) {
      this.__emit('x-volumechange', {
        volume: round3(vol),
        muted: this.__mutedEffective(),
      });
    }
  }

  private __stepVolume(delta: number): void {
    const eff = this.__mutedEffective();
    if (eff && delta < 0) return;
    const base = eff ? 0 : clamp01(Number(this.volume) || 0);
    const next = Math.round(clamp01(base + delta) * 100) / 100;
    if (next <= 0 && eff) return;
    if (Math.abs(next - base) < 1e-6 && !(eff && next > 0)) return;
    this.__applyVolume(next, next <= 0, true);
  }

  private __applyBrightness(b: number): void {
    const nb = clampBrightness(b);
    const cur = Number.isFinite(Number(this.brightness)) ? Number(this.brightness) : 1;
    if (Math.abs(cur - nb) > 1e-4) this.brightness = round3(nb);
    this.__paintBrightness(nb);
  }

  private __paintBrightness(b: number): void {
    const stage = this.__stage;
    if (!stage) return;
    if (Math.abs(b - 1) > 1e-3) stage.style.setProperty('--_v-brightness', String(round3(b)));
    else stage.style.removeProperty('--_v-brightness');
  }

  private __stepSeek(delta: number): void {
    const dur = this.duration;
    if (dur <= 0) return;
    const v = this.__video;
    const cur = v ? v.currentTime : Number(this.currentTime) || 0;
    this.__seekTo(clamp(cur + delta, 0, dur), 'keyboard', true);
  }

  private __seekTo(time: number, source: VideoSeekSource, emit: boolean): void {
    const dur = this.duration;
    const v = this.__video;
    const raw = Number(time);
    let t = Number.isFinite(raw) ? raw : 0;
    t = Math.max(0, t);
    if (dur > 0) t = Math.min(t, dur);
    if (this.__ended && (dur <= 0 || t < dur - 0.05)) this.__ended = false;
    if (v) {
      if (v.readyState >= 1) {
        if (Math.abs(v.currentTime - t) > 0.001) {
          try {
            v.currentTime = t;
          } catch {
            /* ignore */
          }
        }
        this.__pendingSeek = null;
      } else if (t > 0) {
        this.__pendingSeek = t;
      }
    }
    if (!v || Math.abs((Number(this.currentTime) || 0) - t) > 1e-4) this.currentTime = round3(t);
    this.__paintProgress(t);
    this.__syncUI();
    if (emit) {
      this.__emit('x-seek', {
        currentTime: round3(t),
        duration: dur,
        source,
      });
    }
  }

  private __refreshBuffered(): void {
    const v = this.__video;
    if (!v) {
      this.__buffered = 0;
      return;
    }
    let max = 0;
    try {
      const b = v.buffered;
      for (let i = 0; i < b.length; i++) max = Math.max(max, b.end(i));
    } catch {
      /* ignore */
    }
    this.__buffered = Number.isFinite(max) && max > 0 ? max : 0;
  }

  private __paintProgress(time: number): void {
    const dur = this.duration;
    const t = dur > 0 ? clamp(time, 0, dur) : 0;
    const ratio = dur > 0 ? t / dur : 0;
    const pct = ratio * 100;
    if (this.__progressPlayed) this.__progressPlayed.style.width = `${pct}%`;
    if (this.__progressThumb) this.__progressThumb.style.left = `${pct}%`;
    if (this.__progressBuffered) {
      const bufPct = dur > 0 ? clamp01(this.__buffered / dur) * 100 : 0;
      this.__progressBuffered.style.width = `${Math.max(bufPct, pct)}%`;
    }
    if (this.__curEl) this.__curEl.textContent = formatTime(t);
    if (this.__durEl) this.__durEl.textContent = formatTime(dur);
    if (this.__progress) {
      this.__progress.setAttribute('aria-valuemax', String(Math.round(dur * 10) / 10));
      this.__progress.setAttribute('aria-valuenow', String(Math.round(t * 10) / 10));
      this.__progress.setAttribute('aria-valuetext', `${formatTime(t)} / ${formatTime(dur)}`);
    }
  }

  private __setIcon(el: Element | null, name: string): void {
    if (el && el.getAttribute('name') !== name) el.setAttribute('name', name);
  }

  private __showHud(opts: { icon: string | null; main: string; sub: string; meter: number | null }): void {
    const hud = this.__hud;
    if (!hud) return;
    hud.hidden = false;
    this.__setIcon(this.__hudIcon, opts.icon ?? 'volume');
    if (this.__hudIcon) this.__hudIcon.toggleAttribute('hidden', !opts.icon);
    if (this.__hudMain) this.__hudMain.textContent = opts.main;
    if (this.__hudSub) {
      this.__hudSub.textContent = opts.sub;
      this.__hudSub.hidden = !opts.sub;
    }
    if (this.__hudMeter) {
      const hasMeter = opts.meter != null;
      this.__hudMeter.hidden = !hasMeter;
      if (hasMeter && this.__hudMeterFill) {
        this.__hudMeterFill.style.width = `${clamp01(opts.meter ?? 0) * 100}%`;
      }
    }
  }

  private __hideHud(): void {
    if (this.__hud) this.__hud.hidden = true;
  }

  private __syncRateUI(): void {
    const base = this.__baseRate();
    const text = formatRate(base);
    if (this.__rateBtn) {
      if (this.__rateBtn.textContent !== text) this.__rateBtn.textContent = text;
      this.__rateBtn.setAttribute('aria-label', `播放速度 ${text}`);
    }
    for (const item of this.__rateItems) {
      const r = Number(item.dataset.rate);
      const checked = Number.isFinite(r) && Math.abs(r - base) < 1e-6;
      item.setAttribute('aria-checked', String(checked));
    }
  }

  private __syncUI(): void {
    const empty = !this.src;
    const error = !!this.__error;
    const paused = this.__paused || this.__ended || empty || error;
    const playing = !paused;
    this.toggleAttribute('data-playing', playing);
    this.toggleAttribute('data-paused', paused);
    this.toggleAttribute('data-ended', this.__ended);
    this.toggleAttribute('data-loading', this.__loading);
    this.toggleAttribute('data-error', error);
    this.toggleAttribute('data-muted', this.__mutedEffective());
    this.toggleAttribute('data-empty', empty);
    this.toggleAttribute('data-idle', this.__idle);
    this.toggleAttribute('data-fast', this.__fast);
    if (this.__gesture) this.setAttribute('data-gesture', this.__gesture);
    else this.removeAttribute('data-gesture');
    this.toggleAttribute('data-seeking', this.__seeking);
    this.toggleAttribute('data-pip', this.__pip);
    if (this.__fullscreen) this.setAttribute('data-fullscreen', this.__pseudoFullscreen ? 'pseudo' : '');
    else this.removeAttribute('data-fullscreen');

    this.setAttribute('role', 'region');
    const label = this.label || '视频播放器';
    if (this.getAttribute('aria-label') !== label) this.setAttribute('aria-label', label);
    this.__stage?.setAttribute('aria-label', label);

    const ended = this.__ended;
    const icon = ended ? 'replay' : paused ? 'play' : 'pause';
    const playLabel = ended ? '重播' : paused ? '播放' : '暂停';
    this.__setIcon(this.__playIcon, icon);
    this.__playBtn?.setAttribute('aria-label', playLabel);
    this.__setIcon(this.__centerIcon, ended ? 'replay' : 'play');
    if (this.__center) this.__center.hidden = !(paused && !this.__loading && !error && !empty);
    this.__spinner?.toggleAttribute('hidden', !this.__loading);
    if (this.__errorEl) {
      this.__errorEl.hidden = !error;
      if (this.__error && this.__errorMsg) this.__errorMsg.textContent = this.__error.message;
    }

    const cur = this.__progressPointer
      ? this.__progressPointer.targetTime
      : this.__video
        ? this.__video.currentTime
        : Number(this.currentTime) || 0;
    this.__paintProgress(cur);

    const effMuted = this.__mutedEffective();
    const vol = clamp01(Number(this.volume) || 0);
    this.__setIcon(this.__muteIcon, effMuted ? 'volume-off' : 'volume');
    this.__muteBtn?.setAttribute('aria-label', effMuted ? '取消静音' : '静音');
    this.__muteBtn?.setAttribute('aria-pressed', String(effMuted));
    const pct = Math.round(vol * 100);
    if (this.__volFill) this.__volFill.style.width = `${pct}%`;
    if (this.__volThumb) this.__volThumb.style.left = `${pct}%`;
    if (this.__volSlider) {
      this.__volSlider.setAttribute('aria-valuenow', String(pct));
      this.__volSlider.setAttribute('aria-valuetext', effMuted ? `${pct}%（已静音）` : `${pct}%`);
    }

    const fs = this.__fullscreen;
    this.__setIcon(this.__fsIcon, fs ? 'fullscreen-exit' : 'fullscreen');
    this.__fsBtn?.setAttribute('aria-label', fs ? '退出全屏' : '全屏');

    if (this.__pipBtn) {
      this.__pipBtn.hidden = !this.__pipSupported();
      this.__pipBtn.setAttribute('aria-pressed', String(this.__pip));
    }

    this.__syncRateUI();
  }

  /* ------------------------------ 空闲 / 手势辅助 ------------------------------ */

  private __setSeeking(on: boolean): void {
    this.__seeking = on;
    this.toggleAttribute('data-seeking', on);
  }

  private __setGesture(kind: GestureKind | ''): void {
    this.__gesture = kind;
    if (kind) this.setAttribute('data-gesture', kind);
    else this.removeAttribute('data-gesture');
  }

  private __clearLongPress(): void {
    if (this.__longPressTimer) {
      clearTimeout(this.__longPressTimer);
      this.__longPressTimer = 0;
    }
  }

  private __clearIdleTimer(): void {
    if (this.__idleTimer) {
      clearTimeout(this.__idleTimer);
      this.__idleTimer = 0;
    }
  }

  private __setIdle(idle: boolean): void {
    if (this.__idle === idle) return;
    this.__idle = idle;
    this.toggleAttribute('data-idle', idle);
  }

  private __armIdle(): void {
    this.__clearIdleTimer();
    const v = this.__video;
    const active =
      !!v &&
      !v.paused &&
      !v.ended &&
      !this.__loading &&
      !this.__error &&
      this.__mode === 'idle' &&
      !this.__progressPointer &&
      !this.__volDrag &&
      !this.__rateOpen;
    if (!active) {
      this.__setIdle(false);
      return;
    }
    this.__idleTimer = window.setTimeout(() => {
      this.__idleTimer = 0;
      if (this.__mode !== 'idle' || this.__progressPointer || this.__volDrag || this.__rateOpen) return;
      const vv = this.__video;
      if (!vv || vv.paused || vv.ended || this.__loading || this.__error) return;
      this.__setIdle(true);
    }, IDLE_MS);
  }

  private __noteActivity(): void {
    this.__setIdle(false);
    this.__armIdle();
  }

  private __cancelAllInteractions(): void {
    this.__clearLongPress();
    this.__clearIdleTimer();
    if (this.__rateOpen) this.__closeRateMenu(false);
    this.__fast = false;
    this.__mode = 'idle';
    this.__pointer = null;
    this.__progressPointer = null;
    this.__volDrag = null;
    this.__setGesture('');
    this.__setSeeking(false);
    this.__hideHud();
    this.__hideProgressTip();
    this.__progress?.classList.remove('dragging');
    this.__volSlider?.classList.remove('dragging');
    this.__lastTap = null;
    this.__menuDismissPress = false;
    this.__suppressClickUntil = 0;
    this.__ignoreClickUntil = 0;
    this.__applyEffectiveRate();
    this.__clearIdleTimer();
    this.__setIdle(false);
  }

  private __emit(name: string, detail: unknown): void {
    this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-video': XVideo;
  }
}

export { XVideo };
export default define(XVideo);
