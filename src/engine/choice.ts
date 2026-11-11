// engine/choice.ts — 선택지 적용: effects, isTrap 자동 strike, 삼진 즉시 배드, 다음 씬 결정
import type { Choice, EndingType, GameContent, GameState } from '../types';
import { MAX_STRIKES, doneChoiceKey } from '../constants';
import { ui } from '../i18n';
import { passes } from './condition';
import { resolveBranch } from './branch';
import { applyEffects } from './effect';
import { evaluateEnding } from './ending';
import { entrySceneId } from './travel';

export interface ChoiceResult {
  state: GameState;
  nextSceneId?: string;      // gameOver면 없음
  overlays: string[];
  gameOver?: EndingType;
  resultText?: string;       // 선택지의 '누르면 나오는 결과 문구'
  refused?: string;          // needs 미충족: 아무 일도 없이 이 안내만 (씬 그대로)
}

// 선택지를 적용해 다음 상태와 다음 씬을 만든다.
// - effects를 순서대로 적용, isTrap이면 strike를 자동 부여(콘텐츠에 strike effect 불필요)
// - strikes >= MAX_STRIKES → gameOver:'bad' 즉시 반환(다음 씬 계산 생략)
// - finish/마지막 날 종료 → gameOver: evaluateEnding(state)
// - 다음 씬 우선순위: goToScene > resolveNextScene > nextSceneId > nextDay.wakePlaceId 진입 씬
// 반환: { state, nextSceneId?, overlays, gameOver? } — 입력 state 불변
// - needs 미충족이면 효과 없이 refused 안내만 돌려준다 (포도알 부족 등)
// - oncePerDay면 오늘 한 행동으로 기록 (그날은 다시 안 보임)
export function applyChoice(state: GameState, choice: Choice, content: GameContent): ChoiceResult {
  if (choice.needs && !passes(choice.needs, state)) {
    return { state, overlays: [], refused: choice.needsText ?? ui().needsDefault };
  }
  const base = choice.oncePerDay ? { ...state, doneToday: [...(state.doneToday ?? []), doneChoiceKey(choice.id)] } : state;
  const r = applyEffects(base, choice.effects, content);
  let s = r.state;
  const overlays = [...r.overlays];

  if (choice.isTrap) {
    const t = applyEffects(s, [{ type: 'strike' }], content);
    s = t.state;
    overlays.push(...t.overlays);
  }
  const resultText = choice.resultText;
  if (s.strikes >= MAX_STRIKES) return { state: s, overlays, gameOver: 'bad', resultText };
  if (r.finished) return { state: s, overlays, gameOver: evaluateEnding(s), resultText };

  const nextSceneId = r.goToSceneId
    ?? (choice.resolveNextScene ? resolveBranch(choice.resolveNextScene, s, content) : undefined)
    ?? choice.nextSceneId
    ?? (r.wakePlaceId ? entrySceneId(content.places[r.wakePlaceId]) : undefined);
  if (!nextSceneId) throw new Error(`choice '${choice.id}': 다음 씬을 결정할 수 없음`);
  return { state: s, nextSceneId, overlays, resultText };
}
