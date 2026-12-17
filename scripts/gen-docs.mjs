/**
 * gen-docs.mjs —— 从 demo-vue 文档站源码提取生成 Markdown 文档（docs/*.md + docs/README.md + llms.txt）。
 *
 * 数据源（与文档站完全同源，单一真源升级即同步）：
 * - demo-vue/src/menu.ts                        → 分类 / 页面顺序 / 标题 / 组件标签
 * - demo-vue/src/pages/<Page>.vue               → 页面正文、<Demo> 示例源码与原生脚本、<CodeBlock> 片段、<ApiTable> API 表
 *
 * 页面 SFC 的 <script setup> 中的常量/计算表达式（如 BASIC_SOURCE、T_PROPS_ROWS）会在沙箱里求值，
 * 用来解析模板上的 :source / :rows / :columns / :code 绑定；因此生成结果与文档站渲染内容一致。
 *
 * 跑法：node scripts/gen-docs.mjs（或 npm run gen:docs），产物写入 docs/ 与仓库根 llms.txt。
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseSfc } from '@vue/compiler-sfc';
import * as compilerDom from '@vue/compiler-dom';

const root = fileURLToPath(new URL('../', import.meta.url));
const pagesDir = path.join(root, 'demo-vue/src/pages');
const docsDir = path.join(root, 'docs');

/* -------------------------------------------------------------------------- */
/* 菜单与页面映射                                                              */
/* -------------------------------------------------------------------------- */

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

function readMenu() {
  const src = fs.readFileSync(path.join(root, 'demo-vue/src/menu.ts'), 'utf8');
  const groups = [];
  const groupRe = /\{\s*id:\s*'([^']+)',\s*label:\s*'([^']+)',\s*items:\s*\[([\s\S]*?)\]\s*,?\s*\}/g;
  let gm;
  while ((gm = groupRe.exec(src))) {
    const items = [];
    const itemRe = /\{\s*id:\s*'([^']+)',\s*label:\s*'([^']+)'([^}]*)\}/g;
    let im;
    while ((im = itemRe.exec(gm[3]))) {
      items.push({ id: im[1], label: im[2], tag: /tag:\s*'([^']+)'/.exec(im[3])?.[1] });
    }
    groups.push({ id: gm[1], label: gm[2], items });
  }
  return groups;
}

const pageFiles = new Map();
for (const file of fs.readdirSync(pagesDir)) {
  if (!file.endsWith('.vue')) continue;
  pageFiles.set(norm(file.replace(/\.vue$/, '')), path.join(pagesDir, file));
}

/* -------------------------------------------------------------------------- */
/* 沙箱求值：执行页面 <script setup>（替换 import 为桩），供模板绑定表达式取值      */
/* -------------------------------------------------------------------------- */

function makeBrowserStub() {
  const proxy = new Proxy(function () {}, {
    get(_t, prop) {
      if (prop === Symbol.toPrimitive) return () => '';
      if (prop === 'then') return undefined;
      if (prop === 'length') return 0;
      return proxy;
    },
    apply() {
      return proxy;
    },
    construct() {
      return proxy;
    },
  });
  return proxy;
}

const vueStub = {
  ref: (v) => ({ value: v }),
  shallowRef: (v) => ({ value: v }),
  reactive: (v) => v,
  computed: (fn) => ({
    get value() {
      try {
        return typeof fn === 'function' ? fn() : undefined;
      } catch {
        return undefined;
      }
    },
  }),
  defineComponent: (c) => c,
  h: () => null,
  onMounted: () => {},
  onUnmounted: () => {},
  onBeforeUnmount: () => {},
  watch: () => {},
  watchEffect: () => {},
  nextTick: () => Promise.resolve(),
  createApp: () => ({ mount() {} }),
};

