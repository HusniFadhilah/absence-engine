'use client';
import Link from 'next/link';
import { LIBRARY, getScenario } from '@/data/library';
import { useI18n } from '@/lib/i18n';
import EvidenceInfo from './EvidenceInfo';
import { stagesFor } from './Timeline';

export default function Overview({ slug }: { slug: string }) {
  const { t, p } = useI18n();
  const e = LIBRARY.find((x) => x.slug === slug)!, s = getScenario(slug);
  const related = LIBRARY.filter((x) => x.category === e.category && x.slug !== slug).sort((a, b) => Number(!!getScenario(b.slug)) - Number(!!getScenario(a.slug))).slice(0, 4);
  const label = (m: string) => (m === 'never' ? t(s!.target === 'invention' || s!.target === 'institution' ? 'neverI' : s!.target === 'knowledge' ? 'neverK' : 'never') : t(m as 'sudden'));
  return (
    <div className="page">
      <p className="hint">{t(e.category)} · #{e.n}</p>
      <h1>{s ? p(s.question) : p(e.title)}</h1>
      {!s ? (
        <div className="stack">
          <p><strong>{t('notModelled')}.</strong> {t('notModelledNote')}</p>
          <p>{t('removes')}: {t(e.removes)}</p>
          <Link className="button" href={`/builder/?from=${slug}`}>{t('draft')}</Link>
        </div>
      ) : (
        <div className="stack">
          <p>{p(s.description)}</p>
          <h2>{t('absence')}</h2>
          <div className="chips">{s.modes.map((m) => <Link key={m} className="chip" href={`/lab/?s=${slug}&mode=${m}`}>{label(m)}</Link>)}</div>
          <Link className="button primary" data-testid="launch" href={`/lab/?s=${slug}`}>{t('launch')}</Link>
          <p>{s.nodes.length} × ○ · {s.edges.length} × → · {stagesFor(s, s.modes[0]).map((x) => p(x.label)).join(' → ')}</p>
          <EvidenceInfo scenario={s} />
        </div>
      )}
      <h2>{t('related')}</h2>
      <div className="chips">{related.map((r) => <Link key={r.slug} className="chip" href={`/scenarios/${r.slug}/`}>{getScenario(r.slug) ? '● ' : '○ '}{p(r.title)}</Link>)}</div>
    </div>
  );
}
