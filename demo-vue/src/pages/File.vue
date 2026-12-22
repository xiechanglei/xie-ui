<script setup lang="ts">
// FileUpload 文件选择/上传：拖拽选择、缩略图放大预览、多文件累积、独立上传（URL 交表单）。
// 交互演示由 :setup 以原生 DOM 绑定（script 片段仅展示）；静态示例只给 source。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

const BASIC_SOURCE = `<x-file-input id="file-basic" name="avatar"></x-file-input>
<p id="file-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">未选择</p>`;
const setupFileBasic = (root: HTMLElement) => {
  const f = root.querySelector('#file-basic');
  const out = root.querySelector('#file-out');
  if (!f) return;
  f.addEventListener('x-change', (e) => {
    const files = (e as CustomEvent<{ files: File[] }>).detail.files;
    if (out) out.textContent = files.length ? '已选 ' + files.length + ' 个：' + files.map((x) => x.name).join('、') : '未选择';
  });
};

const DRAG_SOURCE = `<x-file-input id="file-drag" drag multiple accept="image/*,.pdf" button-label="选择或拖入文件"></x-file-input>
<p id="file-drag-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">把文件拖到虚线区域，或点按钮选择</p>`;
const setupFileDrag = (root: HTMLElement) => {
  const f = root.querySelector('#file-drag');
  const out = root.querySelector('#file-drag-out');
  if (!f || !out) return;
  f.addEventListener('x-change', (e) => {
    const files = (e as CustomEvent<{ files: File[] }>).detail.files;
    out.textContent = files.length ? '已选 ' + files.length + ' 个：' + files.map((x) => x.name).join('、') : '未选择';
  });
  f.addEventListener('x-reject', (e) => {
    const { files, reason } = (e as CustomEvent<{ files: File[]; reason: string }>).detail;
    out.textContent = '已拒收 ' + files.length + ' 个文件（' + (reason === 'accept' ? '类型不符' : '仅允许单选') + '）';
  });
};

const THUMB_SOURCE = `<x-file-input accept="image/*" multiple thumbnail button-label="选择图片"></x-file-input>`;
const THUMB_SCRIPT = `// 图片条目会生成 objectURL 缩略图；点击缩略图用 x-dialog 弹窗放大，Esc / 点遮罩 / 再点图片关闭`;

const MULTI_SOURCE = `<x-file-input id="file-multi" multiple button-label="选择文件"></x-file-input>
<p id="file-multi-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">可多次选择，列表累加；每项右侧可移除</p>`;
const setupFileMulti = (root: HTMLElement) => {
  const f = root.querySelector('#file-multi');
  const out = root.querySelector('#file-multi-out');
  if (!f || !out) return;
  f.addEventListener('x-change', (e) => {
    const { files, items } = (e as CustomEvent<{ files: File[]; items: Array<{ id: string }> }>).detail;
    out.textContent = files.length
      ? '共 ' + files.length + ' 个（条目 id：' + items.map((x) => x.id).join(', ') + '）'
      : '可多次选择，列表累加；每项右侧可移除';
  });
};

const UPLOAD_SOURCE = `<x-form id="file-upload-form">
  <x-form-item label="附件" name="attachment" required>
    <x-file-input id="file-upload" name="attachment" multiple drag thumbnail accept="image/*,.pdf" button-label="选择附件"></x-file-input>
  </x-form-item>
  <x-form-footer>
    <x-button command="submit">提交</x-button>
  </x-form-footer>
</x-form>
<p id="file-upload-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">选中即独立上传；上传完成前点提交会被校验拦下</p>`;
const UPLOAD_SCRIPT = `const el = document.querySelector("#file-upload");
const form = document.querySelector("#file-upload-form");

// upload 回调返回可提交的 URL；signal 可透传给 fetch，onProgress 可驱动进度条
el.upload = async (file, { signal, onProgress }) => {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body, signal });
  const data = await res.json();
  onProgress(100);
  return data.url;
};

// 上传全部完成后校验才放行，此时 values.attachment 是 URL（多文件为 URL 数组）
form.addEventListener("x-submit", (e) => console.log(e.detail.values));`;

type UploadFileEl = HTMLElement & {
  upload?: (file: File, ctx: { signal: AbortSignal; onProgress: (n: number) => void }) => Promise<string>;
  validationMessage?: string;
};

