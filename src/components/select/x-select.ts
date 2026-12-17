/**
 * x-select —— 下拉选择（表单分类）。
 *
 * 触发件为 shadow 内 <input role="combobox">，弹层为 position:fixed 的自绘 listbox
 * （原生 select 的弹出面板由操作系统绘制、CSS 进不去，观感不可控，故整体自绘）：
 * 弹层吃全局令牌（表面色/圆角/阴影/语义色/暗色），随主题实时联动；空间不足自动向上翻转。
 * 弹层<b>不</b>改吃 x-popover / core/anchor.ts（已评估不做，理由见 plan.md「已评估不做的事」）：本件是
 * combobox pattern——焦点始终留在触发件、靠 aria-activedescendant 指高亮项，与 popover/dropdown 的
 * dialog/menu pattern（焦点进面板 + Tab 陷阱）是两套规矩；且 listbox 需与触发件严格等宽。
 * 键盘完整支持：↑↓ 开合与移动、Home/End、Enter/Space 选中、Esc 关闭、输入式首字母不做（可反馈再加）。
 *
 * 选项来源二选一（可混用，数组优先）：
 *  1) light DOM 里写原生 `<option value=.. >文本</option>`（或 `<x-select-option>`）；
 *  2) JS 设 `options` 数组（`{ value, label, disabled }` 或字符串）。
 * `placeholder` 为未选中时触发件上的占位文本（ muted 色），不进入弹层列表。
 *
 * 多选：`multiple` 后弹层选项可勾选多项（选中不关弹层），`values: string[]` 读写，展示文本用「、」拼接；
 * form 提交时选中值以同名多项进 FormData，`required` 校验改为「至少选一项」。
 *
 * 可搜索：`filterable` 后触发件输入框可键入（缺省态为 readonly，只读不回显光标），每次键入派发
 * `x-search`（detail:{ value: 关键词 }）——组件<b>不</b>内置过滤，由开发者按关键词筛好数据再回设
 * `options`（setter 会重建弹层、重定位并高亮首个可用项）；开弹层时预填当前选中文本供编辑，
 * 单选关闭/多选点选后清空关键词；可搜索模式下空格不再作为「选中」键（让位给输入），Home/End 归还光标。
 *
 * 远程搜索两件配套（分工：组件管「多久叫你一次 + 等的时候长什么样」，请求/竞态/数据归开发者）：
 *  - `delay`（毫秒，缺省 0 即逐字符抛，本地过滤零成本）：只防抖 `x-search` 的<b>派发</b>，输入回显仍逐键上屏；
 *    关闭弹层即作废待发事件；请求层的取消防抖/过期响应丢弃（seq/AbortController）仍是开发者职责。
 *  - `loading`（反射）：纯视图态，发请求前置真、回来置假（谁设谁关，不随 options 赋值自动清除）；
 *    弹层打开且 loading 时用 spinner 占位行顶掉整个列表与空态（防误点过期旧命中）并屏蔽键盘选中。
 *
 * 事件：选择变化派发可取消的 `x-change`（单选 detail:{ value: string, previousValue }；多选 detail:{ value: string[], previousValue: string[] }），取消则回退到 previousValue；
 * 回退基线取「上次确认值」：用户点选由本件写入，外部直写 `el.value`（程序化回显 / v-model / 表单重置）同样视为已确认并追平基线；
 * 可搜索模式键入派发 `x-search`（不可取消，仅通知关键词，受 `delay` 防抖）。
 * FCCE：value 经 internals 计入 form；`required` 未选时走原生校验。形态 variant / 语义色 color / 尺寸 size 沿用输入类约定。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import { syncModelEvents } from '../../core/model.js';
import { effect, type Signal } from '../../core/signals.js';
import { scrollTargetsFor } from '../../core/overlay.js';
import '../../tokens/index.js';
import '../icon/x-icon.js';
import '../spinner/x-spinner.js';
import selectStyles from './x-select.css?inline';

export type SelectVariant = 'outline' | 'filled' | 'flush';
export type SelectColor = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';
export type SelectSize = 'sm' | 'md' | 'lg';
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}
/** options 数组允许传对象或纯字符串 */
export type SelectOptionInput = SelectOption | string;

class XSelect extends XBaseElement {
  static tag = 'x-select';
  static formAssociated = true;

