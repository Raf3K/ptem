// Provider ongkir MOCK agar alur bisa dicoba. Untuk produksi, ganti isi quote() dengan
// panggilan Biteship (BITESHIP_API_KEY) atau RajaOngkir dari server; kontrak fungsi tetap sama.
export type RateOption = { id: string; courier: string; service: string; cost: number; etd: string };
const NEAR = /jakarta|banten|jawa|bali|yogyakarta/i;
export function quote(province: string, qty: number): RateOption[] {
  const kg = Math.max(1, qty); const near = NEAR.test(province);
  const rows: [string, string, string, number, string][] = [
    ['jne', 'JNE', 'REG', near ? 9000 : 24000, near ? '2-3 hari' : '4-7 hari'],
    ['jne', 'JNE', 'YES', near ? 16000 : 42000, '1-2 hari'],
    ['sicepat', 'SiCepat', 'REG', near ? 8000 : 22000, near ? '2-3 hari' : '4-6 hari'],
    ['jnt', 'J&T', 'EZ', near ? 9500 : 23000, near ? '2-3 hari' : '4-7 hari'],
  ];
  return rows.map(([c, name, s, base, etd]) => ({ id: `${c}:${s}`, courier: name, service: s, etd,
    cost: base + (kg - 1) * Math.round((base * 0.6) / 500) * 500 }));
}