/** 用 TS 转成 CommonJS 后只加载纯数据模块（图标注册表等，无真实 import） */
function loadTsModule(file) {
  const src = fs.readFileSync(file, 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  const fn = new Function('exports', 'module', 'require', 'window', 'document', 'navigator', 'console', out);
  fn(module.exports, module, () => ({ default: {} }), makeBrowserStub(), makeBrowserStub(), makeBrowserStub(), console);
  return module.exports;
}

function makeImportMap(pageFile) {
  const relModule = (spec) => {
    const base = path.resolve(path.dirname(pageFile), spec);
    for (const candidate of [base, `${base}.ts`, `${base}.tsx`]) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile() && /\.tsx?$/.test(candidate)) {
        try {
          return loadTsModule(candidate);
        } catch {
          /* fallthrough */
        }
      }
    }
    return null;
  };
  return new Proxy(
    {},
    {
      get(_t, prop) {
        const spec = String(prop);
        if (spec === 'vue') return vueStub;
        if (spec === 'vue-router') return { useRoute: () => ({ meta: {} }), useRouter: () => ({}) };
        if (spec.startsWith('@xie-work/xie-ui')) {
          return {
            XTable: {},
            XTableColumn: {},
            xDetail: () => ({}),
            onXDetail: () => {},
            mountIsland: () => null,
            unmountIsland: () => {},
          };
        }
        if (spec.startsWith('.')) {
          const real = relModule(spec);
          if (real) return real;
          return { default: () => null };
        }
        return { default: () => null };
      },
    },
  );
}

function createScopeFn(pageFile, scriptContent) {
  if (!scriptContent) return null;
  const sf = ts.createSourceFile('page.ts', scriptContent, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const edits = [];
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st)) continue;
    const spec = st.moduleSpecifier.text;
    const clause = st.importClause;
    const decls = [];
    if (clause) {
      if (clause.name) decls.push(`const ${clause.name.text} = __imports[${JSON.stringify(spec)}].default;`);
      if (clause.namedBindings) {
        if (ts.isNamespaceImport(clause.namedBindings)) {
          decls.push(`const ${clause.namedBindings.name.text} = __imports[${JSON.stringify(spec)}];`);
        } else {
          const names = clause.namedBindings.elements.map((e) =>
            e.propertyName ? `${e.propertyName.text}: ${e.name.text}` : e.name.text,
          );
          if (names.length) decls.push(`const { ${names.join(', ')} } = __imports[${JSON.stringify(spec)}];`);
        }
      }
    }
    edits.push({ start: st.getStart(sf), end: st.getEnd(), replacement: decls.join('\n') });
  }
  let code = scriptContent;
  for (const e of edits.sort((a, b) => b.start - a.start)) {
    code = code.slice(0, e.start) + e.replacement + code.slice(e.end);
  }
  const js = ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  const browser = makeBrowserStub();
  try {
    // eval 在闭包内执行：直接继承 script setup 的顶层 const/let/function 作用域，逐条表达式独立求值
    const fn = new Function(
      '__imports',
      'window',
      'document',
      'navigator',
      'localStorage',
      `${js}\nreturn (expr) => eval("(" + expr + "\\n)");`,
    );
    const evalExpr = fn(makeImportMap(pageFile), browser, browser, browser, browser);
    return (expr) => evalExpr(expr);
  } catch (err) {
    console.warn(`[gen-docs] 脚本求值失败，动态绑定将跳过：${path.basename(pageFile)}：${err.message}`);
    return null;
  }
}

function evalInScope(ctx, expr) {
  if (!ctx.scopeFn || !expr) return { ok: false };
  try {
    return { ok: true, value: ctx.scopeFn(expr) };
  } catch (err) {
    ctx.warnings.add(`表达式求值失败：${expr}（${err.message}）`);
    return { ok: false };
  }
}

/* -------------------------------------------------------------------------- */
/* 模板 AST → Markdown                                                         */
/* -------------------------------------------------------------------------- */

function findProp(node, name) {
  for (const p of node.props || []) {
    if (p.type === 6 && p.name === name) return { kind: 'static', value: p.value?.content ?? '' };
    if (p.type === 7 && p.name === 'bind' && p.arg?.content === name) return { kind: 'bind', expr: p.exp?.content ?? '' };
  }
  return undefined;
}

function propValue(node, name, ctx) {
  const p = findProp(node, name);
  if (!p) return undefined;
  if (p.kind === 'static') return p.value;
  const res = evalInScope(ctx, p.expr);
  return res.ok ? res.value : undefined;
}

function staticClass(node) {
  const p = findProp(node, 'class');
  return p?.kind === 'static' ? p.value : '';
}

function normalizeText(s) {
  return s.replace(/\s+/g, ' ');
}

