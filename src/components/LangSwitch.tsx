// components/LangSwitch.tsx — 시작 화면 오른쪽 위 언어 전환(국기 아이콘). 지금 언어는 진하게, 다른 언어는 흐리게.
import type { Lang } from '../i18n';

interface Props {
  lang: Lang;
  onChange: (lang: Lang) => void;
}

export function LangSwitch({ lang, onChange }: Props) {
  return (
    <div className="lang-switch" role="group" aria-label="Language / 언어">
      <button className={`flag${lang === 'ko' ? ' on' : ''}`} aria-pressed={lang === 'ko'} aria-label="한국어" title="한국어" onClick={() => onChange('ko')}>
        <FlagKR />
      </button>
      <button className={`flag${lang === 'en' ? ' on' : ''}`} aria-pressed={lang === 'en'} aria-label="English" title="English" onClick={() => onChange('en')}>
        <FlagUK />
      </button>
    </div>
  );
}

// 태극기 (가로:세로 = 3:2, 태극 지름 = 세로의 1/2, 괘 길이 = 태극 반지름, 태극과 괘 간격 = 반지름의 1/2)
// 건(왼쪽 위)·곤(오른쪽 아래)·감(오른쪽 위)·리(왼쪽 아래). 빨강이 위, 파랑이 아래.
function FlagKR() {
  const bars = 'M-6-25H6M-6-22H6M-6-19H6M-6 19H6M-6 22H6M-6 25H6';
  return (
    <svg viewBox="-36 -24 72 48" aria-hidden="true">
      <rect x="-36" y="-24" width="72" height="48" fill="#fff" />
      <g transform="rotate(-56.3099325)">
        <path d={bars} stroke="#000" strokeWidth="2" />
        <path d="M0 17v10" stroke="#fff" strokeWidth="1" />
        <circle r="12" fill="#cd2e3a" />
        <path d="M0-12A6 6 0 0 0 0 0A6 6 0 0 1 0 12A12 12 0 0 1 0-12z" fill="#0047a0" />
      </g>
      <g transform="rotate(-123.6900675)">
        <path d={bars} stroke="#000" strokeWidth="2" />
        <path d="M0-23.5v3M0 17v3.5M0 23.5v3" stroke="#fff" strokeWidth="1" />
      </g>
    </svg>
  );
}

// 영국 국기 (유니언 잭, 가로:세로 = 2:1)
function FlagUK() {
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true">
      <clipPath id="uk-s"><path d="M0,0 v30 h60 v-30 z" /></clipPath>
      <clipPath id="uk-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
      <g clipPath="url(#uk-s)">
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#uk-t)" stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}
