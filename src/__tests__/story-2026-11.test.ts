// __tests__/story-2026-11.test.ts — 2026-11-04 스토리 반영분: 실제 콘텐츠 루트 + 엔진 보강(결과 문구·백사 재굴림·전역 아이템 반응·엔딩 변형)
import { describe, expect, it } from 'vitest';
import { loadContent } from '../content';
import {
  applyChoice, createInitialState, enterScene, evaluateEnding, pickEndingScene, useItem, visibleChoicesOf,
} from '../engine';
import type { GameState } from '../types';

const c = loadContent();
const never = () => 0.99;
const always = () => 0;
const st = (over: Partial<GameState> = {}): GameState => ({ ...createInitialState(c, 0), ...over });
const choice = (sceneId: string, id: string) => {
  const s = c.scenes[sceneId];
  const found = [...s.choices, ...(s.snakeChoices ?? [])].find((x) => x.id === id);
  if (!found) throw new Error(`${sceneId}/${id} 없음`);
  return found;
};

describe('백사 굴림: 도착할 때만', () => {
  it('같은 장소 안에서 선택지로 돌아오면 다시 굴리지 않는다', () => {
    const s = enterScene(st({ currentSceneId: 'market_walk' }), 'market_arrival', c, always, { arrival: false });
    expect(s.state.snakeActiveInScene).toBe(false);
    expect(enterScene(st(), 'market_arrival', c, always).state.snakeActiveInScene).toBe(true);
  });
  it('출렁다리 20시 이후: 도착 땐 확정, 알아챔 후 돌아오면 안 나옴', () => {
    expect(enterScene(st({ timeMinutes: 1210 }), 'bridge_arrival', c, never).state.snakeActiveInScene).toBe(true);
    expect(enterScene(st({ timeMinutes: 1210, currentSceneId: 'bridge_arrival' }), 'bridge_arrival', c, never, { arrival: false }).state.snakeActiveInScene).toBe(false);
  });
  it('시청 내부 지점은 걷기 씬에서 들어갈 때마다 굴린다', () => {
    const s = st({ currentSceneId: 'cityhall_walk' });
    expect(enterScene(s, 'cityhall_spot_3', c, always, { arrival: false }).state.snakeActiveInScene).toBe(true);
  });
  it('백사가 나오면 백사 선택지(함정/알아챔)만 보인다', () => {
    const r = enterScene(st(), 'eunhaesa_arrival', c, always);
    expect(r.visibleChoices.map((x) => x.id)).toEqual(['eunhaesa_snake_use', 'eunhaesa_snake_notice']);
  });
});

describe('선택지 결과 문구', () => {
  it('applyChoice가 resultText를 돌려준다', () => {
    const r = applyChoice(st({ currentSceneId: 'dolhalmae_intro' }), choice('dolhalmae_intro', 'intro_lift'), c);
    expect(r.resultText).toContain('플라스틱 공처럼');
    expect(r.state.flags.lifted_stone).toBe(true);
  });
});

describe('아이템 반응 (장면 > 장소 > 전역)', () => {
  it('소금: 백사가 나와 있으면 쫓아내고 소모, 아니면 반응 없음(소모 안 함)', () => {
    const snake = enterScene(st({ items: ['salt'] }), 'hanui_arrival', c, always).state;
    const r = useItem(snake, 'salt', c);
    expect(r.matched).toBe(true);
    expect(r.state.snakeActiveInScene).toBe(false);
    expect(r.state.items).not.toContain('salt');
    const calm = enterScene(st({ items: ['salt'] }), 'hanui_arrival', c, never).state;
    expect(useItem(calm, 'salt', c).matched).toBe(false);
  });
  it('강아지: 백사 앞에선 짖고, 평소엔 쓰다듬기, 봉림사에선 냄새 추적', () => {
    const snake = enterScene(st({ items: ['dog'] }), 'imgo_arrival', c, always).state;
    expect(useItem(snake, 'dog', c).resultText).toContain('짖는다');
    const calm = enterScene(st({ items: ['dog'] }), 'imgo_arrival', c, never).state;
    expect(useItem(calm, 'dog', c).resultText).toContain('프로펠러');
    const temple = enterScene(st({ items: ['dog'] }), 'bonglimsa_arrival', c, never).state;
    expect(useItem(temple, 'dog', c).resultText).toContain('킁킁');
  });
});

