import type { EdgeType, Evidence, L, NodeCategory, Scenario, SimEdge, SimNode, Stage } from '@/engine/types';

export const l = (en: string, id: string): L => ({ en, id });
const KIND = { x: 'removed', s: 'system', a: 'alternative' } as const;
const CAT: Record<string, NodeCategory> = { inf: 'infrastructure', com: 'communication', tec: 'technology', eco: 'economy', soc: 'society', kno: 'knowledge', env: 'environment', bio: 'biology' };

/** node("id", "x|s|a", "cat", "A-D", base, alpha, name, desc) */
export function node(id: string, kind: keyof typeof KIND, cat: keyof typeof CAT, evidence: Evidence, base: number, alpha: number, name: L, desc: L): SimNode {
  return { id, kind: KIND[kind], category: CAT[cat], evidence, base, alpha, name, desc };
}
/** link("from","to", weight, "req|sup|red|neg", "A-D", delay, note). "neg" = the source suppresses the target. */
export function link(from: string, to: string, weight: number, kind: 'req' | 'sup' | 'red' | 'neg', evidence: Evidence, delay: number, note: L): SimEdge {
  const type: EdgeType = kind === 'req' ? 'requires' : kind === 'red' ? 'redundant' : 'supports';
  return { id: `${from}->${to}`, from, to, weight, sign: kind === 'neg' ? -1 : 1, type, delay, evidence, note };
}
export const temporal: Stage[] = [
  { step: 0, label: l('Initial state', 'Keadaan awal') }, { step: 2, label: l('One hour', 'Satu jam') },
  { step: 5, label: l('One day', 'Satu hari') }, { step: 10, label: l('One week', 'Satu minggu') },
  { step: 18, label: l('One month', 'Satu bulan') }, { step: 30, label: l('One year', 'Satu tahun') },
  { step: 60, label: l('Ten years', 'Sepuluh tahun') },
];
export const historical: Stage[] = [
  { step: 0, label: l('Premise', 'Premis') }, { step: 5, label: l('Stage I · direct dependencies', 'Tahap I · dependensi langsung') },
  { step: 15, label: l('Stage II · cascades', 'Tahap II · efek berantai') }, { step: 30, label: l('Stage III · substitutes mature', 'Tahap III · pengganti matang') },
  { step: 60, label: l('Stage IV · settled model', 'Tahap IV · model mendatar') },
];
export const geological: Stage[] = [
  { step: 0, label: l('Premise', 'Premis') }, { step: 5, label: l('Days · tides', 'Hari · pasang surut') },
  { step: 15, label: l('Millennia · coasts and life', 'Milenium · pesisir dan kehidupan') },
  { step: 30, label: l('Millions of years · spin axis', 'Jutaan tahun · sumbu rotasi') },
  { step: 60, label: l('Deep time · biosphere', 'Waktu geologis · biosfer') },
];
const commonLimits = [
  l('Weights, delays and rates are model choices, not measurements.', 'Bobot, jeda, dan laju adalah pilihan model, bukan hasil pengukuran.'),
  l('Indicators are relative to this model’s baseline and are not forecasts.', 'Indikator bersifat relatif terhadap baseline model ini dan bukan ramalan.'),
];
export function scenario(s: Omit<Scenario, 'id'>): Scenario {
  return { ...s, id: s.slug, limitations: [...s.limitations, ...commonLimits] };
}
