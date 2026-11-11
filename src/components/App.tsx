// components/App.tsx — 화면 라우팅(시작 → 플레이 → 엔딩) + 콘텐츠 로드 오류 표시. 팝업 없음: 가방도 페이지로 전환.
import { useEffect, useMemo, useState } from 'react';
import { loadContent } from '../content';
import { getLang, setLang, type Lang } from '../i18n';
import { useGame } from '../hooks/useGame';
import type { GameContent } from '../types';
import { StartScreen } from './StartScreen';
import { SceneView } from './SceneView';
import { HUD } from './HUD';
import { InventoryView } from './InventoryView';
import { BottomBar } from './BottomBar';
import { EndingView } from './EndingView';

export function App() {
  // 언어: 시작 화면의 국기로 바꾼다. 기기에 기억(localStorage)되고, 바꾸면 콘텐츠를 그 언어로 다시 읽는다.
  const [lang, setLangState] = useState<Lang>(() => getLang());
  useEffect(() => { setLang(lang); }, [lang]);
  // 콘텐츠 검증 실패는 화면에 그대로 띄운다 (JSON 편집 실수를 바로 볼 수 있게)
  const loaded = useMemo<{ content?: GameContent; error?: string }>(() => {
    try { setLang(lang); return { content: loadContent(lang) }; } catch (e) { return { error: (e as Error).message }; }
  }, [lang]);
  if (loaded.error || !loaded.content) {
    return <div className="screen"><pre className="load-error">{loaded.error}</pre></div>;
  }
  // key={lang}: 언어를 바꾸면 게임 화면 상태를 새로 시작(세이브는 id만 저장하므로 이어하기에 영향 없음)
  return <Game key={lang} content={loaded.content} lang={lang} onLangChange={setLangState} />;
}

function Game({ content, lang, onLangChange }: { content: GameContent; lang: Lang; onLangChange: (l: Lang) => void }) {
  const g = useGame(content);
  const [bagOpen, setBagOpen] = useState(false);

  if (g.phase === 'start') {
    return <StartScreen canContinue={g.canContinue} onContinue={g.continueGame} onNew={g.startNew} lang={lang} onLangChange={onLangChange} />;
  }
  if (g.phase === 'ending' && g.ending) {
    return <EndingView ending={g.ending} onRestart={() => { setBagOpen(false); g.restart(); }} />;
  }
  if (!g.state || !g.view) return null;

  return (
    <div className="screen with-bar">
      <HUD state={g.state} />
      {bagOpen ? (
        <InventoryView
          state={g.state}
          content={content}
          onUse={(id) => { setBagOpen(false); g.use(id); }}
        />
      ) : (
        <SceneView
          view={g.view}
          edges={g.edges}
          activities={g.activities}
          notes={g.notes}
          onChoose={g.choose}
          onTravel={g.travel}
          onActivity={g.activity}
        />
      )}
      <BottomBar bagOpen={bagOpen} itemCount={g.state.items.length} onToggleBag={() => setBagOpen((o) => !o)} />
    </div>
  );
}
