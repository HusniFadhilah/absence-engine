'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { resilience, simulate } from '@/engine/engine';
import type { Scenario } from '@/engine/types';
import { defaultConfig, substitute } from '@/lib/config';
import { useI18n } from '@/lib/i18n';
import { useConfig, useRun } from '@/lib/useLab';
import CausalGraph from './CausalGraph';
import Chart from './Chart';
import { ModeSelect } from './Gate';
import ParamsPanel, { Slider } from './ParamsPanel';

export default function Reconstruct({ scenario: base, mode }: { scenario: Scenario; mode: string | null }) {
  const { t, p } = useI18n();
  const { config, update, setParams } = useConfig(base, mode);
  const { scenario, run } = useRun(base, config);
  const original = useMemo(() => simulate(base, defaultConfig(base, config.params.mode).params), [base, config.params.mode]);
  const systems = scenario.nodes.filter((n) => n.kind === 'system');
  const sources = scenario.nodes.filter((n) => n.kind !== 'removed');
  const [name, setName] = useState('');
  const [target, setTarget] = useState(systems[0]?.id ?? '');
  const [strength, setStrength] = useState(0.5);
  const [rate, setRate] = useState(0.2);
  const [link, setLink] = useState({ from: sources[0]?.id ?? '', to: systems[0]?.id ?? '', sign: 1, weight: 0.4 });
  const [selected, setSelected] = useState<string | null>(null);
  const addSub = () => {
    if (!name.trim() || !target) return;
    const x = substitute(`user-${config.extraNodes.length + 1}-${Date.now().toString(36)}`, name.trim(), target, strength, rate);
    update({ ...config, extraNodes: [...config.extraNodes, x.node], extraEdges: [...config.extraEdges, ...x.edges] });
    setName('');
  };
  const exists = scenario.edges.some((e) => e.from === link.from && e.to === link.to);
  const addLink = () => {
    if (link.from === link.to || exists) return;
    update({ ...config, extraEdges: [...config.extraEdges, { id: `${link.from}->${link.to}`, from: link.from, to: link.to, weight: link.weight, sign: link.sign as 1 | -1, type: 'redundant', delay: 1, evidence: 'D', note: { en: 'Added by you.', id: 'Anda tambahkan.' } }] });
  };
  const removeSub = (id: string) => update({ ...config, extraNodes: config.extraNodes.filter((n) => n.id !== id), extraEdges: config.extraEdges.filter((e) => e.from !== id && e.to !== id) });
  const nm = (id: string) => p(scenario.nodes.find((n) => n.id === id)?.name ?? { en: id, id });
  const before = original.metrics.at(-1)!.retention, after = run.metrics.at(-1)!.retention;
  const opt = (list: typeof scenario.nodes) => list.map((n) => <option key={n.id} value={n.id}>{p(n.name)}</option>);

  return (
    <div className="stack">
      <h2>{p(base.question)}</h2>
      <p>{t('reconIntro')}</p>
      <ModeSelect scenario={base} value={config.params.mode} onChange={(v) => setParams({ mode: v })} />
      <div className="stats">
        <div><b className="mono">{resilience(original).toFixed(1)}</b><span>{t('resilience')} · {t('original')}</span></div>
        <div><b className="mono" data-testid="resilience-after">{resilience(run).toFixed(1)}</b><span>{t('resilience')} · {t('rebuilt')}</span></div>
        <div><b className="mono">{before.toFixed(0)} → {after.toFixed(0)}</b><span>{t('retention')}</span></div>
      </div>
      <p className="hint">{t('resilienceHow')} {t('modelDerived')}</p>
      <Chart label={t('retention')} series={[
        { name: t('original'), values: original.metrics.map((m) => m.retention), color: '#94A3B8', dash: '6 4' },
        { name: t('rebuilt'), values: run.metrics.map((m) => m.retention), color: '#34D399' },
      ]} />
      <div className="columns">
        <div className="stack">
          <section className="panel stack">
            <h3>{t('addSub')}</h3>
            <label>{t('subName')}<input data-testid="sub-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
            <label>{t('helps')}<select value={target} onChange={(e) => setTarget(e.target.value)}>{opt(systems)}</select></label>
            <Slider label={t('strength')} value={strength} min={0.05} max={1} step={0.05} onChange={setStrength} />
            <Slider label={t('rate')} value={rate} min={0.02} max={1} step={0.02} onChange={setRate} />
            <button className="primary" data-testid="add-sub" onClick={addSub} disabled={!name.trim()}>{t('add')}</button>
          </section>
          <section className="panel stack">
            <h3>{t('addLink')}</h3>
            <label>{t('from')}<select value={link.from} onChange={(e) => setLink({ ...link, from: e.target.value })}>{opt(sources)}</select></label>
            <label>{t('to')}<select value={link.to} onChange={(e) => setLink({ ...link, to: e.target.value })}>{opt(systems)}</select></label>
            <label>{t('effect')}<select value={link.sign} onChange={(e) => setLink({ ...link, sign: Number(e.target.value) })}><option value={1}>{t('positive')}</option><option value={-1}>{t('negative')}</option></select></label>
            <Slider label={t('strength')} value={link.weight} min={0.05} max={1} step={0.05} onChange={(v) => setLink({ ...link, weight: v })} />
            <button onClick={addLink} disabled={exists || link.from === link.to}>{t('add')}</button>
          </section>
          <section className="panel stack">
            <h3>{t('yours')}</h3>
            {!config.extraNodes.length && !config.extraEdges.length && <p className="hint">{t('empty')}</p>}
            <ul data-testid="changes">
              {config.extraNodes.map((n) => <li key={n.id}>◇ {p(n.name)} <button onClick={() => removeSub(n.id)}>{t('del')}</button></li>)}
              {config.extraEdges.filter((e) => !config.extraNodes.some((n) => n.id === e.from || n.id === e.to)).map((e) => (
                <li key={e.id}>{nm(e.from)} → {nm(e.to)} <button onClick={() => update({ ...config, extraEdges: config.extraEdges.filter((x) => x.id !== e.id) })}>{t('del')}</button></li>
              ))}
            </ul>
            <button onClick={() => update(defaultConfig(base, config.params.mode))}>{t('clear')}</button>
          </section>
        </div>
        <div className="stack">
          <section className="panel"><ParamsPanel scenario={scenario} params={config.params} setParams={setParams} /></section>
          <CausalGraph scenario={scenario} states={run.states.at(-1)!} selected={selected} onSelect={setSelected} />
        </div>
      </div>
      <div className="row"><Link className="button" href={`/worlds/?s=${base.slug}`}>{t('worlds')} →</Link><Link className="button" href={`/lab/?s=${base.slug}`}>{t('lab')} →</Link></div>
    </div>
  );
}