  static properties: Record<string, PropertyOptions> = {
    /** 当前值（单选为 string；多选读写 values 数组） */
    value: { type: 'String', default: '' },
    /** 禁用状态（反射） */
    disabled: { type: 'Boolean', reflect: true, default: false },
    /** 必填（原生 FCCE 校验，反射） */
    required: { type: 'Boolean', reflect: true, default: false },
    /** 表单字段名（反射，FormData 键） */
    name: { type: 'String', reflect: true, default: '' },
    /** 未选中时触发件上的占位文本（不进入弹层列表） */
    placeholder: { type: 'String', default: '' },
    /** 多选模式（反射） */
    multiple: { type: 'Boolean', reflect: true, default: false },
    /** 可搜索模式：键入派发 x-search（反射） */
    filterable: { type: 'Boolean', reflect: true, default: false },
    /** 搜索加载中：弹层显示 spinner 占位（反射） */
    loading: { type: 'Boolean', reflect: true, default: false },
    /** x-search 防抖毫秒数（缺省 0 即逐字符派发，反射） */
    delay: { type: 'Number', reflect: true, default: 0 },
    /** 外观形态（反射） */
    variant: { type: 'String', reflect: true, default: 'outline' },
    /** 焦点/强调语义色（反射） */
    color: { type: 'String', reflect: true, default: 'primary' },
    /** 尺寸档位（反射） */
    size: { type: 'String', reflect: true, default: 'md' },
    /** 无障碍名（aria-label） */
    label: { type: 'String', default: '' },
  };

  static styles = [selectStyles];

  declare value: string;
  declare disabled: boolean;
  declare required: boolean;
  declare name: string;
  declare placeholder: string;
  declare multiple: boolean;
  declare filterable: boolean;
  declare loading: boolean;
  declare delay: number;
  declare variant: SelectVariant;
  declare color: SelectColor;
  declare size: SelectSize;
  declare label: string;

  /** options 走普通字段（非反射属性）：数组无法用 String/Number/Boolean 类型桥接 */
  private _options?: SelectOptionInput[];
  private __committed = '';
  private internals!: ElementInternals;

  /** 弹层开合（信号驱动 aria-expanded 与 chevron 旋转；宿主 class 驱动弹层显隐） */
  private __open!: Signal<boolean>;
  /** 触发件展示文本（options 非响应式，故命令式刷新进信号） */
  private __display!: Signal<string>;
  /** 当前缓存的选项列表（弹层 li 与之按下标一一对应） */
  private __items: SelectOption[] = [];
  /** 键盘高亮下标，-1 为无 */
  private __active = -1;
  /** 多选选中集（信号数组，仅 multiple 模式有意义；单多选互转时在 updated 里搬迁） */
  private __multiSel!: Signal<string[]>;
  /** 可搜索模式的关键词（弹层打开期间输入框显示它而非选中回显） */
  private __query!: Signal<string>;
  /** delay>0 时待发的 x-search 定时器（关弹层/断连即作废） */
  private __searchTimer?: ReturnType<typeof setTimeout>;
  private __wasLoading?: boolean;
  private __wasMultiple?: boolean;
  /** 本次打开挂上的滚动监听目标集（window + 铺平树祖先 shadow roots，卸载时原样回收） */
  private __scrollTargets: EventTarget[] = [];

  constructor() {
    super();
    this.attachShadow({ mode: 'open', delegatesFocus: true });
    this.internals = this.attachInternals();
    this.__open = this.__signal(false);
    this.__display = this.__signal('');
    this.__multiSel = this.__signal<string[]>([]);
    this.__query = this.__signal('');
    // 升级前迁移：`options` 是访问器而非声明属性，基座通用快照管不到；
    // 若消费方在 upgrade 前写 `el.options=[...]`，会落成遮蔽访问器的实例自有属性，这里捕获并回放给 setter
    if (Object.hasOwn(this, 'options')) {
      const pre = (this as unknown as { options?: SelectOptionInput[] }).options;
      delete (this as unknown as { options?: SelectOptionInput[] }).options;
      this.options = pre;
    }
  }

  set options(v: SelectOptionInput[] | undefined) {
    this._options = v;
    this.__populate();
    this.requestUpdate();
  }
  /** 选项数据源（对象或纯字符串数组；赋值即重建弹层并重定位） */
  get options(): SelectOptionInput[] | undefined {
    return this._options;
  }

