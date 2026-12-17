/**
 * gen-ide-metadata.mjs —— 从组件源码静态提取元数据，生成两份 IDE 消费文件：
 *
 * - dist/web-types.json                 → WebStorm/JetBrains（package.json "web-types" 声明，装包即生效）
 * - dist/vscode-html-custom-data.json   → VSCode / Volar / Web-Tags（package.json "html.customData" 声明）
 *
 * 提取源（全部是库内既有约定，零新增维护面）：
 * - `static tag = 'x-*'` 的组件类；类头 JSDoc → 组件描述；
 * - `static properties = { name: { type, reflect, default } }` → 属性面（attribute API）；
 * - 属性项 / declare 成员的 JSDoc → 属性说明（缺失时回退：类头「- 属性名 说明」条目 → 类型别名 JSDoc）；
 * - TS TypeChecker 解析 declare / getter 的联合类型（含跨文件导入与继承）→ 枚举候选；
 * - AST 扫 `new CustomEvent('x-*')` / `emitXEvent('x-*')` 调用 → 事件面；
 * - 模板字符串里的 `<slot>` / `<slot name="x">` → 插槽面。
 *
 * web-types 形态（严格对齐 JetBrains schema）：
 * - 顶层 `description-markup: "markdown"`，所有 `description` 均为 markdown 字符串；
 * - `contributions.html.elements`：自定义元素（Web Components 直接支持）——attributes（kebab）、
 *   js.properties（camel，供 Vue `:prop` / JS 属性消费）、slots、events；
 * - `contributions.html.vue-components`：Vue 模板侧属性/事件/插槽（props / js.events / slots）。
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
const srcDir = path.join(root, 'src');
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
const checker = program.getTypeChecker();

const PRIM = { String: 'string', Number: 'number', Boolean: 'boolean' };

/** 剥离 JSDoc 外壳（支持单行与多行缩进） */
function stripDoc(text) {
  if (!text?.startsWith('/**')) return '';
  return text
    .replace(/^\/\*\*/, '')
    .replace(/\*\/\s*$/, '')
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, ''))
    .join('\n')
    .replace(/\s+$/, '')
    .trim();
}

/** 取节点的 JSDoc 注释（只认 /** ∗/ 样式，排除无关 // 行注释）；显式传 sf，不依赖 parent 链 */
function docOf(sf, node) {
  if (!node || !sf) return '';
  const ranges = ts.getLeadingCommentRanges(sf.getFullText(), node.getFullStart());
  if (!ranges?.length) return '';
  const last = ranges[ranges.length - 1];
  return stripDoc(sf.getFullText().slice(last.pos, last.end));
}

/** 文件头 JSDoc（多数组件把组件说明/属性/事件列表写在文件头而非类声明上） */
function fileDoc(sf) {
  if (!sf) return '';
  const m = sf.getFullText().match(/^\s*(\/\*\*[\s\S]*?\*\/)/);
  return m ? stripDoc(m[1]) : '';
}

/** 从整段说明中截出「描述」部分：遇到 属性/事件/方法/坑/定制 等条目段即止 */
function descriptionFromDoc(doc) {
  const lines = String(doc || '').split('\n');
  const keep = [];
  for (const line of lines) {
    if (/^\s*(属性|事件|方法|插槽|槽位|定制|坑|语义|无障碍|注意|模板|样式|依赖|用法)(?:[（(：:]|$)/.test(line)) break;
    // 顶层短的冒号结尾小节标题（如「数据走 property：」）也不进组件简介；
    // 但首行组件名/标语（如「x-button —— ...：」）仍保留
    if (!/^\s/.test(line) && /[：:]\s*$/.test(line) && line.trim().length <= 24 && !/[\s，,。；;]/.test(line.trim())) break;
    keep.push(line);
  }
  return mdFromDoc(keep.join('\n').trim());
}

/** 文档转 markdown 安全字符串：常见强调/代码标签转 markdown，其余尖括号转义避免被当 HTML 吞掉 */
function mdFromDoc(doc) {
  const text = String(doc || '').trim();
  if (!text) return '';
  return text
    .replace(/<\/?(?:b|strong)>/gi, '**')
    .replace(/<\/?(?:i|em)>/gi, '*')
    .replace(/<code>([\s\S]*?)<\/code>/gi, (_, code) => '`' + code + '`')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<([^>]+)>/g, '&lt;$1&gt;');
}

