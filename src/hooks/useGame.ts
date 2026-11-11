// hooks/useGame.ts — GameState를 보유하고 엔진 함수를 래핑하며 매 변경마다 자동 저장. 규칙 계산은 엔진에 위임.
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Activity, Choice, EndingReason, EndingType, GameContent, GameState, Scene } from '../types';
import {
  applyChoice, availableActivities, renderTextOf, rollEncounter, availableEdges, checkLodgingDeadline, clearSave, createInitialState,
  doActivity, enterScene, hasSave, loadGame, pickEndingScene, saveGame, travelTo, useItem,
  visibleChoicesOf,
} from '../engine';
import { ui } from '../i18n';

export type Phase = 'start' | 'play' | 'ending';
export type { EndingReason };

export interface SceneViewModel {
  scene: Scene;
  renderText: string;
  visibleChoices: Choice[];
  background: string;
  placeName: string;
}

// lead = 엔딩 직전 행동의 결과 문구(예: 동굴에서 소금을 던진 장면, 세 번째 함정). 엔딩 본문 위에 나온다.
export interface EndingInfo { type: EndingType; reason: EndingReason; text: string; lead?: string; background?: string }

// 스토리 영역에서 본문 아래에 덧붙는 문구. 이 게임에 팝업은 없다.
// - lead:   선택지 결과 문구 중 '다음 장면으로 넘어가는 말' (본문 위에 나옴)
// - status: 효과로 생긴 상태 변화 (포도알 +3, 강아지을(를) 얻었다 …)
// - text:   선택지·활동·아이템 사용의 결과 서술 (본문 아래)
// - warn:   이동 불가 등 안내
export interface Note { kind: 'lead' | 'status' | 'text' | 'warn'; text: string }

export interface GameApi {
  phase: Phase;
  state: GameState | null;
  view: SceneViewModel | null;
  ending: EndingInfo | null;
  notes: Note[];                   // 현재 씬 본문 아래에 붙일 문구들 (씬이 바뀌면 새로 시작)
  edges: ReturnType<typeof availableEdges>;
  activities: Activity[];
  canContinue: boolean;
  startNew: () => void;
  continueGame: () => void;
  restart: () => void;             // 엔딩 후 시작 화면으로 (세이브는 엔딩 진입 시 이미 삭제됨)
  choose: (choice: Choice) => void;
  travel: (placeId: string) => void;
  activity: (activityId: string) => void;
  use: (itemId: string) => void;   // 결과는 notes로 스토리 영역에 붙는다
}

// 이동·할 일이 막혔을 때 안내 (현재 언어)
const blockMessage = (reason: string) => ui().block[reason] ?? ui().block.not_found;

const statusNotes = (list: string[]): Note[] => list.map((text) => ({ kind: 'status', text }));

