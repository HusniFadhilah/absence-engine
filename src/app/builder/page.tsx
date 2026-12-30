'use client';
import { Suspense } from 'react';
import Builder from '@/components/Builder';
import { useI18n } from '@/lib/i18n';

export default function Page() {
  const { t } = useI18n();
  return <div className="page wide"><h1>{t('builder')}</h1><Suspense><Builder /></Suspense></div>;
}
