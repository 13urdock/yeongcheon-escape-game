// __tests__/story-2026-11-06.test.ts — 2026-11-06 수정: 백사 앞 이동·할 일 숨김, 하루 1회 행동, 돈 부족 안내, 알게 된 것, 장소별 정리
import { describe, expect, it } from 'vitest';
import { loadContent } from '../content';
import { applyChoice, availableActivities, availableEdges, createInitialState, doActivity, enterScene, visibleChoicesOf } from '../engine';
import type { GameState } from '../types';

const c = loadContent();
const never = () => 0.99;
const always = () => 0;
const st = (over: Partial<GameState> = {}): GameState => ({ ...createInitialState(c, 0), ...over });
const pick = (sceneId: string, id: string) => c.scenes[sceneId].choices.find((x) => x.id === id)!;
const visible = (sceneId: string, s: GameState) => visibleChoicesOf(c.scenes[sceneId], s).map((x) => x.id);

describe('백사가 나오면 이동·할 일 목록을 숨긴다', () => {
  it('은해사 백사: 이동·할 일 없음, 평소엔 있음', () => {
    const snake = enterScene(st(), 'eunhaesa_arrival', c, always).state;
    expect(availableEdges(snake, c)).toEqual([]);
    expect(availableActivities(snake, c)).toEqual([]);
    expect(doActivity(snake, 'bows_108', c).blocked).toBe('not_found');
    const calm = enterScene(st(), 'eunhaesa_arrival', c, never).state;
    expect(availableEdges(calm, c).length).toBeGreaterThan(0);
    expect(availableActivities(calm, c).map((a) => a.id)).toEqual(['bows_108']);
  });
  it('알아챔 후 돌아오면 다시 이동할 수 있다', () => {
    const snake = enterScene(st(), 'eunhaesa_arrival', c, always).state;
    const r = applyChoice(snake, c.scenes.eunhaesa_arrival.snakeChoices!.find((x) => x.id === 'eunhaesa_snake_notice')!, c);
    const back = enterScene(r.state, r.nextSceneId!, c, always, { arrival: false }).state;
    expect(availableEdges(back, c).length).toBeGreaterThan(0);
  });
});

describe('하루에 한 번만', () => {
  it('선택지: 고르면 그날은 사라지고 다음 날 다시 보인다', () => {
    const s = enterScene(st(), 'winery_arrival', c, never).state;
    expect(visible('winery_arrival', s)).toContain('winery_ask');
    const r = applyChoice(s, pick('winery_arrival', 'winery_ask'), c);
    expect(visible('winery_arrival', r.state)).not.toContain('winery_ask');
    const slept = applyChoice(enterScene(r.state, 'cityhall_arrival', c, never).state, pick('cityhall_arrival', 'cityhall_sleep'), c).state;
    expect(visible('winery_arrival', slept)).toContain('winery_ask');
  });
  it('할 일: 하면 그날은 목록에서 빠지고 다시 할 수 없다', () => {
    const s = enterScene(st(), 'winery_arrival', c, never).state;
    const r = doActivity(s, 'wine_tasting', c);
    expect(r.blocked).toBeUndefined();
    expect(availableActivities(r.state, c).map((a) => a.id)).not.toContain('wine_tasting');
    expect(doActivity(r.state, 'wine_tasting', c).blocked).toBe('done_today');
  });
});

describe('사는 선택지는 돈이 없어도 보인다', () => {
  it('소금: 포도알 0이면 안내만, 2면 산다', () => {
    const poor = st({ currentSceneId: 'market_spot_5' });
    expect(visible('market_spot_5', poor)).toContain('market_buy_salt');
    const r = applyChoice(poor, pick('market_spot_5', 'market_buy_salt'), c);
    expect(r.refused).toContain('포도알이 모자란다');
    expect(r.state.items).not.toContain('salt');
    const rich = applyChoice(st({ grapes: 2 }), pick('market_spot_5', 'market_buy_salt'), c);
    expect(rich.state.items).toContain('salt');
    expect(rich.state.grapes).toBe(0);
  });
  it('시청 다방 입장료도 같은 방식', () => {
    expect(visible('cityhall_walk', st())).toContain('cityhall_walk_to_2');
    expect(applyChoice(st(), pick('cityhall_walk', 'cityhall_walk_to_2'), c).refused).toBeTruthy();
  });
  it('망원경은 만물상 할아버지가 그냥 준다', () => {
    const r = applyChoice(st(), pick('market_spot_3', 'market_get_telescope'), c);
    expect(r.state.items).toContain('telescope');
    expect(visible('market_spot_3', r.state)).not.toContain('market_get_telescope');
  });
});

