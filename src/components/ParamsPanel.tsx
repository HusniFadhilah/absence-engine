'use client';
import { PRESETS, type PresetName } from '@/engine/engine';
import type { Params, Scenario } from '@/engine/types';
import { useI18n, type Key } from '@/lib/i18n';

const NAMES: Record<PresetName, Key> = { conservative: 'conservative', baseline: 'baselineP', strong: 'strongP', highAdaptation: 'highAdaptation', lowAdaptation: 'lowAdaptation' };

export function Slider({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="slider"><span>{label} <b className="mono">{value.toFixed(2)}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export default function ParamsPanel({ scenario: s, params, setParams }: { scenario: Scenario; params: Params; setParams: (p: Partial<Params>) => void }) {
  const { t, p } = useI18n();
  const name = (id: string) => p(s.nodes.find((n) => n.id === id)!.name);
  const preset = (Object.keys(PRESETS) as PresetName[]).find((k) => PRESETS[k].weightScale === params.weightScale && PRESETS[k].adaptation === params.adaptation);
  return (
    <div className="stack">
      <h4>{t('preset')}</h4>
      <div className="chips">
        {(Object.keys(PRESETS) as PresetName[]).map((k) => <button key={k} aria-pressed={preset === k} onClick={() => setParams({ ...PRESETS[k] })}>{t(NAMES[k])}</button>)}
      </div>
      <Slider label={t('weightScale')} value={params.weightScale} min={0.25} max={1.5} step={0.05} onChange={(v) => setParams({ weightScale: v })} />
      <Slider label={t('adaptScale')} value={params.adaptation} min={0} max={2} step={0.05} onChange={(v) => setParams({ adaptation: v })} />
      <details>
        <summary>{t('edgeWeights')} ({s.edges.length})</summary>
        {s.edges.map((e) => (
          <Slider key={e.id} label={`${name(e.from)} ${e.sign < 0 ? '⊣' : '→'} ${name(e.to)}`} value={params.edgeWeights[e.id] ?? e.weight} min={0} max={1} step={0.05}
            onChange={(v) => setParams({ edgeWeights: { ...params.edgeWeights, [e.id]: v } })} />
        ))}
      </details>
      <button onClick={() => setParams({ weightScale: 1, adaptation: 1, edgeWeights: {} })}>{t('reset')}</button>
    </div>
  );
}
