'use client';
import Reconstruct from '@/components/Reconstruct';
import Gate from '@/components/Gate';
import { useI18n } from '@/lib/i18n';

export default function Page() {
  const { t } = useI18n();
  return <Gate title={t('reconstruct')} render={(s, mode) => <Reconstruct scenario={s} mode={mode} />} />;
}
