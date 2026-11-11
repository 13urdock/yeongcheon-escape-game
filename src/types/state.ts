// types/state.ts — 런타임 게임 상태(GameState)와 엔딩 타입. localStorage에 그대로 직렬화됨.
import type { FlagValue } from './effect';

export type EndingType = 'normal' | 'bad' | 'happy' | 'hidden';
// 엔딩에 들어온 경로: 삼진 / 22시 숙소 마감 / 최종 평가(finish·마지막 날 숙박)
export type EndingReason = 'strikes' | 'timeout' | 'final';

export interface GameState {
  // 진행
  currentSceneId: string;
  day: number;              // 1~3
  timeMinutes: number;      // 자정 기준 분. 하루 시작 09:00 = 540

  // 자원·소지
  grapes: number;
  items: string[];          // 소지 아이템 id
  companion: 'dog' | 'cat' | null;

  // 플래그 (자유 확장)
  flags: Record<string, FlagValue>;

  // 백사 시스템
  strikes: number;              // MAX_STRIKES 도달 → 즉시 배드엔딩
  snakeActiveInScene: boolean;  // 현재 씬 백사 굴림 결과 (렌더 분기용)

  // 오늘 이미 한 행동 (하루 1회 선택지 'choice:<id>', 할 일 'activity:<id>'). 다음 날 비움
  doneToday: string[];

  // 기록
  visitedPlaces: string[];
  visitedScenes: string[];

  // 메타
  saveVersion: number;
  startedAt: number;
}
