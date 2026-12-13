'use client';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
export function SalesChart({ data }: { data: { bucket: string; revenue: number }[] }) {
  return (<div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={data}><CartesianGrid strokeDasharray="3 3" opacity={0.2} /><XAxis dataKey="bucket" fontSize={11} /><YAxis fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}rb`} />
    <Tooltip formatter={(v: number) => `Rp${v.toLocaleString('id-ID')}`} /><Bar dataKey="revenue" fill="#6B1E2E" /></BarChart></ResponsiveContainer></div>);
}
