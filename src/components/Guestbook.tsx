// components/Guestbook.tsx — 취하리 방명록: 테이프로 붙인 메모지 그리드(안에서 스크롤) + 한 줄 남기기.
// 작성자 없음. 메모 아래 작게 작성일. 이야기용 메모(content/guestbook.json)가 맨 앞, 그 뒤 관람객 메모 최신순.
import { useEffect, useMemo, useState } from 'react';
import seedsJson from '../content/guestbook.json';
import { localize, ui } from '../i18n';
import { cleanNote, defaultStore, formatNoteDate, NOTE_MAX, type GuestNote, type GuestbookStore } from '../guestbook/store';

const SEEDS = seedsJson as GuestNote[];
// 메모마다 살짝 다른 기울기 (id 기반 고정값)
const tilt = (id: string) => ((id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 7) - 3) * 0.6;

export function Guestbook({ store: given }: { store?: GuestbookStore }) {
  const store = useMemo(() => given ?? defaultStore(), [given]);
  const [notes, setNotes] = useState<GuestNote[]>([]);
  const [draft, setDraft] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'sending'>('loading');
  const [shared, setShared] = useState(store.shared);

  useEffect(() => {
    let alive = true;
    store.list().then((n) => { if (alive) { setNotes(n); setShared(store.shared); setState('ready'); } }).catch(() => { if (alive) setState('error'); });
    return () => { alive = false; };
  }, [store]);

  const submit = async () => {
    const text = cleanNote(draft);
    if (!text || state === 'sending') return;
    setState('sending');
    try {
      const note = await store.add(text);
      setNotes((prev) => [note, ...prev]);
      setDraft('');
      setState('ready');
    } catch {
      setState('error');
    }
  };

  const t = ui();
  // 이야기용 메모만 번역 (관람객 메모는 쓴 그대로)
  const all = [...localize(SEEDS), ...notes];
  return (
    <section className="gb">
      <div className="gb-board">
        {all.map((n) => (
          <article key={n.id} className={`gb-note${n.crooked ? ' crooked' : ''}`} style={{ transform: `rotate(${tilt(n.id)}deg)` }}>
            <p className="gb-text">{n.text}</p>
            <time className="gb-date">{formatNoteDate(n.createdAt)}</time>
          </article>
        ))}
      </div>
      <div className="gb-write">
        <textarea
          value={draft}
          maxLength={NOTE_MAX}
          rows={2}
          placeholder={t.gbPlaceholder}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="gb-write-row">
          <span className="gb-count">{draft.length}/{NOTE_MAX}</span>
          <button className="gb-post" disabled={!cleanNote(draft) || state === 'sending'} onClick={submit}>{t.gbPost}</button>
        </div>
        {state === 'error' && <p className="note warn">{t.gbError}</p>}
        {state !== 'loading' && !shared && <p className="gb-hint">{t.gbLocalOnly}</p>}
      </div>
    </section>
  );
}