const setupFileUpload = (root: HTMLElement) => {
  const el = root.querySelector('#file-upload') as UploadFileEl | null;
  const form = root.querySelector('#file-upload-form');
  const out = root.querySelector('#file-upload-out');
  if (!el) return;
  // 演示用模拟上传：分步推进进度后返回假 URL（真实项目里换成 fetch / XHR）
  el.upload = async (file, { onProgress }) => {
    for (let p = 20; p <= 100; p += 20) {
      await new Promise((resolve) => setTimeout(resolve, 180));
      onProgress(p);
    }
    return 'https://cdn.example.com/' + encodeURIComponent(file.name);
  };
  form?.addEventListener('x-submit', (e) => {
    const values = (e as CustomEvent<{ values: Record<string, unknown> }>).detail.values;
    if (out) out.textContent = 'x-submit：' + JSON.stringify(values);
  });
  form?.addEventListener('x-invalid', () => {
    if (out) out.textContent = '提交被拦下：' + (el.validationMessage || '校验未通过');
  });
};

const RESET_SOURCE = `<x-file-input id="file-reset" multiple drag thumbnail accept="image/*"></x-file-input>
<x-button id="file-reset-btn" size="sm" style="margin-left: 12px">清空</x-button>`;
const setupFileReset = (root: HTMLElement) => {
  const f = root.querySelector('#file-reset') as unknown as { reset: () => void } | null;
  if (!f) return;
  root.querySelector('#file-reset-btn')?.addEventListener('click', () => f.reset());
};

// API（严格对齐 src/components/file-input/x-file-input.ts）
const FILE_PROPS_ROWS = [
  ['accept', '限定文件类型（透传原生，如 image/*、.pdf；拖入文件同样按此过滤）', 'string', "''"],
  ['multiple', '允许多选（反射）；再次选择/拖入追加到列表，单选则替换', 'boolean', 'false'],
  ['drag', '启用拖拽选择区域，拖文件到组件上放下即选（反射）', 'boolean', 'false'],
  ['thumbnail', '已选文件以缩略图列表展示，图片缩略图点击可弹窗放大（反射）', 'boolean', 'false'],
  ['name', '表单名（反射；FormData 键，upload 模式下对应 URL）', 'string', "'file'"],
  ['button-label', '按钮文案（property buttonLabel）', 'string', "'选择文件'"],
  ['placeholder', '未选择时的提示文案', 'string', "'未选择任何文件'"],
  ['color', '按钮语义色（反射）', "'primary' | … | 'info'", "'primary'"],
  ['size', '尺寸（反射）', "'sm' | 'md' | 'lg'", "'md'"],
  ['disabled / required / label', '禁用 / 必填校验 / 无障碍名', '—', '—'],
];
const FILE_MEMBERS_ROWS = [
  ['files（只读）', '当前所选原始文件数组 File[]（含上传中/失败项）'],
  ['items（只读）', '条目快照数组 FileInputItem[]（含 id/status/progress/url/error/previewUrl/isImage）'],
  ['urls（只读）', '已上传成功条目的 URL 字符串数组（upload 模式下即表单值）'],
  ['uploading（只读）', '是否仍有条目正在上传'],
  ['upload（property）', '独立上传回调 (file, { signal, onProgress }) => url | Promise<url>；非 attribute，选中即自动上传'],
  ['form（只读）', '所属 form（FCCE）'],
  ['reset()', '清空全部选择（中止在途上传、释放缩略图 objectURL）'],
  ['removeItem(id)', '移除指定条目（上传中的条目会中止请求）'],
  ['retry(id?)', '重试失败条目；不传 id 重试全部失败项'],
  ['x-change', '列表或表单值变化派发，detail:{ files, items, urls }'],
  ['x-upload-start / x-upload-progress / x-upload-success / x-upload-error', '上传过程事件，detail:{ file, item, progress?, url?, error? }'],
  ['x-reject', "被 accept 或单选限制拒收时派发，detail:{ files, reason: 'accept' | 'multiple' }"],
];
</script>

<template>
  <div>
    <h1>FileUpload 文件上传</h1>
    <p class="lead">包一个隐藏的原生 <code>input[type=file]</code>：系统文件选择框、accept 过滤、多选、无障碍全白送。支持 <code>drag</code> 拖拽选择、<code>thumbnail</code> 缩略图列表（图片点击弹窗放大）、<code>multiple</code> 多次选择累积列表，以及 <code>upload</code> 回调驱动的独立上传。因浏览器安全限制 <code>files</code> 不能程序化写入，故组件是「只读输出」——用 <code>files</code>/<code>items</code> 读取、<code>reset()</code>/<code>removeItem()</code> 清空或移除。</p>

    <h2>引入</h2>
    <p>入口只做注册，引入后可直接在模板里书写 <code>x-file-input</code> 标签（Vue 侧配置见「介绍」页）。</p>
    <CodeBlock code="import '@xie-work/xie-ui';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础用法"
      desc="选完在按钮右侧显示文件名；监听 x-change 读 files"
      :column="true"
      :source="BASIC_SOURCE"
      :script='`
