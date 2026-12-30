import type { Scenario } from './types';

export function adjacency(s: Pick<Scenario, 'nodes' | 'edges'>, reverse = false) {
  const m = new Map<string, string[]>(s.nodes.map((n) => [n.id, []]));
  for (const e of s.edges) m.get(reverse ? e.to : e.from)?.push(reverse ? e.from : e.to);
  return m;
}
/** shortest hop distance from the removed node(s); unreachable nodes are absent */
export function depths(s: Pick<Scenario, 'nodes' | 'edges'>): Map<string, number> {
  const adj = adjacency(s);
  const d = new Map<string, number>(s.nodes.filter((n) => n.kind === 'removed').map((n) => [n.id, 0]));
  const queue = [...d.keys()];
  while (queue.length) {
    const u = queue.shift()!;
    for (const v of adj.get(u) ?? []) if (!d.has(v)) { d.set(v, d.get(u)! + 1); queue.push(v); }
  }
  return d;
}
export function descendants(s: Pick<Scenario, 'nodes' | 'edges'>, id: string): Set<string> {
  const adj = adjacency(s), seen = new Set<string>(), stack = [id];
  while (stack.length) for (const v of adj.get(stack.pop()!) ?? []) if (v !== id && !seen.has(v)) { seen.add(v); stack.push(v); }
  return seen;
}
/** elementary cycles (feedback loops), each reported once; bounded for safety */
export function feedbackLoops(s: Pick<Scenario, 'nodes' | 'edges'>, limit = 50): string[][] {
  const adj = adjacency(s), order = new Map(s.nodes.map((n, i) => [n.id, i])), loops: string[][] = [];
  let budget = 20000;
  const walk = (start: string, u: string, path: string[]) => {
    for (const v of adj.get(u) ?? []) {
      if (loops.length >= limit || budget-- <= 0) return;
      if (v === start) loops.push([...path]);
      else if (order.get(v)! > order.get(start)! && !path.includes(v) && path.length < 8) walk(start, v, [...path, v]);
    }
  };
  for (const n of s.nodes) walk(n.id, n.id, [n.id]);
  return loops;
}
