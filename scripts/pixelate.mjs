// scripts/pixelate.mjs — photos/cropped/(없으면 photos/)의 사진을 ドット絵こんばーた(app.monopro.org/pixel)로 픽셀화해
// public/assets/bg/<파일이름>.png 로 저장한다. 브라우저 없이 사이트 폼에 직접 업로드(POST)한다.
// (사이트에 팝업 광고가 떠서 브라우저로 버튼을 누르는 방식은 계속 타임아웃 났음 — 2026-11-11)
//
// 사용법 (프로젝트 루트에서):
//   npm run pixelate                 # 새로 넣었거나 바뀐 사진만 변환
//   npm run pixelate -- --force      # 전부 다시 변환
//   npm run pixelate -- --only market,cave
//   npm run pixelate -- --colors 16 --dot 2
//
// 사진 파일 이름: 장소 id 또는 장소 이름(places.json 기준). 예) market.jpg, 시장.jpg, 지네 동굴.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PHOTO_DIR = path.join(ROOT, 'photos');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'bg');
const PLACES = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'content', 'places.json'), 'utf8'));
const SITE = process.env.PIXEL_URL ?? 'https://app.monopro.org/pixel/';
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.bmp': 'image/bmp' };
const EXTS = new Set(Object.keys(MIME));

// ---- 옵션 ----
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : def; };
const flag = (name) => argv.includes(`--${name}`);
const COLORS = opt('colors', '16');          // 色の数: 2 / 4 / 8 / 16
const DOT = opt('dot', '2');                // ドットの大きさ: 1~4 (사이트 기본 2)
const ONLY = opt('only', '')?.split(',').map((s) => s.trim()).filter(Boolean) ?? [];
const FORCE = flag('force');

if (!['2', '4', '8', '16'].includes(COLORS)) throw new Error(`--colors 는 2/4/8/16 중 하나: ${COLORS}`);
if (!['1', '2', '3', '4'].includes(DOT)) throw new Error(`--dot 는 1~4 중 하나: ${DOT}`);

// ---- 사진 ↔ 배경 매칭 ----
// photos/cropped/ (4:3로 잘라 둔 사진)가 있으면 그걸, 없으면 photos/ 원본을 쓴다.
// 파일 이름(확장자 뺀 것) = 배경 파일 이름. 예) market_spot_1.png → public/assets/bg/market_spot_1.png
// 콘텐츠 JSON(장소·씬·선택지·활동·아이템 규칙)에서 "background"로 쓰이는 것만 변환한다. 장소는 한글 이름도 된다.
const SRC_DIR = fs.existsSync(path.join(PHOTO_DIR, 'cropped')) ? path.join(PHOTO_DIR, 'cropped') : PHOTO_DIR;
const norm = (s) => s.normalize('NFC').replace(/\s+/g, '').toLowerCase();
const targets = new Map(); // norm(stem) → { label, bg }
const collect = (v) => {
  if (Array.isArray(v)) return v.forEach(collect);
  if (v && typeof v === 'object') {
    if (typeof v.background === 'string') { const stem = path.basename(v.background, path.extname(v.background)); targets.set(norm(stem), { label: stem, bg: v.background }); }
    Object.values(v).forEach(collect);
  }
};
for (const f of ['places.json', 'scenes.json', 'itemUseRules.json']) collect(JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'content', f), 'utf8')));
for (const p of PLACES) targets.set(norm(p.name), { label: p.name, bg: p.background });

if (!fs.existsSync(PHOTO_DIR)) { fs.mkdirSync(PHOTO_DIR, { recursive: true }); console.log(`photos/ 폴더를 만들었어요. 사진을 넣고 다시 실행하세요.`); process.exit(0); }
fs.mkdirSync(OUT_DIR, { recursive: true });

// 지난번 변환 설정(색 수·도트)과 다르면 전부 다시 변환한다.
const STAMP = path.join(OUT_DIR, '.pixelate.json');
const setting = JSON.stringify({ colors: COLORS, dot: DOT });
const settingChanged = !fs.existsSync(STAMP) || fs.readFileSync(STAMP, 'utf8').trim() !== setting;
if (settingChanged && !FORCE) console.log(`· 변환 설정이 바뀌어 전부 다시 변환합니다 (색 ${COLORS}, 도트 ${DOT})`);

