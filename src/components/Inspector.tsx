'use client';
import { condition, explain } from '@/engine/engine';
import { descendants } from '@/engine/graph';
import type { MonteCarlo } from '@/engine/montecarlo';
import type { Params, Run, Scenario } from '@/engine/types';
import { useI18n } from '@/lib/i18n';
import { COLORS, ICONS } from './colors';

interface Props { scenario: Scenario; params: Params; run: Run; t: number; selected: string | null; onSelect: (id: string) => void; onCollapse?: (id: string) => void; mc?: MonteCarlo }

export default function Inspector({ scenario: s, params, run, t, selected, onSelect, onCollapse, mc }: Props) {
  const { t: tr, p } = useI18n();
  const i = s.nodes.findIndex((n) => n.id === selected);
  const list = (ids: string[]) => ids.length ? (
    <span className="chips">{ids.map((id) => { const n = s.nodes.find((x) => x.id === id); return n && <button key={id} onClick={() => onSelect(id)}>{p(n.name)}</button>; })}</span>
  ) : <span>—</span>;
  const picker = (
    <select aria-label={tr('inspector')} data-testid="node-picker" value={selected ?? ''} onChange={(e) => onSelect(e.target.value)}>
      <option value="">{tr('pick')}</option>
      {s.nodes.map((n, j) => <option key={n.id} value={n.id}>{ICONS[condition(n, run.states[t][j])]} {p(n.name)}</option>)}
    </select>
  );
  if (i < 0) return <div className="stack">{picker}</div>;
  const n = s.nodes[i], x = run.states[t][i], c = condition(n, x), why = explain(s, params, run, n.id, t);
  const inputs = s.edges.filter((e) => e.to === n.id).map((e) => e.from);
  const alts = [...new Set(s.edges.filter((e) => e.from === n.id || e.to === n.id).map((e) => (e.from === n.id ? e.to : e.from)))].filter((id) => s.nodes.find((m) => m.id === id)?.kind === 'alternative');
  const band = mc?.nodeBands[n.id];
  return (
    <div className="stack" data-testid="inspector">
      {picker}
      <h3>{p(n.name)}</h3>
      <p>{p(n.desc)}</p>
      <p><span style={{ color: COLORS[c] }}>{ICONS[c]} {tr(c)}</span> · <span className="mono">{tr('condition')}: {x.toFixed(2)} ({tr('baseline')} {n.base.toFixed(2)})</span></p>
      <div className="meter" aria-hidden><i style={{ width: `${x * 100}%`, background: COLORS[c] }} /></div>
      <h4>{tr('why')}</h4>
      {why.length === 0 ? <p className="hint">{tr('noChange')}</p> : (
        <ul className="why">
          {why.slice(0, 5).map((w) => (
            <li key={w.edge.id}>
              <button onClick={() => onSelect(w.source.id)}>{p(w.source.name)}</button> {w.effect === 'loss' ? tr('lossW') : tr('gainW')} <span className="mono">({w.amount.toFixed(2)}, w={(params.edgeWeights[w.edge.id] ?? w.edge.weight).toFixed(2)}, {w.edge.evidence})</span>
              <br /><small>{p(w.edge.note)}</small>
            </li>
          ))}
        </ul>
      )}
      <h4>{tr('dependsOn')}</h4>{list(inputs)}
      <h4>{tr('downstream')}</h4>{list([...descendants(s, n.id)].filter((id) => id !== n.id))}
      <h4>{tr('alternatives')}</h4>{list(alts)}
      <h4>{tr('evidence')}</h4><p>{tr(`lvl${n.evidence}`)}</p>
      <h4>{tr('assumptions')}</h4><p className="hint">{p(s.removal)}</p>
      <h4>{tr('uncertainty')}</h4>
      <p className="hint">{band ? <>{tr('band')}: <span className="mono">{band[0].toFixed(2)} – {band[1].toFixed(2)}</span></> : tr('mcNote')}</p>
      {onCollapse && <button onClick={() => onCollapse(n.id)}>{tr('collapse')}</button>}
    </div>
  );
}
