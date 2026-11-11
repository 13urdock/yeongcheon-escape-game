// 장면별 배경(2026-11-11): 씬·선택지·활동·아이템 규칙의 background가 장소 배경 대신 쓰이는지
import { describe, expect, it } from 'vitest';
import { loadContent } from '../content';
import { createInitialState, doActivity, enterScene, useItem } from '../engine';

const c = loadContent();
const never = () => 0.99;
const st = (patch = {}) => ({ ...createInitialState(c), ...patch });

describe('장면별 배경', () => {
  it('씬에 background가 있으면 그것, 없으면 장소 배경', () => {
    expect(enterScene(st(), 'market_spot_1', c, never, { arrival: false }).background).toBe('assets/bg/market_spot_1.png');
    expect(enterScene(st(), 'market_arrival', c, never).background).toBe('assets/bg/market.png');
  });
  it('활동 결과는 활동 배경을 돌려준다', () => {
    const s = st({ currentSceneId: 'winery_arrival', timeMinutes: 600 });
    expect(doActivity(s, 'grape_picking', c).background).toBe('assets/bg/winery_vineyard.png');
  });
  it('봉림사에서 망원경을 쓰면 전망 그림', () => {
    const s = st({ currentSceneId: 'bonglimsa_arrival', items: ['telescope'] });
    const r = useItem(s, 'telescope', c);
    expect(r.matched).toBe(true);
    expect(r.background).toBe('assets/bg/bonglimsa_lookout.png');
  });
  it('배경 경로는 모두 assets/bg/<소문자_이름>.png 규약', () => {
    const bgs = new Set<string>();
    for (const p of Object.values(c.places)) { bgs.add(p.background); p.activities.forEach((a) => a.background && bgs.add(a.background)); }
    for (const s of Object.values(c.scenes)) { if (s.background) bgs.add(s.background); [...s.choices, ...(s.snakeChoices ?? [])].forEach((x) => x.background && bgs.add(x.background)); }
    for (const r of c.itemUseRules) if (r.background) bgs.add(r.background);
    for (const b of bgs) expect(b).toMatch(/^assets\/bg\/[a-z0-9_]+\.png$/);
  });
});
