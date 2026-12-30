'use client';
import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
import { PRESETS, resilience, simulate } from '@/engine/engine';
import type { Mode, Scenario } from '@/engine/types';
import { svgExport } from '@/lib/export';
import { useI18n, type Key } from '@/lib/i18n';
import { useConfig, useMonteCarlo, usePlayback, useRun } from '@/lib/useLab';
import CausalGraph from './CausalGraph';
import Chart from './Chart';
import EvidenceInfo from './EvidenceInfo';
import ExportPanel from './ExportPanel';
import { ModeSelect } from './Gate';
import Inspector from './Inspector';
import ParamsPanel from './ParamsPanel';
import Timeline from './Timeline';
import Uncertainty from './Uncertainty';

const Scene3D = dynamic(() => import('./Scene3D'), { ssr: false, loading: () => <div className="scene loading">…</div> });
type View = 'world' | 'graph' | 'charts';
type Panel = 'inspector' | 'params' | 'uncertainty' | 'info' | 'exportT';

export default function Lab({ scenario: base, mode }: { scenario: Scenario; mode: string | null }) {
  const { t, p } = useI18n();
  const { config, setParams } = useConfig(base, mode);
  const { scenario, run } = useRun(base, config);
  const play = usePlayback(config.params.steps);
  const mc = useMonteCarlo(scenario, config.params);
  const [view, setView] = useState<View>('graph');
  const [panel, setPanel] = useState<Panel>('inspector');
  const [selected, setSelected] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [compare, setCompare] = useState('none');
  const graph = useRef<SVGSVGElement>(null);
  const chart = useRef<SVGSVGElement>(null);
  const states = run.states[play.t], m = run.metrics[play.t];
  const select = (id: string | null) => { setSelected(id); if (id) setPanel('inspector'); };
  const other = compare === 'none' ? null : compare.startsWith('mode:')
    ? simulate(scenario, { ...config.params, mode: compare.slice(5) as Mode })
    : simulate(scenario, { ...config.params, ...PRESETS[compare as keyof typeof PRESETS] });
  const compareLabel = compare.startsWith('mode:') ? t(compare.slice(5) as Key) : compare === 'conservative' ? t('conservative') : compare === 'strong' ? t('strongP') : compare === 'highAdaptation' ? t('highAdaptation') : t('lowAdaptation');
  const tabs = <T extends string>(all: T[], value: T, set: (v: T) => void) => (
    <div className="tabs" role="tablist">{all.map((k) => <button key={k} role="tab" data-testid={`tab-${k}`} aria-selected={value === k} onClick={() => set(k)}>{t(k as Key)}</button>)}</div>
  );
  // hidden views stay mounted so graph and chart can be exported from any tab
  const exportNeeds = (v: View, fn: () => void) => { setView(v); requestAnimationFrame(fn); };

  return (
    <div className="lab">
      <section className="labhead">
        <h2>{p(base.question)}</h2>
        <p>{p(base.description)}</p>
        <ModeSelect scenario={base} value={config.params.mode} onChange={(v) => { setParams({ mode: v }); play.setT(0); }} />
      </section>
      <div className="stats" data-testid="stats">
        <div><b className="mono" data-testid="retention">{m.retention.toFixed(0)}</b><span>{t('retention')}</span></div>
        <div><b className="mono">{m.adaptation.toFixed(0)}</b><span>{t('adaptationM')}</span></div>
        <div><b className="mono">{m.strong}</b><span>{t('strongCount')}</span></div>
        <div><b className="mono">{resilience(run).toFixed(0)}</b><span>{t('resilience')}</span></div>
      </div>
      <p className="hint">{t('modelDerived')}</p>
      <div className="labgrid">
        <div className="labmain">
          {tabs<View>(['world', 'graph', 'charts'], view, setView)}
          <div className="viewport">
            {view === 'world' && <Scene3D scenario={scenario} states={states} selected={selected} onSelect={select} />}
            {view === 'graph' && <CausalGraph scenario={scenario} states={states} selected={selected} onSelect={select} collapsed={collapsed} onExpand={() => setCollapsed(new Set())} svgRef={graph} />}
            {view === 'charts' && (
              <div className="stack">
                <label className="inline">↔
                  <select aria-label="compare" data-testid="compare" value={compare} onChange={(e) => setCompare(e.target.value)}>
                    <option value="none">—</option>
                    {base.modes.filter((x) => x !== config.params.mode).map((x) => <option key={x} value={`mode:${x}`}>{t(x)}</option>)}
                    <option value="conservative">{t('conservative')}</option><option value="strong">{t('strongP')}</option>
                    <option value="highAdaptation">{t('highAdaptation')}</option><option value="lowAdaptation">{t('lowAdaptation')}</option>
                  </select>
                </label>
                <Chart svgRef={chart} marker={play.t} label={`${t('charts')} · ${p(base.title)} (model)`} series={[
                  { name: t('retention'), values: run.metrics.map((x) => x.retention), color: '#22D3EE' },
                  { name: t('adaptationM'), values: run.metrics.map((x) => x.adaptation), color: '#8B5CF6', dash: '6 4' },
                  ...(other ? [{ name: compareLabel, values: other.metrics.map((x) => x.retention), color: '#FBBF24', dash: '2 3' }] : []),
                ]} />
                <ul className="bars">
                  {Object.entries(m.byCategory).map(([k, v]) => <li key={k}><span>{k}</span><i style={{ width: `${v}%` }} /><b className="mono">{v!.toFixed(0)}</b></li>)}
                </ul>
                <p className="mono">{t('disruption')}: {m.disruption.toFixed(0)} · {t('recovery')}: {m.recovery.toFixed(1)}</p>
              </div>
            )}
          </div>
          <Timeline scenario={scenario} run={run} mode={config.params.mode} play={play} onSelect={select} />
        </div>
        <aside className="labside">
          {tabs<Panel>(['inspector', 'params', 'uncertainty', 'info', 'exportT'], panel, setPanel)}
          <div className="panel">
            {panel === 'inspector' && <Inspector scenario={scenario} params={config.params} run={run} t={play.t} selected={selected} onSelect={select} mc={mc.data?.mc}
              onCollapse={(id) => { setCollapsed(new Set([...collapsed, id])); setView('graph'); }} />}
            {panel === 'params' && <ParamsPanel scenario={scenario} params={config.params} setParams={setParams} />}
            {panel === 'uncertainty' && <Uncertainty scenario={scenario} params={config.params} setParams={setParams} mc={mc} t={play.t} />}
            {panel === 'info' && <EvidenceInfo scenario={base} />}
            {panel === 'exportT' && <ExportPanel scenario={scenario} base={base} config={config} run={run} t={play.t} graph={graph} chart={chart}
              exportGraph={(as) => exportNeeds('graph', () => graph.current && svgExport(graph.current, `${base.slug}-graph`, as))}
              exportChart={() => exportNeeds('charts', () => requestAnimationFrame(() => chart.current && svgExport(chart.current, `${base.slug}-chart`, 'png')))} />}
          </div>
        </aside>
      </div>
    </div>
  );
}
