import Overview from '@/components/Overview';
import { LIBRARY } from '@/data/library';

export const dynamicParams = false;
export function generateStaticParams() { return LIBRARY.map((e) => ({ slug: e.slug })); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Overview slug={(await params).slug} />;
}
