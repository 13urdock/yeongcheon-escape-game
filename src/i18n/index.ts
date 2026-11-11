// i18n/index.ts — 언어(한국어/영어) 상태 + UI 문구 사전 + 콘텐츠 번역.
// 콘텐츠(JSON)는 한국어가 원본. 영어는 en.json(한국어 원문 → 영어) 사전으로 바꿔 끼운다.
// 사전에 없는 문구는 한국어 그대로 나온다 → `npm run i18n:check`로 빠진 번역을 확인.
import enDict from './en.json';
import { CLOSED_NOTICE, NEEDS_DEFAULT_TEXT, NO_REACTION_TEXT } from '../constants';

export type Lang = 'ko' | 'en';
export const LANG_KEY = 'yeongcheon_lang';

let current: Lang = readStoredLang();

function readStoredLang(): Lang {
  try {
    const v = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null;
    return v === 'en' ? 'en' : 'ko';
  } catch { return 'ko'; }
}

export function getLang(): Lang { return current; }

export function setLang(lang: Lang): void {
  current = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* 저장 실패는 무시 */ }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.title = UI[lang].title;
  }
}

// ---- 콘텐츠 번역 ----

const EN = enDict as Record<string, string>;

// 번역 대상 필드 (id·경로·flag 이름 등은 건드리지 않음)
export const TRANSLATABLE_FIELDS = new Set([
  'name', 'description', 'text', 'normalText', 'snakeText', 'resultText', 'needsText', 'closedText', 'overlay',
]);

// 한국어 원문 한 줄을 현재 언어로. 사전에 없으면 원문.
export function tr(ko: string, lang: Lang = current): string {
  return lang === 'en' ? EN[ko] ?? ko : ko;
}

// JSON 콘텐츠를 깊게 복사하면서 번역 대상 필드만 바꾼다. 원본은 변경하지 않음.
export function localize<T>(value: T, lang: Lang = current): T {
  if (lang === 'ko') return value;
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) {
        out[k] = typeof x === 'string' && TRANSLATABLE_FIELDS.has(k) ? tr(x, lang) : walk(x);
      }
      return out;
    }
    return v;
  };
  return walk(value) as T;
}

// ---- UI 문구 ----

const ko = {
  title: '흐르는 강, 머무는 뱀',
  startSub: ['2박 3일, 축제를 앞둔 가을의 영천.', '단서를 모아 백사의 정체를 알아채라.'],
  continue: '이어하기',
  restartFromBeginning: '처음부터',
  start: '시작',
  langLabel: '언어',
  // HUD
  dayLabel: (d: number) => `${d}일차`,
  grapes: '포도',
  strikesAria: (n: number, max: number) => `삼진 아웃 ${n}/${max}`,
  // 하단 바 / 가방
  bag: '가방',
  backToStory: '이야기로 돌아가기',
  companion: '동행',
  companionDog: '강아지',
  companionCat: '고양이',
  companionNone: '없음',
  bagHint: '아이템을 누르면 지금 있는 곳에서 써 본다.',
  factsTitle: '알게 된 것',
  factsEmpty: '아직 없다.',
  // 씬
  tagActivity: '할 일',
  tagMove: '이동',
  minutes: (m: number) => `${m}분`,
  nextDoor: '바로 옆',
  // 엔딩
  endingLabels: { bad: '배드 엔딩', normal: '노멀 엔딩', happy: '해피 엔딩', hidden: '히든 엔딩' },
  reasonStrikes: '백사의 시설을 세 번 이용했다.',
  reasonTimeout: '22:00까지 숙소에 도착하지 못했다.',
  backToTitle: '처음으로',
  // 엔진이 만드는 문구
  closedNotice: CLOSED_NOTICE,
  noReaction: NO_REACTION_TEXT,
  needsDefault: NEEDS_DEFAULT_TEXT,
  gotItem: (name: string) => `${name}을(를) 얻었다`,
  lostItem: (name: string) => `${name}을(를) 잃었다`,
  usedItem: (name: string) => `${name} 사용`,
  grapesPlus: (n: number) => `포도알 +${n}`,
  grapesMinus: (n: number) => `포도알 -${n}`,
  strikeDefault: '…무언가 잘못됐다는 느낌이 든다',
  timePassed: (m: number) => `${m}분이 흘렀다`,
  activityTimePassed: (name: string, m: number) => `${name} — ${m}분이 흘렀다`,
  morningOfDay: (d: number) => `${d}일차 아침`,
  block: {
    no_edge: '그곳으로는 갈 수 없다.',
    time_over: '너무 늦었다. 오늘은 더 이동할 시간이 없다.',
    closed: '아직 문을 열지 않았다.',
    closed_hours: '지금은 운영 시간이 아니다.',
    requires_unmet: '지금은 할 수 없다.',
    done_today: '오늘은 이미 했다. 내일 다시 해 보자.',
    not_found: '지금은 할 수 없다.',
  } as Record<string, string>,
  // 방명록
  gbPlaceholder: '나도 한 장 붙이기 (이름 없이 남겨져요)',
  gbPost: '붙이기',
  gbError: '지금은 방명록을 불러오거나 남길 수 없다.',
  gbLocalOnly: '이 폰에만 저장돼요.',
};