describe('장소별 정리', () => {
  it('시장 도착은 둘러보기 하나', () => {
    expect(visible('market_arrival', st())).toEqual(['market_walk_start']);
  });
  it('시청에서 돌할매로 가는 길은 없다', () => {
    const s = enterScene(st({ visitedPlaces: ['dolhalmae'] }), 'cityhall_arrival', c, never).state;
    expect(availableEdges(s, c).map((e) => e.edge.toPlaceId)).not.toContain('dolhalmae');
  });
  it('지네 동굴: 이동·할 일 없이 선택지만, 비석을 볼 수 있다', () => {
    const s = enterScene(st({ day: 3, items: ['dog'] }), 'cave_arrival', c, never).state;
    expect(availableEdges(s, c)).toEqual([]);
    expect(availableActivities(s, c)).toEqual([]);
    expect(visible('cave_arrival', s)).toEqual(['cave_enter', 'cave_stele', 'cave_flee']);
  });
  it('출렁다리 선택지 세 개', () => {
    const s = enterScene(st({ timeMinutes: 600 }), 'bridge_arrival', c, never);
    expect(s.visibleChoices.map((x) => x.text)).toEqual(['출렁다리를 건넌다', '안내판을 읽어본다', '기념사진을 남긴다']);
  });
  it('한의마을 성격 테스트: 네 가지 중 고르면 결과', () => {
    expect(c.scenes.hanui_constitution_result.choices).toHaveLength(4);
    expect(c.scenes.hanui_constitution_result.normalText).toContain('재미로');
  });
  it('보현사 전설: 은해사 노보살이 흘리고, 봉림사 노스님 이야기가 두 장면으로 이어진다', () => {
    const hint = c.scenes.eunhaesa_arrival.choices.find((x) => x.id === 'eunhaesa_old_story')!;
    expect(hint.effects?.some((e) => e.type === 'setFlag' && e.key === 'know_bohyeonsa_legend')).toBe(true);
    expect(c.scenes.bonglimsa_monk_story.choices[0].nextSceneId).toBe('bonglimsa_monk_story_2');
    const listen = c.scenes.bonglimsa_monk_story_2.choices.find((x) => x.id === 'monk_story_listen')!;
    expect(listen.effects?.some((e) => e.type === 'setFlag' && e.key === 'heard_monk_story')).toBe(true);
  });
  it('칠석은 옛 보현사 전설(은해사 노보살·봉림사 노스님 이야기)에만 나온다', () => {
    const legendIds = ['bonglimsa_monk_story', 'bonglimsa_monk_story_2'];
    const scenes = Object.fromEntries(Object.entries(c.scenes).filter(([id]) => !legendIds.includes(id)));
    const ea = scenes.eunhaesa_arrival;
    scenes.eunhaesa_arrival = { ...ea, choices: ea.choices.filter((x) => x.id !== 'eunhaesa_old_story') };
    const others = JSON.stringify([scenes, c.places, c.items, c.itemUseRules]);
    expect(others).not.toMatch(/칠석|칠월/);
  });
  it('알게 된 것: 모든 사실의 플래그를 어딘가에서 켠다', () => {
    const all = JSON.stringify([c.scenes, c.places, c.itemUseRules]);
    for (const f of c.facts) expect(all, f.flag).toContain(`"key":"${f.flag}"`);
  });
});

describe('취하리 첫 방문', () => {
  it('처음 들어오면 모임 장면, 그 뒤로는 평소 도착 글', () => {
    const first = enterScene(st(), 'chwihari_arrival', c, never);
    expect(first.scene.id).toBe('chwihari_first_visit');
    const r = applyChoice(first.state, first.visibleChoices[0], c);
    const back = enterScene(r.state, r.nextSceneId!, c, never, { arrival: false });
    expect(back.scene.id).toBe('chwihari_arrival');
    expect(enterScene(back.state, 'chwihari_arrival', c, never).scene.id).toBe('chwihari_arrival');
  });
});