const jobs = [];
const unknown = [];
const seen = new Map();
for (const f of fs.readdirSync(SRC_DIR)) {
  const ext = path.extname(f).toLowerCase();
  if (!EXTS.has(ext)) continue;
  const t = targets.get(norm(path.basename(f, path.extname(f))));
  if (!t) { unknown.push(f); continue; }
  if (seen.has(t.bg)) { console.warn(`! '${t.label}' 사진이 2장: ${seen.get(t.bg)}, ${f} → ${f}는 건너뜀`); continue; }
  seen.set(t.bg, f);
  const id = path.basename(t.bg, path.extname(t.bg));
  if (ONLY.length && !ONLY.includes(id)) continue;
  const src = path.join(SRC_DIR, f);
  const out = path.join(ROOT, 'public', t.bg);
  if (!FORCE && !settingChanged && fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs) continue;
  jobs.push({ place: { id, name: t.label }, src, out });
}

console.log(`사진 폴더: ${path.relative(ROOT, SRC_DIR)}`);
if (unknown.length) console.warn(`! 게임에서 안 쓰는 파일(건너뜀): ${unknown.join(', ')}`);
const missing = [...new Set([...targets.values()].map((t) => t.bg))].filter((bg) => !seen.has(bg));
if (missing.length) console.log(`· 아직 사진 없는 배경: ${missing.map((bg) => path.basename(bg, path.extname(bg))).join(', ')}`);
if (!jobs.length) { fs.writeFileSync(STAMP, setting); console.log('변환할 사진이 없어요. (이미 변환된 건 --force 로 다시)'); process.exit(0); }

// ---- 변환: 사이트 폼(multipart POST)에 직접 올리고 결과 PNG를 받는다 ----
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function convert(buf, name, mime) {
  const fd = new FormData();
  fd.append('image', new Blob([buf], { type: mime }), name);
  fd.append('resume', '');
  fd.append('k', COLORS);
  fd.append('scale', DOT);
  for (const k of ['blur', 'erode', 'saturation', 'contrast']) fd.append(k, '0');
  // alpha(투명 PNG)·to_tw(1px 투명)·dither는 보내지 않음 = 끔
  const res = await fetch(SITE, { method: 'POST', body: fd, signal: AbortSignal.timeout(90_000) });
  if (!res.ok) throw new Error(`업로드 실패 HTTP ${res.status}`);
  const html = await res.text();
  const m = html.match(/src="([^"]*static\/results\/[^"]+\.png)"/);
  if (!m) throw new Error('결과 그림을 못 찾음 (사이트 구조가 바뀌었을 수 있음)');
  const img = await fetch(new URL(m[1], SITE), { signal: AbortSignal.timeout(60_000) });
  if (!img.ok) throw new Error(`결과 다운로드 실패 HTTP ${img.status}`);
  const out = Buffer.from(await img.arrayBuffer());
  if (out.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('결과가 PNG가 아님');
  return out;
}

let ok = 0;
const failed = [];
for (const { place, src, out } of jobs) {
  process.stdout.write(`→ ${place.name} (${path.basename(src)}) ... `);
  const ext = path.extname(src).toLowerCase();
  const input = fs.readFileSync(src);
  if (input.length > 4 * 1024 * 1024) { failed.push(place.name); console.log('실패: 4MB 넘음 (사이트 제한)'); continue; }
  let last;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const buf = await convert(input, `${place.id}${ext}`, MIME[ext] ?? 'application/octet-stream');
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, buf);
      ok++; last = null;
      console.log(`OK → ${path.relative(ROOT, out)} (${Math.round(buf.length / 1024)}KB)`);
      break;
    } catch (e) {
      last = e;
      if (attempt < 3) { process.stdout.write(`재시도${attempt} `); await sleep(3000 * attempt); }
    }
  }
  if (last) { failed.push(place.name); console.log(`실패: ${String(last.message ?? last).split('\n')[0]}`); }
  await sleep(1500); // 무료 사이트라 연속 요청 간격을 둔다
}

if (!failed.length) fs.writeFileSync(STAMP, setting);
console.log(`\n완료 ${ok}/${jobs.length}${failed.length ? ` · 실패: ${failed.join(', ')} (--only 로 재시도)` : ''}`);
process.exit(failed.length ? 1 : 0);
