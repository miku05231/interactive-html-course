#!/usr/bin/env node
// 把课程内容 JSON 注入通用 UI 外壳，生成单文件交互式复习课程。
// 用法: node scripts/build.mjs <course.json> <输出.html>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const shellPath = path.join(__dirname, '..', 'assets', 'shell.html');

function esc(s) {
  return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function slugKey(meta, title) {
  if (meta.id) return 'interactive-course-' + String(meta.id).replace(/[^a-zA-Z0-9_-]/g, '-') + '-v1';
  let h = 0;
  for (const ch of String(title)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return 'interactive-course-' + h.toString(36) + '-v1';
}

function defaultBadge(title) {
  const ascii = String(title).replace(/[^A-Za-z0-9 \u4e00-\u9fa5]/g, '').trim();
  const words = ascii.split(/\s+/).filter(Boolean);
  if (words.length >= 2 && words.every(w => /^[A-Za-z]/.test(w))) {
    return words.map(w => w[0]).join('').slice(0, 3).toUpperCase();
  }
  if (/^[\x00-\x7F]+$/.test(ascii)) return ascii.slice(0, 2).toUpperCase();
  return String(title).trim().slice(0, 1);
}

function validate(meta) {
  const errors = [];
  const lessons = meta.lessons || meta.course;
  if (!Array.isArray(lessons) || lessons.length === 0) {
    errors.push('缺少 lessons（或 course）数组，或数组为空');
    return { lessons: [], errors };
  }
  lessons.forEach((l, i) => {
    const tag = `第 ${i + 1} 课「${l.title || '未命名'}」`;
    if (!l.title) errors.push(`${tag}: 缺少 title`);
    if (!Array.isArray(l.cards) || l.cards.length === 0) errors.push(`${tag}: 缺少 cards 数组`);
    else l.cards.forEach((c, ci) => {
      if (!c.title) errors.push(`${tag} 卡片 ${ci + 1}: 缺少 title`);
      if (!c.html) errors.push(`${tag} 卡片 ${ci + 1}: 缺少 html`);
    });
    if (!Array.isArray(l.quiz)) errors.push(`${tag}: 缺少 quiz 数组`);
    else l.quiz.forEach((q, qi) => {
      const qt = `${tag} 小测 ${qi + 1}`;
      if (q.type === 'choice') {
        if (!Array.isArray(q.options) || q.options.length < 2) errors.push(`${qt}: 选择题需要 2 个以上 options`);
        else if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length)) errors.push(`${qt}: answer 必须是选项下标（0 开始）`);
      } else if (q.type === 'fill') {
        if (!q.answer) errors.push(`${qt}: 填空题缺少 answer`);
      } else {
        errors.push(`${qt}: type 必须是 choice 或 fill`);
      }
      if (!q.prompt) errors.push(`${qt}: 缺少 prompt`);
    });
  });
  return { lessons, errors };
}

function themeCss(theme) {
  if (!theme || typeof theme !== 'object') return '';
  const map = { primary: '--primary', primarySoft: '--primary-soft', primary2: '--primary-2', accent: '--accent' };
  const decls = [];
  for (const [k, v] of Object.entries(theme)) {
    if (map[k] && typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v)) decls.push(`${map[k]}:${v}`);
  }
  return decls.length ? `:root{${decls.join(';')}}` : '';
}

if (process.argv.length < 4) {
  console.error('用法: node scripts/build.mjs <course.json> <输出.html>');
  process.exit(1);
}

const coursePath = path.resolve(process.argv[2]);
const outPath = path.resolve(process.argv[3]);
const meta = JSON.parse(fs.readFileSync(coursePath, 'utf8'));
const { lessons, errors } = validate(meta);
if (errors.length) {
  console.error('课程内容校验失败：');
  errors.forEach(e => console.error('  - ' + e));
  process.exit(1);
}

const title = meta.title || '交互式复习课';
const badge = meta.badge || defaultBadge(title);
const subtitle = meta.subtitle || '';
const note = meta.note || `共 ${lessons.length} 课`;
const storageKey = slugKey(meta, title);

const json = JSON.stringify(lessons).replace(/</g, '\\u003c');

let shell = fs.readFileSync(shellPath, 'utf8');
const replacements = [
  ['@@COURSE_TITLE@@', esc(title)],
  ['@@COURSE_BADGE@@', esc(badge)],
  ['@@COURSE_SUBTITLE@@', esc(subtitle)],
  ['@@COURSE_NOTE@@', esc(note)],
  ['@@STORAGE_KEY@@', esc(storageKey)],
  ['@@COURSE_JSON@@', json],
  ['@@THEME@@', themeCss(meta.theme)],
];
for (const [token, value] of replacements) {
  if (!shell.includes(token)) { console.error('模板缺少占位符: ' + token); process.exit(1); }
  shell = shell.split(token).join(value);
}
if (/@@[A-Z_]+@@/.test(shell)) { console.error('仍有未替换的占位符'); process.exit(1); }

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, shell, 'utf8');

const cardCount = lessons.reduce((n, l) => n + (l.cards || []).length, 0);
const quizCount = lessons.reduce((n, l) => n + (l.quiz || []).length, 0);
console.log(`已生成 ${outPath}`);
console.log(`课程「${title}」：${lessons.length} 课 / ${cardCount} 张要点卡片 / ${quizCount} 道小测`);
console.log('进度保存在浏览器 localStorage，刷新或重新打开不会丢失。');
