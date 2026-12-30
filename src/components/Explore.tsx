'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LIBRARY, getScenario } from '@/data/library';
import { adjacency } from '@/engine/graph';
import { useI18n } from '@/lib/i18n';
import { readJSON } from '@/lib/storage';

const CATS = ['all', 'technology', 'mathematics', 'earth', 'biology', 'civilization'] as const;
const COLLECTIONS: [{ en: string; id: string }, string[]][] = [
  [{ en: 'Keeping knowledge', id: 'Menjaga pengetahuan' }, ['writing', 'zero', 'internet']],
  [{ en: 'Feeding people', id: 'Memberi makan manusia' }, ['agriculture', 'bees', 'electricity']],
  [{ en: 'Rhythms of life', id: 'Irama kehidupan' }, ['moon', 'sleep', 'smartphones']],
];

export default function Explore() {
  const { t, p, lang } = useI18n();
  const [cat, setCat] = useState<(typeof CATS)[number]>('all');
  const [q, setQ] = useState('');
  const [ready, setReady] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  useEffect(() => setHistory(readJSON<string[]>('ae.history', [])), []);
  const list = LIBRARY.filter((e) => (cat === 'all' || e.category === cat) && (!ready || getScenario(e.slug)) && (e.title.en + e.title.id).toLowerCase().includes(q.toLowerCase()));
  // a node name shared by two scenarios is a discovered cross-link
  const recent = getScenario(history[0] ?? '') ?? getScenario('internet')!;
  const linked = [...adjacency(recent).entries()].sort((a, b) => b[1].length - a[1].length)[1];
  const hub = recent.nodes.find((n) => n.id === linked[0])!;
  return (
    <div className="page">
      <h1>{t('explore')}</h1>
      <div className="row">
        <input type="search" aria-label={t('search')} placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="inline"><input type="checkbox" checked={ready} onChange={(e) => setReady(e.target.checked)} />{t('modelled')}</label>
      </div>
      <div className="chips">{CATS.map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{t(c)}</button>)}</div>
      <ul className="cards" data-testid="library">
        {list.map((e) => {
          const s = getScenario(e.slug);
          return (
            <li key={e.slug}>
              <Link className="scard" href={`/scenarios/${e.slug}/`} data-testid={`scenario-${e.slug}`}>
                <strong>{p(e.title)}</strong>
                <span>{s ? p(s.description) : `${t('removes')}: ${t(e.removes)}`}</span>
                <em className={s ? 'ok' : 'todo'}>{s ? `● ${t('modelled')}` : `○ ${t('notModelled')}`}</em>
              </Link>
            </li>
          );
        })}
      </ul>
      <section className="panel stack">
        <h2>{lang === 'id' ? 'Dependensi tak terduga' : 'A dependency worth noticing'}</h2>
        <p>{p(recent.title)}: <b>{p(hub.name)}</b> {lang === 'id' ? `terhubung ke ${linked[1].length} hal hilir.` : `feeds ${linked[1].length} other things.`} {p(hub.desc)}</p>
        <Link className="button" href={`/lab/?s=${recent.slug}`}>{t('open')}</Link>
      </section>
      <section>
        <h2>{lang === 'id' ? 'Koleksi' : 'Collections'}</h2>
        {COLLECTIONS.map(([title, slugs]) => (
          <p key={title.en}><b>{p(title)}:</b> {slugs.map((x) => <Link key={x} className="chip" href={`/scenarios/${x}/`}>{p(getScenario(x)!.title)}</Link>)}</p>
        ))}
      </section>
    </div>
  );
}