  /** 多选模式的选中值数组（JS 访问）；单选模式下退化为 [value] 或 [] */
  get values(): string[] {
    return this.multiple ? [...this.__multiSel.value] : this.value ? [this.value] : [];
  }
  set values(v: string[] | undefined) {
    if (this.multiple) {
      this.__multiSel.value = Array.isArray(v) ? v.map(String) : [];
    } else {
      this.value = v && v.length ? String(v[0]) : '';
    }
    this.__sync();
    this.requestUpdate();
  }

  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  /** 校验态只读接口（供 x-form / x-form-item 读取渲染错误） */
  get validity(): ValidityState {
    return this.internals.validity;
  }
  get validationMessage(): string {
    return this.internals.validationMessage;
  }
  get willValidate(): boolean {
    return this.internals.willValidate;
  }
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  protected render(): TemplateResult {
    // .chevron 绝对定位落在 .field 右侧（触发件 padding-right 已留位），:host(.popup-open) 驱其翻转
    return html`<div class="field" part="field">
      <input
        class="trigger"
        part="trigger"
        type="text"
        role="combobox"
        aria-haspopup="listbox"
        aria-controls="popup"
        autocomplete="off"
        spellcheck="false"
        aria-expanded=${this.derive(() => String(this.__open.value))}
        aria-disabled=${this.derive(() => String(this.disabled))}
        aria-autocomplete=${this.derive(() => (this.filterable ? 'list' : undefined))}
        aria-label=${this.derive(() => this.label || undefined)}
        readonly=${this.derive(() => !this.filterable)}
        placeholder=${this.derive(() => this.placeholder)}
      />
      <x-icon class="chevron" part="chevron" name="chevron-down" size="16px"></x-icon>
      <div class="src" part="source"><slot></slot></div>
    </div>
    <ul
      class="popup"
      part="popup"
      id="popup"
      role="listbox"
      aria-multiselectable=${this.derive(() => String(this.multiple))}
      tabindex="-1"
      aria-busy=${this.derive(() => (this.loading ? 'true' : undefined))}
    ></ul>`;
  }

  protected firstUpdated(): void {
    const trigger = this.__trigger();
    trigger.addEventListener('click', this.__onTriggerClick);
    trigger.addEventListener('keydown', this.__onKeydown);
    trigger.addEventListener('input', this.__onInput);
    const slot = this.shadowRoot!.querySelector('slot')!;
    slot.addEventListener('slotchange', () => this.__populate());
    // 输入框显示文本：弹层打开且可搜索时显关键词，否则显选中回显（input.value 无法走 attribute 绑定，
    // 用户键入后 defaultValue 失效，故命令式 effect 同步，同 __display 信号驱动展示层）
    this.__disposers.push(
      effect(() => {
        this.__trigger().value =
          this.filterable && this.__open.value ? this.__query.value : this.__display.value;
      }),
    );
    this.__committed = this.value ?? '';
    this.__populate();
  }

  protected override updated(): void {
    if (this.disabled) this.__hide();
    // 模式切换搬迁：把旧选中结果带到新模式（单→多取 [value]，多→单取首个）
    if (this.__wasMultiple === undefined) this.__wasMultiple = this.multiple;
    else if (this.__wasMultiple !== this.multiple) {
      if (this.multiple) this.__multiSel.value = this.value ? [this.value] : [];
      else this.value = this.__multiSel.value[0] ?? '';
      this.__wasMultiple = this.multiple;
    }
    // loading 是纯视图态开关：翻转时重建弹层以切换等待行/列表（选中集未动，不重新 __sync 也无需）
    if (this.__wasLoading === undefined) this.__wasLoading = this.loading;
    else if (this.__wasLoading !== this.loading) {
      this.__wasLoading = this.loading;
      this.__populate();
    }
    this.__sync();
    // 外部直写 value（宿主程序化赋值 / v-model / 表单重置）视为「已确认」：同步 veto 回退基线，
    // 否则内嵌方（如 x-pagination 的每页条数选择器）先程序化回显再被取消时会退回到升级前的空值。
    // 用户点选路径由 __choose 自己维护 __committed，这里只是把外部写入追平，不改变既有语义。
    this.__committed = this.value ?? '';
  }

