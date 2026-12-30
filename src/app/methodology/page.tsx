'use client';
import { REFS, VERIFIED } from '@/data/refs';
import { useI18n } from '@/lib/i18n';

const TEXT: { h: [string, string]; p: [string, string][]; code?: string }[] = [
  { h: ['What this is', 'Apa ini'], p: [['A tool for reasoning about dependencies. Each scenario is a hand-built causal graph. Running it shows what follows from those assumptions, not what would really happen.', 'Alat untuk bernalar tentang dependensi. Tiap skenario adalah graf kausal susunan tangan. Menjalankannya menunjukkan konsekuensi asumsi tersebut, bukan apa yang sungguh akan terjadi.']] },
  { h: ['State and update rule', 'Keadaan dan aturan pembaruan'], p: [['Every node has a state between 0 and 1, a baseline b and an adjustment rate α. All nodes update together, once per step, reading delayed source values.', 'Tiap simpul punya keadaan 0–1, baseline b, dan laju penyesuaian α. Semua simpul diperbarui serentak tiap langkah, membaca nilai sumber yang tertunda.']],
    code: 'x(t+1) = clip[ x(t) + α · (F(t) − x(t)), 0, 1 ]\nd      = shortfall of a source below its baseline (0–1)\ncore   = b · Π requires(1 − w·d) · (1 − min(1, Σ w·d supports)) · (1 − W·Π d redundant)\nF      = core + min(1, comp)·(b − core) + min(1, demand)·(1 − b)' },
  { h: ['Substitutes and adaptation', 'Pengganti dan adaptasi'], p: [['A negative link means the source suppresses the target, so losing the source creates demand for it. Substitutes rise from a low baseline and feed capacity back. The adaptation multiplier scales that whole process; World B sets it to zero.', 'Tautan negatif berarti sumber menekan target, sehingga hilangnya sumber menimbulkan permintaan. Pengganti naik dari baseline rendah dan memberi kapasitas balik. Pengali adaptasi mengatur seluruh proses; Dunia B menyetelnya ke nol.']] },
  { h: ['Kinds of absence', 'Jenis ketiadaan'], p: [['Never, sudden and replaced set the removed node to zero; gradual lowers it over 12 steps; inaccessible leaves 15 %. Replaced starts substitutes half-developed. A “never existed” run still starts from today’s structure and lets it unravel: it compares equilibria, it does not reconstruct history.', '“Tidak pernah ada”, “tiba-tiba”, dan “digantikan” membuat simpul yang dihapus bernilai nol; “perlahan” menurunkannya dalam 12 langkah; “tak dapat diakses” menyisakan 15 %. “Digantikan” memulai pengganti setengah matang. Run “tidak pernah ada” tetap berangkat dari struktur masa kini lalu membiarkannya terurai: ia membandingkan titik seimbang, bukan merekonstruksi sejarah.']] },
  { h: ['Indicators', 'Indikator'], p: [['Retained function = 100 × (1 − mean shortfall of dependent systems). Disruption = 100 − retained. Substitute uptake = mean rise of substitutes. Recovery = retention now minus its lowest value so far. Resilience = (mean retention over all steps + final retention) ÷ 2. Every system counts equally, which is itself an assumption.', 'Fungsi tersisa = 100 × (1 − rata-rata kekurangan sistem bergantung). Gangguan = 100 − fungsi tersisa. Serapan pengganti = rata-rata kenaikan pengganti. Pemulihan = fungsi sekarang dikurangi titik terendahnya. Ketahanan = (rata-rata fungsi semua langkah + fungsi akhir) ÷ 2. Semua sistem berbobot sama, dan itu pun sebuah asumsi.']] },
  { h: ['Uncertainty', 'Ketidakpastian'], p: [['Monte Carlo draws each weight uniformly within a spread set by its evidence class (A ±10 %, B ±15 %, C ±25 %, D ±40 %), varies rates by ±30 % and drops some C (5 %) and D (25 %) links. The spread is a chosen convention. Bands show the 10th to 90th percentile of simulated runs; they are not confidence intervals. Runs are seeded and repeatable.', 'Monte Carlo mengambil tiap bobot secara seragam dalam rentang menurut kelas bukti (A ±10 %, B ±15 %, C ±25 %, D ±40 %), memvariasikan laju ±30 %, dan membuang sebagian tautan C (5 %) dan D (25 %). Rentang ini konvensi yang dipilih. Pita menunjukkan persentil ke-10 sampai ke-90 dari run; bukan interval kepercayaan. Run memakai seed dan bisa diulang.']] },
  { h: ['Evidence classes', 'Kelas bukti'], p: [['A: supported by research about the real dependency. B: follows from an established model. C: plausible inference. D: speculation. Classes on links are the author’s judgement; most are not individually cited and should be treated as needing verification.', 'A: didukung penelitian tentang dependensi nyata. B: mengikuti model yang mapan. C: inferensi masuk akal. D: spekulasi. Kelas pada tautan adalah penilaian penyusun; sebagian besar tidak disitasi satu per satu dan perlu dianggap belum terverifikasi.']] },
  { h: ['Limits', 'Batas'], p: [['No calibration against data, no sensitivity to geography or population, no new mechanisms that the author did not draw, and no dates. Do not use it for decisions.', 'Tanpa kalibrasi terhadap data, tanpa perbedaan geografi atau populasi, tanpa mekanisme baru di luar yang digambar penyusun, dan tanpa tanggal. Jangan dipakai untuk mengambil keputusan.']] },
];

export default function Page() {
  const { t, lang } = useI18n();
  const i = lang === 'en' ? 0 : 1;
  return (
    <article className="page prose">
      <h1>{t('method')}</h1>
      {TEXT.map((s) => <section key={s.h[0]}><h2>{s.h[i]}</h2>{s.p.map((x) => <p key={x[0]}>{x[i]}</p>)}{s.code && <pre>{s.code}</pre>}</section>)}
      <h2>{t('references')}</h2>
      <p className="hint">{VERIFIED}</p>
      <ul>{Object.values(REFS).map((r) => <li key={r.url}>{r.authors} ({r.year}). <a href={r.url} target="_blank" rel="noreferrer">{r.title}</a>. {r.venue}.</li>)}</ul>
    </article>
  );
}
