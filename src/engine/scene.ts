// engine/scene.ts — 씬 진입: 이벤트 씬 대체, 백사 등장 굴림, 렌더 텍스트/선택지/배경 결정
import type { Choice, GameContent, GameState, Scene } from '../types';
import { SNAKE_CHANCE, doneChoiceKey } from '../constants';
import { ui } from '../i18n';
import { evaluateCondition, passes } from './condition';
import { isOutsideHours } from './time';
import { entrySceneId } from './travel';

export interface EnterResult {
  state: GameState;
  scene: Scene;
  renderText: string;
  visibleChoices: Choice[];
  background: string;
}

export interface EnterOptions {
  // 이 장소에 '도착'하는 진입인지 (이동 도착·다른 장소에서 넘어옴·만남 장면 뒤). 기본 true.
  // false = 같은 장소 안에서 선택지로 돌아온 것 → 장소 단위 백사를 다시 굴리지 않는다
  // (백사 글은 모두 "~에 도착했다"로 시작하므로, 머무는 중에 갑자기 나타나면 이야기가 어긋남)
  arrival?: boolean;
}

// 씬에 진입한다.
// 1) 같은 장소의 미방문 씬 중 triggerCondition이 참인 것이 있으면 그 씬으로 대체(이벤트 우선)
// 2) 백사 판정 (씬에 snake 콘텐츠가 있을 때만)
//    - 씬 단위(scene.snakeCanAppear 지정, 예: 시청 내부 지점): 다른 씬에서 들어올 때마다 20%
//    - 장소 단위: 도착(arrival)일 때만. place.snakeFixedFrom 이후면 확정, place.snakeCanAppear면 20%
// 3) visited 기록 → 텍스트·선택지·배경 계산
// rng는 테스트에서 결정화하기 위해 주입 가능. 입력 state 불변.
export function enterScene(state: GameState, sceneId: string, content: GameContent, rng: () => number = Math.random, opts: EnterOptions = {}): EnterResult {
  const arrival = opts.arrival ?? true;
  const requested = content.scenes[sceneId];
  if (!requested) throw new Error(`scene '${sceneId}' 없음`);
  const scene = findTriggeredScene(state, requested, content) ?? requested;
  const place = content.places[scene.placeId];

  const hasSnakeContent = Boolean(scene.snakeText || scene.snakeChoices?.length);
  let snake = false;
  if (!scene.isEnding && hasSnakeContent) {
    if (scene.snakeCanAppear !== undefined) {
      if (scene.snakeCanAppear && (arrival || state.currentSceneId !== scene.id)) snake = rng() < SNAKE_CHANCE;
    } else if (arrival) {
      if (place.snakeFixedFrom !== undefined && state.timeMinutes >= place.snakeFixedFrom) snake = true;
      else if (place.snakeCanAppear) snake = rng() < SNAKE_CHANCE;
    }
  }

  const next: GameState = {
    ...state,
    currentSceneId: scene.id,
    snakeActiveInScene: snake,
    visitedPlaces: state.visitedPlaces.includes(place.id) ? state.visitedPlaces : [...state.visitedPlaces, place.id],
    visitedScenes: state.visitedScenes.includes(scene.id) ? state.visitedScenes : [...state.visitedScenes, scene.id],
  };

  return {
    state: next,
    scene,
    renderText: renderTextOf(scene, next, content),
    visibleChoices: visibleChoicesOf(scene, next),
    background: scene.background ?? place.background,
  };
}

// 렌더 본문: 백사 등장 → snakeText, 진입 씬인데 운영 시간 밖 → closedText(없으면 본문+영업 종료 문구), 그 외 normalText.
export function renderTextOf(scene: Scene, state: GameState, content: GameContent): string {
  if (state.snakeActiveInScene) return scene.snakeText ?? scene.normalText;
  const place = content.places[scene.placeId];
  if (scene.id === entrySceneId(place) && isOutsideHours(place, state.timeMinutes)) {
    return place.closedText ?? `${scene.normalText}\n\n${ui().closedNotice}`;
  }
  return scene.normalText;
}

// 현재 state 기준으로 씬의 노출 선택지(requires 통과).
// 백사가 나와 있으면 백사 버전 선택지(함정/알아챔)만 보인다 — 평소 선택지로 백사를 그냥 지나치지 못하게.
// (이때는 이동·할 일 목록도 숨는다 — travel.ts / activity.ts. 누군가 말을 걸어 오면 대답부터 해야 이야기가 이어진다)
// 하루 1회 선택지(oncePerDay)는 오늘 이미 골랐으면 숨긴다.
export function visibleChoicesOf(scene: Scene, state: GameState): Choice[] {
  const all = state.snakeActiveInScene && scene.snakeChoices?.length ? scene.snakeChoices : scene.choices;
  return all.filter((c) => passes(c.requires, state) && !(c.oncePerDay && (state.doneToday ?? []).includes(doneChoiceKey(c.id))));
}

// 같은 장소의 미방문 이벤트 씬 중 조건 참인 첫 씬. 자기 자신은 제외.
function findTriggeredScene(state: GameState, target: Scene, content: GameContent): Scene | undefined {
  return Object.values(content.scenes).find(
    (s) => s.id !== target.id && s.placeId === target.placeId && s.triggerCondition !== undefined
      && !state.visitedScenes.includes(s.id) && evaluateCondition(s.triggerCondition, state),
  );
}