/** 同文件的 `export type X = 'a' | 'b'` → 字面量数组（联合可枚举时；作为 TypeChecker 失败时的兜底） */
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

/** 从 TypeScript 类型里提取字符串字面量候选；open=类型同时允许任意 string（如 string & {} / | string） */
function stringLiteralInfo(type) {
  if (!type) return null;
  const vals = [];
  const seen = new Set();
  let open = false;
  const visit = (t) => {
    if (!t) return;
    if (t.isUnion && t.isUnion()) {
      t.types.forEach(visit);
      return;
    }
    if (t.flags & ts.TypeFlags.StringLiteral) {
      const v = t.value;
      if (v !== '' && !seen.has(v)) {
        seen.add(v);
        vals.push(v);
      }
      return;
    }
    if (t.flags & ts.TypeFlags.String) {
      open = true;
      return;
    }
    if (t.isIntersection && t.isIntersection()) {
      if (t.types.some((x) => (x.flags & ts.TypeFlags.String) !== 0)) open = true;
    }
  };
  visit(type);
  return vals.length ? { vals, open } : null;
}

/** 说明声明/访问器 nodes 的类型节点 → 枚举信息 */
function enumInfoFromNode(node) {
  if (!node) return null;
  try {
    return stringLiteralInfo(checker.getTypeAtLocation(node));
  } catch {
    return null;
  }
}

/** 类型别名的 JSDoc（declare x: SomeAlias 时作为属性说明兜底） */
function aliasDoc(typeNode) {
  if (!typeNode) return '';
  // TypeReferenceNode 的符号挂在 typeName 上（直接对节点取会返回 undefined）
  const loc = ts.isTypeReferenceNode(typeNode) ? typeNode.typeName : typeNode;
  let sym = checker.getSymbolAtLocation(loc);
  if (!sym) return '';
  if (sym.flags & ts.SymbolFlags.Alias) {
    try {
      sym = checker.getAliasedSymbol(sym);
    } catch {
      /* ignore */
    }
  }
  const decl = sym.declarations?.find(
    (d) => ts.isTypeAliasDeclaration(d) || ts.isInterfaceDeclaration(d) || ts.isEnumDeclaration(d),
  );
  return decl ? docOf(decl.getSourceFile(), decl) : '';
}

/** 类头 JSDoc 的 `- 属性名 说明` 条目映射（x-animation / x-progress 等把属性说明写在类头的组件兜底） */
function parseHeaderEntries(raw) {
  const map = new Map();
  for (const line of String(raw || '').split('\n')) {
    if (!/^\s*[-*]\s+/.test(line)) continue;
    const body = line.replace(/^\s*[-*]\s+/, '');
    for (const piece of body.split(/[；;]/)) {
      const m = piece.trim().match(/^([a-zA-Z][a-zA-Z0-9-]*)(?:\s*[:：])?\s+(.+)$/);
      if (m && !map.has(m[1])) map.set(m[1], m[2].trim());
    }
  }
  return map;
}

/** 类头 JSDoc + 文件头 JSDoc 的 `- 属性名 说明` 条目（后者兜底；类头优先） */
function headerEntries(sf, cls) {
  const map = new Map();
  for (const raw of [docOf(sf, cls), fileDoc(sf)]) {
    for (const [k, v] of parseHeaderEntries(raw)) {
      if (!map.has(k)) map.set(k, v);
    }
  }
  return map;
}

const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

function enumTypeText(vals, open) {
  const body = vals.map((v) => `'${String(v).replace(/'/g, "\\'")}'`).join(' | ');
  // 开放联合必须用 (string & {}) 而不是 | string：后者在 TS/IDE 类型系统里会把字面量吞掉只剩 string，
  // 导致 WebStorm 悬停只看到 string、丢失枚举补全。
  return open ? `${body} | (string & {})` : body;
}

