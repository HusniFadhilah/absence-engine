'use client';
export interface Series { name: string; values: number[]; color: string; dash?: string; width?: number }
interface Props { series: Series[]; band?: { low: number[]; high: number[] }; faint?: number[][]; marker?: number; label: string; svgRef?: React.Ref<SVGSVGElement> }
const W = 640, H = 280, L = 36, B = 28, T = 10;

/** 0–100 line chart over simulation steps */
export default function Chart({ series, band, faint, marker, label, svgRef }: Props) {
  const n = series[0]?.values.length ?? 1;
  const x = (i: number) => L + (i / Math.max(1, n - 1)) * (W - L - 8);
  const y = (v: number) => T + (1 - v / 100) * (H - T - B - 16);
  const line = (v: number[]) => v.map((val, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(val).toFixed(1)}`).join('');
  return (
    <figure className="chart">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}><line x1={L} x2={W - 8} y1={y(v)} y2={y(v)} stroke="#1E293B" /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#94A3B8">{v}</text></g>
        ))}
        {band && <path d={`${line(band.high)} ${band.low.map((_, i) => `L${x(n - 1 - i)} ${y(band.low[n - 1 - i])}`).join('')}Z`} fill="#22D3EE" opacity="0.18" />}
        {faint?.map((v, i) => <path key={i} d={line(v)} fill="none" stroke="#94A3B8" opacity="0.22" />)}
        {series.map((s) => <path key={s.name} d={line(s.values)} fill="none" stroke={s.color} strokeWidth={s.width ?? 2.5} strokeDasharray={s.dash} />)}
        {marker !== undefined && <line x1={x(marker)} x2={x(marker)} y1={T} y2={y(0)} stroke="#F8FAFC" strokeDasharray="3 3" opacity="0.6" />}
        <text x={L} y={H - 24} fontSize="11" fill="#94A3B8">0</text>
        <text x={W - 8} y={H - 24} fontSize="11" fill="#94A3B8" textAnchor="end">{n - 1} steps</text>
        {series.map((s, i) => (
          <g key={s.name} transform={`translate(${L + i * ((W - L) / series.length)} ${H - 8})`}>
            <line x2="18" y1="-4" y2="-4" stroke={s.color} strokeWidth="3" strokeDasharray={s.dash} /><text x="23" fontSize="11" fill="#F8FAFC">{s.name}</text>
          </g>
        ))}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
