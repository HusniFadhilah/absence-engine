import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, simulate, baselineRun, explain, condition } from '@/engine/engine';
import { monteCarlo, rng, sensitivity } from '@/engine/montecarlo';
import { feedbackLoops } from '@/engine/graph';
import { validateScenario } from '@/engine/schema';
import { FLAGSHIPS, LIBRARY, skeleton } from '@/data/library';
import { REFS } from '@/data/refs';
import type { Params, Scenario, SimEdge, SimNode } from '@/engine/types';

const L = { en: 'x', id: 'x' };
const n = (id: string, kind: SimNode['kind'], base = 1, alpha = 1): SimNode => ({ id, kind, base, alpha, name: L, desc: L, category: 'society', evidence: 'B' });
const e = (from: string, to: string, weight: number, type: SimEdge['type'] = 'requires', sign: 1 | -1 = 1, delay = 0): SimEdge => ({ id: `${from}->${to}`, from, to, weight, type, sign, delay, evidence: 'B', note: L });
const mk = (nodes: SimNode[], edges: SimEdge[]): Scenario => ({ ...skeleton(L, 't'), nodes, edges });
const p = (o: Partial<Params> = {}): Params => ({ ...DEFAULT_PARAMS, steps: 8, ...o });
const last = (s: Scenario, o: Partial<Params>, id: string) => { const r = simulate(s, p(o)); return r.states.at(-1)![r.ids.indexOf(id)]; };

describe('analytical cases', () => {
  it('a required input of weight w leaves 1 − w', () => {
    expect(last(mk([n('r', 'removed'), n('a', 'system')], [e('r', 'a', 0.8)]), {}, 'a')).toBeCloseTo(0.2, 10);
  });
  it('the adjustment rate follows x(t) = F + (b − F)(1 − α)^t', () => {
    const r = simulate(mk([n('r', 'removed'), n('a', 'system', 1, 0.5)], [e('r', 'a', 1)]), p());
    [1, 0.5, 0.25, 0.125].forEach((v, t) => expect(r.states[t][1]).toBeCloseTo(v, 10));
  });
  it('a delayed edge has no effect before the delay has passed', () => {
    const r = simulate(mk([n('r', 'removed'), n('a', 'system'), n('b', 'system')], [e('r', 'a', 1), e('a', 'b', 1, 'requires', 1, 2)]), p());
    expect(r.states.slice(0, 4).map((x) => x[2])).toEqual([1, 1, 1, 1]);
    expect(r.states[4][2]).toBe(0);
  });
  it('a surviving redundant input prevents loss', () => {
    const s = mk([n('r', 'removed'), n('s', 'system'), n('a', 'system')], [e('r', 'a', 1, 'redundant'), e('s', 'a', 1, 'redundant')]);
    expect(last(s, {}, 'a')).toBe(1);
  });
  it('a substitute rises with demand and restores part of the loss', () => {
    const s = mk([n('r', 'removed'), n('a', 'system'), n('alt', 'alternative', 0.2, 1)],
      [e('r', 'a', 1), e('a', 'alt', 1, 'supports', -1), e('alt', 'a', 0.5, 'supports')]);
    const none = last(s, { adaptation: 0 }, 'a'), some = last(s, { adaptation: 1 }, 'a');
    expect(none).toBe(0);
    expect(some).toBeGreaterThan(0.2);
    expect(last(s, { adaptation: 1 }, 'alt')).toBeGreaterThan(0.2);
  });
  it('disconnected nodes keep their baseline', () => {
    expect(last(mk([n('r', 'removed'), n('a', 'system', 0.7)], []), {}, 'a')).toBe(0.7);
  });
  it('removed nodes stay removed; gradual and inaccessible differ', () => {
    const s = mk([n('r', 'removed'), n('a', 'system')], [e('r', 'a', 1)]);
    expect(last(s, {}, 'r')).toBe(0);
    expect(last(s, { mode: 'inaccessible' }, 'r')).toBeCloseTo(0.15);
    expect(simulate(s, p({ mode: 'gradual' })).states[6][0]).toBeCloseTo(0.5);
  });
  it('a positive feedback loop stays bounded and settles', () => {
    const s = mk([n('r', 'removed'), n('a', 'system', 1, 0.5), n('b', 'system', 1, 0.5)], [e('r', 'a', 0.5), e('a', 'b', 1), e('b', 'a', 1)]);
    const r = simulate(s, p({ steps: 300 }));
    r.states.flat().forEach((v) => expect(v >= 0 && v <= 1).toBe(true));
    expect(r.states[300][1]).toBeCloseTo(r.states[299][1], 8);
    expect(feedbackLoops(s)).toHaveLength(1);
  });
});

