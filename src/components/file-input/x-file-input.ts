/**
 * x-file-input —— 文件选择 / 上传（表单分类）。
 *
 * 基础：包一个隐藏的原生 `<input type="file">`（选择框、accept、multiple、无障碍全白送），
 * 自绘按钮触发，展示已选文件名。出于安全限制 `files` 不能程序化赋值，故本组件是「只读输出」：
 * 通过 `files`/`items` 读取、`reset()`/`removeItem()` 清空或移除。
 *
 * 扩展能力（各管一轴、可自由组合）：
 *  - `drag`      启用拖拽选择区域（拖到组件上放下即选；按 accept 过滤，被拒文件派发 x-reject）。
 *  - `multiple`  允许多选：再次选择/拖入会**追加**到列表（不再是替换），每项带移除按钮；单选则替换。
 *  - `thumbnail` 已选文件以缩略图列表展示（图片取 objectURL 作缩略图，点击用 x-dialog 弹窗放大预览）。
 *  - `upload`    非 attribute 的可选回调（property）：`(file, { signal, onProgress }) => url | Promise<url>`。
 *                配置后进入**独立上传**模式：选中/拖入即逐文件自动开始上传（进度、失败重试、移除/重置中止），
 *                全部成功后把返回的 URL 字符串作为表单值（而非原始 File）。组件不内置请求层——
 *                发请求/签名/重试策略归开发者，组件只托管状态机、校验与表单值。
 *
 * 独立上传与表单提交的协作（设计约定）：上传在**选择那一刻**就独立开始，不挂在表单提交动作上；
 * 表单提交（x-form 的 validate/submit 或原生 form）由组件写入的 FCCE 校验态把关——
 * 有文件上传中 → customError「文件上传中…」，有失败 → customError「xx 上传失败」，
 * 因此任何提交路径在全部成功前都会被自然拦下（无需 beforeSubmit 钩子或 x-form 特判提交时序）；
 * 全部成功后校验放行、`urls` 即为表单值。x-form 的 values/formData 也会在 upload 模式下取 `urls`。
 *
 * 事件：列表或表单值变化派发 `x-change`（detail:{ files, items, urls }）；
 * 上传过程另派发 `x-upload-start` / `x-upload-progress` / `x-upload-success` / `x-upload-error`
 * （detail 含 { file, item, ... }）；被 accept / 单选限制拒收派发 `x-reject`（detail:{ files, reason }）。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import type { Signal } from '../../core/signals.js';
import '../../tokens/index.js';
import '../icon/x-icon.js';
import '../dialog/x-dialog.js';
import fileStyles from './x-file-input.css?inline';

export type FileInputColor = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';
export type FileInputSize = 'sm' | 'md' | 'lg';
/** 单个文件条目的状态：ready=仅选中未上传（无 upload 模式）/ uploading / done / error */
export type FileItemStatus = 'ready' | 'uploading' | 'done' | 'error';

/** 已选文件条目（对外只读快照） */
export interface FileInputItem {
  readonly id: string;
  readonly file: File;
  readonly name: string;
  readonly size: number;
  readonly type: string;
  readonly isImage: boolean;
  /** 图片缩略图 objectURL（非图片为 null） */
  readonly previewUrl: string | null;
  readonly status: FileItemStatus;
  /** 上传进度 0–100（仅 uploading 有意义） */
  readonly progress: number;
  /** 上传成功后的远端地址（未完成/失败为空串） */
  readonly url: string;
  /** 上传失败原因（仅 status=error 非空） */
  readonly error: string;
}

/** upload 回调的第二个入参：中止信号 + 进度上报 */
export interface FileUploadContext {
  /** 条目被移除/重置/重传时触发，透传给 fetch 等请求以取消在途上传 */
  signal: AbortSignal;
  /** 上报上传进度（0–100），驱动条目进度条与 x-upload-progress */
  onProgress: (percent: number) => void;
}

/** upload 返回值：直接给 URL 字符串，或 { url } 对象 */
export type FileUploadResult = string | { url: string };

/** 独立上传回调：单文件上传并返回可提交的 URL */
export type FileUploadFn = (
  file: File,
  context: FileUploadContext,
) => FileUploadResult | Promise<FileUploadResult>;

