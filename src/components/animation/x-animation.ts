/**
 * x-animation —— 动效包裹件（布局分类）：把任意内容包起来，按预设动画运转。
 *
 * 与外观件职责正交：x-box 管面、x-flex 管排布、本件只管「施加在内容上的动效」，
 * 不感知被包内容是什么，任何组件（含未来新组件）皆可被套上，无需各自长出 anim 属性。
 *
 * 实现：动画全部由 shadow 内 .fx 包裹层承载（@keyframes 只能被同 tree scope 的元素引用，
 * 见 x-animation.css 头注释）；旋钮是纯 CSS——name/trigger/pause 走反射属性选择器，
 * duration/delay/easing/iterations 由 TS 命令式同步为宿主内联变量（同 x-box --_pad 范式），
 * 非法值直接忽略回预设档（若照设，会在 animation-* 上按无效值处置回落初始值而非预设，等于越改越坏）。
 * 全库唯一 JS 场景：click 触发时重放动画（摘 .x-anim-run → 强制回流 → 挂回）。
 *
 * 属性：
 *  - name       动画预设（反射）：none(默认，静止) | spin | flip-x | flip-y(3D) | pulse | float | bounce | jelly | shake | wobble
 *  - duration   时长，任意 CSS 时间（'2s'/'600ms'，非法值忽略）；缺省吃预设自带节奏
 *  - delay      延迟，同上；缺省 0
 *  - easing     缓动（'linear'/'ease-in-out'/'cubic-bezier(…)' 等，非法值忽略）；缺省吃预设
 *  - iterations 播放次数：'infinite' 或数字（非法值忽略）；缺省吃预设（连续档 infinite、一次性档 1）
 *  - trigger    触发方式（反射）：always(挂载即动，默认) | hover(悬停才动) | click(点击重放一轮)
 *  - pause      定格动画于当前帧（反射 Boolean）
 *  - block      宿主 display:block（反射 Boolean；缺省 inline-block 包住内容）
 *
 * 坑：包裹层天然多出一个盒子（display:contents 无盒子无法 transform）；放进 x-flex 等
 * 弹性容器时，需要它撑满就显式写 block 或 style="width:100%"。
 * 旋转/摆动类预设以 .fx 盒中心为变换原点：宿主被拉宽而内容未居中时，物体会绕大盒中心
 * 「环绕」而非原地转——给宿主加 text-align:center 或让宽度贴合内容即可。
 * hover 触发在触屏上无悬停态，触屏场景建议用 always/click。
 * 无障碍：prefers-reduced-motion: reduce 时所有预设静止不动（含 hover/click 门控）。
 * 定制：part="fx" 可外部覆写动画细节。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import animationStyles from './x-animation.css?inline';

/** 动画预设名 */
export type AnimationName =
  | 'none'
  | 'spin'
  | 'flip-x'
  | 'flip-y'
  | 'pulse'
  | 'float'
  | 'bounce'
  | 'jelly'
  | 'shake'
  | 'wobble';
/** 触发方式 */
export type AnimationTrigger = 'always' | 'hover' | 'click';
/** 缓动关键字（也可写任意合法 CSS 缓动函数） */
export type AnimationEasing =
  | 'linear'
  | 'ease'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'step-start'
  | 'step-end'
  | (string & {});

class XAnimation extends XBaseElement {
  static tag = 'x-animation';

  static properties: Record<string, PropertyOptions> = {
    name: { type: 'String', reflect: true, default: 'none' },
    duration: { type: 'String', default: '' },
    delay: { type: 'String', default: '' },
    easing: { type: 'String', default: '' },
    iterations: { type: 'String', default: '' },
    trigger: { type: 'String', reflect: true, default: 'always' },
    pause: { type: 'Boolean', reflect: true, default: false },
    block: { type: 'Boolean', reflect: true, default: false },
  };

  static styles = [animationStyles];

  declare name: AnimationName;
  declare duration: string;
  declare delay: string;
  declare easing: AnimationEasing;
  declare iterations: string;
  declare trigger: AnimationTrigger;
  declare pause: boolean;
  declare block: boolean;

  /** click 触发重放：先摘类、强制回流、再挂回，让同名动画从头起播 */
  private __onClick = (): void => {
    if (this.trigger !== 'click') return;
    this.classList.remove('x-anim-run');
    void this.offsetWidth;
    this.classList.add('x-anim-run');
  };

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.addEventListener('click', this.__onClick);
  }

  protected render(): TemplateResult {
    return html`<div class="fx" part="fx"><slot></slot></div>`;
  }

  protected firstUpdated(): void {
    this.__syncVars();
  }

  protected override updated(): void {
    this.__syncVars();
    // 离开 click 触发档时清掉重放标记，避免残留类把动画挂住
    if (this.trigger !== 'click') this.classList.remove('x-anim-run');
  }

  /** CSS 时间 / 播放次数 / 缓动函数的轻量形态校验：只拦明显非法值，不做完整 CSS 解析 */
  private static __RE_TIME = /^\d+(\.\d+)?(ms|s)$/;
  private static __RE_ITERS = /^(infinite|\d+(\.\d+)?)$/i;
  private static __RE_EASE = /^(linear|ease(-in(-out)?|-out)?|cubic-bezier\([^()]*\)|steps\([^()]*\))$/i;

  /** 自由值属性 → 宿主内联变量；空串或非法值一律移除，交回 CSS 预设档兜底 */
  private __syncVars(): void {
    const s = this.style;
    const entries: [string, string, (v: string) => boolean][] = [
      ['--_dur', (this.duration || '').trim(), (v) => XAnimation.__RE_TIME.test(v)],
      ['--_delay', (this.delay || '').trim(), (v) => XAnimation.__RE_TIME.test(v)],
      ['--_iters', (this.iterations || '').trim(), (v) => XAnimation.__RE_ITERS.test(v)],
      ['--_ease', (this.easing || '').trim(), (v) => XAnimation.__RE_EASE.test(v)],
    ];
    for (const [k, v, check] of entries) {
      if (v && check(v)) s.setProperty(k, v);
      else s.removeProperty(k);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-animation': XAnimation;
  }
}

export { XAnimation };
export default define(XAnimation);
