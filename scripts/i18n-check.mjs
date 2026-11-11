// scripts/i18n-check.mjs — 콘텐츠 JSON의 한국어 문구 중 src/i18n/en.json에 영어 번역이 없는 것을 찾는다.
// 사용: npm run i18n:check   (빠진 문구가 있으면 en.json에 붙여 넣을 수 있는 형태로 출력하고 종료 코드 1)
// 번역 대상 필드는 src/i18n/index.ts 의 TRANSLATABLE_FIELDS 와 같아야 한다.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const FIELDS = new Set(['name', 'description', 'text', 'normalText', 'snakeText', 'resultText', 'needsText', 'closedText', 'overlay']);
const FILES = ['places', 'scenes', 'items', 'characters', 'itemUseRules', 'encounters', 'facts', 'guestbook'];
const hangul = /[가-힣]/;

const en = JSON.parse(fs.readFileSync(path.join(root, 'src/i18n/en.json'), 'utf8'));
const missing = new Set();
const used = new Set();
const walk = (v) => {
  if (Array.isArray(v)) v.forEach(walk);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) {
    if (typeof x === 'string' && FIELDS.has(k) && hangul.test(x)) { used.add(x); if (!en[x]) missing.add(x); }
    else walk(x);
  }
};
for (const f of FILES) walk(JSON.parse(fs.readFileSync(path.join(root, `src/content/${f}.json`), 'utf8')));

const unused = Object.keys(en).filter((k) => !used.has(k));
if (unused.length) console.log(`(참고) 콘텐츠에 더 이상 없는 번역 ${unused.length}개 — 원문이 바뀌었을 수 있음:\n` + unused.map((k) => `  ${k}`).join('\n') + '\n');
if (!missing.size) { console.log(`영어 번역 누락 없음 (${used.size}개 문구).`); process.exit(0); }
console.log(`영어 번역이 없는 문구 ${missing.size}개 — src/i18n/en.json에 추가하세요:\n`);
for (const k of missing) console.log(`  ${JSON.stringify(k)}: "",`);
process.exit(1);
