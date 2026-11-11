// __tests__/guestbook.test.ts — 방명록 저장소: 입력 정리, 날짜 표시, 로컬 저장 순서, Firestore REST 요청 모양
import { describe, expect, it } from 'vitest';
import { cleanNote, firestoreStore, formatNoteDate, hostingStore, localStore, NOTE_MAX } from '../guestbook/store';

const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };

describe('방명록', () => {
  it('빈 글은 거르고, 길이를 자른다', () => {
    expect(cleanNote('   \n ')).toBeNull();
    expect(cleanNote('  안녕  ')).toBe('안녕');
    expect(cleanNote('가'.repeat(200))!.length).toBe(NOTE_MAX);
  });
  it('날짜는 YYYY.MM.DD', () => {
    expect(formatNoteDate('2026-08-16')).toBe('2026.08.16');
  });
  it('로컬 저장: 최신순으로 돌려준다', async () => {
    const s = localStore(memory());
    await s.add('첫 번째');
    await new Promise((r) => setTimeout(r, 5));
    await s.add('두 번째');
    expect((await s.list()).map((n) => n.text)).toEqual(['두 번째', '첫 번째']);
    expect(s.shared).toBe(false);
  });
  it('Firestore: 글 추가 요청 모양과 응답 해석', async () => {
    const calls: { url: string; body: string }[] = [];
    const fake = (async (url: string, init?: RequestInit) => {
      calls.push({ url, body: String(init?.body) });
      if (url.includes(':runQuery')) return new Response(JSON.stringify([
        { document: { name: 'projects/p/databases/(default)/documents/guestbook/abc', fields: { text: { stringValue: '안녕' }, createdAt: { timestampValue: '2026-11-04T10:00:00Z' } } } },
        { readTime: 'x' },
      ]));
      return new Response(JSON.stringify({ name: '.../guestbook/new1', fields: JSON.parse(String(init?.body)).fields }));
    }) as typeof fetch;
    const s = firestoreStore('p', 'k', fake);
    expect(await s.list()).toEqual([{ id: 'abc', text: '안녕', createdAt: '2026-11-04T10:00:00Z' }]);
    const n = await s.add('반가워요');
    expect(n.id).toBe('new1');
    expect(calls[1].url).toBe('https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents/guestbook?key=k');
    expect(JSON.parse(calls[1].body).fields.text.stringValue).toBe('반가워요');
  });
  it('Hosting init.json 이 있으면 Firestore 로 공유', async () => {
    const urls: string[] = [];
    const fake = (async (url: string) => {
      urls.push(url);
      if (url === '/__/firebase/init.json') return new Response(JSON.stringify({ projectId: 'yeongcheongame', apiKey: 'AIzaX' }));
      return new Response(JSON.stringify([]));
    }) as typeof fetch;
    const s = hostingStore(fake, localStore(memory()));
    expect(await s.list()).toEqual([]);
    expect(s.shared).toBe(true);
    expect(urls[1]).toContain('/projects/yeongcheongame/databases/(default)/documents:runQuery?key=AIzaX');
  });
  it('init.json 이 없으면(로컬 dev) 이 폰에만 저장', async () => {
    const fake = (async () => new Response('', { status: 404 })) as typeof fetch;
    const s = hostingStore(fake, localStore(memory()));
    await s.add('로컬 메모');
    expect((await s.list()).map((n) => n.text)).toEqual(['로컬 메모']);
    expect(s.shared).toBe(false);
  });
});