export type UiStrings = typeof ko;

const en: UiStrings = {
  title: 'Where the River Flows, It Waits',
  startSub: ['Three days in autumn Yeongcheon, just before the festival.', 'Gather clues and uncover the White Snake.'],
  continue: 'Continue',
  restartFromBeginning: 'New Game',
  start: 'Start',
  langLabel: 'Language',
  dayLabel: (d: number) => `Day ${d}`,
  grapes: 'Grapes',
  strikesAria: (n: number, max: number) => `Strikes ${n}/${max}`,
  bag: 'Bag',
  backToStory: 'Back to the story',
  companion: 'Companion',
  companionDog: 'Dog',
  companionCat: 'Cat',
  companionNone: 'None',
  bagHint: 'Tap an item to try using it where you are.',
  factsTitle: 'Things I learned',
  factsEmpty: 'Nothing yet.',
  tagActivity: 'Do',
  tagMove: 'Go',
  minutes: (m: number) => `${m} min`,
  nextDoor: 'Next door',
  endingLabels: { bad: 'Bad Ending', normal: 'Normal Ending', happy: 'Happy Ending', hidden: 'Hidden Ending' },
  reasonStrikes: "You fell for the White Snake's traps three times.",
  reasonTimeout: "You didn't reach your lodging by 22:00.",
  backToTitle: 'Back to title',
  closedNotice: "It's not open right now.",
  noReaction: "I don't think I can use this here.",
  needsDefault: 'Not enough grapes.',
  gotItem: (name: string) => `Got: ${name}`,
  lostItem: (name: string) => `Lost: ${name}`,
  usedItem: (name: string) => `Used: ${name}`,
  grapesPlus: (n: number) => `Grapes +${n}`,
  grapesMinus: (n: number) => `Grapes -${n}`,
  strikeDefault: '…Something feels terribly wrong',
  timePassed: (m: number) => `${m} minutes passed`,
  activityTimePassed: (name: string, m: number) => `${name} — ${m} minutes passed`,
  morningOfDay: (d: number) => `Morning of Day ${d}`,
  block: {
    no_edge: "You can't get there from here.",
    time_over: "It's too late. There's no time to travel any more today.",
    closed: "It isn't open yet.",
    closed_hours: "It's not open right now.",
    requires_unmet: "You can't do that right now.",
    done_today: 'Already done today. Try again tomorrow.',
    not_found: "You can't do that right now.",
  },
  gbPlaceholder: 'Stick up a note of your own (no name needed)',
  gbPost: 'Post',
  gbError: "The guestbook can't be loaded or written to right now.",
  gbLocalOnly: 'Saved on this phone only.',
};

const UI: Record<Lang, UiStrings> = { ko, en };

// 현재 언어의 UI 문구
export function ui(lang: Lang = current): UiStrings { return UI[lang]; }