  override disconnectedCallback(): void {
    this.__cancelSearch();
    this.__teardownDoc();
    super.disconnectedCallback();
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  override focus(options?: FocusOptions): void {
    (this.shadowRoot?.querySelector<HTMLInputElement>('.trigger') ?? this).focus(options);
  }

  private __trigger(): HTMLInputElement {
    return this.shadowRoot!.querySelector<HTMLInputElement>('.trigger')!;
  }

  private __popup(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('.popup') ?? null;
  }

  /** 收集选项：_options 数组优先，否则读 light DOM 的 <option>/<x-select-option> */
  private __collect(): SelectOption[] {
    if (this._options) {
      return this._options.map((o) =>
        typeof o === 'string' ? { value: o, label: o } : { value: o.value, label: o.label ?? o.value, disabled: o.disabled },
      );
    }
    const slot = this.shadowRoot?.querySelector('slot');
    const nodes = slot ? slot.assignedElements() : [];
    return nodes
      .filter((el) => el.tagName === 'OPTION' || el.tagName === 'X-SELECT-OPTION')
      .map((el) => {
        const text = (el.textContent || '').trim();
        const value = el.getAttribute('value') ?? text;
        const label = el.getAttribute('label') ?? text;
        return { value, label, disabled: el.hasAttribute('disabled') };
      });
  }

  /** 依据当前选项源重建弹层 li 列表（模板引擎不插 HTML/循环，命令式构建，同 x-slider 刻度范式） */
  private __populate(): void {
    this.__items = this.__collect();
    const popup = this.__popup();
    if (!popup) return;
    popup.textContent = '';
    if (this.loading) {
      // 远程等待态：spinner 占位行顶掉列表与空态（防误点过期旧命中），键盘高亮同步退场
      this.__highlight(-1);
      const row = document.createElement('li');
      row.className = 'loading';
      const sp = document.createElement('x-spinner');
      sp.setAttribute('size', '14px');
      const txt = document.createElement('span');
      txt.textContent = '搜索中…';
      row.append(sp, txt);
      popup.appendChild(row);
      return;
    }
    if (!this.__items.length) {
      // 搜索无命中（或选项源为空）时给弹层一个静默占位，避免白屏
      const empty = document.createElement('li');
      empty.className = 'empty';
      empty.textContent = '无匹配数据';
      popup.appendChild(empty);
    }
    this.__items.forEach((opt, i) => {
      const li = document.createElement('li');
      li.className = 'option';
      li.id = `opt-${i}`;
      li.setAttribute('role', 'option');
      if (opt.disabled) li.dataset.disabled = '';
      const label = document.createElement('span');
      label.className = 'opt-label';
      label.textContent = opt.label;
      const check = document.createElement('x-icon');
      check.className = 'opt-check';
      check.setAttribute('name', 'check');
      check.setAttribute('size', '14px');
      li.append(label, check);
      li.addEventListener('click', () => {
        if (opt.disabled) return;
        this.__choose(opt.value);
      });
      popup.appendChild(li);
    });
    this.__sync();
    if (this.__open.value) {
      // 搜索回设 options 后弹层高度可能变化：重算上下翻转；列表重建后高亮项按下标已失真，回到首个可用项
      this.__position();
      if (this.filterable && !this.loading) this.__highlight(this.__nearest(-1, 1));
    }
  }

  /** 信号/选项源 → 输入框回显 / 选中态 / FormData / 校验（单选 value 与多选 __multiSel 双轨归一） */
  private __sync(): void {
    const selected = this.multiple ? this.__multiSel.value : this.value ? [this.value] : [];
    const selSet = new Set(selected);
    const labelOf = (v: string) => this.__items.find((o) => o.value === v)?.label ?? v;
    // 只存选中回显文本（空选为空串）：占位改走 input 原生 placeholder，不再混进回显
    this.__display.value = selected.length ? selected.map(labelOf).join('、') : '';
    const popup = this.__popup();
    if (popup) {
      Array.from(popup.children).forEach((li, i) => {
        const item = this.__items[i];
        if (!item) return; // 跳过「无匹配数据」占位行
        const on = selSet.has(item.value);
        if (on) li.setAttribute('data-selected', '');
        else li.removeAttribute('data-selected');
        li.setAttribute('aria-selected', String(on));
      });
    }
    if (this.multiple) {
      if (!selected.length) {
        this.internals.setFormValue(null);
      } else {
        // setFormValue(FormData) 会把各项键名统一改写为宿主 name，这里键名仅作占位
        const fd = new FormData();
        for (const v of selected) fd.append('v', v);
        this.internals.setFormValue(fd);
      }
    } else {
      this.internals.setFormValue(this.value || null);
    }
    const anchor = this.shadowRoot?.querySelector<HTMLElement>('.trigger') ?? undefined;
    if (this.required && !selected.length) this.internals.setValidity({ valueMissing: true }, '请选择一项', anchor);
    else this.internals.setValidity({});
  }

  /* -------------------------------- 弹层开合 -------------------------------- */

  private __show(): void {
    if (this.__open.value || this.disabled) return;
    this.__open.value = true;
    // 可搜索：打开时把当前选中文本预填进输入框，供在旧值上编辑（无选中则留空显占位）
    if (this.filterable) this.__query.value = this.__display.value;
    this.classList.add('popup-open');
    this.__position();
    const selKey = this.multiple ? this.__multiSel.value[0] : this.value;
    // loading 中弹层只有占位行，无项可高亮
    this.__highlight(this.loading ? -1 : this.__items.findIndex((o) => o.value === selKey && !o.disabled));
    document.addEventListener('pointerdown', this.__onDocPointer, true);
    // 滚动重定位：scroll 不跨 shadow 边界，只挂 window capture 听不到外层组件内部滚动（见 scrollTargetsFor 注释）
    this.__scrollTargets = scrollTargetsFor(this);
    for (const t of this.__scrollTargets) t.addEventListener('scroll', this.__reposition, true);
    window.addEventListener('resize', this.__reposition);
  }

  private __hide(): void {
    if (!this.__open.value) return;
    this.__cancelSearch(); // 关弹层即作废待发的 x-search（搜索意图已终结）
    this.__open.value = false;
    this.classList.remove('popup-open');
    this.__highlight(-1);
    this.__teardownDoc();
  }

  private __teardownDoc(): void {
    document.removeEventListener('pointerdown', this.__onDocPointer, true);
    for (const t of this.__scrollTargets) t.removeEventListener('scroll', this.__reposition, true);
    this.__scrollTargets = [];
    window.removeEventListener('resize', this.__reposition);
  }

  /** fixed 弹层贴触发件下沿；下方放不下且上方更宽裕时向上翻转 */
  private __position(): void {
    const popup = this.__popup();
    if (!popup) return;
    const rect = this.__trigger().getBoundingClientRect();
    popup.style.left = `${rect.left}px`;
    popup.style.width = `${rect.width}px`;
    const h = popup.offsetHeight;
    const spaceBelow = window.innerHeight - rect.bottom;
    if (spaceBelow < h + 12 && rect.top > spaceBelow) {
      popup.style.top = '';
      popup.style.bottom = `${window.innerHeight - rect.top + 6}px`;
      popup.classList.add('up');
    } else {
      popup.style.top = `${rect.bottom + 6}px`;
      popup.style.bottom = '';
      popup.classList.remove('up');
    }
  }

  private __reposition = (): void => {
    if (this.__open.value) this.__position();
  };

  private __onDocPointer = (event: PointerEvent): void => {
    // 弹层/触发件在自身 shadow 内，composedPath 含宿主即视为内部点击（收起由 trigger click 负责）
    if (!event.composedPath().includes(this)) this.__hide();
  };

  private __onTriggerClick = (): void => {
    if (this.disabled) return;
    if (this.__open.value) this.__hide();
    else this.__show();
  };

  /** 可搜索模式键入：关键词即时更新（回显逐键上屏），x-search 派发受 delay 防抖，过滤与否由开发者决定 */
  private __onInput = (event: Event): void => {
    if (!this.filterable || this.disabled) return;
    const q = (event.target as HTMLInputElement).value;
    this.__query.value = q;
    // Esc 关闭后继续键入等边缘路径：把弹层带回来；__show 会用选中回显重置关键词，故设在其后再写回
    if (!this.__open.value) this.__show();
    this.__query.value = q;
    if (this.__searchTimer) clearTimeout(this.__searchTimer);
    const fire = (): void => {
      this.__searchTimer = undefined;
      this.dispatchEvent(
        new CustomEvent('x-search', {
          bubbles: true,
          composed: true,
          detail: { value: this.__query.value },
        }),
      );
    };
    if (this.delay > 0) this.__searchTimer = setTimeout(fire, this.delay);
    else fire();
  };

  private __cancelSearch(): void {
    if (this.__searchTimer) {
      clearTimeout(this.__searchTimer);
      this.__searchTimer = undefined;
    }
  }

  /* -------------------------------- 键盘导航 -------------------------------- */

  private __onKeydown = (event: KeyboardEvent): void => {
    if (this.disabled) return;
    const key = event.key;
    const open = this.__open.value;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      if (!open) this.__show();
      this.__highlight(this.__step(open ? key === 'ArrowDown' : undefined, key === 'ArrowDown'));
      return;
    }
    if (!open) {
      if (key === 'Enter' || (key === ' ' && !this.filterable)) {
        event.preventDefault(); // 拦下默认行为避免与 __show 双触发；可搜索时空格让位给键入
        this.__show();
      }
      return;
    }
    switch (key) {
      case 'Home':
        if (this.filterable) break; // 可搜索时 Home/End 归输入框光标
        event.preventDefault();
        this.__highlight(this.__step(undefined, true));
        break;
      case 'End':
        if (this.filterable) break;
        event.preventDefault();
        this.__highlight(this.__step(undefined, false));
        break;
      case 'Enter':
        event.preventDefault();
        this.__chooseActive();
        break;
      case ' ':
        if (this.filterable) break; // 空格参与搜索词，不作选中键
        event.preventDefault();
        this.__chooseActive();
        break;
      case 'Escape':
        event.preventDefault();
        this.__hide();
        break;
      case 'Tab':
        this.__hide();
        break;
    }
  };

