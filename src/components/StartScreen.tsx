// components/StartScreen.tsx — 시작 화면: 이어하기 / 처음부터 (처음부터 = 새 게임으로 덮어씀) + 오른쪽 위 언어 전환
import { ui, type Lang } from '../i18n';
import { LangSwitch } from './LangSwitch';

interface Props {
  canContinue: boolean;
  onContinue: () => void;
  onNew: () => void;
  lang: Lang;
  onLangChange: (lang: Lang) => void;
}

export function StartScreen({ canContinue, onContinue, onNew, lang, onLangChange }: Props) {
  const t = ui(lang);
  return (
    <div className="screen start-screen">
      <LangSwitch lang={lang} onChange={onLangChange} />
      <main className="title-page">
        <h1>{t.title}</h1>
        <p className="sub">{t.startSub[0]}<br />{t.startSub[1]}</p>
        <ul className="choices center">
          {canContinue && (
            <li><button className="choice" onClick={onContinue}><span className="label">{t.continue}</span></button></li>
          )}
          <li><button className="choice" onClick={onNew}><span className="label">{canContinue ? t.restartFromBeginning : t.start}</span></button></li>
        </ul>
      </main>
    </div>
  );
}
