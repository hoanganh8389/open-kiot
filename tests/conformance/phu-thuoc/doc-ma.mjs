// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:15 PM Johnny Chu - Chu Hoàng Anh] P9-DO — đọc mã máy chủ bằng cây cú pháp TypeScript: khai báo cấp tệp nào dùng khai báo nào, chạm bảng nào, khai thao tác nào.
//   Không nạp mã, không cần CSDL. Giới hạn:
//   - Tên bảng ghép lúc chạy (sql.table, sql.raw, `UPDATE ${x}`) không biết là bảng nào; chỉ đếm số chỗ.
//   - Đọc qua khung nhìn (CREATE VIEW), trigger trong CSDL, ghi qua hàm của lõi: không thấy.
//   - Gọi qua sự kiện, qua tham số hàm hay `ctx.*`: không thấy là phụ thuộc.
//   - Khoang hiểu theo nơi đặt tệp; biến cục bộ trùng tên với tên nhập vẫn tính là một lần dùng.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import ts from 'typescript';

export const SRC = 'apps/api/src/';
const SKIP = new Set(['node_modules', 'dist', 'coverage', 'test']);

function walk(root, dir, re, acc = []) {
  if (!existsSync(join(root, dir))) return acc;
  for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(root, p, re, acc); } else if (re.test(e.name)) acc.push(p);
  }
  return acc;
}

/** Bảng do migration của repo tạo ra (db/migrations và migration riêng của từng module). */
export function readTables(root) {
  const files = [...walk(root, 'db/migrations', /\.sql$/), ...walk(root, 'modules', /\.sql$/)];
  const tables = new Map();
  for (const f of files) {
    const text = readFileSync(join(root, f), 'utf8').replace(/--[^\n]*/g, '');
    for (const m of text.matchAll(/CREATE TABLE(?:\s+IF NOT EXISTS)?\s+(?:\w+\.)?(\w+)/gi)) if (!tables.has(m[1])) tables.set(m[1], f);
  }
  return tables;
}

// ---- câu SQL trong chuỗi ----
const HOLE = '\u0001'; // chỗ `${…}` trong chuỗi
const WRITE = [/\b(?:INSERT\s+INTO|DELETE\s+FROM|MERGE\s+INTO)\s+(?:ONLY\s+)?(?:public\.)?"?(\w+|\u0001)/gi, /\bUPDATE\s+(?:ONLY\s+)?(?:public\.)?"?(\w+|\u0001)"?\s+(?:AS\s+)?(?:\w+\s+)?SET\b/gi];
const TAIL = /\b(?:INSERT\s+INTO|DELETE\s+FROM|(?<!(?:FOR|DO|OR|KEY|BEFORE|AFTER)\s+)UPDATE)\s+$/; // 'UPDATE ' + tên
const READ = /(?<!\bDELETE\s+)\b(?:FROM|JOIN|USING)\s+(?:ONLY\s+)?(?:public\.)?"?(\w+)/gi;
const KYSELY_WRITE = new Set(['insertInto', 'updateTable', 'deleteFrom', 'mergeInto', 'replaceInto']);
const KYSELY_READ = /^(selectFrom|(inner|left|right|full)Join)$/;

/** Chữ của chuỗi; nhánh ghép tên bảng bằng dấu + cũng lộ ra vì phần đứng trước kết thúc bằng từ khoá ghi. */
function textOf(n) {
  if (ts.isStringLiteralLike(n)) return n.text;
  if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => HOLE + s.literal.text).join('');
  return null;
}

function scanSql(text, node) {
  for (const re of WRITE) for (const m of text.matchAll(re)) if (m[1] === HOLE) node.dynamic++; else node.writes.add(m[1].toLowerCase());
  if (TAIL.test(text)) node.dynamic++;
  for (const m of text.matchAll(READ)) node.reads.add(m[1].toLowerCase());
}

function scanCall(call, node) {
  const fn = call.expression;
  if (!ts.isPropertyAccessExpression(fn)) return;
  const name = fn.name.text;
  if (ts.isIdentifier(fn.expression) && fn.expression.text === 'sql' && ['table', 'raw', 'id'].includes(name)) node.dynamic++;
  const write = KYSELY_WRITE.has(name);
  if (!write && !KYSELY_READ.test(name)) return;
  const arg = call.arguments[0];
  if (arg && ts.isStringLiteralLike(arg)) (write ? node.writes : node.reads).add(arg.text.replace(/^public\./, '').split(/\s/)[0].toLowerCase());
  else if (write) node.dynamic++;
}

// ---- khai báo và chỗ dùng ----
const isNameOnly = (id) => {
  const p = id.parent;
  if (ts.isPropertyAccessExpression(p) || ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isVariableDeclaration(p) || ts.isParameter(p) || ts.isMethodDeclaration(p)) return p.name === id;
  return ts.isBindingElement(p) && (p.name === id || p.propertyName === id);
};
const bare = (n) => (n && (ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isParenthesizedExpression(n)) ? bare(n.expression) : n); // bỏ `as …`, `satisfies …`, ngoặc
const literalField = (call, key) => {
  const arg = bare(call.arguments[0]);
  const prop = arg && ts.isObjectLiteralExpression(arg) ? arg.properties.find((x) => ts.isPropertyAssignment(x) && x.name.getText() === key) : null;
  return prop ? bare(prop.initializer) : null;
};
const literalText = (n) => (n && ts.isStringLiteralLike(n) ? n.text : null);

