// components/HUD.tsx — 상단 상태 줄(가운데 정렬): 시간(일차) · 포도 · 삼진(사각형만, 글씨 없음)
import type { GameState } from '../types';
import { MAX_STRIKES } from '../constants';
import { formatClock } from '../engine';
import { ui } from '../i18n';

export function HUD({ state }: { state: GameState }) {
  return (
    <header className="hud">
      <div className="stat">
        <span className="stat-value">{formatClock(state.timeMinutes)}</span>
        <span className="stat-label">{ui().dayLabel(state.day)}</span>
      </div>
      <div className="stat">
        <span className="stat-value">{state.grapes}</span>
        <span className="stat-label">{ui().grapes}</span>
      </div>
      <div className="stat">
        <span className="stat-value strikes" aria-label={ui().strikesAria(state.strikes, MAX_STRIKES)}>
          {Array.from({ length: MAX_STRIKES }, (_, i) => <i key={i} className={i < state.strikes ? 'on' : ''} />)}
        </span>
      </div>
    </header>
  );
}
