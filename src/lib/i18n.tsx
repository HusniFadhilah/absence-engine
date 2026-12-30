'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { L, Lang } from '@/engine/types';

const D = {
  home: ['Home', 'Beranda'], explore: ['Scenarios', 'Skenario'], lab: ['Laboratory', 'Laboratorium'], worlds: ['Parallel Worlds', 'Dunia Paralel'],
  reconstruct: ['Reconstruct', 'Rekonstruksi'], builder: ['Builder', 'Penyusun'], saved: ['Saved', 'Tersimpan'], method: ['Methodology', 'Metodologi'], about: ['About', 'Tentang'],
  headline: ['What if something never existed?', 'Bagaimana jika sesuatu tidak pernah ada?'],
  sub: ['Remove one piece of reality. Explore how everything else might change.', 'Hapus satu bagian realitas. Jelajahi bagaimana yang lain mungkin berubah.'],
  launch: ['Launch an Experiment', 'Mulai Eksperimen'], exploreBtn: ['Explore Scenarios', 'Jelajahi Skenario'],
  tapObject: ['Drag to rotate. Tap a label to choose what to remove.', 'Geser untuk memutar. Ketuk label untuk memilih yang dihapus.'],
  daily: ['Today’s experiment', 'Eksperimen hari ini'],
  search: ['Search', 'Cari'], all: ['All', 'Semua'], technology: ['Technology', 'Teknologi'], mathematics: ['Mathematics & Science', 'Matematika & Sains'],
  earth: ['Earth & Space', 'Bumi & Antariksa'], biology: ['Biology & Nature', 'Biologi & Alam'], civilization: ['Civilization', 'Peradaban'], custom: ['Custom', 'Buatan sendiri'],
  modelled: ['Simulation ready', 'Siap disimulasikan'], notModelled: ['Not modelled yet', 'Belum dimodelkan'], draft: ['Draft it in the builder', 'Susun di penyusun'],
  notModelledNote: ['This entry is a definition only. There is no simulation behind it.', 'Entri ini hanya definisi. Belum ada simulasi di baliknya.'],
  removes: ['What is removed', 'Yang dihapus'], phenomenon: ['a physical phenomenon or requirement', 'fenomena atau kebutuhan fisik'], knowledge: ['human knowledge of something', 'pengetahuan manusia tentang sesuatu'],
  invention: ['a human invention or practice', 'temuan atau praktik manusia'], institution: ['a social institution', 'institusi sosial'], organism: ['a group of organisms', 'sekelompok organisme'],
  assumptions: ['Assumptions', 'Asumsi'], limitations: ['Limitations', 'Keterbatasan'], evidence: ['Evidence', 'Bukti'], references: ['References', 'Referensi'], related: ['Related scenarios', 'Skenario terkait'],
  absence: ['Kind of absence', 'Jenis ketiadaan'], never: ['Never existed', 'Tidak pernah ada'], neverI: ['Never invented', 'Tidak pernah ditemukan'], neverK: ['Never discovered', 'Tidak pernah diketahui'],
  sudden: ['Suddenly disappeared', 'Lenyap tiba-tiba'], gradual: ['Gradually disappeared', 'Lenyap perlahan'], inaccessible: ['Became inaccessible', 'Tidak dapat diakses'], replaced: ['Replaced by alternative', 'Digantikan alternatif'],
  historicalNote: ['Alternative-history experiment: stages are conceptual, not dates.', 'Eksperimen sejarah alternatif: tahapnya konseptual, bukan tanggal.'],
  temporalNote: ['Removal experiment: stage names are illustrative, not predicted timings.', 'Eksperimen penghapusan: nama tahap bersifat ilustratif, bukan ramalan waktu.'],
  world: ['3D world', 'Dunia 3D'], graph: ['Causal graph', 'Graf kausal'], charts: ['Indicators', 'Indikator'],
  play: ['Play', 'Putar'], pause: ['Pause', 'Jeda'], stepF: ['Step', 'Langkah'], stepB: ['Back', 'Mundur'], reset: ['Reset', 'Ulang'], speed: ['Speed', 'Kecepatan'],
  prevStage: ['Previous stage', 'Tahap sebelumnya'], nextStage: ['Next stage', 'Tahap berikutnya'], timeline: ['Timeline', 'Linimasa'], events: ['Jump to event', 'Lompat ke peristiwa'],
  eventHit: ['strongly affected', 'terdampak kuat'],
  inspector: ['Inspector', 'Inspektor'], params: ['Parameters', 'Parameter'], uncertainty: ['Uncertainty', 'Ketidakpastian'], exportT: ['Export', 'Ekspor'], info: ['Assumptions', 'Asumsi'],
  pick: ['Select a node to see why it changed.', 'Pilih simpul untuk melihat mengapa ia berubah.'],
  condition: ['Modelled condition', 'Kondisi model'], baseline: ['Baseline', 'Baseline'], dependsOn: ['Depends on', 'Bergantung pada'], downstream: ['Downstream', 'Dampak ke hilir'], alternatives: ['Alternative mechanisms', 'Mekanisme alternatif'],
  why: ['Why it changed', 'Mengapa berubah'], noChange: ['No incoming effect at this step.', 'Belum ada pengaruh masuk pada langkah ini.'], lossW: ['lowers it', 'menurunkan'], gainW: ['raises it', 'menaikkan'],
  band: ['Simulated 10–90 % range at final step', 'Rentang simulasi 10–90 % di langkah akhir'], collapse: ['Collapse downstream', 'Ciutkan hilir'], expand: ['Expand all', 'Buka semua'],
  removed: ['Removed', 'Dihapus'], strong: ['Strongly affected', 'Terdampak kuat'], moderate: ['Moderately affected', 'Terdampak sedang'], stable: ['Stable', 'Stabil'], adapting: ['Adapting', 'Beradaptasi'], alternative: ['Alternative / speculative', 'Alternatif / spekulatif'], selected: ['Selected', 'Dipilih'],
  layout: ['Layout', 'Tata letak'], layered: ['Layered', 'Berlapis'], force: ['Force', 'Gaya'], radial: ['Radial', 'Radial'], category: ['Category', 'Kategori'], minEvidence: ['Evidence', 'Bukti'], fullscreen: ['Full screen', 'Layar penuh'], zoomIn: ['Zoom in', 'Perbesar'], zoomOut: ['Zoom out', 'Perkecil'], fit: ['Fit', 'Pas'],
  retention: ['Retained function', 'Fungsi tersisa'], disruption: ['Disruption', 'Gangguan'], adaptationM: ['Substitute uptake', 'Serapan pengganti'], recovery: ['Recovery from low point', 'Pemulihan dari titik terendah'], strongCount: ['Strongly affected systems', 'Sistem terdampak kuat'], resilience: ['Resilience indicator', 'Indikator ketahanan'],
  modelDerived: ['Model-derived indicators on a 0–100 scale. Not measurements or forecasts.', 'Indikator turunan model pada skala 0–100. Bukan pengukuran atau ramalan.'],
  preset: ['Assumption set', 'Set asumsi'], conservative: ['Conservative', 'Konservatif'], baselineP: ['Baseline', 'Dasar'], strongP: ['Stronger dependencies', 'Dependensi lebih kuat'], highAdaptation: ['High adaptation', 'Adaptasi tinggi'], lowAdaptation: ['Low adaptation', 'Adaptasi rendah'],
  weightScale: ['Dependency strength ×', 'Kekuatan dependensi ×'], adaptScale: ['Adaptation ×', 'Adaptasi ×'], edgeWeights: ['Individual dependency weights', 'Bobot tiap dependensi'],
  runMC: ['Run Monte Carlo', 'Jalankan Monte Carlo'], running: ['Running…', 'Menghitung…'], seed: ['Seed', 'Seed'], runs: ['Runs', 'Jumlah run'], spread: ['Uncertainty width ×', 'Lebar ketidakpastian ×'],
  mcNote: ['Bands are quantiles of simulated runs with perturbed parameters. They are not empirical confidence intervals.', 'Pita adalah kuantil dari run simulasi dengan parameter yang diacak. Ini bukan interval kepercayaan empiris.'],
  median: ['Median', 'Median'], trajectories: ['sample trajectories', 'contoh lintasan'], sens: ['Sensitivity (each weight ±20 %)', 'Sensitivitas (tiap bobot ±20 %)'],
  kinds: ['Parameter uncertainty: weights and rates are varied. Structural: weak (C, D) links are sometimes dropped. Model, data and historical uncertainty are not quantified here; see Limitations.', 'Ketidakpastian parameter: bobot dan laju divariasikan. Struktural: tautan lemah (C, D) kadang dibuang. Ketidakpastian model, data, dan sejarah tidak dikuantifikasi; lihat Keterbatasan.'],
  save: ['Save experiment', 'Simpan eksperimen'], savedOk: ['Saved on this device.', 'Tersimpan di perangkat ini.'], name: ['Name', 'Nama'],
  json: ['Scenario + settings (JSON)', 'Skenario + pengaturan (JSON)'], csv: ['Indicators (CSV)', 'Indikator (CSV)'], report: ['Report (Markdown)', 'Laporan (Markdown)'], graphSvg: ['Graph (SVG)', 'Graf (SVG)'], graphPng: ['Graph (PNG)', 'Graf (PNG)'], chartPng: ['Chart (PNG)', 'Grafik (PNG)'],
  card: ['Share card', 'Kartu berbagi'], video: ['Portrait video 1080×1920', 'Video potret 1080×1920'], recording: ['Recording…', 'Merekam…'], noVideo: ['This browser cannot record video.', 'Browser ini tidak bisa merekam video.'],
  copyPrompt: ['Copy a prompt for your own AI', 'Salin prompt untuk AI Anda'], copied: ['Copied. Anything an AI adds is not part of the validated model.', 'Tersalin. Tambahan dari AI bukan bagian dari model.'],
  worldA: ['World A · baseline', 'Dunia A · baseline'], worldB: ['World B · absence, no adaptation', 'Dunia B · tanpa adaptasi'], worldC: ['World C · adaptation + your changes', 'Dunia C · adaptasi + perubahan Anda'],
  syncCam: ['Synchronise cameras', 'Sinkronkan kamera'], metric: ['Metric', 'Metrik'], communication: ['Communication', 'Komunikasi'], environment: ['Environmental condition', 'Kondisi lingkungan'], techCap: ['Technological capability', 'Kemampuan teknologi'], access: ['System accessibility', 'Aksesibilitas sistem'], spreadW: ['Model uncertainty (10–90 % width)', 'Ketidakpastian model (lebar 10–90 %)'],
  biggest: ['Where the worlds differ most', 'Perbedaan antardunia terbesar'],
  reconIntro: ['Add substitutes, change links and adaptation, then compare against the original model.', 'Tambah pengganti, ubah tautan dan adaptasi, lalu bandingkan dengan model asli.'],
  addSub: ['Add a substitute', 'Tambah pengganti'], subName: ['Substitute name', 'Nama pengganti'], helps: ['Helps which system', 'Membantu sistem'], strength: ['Strength', 'Kekuatan'], rate: ['Adaptation rate', 'Laju adaptasi'], add: ['Add', 'Tambah'],
  addLink: ['Add a link (redundancy or feedback)', 'Tambah tautan (redundansi atau umpan balik)'], from: ['From', 'Dari'], to: ['To', 'Ke'], effect: ['Effect', 'Pengaruh'], positive: ['Positive', 'Positif'], negative: ['Negative', 'Negatif'],
  yours: ['Your changes', 'Perubahan Anda'], clear: ['Clear all changes', 'Hapus semua perubahan'], original: ['Original', 'Asli'], rebuilt: ['Reconstructed', 'Direkonstruksi'],
  resilienceHow: ['Resilience = (average retained function over all steps + final retained function) ÷ 2. Retained function = 100 × (1 − mean shortfall of dependent systems). Removed and substitute nodes are not counted.', 'Ketahanan = (rata-rata fungsi tersisa di semua langkah + fungsi tersisa akhir) ÷ 2. Fungsi tersisa = 100 × (1 − rata-rata kekurangan sistem bergantung). Simpul yang dihapus dan pengganti tidak dihitung.'],
  newS: ['New scenario', 'Skenario baru'], dup: ['Duplicate', 'Duplikat'], undo: ['Undo', 'Urungkan'], redo: ['Redo', 'Ulangi'], validate: ['Validate', 'Validasi'], runSim: ['Run simulation', 'Jalankan simulasi'], importJ: ['Import JSON', 'Impor JSON'], exportJ: ['Export JSON', 'Ekspor JSON'], saveLocal: ['Save locally', 'Simpan lokal'],
  addNode: ['Add node', 'Tambah simpul'], delNode: ['Delete node', 'Hapus simpul'], connect: ['Connect', 'Hubungkan'], connectHint: ['Tap the source, then the target.', 'Ketuk sumber, lalu target.'], delEdge: ['Delete link', 'Hapus tautan'],
  title: ['Title', 'Judul'], desc: ['Description', 'Deskripsi'], kind: ['Role', 'Peran'], system: ['Dependent system', 'Sistem bergantung'], removedK: ['Removed element', 'Elemen dihapus'], altK: ['Alternative', 'Alternatif'], baseV: ['Baseline state', 'Keadaan baseline'], type: ['Type', 'Tipe'], requires: ['Requires', 'Wajib'], supports: ['Supports', 'Mendukung'], redundant: ['Redundant', 'Redundan'], delay: ['Delay (steps)', 'Jeda (langkah)'], unc: ['Uncertainty ±', 'Ketidakpastian ±'], note: ['Explanation', 'Penjelasan'], links: ['Links', 'Tautan'], refList: ['Supporting references (one per line)', 'Referensi pendukung (satu per baris)'], assumpList: ['Initial assumptions (one per line)', 'Asumsi awal (satu per baris)'],
  valid: ['The graph is valid.', 'Graf valid.'], savedExp: ['Saved experiments', 'Eksperimen tersimpan'], myScen: ['My scenarios', 'Skenario saya'], history: ['Recently explored', 'Riwayat jelajah'], empty: ['Nothing here yet.', 'Belum ada apa pun.'], open: ['Open', 'Buka'], del: ['Delete', 'Hapus'], confirmDel: ['Delete this item from this device?', 'Hapus item ini dari perangkat?'],
  notFound: ['Scenario not found.', 'Skenario tidak ditemukan.'], loading: ['Loading…', 'Memuat…'], noWebgl: ['3D is unavailable on this device. The same states are listed below.', '3D tidak tersedia di perangkat ini. Keadaan yang sama ditampilkan di bawah.'],
  illustrative: ['Illustrative scene driven by model states. Not to scale, not a physical simulation.', 'Adegan ilustratif yang digerakkan keadaan model. Tidak berskala, bukan simulasi fisik.'],
  storageErr: ['Local storage is unavailable in this browser.', 'Penyimpanan lokal tidak tersedia di browser ini.'], badFile: ['That file is not a valid scenario.', 'Berkas itu bukan skenario yang valid.'],
  lvlA: ['A · Empirically supported', 'A · Didukung bukti empiris'], lvlB: ['B · Model-based', 'B · Berbasis model'], lvlC: ['C · Plausible inference', 'C · Inferensi masuk akal'], lvlD: ['D · Speculative', 'D · Spekulatif'],
  unverified: ['No checked source — treat as needing verification.', 'Belum ada sumber yang diperiksa — perlu verifikasi.'],
} as const;
export type Key = keyof typeof D;
export const translate = (k: Key, lang: Lang) => D[k][lang === 'en' ? 0 : 1];
export const dictionary = D;

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} });
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>('en');
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem('ae.lang'); } catch {}
    const next: Lang = saved === 'id' || saved === 'en' ? saved : navigator.language?.startsWith('id') ? 'id' : 'en';
    set(next); document.documentElement.lang = next;
  }, []);
  const setLang = (l: Lang) => { set(l); document.documentElement.lang = l; try { localStorage.setItem('ae.lang', l); } catch {} };
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}
export function useI18n() {
  const { lang, setLang } = useContext(Ctx);
  return { lang, setLang, t: (k: Key) => translate(k, lang), p: (x: L) => x[lang] || x.en };
}