describe('지네 동굴 결전 → 엔딩', () => {
  const boss = (over: Partial<GameState>) => enterScene(st({ day: 3, ...over }), 'cave_boss', c, never, { arrival: false });
  const ids = (s: GameState) => visibleChoicesOf(c.scenes.cave_boss, s).map((x) => x.id);
  it('아무것도 없으면 비명 선택지만 → 동굴 배드', () => {
    const s = boss({ items: ['dog'] }).state;
    expect(ids(s)).toEqual(['cave_scream']);
    const r = applyChoice(s, choice('cave_boss', 'cave_scream'), c);
    expect(r.gameOver).toBe('bad');
    expect(pickEndingScene('bad', 'final', r.state, c)?.id).toBe('ending_bad_cave');
  });
  it('소금 + 해피 조건(강아지·예불·엿듣기) → 해피', () => {
    const s = boss({ items: ['dog', 'salt'], flags: { prayed_at_bonglimsa: true, overheard_monk_story: true } }).state;
    const r = applyChoice(s, choice('cave_boss', 'cave_throw_salt'), c);
    expect(r.gameOver).toBe('happy');
    expect(r.state.items).not.toContain('salt');
  });
  it('팥만 있어도 같은 선택지가 하나만 보인다', () => {
    expect(ids(boss({ items: ['dog', 'red_bean'] }).state)).toEqual(['cave_throw_bean']);
    expect(ids(boss({ items: ['dog', 'salt', 'red_bean'] }).state)).toEqual(['cave_throw_salt']);
  });
  it('스님 이야기를 들었으면 강아지와 맞서는 선택지 → 히든 (2026-11-06: 위로 → 강아지가 물리침)', () => {
    const s = boss({ items: ['dog'], flags: { helped_monks: true, heard_monk_story: true, bonglimsa_early: true } }).state;
    expect(ids(s)).toEqual(['cave_dog']);
    expect(applyChoice(s, choice('cave_boss', 'cave_dog'), c).gameOver).toBe('hidden');
  });
  it('히든 조건이 있어도 소금을 던지면 히든이 아니다 (강아지가 물리쳐야 히든)', () => {
    const s = boss({ items: ['dog', 'salt'], flags: { helped_monks: true, heard_monk_story: true, bonglimsa_early: true } }).state;
    expect(applyChoice(s, choice('cave_boss', 'cave_throw_salt'), c).gameOver).toBe('normal');
  });
});

describe('엔딩 본문 변형', () => {
  it('배드: 삼진/숙소 마감/단서 없음이 서로 다른 글', () => {
    const s = st();
    expect(pickEndingScene('bad', 'strikes', s, c)?.id).toBe('ending_bad_strikes');
    expect(pickEndingScene('bad', 'timeout', s, c)?.id).toBe('ending_bad_timeout');
    expect(pickEndingScene('bad', 'final', s, c)?.id).toBe('ending_bad');
    expect(evaluateEnding(s)).toBe('bad');
  });
  it('3일차 시청 마지막 장면은 20시 이후에만', () => {
    const ids = (m: number) => enterScene(st({ day: 3, timeMinutes: m }), 'cityhall_arrival', c, never).visibleChoices.map((x) => x.id);
    expect(ids(1140)).not.toContain('cityhall_final');
    expect(ids(1200)).toContain('cityhall_final');
  });
  it('3일차 시청 → 마지막 장면 → 기차역 = 최종 평가', () => {
    const s = enterScene(st({ day: 3, timeMinutes: 1200, items: ['dog'] }), 'cityhall_arrival', c, never).state;
    const toFinale = applyChoice(s, choice('cityhall_arrival', 'cityhall_final'), c);
    expect(toFinale.nextSceneId).toBe('cityhall_finale');
    expect(applyChoice(toFinale.state, choice('cityhall_finale', 'cityhall_finale_go'), c).gameOver).toBe('normal');
  });
});

describe('2026-11-04 2차 반영', () => {
  it('시청 숙박은 무료', () => {
    const r = applyChoice(st({ grapes: 3 }), choice('cityhall_arrival', 'cityhall_sleep'), c);
    expect(r.state.grapes).toBe(3);
    expect(r.state.day).toBe(2);
  });
  it('인트로 선택지는 하나(돌을 들어 본다)', () => {
    expect(c.scenes.dolhalmae_intro.choices.map((x) => x.id)).toEqual(['intro_lift']);
  });
  it('돌할매·와이너리는 백사 글이 없다', () => {
    expect(c.scenes.dolhalmae_arrival.snakeText).toBeUndefined();
    expect(c.scenes.winery_arrival.snakeChoices).toBeUndefined();
  });
  it('봉림사 망원경: 조건 미달이면 안개 힌트, 마지막 날 + 강아지면 동굴 발견', () => {
    const s = enterScene(st({ day: 2, items: ['telescope'] }), 'bonglimsa_arrival', c, never).state;
    const early = useItem(s, 'telescope', c);
    expect(early.resultText).toContain('안개');
    expect(early.state.flags.found_cave).toBeUndefined();
    expect(useItem({ ...s, day: 3, items: ['telescope', 'dog'] }, 'telescope', c).state.flags.found_cave).toBe(true);
  });
  it('출렁다리·짚라인 도착 선택지는 운영 시간에만', () => {
    const ids = (id: string, m: number) => enterScene(st({ timeMinutes: m }), id, c, never).visibleChoices.length;
    expect(ids('bridge_arrival', 600)).toBe(3);
    expect(ids('bridge_arrival', 1150)).toBe(0);
    expect(ids('zipline_arrival', 1080)).toBe(0);
  });
  it('취하리 방명록 장면에 메모지 판이 붙는다', () => {
    expect(c.scenes.chwihari_guestbook.widget).toBe('guestbook');
  });
});
