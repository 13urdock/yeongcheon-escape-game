// engine/ending.ts — 최종 평가: ENDING_RULES로 엔딩 타입 판정, 엔딩 씬 조회
import type { EndingReason, EndingType, GameContent, GameState, Scene } from '../types';
import { ENDING_RULES, ENDING_SCENE_RULES, FALLBACK_ENDING } from '../content/rules/endingRules';
import { evaluateCondition } from './condition';

// 규칙을 위→아래 평가해 첫 매치 타입 반환. 매치 없으면 'bad'(최종형 배드).
export function evaluateEnding(state: GameState): EndingType {
  for (const r of ENDING_RULES) {
    if (evaluateCondition(r.when, state)) return r.type;
  }
  return FALLBACK_ENDING;
}

// 해당 타입의 엔딩 씬(isEnding && endingType)을 찾는다. `ending_<type>` 우선. 없으면 undefined (validate가 사전에 잡음).
export function findEndingScene(type: EndingType, content: GameContent): Scene | undefined {
  const main = content.scenes[`ending_${type}`];
  if (main?.isEnding && main.endingType === type) return main;
  return Object.values(content.scenes).find((s) => s.isEnding && s.endingType === type);
}

// 엔딩 타입 + 들어온 경로 + 상태로 보여줄 엔딩 씬을 고른다 (배드 엔딩 변형 등). ENDING_SCENE_RULES 첫 매치.
export function pickEndingScene(type: EndingType, reason: EndingReason, state: GameState, content: GameContent): Scene | undefined {
  for (const r of ENDING_SCENE_RULES) {
    if (r.type !== type) continue;
    if (r.reason && r.reason !== reason) continue;
    if (r.when && !evaluateCondition(r.when, state)) continue;
    const s = content.scenes[r.sceneId];
    if (s?.isEnding) return s;
  }
  return findEndingScene(type, content);
}
