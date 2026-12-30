'use client';
import Worlds from '@/components/Worlds';
import Gate from '@/components/Gate';
import { useI18n } from '@/lib/i18n';

export default function Page() {
  const { t } = useI18n();
  return <Gate title={t('worlds')} render={(s, mode) => <Worlds scenario={s} mode={mode} />} />;
}