  /** 从当前高亮挪一格（dir=true 下/+1）；未开弹层或无高亮时取首/末个可用项；跳过 disabled */
  private __step(fromOpen: boolean | undefined, down: boolean): number {
    const len = this.__items.length;
    if (!len) return -1;
    let i = this.__active;
    if (!fromOpen || i < 0) return down ? this.__nearest(-1, 1) : this.__nearest(len, -1);
    i += down ? 1 : -1;
    // 环形探测一个周期，找首个未禁用项
    for (let n = 0; n < len; n++) {
      const idx = (i + len) % len;
      if (!this.__items[idx].disabled) return idx;
      i += down ? 1 : -1;
    }
    return -1;
  }

  /** 从 start 起沿 dir 步长找首个未禁用下标，找不到返回 -1 */
  private __nearest(start: number, dir: 1 | -1): number {
    for (let i = start + dir; i >= 0 && i < this.__items.length; i += dir) {
      if (!this.__items[i].disabled) return i;
    }
    return -1;
  }

  private __highlight(index: number): void {
    const popup = this.__popup();
    const prev = popup?.querySelector('[data-active]');
    if (prev) prev.removeAttribute('data-active');
    this.__active = index;
    const trigger = this.__trigger();
    const li = index >= 0 && popup ? (popup.children[index] as HTMLElement | undefined) : undefined;
    if (li && !this.__items[index]?.disabled) {
      li.setAttribute('data-active', '');
      trigger.setAttribute('aria-activedescendant', li.id);
      if (this.__open.value) li.scrollIntoView({ block: 'nearest' });
    } else {
      trigger.removeAttribute('aria-activedescendant');
      this.__active = -1;
    }
  }

