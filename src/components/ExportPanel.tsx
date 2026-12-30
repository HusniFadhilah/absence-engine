'use client';
import { useState } from 'react';
import type { Run, Scenario } from '@/engine/types';
import type { Config } from '@/lib/config';
import { FORMATS, aiPrompt, cardPNG, download, portraitVideo, report, toCSV, type Format } from '@/lib/export';
import { useI18n } from '@/lib/i18n';
import { saveExperiment } from '@/lib/storage';

interface Props { scenario: Scenario; base: Scenario; config: Config; run: Run; t: number; graph: React.RefObject<SVGSVGElement | null>; chart: React.RefObject<SVGSVGElement | null>; exportGraph: (as: 'svg' | 'png') => void; exportChart: () => void }

export default function ExportPanel({ scenario: s, base, config, run, t, exportGraph, exportChart }: Props) {
  const { t: tr, p, lang } = useI18n();
  const [msg, setMsg] = useState('');
  const [name, setName] = useState('');
  const [recording, setRecording] = useState(false);
  const save = async () => {
    try {
      await saveExperiment({ id: crypto.randomUUID(), name: name.trim() || p(s.title), scenarioSlug: base.slug, createdAt: Date.now(), config, retention: run.metrics.at(-1)!.retention });
      setMsg(tr('savedOk'));
    } catch { setMsg(tr('storageErr')); }
  };
  const video = async () => {
    setRecording(true);
    if (!(await portraitVideo(s, run, lang))) setMsg(tr('noVideo'));
    setRecording(false);
  };
  return (
    <div className="stack">
      <label>{tr('name')}<input value={name} onChange={(e) => setName(e.target.value)} placeholder={p(s.title)} /></label>
      <button className="primary" data-testid="save" onClick={save}>{tr('save')}</button>
      <div className="grid2">
        <button data-testid="export-json" onClick={() => download(`absence-${s.slug}.json`, JSON.stringify({ format: 'absence-engine', version: 1, note: 'Model-derived counterfactual, not a forecast.', scenario: s, config }, null, 2), 'application/json')}>{tr('json')}</button>
        <button data-testid="export-csv" onClick={() => download(`absence-${s.slug}.csv`, toCSV(s, run, lang), 'text/csv')}>{tr('csv')}</button>
        <button onClick={() => download(`absence-${s.slug}.md`, report(s, config, run, lang), 'text/markdown')}>{tr('report')}</button>
        <button onClick={() => exportGraph('svg')}>{tr('graphSvg')}</button>
        <button onClick={() => exportGraph('png')}>{tr('graphPng')}</button>
        <button onClick={exportChart}>{tr('chartPng')}</button>
      </div>
      <h4>{tr('card')}</h4>
      <div className="chips">{(Object.keys(FORMATS) as Format[]).map((f) => <button key={f} onClick={() => cardPNG(s, run, t, lang, f)}>{f} {FORMATS[f].join('×')}</button>)}</div>
      <button onClick={video} disabled={recording}>{recording ? tr('recording') : tr('video')}</button>
      <button onClick={() => navigator.clipboard.writeText(aiPrompt(s, config, run, lang)).then(() => setMsg(tr('copied')), () => download('prompt.txt', aiPrompt(s, config, run, lang)))}>{tr('copyPrompt')}</button>
      <p role="status" data-testid="export-status">{msg}</p>
    </div>
  );
}
