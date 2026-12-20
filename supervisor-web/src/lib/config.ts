import type { Indicator, PKey } from './types'

const NAMA_BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember']
const SHORT_BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']

export type MonthOpt = { key: string; label: string; short: string; year: number }
export function toMonthOpt(key: string): MonthOpt {
  const [y, m] = key.split('-').map(Number)
  return { key, label: `${NAMA_BULAN[m - 1]} ${y}`, short: SHORT_BULAN[m - 1], year: y }
}
export const monthLabel = (key: string | null) => (key ? toMonthOpt(key).label : '')
export function currentKey() {
  const n = new Date()
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`
}
/** bulan berjalan jika ada di daftar; jika tidak, bulan terdekat sebelumnya; jika tidak ada, yang pertama */
export function defaultMonthKey(keys: string[]) {
  const sorted = [...keys].sort()
  const cur = currentKey()
  if (sorted.includes(cur)) return cur
  const before = sorted.filter((k) => k < cur)
  return before.at(-1) ?? sorted[0] ?? cur
}

export const POINT_KEYS: PKey[] = ['p1', 'p2', 'p3', 'p4', 'p5']

// Nilai awal bila tabel pengaturan di database belum tersedia
export const DEFAULT_INDICATORS: Indicator[] = [
  { point: 1, aspect: 'Keaktifan', short: 'Keaktifan', description: 'Menghadiri setiap agenda Kosbaik' },
  { point: 2, aspect: 'Komunikasi', short: 'Komunikasi', description: 'Menjaga komunikasi baik dengan sesama supervisor, pengurus, dan penghuni' },
  { point: 3, aspect: 'Problem Solving', short: 'Solusi', description: 'Kemampuan memberikan solusi saat ada kendala di kos, menenangkan/memberikan pengertian kepada penghuni jika ada permasalahan/kerusakan pada fasilitas kos yang sulit ditangani' },
  { point: 4, aspect: 'Disiplin dan Tanggung Jawab', short: 'Disiplin', description: 'Datang tepat waktu ketika ada agenda Kosbaik, memastikan tata tertib di kos tetap terlaksana dengan baik, menjaga kebersihan kos' },
  { point: 5, aspect: 'Kreativitas dan Inovasi', short: 'Inovasi', description: 'Memiliki ide-ide untuk pengembangan Kosbaik dan kos yang diamanahi' },
]
export const DEFAULT_SETTINGS: Record<string, string> = {
  period_label: '2026-2027',
  default_amount: '75000',
  purposes: 'Listrik SPV\nAgenda Utama SPV',
  flag_yellow_label: 'Perlu perhatian',
  flag_red_label: 'Kurang aktif',
}

export const TABLE_LABEL: Record<string, string> = {
  scores: 'Penilaian', dues: 'Iuran', people: 'Supervisor', indicators: 'Poin penilaian', months: 'Bulan', settings: 'Pengaturan',
}
export const FIELD_LABEL: Record<string, string> = {
  p1: 'nilai poin 1', p2: 'nilai poin 2', p3: 'nilai poin 3', p4: 'nilai poin 4', p5: 'nilai poin 5',
  amount: 'iuran', is_free: 'status FREE', paid_amount: 'jumlah dibayar', paid_date: 'tanggal bayar',
  name: 'nama', gender: 'kelompok', is_scored: 'status dinilai', is_active: 'status aktif', sort_no: 'urutan',
  aspect: 'aspek', short: 'singkatan', description: 'indikator',
  mark: 'tanda', has_scores: 'pemakaian untuk penilaian', has_dues: 'pemakaian untuk iuran', value: 'nilai',
}
export const SETTING_LABEL: Record<string, string> = {
  period_label: 'periode', default_amount: 'iuran standar', purposes: 'keperluan dana',
  flag_yellow_label: 'arti tanda kuning', flag_red_label: 'arti tanda merah',
}
export const BOOL_FIELDS = new Set(['is_free', 'is_scored', 'is_active', 'has_scores', 'has_dues'])

export const MARK_LABEL: Record<string, string> = {
  juara1: 'Juara 1', juara2: 'Juara 2', juara3: 'Juara 3', kuning: 'Kuning', merah: 'Merah',
}
/** tahun ajaran dimulai Agustus: kunci '2026-08' sampai '2027-07' => 2026 */
export const periodStart = (key: string) => { const [y, m] = key.split('-').map(Number); return m >= 8 ? y : y - 1 }
export const rupiah = (n: number) => 'Rp ' + n.toLocaleString('id-ID')
export const fmtTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : ''
export function ago(iso: string) {
  const sec = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (sec < 60) return 'baru saja'
  if (sec < 3600) return `${Math.floor(sec / 60)} menit lalu`
  if (sec < 86400) return `${Math.floor(sec / 3600)} jam lalu`
  if (sec < 86400 * 7) return `${Math.floor(sec / 86400)} hari lalu`
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}