interface InternalItem extends FileInputItem {
  previewUrl: string | null;
  status: FileItemStatus;
  progress: number;
  url: string;
  error: string;
}

class XFileInput extends XBaseElement {
  static tag = 'x-file-input';
  static formAssociated = true;

  static properties: Record<string, PropertyOptions> = {
    /** 接受的文件类型（同原生 input accept，如 `.png,image/*`；拖入文件同样按此过滤） */
    accept: { type: 'String', default: '' },
    /** 允许多选文件（反射；再次选择/拖入追加到列表，单选则替换） */
    multiple: { type: 'Boolean', reflect: true, default: false },
    /** 启用拖拽选择区域，拖文件到组件上放下即选（反射） */
    drag: { type: 'Boolean', reflect: true, default: false },
    /** 已选文件以缩略图列表展示，图片缩略图点击可弹窗放大预览（反射） */
    thumbnail: { type: 'Boolean', reflect: true, default: false },
    /** 禁用状态（反射） */
    disabled: { type: 'Boolean', reflect: true, default: false },
    /** 必填（原生 FCCE 校验，反射） */
    required: { type: 'Boolean', reflect: true, default: false },
    /** 表单字段名（反射，FormData 键；upload 模式下键对应 URL 字符串） */
    name: { type: 'String', reflect: true, default: '' },
    /** 选择按钮文案（默认「选择文件」） */
    buttonLabel: { type: 'String', default: '选择文件' },
    /** 未选择文件时的占位文案 */
    placeholder: { type: 'String', default: '未选择任何文件' },
    /** 强调色（反射） */
    color: { type: 'String', reflect: true, default: 'primary' },
    /** 尺寸档位（反射） */
    size: { type: 'String', reflect: true, default: 'md' },
    /** 字段标签 / 无障碍名 */
    label: { type: 'String', default: '' },
  };

  static styles = [fileStyles];

  declare accept: string;
  declare multiple: boolean;
  declare drag: boolean;
  declare thumbnail: boolean;
  declare disabled: boolean;
  declare required: boolean;
  declare name: string;
  declare buttonLabel: string;
  declare placeholder: string;
  declare color: FileInputColor;
  declare size: FileInputSize;
  declare label: string;

  private __items: InternalItem[] = [];
  private __seq = 0;
  private __controllers = new Map<string, AbortController>();
  private __upload?: FileUploadFn;
  private __dragDepth = 0;
  private __previewId?: string;
  private __display!: Signal<string>;
  private internals!: ElementInternals;

  constructor() {
    super();
    this.attachShadow({ mode: 'open', delegatesFocus: true });
    this.internals = this.attachInternals();
    this.__display = this.__signal(this.placeholder);
    // 升级前迁移：upload 是访问器而非声明属性，基座通用快照管不到（同 x-select.options）
    const self = this as unknown as { upload?: FileUploadFn };
    if (Object.hasOwn(this, 'upload')) {
      const pre = self.upload;
      delete self.upload;
      this.upload = pre;
    }
  }

  /** 独立上传回调（非 attribute；配置后选中即自动上传，表单值变为返回的 URL） */
  get upload(): FileUploadFn | undefined {
    return this.__upload;
  }
  set upload(fn: FileUploadFn | undefined) {
    this.__upload = typeof fn === 'function' ? fn : undefined;
    if (this.__upload) {
      // 先选后配：把尚无归属的条目补上传
      const pending = this.__items.filter((it) => it.status === 'ready');
      if (pending.length) {
        for (const item of pending) this.__startUpload(item);
        this.__refresh();
      }
    }
    this.requestUpdate();
  }

  /** 已选原始文件数组（只读快照，含上传中/失败项） */
  get files(): File[] {
    return this.__items.map((it) => it.file);
  }

  /** 条目快照数组（含缩略图/状态/进度/远端 URL 等） */
  get items(): FileInputItem[] {
    return this.__items.map((it) => this.__snapshot(it));
  }

  /** 已上传成功条目的 URL 数组（upload 模式下即表单提交值） */
  get urls(): string[] {
    return this.__items.filter((it) => it.status === 'done' && it.url).map((it) => it.url);
  }

