'use client';
import { REFS, VERIFIED } from '@/data/refs';
import type { Scenario } from '@/engine/types';
import { useI18n } from '@/lib/i18n';

export default function EvidenceInfo({ scenario: s }: { scenario: Scenario }) {
  const { t, p, lang } = useI18n();
  return (
    <div className="stack">
      <h4>{t('removes')}</h4><p>{t(s.target)}. {p(s.removal)}</p>
      <h4>{t('assumptions')}</h4><ul>{s.assumptions.length ? s.assumptions.map((x, i) => <li key={i}>{p(x)}</li>) : <li>—</li>}</ul>
      <h4>{t('limitations')}</h4><ul>{s.limitations.map((x, i) => <li key={i}>{p(x)}</li>)}</ul>
      <h4>{t('evidence')}</h4>
      {s.claims.length === 0 && <p className="hint">{t('unverified')}</p>}
      <ul className="claims">
        {s.claims.map((c, i) => {
          const r = c.ref ? REFS[c.ref] : undefined;
          return (
            <li key={i}>
              <b className={`lvl lvl${c.level}`}>{t(`lvl${c.level}`)}</b> {p(c.text)}
              {r ? <cite><br />{r.authors} ({r.year}). <a href={r.url} target="_blank" rel="noreferrer">{r.title}</a>. {r.venue}.{r.doi && ` doi:${r.doi}`}</cite>
                : (c.level === 'A' || c.level === 'B') && <em className="hint"> {t('unverified')}</em>}
            </li>
          );
        })}
      </ul>
      {!!s.claims.some((c) => c.ref) && <p className="hint">{lang === 'id' ? `Sumber dicek ${VERIFIED}. Sumber mendukung klaim di sebelahnya, bukan seluruh model.` : `Sources looked up ${VERIFIED}. A source supports the claim beside it, not the whole model.`}</p>}
      {!!s.references?.length && <><h4>{t('references')}</h4><ul>{s.references.map((x, i) => <li key={i}>{x} <em className="hint">({t('unverified')})</em></li>)}</ul></>}
    </div>
  );
}
