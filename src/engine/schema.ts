import { z } from 'zod';
import { adjacency, feedbackLoops } from './graph';
import type { Scenario } from './types';

const text = z.object({ en: z.string().max(2000), id: z.string().max(2000) });
const evidence = z.enum(['A', 'B', 'C', 'D']);
const ident = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
export const nodeSchema = z.object({
  id: ident, name: text, desc: text,
  kind: z.enum(['system', 'removed', 'alternative']),
  category: z.enum(['infrastructure', 'communication', 'technology', 'economy', 'society', 'knowledge', 'environment', 'biology']),
  evidence, base: z.number().gt(0).max(1), alpha: z.number().min(0).max(1),
  x: z.number().finite().optional(), y: z.number().finite().optional(),
});
export const edgeSchema = z.object({
  id: z.string().min(1).max(140), from: ident, to: ident,
  weight: z.number().min(0).max(1), sign: z.union([z.literal(1), z.literal(-1)]),
  type: z.enum(['requires', 'supports', 'redundant']),
  delay: z.number().int().min(0).max(20), evidence, note: text,
  uncertainty: z.number().min(0).max(1).optional(),
});
export const scenarioSchema = z.object({
  id: ident, slug: ident, title: text, question: text, description: text,
  category: z.enum(['technology', 'mathematics', 'earth', 'biology', 'civilization', 'custom']),
  target: z.enum(['phenomenon', 'knowledge', 'invention', 'institution', 'organism']),
  removal: text,
  modes: z.array(z.enum(['never', 'sudden', 'gradual', 'inaccessible', 'replaced'])).min(1),
  scene: z.enum(['network', 'moon', 'city', 'ecosystem', 'math', 'ancient', 'sleep']),
  stages: z.array(z.object({ step: z.number().int().min(0).max(200), label: text })),
  assumptions: z.array(text), limitations: z.array(text),
  claims: z.array(z.object({ level: evidence, text, ref: z.string().optional() })),
  nodes: z.array(nodeSchema).min(1).max(80), edges: z.array(edgeSchema).max(200),
  custom: z.boolean().optional(), references: z.array(z.string().max(500)).max(50).optional(),
});

export interface Validation { ok: boolean; errors: string[]; warnings: string[]; scenario?: Scenario }
export function validateScenario(input: unknown): Validation {
  const parsed = scenarioSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join('.') || 'root'}: ${i.message}`), warnings: [] };
  const s = parsed.data as Scenario;
  const errors: string[] = [], warnings: string[] = [];
  const ids = new Set<string>(), edgeIds = new Set<string>(), pairs = new Set<string>();
  for (const n of s.nodes) { if (ids.has(n.id)) errors.push(`Duplicate node id: ${n.id}`); ids.add(n.id); }
  for (const e of s.edges) {
    if (edgeIds.has(e.id)) errors.push(`Duplicate edge id: ${e.id}`);
    edgeIds.add(e.id);
    if (!ids.has(e.from) || !ids.has(e.to)) errors.push(`Invalid reference in ${e.id}: ${e.from} → ${e.to}`);
    if (e.from === e.to) errors.push(`Unsupported self-dependency: ${e.from}`);
    const pair = `${e.from}>${e.to}`;
    if (pairs.has(pair)) errors.push(`Duplicate dependency: ${pair}`);
    pairs.add(pair);
    if (s.nodes.find((n) => n.id === e.to)?.kind === 'removed') errors.push(`A removed node cannot receive dependencies: ${pair}`);
  }
  if (!s.nodes.some((n) => n.kind === 'removed')) errors.push('At least one node must be marked as removed');
  if (!errors.length) {
    const out = adjacency(s), inc = adjacency(s, true);
    for (const n of s.nodes) if (!out.get(n.id)!.length && !inc.get(n.id)!.length) warnings.push(`Disconnected node: ${n.id}`);
    const loops = feedbackLoops(s).length;
    if (loops) warnings.push(`${loops} feedback loop(s): handled by synchronous bounded updates`);
  }
  return { ok: errors.length === 0, errors, warnings, scenario: errors.length ? undefined : s };
}