/** 正文文本转义：模板里的 <button> / <script> 等尖括号按字面显示，避免被 Markdown 当 HTML 吞掉 */
function escapeProse(s) {
  return String(s ?? '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** 清理模板折行带来的中文标点 / 汉字间多余空格（不处理代码围栏） */
function tidyCjkSpacing(s) {
  return s
    .replace(/([，。；：、！？（）「」《》])\s+/g, '$1')
    .replace(/\s+([，。；：、！？）」》])/g, '$1')
    .replace(/([\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])/g, '$1');
}

function inlineCode(text) {
  const t = String(text).trim();
  if (!t) return '';
  const runs = t.match(/`+/g) || [];
  let fence = '`';
  while (runs.some((r) => r === fence)) fence += '`';
  const pad = t.startsWith('`') || t.endsWith('`') ? ' ' : '';
  return `${fence}${pad}${t}${pad}${fence}`;
}

function textOfChildren(nodes, ctx) {
  let out = '';
  for (const n of nodes || []) {
    if (n.type === 2) out += normalizeText(n.content);
    else if (n.type === 5) {
      const expr = interpExpr(n);
      const res = evalInScope(ctx, expr);
      out += res.ok && res.value !== undefined && res.value !== null ? String(res.value) : `{{${expr}}}`;
    } else if (n.type === 1) out += textOfChildren(n.children, ctx);
  }
  return out;
}

function interpExpr(node) {
  return typeof node.content === 'string' ? node.content : (node.content?.content ?? '');
}

function renderInlineRaw(nodes, ctx) {
  let out = '';
  for (const n of nodes || []) {
    if (n.type === 2) {
      out += escapeProse(normalizeText(n.content));
      continue;
    }
    if (n.type === 5) {
      const expr = interpExpr(n);
      const res = evalInScope(ctx, expr);
      out += res.ok && res.value !== undefined && res.value !== null ? escapeProse(res.value) : `{{${expr}}}`;
      continue;
    }
    if (n.type !== 1) continue;
    const tag = n.tag;
    if (tag === 'code') {
      out += inlineCode(textOfChildren(n.children, ctx));
    } else if (tag === 'strong' || tag === 'b') {
      const inner = renderInline(n.children, ctx);
      out += inner ? `**${inner}**` : '';
    } else if (tag === 'em' || tag === 'i') {
      const inner = renderInline(n.children, ctx);
      out += inner ? `*${inner}*` : '';
    } else if (tag === 'a') {
      const href = propValue(n, 'href', ctx);
      const inner = renderInline(n.children, ctx);
      out += href ? `[${inner}](${href})` : inner;
    } else if (tag === 'br') {
      out += '\n';
    } else {
      // span 等行内包裹保留内部首尾空白，避免相邻文本与破折号/标点粘连
      out += renderInlineRaw(n.children, ctx);
    }
  }
  return out;
}

function renderInline(nodes, ctx) {
  return tidyCjkSpacing(renderInlineRaw(nodes, ctx).replace(/[ \t]{2,}/g, ' ')).trim();
}

function dedent(s) {
  const text = String(s).replace(/\t/g, '  ');
  const lines = text.split('\n');
  const indents = lines.filter((l) => l.trim().length > 0).map((l) => l.match(/^ */)[0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(min)).join('\n').trim();
}

function codeFence(code, lang) {
  const text = String(code).replace(/\s+$/, '');
  const runs = text.match(/`{3,}/g) || [];
  const max = runs.reduce((m, r) => Math.max(m, r.length), 2);
  const fence = '`'.repeat(Math.max(3, max + 1));
  return `${fence}${lang || ''}\n${text}\n${fence}`;
}

function detectLang(code, declared) {
  if (declared === 'xml') return 'html';
  if (declared === 'javascript') return 'js';
  if (declared) return String(declared);
  const t = String(code).trim();
  if (/^(yarn|npm|pnpm|npx)\b/.test(t)) return 'bash';
  if (/^(import|export|const|let|var|function|class|document\.|window\.|\/\/|\/\*)/.test(t)) return 'js';
  if (/^</.test(t)) return 'html';
  return 'text';
}

function escapeTableCell(value, escapeAngles = true) {
  let s = String(value ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br>');
  if (escapeAngles) s = s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return s;
}

function renderApiTable(node, ctx) {
  const title = propValue(node, 'title', ctx);
  const columns = propValue(node, 'columns', ctx);
  const rows = propValue(node, 'rows', ctx);
  const blocks = [];
  if (title) blocks.push(`### ${escapeProse(String(title).trim())}`);
  if (!Array.isArray(columns) || !Array.isArray(rows)) {
    ctx.warnings.add(`ApiTable 缺列或行：${title || '(无标题)'}`);
    return blocks.join('\n\n');
  }
  const cols = columns.map((c) => String(c));
  const lines = [];
  lines.push(`| ${cols.map((c) => escapeTableCell(c)).join(' | ')} |`);
  lines.push(`| ${cols.map(() => '---').join(' | ')} |`);
  for (const row of rows) {
    const cells = Array.isArray(row) ? row : [row];
    const rendered = cols.map((_, i) => {
      if (i === 0) {
        const raw = escapeTableCell(cells[i] ?? '', false);
        return raw !== '' ? inlineCode(raw) : '';
      }
      return escapeTableCell(cells[i] ?? '', true);
    });
    lines.push(`| ${rendered.join(' | ')} |`);
  }
  blocks.push(lines.join('\n'));
  return blocks.join('\n\n');
}

function renderCodeBlock(node, ctx) {
  const code = propValue(node, 'code', ctx);
  if (code === undefined || code === null) {
    ctx.warnings.add('CodeBlock 缺 code');
    return '';
  }
  const declared = propValue(node, 'lang', ctx);
  const lang = detectLang(code, declared);
  return codeFence(dedent(code), lang);
}

function renderDemo(node, ctx) {
  ctx.demoIndex += 1;
  const title = propValue(node, 'title', ctx);
  const desc = propValue(node, 'desc', ctx);
  const source = propValue(node, 'source', ctx);
  const script = propValue(node, 'script', ctx);
  const blocks = [];
  blocks.push(`### ${escapeProse(String(title || `示例 ${ctx.demoIndex}`).trim())}`);
  if (desc) blocks.push(tidyCjkSpacing(escapeProse(String(desc).trim())));
  if (source !== undefined && source !== null) {
    blocks.push(codeFence(dedent(source), 'html'));
  } else {
    ctx.warnings.add(`Demo 缺 source：${title || '(无标题)'}`);
  }
  if (script !== undefined && script !== null && String(script).trim()) {
    blocks.push(codeFence(dedent(script), 'js'));
  }
  return blocks.join('\n\n');
}

function findDescendant(node, predicate, out = []) {
  if (node.type === 1 && predicate(node)) out.push(node);
  for (const c of node.children || []) findDescendant(c, predicate, out);
  return out;
}

function renderRawDemoCard(node, ctx) {
  // 文档站里少数数据驱动/实时绑定的演示（v-for 矩阵、图标画廊、v-model 现场等）直接用 Vue 模板渲染。
  // 预览标记无法作为纯 HTML 示例拷贝，但有标题/说明，且相关的 CodeBlock 仍会照常提取。
  const titleNode = findDescendant(node, (n) => staticClass(n).split(/\s+/).includes('demo-card__title'))[0];
  if (!titleNode) return '';
  const title = renderInline(titleNode.children, ctx);
  if (!title) return '';
  const extra = [];
  const seen = new Set();
  for (const el of findDescendant(node, (n) => (n.props || []).some((p) => p.type === 7 && p.name === 'for'))) {
    for (const p of el.props) {
      if (p.type !== 7 || p.name !== 'for') continue;
      const m = /^\s*[\s\S]+?\s+in\s+([\s\S]+)$/.exec(p.exp?.content ?? '');
      if (!m) continue;
      const res = evalInScope(ctx, m[1]);
      if (!res.ok || !Array.isArray(res.value)) continue;
      if (!res.value.length || res.value.some((v) => typeof v !== 'string' && typeof v !== 'number')) continue;
      const key = JSON.stringify(res.value);
      if (seen.has(key)) continue;
      seen.add(key);
      extra.push(res.value.map((v) => inlineCode(v)).join('、'));
    }
  }
  const lines = [`### ${title}`];
  if (extra.length) lines.push(`动态取值：${extra.join('；')}`);
  return lines.join('\n\n');
}

function renderBlock(node, ctx, blocks) {
  if (node.type === 2) return;
  if (node.type !== 1) return;
  const tag = node.tag;

  if (tag === 'div') {
    const cls = staticClass(node);
    if (!cls) {
      for (const c of node.children || []) renderBlock(c, ctx, blocks);
      return;
    }
    if (cls.split(/\s+/).includes('demo-card')) {
      const md = renderRawDemoCard(node, ctx);
      if (md) blocks.push(md);
    }
    return;
  }

  if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
    const text = renderInline(node.children, ctx);
    if (text) blocks.push(`${'#'.repeat(Number(tag[1]))} ${text}`);
    return;
  }
  if (tag === 'p') {
    const text = renderInline(node.children, ctx);
    if (text) blocks.push(text);
    return;
  }
  if (tag === 'ul' || tag === 'ol') {
    const items = (node.children || []).filter((c) => c.type === 1 && c.tag === 'li');
    const lines = items.map((li, i) => `${tag === 'ol' ? `${i + 1}.` : '-'} ${renderInline(li.children, ctx)}`);
    if (lines.length) blocks.push(lines.join('\n'));
    return;
  }
  if (tag === 'Demo') {
    const md = renderDemo(node, ctx);
    if (md) blocks.push(md);
    return;
  }
  if (tag === 'CodeBlock') {
    const md = renderCodeBlock(node, ctx);
    if (md) blocks.push(md);
    return;
  }
  if (tag === 'ApiTable') {
    const md = renderApiTable(node, ctx);
    if (md) blocks.push(md);
    return;
  }
  // 其余模板节点（实时预览容器、交互控件等）不进入 Markdown；文本与示例均由上面的结构覆盖
}

function renderPage(descriptor, scopeFn) {
  const ctx = { scopeFn, demoIndex: 0, warnings: new Set() };
  const blocks = [];
  const template = descriptor.template?.content ?? '';
  const ast = compilerDom.parse(template, { comments: false });
  for (const child of ast.children || []) renderBlock(child, ctx, blocks);
  const body = blocks
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { body, warnings: [...ctx.warnings] };
}

/* -------------------------------------------------------------------------- */
/* 生成 docs/*.md、docs/README.md、llms.txt                                    */
/* -------------------------------------------------------------------------- */

const menu = readMenu();
const generated = [];
let warningCount = 0;

fs.mkdirSync(docsDir, { recursive: true });

for (const group of menu) {
  for (const item of group.items) {
    const pageFile = pageFiles.get(norm(item.id));
    if (!pageFile) {
      console.warn(`[gen-docs] 未找到页面文件：${item.id}`);
      continue;
    }
    const source = fs.readFileSync(pageFile, 'utf8');
    const { descriptor } = parseSfc(source, { filename: pageFile });
    const scopeFn = createScopeFn(pageFile, descriptor.scriptSetup?.content ?? descriptor.script?.content ?? '');
    const { body, warnings } = renderPage(descriptor, scopeFn);
    if (warnings.length) {
      warningCount += warnings.length;
      console.warn(`[gen-docs] ${path.basename(pageFile)}：\n  - ${warnings.join('\n  - ')}`);
    }
    const fm = [
      '---',
      `id: ${JSON.stringify(item.id)}`,
      `title: ${JSON.stringify(item.label)}`,
      `category: ${JSON.stringify(group.id)}`,
      `categoryLabel: ${JSON.stringify(group.label)}`,
      ...(item.tag ? [`tag: ${JSON.stringify(item.tag)}`] : []),
      `source: ${JSON.stringify(path.relative(root, pageFile))}`,
      '---',
      '',
      '',
    ].join('\n');
    const footer =
      `\n\n---\n\n> 本文由 \`scripts/gen-docs.mjs\` 从文档站 \`${path.relative(root, pageFile)}\` 自动生成；修改示例或文档请改源页后运行 \`npm run gen:docs\`。\n`;
    const md = `${fm}${body}${footer}`;
    const outFile = path.join(docsDir, `${item.id}.md`);
    fs.writeFileSync(outFile, md);
    generated.push({ group, item, file: `docs/${item.id}.md`, chars: md.length });
  }
}

/* docs/README.md 索引 */
const indexLines = [];
indexLines.push('# xie-ui 文档索引（Markdown）');
indexLines.push('');
indexLines.push('> 本目录由 `scripts/gen-docs.mjs` 从 demo-vue 文档站自动提取生成，与页面示例、API 表同源；请通过 `npm run gen:docs` 更新。');
indexLines.push('>');
indexLines.push('> 适合离线阅读、全文检索与 AI 上下文注入。每个页面一个 Markdown 文件，文件名即文档站路由 id。');
indexLines.push('');
indexLines.push('## 快速入口');
indexLines.push('');
indexLines.push('- 组件库总览 / 安装 / Vue & React 接入：[start.md](./start.md)');
indexLines.push('- 使用须知（布尔属性 / TS querySelector / property 分工 / IDE 提示）：[usage.md](./usage.md)');
indexLines.push('- 命令体系（command 协议）：[command.md](./command.md)');
indexLines.push('- 主题定制（设计令牌）：[theme.md](./theme.md)');
indexLines.push('- 项目说明：[README.md](../README.md) · 架构设计：[design.md](../design.md) · 路线图：[plan.md](../plan.md)');
indexLines.push('');
indexLines.push('## 组件标签速查');
indexLines.push('');
indexLines.push('| 标签 | 组件 / 指南 | 文档 |');
indexLines.push('| --- | --- | --- |');
for (const { item, file } of generated) {
  if (!item.tag) continue;
  indexLines.push(`| ${inlineCode(item.tag)} | ${item.label} | [${item.id}.md](./${item.id}.md) |`);
}
indexLines.push('');
indexLines.push('## 全部文档');
for (const group of menu) {
  const items = generated.filter((g) => g.group.id === group.id);
  if (!items.length) continue;
  indexLines.push('');
  indexLines.push(`### ${group.label}`);
  indexLines.push('');
  for (const { item } of items) {
    const tag = item.tag ? `（${inlineCode(item.tag)}）` : '';
    indexLines.push(`- [${item.label}](./${item.id}.md)${tag}`);
  }
}
indexLines.push('');
indexLines.push('## 约定');
indexLines.push('');
indexLines.push('- 属性 / 事件 / 插槽 / CSS 变量：见各组件文档的 API 表格；API 列数据与文档站 `<ApiTable>` 完全一致。');
indexLines.push('- 示例代码：`<Demo>` 的 `source` 即可直接复制的原生 HTML/自定义元素标记；部分交互示例附带的 JS 片段为原生写法参考。');
indexLines.push('- Vue 侧配置（`isCustomElement`）、`v-model` 约定、`XTable` / `XTableColumn` 包装组件等见 [start.md](./start.md)。');
indexLines.push('');
fs.writeFileSync(path.join(docsDir, 'README.md'), indexLines.join('\n'));

/* 仓库根 llms.txt：方便 AI 工具按 llms.txt 约定发现文档 */
const llmsLines = [];
llmsLines.push('# xie-ui');
llmsLines.push('');
llmsLines.push('> 基于原生 Web Components 实现的 UI 组件库，零框架依赖；入口只做注册，直接用 `x-*` 标签。');
llmsLines.push('> 完整组件示例与 API 文档的 Markdown 索引见 `docs/README.md`，以下为逐篇文档清单。');
llmsLines.push('');
llmsLines.push('## 核心文档');
llmsLines.push('- [组件文档索引](docs/README.md): 全部分类、标签速查与逐篇文档入口');
llmsLines.push('- [项目 README](README.md): 安装、引入、通用 API 约定、Vue/React 接入与组件列表');
llmsLines.push('- [使用须知](usage.md): 布尔属性 / TS querySelector / property 分工 / IDE 提示');
llmsLines.push('- [命令体系](command.md): command 跨层消息协议');
llmsLines.push('- [架构设计](design.md): 设计取舍、组件范式与更新记录');
llmsLines.push('- [路线图](plan.md): 阶段规划与待办');
llmsLines.push('');
llmsLines.push('## 指南');
for (const { item, file } of generated.filter((g) => g.group.id === 'guide')) {
  llmsLines.push(`- [${item.label}](${file})${item.tag ? `: ${item.tag}` : ''}`);
}
for (const group of menu) {
  if (group.id === 'guide') continue;
  llmsLines.push('');
  llmsLines.push(`## ${group.label}`);
  for (const { item, file } of generated.filter((g) => g.group.id === group.id)) {
    const tag = item.tag ? `（${item.tag}）` : '';
    llmsLines.push(`- [${item.label}](${file})${tag}`);
  }
}
llmsLines.push('');
fs.writeFileSync(path.join(root, 'llms.txt'), llmsLines.join('\n'));

console.log(
  `[gen-docs] 已生成 ${generated.length} 篇文档 → docs/，索引 docs/README.md 与 llms.txt；合计 ${generated.reduce((s, g) => s + g.chars, 0)} 字符，告警 ${warningCount} 条。`,
);
