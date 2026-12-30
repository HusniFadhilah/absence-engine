'use client';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { FLAGSHIPS } from '@/data/library';
import type { Scenario } from '@/engine/types';
import { useI18n } from '@/lib/i18n';
import { listScenarios } from '@/lib/storage';
import { useScenario } from '@/lib/useLab';

type Render = (s: Scenario, mode: string | null) => ReactNode;

function Inner({ title, render }: { title: ReactNode; render: Render }) {
  const q = useSearchParams(), router = useRouter(), path = usePathname();
  const slug = q.get('s') || 'internet';
  const s = useScenario(slug);
  const { t, p } = useI18n();
  const [mine, setMine] = useState<Scenario[]>([]);
  useEffect(() => { listScenarios().then(setMine, () => {}); }, []);
  return (
    <div className="page wide">
      <div className="pagehead">
        <h1>{title}</h1>
        <select aria-label={t('explore')} data-testid="scenario-picker" value={slug} onChange={(e) => router.push(`${path}?s=${encodeURIComponent(e.target.value)}`)}>
          {[...FLAGSHIPS, ...mine].map((x) => <option key={x.id} value={x.id}>{p(x.title)}</option>)}
        </select>
      </div>
      {s === undefined ? <p>{t('loading')}</p> : s === null ? <p role="alert">{t('notFound')}</p> : <div key={s.id}>{render(s, q.get('mode'))}</div>}
    </div>
  );
}
export default function Gate(props: { title: ReactNode; render: Render }) {
  return <Suspense fallback={<div className="page">…</div>}><Inner {...props} /></Suspense>;
}
export function ModeSelect({ scenario: s, value, onChange }: { scenario: Scenario; value: string; onChange: (m: Scenario['modes'][number]) => void }) {
  const { t } = useI18n();
  const label = (m: Scenario['modes'][number]) => (m === 'never' ? t(s.target === 'invention' || s.target === 'institution' ? 'neverI' : s.target === 'knowledge' ? 'neverK' : 'never') : t(m));
  return (
    <label className="inline">{t('absence')}
      <select data-testid="mode" value={value} onChange={(e) => onChange(e.target.value as Scenario['modes'][number])}>
        {s.modes.map((m) => <option key={m} value={m}>{label(m)}</option>)}
      </select>
    </label>
  );
}
