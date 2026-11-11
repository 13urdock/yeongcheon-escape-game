// content/rules/endingRules.ts — 엔딩 판정 규칙(데이터). 위→아래 첫 매치. 매치 없으면 'bad'(최종형).
import type { EndingReason, EndingType, FlagCondition } from '../../types';

export interface EndingRule {
  type: EndingType;
  when: FlagCondition;
}

// 플래그 이름은 콘텐츠 확정 시 여기서만 바꾸면 됨.
export const ENDING_RULES: EndingRule[] = [
  // (2026-11-04, story_kit 13_지네동굴 E-1-3) 동굴 결전에서 아무 준비 없이 맞섬 → 즉시 배드
  { type: 'bad', when: { type: 'flagEquals', key: 'devoured_at_cave', value: true } },
  {
    type: 'hidden',
    when: {
      type: 'and',
      conditions: [
        { type: 'flagEquals', key: 'helped_monks', value: true },
        { type: 'flagEquals', key: 'heard_monk_story', value: true },
        { type: 'flagEquals', key: 'bonglimsa_early', value: true },
        // (2026-11-06) 동굴에서 스님 말대로 강아지와 맞서 물리쳐야 히든 (위로 엔딩 삭제)
        { type: 'flagEquals', key: 'dog_defeated_snake', value: true },
      ],
    },
  },
  {
    type: 'happy',
    when: {
      type: 'and',
      conditions: [
        { type: 'hasItem', itemId: 'dog' },
        { type: 'flagEquals', key: 'prayed_at_bonglimsa', value: true },
        { type: 'flagEquals', key: 'overheard_monk_story', value: true },
        { type: 'flagEquals', key: 'defeated_snake_at_cave', value: true },
      ],
    },
  },
  { type: 'normal', when: { type: 'hasItem', itemId: 'dog' } },
];

export const FALLBACK_ENDING: EndingType = 'bad';

// 같은 엔딩 타입 안에서 어떤 엔딩 씬(본문)을 보여줄지. 위→아래 첫 매치, 없으면 `ending_<type>`.
// 배드 엔딩 3+1종: ① 삼진 ② 단서 못 찾음(기본 ending_bad) ③ 숙소 마감 ④ 동굴에서 맨손
export interface EndingSceneRule {
  type: EndingType;
  reason?: EndingReason;
  when?: FlagCondition;
  sceneId: string;
}

export const ENDING_SCENE_RULES: EndingSceneRule[] = [
  { type: 'bad', reason: 'strikes', sceneId: 'ending_bad_strikes' },
  { type: 'bad', reason: 'timeout', sceneId: 'ending_bad_timeout' },
  { type: 'bad', when: { type: 'flagEquals', key: 'devoured_at_cave', value: true }, sceneId: 'ending_bad_cave' },
];
