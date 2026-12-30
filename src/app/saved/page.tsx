'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LIBRARY, getScenario } from '@/data/library';
import type { Scenario } from '@/engine/types';
import { useI18n } from '@/lib/i18n';
import { deleteExperiment, deleteScenario, listExperiments, listScenarios, readJSON, writeJSON, type Experiment } from '@/lib/storage';

export default function Page() {
  const { t, p, lang } = useI18n();
  const router = useRouter();
  const [exps, setExps] = useState<Experiment[]>([]);
  const [mine, setMine] = useState<Scenario[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const load = () => Promise.all([listExperiments(), listScenarios()]).then(([e, s]) => { setExps(e.sort((a, b) => b.createdAt - a.createdAt)); setMine(s); }, () => setError(true));
  useEffect(() => { load(); setHistory(readJSON<string[]>('ae.history', [])); }, []);
  const title = (slug: string) => { const s = getScenario(slug) ?? mine.find((x) => x.id === slug); return s ? p(s.title) : slug; };
  const open = (e: Experiment) => { writeJSON(`ae.cfg.${e.scenarioSlug}`, e.config); router.push(`/lab/?s=${e.scenarioSlug}`); };
  return (
    <div className="page">
      <h1>{t('saved')}</h1>
      {error && <p role="alert" className="warn">{t('storageErr')}</p>}
      <h2>{t('savedExp')}</h2>
      {!exps.length && <p className="hint">{t('empty')}</p>}
      <ul className="list" data-testid="experiments">
        {exps.map((e) => (
          <li key={e.id}>
            <span><b>{e.name}</b><br /><small>{title(e.scenarioSlug)} · {new Date(e.createdAt).toLocaleString(lang)} · {t('retention')} {e.retention.toFixed(0)}</small></span>
            <span className="row"><button data-testid="open-exp" onClick={() => open(e)}>{t('open')}</button><button onClick={() => { if (confirm(t('confirmDel'))) deleteExperiment(e.id).then(load); }}>{t('del')}</button></span>
          </li>
        ))}
      </ul>
      <h2>{t('myScen')}</h2>
      {!mine.length && <p className="hint">{t('empty')}</p>}
      <ul className="list">
        {mine.map((s) => (
          <li key={s.id}>
            <b>{p(s.title)}</b>
            <span className="row"><Link className="button" href={`/lab/?s=${s.id}`}>{t('lab')}</Link><Link className="button" href={`/builder/?s=${s.id}`}>{t('builder')}</Link><button onClick={() => { if (confirm(t('confirmDel'))) deleteScenario(s.id).then(load); }}>{t('del')}</button></span>
          </li>
        ))}
      </ul>
      <h2>{t('history')}</h2>
      {!history.length && <p className="hint">{t('empty')}</p>}
      <div className="chips">{history.map((h) => <Link key={h} className="chip" href={LIBRARY.some((x) => x.slug === h) ? `/scenarios/${h}/` : `/lab/?s=${h}`}>{title(h)}</Link>)}</div>
    </div>
  );
}