describe('flagship scenarios', () => {
  it('there are 10, and the library has 50 unique entries', () => {
    expect(FLAGSHIPS).toHaveLength(10);
    expect(LIBRARY).toHaveLength(50);
    expect(new Set(LIBRARY.map((x) => x.slug)).size).toBe(50);
    FLAGSHIPS.forEach((s) => expect(LIBRARY.some((x) => x.slug === s.slug)).toBe(true));
  });
  it('each has a distinct causal graph', () => {
    expect(new Set(FLAGSHIPS.map((s) => s.edges.map((x) => x.id).join())).size).toBe(10);
  });
  it('sleep is a documented exception: new night-time activity burdens other systems', () => {
    const s = FLAGSHIPS.find((x) => x.slug === 'sleep')!;
    expect(simulate(s, DEFAULT_PARAMS).metrics.at(-1)!.retention).toBeLessThan(simulate(s, { ...DEFAULT_PARAMS, adaptation: 0 }).metrics.at(-1)!.retention);
  });
  for (const s of FLAGSHIPS) {
    it(`${s.slug}: valid, bounded, deterministic, disruptive, referenced`, () => {
      const v = validateScenario(s);
      expect(v.errors).toEqual([]);
      expect(v.warnings.filter((w) => w.startsWith('Disconnected'))).toEqual([]);
      s.claims.forEach((c) => { if (c.ref) expect(REFS[c.ref]).toBeDefined(); });
      for (const mode of s.modes) {
        const a = simulate(s, { ...DEFAULT_PARAMS, mode }), b = simulate(s, { ...DEFAULT_PARAMS, mode });
        expect(a).toEqual(b);
        a.states.flat().forEach((x) => expect(Number.isFinite(x) && x >= 0 && x <= 1).toBe(true));
        expect(a.metrics.at(-1)!.disruption).toBeGreaterThan(3);
      }
    });
    it.skipIf(s.slug === 'sleep')(`${s.slug}: adaptation does not lower retention`, () => {
      const without = simulate(s, { ...DEFAULT_PARAMS, adaptation: 0 }).metrics.at(-1)!.retention;
      const withIt = simulate(s, DEFAULT_PARAMS).metrics.at(-1)!.retention;
      expect(withIt).toBeGreaterThanOrEqual(without - 0.5);
    });
  }
  it('the baseline world never changes', () => {
    const r = baselineRun(FLAGSHIPS[0], DEFAULT_PARAMS);
    expect(r.metrics.at(-1)!.retention).toBe(100);
  });
  it('explains why a node changed', () => {
    const s = FLAGSHIPS[0], r = simulate(s, DEFAULT_PARAMS);
    expect(explain(s, DEFAULT_PARAMS, r, 'web', 30)[0].source.id).toBe('internet');
    expect(condition(s.nodes[0], 0)).toBe('removed');
  });
});

describe('uncertainty', () => {
  const s = FLAGSHIPS[0], q = { ...DEFAULT_PARAMS, runs: 40, steps: 20 };
  it('the PRNG is reproducible', () => { const a = rng(7), b = rng(7); expect([a(), a(), a()]).toEqual([b(), b(), b()]); });
  it('the same seed gives the same Monte Carlo, another seed does not', () => {
    expect(monteCarlo(s, q)).toEqual(monteCarlo(s, q));
    expect(monteCarlo(s, q).p50).not.toEqual(monteCarlo(s, { ...q, seed: 2 }).p50);
  });
  it('quantiles are ordered', () => {
    const m = monteCarlo(s, q);
    m.p50.forEach((v, t) => { expect(m.p10[t]).toBeLessThanOrEqual(v); expect(v).toBeLessThanOrEqual(m.p90[t]); });
  });
  it('sensitivity is sorted by swing', () => {
    const x = sensitivity(s, q);
    expect(x[0].swing).toBeGreaterThanOrEqual(x.at(-1)!.swing);
  });
});

describe('validation', () => {
  const good = skeleton(L, 'ok');
  it('accepts the builder skeleton', () => expect(validateScenario(good).ok).toBe(true));
  it('rejects duplicate ids, bad references, self-loops and out-of-range values', () => {
    expect(validateScenario({ ...good, nodes: [...good.nodes, good.nodes[0]] }).errors.join()).toMatch(/Duplicate node/);
    expect(validateScenario({ ...good, edges: [{ ...good.edges[0], to: 'ghost' }] }).errors.join()).toMatch(/Invalid reference/);
    expect(validateScenario({ ...good, edges: [{ ...good.edges[1], from: 'substitute', to: 'substitute' }] }).errors.join()).toMatch(/self/);
    expect(validateScenario({ ...good, edges: [{ ...good.edges[0], weight: 2 }] }).ok).toBe(false);
    expect(validateScenario({ nonsense: true }).ok).toBe(false);
  });
});