  /** 是否仍有文件正在上传 */
  get uploading(): boolean {
    return this.__items.some((it) => it.status === 'uploading');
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
    return html`<div class="wrap" part="wrap">
      <div class="field" part="field">
        <button class="btn" part="button" type="button" disabled=${this.derive(() => this.disabled)}>
          <x-icon name="upload" size="16px"></x-icon><span>${this.derive(() => this.buttonLabel)}</span>
        </button>
        <span class="text" part="text">${() => this.__display.value}</span>
        <span class="hint" part="hint">拖拽文件到此处即可选择</span>
        <input class="native" part="native" type="file" />
      </div>
      <ul class="list" part="list" aria-label="已选文件" hidden></ul>
      <x-dialog class="preview" part="preview" width="min(92vw, 960px)">
        <div class="preview-body" part="preview-body">
          <img class="preview-img" part="preview-img" alt="" />
        </div>
      </x-dialog>
    </div>`;
  }

  protected firstUpdated(): void {
    const native = this.__el();
    native.multiple = this.multiple;
    native.accept = this.accept ?? '';
    native.addEventListener('change', this.__onChange);
    this.shadowRoot!.querySelector('.btn')!.addEventListener('click', this.__onBtnClick);
    // drag 事件监听落在 shadowRoot：无论目标在按钮/文字/列表都能冒泡到这里，不受 composed 影响
    this.shadowRoot!.addEventListener('dragenter', this.__onDragEnter as EventListener);
    this.shadowRoot!.addEventListener('dragover', this.__onDragOver as EventListener);
    this.shadowRoot!.addEventListener('dragleave', this.__onDragLeave);
    this.shadowRoot!.addEventListener('drop', this.__onDrop as EventListener);
    this.__previewImg().addEventListener('click', () => this.__previewDialog()?.hide());
    this.__refresh(false);
  }

  protected override updated(): void {
    const native = this.shadowRoot?.querySelector<HTMLInputElement>('.native');
    if (native) {
      native.multiple = this.multiple;
      native.accept = this.accept ?? '';
    }
    if (!this.drag) {
      this.__dragDepth = 0;
      this.__setDragover(false);
    }
    // 切换 thumbnail / multiple / upload 都会影响列表显隐与条目呈现
    this.__renderList();
    this.__syncDisplay();
    this.__syncFormState();
  }

