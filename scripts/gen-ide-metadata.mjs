/**
 * gen-ide-metadata.mjs —— 从组件源码静态提取元数据，生成两份 IDE 消费文件：
 *
 * - dist/web-types.json                 → WebStorm/JetBrains（package.json "web-types" 声明，装包即生效）
 * - dist/vscode-html-custom-data.json   → VSCode / Volar / Web-Tags（package.json "html.customData" 声明）
 *
 * 提取源（全部是库内既有约定，零新增维护面）：
 * - `static tag = 'x-*'` 的组件类；类头 JSDoc → 组件描述；
 * - `static properties = { name: { type, reflect, default } }` → 属性面（attribute API）；
 * - 属性项 / declare 成员的 JSDoc → 属性说明；`declare x: SomeAlias` → 同文件字符串字面量联合类型展开为枚举候选；
 * - AST 扫 `new CustomEvent('x-*')` / `emitXEvent('x-*')` 调用 → 事件面；
 * - 模板字符串里的 `<slot>` / `<slot name="x">` → 插槽面。
 *
 * 跑法：node scripts/gen-ide-metadata.mjs（build 链已接线，产物进 dist/ 随包发布）。
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const componentsDir = path.join(root, 'src/components');
// 图表子包（src/charts）与主组件同样走 static tag / static properties 约定，一并提取。
const chartsDir = path.join(root, 'src/charts');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

/** 递归收集组件源文件（.ts，跳过 .d.ts） */
function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.isFile() && p.endsWith('.ts') && !p.endsWith('.d.ts')) out.push(p);
  }
  return out;
}

const files = [...walk(componentsDir), ...walk(chartsDir)];
const program = ts.createProgram(files, {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
});

const PRIM = { String: 'string', Number: 'number', Boolean: 'boolean' };

/** 取节点的 JSDoc 注释（只认 /** ∗/ 样式，排除无关 // 行注释）；显式传 sf，不依赖 parent 链 */
function docOf(sf, node) {
  const ranges = ts.getLeadingCommentRanges(sf.getFullText(), node.getFullStart());
  if (!ranges?.length) return '';
  const last = ranges[ranges.length - 1];
  const text = sf.getFullText().slice(last.pos, last.end);
  if (!text.startsWith('/**')) return '';
  return text
    .replace(/^\/\*\*|^\s*\*\/\s*$/gm, '')
    .replace(/^\s*\*\s?/gm, '')
    .trim();
}

/** 同文件的 `export type X = 'a' | 'b'` → 字面量数组（联合可枚举时） */
function unionAliasValues(sf, typeName) {
  let vals = null;
  sf.forEachChild((st) => {
    if (ts.isTypeAliasDeclaration(st) && st.name.text === typeName && ts.isUnionTypeNode(st.type)) {
      const lits = st.type.types
        .filter((t) => ts.isLiteralTypeNode(t) && t.literal.kind === ts.SyntaxKind.StringLiteral)
        .map((t) => t.literal.text);
      if (lits.length) vals = lits;
    }
  });
  return vals;
}