/** 沿 extends 链收集组件类（子类在前，父类在后；只跟随库内源码，不进 lib/node_modules） */
function classChain(cls, sf) {
  const chain = [{ cls, sf }];
  const seen = new Set([cls]);
  let node = cls;
  while (node) {
    let next = null;
    for (const hc of node.heritageClauses || []) {
      if (hc.token !== ts.SyntaxKind.ExtendsKeyword) continue;
      for (const t of hc.types) {
        let sym = checker.getSymbolAtLocation(t.expression);
        if (!sym) continue;
        if (sym.flags & ts.SymbolFlags.Alias) {
          try {
            sym = checker.getAliasedSymbol(sym);
          } catch {
            /* ignore */
          }
        }
        const decl = sym?.declarations?.find(ts.isClassDeclaration);
        if (!decl || seen.has(decl)) continue;
        const declFile = decl.getSourceFile().fileName;
        if (declFile.includes('node_modules') || !declFile.startsWith(srcDir)) continue;
        next = decl;
        break;
      }
      if (next) break;
    }
    if (!next) break;
    seen.add(next);
    chain.push({ cls: next, sf: next.getSourceFile() });
    node = next;
  }
  return chain;
}

/**
 * 提取一个组件的属性面：
 * - kind='attribute'（static properties 声明的，可用 kebab attribute）
 * - kind='property'（仅 getter/declare 的 JS 属性面，如 data / options / form）
 */
/** 标准 FCCE 只读 getter 的缺省说明 */
const FORM_GETTER_DOCS = {
  form: '关联的原生 `<form>` 元素（未关联时为 `null`；只读）',
  validity: '当前校验状态（只读）',
  validationMessage: '当前校验失败提示（只读）',
  willValidate: '是否参与表单校验（只读）',
};

