// components/InventoryView.tsx — 가방 페이지(마인크래프트식 칸). 팝업이 아니라 이야기 화면 자리를 대신한다.
// 칸을 누르면 지금 있는 곳에서 그 아이템을 쓰고 이야기 화면으로 돌아간다(결과는 스토리 영역에 붙음).
import type { GameContent, GameState } from '../types';
import { ui } from '../i18n';

interface Props {
  state: GameState;
  content: GameContent;
  onUse: (itemId: string) => void;
}

const COLS = 4;
const MIN_SLOTS = 8;

export function InventoryView({ state, content, onUse }: Props) {
  const count = Math.max(MIN_SLOTS, Math.ceil(state.items.length / COLS) * COLS);
  const slots = Array.from({ length: count }, (_, i) => state.items[i]);
  const t = ui();
  const companion = state.companion === 'dog' ? t.companionDog : state.companion === 'cat' ? t.companionCat : t.companionNone;
  // 알게 된 것: 플래그가 켜진 사실만 (false·0·빈 값 제외). 순서는 facts.json 순
  const facts = content.facts.filter((f) => { const v = state.flags[f.flag]; return v !== undefined && v !== false && v !== 0 && v !== ''; });
  return (
    <main className="page bag">
      <div className="bag-head">
        <h2>{t.bag}</h2>
        <span>{t.companion}: {companion}</span>
      </div>
      <div className="bag-grid">
        {slots.map((id, i) => {
          if (!id) return <div key={`empty-${i}`} className="slot empty" />;
          const item = content.items[id];
          return (
            <button key={id} className="slot" onClick={() => onUse(id)}>
              {item?.icon && <img className="pixel" src={item.icon} alt="" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
              <span>{item?.name ?? id}</span>
            </button>
          );
        })}
      </div>
      <p className="bag-hint">{t.bagHint}</p>
      <section className="facts">
        <h3>{t.factsTitle}</h3>
        {facts.length
          ? <ul>{facts.map((f) => <li key={f.flag}>{f.text}</li>)}</ul>
          : <p className="facts-empty">{t.factsEmpty}</p>}
      </section>
    </main>
  );
}