function collectComponentClasses(sf) {
  const out = [];
  const visit = (node) => {
    if (ts.isClassDeclaration(node) && node.name) {
      const tagProp = node.members.find(
        (m) => ts.isPropertyDeclaration(m) && m.modifiers?.some((k) => k.kind === ts.SyntaxKind.StaticKeyword) && m.name?.getText(sf) === 'tag',
      );
      const tag = tagProp && tagProp.initializer && /^['"`]x-/.test(tagProp.initializer.getText(sf))
        ? tagProp.initializer.getText(sf).slice(1, -1)
        : null;
      if (tag) out.push({ node, tag });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** static properties = { name: { type:'String', reflect:true, default:'solid' } } */
function extractProps(cls, sf) {
  const propsNode = cls.members.find(
    (m) => ts.isPropertyDeclaration(m) && m.modifiers?.some((k) => k.kind === ts.SyntaxKind.StaticKeyword) && m.name?.getText(sf) === 'properties',
  );
  const map = new Map();
  if (propsNode?.initializer && ts.isObjectLiteralExpression(propsNode.initializer)) {
    for (const p of propsNode.initializer.properties) {
      if (!ts.isPropertyAssignment(p)) continue;
      const name = p.name.getText(sf).replace(/['"]/g, '');
      const entry = { name, type: 'string', reflect: false, def: undefined, doc: docOf(sf, p) };
      if (ts.isObjectLiteralExpression(p.initializer)) {
        for (const f of p.initializer.properties) {
          if (!ts.isPropertyAssignment(f)) continue;
          const key = f.name.getText(sf);
          const val = f.initializer.getText(sf);
          if (key === 'type') entry.type = PRIM[val.replace(/['"]/g, '')] || 'string';
          else if (key === 'reflect') entry.reflect = val === 'true';
          else if (key === 'default') entry.def = val.replace(/^'(.*)'$/, "$1");
        }
      } else if (ts.isStringLiteral(p.initializer) || ['true', 'false'].includes(p.initializer.getText(sf))) {
        // `variant: String` 简写形态
        entry.type = PRIM[p.initializer.getText(sf).replace(/['"]/g, '')] || 'string';
      }
      map.set(name, entry);
    }
  }
  // declare 成员补类型文本（联合别名 → 枚举候选）
  for (const m of cls.members) {
    if (!ts.isPropertyDeclaration(m) || !m.type) continue;
    if (!m.modifiers?.some((k) => k.kind === ts.SyntaxKind.DeclareKeyword)) continue;
    const name = m.name.getText(sf);
    const typeName = m.type.getText(sf);
    const entry = map.get(name) || map.get(camel(name));
    if (!entry) continue;
    if (!entry.doc) entry.doc = docOf(sf, m);
    if (entry.type === 'string' && /^[A-Z]/.test(typeName)) {
      const vals = unionAliasValues(sf, typeName);
      if (vals) entry.enums = vals;
    }
  }
  // 公开的 get/set accessor 也是可绑定的 JS 属性面（如 x-table 的 data：不进 static properties、不反射，
  // 但 Vue 模板里 :data 直命中 property，IDE 必须认识）；取 get 签名类型，双下划线私有/方法跳过
  for (const m of cls.members) {
    if (!(ts.isGetAccessor(m) || ts.isSetAccessor(m))) continue;
    const name = m.name.getText(sf);
    if (name.startsWith('__') || map.has(name)) continue;
    const get = ts.isGetAccessor(m) ? m : cls.members.find((x) => ts.isGetAccessor(x) && x.name.getText(sf) === name);
    if (!get || get.modifiers?.some((k) => k.kind === ts.SyntaxKind.PrivateKeyword || k.kind === ts.SyntaxKind.ProtectedKeyword || k.kind === ts.SyntaxKind.StaticKeyword)) continue;
    const typeText = get.type?.getText(sf) || 'any';
    const entry = { name, type: typeText, reflect: false, def: undefined, doc: docOf(sf, get) };
    if (/^(string|number|boolean)$/.test(typeText)) entry.type = typeText;
    else if (/^[A-Z]/.test(typeText)) {
      const vals = unionAliasValues(sf, typeText);
      if (vals) { entry.type = vals.map((v) => `'${v}'`).join(' | '); entry.enums = vals; }
    }
    map.set(name, entry);
  }
  return map;
}
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

/** 事件：宽收——文件内所有 'x-*' 字符串字面量，排除 addEventListener/removeEventListener 监听位；
 * 另单独记录「确定在派发位」（new CustomEvent / emitXEvent 首参）——标签名出现在派发位时（如 x-input 的 x-input 事件）不被标签集误剔 */
function extractEvents(sf) {
  const loose = new Set();
  const direct = new Set();
  const visit = (node, inListener) => {
    if (ts.isStringLiteral(node) && /^x-[a-z][a-z0-9-]*$/.test(node.text) && !inListener) {
      loose.add(node.text);
    }
    if (ts.isNewExpression(node) && node.expression.getText(sf) === 'CustomEvent' && node.arguments?.[0] && ts.isStringLiteral(node.arguments[0])) {
      direct.add(node.arguments[0].text);
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && /emit|^dispatch/.test(node.expression.name.getText(sf)) && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
      direct.add(node.arguments[0].text);
    }
    let skip = inListener;
    if (ts.isCallExpression(node)) {
      const fn = node.expression;
      const name = ts.isPropertyAccessExpression(fn) ? fn.name.getText(sf) : fn.getText(sf);
      if (name === 'addEventListener' || name === 'removeEventListener') skip = true;
    }
    ts.forEachChild(node, (c) => visit(c, skip));
  };
  ts.forEachChild(sf, (n) => visit(n, false));
  return { loose, direct };
}

/** 插槽：模板字符串里的 <slot> / <slot name="x"> */
function extractSlots(sf) {
  const names = new Set();
  const hasDefault = { v: false };
  const visit = (node) => {
    if (ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node) || ts.isTemplateSpan(node)) {
      const text = node.getText(sf);
      for (const m of text.matchAll(/<slot(?![^>]*\bname=)[^>]*>/g)) hasDefault.v = true;
      for (const m of text.matchAll(/<slot[^>]*?\bname="([^"]+)"/g)) names.add(m[1]);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return { named: [...names], def: hasDefault.v };
}

const components = [];
for (const sf of program.getSourceFiles()) {
  if (sf.fileName.includes('node_modules') || (!sf.fileName.startsWith(componentsDir) && !sf.fileName.startsWith(chartsDir))) continue;
  for (const { node: cls, tag } of collectComponentClasses(sf)) {
    const props = extractProps(cls, sf);
    const ev = extractEvents(sf);
    components.push({
      tag,
      name: cls.name.getText(sf),
      file: path.relative(root, sf.fileName),
      description: docOf(sf, cls),
      props: [...props.values()],
      loose: [...ev.loose],
      direct: [...ev.direct],
      slots: extractSlots(sf),
    });
  }
}
components.sort((a, b) => a.tag.localeCompare(b.tag));

// 事件宽收会把代码里的标签名字符串（querySelector('x-spinner') 等）当事件收进来——用全量标签集剔除；
// 但标签名同时出现在派发位（new CustomEvent/emitXEvent 首参，如 x-input 组件的 x-input 事件）时保留
const allTags = new Set(components.map((c) => c.tag));
// 同理剔除图标名字符串（如 x-toast 的 TOAST_ICONS 里 danger: 'x-circle'）——取 icons.ts 的 ICONS 键集
const iconNames = new Set(
  [...fs.readFileSync(path.join(root, 'src/components/icon/icons.ts'), 'utf8').matchAll(/^\s*'([^']+)':\s*`/gm)].map((m) => m[1]),
);
for (const c of components) {
  const direct = new Set(c.direct);
  c.events = c.loose.filter((ev) => (direct.has(ev) || (!allTags.has(ev) && !iconNames.has(ev)))).sort();
  delete c.loose;
  delete c.direct;
}

/* ---------------------------- 渲染 web-types.json ---------------------------- */

function propDoc(p) {
  const bits = [];
  if (p.doc) bits.push(p.doc.replace(/^\/\*|\*\/$/g, '').replace(/^\s*\*\s?/gm, '').trim());
  if (p.enums) bits.push('可选值：' + p.enums.map((v) => '`' + v + '`').join(' '));
  if (p.reflect) bits.push('_（反射为 attribute）_');
  return bits.join('\n\n');
}

function webTypesEntry(c) {
  const props = c.props.map((p) => {
    const e = {
      name: p.name,
      doc: propDoc(p) || undefined,
      type: p.enums && p.enums.length ? p.enums.map((v) => `'${v}'`).join(' | ') : p.type,
      default: p.def,
    };
    return e;
  });
  const events = c.events.map((ev) => ({ name: ev, doc: undefined }));
  const slots = [
    ...(c.slots.def ? [{ name: 'default', doc: '默认插槽' }] : []),
    ...c.slots.named.map((n) => ({ name: n })),
  ];
  const contribution = {
    name: c.tag,
    source: { module: pkg.name },
    description: c.description ? { kind: 'markdown', value: c.description } : undefined,
    props,
    events: events.length ? events : undefined,
    slots: slots.length ? slots : undefined,
  };
  // web-components 形态（HTML 场景）字段名略有差异：attributes/properties
  const ce = {
    name: c.tag,
    source: { module: pkg.name },
    description: contribution.description,
    attributes: props.map((p) => ({ name: kebab(p.name), doc: p.doc, type: p.type, required: false, default: p.default })),
    properties: props.map((p) => ({ name: p.name, doc: p.doc, type: p.type, required: false })),
    events: contribution.events,
    slots: contribution.slots,
  };
  return [contribution, ce];
}
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

const vueComponents = [];
const webComponents = [];
for (const c of components) {
  const [vue, ce] = webTypesEntry(c);
  vueComponents.push(vue);
  webComponents.push(ce);
}
const webTypes = {
  $schema: 'https://json.schemastore.org/web-types',
  name: pkg.name,
  version: pkg.version,
  framework: 'vue',
  'js-types-syntax': 'typescript',
  'description-markdown': true,
  contributions: { html: { 'vue-components': vueComponents, 'web-components': webComponents } },
};

/* ------------------------ 渲染 vscode-html-custom-data ------------------------ */

const tags = components.map((c) => ({
  name: c.tag,
  description: c.description ? { kind: 'markdown', value: c.description } : undefined,
  attributes: c.props.map((p) => ({
    name: kebab(p.name),
    description: propDoc(p) || undefined,
    values: p.enums ? p.enums.map((v) => ({ name: v })) : undefined,
    valueSet: p.enums ? null : undefined,
  })),
  events: c.events.length ? c.events.map((ev) => ({ name: ev })) : undefined,
}));
const customData = { version: 1.1, tags };

/* --------------------------------- 落盘 --------------------------------- */

const outDir = path.join(root, 'dist');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'web-types.json'), JSON.stringify(webTypes, null, 2));
fs.writeFileSync(path.join(outDir, 'vscode-html-custom-data.json'), JSON.stringify(customData, null, 2));

const stat = (c) => `${c.tag}(${c.props.length}p/${c.events.length}e/${(c.slots.def ? 1 : 0) + c.slots.named.length}s)`;
console.log(`components: ${components.length}`);
console.log(components.map(stat).join(' '));
console.log('wrote dist/web-types.json', fs.statSync(path.join(outDir, 'web-types.json')).size, 'bytes');
console.log('wrote dist/vscode-html-custom-data.json', fs.statSync(path.join(outDir, 'vscode-html-custom-data.json')).size, 'bytes');
