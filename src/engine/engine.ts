import type { Metrics, Params, Run, Scenario, SimEdge, SimNode } from './types';

export const clip = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const GRADUAL_STEPS = 12;
export const DEFAULT_PARAMS: Params = {
  mode: 'sudden', steps: 60, weightScale: 1, adaptation: 1, edgeWeights: {}, seed: 1, uncertaintyScale: 1, runs: 200,
};
export const PRESETS = {
  conservative: { weightScale: 0.75, adaptation: 1 },
  baseline: { weightScale: 1, adaptation: 1 },
  strong: { weightScale: 1.25, adaptation: 1 },
  highAdaptation: { weightScale: 1, adaptation: 1.6 },
  lowAdaptation: { weightScale: 1, adaptation: 0.4 },
} as const;
export type PresetName = keyof typeof PRESETS;

/** relative shortfall below baseline, 0..1 */
export const shortfall = (x: number, base: number) => (base > 0 ? clip((base - x) / base) : 0);
/** relative surplus above baseline, 0..1 */
export const surplus = (x: number, base: number) => (base < 1 ? clip((x - base) / (1 - base)) : 0);

export const edgeWeight = (e: SimEdge, p: Pick<Params, 'weightScale' | 'edgeWeights'>) =>
  clip((p.edgeWeights[e.id] ?? e.weight) * p.weightScale);

export interface Contribution { edge: SimEdge; source: SimNode; effect: 'loss' | 'gain'; amount: number }

interface Compiled { nodes: SimNode[]; incoming: { edge: SimEdge; j: number; w: number }[][] }

export function compile(s: Scenario, p: Params): Compiled {
  const index = new Map(s.nodes.map((n, i) => [n.id, i]));
  const incoming: Compiled['incoming'] = s.nodes.map(() => []);
  for (const edge of s.edges) {
    const i = index.get(edge.to), j = index.get(edge.from);
    if (i === undefined || j === undefined) throw new Error(`Edge ${edge.id} references a missing node`);
    incoming[i].push({ edge, j, w: edgeWeight(edge, p) });
  }
  return { nodes: s.nodes, incoming };
}

/**
 * F_i: the target state of node i given delayed source states.
 *   core = b · Π(1 − w·d) over "requires" · (1 − min(1, Σ w·d over "supports")) · (1 − W·Π d over "redundant")
 *   F    = core + comp·(b − core) + demand·(1 − b)
 * d = source shortfall; comp = Σ w·surplus of positive sources (ordinary targets);
 * demand = Σ w·d of negative edges, plus Σ w·surplus of positive sources when the target is a substitute.
 */
export function targetState(c: Compiled, i: number, at: (j: number, delay: number) => number, adaptation: number): number {
  const b = c.nodes[i].base, isAlt = c.nodes[i].kind === 'alternative';
  let factor = 1, loss = 0, comp = 0, demand = 0, redundantD = 1, redundantW = 0;
  for (const { edge, j, w } of c.incoming[i]) {
    const src = c.nodes[j];
    const x = at(j, edge.delay);
    const d = shortfall(x, src.base), up = surplus(x, src.base);
    if (edge.sign === -1) {
      demand += w * d * (isAlt ? adaptation : 1);
      loss += w * up;
    } else {
      if (edge.type === 'requires') factor *= 1 - w * d;
      else if (edge.type === 'supports') loss += w * d;
      else { redundantD *= d; redundantW = Math.max(redundantW, w); }
      // a surplus upstream scales up a substitute; for an ordinary system it only refills what was lost
      if (isAlt) demand += w * up * adaptation;
      else comp += w * up * (src.kind === 'alternative' ? adaptation : 1);
    }
  }
  const core = b * factor * (1 - Math.min(1, loss)) * (1 - redundantW * redundantD);
  return clip(core + Math.min(1, comp) * (b - core) + Math.min(1, demand) * (1 - b));
}

/** state of a removed node at step t under the chosen absence mode */
export function removedState(base: number, mode: Params['mode'], t: number) {
  if (mode === 'gradual') return base * clip(1 - t / GRADUAL_STEPS);
  if (mode === 'inaccessible') return base * 0.15;
  return 0;
}

export function initialStates(s: Scenario, p: Params): number[] {
  return s.nodes.map((n) => {
    if (n.kind === 'removed') return removedState(n.base, p.mode, 0);
    // "replaced": substitutes exist from the start, half-developed
    if (p.mode === 'replaced' && n.kind === 'alternative') return clip(n.base + 0.5 * Math.min(1, p.adaptation) * (1 - n.base));
    return n.base;
  });
}

