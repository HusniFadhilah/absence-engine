'use client';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';

export default function Page() {
  const { t, p } = useI18n();
  return (
    <article className="page prose">
      <h1>{t('about')}</h1>
      <p>{p({ en: 'The Absence Engine is a small laboratory for one question: what depends on this? Remove one thing, follow the dependencies, then try to rebuild.', id: 'The Absence Engine adalah laboratorium kecil untuk satu pertanyaan: apa yang bergantung pada ini? Hapus satu hal, ikuti dependensinya, lalu coba bangun kembali.' })}</p>
      <p>{p({ en: 'No account, no server, no paid AI. Your experiments stay in this browser; clearing site data deletes them.', id: 'Tanpa akun, tanpa server, tanpa AI berbayar. Eksperimen Anda tersimpan di browser ini; menghapus data situs akan menghapusnya.' })}</p>
      <p><strong>{p({ en: 'Remove one thing. Discover everything connected to it.', id: 'Hapus satu hal. Temukan semua yang terhubung dengannya.' })}</strong></p>
      <Link className="button" href="/methodology/">{t('method')}</Link>
    </article>
  );
}
