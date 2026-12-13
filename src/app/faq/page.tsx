import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
export const metadata: Metadata = { title: 'FAQ' };
export const revalidate = 300;
export default async function FaqPage() {
  const { data } = await createClient().from('faqs').select('*').eq('is_active', true).order('sort_order');
  return (<div className="mx-auto max-w-2xl px-4 py-12"><h1 className="font-serif text-4xl">FAQ</h1>
    <div className="mt-6 divide-y dark:divide-neutral-800">{data?.map((f) => <details key={f.id} className="py-4"><summary className="cursor-pointer font-medium">{f.question}</summary><p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{f.answer}</p></details>)}</div></div>);
}
