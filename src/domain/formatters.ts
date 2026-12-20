/** Shared presentation formatters. Keep locale and date behavior consistent across features. */
export function getTodayISO(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentYear(): number {
  return new Date().getFullYear();
}

export function formatRupiah(amount: number): string {
  const value = Number(amount) || 0;
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(Math.abs(value));
  return value < 0 ? `-${formatted}` : formatted;
}

export function formatCompactStep(amount: number): string {
  const value = Math.max(0, Number(amount) || 0);
  if (value >= 1_000_000) {
    const compact = value / 1_000_000;
    return `${Number.isInteger(compact) ? compact : compact.toFixed(1).replace('.', ',')}jt`;
  }
  if (value >= 1_000) {
    const compact = value / 1_000;
    return `${Number.isInteger(compact) ? compact : compact.toFixed(1).replace('.', ',')}rb`;
  }
  return String(value);
}

export function formatShortDate(iso: string): string {
  if (!iso) return '-';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthIndex = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${Number(parts[2])} ${months[monthIndex]} ${parts[0]}`;
}

export function getScoreLabel(score: number): string {
  if (score >= 9) return 'Luar biasa! Peak Mode 🔥';
  if (score >= 7) return 'Solid & Produktif 💪';
  if (score >= 5) return 'Lumayan stabil 🙂';
  if (score >= 3) return 'Agak berat hari ini 😕';
  return 'Butuh istirahat penuh 😴';
}
