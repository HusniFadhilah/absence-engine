'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LIBRARY, getScenario, skeleton } from '@/data/library';
import { simulate } from '@/engine/engine';
import { validateScenario } from '@/engine/schema';
import type { Evidence, NodeCategory, Scenario, SimEdge, SimNode } from '@/engine/types';
import { download } from '@/lib/export';
import { useI18n, type Key } from '@/lib/i18n';
import { listScenarios, loadScenario, saveScenario } from '@/lib/storage';
import CausalGraph, { layout } from './CausalGraph';
import Chart from './Chart';

const CATS: NodeCategory[] = ['infrastructure', 'communication', 'technology', 'economy', 'society', 'knowledge', 'environment', 'biology'];
const newId = () => `custom-${Date.now().toString(36)}`;
const one = (v: string) => ({ en: v, id: v });
/** every node needs a position in the editor */
function placed(s: Scenario): Scenario {
  const auto = layout(s, 'layered');
  return { ...s, nodes: s.nodes.map((n) => (n.x === undefined ? { ...n, x: auto[n.id][0], y: auto[n.id][1] } : n)) };
}

export default function Builder() {
  const { t, p, lang } = useI18n();
  const q = useSearchParams();
  const [s, setS] = useState<Scenario | null>(null);
  const [past, setPast] = useState<Scenario[]>([]);
  const [future, setFuture] = useState<Scenario[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [from, setFrom] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [report, setReport] = useState<{ errors: string[]; warnings: string[] } | null>(null);
  const [result, setResult] = useState<number[] | null>(null);
  const [msg, setMsg] = useState('');
  const [mine, setMine] = useState<Scenario[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const last = useRef({ key: '', at: 0 });

  const refresh = () => listScenarios().then(setMine, () => setMsg(t('storageErr')));
  useEffect(() => {
    refresh();
    const slug = q.get('s'), from = q.get('from');
    const fresh = () => {
      const entry = LIBRARY.find((x) => x.slug === from);
      const base = from ? getScenario(from) : undefined;
      const id = newId();
      if (base) return placed({ ...structuredClone(base), id, slug: id, custom: true, category: 'custom' });
      return skeleton(entry ? entry.title : { en: 'My removed element', id: 'Elemen yang saya hapus' }, id);
    };
    if (slug) loadScenario(slug).then((x) => setS(placed(x ?? fresh())), () => setS(fresh()));
    else setS(fresh());
    // load once per URL
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!s) return <p>{t('loading')}</p>;
  /** `key` merges rapid edits of one field into a single undo step */
  const edit = (next: Scenario, key = '') => {
    const now = Date.now();
    if (!key || key !== last.current.key || now - last.current.at > 1200) { setPast([...past.slice(-60), s]); setFuture([]); }
    last.current = { key, at: now };
    setS(next); setReport(null); setResult(null); setMsg('');
  };
  const undo = () => { const x = past.at(-1); if (!x) return; setPast(past.slice(0, -1)); setFuture([s, ...future]); setS(x); setResult(null); last.current.key = ''; };
  const redo = () => { const x = future[0]; if (!x) return; setFuture(future.slice(1)); setPast([...past, s]); setS(x); setResult(null); last.current.key = ''; };
  const node = s.nodes.find((n) => n.id === sel);
  const setNode = (patch: Partial<SimNode>, key: string) => edit({ ...s, nodes: s.nodes.map((n) => (n.id === sel ? { ...n, ...patch } : n)) }, `${sel}:${key}`);
  const setEdge = (id: string, patch: Partial<SimEdge>, key: string) => edit({ ...s, edges: s.edges.map((e) => (e.id === id ? { ...e, ...patch } : e)) }, `${id}:${key}`);
  const addNode = () => {
    let k = s.nodes.length + 1;
    while (s.nodes.some((n) => n.id === `n${k}`)) k++;
    const id = `n${k}`;
    edit({ ...s, nodes: [...s.nodes, { id, name: one(`${t('system')} ${k}`), desc: one(''), kind: 'system', category: 'society', evidence: 'D', base: 0.8, alpha: 0.25, x: 450 + ((k % 5) - 2) * 40, y: 100 + (k % 7) * 60 }] });
    setSel(id);
  };
  const click = (id: string | null) => {
    if (connecting && id) {
      if (!from) { setFrom(id); return; }
      if (from !== id && !s.edges.some((e) => e.from === from && e.to === id)) {
        edit({ ...s, edges: [...s.edges, { id: `${from}->${id}`, from, to: id, weight: 0.5, sign: 1, type: 'supports', delay: 0, evidence: 'D', note: one('') }] });
      }
      setFrom(null); setConnecting(false); setSel(id);
      return;
    }
    setSel(id);
  };
  const check = () => { const v = validateScenario(s); setReport(v); return v.ok; };
  const run = () => { if (check()) setResult(simulate(s, { mode: 'sudden', steps: 60, weightScale: 1, adaptation: 1, edgeWeights: {}, seed: 1, uncertaintyScale: 1, runs: 200 }).metrics.map((m) => m.retention)); };
  const save = async () => { if (!check()) return false; try { await saveScenario(s); await refresh(); setMsg(t('savedOk')); return true; } catch { setMsg(t('storageErr')); return false; } };
  const importFile = async (f: File) => {
    try {
      if (f.size > 500_000) throw new Error('too large');
      const raw = JSON.parse(await f.text());
      const v = validateScenario(raw.scenario ?? raw);
      if (!v.ok || !v.scenario) { setReport(v); setMsg(t('badFile')); return; }
      const id = newId();
      edit(placed({ ...v.scenario, id, slug: id, custom: true, category: 'custom' }));
      setSel(null);
    } catch { setMsg(t('badFile')); }
  };
  const lines = (v: string) => v.split('\n');
  const states = result ? simulate(s, { mode: 'sudden', steps: 60, weightScale: 1, adaptation: 1, edgeWeights: {}, seed: 1, uncertaintyScale: 1, runs: 1 }).states.at(-1)! : s.nodes.map((n) => (n.kind === 'removed' ? 0 : n.base));

  return (
    <div className="stack">
      <div className="row">
        <button onClick={() => { const id = newId(); edit(skeleton({ en: 'My removed element', id: 'Elemen yang saya hapus' }, id)); setSel(null); }}>{t('newS')}</button>
        <button onClick={() => { const id = newId(); edit({ ...structuredClone(s), id, slug: id, title: { en: `${s.title.en} (copy)`, id: `${s.title.id} (salinan)` } }); }}>{t('dup')}</button>
        <button onClick={undo} disabled={!past.length} data-testid="undo">{t('undo')}</button>
        <button onClick={redo} disabled={!future.length}>{t('redo')}</button>
        <button onClick={() => file.current?.click()}>{t('importJ')}</button>
        <input ref={file} type="file" accept="application/json,.json" hidden data-testid="import" onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
        <button data-testid="builder-export" onClick={() => download(`${s.slug}.json`, JSON.stringify(s, null, 2), 'application/json')}>{t('exportJ')}</button>
        {mine.length > 0 && (
          <select aria-label={t('myScen')} value="" onChange={(e) => { const x = mine.find((m) => m.id === e.target.value); if (x) { edit(placed(x)); setSel(null); } }}>
            <option value="">{t('myScen')} ({mine.length})</option>
            {mine.map((m) => <option key={m.id} value={m.id}>{p(m.title)}</option>)}
          </select>
        )}
      </div>
      <div className="columns">
        <div className="stack">
          <label>{t('title')}<input data-testid="title" value={s.title[lang]} maxLength={80} onChange={(e) => edit({ ...s, title: one(e.target.value), question: { en: `What if ${e.target.value} never existed?`, id: `Bagaimana jika ${e.target.value} tidak pernah ada?` } }, 'title')} /></label>
          <label>{t('assumpList')}<textarea rows={3} value={s.assumptions.map((a) => a[lang]).join('\n')} onChange={(e) => edit({ ...s, assumptions: e.target.value ? lines(e.target.value).map(one) : [] }, 'assump')} /></label>
          <label>{t('refList')}<textarea rows={2} value={(s.references ?? []).join('\n')} onChange={(e) => edit({ ...s, references: e.target.value ? lines(e.target.value) : [] }, 'refs')} /></label>
          <div className="row">
            <button data-testid="add-node" onClick={addNode}>+ {t('addNode')}</button>
            <button aria-pressed={connecting} data-testid="connect" onClick={() => { setConnecting(!connecting); setFrom(null); }}>{t('connect')}</button>
          </div>
          {connecting && <p className="hint" role="status">{t('connectHint')} {from && `→ ${p(s.nodes.find((n) => n.id === from)!.name)}`}</p>}
        <div className="panel stack">
          <label>{t('inspector')}
            <select data-testid="node-picker" value={sel ?? ''} onChange={(e) => setSel(e.target.value || null)}>
              <option value="">{t('pick')}</option>
              {s.nodes.map((n) => <option key={n.id} value={n.id}>{p(n.name)}</option>)}
            </select>
          </label>
          {node && (
            <>
              <label>{t('name')}<input data-testid="node-name" value={node.name[lang]} maxLength={60} onChange={(e) => setNode({ name: one(e.target.value) }, 'name')} /></label>
              <label>{t('desc')}<textarea rows={2} value={node.desc[lang]} onChange={(e) => setNode({ desc: one(e.target.value) }, 'desc')} /></label>
              <label>{t('kind')}<select value={node.kind} onChange={(e) => setNode({ kind: e.target.value as SimNode['kind'] }, 'kind')}><option value="system">{t('system')}</option><option value="removed">{t('removedK')}</option><option value="alternative">{t('altK')}</option></select></label>
              <label>{t('category')}<select value={node.category} onChange={(e) => setNode({ category: e.target.value as NodeCategory }, 'cat')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label>{t('evidence')}<select value={node.evidence} onChange={(e) => setNode({ evidence: e.target.value as Evidence }, 'ev')}>{(['A', 'B', 'C', 'D'] as const).map((x) => <option key={x} value={x}>{t(`lvl${x}`)}</option>)}</select></label>
              <label>{t('baseV')} <b className="mono">{node.base.toFixed(2)}</b><input type="range" min={0.05} max={1} step={0.05} value={node.base} onChange={(e) => setNode({ base: Number(e.target.value) }, 'base')} /></label>
              <label>{t('rate')} <b className="mono">{node.alpha.toFixed(2)}</b><input type="range" min={0} max={1} step={0.05} value={node.alpha} onChange={(e) => setNode({ alpha: Number(e.target.value) }, 'alpha')} /></label>
              <button data-testid="del-node" onClick={() => { edit({ ...s, nodes: s.nodes.filter((n) => n.id !== sel), edges: s.edges.filter((e) => e.from !== sel && e.to !== sel) }); setSel(null); }}>{t('delNode')}</button>
              <h4>{t('links')}</h4>
              {s.edges.filter((e) => e.from === sel || e.to === sel).map((e) => (
                <details key={e.id}>
                  <summary>{p(s.nodes.find((n) => n.id === e.from)!.name)} {e.sign < 0 ? '⊣' : '→'} {p(s.nodes.find((n) => n.id === e.to)!.name)}</summary>
                  <div className="stack">
                    <label>{t('effect')}<select value={e.sign} onChange={(x) => setEdge(e.id, { sign: Number(x.target.value) as 1 | -1 }, 'sign')}><option value={1}>{t('positive')}</option><option value={-1}>{t('negative')}</option></select></label>
                    <label>{t('type')}<select value={e.type} onChange={(x) => setEdge(e.id, { type: x.target.value as SimEdge['type'] }, 'type')}>{(['requires', 'supports', 'redundant'] as const).map((k) => <option key={k} value={k}>{t(k as Key)}</option>)}</select></label>
                    <label>{t('strength')} <b className="mono">{e.weight.toFixed(2)}</b><input type="range" min={0} max={1} step={0.05} value={e.weight} onChange={(x) => setEdge(e.id, { weight: Number(x.target.value) }, 'w')} /></label>
                    <label>{t('delay')}<input type="number" min={0} max={20} value={e.delay} onChange={(x) => setEdge(e.id, { delay: Math.max(0, Math.min(20, Math.floor(Number(x.target.value) || 0))) }, 'd')} /></label>
                    <label>{t('unc')} <b className="mono">{(e.uncertainty ?? 0).toFixed(2)}</b><input type="range" min={0} max={0.5} step={0.05} value={e.uncertainty ?? 0} onChange={(x) => setEdge(e.id, { uncertainty: Number(x.target.value) || undefined }, 'u')} /></label>
                    <label>{t('note')}<input value={e.note[lang]} onChange={(x) => setEdge(e.id, { note: one(x.target.value) }, 'n')} /></label>
                    <button onClick={() => edit({ ...s, edges: s.edges.filter((x) => x.id !== e.id) })}>{t('delEdge')}</button>
                  </div>
                </details>
              ))}
            </>
          )}
        </div>
        </div>
        <div className="stack">
          <CausalGraph scenario={s} states={states} selected={connecting ? from : sel} onSelect={click}
            positions={Object.fromEntries(s.nodes.map((n) => [n.id, [n.x ?? 450, n.y ?? 300]]))}
            onMove={(id, x, y) => edit({ ...s, nodes: s.nodes.map((n) => (n.id === id ? { ...n, x, y } : n)) }, `move:${id}`)} />
          <div className="row">
            <button onClick={check} data-testid="validate">{t('validate')}</button>
            <button className="primary" data-testid="builder-run" onClick={run}>{t('runSim')}</button>
            <button data-testid="builder-save" onClick={save}>{t('saveLocal')}</button>
            {mine.some((m) => m.id === s.id) && <Link className="button" href={`/lab/?s=${s.id}`}>{t('lab')} →</Link>}
          </div>
          <div role="status" data-testid="report">
            {msg && <p>{msg}</p>}
            {report && (report.errors.length ? <ul className="warn">{report.errors.map((x) => <li key={x}>{x}</li>)}</ul> : <p>{t('valid')}</p>)}
            {report?.warnings.map((x) => <p key={x} className="hint">{x}</p>)}
          </div>
          {result && <div data-testid="builder-result"><Chart label={`${t('retention')} (model)`} series={[{ name: t('retention'), values: result, color: '#22D3EE' }]} /></div>}
                </div>
      </div>
    </div>
  );
}
