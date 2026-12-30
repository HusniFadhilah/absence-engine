'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getScenario } from '@/data/library';
import { simulate } from '@/engine/engine';
import type { MonteCarlo, Sensitivity } from '@/engine/montecarlo';
import type { Params, Scenario } from '@/engine/types';
import { applyConfig, defaultConfig, type Config } from './config';
import { loadScenario, readJSON, visit, writeJSON } from './storage';

/** undefined = loading, null = not found */
export function useScenario(slug: string): Scenario | null | undefined {
  const [s, set] = useState<Scenario | null | undefined>(() => getScenario(slug));
  useEffect(() => {
    const built = getScenario(slug);
    if (built) { set(built); return; }
    let live = true;
    set(undefined);
    loadScenario(slug).then((x) => live && set(x ?? null), () => live && set(null));
    return () => { live = false; };
  }, [slug]);
  return s;
}

export function useConfig(s: Scenario, mode?: string | null) {
  const [config, set] = useState<Config>(() => defaultConfig(s, mode));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const saved = readJSON<Config | null>(`ae.cfg.${s.id}`, null);
    const base = defaultConfig(s, mode);
    if (saved?.params) {
      const next = { ...base, ...saved, params: { ...base.params, ...saved.params } };
      if (mode && s.modes.includes(mode as Params['mode'])) next.params.mode = mode as Params['mode'];
      if (!s.modes.includes(next.params.mode)) next.params.mode = base.params.mode;
      set(next);
    } else set(base);
    setReady(true);
    visit(s.id);
  }, [s, mode]);
  const update = useCallback((next: Config) => { set(next); writeJSON(`ae.cfg.${s.id}`, next); }, [s.id]);
  const setParams = useCallback((patch: Partial<Params>) => update({ ...config, params: { ...config.params, ...patch } }), [config, update]);
  return { config, update, setParams, ready };
}

export function useRun(s: Scenario, config: Config) {
  const scenario = useMemo(() => applyConfig(s, config), [s, config]);
  const run = useMemo(() => simulate(scenario, config.params), [scenario, config.params]);
  return { scenario, run };
}

export function usePlayback(steps: number) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((v) => (v >= steps ? v : v + 1)), 320 / speed);
    return () => clearInterval(id);
  }, [playing, speed, steps]);
  useEffect(() => { if (t >= steps) setPlaying(false); }, [t, steps]);
  const toggle = () => { if (t >= steps) setT(0); setPlaying((v) => !v); };
  return { t, setT: (v: number) => setT(Math.max(0, Math.min(steps, v))), playing, setPlaying, toggle, speed, setSpeed };
}

/** Monte Carlo and sensitivity run in a Web Worker; results are tied to the inputs that made them. */
export function useMonteCarlo(scenario: Scenario, params: Params) {
  const key = useMemo(() => JSON.stringify([scenario.id, scenario.nodes.length, scenario.edges, params]), [scenario, params]);
  const [result, set] = useState<{ key: string; mc: MonteCarlo; sens: Sensitivity[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  const start = () => {
    worker.current?.terminate();
    const w = new Worker(new URL('../engine/worker.ts', import.meta.url));
    worker.current = w;
    setBusy(true); setError('');
    w.onmessage = (e) => { setBusy(false); if (e.data.error) setError(e.data.error); else set({ key, mc: e.data.mc, sens: e.data.sens }); };
    w.onerror = (e) => { setBusy(false); setError(e.message || 'Worker failed'); };
    w.postMessage({ id: 1, scenario, params });
  };
  return { start, busy, error, data: result && result.key === key ? result : null };
}
