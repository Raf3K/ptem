import { STATUS_LABEL } from '@/lib/order-status';
export function OrderTimeline({ history }: { history: { id: string; status: string; created_at: string; note?: string | null }[] }) {
  const items = [...history].sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
  return (
    <ol className="space-y-3 border-l-2 border-accent pl-4 text-sm">
      {items.map((h) => (<li key={h.id}><p className="font-semibold">{STATUS_LABEL[h.status]}</p>
        <p className="text-xs text-neutral-500">{new Date(h.created_at).toLocaleString('id-ID')}{h.note ? ` - ${h.note}` : ''}</p></li>))}
    </ol>
  );
}
