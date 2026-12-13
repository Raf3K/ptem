'use client';
import { useEffect, useState } from 'react';
export function Countdown({ endAt }: { endAt: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => { const t = () => setLeft(Math.max(0, +new Date(endAt) - Date.now())); t(); const id = setInterval(t, 1000); return () => clearInterval(id); }, [endAt]);
  if (left === null) return <span className="inline-block h-6 w-40" />;
  const s = Math.floor(left / 1000), d = Math.floor(s / 86400), p = (n: number) => String(n).padStart(2, '0');
  return <span className="font-mono text-lg tabular-nums" aria-label="Sisa waktu flash sale">{d > 0 && `${d}h `}{p(Math.floor((s % 86400) / 3600))}:{p(Math.floor((s % 3600) / 60))}:{p(s % 60)}</span>;
}