function extractProps(cls, sf) {
  const chain = classChain(cls, sf);
  const setterNames = new Set();
  for (const { cls: c, sf: s } of chain) {
    for (const m of c.members) {
      if (ts.isSetAccessor(m)) setterNames.add(m.name.getText(s));
    }
  }
  const propsNode = cls.members.find(
    (m) =>
      ts.isPropertyDeclaration(m) &&
      m.modifiers?.some((k) => k.kind === ts.SyntaxKind.StaticKeyword) &&
      m.name?.getText(sf) === 'properties',
  );
  const map = new Map();
  const pushOrder = [];
  if (propsNode?.initializer && ts.isObjectLiteralExpression(propsNode.initializer)) {
    for (const p of propsNode.initializer.properties) {
      if (!ts.isPropertyAssignment(p)) continue;
      const name = p.name.getText(sf).replace(/['"]/g, '');
      const entry = {
        name,
        attribute: true,
        scalar: 'string',
        typeText: 'string',
        reflect: false,
        def: undefined,
        doc: mdFromDoc(docOf(sf, p)),
        enums: undefined,
        open: false,
      };
      if (ts.isObjectLiteralExpression(p.initializer)) {
        for (const f of p.initializer.properties) {
          if (!ts.isPropertyAssignment(f)) continue;
          const key = f.name.getText(sf);
          const val = f.initializer.getText(sf);
          if (key === 'type') entry.scalar = PRIM[val.replace(/['"]/g, '')] || 'string';
          else if (key === 'reflect') entry.reflect = val === 'true';
          else if (key === 'default') {
            if (val !== 'undefined' && val !== 'null') entry.def = val.replace(/^'(.*)'$/, '$1');
          }
        }
      } else if (ts.isStringLiteral(p.initializer) || ['true', 'false'].includes(p.initializer.getText(sf))) {
        // `variant: String` 简写形态
        entry.scalar = PRIM[p.initializer.getText(sf).replace(/['"]/g, '')] || 'string';
      }
      entry.typeText = entry.scalar;
      map.set(name, entry);
      pushOrder.push(name);
    }
  }

  /* declare 成员：类型/枚举/说明（含父类继承的声明，如所有图表继承自 XChartElement 的 effects） */
  const seenDecl = new Set();
  const seenProp = new Set();
  for (const { cls: c, sf: s } of chain) {
    for (const m of c.members) {
      if (!ts.isPropertyDeclaration(m) && !ts.isGetAccessor(m) && !ts.isSetAccessor(m)) continue;
      if (ts.isSetAccessor(m)) continue;
      const name = m.name.getText(s);
      if (name.startsWith('__') || name === 'properties') continue;
      if (m.modifiers?.some((k) => k.kind === ts.SyntaxKind.PrivateKeyword || k.kind === ts.SyntaxKind.ProtectedKeyword || k.kind === ts.SyntaxKind.StaticKeyword)) continue;
      const entry = map.get(name) || map.get(camel(name));
      if (entry) {
        if (seenDecl.has(entry.name)) continue;
        if (ts.isPropertyDeclaration(m) && !m.modifiers?.some((k) => k.kind === ts.SyntaxKind.DeclareKeyword)) {
          // 真实字段（非 declare）也作为类型来源，但优先声明不覆盖已有类型
        }
        seenDecl.add(entry.name);
        const d = mdFromDoc(docOf(s, m));
        if (!entry.doc && d) entry.doc = d;
        const typeNode = m.type || null;
        if (typeNode) {
          const typeText = typeNode.getText(s);
          const enums = enumInfoFromNode(typeNode) || fallbackEnum(s, typeText);
          if (enums) {
            entry.enums = enums.vals;
            entry.open = enums.open;
            entry.typeText = enumTypeText(enums.vals, enums.open);
          } else if (typeText && typeText !== entry.scalar && !entry.enums) {
            entry.typeText = typeText;
          }
          if (!entry.doc) {
            const ad = mdFromDoc(aliasDoc(typeNode));
            if (ad) entry.doc = ad;
          }
        }
        continue;
      }
      /* 仅公开 getter 的 prop（不在 static properties：data / items / options / form / validity...） */
      if (!ts.isGetAccessor(m)) continue;
      if (seenProp.has(name)) continue;
      seenProp.add(name);
      const typeText = m.type ? m.type.getText(s) : 'any';
      const enums = enumInfoFromNode(m.type || m) || fallbackEnum(s, typeText);
      map.set(name, {
        name,
        attribute: false,
        scalar: /^(string|number|boolean)$/.test(typeText) ? typeText : null,
        typeText: enums ? enumTypeText(enums.vals, enums.open) : typeText,
        reflect: false,
        def: undefined,
        readOnly: !setterNames.has(name),
        doc:
          mdFromDoc(docOf(s, m)) ||
          mdFromDoc(aliasDoc(m.type)) ||
          FORM_GETTER_DOCS[name] ||
          '',
        enums: enums?.vals,
        open: !!enums?.open,
      });
    }
  }

  /* 说明兜底：类头（子类优先）+ 文件头「属性：- foo 说明」条目 */
  const fallbackDocs = new Map();
  for (const { cls: c, sf: s } of chain) {
    for (const [k, v] of headerEntries(s, c)) {
      if (!fallbackDocs.has(k)) fallbackDocs.set(k, v);
    }
  }
  for (const [k, v] of parseHeaderEntries(fileDoc(sf))) {
    if (!fallbackDocs.has(k)) fallbackDocs.set(k, v);
  }
  for (const p of map.values()) {
    if (!p.doc) {
      const h = fallbackDocs.get(p.name) || fallbackDocs.get(kebab(p.name));
      if (h) p.doc = mdFromDoc(h);
    }
  }
  // 保持 static properties 声明顺序，其余 getter 按发现顺序（Map 已保持插入序）
  return map;
}

/** TypeChecker 失败时对同文件别名做兜底展开 */
function fallbackEnum(sf, typeText) {
  if (!/^[A-Z]/.test(typeText)) return null;
  const vals = unionAliasValues(sf, typeText);
  return vals ? { vals: vals.filter((v) => v !== ''), open: false } : null;
}

function collectComponentClasses(sf) {
  const out = [];
  const visit = (node) => {
    if (ts.isClassDeclaration(node) && node.name) {
      const tagProp = node.members.find(
        (m) =>
          ts.isPropertyDeclaration(m) &&
          m.modifiers?.some((k) => k.kind === ts.SyntaxKind.StaticKeyword) &&
          m.name?.getText(sf) === 'tag',
      );
      const tag =
        tagProp &&
        tagProp.initializer &&
        /^['"`]x-/.test(tagProp.initializer.getText(sf))
          ? tagProp.initializer.getText(sf).slice(1, -1)
          : null;
      if (tag) out.push({ node, tag });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** 事件：宽收——文件内所有 'x-*' 字符串字面量，排除 addEventListener/removeEventListener 监听位；
 * 另单独记录「确定在派发位」（new CustomEvent / emitXEvent 首参）——标签名出现在派发位时（如 x-input 的 x-input 事件）不被标签集误剔 */
function extractEvents(sf) {
  const loose = new Set();
  const direct = new Set();
  const visit = (node, inListener) => {
    if (ts.isStringLiteral(node) && /^x-[a-z][a-z0-9-]*$/.test(node.text) && !inListener) {
      loose.add(node.text);
    }
    if (
      ts.isNewExpression(node) &&
      node.expression.getText(sf) === 'CustomEvent' &&
      node.arguments?.[0] &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      direct.add(node.arguments[0].text);
    }
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      /emit|^dispatch/.test(node.expression.name.getText(sf)) &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    ) {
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
    if (
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateExpression(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node) ||
      ts.isTemplateSpan(node)
    ) {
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
  if (
    sf.fileName.includes('node_modules') ||
    (!sf.fileName.startsWith(componentsDir) && !sf.fileName.startsWith(chartsDir))
  )
    continue;
  for (const { node: cls, tag } of collectComponentClasses(sf)) {
    const props = extractProps(cls, sf);
    const ev = extractEvents(sf);
    components.push({
      tag,
      name: cls.name.getText(sf),
      file: path.relative(root, sf.fileName),
      description: descriptionFromDoc(docOf(sf, cls)) || descriptionFromDoc(fileDoc(sf)),
      props: [...props.values()],
      loose: [...ev.loose],
      direct: [...ev.direct],
      slots: extractSlots(sf),
      headerDocs: headerEntries(sf, cls),
    });
  }
}
components.sort((a, b) => a.tag.localeCompare(b.tag));

// 事件宽收会把代码里的标签名字符串（querySelector('x-spinner') 等）当事件收进来——用全量标签集剔除；
// 但标签名同时出现在派发位（new CustomEvent/emitXEvent 首参，如 x-input 组件的 x-input 事件）时保留
const allTags = new Set(components.map((c) => c.tag));
// 同理剔除图标名字符串（如 x-toast 的 TOAST_ICONS 里 danger: 'x-circle'）——取 icons.ts 的 ICONS 键集
const iconNames = new Set(
  [...fs.readFileSync(path.join(root, 'src/components/icon/icons.ts'), 'utf8').matchAll(/^\s*'([^']+)':\s*`/gm)].map(
    (m) => m[1],
  ),
);
for (const c of components) {
  const direct = new Set(c.direct);
  c.events = c.loose.filter((ev) => direct.has(ev) || (!allTags.has(ev) && !iconNames.has(ev))).sort();
  delete c.loose;
  delete c.direct;
}

// 内置图标名作为枚举提示（x-icon.name / x-timeline-item.icon）：仍保留任意字符串以兼容自定义注册
const iconList = [...iconNames].sort();
if (iconList.length) {
  for (const c of components) {
    for (const p of c.props) {
      const isIconProp = (c.tag === 'x-icon' && p.name === 'name') || (c.tag === 'x-timeline-item' && p.name === 'icon');
      if (!isIconProp) continue;
      p.enums = iconList;
      p.open = true;
      p.typeText = enumTypeText(iconList, true);
    }
  }
}

/* ---------------------------- 渲染 web-types.json ---------------------------- */

function propDoc(p) {
  const bits = [];
  if (p.doc) bits.push(p.doc);
  if (p.enums?.length) {
    bits.push(
      p.enums.length > 15
        ? `可选值：共 ${p.enums.length} 个（见 IDE 自动补全）`
        : '可选值：' + p.enums.map((v) => '`' + v + '`').join(' '),
    );
  }
  if (p.reflect) bits.push('_（反射为 attribute）_');
  return bits.join('\n\n');
}

function propValueType(p) {
  if (p.enums?.length) return enumTypeText(p.enums, p.open);
  return p.scalar || p.typeText || 'string';
}

function slotDoc(name, c) {
  if (name === 'default') return '默认插槽';
  return c.headerDocs.get(name) ? mdFromDoc(c.headerDocs.get(name)) : undefined;
}

function webTypesEntries(c) {
  const attrs = c.props.filter((p) => p.attribute);
  const allProps = c.props;

  const attrEntries = attrs.map((p) => ({
    name: kebab(p.name),
    description: propDoc(p) || undefined,
    default: p.def,
    required: false,
    value: { type: propValueType(p) },
  }));

  const jsProps = allProps.map((p) => ({
    name: p.name,
    description: propDoc(p) || undefined,
    type: p.typeText || p.scalar || 'any',
    default: p.def,
    ...(p.readOnly ? { 'read-only': true } : {}),
  }));

  const slots = [
    ...(c.slots.def ? [{ name: 'default', description: slotDoc('default', c) }] : []),
    ...c.slots.named.map((n) => ({
      name: n,
      description: slotDoc(n, c),
    })),
  ];

  const events = c.events.map((ev) => ({
    name: ev,
    description: c.headerDocs.get(ev) ? mdFromDoc(c.headerDocs.get(ev)) : undefined,
  }));

  const description = c.description || undefined;
  const source = { module: pkg.name, symbol: c.name };

  /* Web Components（HTML 自定义元素）——JetBrains 直接支持的 elements 形态 */
  const element = {
    name: c.tag,
    source,
    description,
    attributes: attrEntries.length ? attrEntries : undefined,
    slots: slots.length ? slots : undefined,
    js: {
      properties: jsProps,
      ...(events.length ? { events } : {}),
    },
  };

  /* Vue 模板形态：props（kebab 名）、js.events、slots；只读 getter 不作为可传 prop 列出 */
  const vueProps = allProps
    .filter((p) => !p.readOnly)
    .map((p) => ({
      name: kebab(p.name),
      description: propDoc(p) || undefined,
      type: [p.typeText || p.scalar || 'any'],
      default: p.def,
    }));
  const vue = {
    name: c.tag,
    source,
    description,
    props: vueProps,
    slots: slots.length ? slots : undefined,
    js: events.length ? { events } : undefined,
  };

  return { element, vue };
}

const elements = [];
const vueComponents = [];
for (const c of components) {
  const { element, vue } = webTypesEntries(c);
  elements.push(element);
  vueComponents.push(vue);
}
const webTypes = {
  $schema: 'https://json.schemastore.org/web-types',
  name: pkg.name,
  version: pkg.version,
  'js-types-syntax': 'typescript',
  'description-markup': 'markdown',
  contributions: { html: { elements, 'vue-components': vueComponents } },
};

/* ------------------------ 渲染 vscode-html-custom-data ------------------------ */

const tags = components.map((c) => ({
  name: c.tag,
  description: c.description ? { kind: 'markdown', value: c.description } : undefined,
  attributes: c.props.map((p) => ({
    name: kebab(p.name),
    description: propDoc(p) ? { kind: 'markdown', value: propDoc(p) } : undefined,
    values: p.enums ? p.enums.map((v) => ({ name: v })) : undefined,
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
const enumPropCount = components.reduce((n, c) => n + c.props.filter((p) => p.enums?.length).length, 0);
const docPropCount = components.reduce((n, c) => n + c.props.filter((p) => p.doc).length, 0);
console.log(`components: ${components.length}`);
console.log(components.map(stat).join(' '));
console.log(`props with docs: ${docPropCount}; props with option values: ${enumPropCount}`);
console.log('wrote dist/web-types.json', fs.statSync(path.join(outDir, 'web-types.json')).size, 'bytes');
console.log('wrote dist/vscode-html-custom-data.json', fs.statSync(path.join(outDir, 'vscode-html-custom-data.json')).size, 'bytes');