// 게임 전체 상태 머신. 화면(components)은 이 훅이 주는 값만 렌더한다.
export function useGame(content: GameContent): GameApi {
  const [phase, setPhase] = useState<Phase>('start');
  const [state, setState] = useState<GameState | null>(null);
  const [view, setView] = useState<SceneViewModel | null>(null);
  const [ending, setEnding] = useState<EndingInfo | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [canContinue, setCanContinue] = useState<boolean>(() => hasSave());
  // 선택지·활동·아이템이 잠깐 바꾼 그림. 다른 씬에 들어가면 지운다 (저장하지 않음).
  const [bgOverride, setBgOverride] = useState<string | null>(null);

  // 자동 저장: 플레이 중 state가 바뀔 때마다
  useEffect(() => {
    if (phase === 'play' && state) saveGame(state);
  }, [phase, state]);

  // 같은 씬에 머무는 동안 문구를 아래로 쌓는다. 지난 안내(warn)는 새 문구가 오면 지운다.
  const appendNotes = useCallback((list: Note[]) => {
    if (!list.length) return;
    setNotes((prev) => [...prev.filter((n) => n.kind !== 'warn'), ...list]);
  }, []);

  // 엔딩 화면으로 전환하고 세이브를 지운다.
  const showEnding = useCallback((s: GameState, type: EndingType, reason: EndingReason, lead?: string) => {
    const scene = pickEndingScene(type, reason, s, content);
    setState(s);
    setEnding({ type, reason, text: scene?.normalText ?? '', lead, background: scene?.background });
    setPhase('ending');
    clearSave();
    setCanContinue(false);
  }, [content]);

  // 씬 진입 공통 경로: enterScene → 숙소 마감 검사 → 뷰 갱신. carry = 이 진입을 만든 행동의 결과 문구.
  // arrival = 이 장소에 '도착'하는 진입인지 (false면 장소 단위 백사를 다시 굴리지 않음)
  const go = useCallback((s: GameState, sceneId: string, carry: Note[] = [], arrival = true) => {
    const r = enterScene(s, sceneId, content, Math.random, { arrival });
    if (checkLodgingDeadline(r.state, content)) { showEnding(r.state, 'bad', 'timeout'); return; }
    setState(r.state);
    setView({ scene: r.scene, renderText: r.renderText, visibleChoices: r.visibleChoices, background: r.background, placeName: content.places[r.scene.placeId].name });
    setNotes(carry);
    setBgOverride(null);
    setPhase('play');
  }, [content, showEnding]);

  // 씬 재진입 없이(백사 재굴림 없이) 현재 씬의 선택지/배경만 다시 계산
  const refresh = useCallback((s: GameState) => {
    if (checkLodgingDeadline(s, content)) { showEnding(s, 'bad', 'timeout'); return; }
    const scene = content.scenes[s.currentSceneId];
    const place = content.places[scene.placeId];
    setState(s);
    setView({
      scene,
      renderText: renderTextOf(scene, s, content),
      visibleChoices: visibleChoicesOf(scene, s),
      background: scene.background ?? place.background,
      placeName: place.name,
    });
  }, [content, showEnding]);

  const startNew = useCallback(() => {
    setEnding(null);
    go(createInitialState(content), content.startSceneId);
  }, [content, go]);

  const continueGame = useCallback(() => {
    const saved = loadGame();
    if (!saved) { startNew(); return; }
    setEnding(null); setNotes([]); setBgOverride(null);
    // 저장된 씬을 재진입하되 백사 결과는 저장값을 유지
    refresh(saved);
    setPhase('play');
  }, [refresh, startNew]);

  const restart = useCallback(() => {
    setCanContinue(hasSave());
    setState(null); setView(null); setEnding(null); setNotes([]); setBgOverride(null);
    setPhase('start');
  }, []);

  const choose = useCallback((choice: Choice) => {
    if (!state) return;
    const r = applyChoice(state, choice, content);
    if (r.refused) { appendNotes([{ kind: 'warn', text: r.refused }]); return; }
    if (r.gameOver) { showEnding(r.state, r.gameOver, r.gameOver === 'bad' && r.state.strikes >= 3 ? 'strikes' : 'final', r.resultText); return; }
    const from = content.scenes[state.currentSceneId];
    const to = content.scenes[r.nextSceneId!];
    // 다른 장소로 넘어가거나 만남(강아지·고양이) 장면을 마치고 장소로 들어가면 '도착'
    const fromEncounter = content.encounters.some((e) => e.sceneIdsByPlace[from.placeId]?.includes(from.id));
    const arrival = from.placeId !== to.placeId || fromEncounter;
    // 결과 문구: 같은 장면에 머물면 본문 아래, 다른 장면으로 넘어가면 본문 위(이어지는 말)
    const said: Note[] = r.resultText ? [{ kind: from.id === to.id ? 'text' : 'lead', text: r.resultText }] : [];
    go(r.state, r.nextSceneId!, [...said, ...statusNotes(r.overlays)], arrival);
    if (choice.background) setBgOverride(choice.background);
  }, [state, content, showEnding, go, appendNotes]);

  const travel = useCallback((placeId: string) => {
    if (!state) return;
    const r = travelTo(state, placeId, content);
    if (r.blocked) { appendNotes([{ kind: 'warn', text: blockMessage(r.blocked) }]); return; }
    // 도착 시 무작위 만남(강아지·고양이) 굴림 — 맞으면 진입 씬 대신 만남 씬으로
    const enc = rollEncounter(r.state, placeId, content);
    go(enc.state, enc.sceneId ?? r.nextSceneId!);
  }, [state, content, appendNotes, go]);

  // 활동 결과: resultText(서술) → 상태 변화 문구. 둘 다 없으면 "무엇을 하며 몇 분이 흘렀다"만 남긴다.
  const activity = useCallback((activityId: string) => {
    if (!state) return;
    const r = doActivity(state, activityId, content);
    if (r.blocked) { appendNotes([{ kind: 'warn', text: blockMessage(r.blocked) }]); return; }
    const done: Note[] = [];
    if (r.resultText) done.push({ kind: 'text', text: r.resultText });
    done.push(...statusNotes(r.overlays));
    if (!done.length) {
      const a = availableActivities(state, content).find((x) => x.id === activityId);
      if (a) done.push({ kind: 'status', text: ui().activityTimePassed(a.name, r.state.timeMinutes - state.timeMinutes) });
    }
    if (r.goToSceneId) { go(r.state, r.goToSceneId, done); return; }
    refresh(r.state);
    setBgOverride(r.background ?? null);
    appendNotes(done);
  }, [state, content, appendNotes, go, refresh]);

  // 아이템 사용: "OO 사용" → 결과 서술 → 상태 변화 문구 순으로 스토리 영역에 붙는다.
  const use = useCallback((itemId: string) => {
    if (!state) return;
    const r = useItem(state, itemId, content);
    const used: Note[] = [
      { kind: 'status', text: ui().usedItem(content.items[itemId]?.name ?? itemId) },
      { kind: 'text', text: r.resultText },
      ...statusNotes(r.overlays),
    ];
    if (r.gameOver) { showEnding(r.state, r.gameOver, 'final', r.resultText); return; }
    if (r.nextSceneId) { go(r.state, r.nextSceneId, used); return; }
    if (r.matched) { refresh(r.state); setBgOverride(r.background ?? null); }
    appendNotes(used);
  }, [state, content, appendNotes, showEnding, go, refresh]);

  const edges = useMemo(() => (state && phase === 'play' ? availableEdges(state, content) : []), [state, phase, content]);
  const activities = useMemo(() => (state && phase === 'play' ? availableActivities(state, content) : []), [state, phase, content]);

  const shownView = useMemo(() => (view && bgOverride ? { ...view, background: bgOverride } : view), [view, bgOverride]);

  return { phase, state, view: shownView, ending, notes, edges, activities, canContinue,
    startNew, continueGame, restart, choose, travel, activity, use };
}