  private __chooseActive(): void {
    if (this.loading) return; // 等待态无可见列表，Enter/Space 不选中不关闭
    const opt = this.__items[this.__active];
    if (opt && !opt.disabled) this.__choose(opt.value);
    else this.__hide();
  }

  /* -------------------------------- 选择提交 -------------------------------- */

  private __choose(next: string): void {
    if (this.multiple) {
      // 多选：切换命中项、保持弹层打开；取消则整体回退不动选中集
      const cur = this.__multiSel.value;
      const nv = cur.includes(next) ? cur.filter((v) => v !== next) : [...cur, next];
      const previousValue = [...cur];
      const ok = this.dispatchEvent(
        new CustomEvent('x-change', {
          bubbles: true,
          composed: true,
          cancelable: true,
          detail: { value: nv, previousValue },
        }),
      );
      if (!ok) return;
      this.__multiSel.value = nv;
      this.__sync();
      // v-model 桥：点选落定后宿主补发原生样式事件（被取消不补，见 core/model.ts）
      syncModelEvents(this);
      // 可搜索多选：点选后清空关键词（弹层保持打开），开发者重新过滤前列表不变
      if (this.filterable) this.__query.value = '';
      return;
    }
    this.__hide();
    this.__trigger().focus();
    if (next === this.value) return;
    const previousValue = this.__committed;
    const ok = this.dispatchEvent(
      new CustomEvent('x-change', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { value: next, previousValue },
      }),
    );
    if (!ok) {
      this.value = previousValue;
    } else {
      this.value = next;
      this.__committed = next;
    }
    this.__sync();
    // v-model 桥：单选确认落定后宿主补发；被取消时宿主 value 未变，不补发免把被拒值灌进模型
    if (ok) syncModelEvents(this);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-select': XSelect;
  }
}

export { XSelect };
export default define(XSelect);
