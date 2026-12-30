'use client';
import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation } from 'd3-force';
import { useEffect, useMemo, useRef, useState, type PointerEvent as PE } from 'react';
import { condition, shortfall, surplus } from '@/engine/engine';
import { depths, descendants } from '@/engine/graph';
import type { Evidence, Scenario } from '@/engine/types';
import { useI18n } from '@/lib/i18n';
import { COLORS, ICONS } from './colors';

export type Layout = 'layered' | 'force' | 'radial';
type Pos = Record<string, [number, number]>;
const WIDE = { W: 900, H: 600 }, TALL = { W: 540, H: 780 };

/** two short lines at most, so long names do not collide */
export function wrapLabel(text: string, max = 17): string[] {
  if (text.length <= max) return [text];
  const words = text.split(' ');
  let first = words.shift()!;
  while (words.length && `${first} ${words[0]}`.length <= max) first += ` ${words.shift()}`;
  return words.length ? [first, words.join(' ')] : [first];
}
function useNarrow() {
  const [narrow, set] = useState(false);
  useEffect(() => {
    const m = window.matchMedia?.('(max-width: 700px)');
    if (!m) return;
    const on = () => set(m.matches);
    on(); m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return narrow;
}

export function layout(s: Scenario, kind: Layout, tall = false): Pos {
  const { W, H } = tall ? TALL : WIDE;
  const d = depths(s), max = Math.max(1, ...d.values());
  const depth = (id: string) => d.get(id) ?? max + 1;
  if (kind === 'force') {
    // deterministic: seeded initial circle, fixed tick count
    const nodes = s.nodes.map((n, i) => ({ id: n.id, x: W / 2 + 200 * Math.cos(i), y: H / 2 + 200 * Math.sin(i) }));
    const links = s.edges.map((e) => ({ source: e.from, target: e.to }));
    const sim = forceSimulation(nodes).force('link', forceLink<(typeof nodes)[number], (typeof links)[number]>(links).id((n) => n.id).distance(tall ? 110 : 130))
      .force('charge', forceManyBody().strength(-600)).force('center', forceCenter(W / 2, H / 2)).force('collide', forceCollide(48)).stop();
    sim.tick(250);
    return Object.fromEntries(nodes.map((n) => [n.id, [Math.max(50, Math.min(W - 50, n.x)), Math.max(40, Math.min(H - 50, n.y))]]));
  }
  const layers = new Map<number, string[]>();
  for (const n of s.nodes) { const k = depth(n.id); layers.set(k, [...(layers.get(k) ?? []), n.id]); }
  const keys = [...layers.keys()].sort((a, b) => a - b), out: Pos = {};
  if (kind === 'layered' && tall) {
    // portrait: depth runs downwards, at most three nodes per row
    const rows = keys.flatMap((k) => { const ids = layers.get(k)!; return Array.from({ length: Math.ceil(ids.length / 3) }, (_, i) => ids.slice(i * 3, i * 3 + 3)); });
    rows.forEach((ids, r) => ids.forEach((id, i) => {
      out[id] = [((i + 0.5) / ids.length) * W + (ids.length === 1 ? 0 : (r % 2 ? 18 : -18)), 40 + (r / Math.max(1, rows.length - 1)) * (H - 100)];
    }));
    return out;
  }
  keys.forEach((k, li) => {
    const ids = layers.get(k)!;
    ids.forEach((id, i) => {
      if (kind === 'radial') {
        const r = k === 0 ? 0 : (li / Math.max(1, keys.length - 1)) * (tall ? 220 : 260), a = (i / ids.length) * Math.PI * 2 + li * 0.7;
        out[id] = [W / 2 + r * (tall ? 1 : 1.4) * Math.cos(a), H / 2 + r * (tall ? 1.4 : 1) * Math.sin(a)];
      } else {
        // wide layers are split into two staggered columns so labels stay readable
        const two = ids.length > 7;
        out[id] = [70 + (li / Math.max(1, keys.length - 1)) * (W - 140) + (two ? (i % 2) * 90 - 45 : 0), ((i + 1) / (ids.length + 1)) * (H - 40)];
      }
    });
  });
  return out;
}

interface Props {
  scenario: Scenario; states: number[]; selected?: string | null; onSelect?: (id: string | null) => void;
  collapsed?: Set<string>; svgRef?: React.Ref<SVGSVGElement>; onExpand?: () => void;
  /** builder: persist positions and draw links */
  positions?: Pos; onMove?: (id: string, x: number, y: number) => void;
}

export default function CausalGraph({ scenario: s, states, selected, onSelect, collapsed, svgRef, onExpand, positions, onMove }: Props) {
  const { t, p } = useI18n();
  const [kind, setKind] = useState<Layout>('layered');
  const [cat, setCat] = useState('all');
  const [ev, setEv] = useState<Evidence>('D');
  const [query, setQuery] = useState('');
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [moved, setMoved] = useState<Pos>({});
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement | null>(null);
  const drag = useRef<{ id: string | null; px: number; py: number; travelled: number } | null>(null);
  const narrow = useNarrow();
  const tall = narrow;
  const { W, H } = tall ? TALL : WIDE;
  const auto = useMemo(() => layout(s, kind, tall), [s, kind, tall]);
  const pos = (id: string): [number, number] => positions?.[id] ?? moved[`${kind}:${tall}:${id}`] ?? auto[id] ?? [W / 2, H / 2];

  // hand-placed (builder) graphs are scaled to fill a portrait screen
  const fit = () => {
    const pts = tall && positions ? Object.values(positions) : [];
    if (!pts.length) return { x: 0, y: 0, k: 1 };
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const k = Math.min(1.8, W / (x1 - x0 + 160), H / (y1 - y0 + 140));
    return { k, x: W / 2 - ((x0 + x1) / 2) * k, y: H / 2 - ((y0 + y1) / 2) * k };
  };
  // refit when the screen or the set of nodes changes, not while dragging
  useEffect(() => { setView(fit()); }, [tall, s.id, s.nodes.length]);

  const hidden = useMemo(() => {
    const h = new Set<string>();
    collapsed?.forEach((c) => descendants(s, c).forEach((d) => h.add(d)));
    s.nodes.forEach((n) => {
      if (n.kind !== 'removed' && ((cat !== 'all' && n.category !== cat) || n.evidence > ev)) h.add(n.id);
    });
    return h;
  }, [s, collapsed, cat, ev]);
  const near = useMemo(() => {
    if (!selected) return null;
    const set = new Set([selected]);
    s.edges.forEach((e) => { if (e.from === selected) set.add(e.to); if (e.to === selected) set.add(e.from); });
    return set;
  }, [s, selected]);
  const q = query.trim().toLowerCase();
  const index = new Map(s.nodes.map((n, i) => [n.id, i]));

  const scale = () => { const r = svg.current!.getBoundingClientRect(); return Math.max(W / r.width, H / r.height); };
  const down = (e: PE, id: string | null) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { id, px: e.clientX, py: e.clientY, travelled: 0 };
  };
  const move = (e: PE) => {
    const d = drag.current;
    if (!d) return;
    const f = scale(), dx = (e.clientX - d.px) * f, dy = (e.clientY - d.py) * f;
    d.px = e.clientX; d.py = e.clientY; d.travelled += Math.abs(dx) + Math.abs(dy);
    if (d.id === null) setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    else if (d.travelled > 4) {
      const [x, y] = pos(d.id), nx = x + dx / view.k, ny = y + dy / view.k;
      if (onMove) onMove(d.id, nx, ny); else setMoved((m) => ({ ...m, [`${kind}:${tall}:${d.id}`]: [nx, ny] }));
    }
  };
  const up = () => {
    const d = drag.current;
    if (d && d.travelled <= 4) onSelect?.(d.id);
    drag.current = null;
  };
  const zoom = (f: number) => setView((v) => {
    const k = Math.max(0.4, Math.min(4, v.k * f)), r = k / v.k;
    return { k, x: W / 2 - (W / 2 - v.x) * r, y: H / 2 - (H / 2 - v.y) * r };
  });
  const cats = [...new Set(s.nodes.map((n) => n.category))];

  return (
    <div ref={box} className="graphbox">
      <div className="toolbar">
        <select aria-label={t('layout')} value={kind} onChange={(e) => setKind(e.target.value as Layout)} disabled={!!positions}>
          {(['layered', 'force', 'radial'] as const).map((k) => <option key={k} value={k}>{t(k)}</option>)}
        </select>
        <select aria-label={t('category')} value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">{t('category')}: {t('all')}</option>
          {cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label={t('minEvidence')} value={ev} onChange={(e) => setEv(e.target.value as Evidence)}>
          <option value="D">{t('evidence')}: A–D</option><option value="C">A–C</option><option value="B">A–B</option><option value="A">A</option>
        </select>
        <input aria-label={t('search')} placeholder={t('search')} value={query} onChange={(e) => setQuery(e.target.value)} />
        <button aria-label={t('zoomIn')} onClick={() => zoom(1.25)}>+</button>
        <button aria-label={t('zoomOut')} onClick={() => zoom(0.8)}>−</button>
        <button onClick={() => { setView(fit()); setMoved({}); }}>{t('fit')}</button>
        {!!collapsed?.size && <button onClick={onExpand}>{t('expand')}</button>}
        <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.())}>{t('fullscreen')}</button>
      </div>
      <svg
        ref={(el) => { svg.current = el; if (typeof svgRef === 'function') svgRef(el); else if (svgRef) (svgRef as React.RefObject<SVGSVGElement | null>).current = el; }}
        viewBox={`0 0 ${W} ${H}`} className={tall ? 'graph tall' : 'graph'} role="group" aria-label={t('graph')}
        onPointerDown={(e) => down(e, null)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => (drag.current = null)}
        onWheel={(e) => zoom(e.deltaY < 0 ? 1.1 : 0.9)}
      >
        <defs>
          <marker id="arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#94A3B8" /></marker>
        </defs>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {s.edges.map((e) => {
            if (hidden.has(e.from) || hidden.has(e.to) || !index.has(e.from) || !index.has(e.to)) return null;
            const a = pos(e.from), b = pos(e.to), src = s.nodes[index.get(e.from)!], x = states[index.get(e.from)!] ?? src.base;
            const active = shortfall(x, src.base) > 0.05 || surplus(x, src.base) > 0.05;
            const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
            const bend = 16, mx = (a[0] + b[0]) / 2 - (dy / len) * bend, my = (a[1] + b[1]) / 2 + (dx / len) * bend;
            const end: [number, number] = [b[0] - (dx / len) * 19, b[1] - (dy / len) * 19];
            const path = `M${a[0]} ${a[1]} Q${mx} ${my} ${end[0]} ${end[1]}`;
            const lit = !near || e.from === selected || e.to === selected;
            const color = e.sign < 0 ? '#8B5CF6' : active ? '#22D3EE' : '#475569';
            return (
              <g key={e.id} opacity={lit ? 0.85 : 0.1}>
                <path d={path} fill="none" stroke={color} strokeWidth={0.8 + e.weight * 2.2} strokeDasharray={e.sign < 0 ? '7 5' : e.evidence === 'D' ? '2 4' : undefined} markerEnd="url(#arr)" />
                {active && lit && <circle className="particle" r="2.5" fill="#F8FAFC"><animateMotion dur={`${1.6 + e.delay * 0.25}s`} repeatCount="indefinite" path={path} /></circle>}
              </g>
            );
          })}
          {s.nodes.map((n, i) => {
            if (hidden.has(n.id)) return null;
            const [x, y] = pos(n.id), c = condition(n, states[i] ?? n.base);
            const match = q && p(n.name).toLowerCase().includes(q);
            const dim = (near && !near.has(n.id)) || (q && !match);
            return (
              <g key={n.id} transform={`translate(${x} ${y})`} opacity={dim ? 0.2 : 1} className="gnode" tabIndex={0} role="button"
                data-node={n.id} aria-label={`${p(n.name)}: ${t(c)}`} aria-pressed={selected === n.id}
                onPointerDown={(e) => down(e, n.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.(n.id); } }}>
                {(selected === n.id || match) && <circle r="23" fill="none" stroke={COLORS.selected} strokeWidth="3" />}
                <circle r="17" fill="#111827" stroke={COLORS[c]} strokeWidth="3" strokeDasharray={c === 'removed' ? '4 3' : c === 'alternative' ? '8 3' : undefined} />
                <circle r={14 * Math.max(0, Math.min(1, states[i] ?? n.base))} fill={COLORS[c]} opacity="0.35" />
                <text textAnchor="middle" dy="4" fontSize="12" fill="#F8FAFC">{ICONS[c]}</text>
                <text textAnchor="middle" y="33" fontSize={tall ? 15 : 12} fill="#F8FAFC" stroke="#080C16" strokeWidth="3" paintOrder="stroke">
                  {wrapLabel(p(n.name)).map((line, j) => <tspan key={j} x="0" dy={j ? (tall ? 16 : 13) : 0}>{line}</tspan>)}
                </text>
                <text x="19" y="-12" fontSize="9" fill="#94A3B8">{n.evidence}</text>
              </g>
            );
          })}
        </g>
      </svg>
      <ul className="legend">
        {(['removed', 'strong', 'moderate', 'stable', 'alternative'] as const).map((c) => <li key={c}><span style={{ color: COLORS[c] }}>{ICONS[c]}</span> {t(c)}</li>)}
        <li>┈ {t('negative')}</li>
      </ul>
    </div>
  );
}
