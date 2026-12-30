import { clip, edgeWeight, simulate } from './engine';
import type { Evidence, Params, Scenario } from './types';

/** mulberry32: small seeded PRNG */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** half-width of the uniform relative weight perturbation, by evidence class */
export const WEIGHT_SPREAD: Record<Evidence, number> = { A: 0.1, B: 0.15, C: 0.25, D: 0.4 };
/** probability that an edge is dropped entirely (structural uncertainty) */
export const DROP_PROB: Record<Evidence, number> = { A: 0, B: 0, C: 0.05, D: 0.25 };
export const ALPHA_SPREAD = 0.3;

export function quantile(sorted: number[], q: number) {
  const i = (sorted.length - 1) * q, lo = Math.floor(i);
  return sorted[lo] + ((sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]) * (i - lo));
}

export interface MonteCarlo {
  p10: number[]; p50: number[]; p90: number[]; samples: number[][]; runs: number;
  nodeBands: Record<string, [number, number, number]>;
}
export function monteCarlo(s: Scenario, p: Params): MonteCarlo {
  const random = rng(p.seed), u = p.uncertaintyScale;
  const sym = (h: number) => 1 + (random() * 2 - 1) * h * u;
  const curves: number[][] = [], finals: number[][] = [];
  for (let r = 0; r < p.runs; r++) {
    const edges = s.edges.filter((e) => !(random() < DROP_PROB[e.evidence] * u));
    const edgeWeights: Record<string, number> = {};
    for (const e of edges) edgeWeights[e.id] = clip((p.edgeWeights[e.id] ?? e.weight) * sym(e.uncertainty ?? WEIGHT_SPREAD[e.evidence]));
    const nodes = s.nodes.map((n) => ({ ...n, alpha: clip(n.alpha * sym(ALPHA_SPREAD)) }));
    const run = simulate({ ...s, nodes, edges }, { ...p, edgeWeights });
    curves.push(run.metrics.map((m) => m.retention));
    finals.push(run.states[run.states.length - 1]);
  }
  const at = (q: number) => curves[0].map((_, t) => quantile(curves.map((c) => c[t]).sort((a, b) => a - b), q));
  const nodeBands: MonteCarlo['nodeBands'] = {};
  s.nodes.forEach((n, i) => {
    const v = finals.map((f) => f[i]).sort((a, b) => a - b);
    nodeBands[n.id] = [quantile(v, 0.1), quantile(v, 0.5), quantile(v, 0.9)];
  });
  return { p10: at(0.1), p50: at(0.5), p90: at(0.9), samples: curves.slice(0, 12), runs: p.runs, nodeBands };
}

export interface Sensitivity { edgeId: string; low: number; high: number; swing: number }
/** one-at-a-time ±20 % on each weight; effect on final retention */
export function sensitivity(s: Scenario, p: Params): Sensitivity[] {
  const final = (id: string, w: number) =>
    simulate(s, { ...p, weightScale: 1, edgeWeights: { ...Object.fromEntries(s.edges.map((e) => [e.id, edgeWeight(e, p)])), [id]: clip(w) } }).metrics.at(-1)!.retention;
  return s.edges
    .map((e) => {
      const w = edgeWeight(e, p), low = final(e.id, w * 0.8), high = final(e.id, w * 1.2);
      return { edgeId: e.id, low, high, swing: Math.abs(high - low) };
    })
    .sort((a, b) => b.swing - a.swing);
}
