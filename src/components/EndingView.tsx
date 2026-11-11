// components/EndingView.tsx — 엔딩 타입별 결말 텍스트 + 처음으로
import type { EndingInfo } from '../hooks/useGame';
import { endingLabel } from '../engine';
import { Picture } from './SceneView';
import { ui } from '../i18n';

const reasonText = (r: EndingInfo['reason']): string =>
  r === 'strikes' ? ui().reasonStrikes : r === 'timeout' ? ui().reasonTimeout : '';

export function EndingView({ ending, onRestart }: { ending: EndingInfo; onRestart: () => void }) {
  return (
    <div className="screen">
      <main className="title-page">
        {ending.background && <Picture src={ending.background} />}
        <h1>{endingLabel(ending.type)}</h1>
        {reasonText(ending.reason) && <p className="sub">{reasonText(ending.reason)}</p>}
        {ending.lead && <p className="ending-body ending-lead">{ending.lead}</p>}
        <p className="ending-body">{ending.text}</p>
        <ul className="choices center">
          <li><button className="choice" onClick={onRestart}><span className="label">{ui().backToTitle}</span></button></li>
        </ul>
      </main>
    </div>
  );
}
