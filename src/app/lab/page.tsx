'use client';
import Lab from '@/components/Lab';
import Gate from '@/components/Gate';
import { useI18n } from '@/lib/i18n';

export default function Page() {
  const { t } = useI18n();
  return <Gate title={t('lab')} render={(s, mode) => <Lab scenario={s} mode={mode} />} />;
}