function scanDeclaration(file, sf, name, decl, out) {
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
  const node = { file, name, line: line(decl), text: literalText(decl.initializer), refs: new Map(), reads: new Set(), writes: new Set(), loads: [], dynamic: 0 };
  const visit = (x) => {
    if ((ts.isTypeNode(x) && !ts.isExpressionWithTypeArguments(x)) || ts.isInterfaceDeclaration(x) || ts.isTypeAliasDeclaration(x)) return;
    if (ts.isIdentifier(x) && !isNameOnly(x)) { if (!node.refs.has(x.text)) node.refs.set(x.text, line(x)); }
    const text = textOf(x);
    if (text !== null) scanSql(text, node);
    if (ts.isCallExpression(x)) {
      scanCall(x, node);
      const callee = x.expression.getText();
      if (x.expression.kind === ts.SyntaxKind.ImportKeyword) node.loads.push({ spec: literalText(x.arguments[0]), line: line(x) });
      if (callee === 'defineAction') {
        const id = literalField(x, 'id');
        out.actions.push({ id: literalText(id), constant: id && ts.isIdentifier(id) ? id.text : null, file, line: line(x) }); // id: HẰNG ⇒ do.mjs tra giá trị của hằng
      }
      if (callee === 'defineEntity') {
        const storage = literalField(x, 'storage');
        const table = storage && ts.isObjectLiteralExpression(storage) ? storage.properties.find((p) => p.name?.getText() === 'table') : null;
        const entity = { key: literalText(literalField(x, 'key')), table: literalText(table?.initializer), file, line: line(x) };
        out.entities.push(entity);
        if (entity.table) node.writes.add(entity.table); // lõi sinh thao tác tạo / sửa trên bảng này
      }
    }
    ts.forEachChild(x, visit);
  };
  visit(decl);
  return node;
}

const bindingNames = (n) => (ts.isIdentifier(n) ? [n.text] : n.elements.flatMap((e) => (e.name ? bindingNames(e.name) : [])));

/** Đọc toàn bộ mã máy chủ dưới `root`. */
export function readCode(root) {
  const files = [...walk(root, SRC.slice(0, -1), /\.m?ts$/), ...walk(root, 'modules', /\.m?ts$/)].filter((f) => !/\.d\.ts$|\.test\.ts$/.test(f));
  const known = new Set(files);
  const packages = new Map(); // tên gói module trong repo → tệp đầu vào
  for (const f of walk(root, 'modules', /^package\.json$/)) {
    const pkg = JSON.parse(readFileSync(join(root, f), 'utf8'));
    const entry = pkg.exports?.['.']?.default;
    if (entry) packages.set(pkg.name, posix.join(posix.dirname(f), entry));
  }
  const resolveFile = (from, spec) => {
    if (!spec?.startsWith('.')) return packages.get(spec) ?? null;
    const base = posix.join(posix.dirname(from), spec).replace(/\.m?js$/, '');
    return [`${base}.ts`, `${base}.mts`, `${base}/index.ts`, base].find((p) => known.has(p)) ?? null;
  };
  const out = { files, nodes: [], imports: [], actions: [], entities: [], names: new Map(), resolveFile };
  for (const file of files) readFile(root, file, resolveFile, out);
  return out;
}

function readFile(root, file, resolveFile, out) {
  const sf = ts.createSourceFile(file, readFileSync(join(root, file), 'utf8'), ts.ScriptTarget.Latest, true);
  const scope = { local: new Set(), imported: new Map(), stars: [], loads: [] };
  out.names.set(file, scope);
  const link = (n, typeOnly) => {
    const target = resolveFile(file, n.moduleSpecifier.text);
    if (target) out.imports.push({ from: file, to: target, typeOnly, line: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1 });
    return target;
  };
  for (const s of sf.statements) {
    if (ts.isImportDeclaration(s)) {
      const named = s.importClause?.namedBindings;
      const specs = named && ts.isNamedImports(named) ? named.elements : [];
      const typeOnly = Boolean(s.importClause?.isTypeOnly || (specs.length && !s.importClause.name && specs.every((e) => e.isTypeOnly)));
      const target = link(s, typeOnly);
      if (!target || typeOnly) continue;
      if (!s.importClause) scope.loads.push({ target, line: out.imports.at(-1).line });
      if (s.importClause?.name) scope.imported.set(s.importClause.name.text, [target, 'default']);
      if (named && ts.isNamespaceImport(named)) scope.imported.set(named.name.text, [target, '*']);
      for (const e of specs) if (!e.isTypeOnly) scope.imported.set(e.name.text, [target, (e.propertyName ?? e.name).text]);
    } else if (ts.isExportDeclaration(s)) {
      const target = s.moduleSpecifier ? link(s, s.isTypeOnly) : file;
      if (!target || s.isTypeOnly) continue;
      if (!s.exportClause) scope.stars.push(target);
      else if (ts.isNamedExports(s.exportClause)) for (const e of s.exportClause.elements) if (target !== file || e.propertyName) scope.imported.set(e.name.text, [target, (e.propertyName ?? e.name).text]);
    } else {
      for (const d of ts.isVariableStatement(s) ? s.declarationList.declarations : [s]) {
        const names = d.name ? bindingNames(d.name) : [`(cấp tệp, dòng ${sf.getLineAndCharacterOfPosition(d.getStart()).line + 1})`];
        for (const n of names) { scope.local.add(n); out.nodes.push(scanDeclaration(file, sf, n, d, out)); }
      }
    }
  }
}
