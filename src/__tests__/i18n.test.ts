// __tests__/i18n.test.ts — 영어 번역: 콘텐츠 전체가 번역됐는지, 영어 콘텐츠도 검증을 통과하는지, 엔진 문구가 언어를 따르는지
import { afterEach, describe, expect, it } from 'vitest';
import { loadContent } from '../content';
import { getLang, setLang, tr } from '../i18n';
import { endingLabel } from '../engine';
import seeds from '../content/guestbook.json';

const HANGUL = /[가-힣]/;
const TEXT_FIELDS = ['name', 'description', 'text', 'normalText', 'snakeText', 'resultText', 'needsText', 'closedText', 'overlay'];

function collectStrings(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach((x) => collectStrings(x, out));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (typeof x === 'string' && TEXT_FIELDS.includes(k)) out.push(x);
      else collectStrings(x, out);
    }
  }
  return out;
}

describe('영어 번역', () => {
  afterEach(() => setLang('ko'));

  it('기본 언어는 한국어', () => {
    expect(getLang()).toBe('ko');
  });

  it('영어 콘텐츠도 검증을 통과하고, 한국어 문구가 하나도 남지 않는다 (빠지면 npm run i18n:check)', () => {
    const en = loadContent('en');
    const left = collectStrings([en.places, en.scenes, en.items, en.characters, en.itemUseRules, en.facts]).filter((s) => HANGUL.test(s));
    expect(left).toEqual([]);
    for (const s of seeds) expect(HANGUL.test(tr(s.text, 'en'))).toBe(false);
  });

  it('id·조건은 언어와 무관하게 같다', () => {
    const ko = loadContent('ko');
    const en = loadContent('en');
    expect(Object.keys(en.scenes).sort()).toEqual(Object.keys(ko.scenes).sort());
    const s = Object.keys(ko.scenes)[0];
    expect(en.scenes[s].choices.map((c) => c.id)).toEqual(ko.scenes[s].choices.map((c) => c.id));
  });

  it('고유명사 표기', () => {
    const en = loadContent('en');
    expect(en.places.dolhalmae?.name ?? '').toContain('Dolhalmae');
    expect(Object.values(en.places).map((p) => p.name)).toContain('Imgoseowon Confucian Academy');
  });

  it('엔진이 만드는 문구도 언어를 따른다', () => {
    setLang('en');
    expect(endingLabel('happy')).toBe('Happy Ending');
    setLang('ko');
    expect(endingLabel('happy')).toBe('해피 엔딩');
  });
});
