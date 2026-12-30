'use client';
import type { Params, Scenario } from '@/engine/types';
import { useI18n } from '@/lib/i18n';
import type { useMonteCarlo } from '@/lib/useLab';
import Chart from './Chart';
import { Slider } from './ParamsPanel';

export default function Uncertainty({ scenario: s, params, setParams, mc, t: step }: { scenario: Scenario; params: Params; setParams: (p: Partial<Params>) => void; mc: ReturnType<typeof useMonteCarlo>; t: number }) {
  const { t, p } = useI18n();
  const name = (id: string) => p(s.nodes.find((n) => n.id === id)?.name ?? { en: id, id });
  const data = mc.data;
  return (
    <div className="stack">
      <p className="hint">{t('kinds')}</p>
      <div className="row">
        <label className="inline">{t('seed')}<input type="number" min={1} value={params.seed} onChange={(e) => setParams({ seed: Math.max(1, Math.floor(Number(e.target.value) || 1)) })} /></label>
        <label className="inline">{t('runs')}<select value={params.runs} onChange={(e) => setParams({ runs: Number(e.target.value) })}>{[50, 200, 500].map((v) => <option key={v}>{v}</option>)}</select></label>
      </div>
      <Slider label={t('spread')} value={params.uncertaintyScale} min={0} max={2} step={0.1} onChange={(v) => setParams({ uncertaintyScale: v })} />
      <button className="primary" data-testid="run-mc" onClick={mc.start} disabled={mc.busy}>{mc.busy ? t('running') : t('runMC')}</button>
      {mc.error && <p role="alert" className="warn">{mc.error}</p>}
      {data && (
        <div className="stack" data-testid="mc-result">
          <Chart label={`${t('retention')} · ${data.mc.runs} ${t('runs')}`} marker={step} band={{ low: data.mc.p10, high: data.mc.p90 }} faint={data.mc.samples}
            series={[{ name: `${t('median')} (p50)`, values: data.mc.p50, color: '#22D3EE' }]} />
          <p className="mono">p10 {data.mc.p10.at(-1)!.toFixed(1)} · p50 {data.mc.p50.at(-1)!.toFixed(1)} · p90 {data.mc.p90.at(-1)!.toFixed(1)}</p>
          <h4>{t('sens')}</h4>
          <ul className="bars">
            {data.sens.slice(0, 8).map((x) => {
              const [from, to] = x.edgeId.split('->');
              return <li key={x.edgeId}><span>{name(from)} → {name(to)}</span><i style={{ width: `${(Math.abs(x.swing) / (Math.abs(data.sens[0].swing) || 1)) * 100}%` }} /><b className="mono">{Math.abs(x.swing).toFixed(1)}</b></li>;
            })}
          </ul>
        </div>
      )}
      <p className="hint">{t('mcNote')}</p>
    </div>
  );
}
