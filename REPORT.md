# Laporan — The Absence Engine

## Yang sudah jadi
* 10 rute, tampilan desktop dan ponsel, bahasa Inggris dan Indonesia.
* Mesin simulasi deterministik (umpan balik, jeda, redundansi, pengganti, adaptasi) dengan 5 jenis ketiadaan.
* 10 skenario unggulan dengan model kausal masing-masing; pustaka 50 entri. 40 entri sisanya ditandai "belum dimodelkan" dan tidak bisa dijalankan.
* Graf kausal (zoom, geser, pindah node, cari, filter, 3 tata letak, ciutkan, layar penuh), timeline, perbandingan, dunia paralel, Reconstruct Reality.
* Adegan 3D prosedural, dengan tampilan daftar bila WebGL tidak tersedia.
* Penyusun skenario (tambah/hapus, sambung, undo/redo, validasi, impor/ekspor JSON).
* Monte Carlo berbiji di Web Worker dan analisis sensitivitas.
* Simpan lokal; ekspor JSON, CSV, Markdown, SVG, PNG, kartu media sosial, video 1080×1920.

## Hasil tes yang benar-benar dijalankan (31 Desember 2026)
| Pemeriksaan | Hasil |
| --- | --- |
| `tsc --noEmit` | bersih |
| `next build` | berhasil, 62 halaman statis dihasilkan |
| Vitest (mesin) | 38 lulus, 1 dilewati |
| Playwright (Chromium: Desktop Chrome 1280×720 dan Pixel 7) | 14 lulus (7 skenario × 2 ukuran) |

Tes yang dilewati: "adaptasi tidak menurunkan fungsi" untuk skenario tidur. Di model itu aktivitas malam baru memang membebani sistem, dan ada tes terpisah untuk perilaku tersebut.

**Belum diuji:** Safari, Firefox, ponsel fisik, pembaca layar, audit kontras, performa di perangkat lemah, mode kurangi-gerak, layar penuh graf, dan seret node dengan sentuhan.

## Perbedaan dari permintaan
* Graf dan grafik dibuat dengan SVG sendiri, bukan React Flow atau Recharts. Framer Motion, Supabase, dan komponen LOD Drei tidak dipakai.
* Tes antarmuka dikerjakan sebagai tes browser Playwright, bukan React Testing Library.
* AI opsional hanya berupa tombol "salin prompt"; belum ada sambungan ke LLM.
* Pesan galat validasi penyusun hanya berbahasa Inggris; skenario buatan pengguna satu bahasa.
* Ketidakpastian yang dihitung hanya parameter dan sebagian struktur. Jenis lain dijelaskan dengan kata-kata.
* Kelas bukti pada node dan hubungan adalah penilaian penulis; referensi mendukung klaim tertentu, bukan angka bobot.
* "Temuan dependensi tak terduga" dan personalisasi selain riwayat belum ada.

## Sisa pekerjaan
Memodelkan 40 entri pustaka, meninjau bobot bersama ahli bidang, menguji di browser dan perangkat lain, audit aksesibilitas, dan sambungan LLM bila diinginkan.

## Menambah skenario
Lihat `docs/SCENARIO_GUIDE.md`.