const f = document.querySelector("#file-basic");
const out = document.querySelector("#file-out");
f.addEventListener("x-change", (e) => {
  const files = e.detail.files;
  out.textContent = files.length ? "已选 " + files.length + " 个：" + files.map((x) => x.name).join("、") : "未选择";
});
`'
      :setup="setupFileBasic"
    />

    <Demo
      title="拖拽选择 drag"
      desc="组件变成虚线拖放区：拖入即选，按 accept 过滤，被拒文件派发 x-reject"
      :column="true"
      :source="DRAG_SOURCE"
      :script='`
const el = document.querySelector("#file-drag");
el.addEventListener("x-reject", (e) => {
  console.log("被拒文件", e.detail.files, "原因", e.detail.reason);
});
`'
      :setup="setupFileDrag"
    />

    <Demo
      title="缩略图 + 点击放大 preview"
      desc="thumbnail 以缩略图列表展示；图片点击用 x-dialog 弹窗放大显示"
      :source="THUMB_SOURCE"
      :script="THUMB_SCRIPT"
    />

    <Demo
      title="多文件上传 multiple"
      desc="多次选择/拖入会追加成列表，每项可单独移除"
      :column="true"
      :source="MULTI_SOURCE"
      :script='`
const el = document.querySelector("#file-multi");
el.addEventListener("x-change", (e) => {
  console.log(e.detail.files, e.detail.items);
});
`'
      :setup="setupFileMulti"
    />

    <Demo
      title="独立上传（上传完成把 URL 交给 form）"
      desc="配置 upload 回调：选中即逐个独立上传；上传中/失败由 FCCE 校验拦住提交，全部成功后表单提交 URL"
      :column="true"
      :source="UPLOAD_SOURCE"
      :script="UPLOAD_SCRIPT"
      :setup="setupFileUpload"
    />

    <Demo
      title="语义色 color & 尺寸 size"
      desc="按钮取语义色；size 三档"
      :source='`
<x-file-input color="success"></x-file-input>
<x-file-input color="danger" size="sm"></x-file-input>
<x-file-input color="info" size="lg"></x-file-input>
`'
    />

    <Demo
      title="禁用 & 自定义文案"
      desc="disabled 半透明；button-label / placeholder 可自定义"
      :source='`
<x-file-input disabled></x-file-input>
<x-file-input button-label="上传附件" placeholder="支持 pdf / doc，≤10MB"></x-file-input>
`'
    />

    <Demo
      title="重置"
      desc="reset() 清空全部条目，同时中止在途上传并释放缩略图 URL"
      :column="true"
      :source="RESET_SOURCE"
      :script='`
const fileEl = document.querySelector("#file-reset");
document.querySelector("#file-reset-btn").addEventListener("click", () => fileEl.reset());
`'
      :setup="setupFileReset"
    />

    <h2>设计约定</h2>
    <p>出于安全，浏览器禁止脚本设置 <code>input[type=file]</code> 的 value，因此本组件不提供 value 写入，只读 <code>files</code>/<code>items</code>、可 <code>reset()</code>/<code>removeItem()</code>。未配置 <code>upload</code> 时，表单关联下每个文件以 name 为键 append 进 FormData（multiple 同名多次出现）。</p>
    <p><strong>独立上传与表单提交：</strong>配置 <code>upload</code> 回调后，文件在<strong>选中那一刻</strong>就逐项独立开始上传，不挂靠表单提交动作；组件只托管状态机与表单值，不内置请求层（发请求、鉴权、取消由回调里的 <code>signal</code> 自行处理）。上传进行中或失败时，组件通过 FCCE 写入 <code>customError</code>（「文件上传中…」/「xx 上传失败」），<code>x-form</code> 的 validate/submit 与原生 form 校验都会自然拦截提交，无需 beforeSubmit 钩子；全部成功后校验放行，<code>urls</code> 即为表单值（<code>x-form</code> 的 values/formData 也取 URL 字符串而非原始 File）。</p>
    <p><strong>列表与过滤：</strong><code>multiple</code> 下再次选择/拖入是追加，单选则替换旧条目；<code>accept</code> 对选择框与拖拽同时生效，被拒文件派发 <code>x-reject</code>（detail.reason 为 <code>accept</code> 或 <code>multiple</code>）。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes" :columns="['属性', '说明', '类型', '默认值']" :rows="FILE_PROPS_ROWS" />
    <ApiTable title="成员 / 方法 / 事件" :columns="['名称', '说明']" :rows="FILE_MEMBERS_ROWS" />
  </div>
</template>
