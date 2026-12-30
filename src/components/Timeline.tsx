'use client';
import { historical } from '@/data/dsl';
import { shortfall } from '@/engine/engine';
import type { Mode, Run, Scenario, Stage } from '@/engine/types';
import { useI18n } from '@/lib/i18n';

export const stagesFor = (s: Scenario, mode: Mode): Stage[] => (mode === 'never' || !s.stages.length ? historical : s.stages);
export function stageAt(stages: Stage[], t: number) { return [...stages].reverse().find((x) => x.step <= t) ?? stages[0]; }
/** first step at which each dependent system is strongly affected */
export function events(s: Scenario, run: Run) {
  return s.nodes.flatMap((n, i) => {
    if (n.kind !== 'system') return [];
    const t = run.states.findIndex((x) => shortfall(x[i], n.base) > 0.4);
    return t < 0 ? [] : [{ t, node: n }];
  }).sort((a, b) => a.t - b.t);
}

interface Props {
  scenario: Scenario; run: Run; mode: Mode; onSelect?: (id: string) => void;
  play: { t: number; setT: (v: number) => void; playing: boolean; toggle: () => void; setPlaying: (v: boolean) => void; speed: number; setSpeed: (v: number) => void };
}
export default function Timeline({ scenario, run, mode, play, onSelect }: Props) {
  const { t: tr, p } = useI18n();
  const stages = stagesFor(scenario, mode), max = run.states.length - 1, ev = events(scenario, run);
  const current = stageAt(stages, play.t);
  const jump = (v: number) => { play.setPlaying(false); play.setT(v); };
  return (
    <section className="timeline" aria-label={tr('timeline')}>
      <div className="row">
        <button className="primary" data-testid="play" onClick={play.toggle}>{play.playing ? tr('pause') : tr('play')}</button>
        <button onClick={() => jump(play.t - 1)} aria-label={tr('stepB')}>‹</button>
        <button data-testid="step" onClick={() => jump(play.t + 1)}>{tr('stepF')} ›</button>
        <button onClick={() => jump(0)}>{tr('reset')}</button>
        <label className="inline">{tr('speed')}
          <select value={play.speed} onChange={(e) => play.setSpeed(Number(e.target.value))}>
            {[0.5, 1, 2, 4].map((v) => <option key={v} value={v}>{v}×</option>)}
          </select>
        </label>
        <output className="mono" data-testid="clock">{play.t}/{max}</output>
      </div>
      <input type="range" min={0} max={max} value={play.t} onChange={(e) => jump(Number(e.target.value))} aria-label={tr('timeline')} aria-valuetext={`${p(current.label)} (${play.t})`} />
      <div className="row stages">
        <button aria-label={tr('prevStage')} onClick={() => jump([...stages].reverse().find((x) => x.step < play.t)?.step ?? 0)}>⏮</button>
        <button aria-label={tr('nextStage')} onClick={() => jump(stages.find((x) => x.step > play.t)?.step ?? max)}>⏭</button>
        <strong data-testid="stage">{p(current.label)}</strong>
        {ev.length > 0 && (
          <select aria-label={tr('events')} value="" onChange={(e) => { const x = ev[Number(e.target.value)]; if (x) { jump(x.t); onSelect?.(x.node.id); } }}>
            <option value="">{tr('events')} ({ev.length})</option>
            {ev.map((x, i) => <option key={x.node.id} value={i}>{x.t}: {p(x.node.name)} {tr('eventHit')}</option>)}
          </select>
        )}
      </div>
      <p className="hint">{mode === 'never' ? tr('historicalNote') : tr('temporalNote')}</p>
    </section>
  );
}
