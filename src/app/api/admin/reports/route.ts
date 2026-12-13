import { requireAdmin } from '@/lib/auth';
import { getReport } from '@/lib/reports';
import { rupiah } from '@/lib/utils';
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export async function GET(req: Request) {
  const a = await requireAdmin(); if (!a) return new Response('Akses ditolak.', { status: 403 });
  const q = new URL(req.url).searchParams; const today = new Date().toISOString().slice(0, 10);
  const from = ISO.test(q.get('from') ?? '') ? q.get('from')! : new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10); const to = ISO.test(q.get('to') ?? '') ? q.get('to')! : today;
  const rep = await getReport(a.sb, q.get('type') ?? '', from, to); if (!rep) return new Response('Jenis laporan tidak valid.', { status: 400 });
  const name = `${rep.title.replace(/\s+/g, '-').toLowerCase()}_${from}_${to}`;
  if (q.get('format') === 'pdf') {
    const { jsPDF } = await import('jspdf'); const autoTable = (await import('jspdf-autotable')).default;
    const doc = new jsPDF({ orientation: 'landscape' }); doc.setFontSize(14); doc.text(`BLACK LOVE - ${rep.title}`, 14, 14); doc.setFontSize(9); doc.text(`Periode ${from} s/d ${to}`, 14, 20);
    autoTable(doc, { startY: 24, head: [rep.columns.map((c) => c.header)], body: rep.rows.map((r) => rep.columns.map((c) => (c.money ? rupiah(Number(r[c.key]) || 0) : String(r[c.key] ?? '')))),
      styles: { fontSize: 8 }, headStyles: { fillColor: [107, 30, 46] } });
    return new Response(new Uint8Array(doc.output('arraybuffer') as ArrayBuffer), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${name}.pdf"` } });
  }
  const ExcelJS = (await import('exceljs')).default; const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet(rep.title.slice(0, 30));
  ws.columns = rep.columns.map((c) => ({ header: c.header, key: c.key, width: Math.max(14, c.header.length + 4), style: c.money ? { numFmt: '#,##0' } : {} }));
  ws.addRows(rep.rows); ws.getRow(1).font = { bold: true }; ws.views = [{ state: 'frozen', ySplit: 1 }];
  const buf = await wb.xlsx.writeBuffer();
  return new Response(new Uint8Array(buf as ArrayBuffer), { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="${name}.xlsx"` } });
}