  override disconnectedCallback(): void {
    const native = this.shadowRoot?.querySelector('input');
    if (native) native.removeEventListener('change', this.__onChange);
    // 预览浮层随宿主断开而收起（x-dialog 自身会释放滚动锁/焦点）
    this.__previewDialog()?.hide();
    super.disconnectedCallback();
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  /** 清空全部选择（中止在途上传、释放缩略图 URL） */
  reset(): void {
    const native = this.shadowRoot?.querySelector<HTMLInputElement>('.native');
    if (native) native.value = '';
    this.__clearItems();
    this.__refresh();
  }

  /** 移除指定条目（id 取自 items[].id）；移除上传中的条目会中止其请求 */
  removeItem(id: string): void {
    const idx = this.__items.findIndex((it) => it.id === id);
    if (idx < 0) return;
    const [item] = this.__items.splice(idx, 1);
    this.__disposeItem(item);
    if (this.__previewId === id) this.__closePreview();
    this.__refresh();
  }

  /** 重试失败条目；不传 id 则重试全部失败项（非 upload 模式无效果） */
  retry(id?: string): void {
    if (typeof this.__upload !== 'function') return;
    const targets = id
      ? this.__items.filter((it) => it.id === id && it.status === 'error')
      : this.__items.filter((it) => it.status === 'error');
    if (!targets.length) return;
    for (const item of targets) this.__startUpload(item);
    this.__refresh();
  }

  private __el(): HTMLInputElement {
    return this.shadowRoot!.querySelector<HTMLInputElement>('.native')!;
  }

  private __list(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('.list') ?? null;
  }

  private __previewImg(): HTMLImageElement {
    return this.shadowRoot!.querySelector<HTMLImageElement>('.preview-img')!;
  }

  private __previewDialog(): (HTMLElement & { title: string; show(): void; hide(): void }) | null {
    return (
      this.shadowRoot?.querySelector<HTMLElement & { title: string; show(): void; hide(): void }>(
        'x-dialog.preview',
      ) ?? null
    );
  }

  private __onBtnClick = (): void => {
    if (this.disabled) return;
    this.__el().click();
  };

  private __onChange = (): void => {
    const native = this.__el();
    const files = Array.from(native.files ?? []);
    // 清空原生值：使下一次重选同一文件也能触发 change（已取到 File 对象，不受影响）
    native.value = '';
    this.__ingest(files);
  };

  /* ------------------------------ 拖拽选择 ------------------------------ */

  private __hasFiles(event: DragEvent): boolean {
    const dt = event.dataTransfer;
    if (!dt) return false;
    return Array.from(dt.types ?? []).includes('Files');
  }

  private __onDragEnter = (event: DragEvent): void => {
    if (!this.drag || !this.__hasFiles(event)) return;
    event.preventDefault();
    this.__dragDepth++;
    if (!this.disabled) this.__setDragover(true);
  };

  private __onDragOver = (event: DragEvent): void => {
    if (!this.drag || !this.__hasFiles(event)) return;
    // 必须 preventDefault 才允许 drop；禁用时给出 not-allowed 光标
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = this.disabled ? 'none' : 'copy';
    this.__setDragover(!this.disabled);
  };

  private __onDragLeave = (): void => {
    if (!this.drag || this.__dragDepth <= 0) return;
    this.__dragDepth--;
    if (this.__dragDepth === 0) this.__setDragover(false);
  };

  private __onDrop = (event: DragEvent): void => {
    if (!this.drag) return;
    event.preventDefault();
    this.__dragDepth = 0;
    this.__setDragover(false);
    if (this.disabled) return;
    const dt = event.dataTransfer;
    if (!dt) return;
    const files = Array.from(dt.files ?? []);
    if (files.length) this.__ingest(files);
  };

  private __setDragover(on: boolean): void {
    this.shadowRoot?.querySelector('.field')?.classList.toggle('dragover', on);
  }

  /* ------------------------------ 选择与校验 ------------------------------ */

  /** 按 accept 过滤（扩展名 / 类型通配 / MIME），命中返回 true */
  private __matchAccept(file: File): boolean {
    const raw = (this.accept || '').trim();
    if (!raw) return true;
    const name = (file.name || '').toLowerCase();
    const type = (file.type || '').toLowerCase();
    return raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .some((tok) => {
        if (tok.startsWith('.')) return name.endsWith(tok);
        if (tok === '*' || tok === '*/*') return true;
        if (tok.endsWith('/*')) return type.startsWith(tok.slice(0, -1));
        return type === tok;
      });
  }

  private __ingest(files: File[]): void {
    if (this.disabled || !files.length) return;
    const accepted: File[] = [];
    const rejected: File[] = [];
    for (const f of files) (this.__matchAccept(f) ? accepted : rejected).push(f);
    if (rejected.length) this.__reject(rejected, 'accept');
    if (!accepted.length) return;
    let picked = accepted;
    if (!this.multiple && picked.length > 1) {
      this.__reject(picked.slice(1), 'multiple');
      picked = picked.slice(0, 1);
    }
    // 单选替换旧列表；多选追加（重复选择/拖入累积）
    if (!this.multiple) this.__clearItems();
    const added: InternalItem[] = [];
    for (const file of picked) {
      const isImage = isImageFile(file);
      let previewUrl: string | null = null;
      if (isImage && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        try {
          previewUrl = URL.createObjectURL(file);
        } catch {
          previewUrl = null;
        }
      }
      const item: InternalItem = {
        id: `f${++this.__seq}`,
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        isImage,
        previewUrl,
        status: 'ready',
        progress: 0,
        url: '',
        error: '',
      };
      this.__items.push(item);
      added.push(item);
    }
    if (typeof this.__upload === 'function') {
      for (const item of added) this.__startUpload(item);
    }
    this.__refresh();
  }

  private __reject(files: File[], reason: 'accept' | 'multiple'): void {
    this.dispatchEvent(
      new CustomEvent('x-reject', { bubbles: true, composed: true, detail: { files, reason } }),
    );
  }

  /* ------------------------------ 上传状态机 ------------------------------ */

  private __startUpload(item: InternalItem): void {
    const fn = this.__upload;
    if (typeof fn !== 'function') return;
    const prev = this.__controllers.get(item.id);
    if (prev) prev.abort();
    const controller = new AbortController();
    this.__controllers.set(item.id, controller);
    item.status = 'uploading';
    item.progress = 0;
    item.url = '';
    item.error = '';
    const snapshot = (): FileInputItem => this.__snapshot(item);
    const context: FileUploadContext = {
      signal: controller.signal,
      onProgress: (percent: number) => {
        if (!this.__items.includes(item) || controller.signal.aborted) return;
        const n = Number(percent);
        item.progress = Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
        this.__updateProgress(item);
        this.dispatchEvent(
          new CustomEvent('x-upload-progress', {
            bubbles: true,
            composed: true,
            detail: { file: item.file, item: snapshot(), progress: item.progress },
          }),
        );
      },
    };
    this.dispatchEvent(
      new CustomEvent('x-upload-start', {
        bubbles: true,
        composed: true,
        detail: { file: item.file, item: snapshot() },
      }),
    );
    Promise.resolve()
      .then(() => fn(item.file, context))
      .then((result) => {
        if (!this.__items.includes(item) || controller.signal.aborted) return;
        const url =
          typeof result === 'string'
            ? result
            : result && typeof result === 'object'
              ? String((result as { url?: unknown }).url ?? '')
              : '';
        if (!url) throw new Error('上传结果缺少 url');
        item.status = 'done';
        item.url = url;
        item.progress = 100;
        item.error = '';
        this.__controllers.delete(item.id);
        this.dispatchEvent(
          new CustomEvent('x-upload-success', {
            bubbles: true,
            composed: true,
            detail: { file: item.file, item: snapshot(), url },
          }),
        );
        this.__refresh();
      })
      .catch((err: unknown) => {
        // 条目已被移除 / 重传中止：静默丢弃陈旧结果
        if (!this.__items.includes(item) || controller.signal.aborted) return;
        this.__controllers.delete(item.id);
        const message =
          err instanceof Error ? err.message : typeof err === 'string' ? err : '上传失败';
        item.status = 'error';
        item.error = message || '上传失败';
        item.progress = 0;
        this.dispatchEvent(
          new CustomEvent('x-upload-error', {
            bubbles: true,
            composed: true,
            detail: { file: item.file, item: snapshot(), error: item.error },
          }),
        );
        this.__refresh();
      });
  }

  /* ------------------------------ 状态同步 ------------------------------ */

  private __snapshot(it: InternalItem): FileInputItem {
    return {
      id: it.id,
      file: it.file,
      name: it.name,
      size: it.size,
      type: it.type,
      isImage: it.isImage,
      previewUrl: it.previewUrl,
      status: it.status,
      progress: it.progress,
      url: it.url,
      error: it.error,
    };
  }

  /** 列表变更/上传状态落定后的统一刷新：视图 + 表单值/校验 + x-change */
  private __refresh(emit = true): void {
    this.__renderList();
    this.__syncDisplay();
    this.__syncFormState();
    if (emit) this.__emitChange();
  }

  private __emitChange(): void {
    this.dispatchEvent(
      new CustomEvent('x-change', {
        bubbles: true,
        composed: true,
        detail: { files: this.files, items: this.items, urls: this.urls },
      }),
    );
  }

  private __shouldShowList(): boolean {
    return this.thumbnail || this.multiple || typeof this.__upload === 'function';
  }

  /** 摘要文案：无列表态（旧版单文件）显示文件名；有列表时文字让位、由列表呈现 */
  private __syncDisplay(): void {
    const n = this.__items.length;
    const showList = n > 0 && this.__shouldShowList();
    const text = this.shadowRoot?.querySelector<HTMLElement>('.text');
    if (text) text.hidden = showList;
    if (!n) {
      this.__display.value = this.placeholder;
      return;
    }
    if (showList) {
      this.__display.value = '';
      return;
    }
    this.__display.value =
      n === 1 ? this.__items[0].name : `${this.__items[0].name} 等 ${n} 个文件`;
  }

  /** 表单值（FCCE）与校验态：upload 模式提交 URL，上传中/失败经 customError 拦住表单提交 */
  private __syncFormState(): void {
    const key = this.name || 'file';
    const uploadMode = typeof this.__upload === 'function';
    if (uploadMode) {
      const urls = this.urls;
      if (urls.length) {
        const fd = new FormData();
        for (const u of urls) fd.append(key, u);
        this.internals.setFormValue(fd);
      } else {
        this.internals.setFormValue(null);
      }
    } else if (this.__items.length) {
      const fd = new FormData();
      for (const it of this.__items) fd.append(key, it.file, it.file.name);
      this.internals.setFormValue(fd);
    } else {
      this.internals.setFormValue(null);
    }
    const anchor = this.shadowRoot?.querySelector<HTMLInputElement>('.native') ?? undefined;
    const hasFiles = this.__items.length > 0;
    if (this.required && !hasFiles) {
      this.internals.setValidity({ valueMissing: true }, '请选择文件', anchor);
      return;
    }
    if (!uploadMode) {
      this.internals.setValidity({});
      return;
    }
    const pending = this.__items.filter((it) => it.status === 'uploading' || it.status === 'ready').length;
    const failed = this.__items.filter((it) => it.status === 'error');
    if (pending) {
      this.internals.setValidity(
        { customError: true },
        `文件上传中，请稍候（还有 ${pending} 个）`,
        anchor,
      );
    } else if (failed.length) {
      this.internals.setValidity(
        { customError: true },
        failed.length === 1 ? `「${failed[0].name}」上传失败` : `${failed.length} 个文件上传失败`,
        anchor,
      );
    } else {
      this.internals.setValidity({});
    }
  }

  /* ------------------------------ 列表渲染 ------------------------------ */

  /** 模板引擎无循环，条目列表命令式构建（同 x-select 弹层范式） */
  private __renderList(): void {
    const list = this.__list();
    if (!list) return;
    const show = this.__items.length > 0 && this.__shouldShowList();
    list.hidden = !show;
    list.textContent = '';
    if (!show) return;
    for (const item of this.__items) list.appendChild(this.__buildItem(item));
  }

  private __buildItem(item: InternalItem): HTMLLIElement {
    const li = document.createElement('li');
    li.className = 'item';
    li.setAttribute('part', 'item');
    li.dataset.id = item.id;
    li.dataset.status = item.status;

    if (this.thumbnail) {
      if (item.isImage && item.previewUrl) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'thumb';
        btn.setAttribute('part', 'thumb');
        btn.setAttribute('aria-label', `预览 ${item.name}`);
        const img = document.createElement('img');
        img.src = item.previewUrl;
        img.alt = '';
        img.loading = 'lazy';
        img.draggable = false;
        btn.appendChild(img);
        btn.addEventListener('click', () => this.__openPreview(item));
        li.appendChild(btn);
      } else {
        const box = document.createElement('span');
        box.className = 'thumb thumb-file';
        box.setAttribute('part', 'thumb');
        const icon = document.createElement('x-icon');
        icon.setAttribute('name', 'file');
        icon.setAttribute('size', '22px');
        box.appendChild(icon);
        li.appendChild(box);
      }
    }

    const info = document.createElement('div');
    info.className = 'info';
    info.setAttribute('part', 'item-info');
    const name = document.createElement('span');
    name.className = 'name';
    name.setAttribute('part', 'name');
    name.textContent = item.name;
    name.title = item.name;
    info.appendChild(name);

    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.setAttribute('part', 'meta');
    if (item.status === 'uploading') {
      meta.textContent = item.progress > 0 ? `上传中 ${Math.round(item.progress)}%` : '上传中…';
      const bar = document.createElement('div');
      bar.className = 'bar' + (item.progress > 0 ? '' : ' indeterminate');
      bar.setAttribute('part', 'progress');
      const fill = document.createElement('i');
      if (item.progress > 0) fill.style.width = `${item.progress}%`;
      bar.appendChild(fill);
      info.append(meta, bar);
    } else if (item.status === 'error') {
      meta.textContent = item.error || '上传失败';
      info.appendChild(meta);
    } else if (item.status === 'done') {
      meta.textContent = `${formatSize(item.size)} · 已上传`;
      info.appendChild(meta);
    } else {
      meta.textContent = formatSize(item.size);
      info.appendChild(meta);
    }
    li.appendChild(info);

    const acts = document.createElement('div');
    acts.className = 'acts';
    acts.setAttribute('part', 'actions');
    if (item.status === 'error' && typeof this.__upload === 'function') {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'act retry';
      retryBtn.setAttribute('part', 'retry');
      retryBtn.textContent = '重试';
      retryBtn.title = `重试上传 ${item.name}`;
      retryBtn.disabled = this.disabled;
      retryBtn.addEventListener('click', () => this.retry(item.id));
      acts.appendChild(retryBtn);
    }
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'act remove';
    removeBtn.setAttribute('part', 'remove');
    removeBtn.setAttribute('aria-label', `移除 ${item.name}`);
    removeBtn.title = '移除';
    removeBtn.disabled = this.disabled;
    const closeIcon = document.createElement('x-icon');
    closeIcon.setAttribute('name', 'close');
    closeIcon.setAttribute('size', '14px');
    removeBtn.appendChild(closeIcon);
    removeBtn.addEventListener('click', () => this.removeItem(item.id));
    acts.appendChild(removeBtn);
    li.appendChild(acts);
    return li;
  }

