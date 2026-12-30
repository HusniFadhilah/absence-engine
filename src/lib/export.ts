import { resilience } from '@/engine/engine';
import type { L, Lang, Run, Scenario } from '@/engine/types';
import { REFS } from '@/data/refs';
import type { Config } from './config';

export function download(name: string, data: Blob | string, type = 'text/plain') {
  const url = URL.createObjectURL(typeof data === 'string' ? new Blob([data], { type }) : data);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const csvCell = (v: string | number) => {
  let s = String(v);
  if (typeof v === 'string' && /^[=+\-@]/.test(s)) s = `'${s}`; // no spreadsheet formula injection
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCSV(s: Scenario, run: Run, lang: Lang) {
  const head = ['step', 'retention', 'disruption', 'substitute_uptake', 'recovery', ...s.nodes.map((n) => n.name[lang])];
  const rows = run.states.map((x, t) => {
    const m = run.metrics[t];
    return [t, +m.retention.toFixed(3), +m.disruption.toFixed(3), +m.adaptation.toFixed(3), +m.recovery.toFixed(3), ...x.map((v) => +v.toFixed(4))];
  });
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}
export const DISCLAIMER: L = {
  en: 'Model-derived counterfactual. Not a forecast or established fact.',
  id: 'Kontrafaktual turunan model. Bukan ramalan atau fakta yang mapan.',
};
export function report(s: Scenario, config: Config, run: Run, lang: Lang) {
  const p = (x: L) => x[lang], m = run.metrics.at(-1)!, id = lang === 'id';
  return [
    `# The Absence Engine — ${p(s.title)}`, `**${p(s.question)}**`, `> ${p(DISCLAIMER)}`,
    `## ${id ? 'Pengaturan' : 'Settings'}`, `mode=${config.params.mode}, strength×${config.params.weightScale}, adaptation×${config.params.adaptation}, seed=${config.params.seed}, steps=${config.params.steps}`,
    `## ${id ? 'Indikator akhir (turunan model, 0–100)' : 'Final indicators (model-derived, 0–100)'}`,
    `- ${id ? 'Fungsi tersisa' : 'Retained function'}: ${m.retention.toFixed(1)}\n- ${id ? 'Serapan pengganti' : 'Substitute uptake'}: ${m.adaptation.toFixed(1)}\n- ${id ? 'Ketahanan' : 'Resilience'}: ${resilience(run).toFixed(1)}`,
    `## ${id ? 'Sistem' : 'Systems'}`,
    s.nodes.map((n, i) => `- ${p(n.name)} [${n.evidence}]: ${run.states.at(-1)![i].toFixed(2)} (baseline ${n.base})`).join('\n'),
    `## ${id ? 'Asumsi' : 'Assumptions'}`, [p(s.removal), ...s.assumptions.map(p)].map((x) => `- ${x}`).join('\n'),
    `## ${id ? 'Klaim dan bukti' : 'Claims and evidence'}`,
    s.claims.map((c) => { const r = c.ref ? REFS[c.ref] : undefined; return `- [${c.level}] ${p(c.text)}${r ? ` — ${r.authors} (${r.year}). ${r.title}. ${r.url}` : ''}`; }).join('\n') || '-',
    `## ${id ? 'Keterbatasan' : 'Limitations'}`, s.limitations.map((x) => `- ${p(x)}`).join('\n'),
  ].join('\n\n') + '\n';
}
export function aiPrompt(s: Scenario, config: Config, run: Run, lang: Lang) {
  const intro = lang === 'id'
    ? 'Jelaskan hasil model di bawah. Jangan mengubah angka, jangan menambah sitasi yang tidak bisa diverifikasi, dan tandai tambahan Anda sebagai spekulasi.'
    : 'Explain the model result below. Do not change the numbers, do not add unverifiable citations, and label anything you add as speculation.';
  return `${intro}\n\n${report(s, config, run, lang)}`;
}

export const FORMATS = {
  instagram: [1080, 1080], tiktok: [1080, 1920], 'youtube-shorts': [1080, 1920], x: [1200, 675], linkedin: [1200, 627],
} as const;
export type Format = keyof typeof FORMATS;

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, lines = 4) {
  let line = '', n = 0;
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) {
      if (++n === lines) { ctx.fillText(`${line}…`, x, y); return y + lh; }
      ctx.fillText(line, x, y); y += lh; line = word;
    } else line = next;
  }
  ctx.fillText(line, x, y);
  return y + lh;
}
/** draws one frame of a share card: dependency ring plus required disclosures */
export function drawCard(ctx: CanvasRenderingContext2D, w: number, h: number, s: Scenario, run: Run, t: number, lang: Lang) {
  const k = Math.min(w, h) / 1080, pad = 56 * k, x = run.states[t], wide = w > h;
  ctx.fillStyle = '#080C16'; ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  const textW = wide ? w * 0.52 : w - pad * 2;
  ctx.fillStyle = '#22D3EE'; ctx.font = `600 ${26 * k}px Space Grotesk, sans-serif`; ctx.fillText('THE ABSENCE ENGINE', pad, pad);
  ctx.fillStyle = '#F8FAFC'; ctx.font = `700 ${56 * k}px Space Grotesk, sans-serif`;
  let y = wrap(ctx, s.question[lang], pad, pad + 48 * k, textW, 64 * k, 3);
  ctx.font = `500 ${30 * k}px JetBrains Mono, monospace`; ctx.fillStyle = '#34D399';
  ctx.fillText(`${lang === 'id' ? 'Fungsi tersisa (model)' : 'Retained function (model)'}: ${run.metrics[t].retention.toFixed(0)}/100`, pad, y + 6 * k);
  const cx = wide ? w * 0.76 : w / 2, cy = wide ? h / 2 : h > w ? h * 0.49 : h * 0.55, R = wide ? h * 0.33 : h > w ? w * 0.36 : w * 0.23;
  const others = s.nodes.map((n, i) => ({ n, i })).filter((o) => o.n.kind !== 'removed');
  const pos = new Map<string, [number, number]>(s.nodes.filter((n) => n.kind === 'removed').map((n) => [n.id, [cx, cy]]));
  others.forEach((o, j) => { const a = (j / others.length) * Math.PI * 2 - Math.PI / 2; pos.set(o.n.id, [cx + R * Math.cos(a), cy + R * Math.sin(a)]); });
  ctx.lineWidth = 2 * k;
  for (const e of s.edges) {
    const a = pos.get(e.from)!, b = pos.get(e.to)!;
    ctx.strokeStyle = e.sign < 0 ? 'rgba(139,92,246,.45)' : 'rgba(148,163,184,.25)';
    ctx.setLineDash(e.sign < 0 ? [8 * k, 8 * k] : []);
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
  }
  ctx.setLineDash([]);
  s.nodes.forEach((n, i) => {
    const [nx, ny] = pos.get(n.id)!, d = (n.base - x[i]) / n.base;
    ctx.fillStyle = n.kind === 'removed' ? '#64748B' : n.kind === 'alternative' ? '#8B5CF6' : d > 0.4 ? '#F87171' : d > 0.15 ? '#FBBF24' : '#34D399';
    ctx.beginPath(); ctx.arc(nx, ny, (n.kind === 'removed' ? 34 : n.kind === 'alternative' ? 8 + 16 * Math.max(0, x[i] - n.base) : 10 + 10 * x[i]) * k, 0, 7); ctx.fill();
  });
  const fy = h - (wide ? 150 : 230) * k;
  ctx.fillStyle = '#F8FAFC'; ctx.font = `600 ${22 * k}px Inter, sans-serif`;
  const levels = [...new Set(s.claims.map((c) => c.level))].sort().join(', ') || 'D';
  ctx.fillText(`${lang === 'id' ? 'Klasifikasi bukti klaim' : 'Claim evidence classes'}: ${levels}`, pad, fy);
  ctx.fillStyle = '#94A3B8'; ctx.font = `400 ${21 * k}px Inter, sans-serif`;
  let yy = wrap(ctx, `${lang === 'id' ? 'Asumsi' : 'Assumption'}: ${(s.assumptions[0] ?? s.removal)[lang]}`, pad, fy + 32 * k, textW, 28 * k, 2);
  yy = wrap(ctx, `${lang === 'id' ? 'Keterbatasan' : 'Limitation'}: ${s.limitations.at(-1)![lang]}`, pad, yy, textW, 28 * k, 2);
  ctx.fillStyle = '#FBBF24'; wrap(ctx, DISCLAIMER[lang], pad, yy + 6 * k, textW, 28 * k, 2);
}
export function cardPNG(s: Scenario, run: Run, t: number, lang: Lang, format: Format) {
  const [w, h] = FORMATS[format], c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  drawCard(c.getContext('2d')!, w, h, s, run, t, lang);
  c.toBlob((b) => b && download(`absence-${s.slug}-${format}.png`, b));
}
export async function portraitVideo(s: Scenario, run: Run, lang: Lang): Promise<boolean> {
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 });
  if (typeof MediaRecorder === 'undefined' || !c.captureStream) return false;
  const ctx = c.getContext('2d')!;
  const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) return false;
  drawCard(ctx, 1080, 1920, s, run, 0, lang);
  const rec = new MediaRecorder(c.captureStream(30), { mimeType: type }), chunks: Blob[] = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  const done = new Promise<void>((r) => (rec.onstop = () => r()));
  rec.start();
  for (let t = 0; t < run.states.length; t++) { drawCard(ctx, 1080, 1920, s, run, t, lang); await new Promise((r) => setTimeout(r, 100)); }
  await new Promise((r) => setTimeout(r, 1200));
  rec.stop(); await done;
  download(`absence-${s.slug}-portrait.${type.includes('mp4') ? 'mp4' : 'webm'}`, new Blob(chunks, { type }));
  return true;
}
export function svgExport(svg: SVGSVGElement, name: string, as: 'svg' | 'png') {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const box = svg.viewBox.baseVal;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(box.width)); clone.setAttribute('height', String(box.height));
  clone.setAttribute('font-family', 'Inter, sans-serif');
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  Object.entries({ x: box.x, y: box.y, width: box.width, height: box.height, fill: '#080C16' }).forEach(([k, v]) => bg.setAttribute(k, String(v)));
  clone.insertBefore(bg, clone.firstChild);
  const footer = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  footer.setAttribute('x', String(box.x + 10)); footer.setAttribute('y', String(box.y + box.height - 10));
  footer.setAttribute('fill', '#94A3B8'); footer.setAttribute('font-size', '11');
  footer.textContent = `The Absence Engine · ${name} · model-derived, not a forecast · letters = evidence class`;
  clone.appendChild(footer);
  const text = new XMLSerializer().serializeToString(clone);
  if (as === 'svg') return download(`absence-${name}.svg`, text, 'image/svg+xml');
  const img = new Image();
  img.onload = () => {
    const c = Object.assign(document.createElement('canvas'), { width: box.width * 2, height: box.height * 2 });
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => b && download(`absence-${name}.png`, b));
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
}
