import { DEFAULT_PARAMS } from '@/engine/engine';
import type { Mode, Params, Scenario, SimEdge, SimNode } from '@/engine/types';

/** Everything the user changed about a scenario. World C = scenario + config. */
export interface Config { params: Params; extraNodes: SimNode[]; extraEdges: SimEdge[] }

export function defaultConfig(s: Scenario, mode?: string | null): Config {
  const m = (s.modes.includes(mode as Mode) ? mode : s.modes.includes('sudden') && s.stages[1]?.label.en === 'One hour' ? 'sudden' : s.modes[0]) as Mode;
  return { params: { ...DEFAULT_PARAMS, mode: m, edgeWeights: {} }, extraNodes: [], extraEdges: [] };
}
export function applyConfig(s: Scenario, c: Config): Scenario {
  return { ...s, nodes: [...s.nodes, ...c.extraNodes], edges: [...s.edges, ...c.extraEdges] };
}
/** a new substitute: demand flows from the helped system to it, and it feeds capacity back */
export function substitute(id: string, name: string, target: string, strength: number, rate: number): { node: SimNode; edges: SimEdge[] } {
  const L = { en: name, id: name };
  const note = { en: 'Added by you in Reconstruct Reality.', id: 'Anda tambahkan di Rekonstruksi Realitas.' };
  const base = { delay: 1, evidence: 'D' as const, note, type: 'supports' as const };
  return {
    node: { id, name: L, desc: note, kind: 'alternative', category: 'technology', evidence: 'D', base: 0.1, alpha: rate },
    edges: [
      { ...base, id: `${target}->${id}`, from: target, to: id, weight: 0.8, sign: -1 },
      { ...base, id: `${id}->${target}`, from: id, to: target, weight: strength, sign: 1, delay: 0 },
    ],
  };
}
