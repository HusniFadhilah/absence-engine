'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { baselineRun, explain, shortfall, simulate, surplus } from '@/engine/engine';
import type { NodeCategory, Run, Scenario } from '@/engine/types';
import { useI18n, type Key } from '@/lib/i18n';
import { useConfig, useMonteCarlo, usePlayback, useRun } from '@/lib/useLab';
import CausalGraph from './CausalGraph';
import Chart from './Chart';
import { ModeSelect } from './Gate';
import type { CameraSync } from './Scene3D';
import Timeline from './Timeline';

const Scene3D = dynamic(() => import('./Scene3D'), { ssr: false, loading: () => <div className="scene loading">…</div> });

/** mean retained state (0–100) of dependent systems in the given categories; null if the model has none */
function mean(s: Scenario, run: Run, t: number, cats: NodeCategory[]) {
  const xs = s.nodes.flatMap((n, i) => (n.kind === 'system' && cats.includes(n.category) ? [1 - shortfall(run.states[t][i], n.base)] : []));
  return xs.length ? (100 * xs.reduce((a, b) => a + b, 0)) / xs.length : null;
}
function commAlternatives(s: Scenario, run: Run, t: number) {
  const xs = s.nodes.flatMap((n, i) => (n.kind === 'alternative' && n.category === 'communication' ? [surplus(run.states[t][i], n.base)] : []));
  return xs.length ? (100 * xs.reduce((a, b) => a + b, 0)) / xs.length : null;
}

export default function Worlds({ scenario: base, mode }: { scenario: Scenario; mode: string | null }) {
  const { t, p } = useI18n();
  const { config, setParams } = useConfig(base, mode);
  const { scenario, run: C } = useRun(base, config);
  const A = useMemo(() => baselineRun(scenario, config.params), [scenario, config.params]);
  const B = useMemo(() => simulate(base, { ...config.params, adaptation: 0, weightScale: 1, edgeWeights: {} }), [base, config.params]);
  const play = usePlayback(config.params.steps);
  const [view, setView] = useState<'world' | 'graph'>('world');
  const [sync, setSync] = useState(true);
  const camera = useRef<CameraSync>({ pos: [0, 3.2, 6.4], stamp: 0, owner: '', enabled: true });
  const mc = useMonteCarlo(scenario, config.params);
  const worlds: { key: Key; s: Scenario; run: Run; color: string }[] = [
    { key: 'worldA', s: base, run: A, color: '#F8FAFC' }, { key: 'worldB', s: base, run: B, color: '#F87171' }, { key: 'worldC', s: scenario, run: C, color: '#34D399' },
  ];
  const T = play.t;
  const rows: [Key, (s: Scenario, r: Run) => number | null, string][] = [
    ['access', (_, r) => r.metrics[T].retention, '0–100'],
    ['disruption', (_, r) => r.metrics[T].disruption, '0–100'],
    ['techCap', (s, r) => mean(s, r, T, ['technology', 'infrastructure', 'knowledge']), '0–100'],
    ['communication', (s, r) => commAlternatives(s, r, T), '0–100'],
    ['environment', (s, r) => mean(s, r, T, ['environment', 'biology']), '0–100'],
    ['adaptationM', (_, r) => r.metrics[T].adaptation, '0–100'],
    ['recovery', (_, r) => r.metrics[T].recovery, 'pts'],
  ];
  const diffs = base.nodes.map((n, i) => ({ n, d: C.states[T][i] - B.states[T][i] })).filter((x) => x.n.kind === 'system' && Math.abs(x.d) > 0.005).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 4);

  return (
    <div className="stack">
      <h2>{p(base.question)}</h2>
      <div className="row">
        <ModeSelect scenario={base} value={config.params.mode} onChange={(v) => { setParams({ mode: v }); play.setT(0); }} />
        <div className="tabs" role="tablist">{(['world', 'graph'] as const).map((k) => <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)}>{t(k)}</button>)}</div>
        {view === 'world' && <label className="inline"><input type="checkbox" checked={sync} onChange={(e) => { setSync(e.target.checked); camera.current.enabled = e.target.checked; }} />{t('syncCam')}</label>}
      </div>
      <div className="worlds">
        {worlds.map((w, i) => (
          <section key={w.key} data-testid={w.key}>
            <h3 style={{ color: w.color }}>{t(w.key)}</h3>
            <p className="mono">{t('retention')}: {w.run.metrics[T].retention.toFixed(0)}</p>
            {view === 'world' ? <Scene3D id={w.key} compact scenario={w.s} states={w.run.states[T]} sync={camera} />
              : <CausalGraph scenario={w.s} states={w.run.states[T]} />}
          </section>
        ))}
      </div>
      <Timeline scenario={scenario} run={C} mode={config.params.mode} play={play} />
      <div className="tablewrap">
        <table data-testid="compare-table">
          <thead><tr><th>{t('metric')}</th><th>A</th><th>B</th><th>C</th></tr></thead>
          <tbody>
            {rows.map(([k, f, unit]) => (
              <tr key={k}><th scope="row">{t(k)} <small>({unit})</small></th>{worlds.map((w) => { const v = f(w.s, w.run); return <td key={w.key} className="mono">{v === null ? '—' : v.toFixed(0)}</td>; })}</tr>
            ))}
            <tr><th scope="row">{t('spreadW')}</th><td className="mono">0</td><td>—</td><td className="mono">{mc.data ? (mc.data.mc.p90[T] - mc.data.mc.p10[T]).toFixed(0) : <button onClick={mc.start} disabled={mc.busy}>{mc.busy ? '…' : t('runMC')}</button>}</td></tr>
          </tbody>
        </table>
      </div>
      <p className="hint">{t('modelDerived')} — : {p({ en: 'not represented in this model.', id: 'tidak diwakili dalam model ini.' })}</p>
      <Chart label={t('retention')} marker={T} series={worlds.map((w, i) => ({ name: `${'ABC'[i]}`, values: w.run.metrics.map((m) => m.retention), color: w.color, dash: i === 1 ? '6 4' : i === 0 ? '2 3' : undefined }))} />
      <section>
        <h3>{t('biggest')} (C − B)</h3>
        {diffs.length === 0 && <p className="hint">—</p>}
        <ul className="why">
          {diffs.map(({ n, d }) => {
            const why = explain(scenario, config.params, C, n.id, T).find((x) => x.effect === 'gain') ?? explain(scenario, config.params, C, n.id, T)[0];
            return <li key={n.id}><b>{p(n.name)}</b> <span className="mono">{d > 0 ? '+' : ''}{d.toFixed(2)}</span>{why && <small><br />{p(why.source.name)}: {p(why.edge.note)}</small>}</li>;
          })}
        </ul>
        <Link className="button" href={`/reconstruct/?s=${base.slug}`}>{t('reconstruct')} →</Link>
      </section>
    </div>
  );
}