/** one synchronous update: x(t+1) = clip(x(t) + α (F(x) − x(t))) */
export function step(c: Compiled, history: number[][], p: Params): number[] {
  const t = history.length - 1;
  const current = history[t];
  const at = (j: number, delay: number) => history[Math.max(0, t - delay)][j];
  return c.nodes.map((n, i) => {
    if (n.kind === 'removed') return removedState(n.base, p.mode, t + 1);
    const alpha = clip(n.alpha * (n.kind === 'alternative' ? p.adaptation : 1));
    return clip(current[i] + alpha * (targetState(c, i, at, p.adaptation) - current[i]));
  });
}

export function metricsFor(nodes: SimNode[], x: number[], previousMin: number): Metrics {
  let sys = 0, lost = 0, alt = 0, up = 0, strong = 0;
  const cat: Record<string, [number, number]> = {};
  nodes.forEach((n, i) => {
    if (n.kind === 'system') {
      const d = shortfall(x[i], n.base);
      sys++; lost += d; if (d > 0.4) strong++;
      const c = (cat[n.category] ??= [0, 0]); c[0] += 1 - d; c[1]++;
    } else if (n.kind === 'alternative') { alt++; up += surplus(x[i], n.base); }
  });
  const retention = sys ? 100 * (1 - lost / sys) : 100;
  return {
    retention, disruption: 100 - retention, adaptation: alt ? (100 * up) / alt : 0,
    recovery: Math.max(0, retention - previousMin), strong,
    byCategory: Object.fromEntries(Object.entries(cat).map(([k, [sum, n]]) => [k, (100 * sum) / n])),
  };
}

export function simulate(s: Scenario, p: Params): Run {
  const c = compile(s, p);
  const states = [initialStates(s, p)];
  for (let t = 0; t < p.steps; t++) states.push(step(c, states, p));
  let min = 100;
  const metrics = states.map((x) => { const m = metricsFor(s.nodes, x, min); min = Math.min(min, m.retention); return m; });
  return { ids: s.nodes.map((n) => n.id), states, metrics };
}

/** World A: nothing removed. Every node stays at its baseline. */
export function baselineRun(s: Scenario, p: Params): Run {
  const x = s.nodes.map((n) => n.base);
  const m = metricsFor(s.nodes, x, 100);
  return { ids: s.nodes.map((n) => n.id), states: Array(p.steps + 1).fill(x), metrics: Array(p.steps + 1).fill(m) };
}

/** why is node `id` where it is at step t? */
export function explain(s: Scenario, p: Params, run: Run, id: string, t: number): Contribution[] {
  const i = run.ids.indexOf(id);
  if (i < 0) return [];
  const c = compile(s, p);
  const out: Contribution[] = [];
  for (const { edge, j, w } of c.incoming[i]) {
    const src = s.nodes[j];
    const x = run.states[Math.max(0, t - edge.delay)][j];
    const d = shortfall(x, src.base), up = surplus(x, src.base);
    if (edge.sign === -1) {
      if (d > 0) out.push({ edge, source: src, effect: 'gain', amount: w * d * (s.nodes[i].kind === 'alternative' ? p.adaptation : 1) });
      if (up > 0) out.push({ edge, source: src, effect: 'loss', amount: w * up });
    } else {
      if (d > 0) out.push({ edge, source: src, effect: 'loss', amount: w * d });
      if (up > 0) out.push({ edge, source: src, effect: 'gain', amount: w * up * (src.kind === 'alternative' ? p.adaptation : 1) });
    }
  }
  return out.sort((a, b) => b.amount - a.amount);
}

export type Condition = 'removed' | 'strong' | 'moderate' | 'stable' | 'adapting' | 'alternative';
export function condition(n: SimNode, x: number): Condition {
  if (n.kind === 'removed') return 'removed';
  if (n.kind === 'alternative') return 'alternative';
  const d = shortfall(x, n.base);
  if (d > 0.4) return 'strong';
  if (d > 0.15) return 'moderate';
  return x > n.base + 0.02 ? 'adapting' : 'stable';
}

/** Resilience indicator (model-derived): mean of time-averaged retention and final retention, 0–100. */
export function resilience(run: Run): number {
  const r = run.metrics.map((m) => m.retention);
  return (r.reduce((a, b) => a + b, 0) / r.length + r[r.length - 1]) / 2;
}