  /** 进度上报只就地改进度条/文案，不重建整表（避免打断焦点与缩略图） */
  private __updateProgress(item: InternalItem): void {
    const row = this.__list()?.querySelector<HTMLElement>(`.item[data-id="${item.id}"]`);
    if (!row) {
      this.__renderList();
      return;
    }
    const meta = row.querySelector<HTMLElement>('.meta');
    const bar = row.querySelector<HTMLElement>('.bar');
    const fill = bar?.querySelector<HTMLElement>('i');
    const p = Math.max(0, Math.min(100, item.progress));
    if (meta) meta.textContent = p > 0 ? `上传中 ${Math.round(p)}%` : '上传中…';
    if (bar) bar.classList.toggle('indeterminate', p <= 0);
    if (fill) fill.style.width = p > 0 ? `${p}%` : '';
  }

  /* ------------------------------ 缩略图预览 ------------------------------ */

  private __openPreview(item: InternalItem): void {
    if (!item.previewUrl) return;
    const dlg = this.__previewDialog();
    const img = this.__previewImg();
    if (!dlg || !img) return;
    img.src = item.previewUrl;
    img.alt = item.name;
    dlg.title = item.name;
    this.__previewId = item.id;
    dlg.show();
  }

  private __closePreview(): void {
    this.__previewId = undefined;
    const dlg = this.__previewDialog();
    if (dlg) {
      dlg.hide();
      const img = this.__previewImg();
      img.removeAttribute('src');
      img.alt = '';
    }
  }

  /* ------------------------------ 清理 ------------------------------ */

  private __disposeItem(item: InternalItem): void {
    const ctrl = this.__controllers.get(item.id);
    if (ctrl) {
      ctrl.abort();
      this.__controllers.delete(item.id);
    }
    if (
      item.previewUrl &&
      typeof URL !== 'undefined' &&
      typeof URL.revokeObjectURL === 'function'
    ) {
      URL.revokeObjectURL(item.previewUrl);
    }
    item.previewUrl = null;
  }

  private __clearItems(): void {
    for (const it of this.__items) this.__disposeItem(it);
    this.__items = [];
    if (this.__previewId) this.__closePreview();
  }
}

/** 图片判定：优先 MIME，再按常见扩展名兜底（拖入的无 type 文件也能识别） */
function isImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(file.name || '');
}

/** 人类可读文件大小 */
function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 10 ? v.toFixed(0) : v.toFixed(1)} ${units[i]}`;
}

declare global {
  interface HTMLElementTagNameMap {
    'x-file-input': XFileInput;
  }
}

export { XFileInput };
export default define(XFileInput);
