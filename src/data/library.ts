import { internet, smartphones, electricity } from './tech';
import { moon, bees, sleep } from './nature';
import { writing, money, agriculture, zero } from './civ';
import { l } from './dsl';
import type { L, Scenario, ScenarioCategory } from '@/engine/types';

/** Fully modelled, in the release-priority order. */
export const FLAGSHIPS: Scenario[] = [internet, writing, moon, electricity, zero, bees, money, agriculture, smartphones, sleep];
export const getScenario = (slug: string) => FLAGSHIPS.find((s) => s.slug === slug);

export interface Entry { n: number; slug: string; title: L; category: ScenarioCategory; removes: 'phenomenon' | 'knowledge' | 'invention' | 'institution' | 'organism' }
const R = { P: 'phenomenon', K: 'knowledge', I: 'invention', S: 'institution', O: 'organism' } as const;
// slug | English | Indonesian | what is removed
const RAW: [ScenarioCategory, string][] = [
  ['technology', 'internet|Internet|Internet|I;smartphones|Smartphones|Ponsel pintar|I;computers|Computers|Komputer|I;electricity|Electricity|Listrik|K;gps|GPS|GPS|I;satellites|Satellites|Satelit|I;printing-press|Printing press|Mesin cetak|I;refrigerators|Refrigerators|Lemari pendingin|I;batteries|Batteries|Baterai|I;ai|Artificial intelligence|Kecerdasan buatan|I'],
  ['mathematics', 'zero|Zero as a number|Nol sebagai bilangan|K;algebra|Algebra|Aljabar|K;calculus|Calculus|Kalkulus|K;statistics|Statistical inference|Inferensi statistik|K;germ-theory|Modern germ theory|Teori kuman modern|K;scientific-method|Scientific method|Metode ilmiah|K;measurement|Standardized measurement|Satuan ukur baku|S;positional-numbers|Positional number systems|Sistem bilangan posisional|K;chemistry|Modern chemistry|Kimia modern|K;recorded-science|Recorded scientific knowledge|Pengetahuan ilmiah tercatat|K'],
  ['earth', 'moon|The Moon|Bulan|P;magnetic-field|Earth’s magnetic field|Medan magnet Bumi|P;axial-tilt|Earth’s axial tilt|Kemiringan sumbu Bumi|P;ice-sheets|Polar ice sheets|Lapisan es kutub|P;ocean-currents|Ocean currents|Arus laut|P;plate-tectonics|Plate tectonics|Tektonik lempeng|P;atmosphere|Earth’s atmosphere|Atmosfer Bumi|P;oceans|Earth’s oceans|Samudra Bumi|P;seasons|Seasons|Musim|P;solar-radiation|Solar radiation|Radiasi Matahari|P'],
  ['biology', 'bees|Bees|Lebah|O;trees|Trees|Pohon|O;fungi|Fungi|Jamur|O;coral-reefs|Coral reefs|Terumbu karang|O;pollination|Biological pollination|Penyerbukan hayati|P;photosynthesizers|Photosynthetic organisms|Organisme fotosintetik|O;soil-microbes|Soil microorganisms|Mikroorganisme tanah|O;sleep|Human sleep requirement|Kebutuhan tidur manusia|P;birds|Birds|Burung|O;decomposers|Decomposers|Pengurai|O'],
  ['civilization', 'money|Money|Uang|S;writing|Writing|Tulisan|I;agriculture|Agriculture|Pertanian|I;clocks|Standardized clocks|Jam baku|S;schools|Schools|Sekolah|S;cities|Cities|Kota|S;borders|Political borders|Perbatasan negara|S;trade-networks|Trade networks|Jaringan dagang|S;libraries|Libraries|Perpustakaan|S;mass-communication|Mass communication|Komunikasi massa|S'],
];
export const LIBRARY: Entry[] = RAW.flatMap(([category, rows]) => rows.split(';').map((r) => ({ category, r })))
  .map(({ category, r }, i) => {
    const [slug, en, id, t] = r.split('|');
    return { n: i + 1, slug, title: l(en, id), category, removes: R[t as keyof typeof R] };
  });

/** A starting skeleton for the builder. Deliberately minimal: it is not a research model. */
export function skeleton(title: L, id: string): Scenario {
  return {
    id, slug: id, custom: true, category: 'custom', target: 'invention', scene: 'network', title,
    question: l(`What if ${title.en} never existed?`, `Bagaimana jika ${title.id} tidak pernah ada?`),
    description: l('A user-defined experiment.', 'Eksperimen buatan pengguna.'),
    removal: l('Defined by the author.', 'Ditentukan oleh pembuat.'),
    modes: ['never', 'sudden', 'gradual', 'inaccessible', 'replaced'], stages: [],
    assumptions: [], limitations: [l('User-authored and not reviewed.', 'Dibuat pengguna dan belum ditinjau.')], claims: [], references: [],
    nodes: [
      { id: 'removed', kind: 'removed', category: 'technology', evidence: 'D', base: 1, alpha: 1, name: title, desc: l('The removed element.', 'Elemen yang dihapus.'), x: 80, y: 180 },
      { id: 'dependent', kind: 'system', category: 'society', evidence: 'D', base: 0.9, alpha: 0.25, name: l('Dependent system', 'Sistem bergantung'), desc: l('Edit me.', 'Ubah saya.'), x: 320, y: 120 },
      { id: 'substitute', kind: 'alternative', category: 'technology', evidence: 'D', base: 0.2, alpha: 0.1, name: l('Substitute', 'Pengganti'), desc: l('Edit me.', 'Ubah saya.'), x: 320, y: 280 },
    ],
    edges: [
      { id: 'removed->dependent', from: 'removed', to: 'dependent', weight: 0.8, sign: 1, type: 'requires', delay: 0, evidence: 'D', note: l('Direct dependency.', 'Dependensi langsung.') },
      { id: 'dependent->substitute', from: 'dependent', to: 'substitute', weight: 0.7, sign: -1, type: 'supports', delay: 1, evidence: 'D', note: l('Unmet demand.', 'Permintaan tak terpenuhi.') },
      { id: 'substitute->dependent', from: 'substitute', to: 'dependent', weight: 0.5, sign: 1, type: 'supports', delay: 0, evidence: 'D', note: l('Partial replacement.', 'Penggantian sebagian.') },
    ],
  };
}
