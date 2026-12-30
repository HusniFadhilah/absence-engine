'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FLAGSHIPS, LIBRARY, getScenario } from '@/data/library';
import { useI18n } from '@/lib/i18n';
import { readJSON } from '@/lib/storage';
import { useWebGL } from './gl';
import { HERO_ITEMS } from './heroItems';

const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false });

export default function Home() {
  const { t, p } = useI18n();
  const gl = useWebGL();
  const [sel, setSel] = useState<string | null>(null);
  const [daily, setDaily] = useState(FLAGSHIPS[0]);
  useEffect(() => {
    // date-seeded, nudged towards flagships not yet visited on this device
    const seen = new Set(readJSON<string[]>('ae.history', []));
    const fresh = FLAGSHIPS.filter((s) => !seen.has(s.slug));
    const pool = fresh.length ? fresh : FLAGSHIPS;
    const d = new Date();
    setDaily(pool[(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % pool.length]);
  }, []);
  const entry = LIBRARY.find((x) => x.slug === sel), scenario = sel ? getScenario(sel) : undefined;
  return (
    <>
      <section className="hero">
        {gl !== false && <HeroScene selected={sel} onSelect={setSel} />}
        <div className="herotext">
          <h1>{t('headline')}</h1>
          <p>{t('sub')}</p>
          <div className="row">
            <Link className="button primary" href={`/lab/?s=${sel && scenario ? sel : daily.slug}`}>{t('launch')}</Link>
            <Link className="button" href="/scenarios/">{t('exploreBtn')}</Link>
          </div>
        </div>
      </section>
      <div className="page">
        {gl !== false && <p className="hint">{t('tapObject')}</p>}
        <div className="chips" role="group" aria-label={t('explore')}>
          {HERO_ITEMS.map((h) => { const e = LIBRARY.find((x) => x.slug === h.id)!; return <button key={h.id} data-testid={`hero-${h.id}`} aria-pressed={sel === h.id} onClick={() => setSel(h.id)}>{p(e.title)}</button>; })}
        </div>
        {entry && (
          <section className="panel stack" aria-live="polite" data-testid="hero-info">
            <h2>{p(entry.title)}</h2>
            {scenario ? (
              <><p>{p(scenario.description)}</p><div className="row"><Link className="button primary" href={`/lab/?s=${entry.slug}`}>{t('launch')}</Link><Link className="button" href={`/scenarios/${entry.slug}/`}>{t('info')}</Link></div></>
            ) : (
              <><p>{t('notModelledNote')}</p><Link className="button" href={`/builder/?from=${entry.slug}`}>{t('draft')}</Link></>
            )}
          </section>
        )}
        <section>
          <h2>{t('daily')}</h2>
          <Link className="scard" href={`/scenarios/${daily.slug}/`}><strong>{p(daily.question)}</strong><span>{p(daily.description)}</span></Link>
        </section>
      </div>
    </>
  );
}
