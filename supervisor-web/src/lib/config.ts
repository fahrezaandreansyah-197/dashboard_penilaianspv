import type { PKey } from './types'

const SHORT_BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']
const NAMA_BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember']

// Periode 2026-2027: penilaian Agustus 2026 s.d. Juli 2027, iuran Oktober 2026 s.d. Juli 2027
function range(startY: number, startM: number, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const idx = startM - 1 + i
    const y = startY + Math.floor(idx / 12)
    const m = (idx % 12) + 1
    return { key: `${y}-${String(m).padStart(2, '0')}`, label: `${NAMA_BULAN[m - 1]} ${y}`, short: SHORT_BULAN[m - 1], year: y }
  })
}
export const SCORE_MONTHS = range(2026, 8, 12)
export const DUES_MONTHS = range(2026, 10, 10)

export function monthLabel(key: string | null) {
  if (!key) return ''
  const [y, m] = key.split('-').map(Number)
  return `${NAMA_BULAN[m - 1]} ${y}`
}
export function defaultMonth(months: { key: string }[]) {
  const now = new Date()
  const k = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  return months.some((m) => m.key === k) ? k : months[0].key
}

export const POINTS: { key: PKey; short: string; aspek: string; indikator: string }[] = [
  { key: 'p1', short: 'Keaktifan', aspek: 'Keaktifan', indikator: 'Menghadiri setiap agenda Kosbaik' },
  { key: 'p2', short: 'Komunikasi', aspek: 'Komunikasi', indikator: 'Menjaga komunikasi baik dengan sesama supervisor, pengurus, dan penghuni' },
  { key: 'p3', short: 'Solusi', aspek: 'Problem Solving', indikator: 'Kemampuan memberikan solusi saat ada kendala di kos, menenangkan/memberikan pengertian kepada penghuni jika ada permasalahan/kerusakan pada fasilitas kos yang sulit ditangani' },
  { key: 'p4', short: 'Disiplin', aspek: 'Disiplin dan Tanggung Jawab', indikator: 'Datang tepat waktu ketika ada agenda Kosbaik, memastikan tata tertib di kos tetap terlaksana dengan baik, menjaga kebersihan kos' },
  { key: 'p5', short: 'Inovasi', aspek: 'Kreativitas dan Inovasi', indikator: 'Memiliki ide-ide untuk pengembangan Kosbaik dan kos yang diamanahi' },
]

export const FIELD_LABEL: Record<string, string> = {
  p1: 'Keaktifan', p2: 'Komunikasi', p3: 'Problem Solving', p4: 'Disiplin & Tanggung Jawab', p5: 'Kreativitas & Inovasi',
  amount: 'Iuran', is_free: 'FREE', paid_amount: 'Lunas (dibayar)', paid_date: 'Tgl bayar',
}

export const KEPERLUAN = ['Listrik SPV', 'Agenda Utama SPV']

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
