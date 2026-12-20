'use client'
import { useEffect, useState } from 'react'
import { MetaProvider, useMeta } from '@/lib/meta'
import type { ToastKind } from '@/lib/toast'
import Shell, { type NavItem } from './Shell'
import Scores from './Scores'
import Dues from './Dues'
import History from './History'
import { MonthsPanel, PeoplePanel, PointsPanel, SettingsPanel } from './Manage'

const PUBLIC: NavItem[] = [
  { key: 'nilai', label: 'Penilaian', icon: 'award' },
  { key: 'iuran', label: 'Iuran', icon: 'wallet' },
]
const ADMIN: NavItem[] = [
  ...PUBLIC,
  { key: 'supervisor', label: 'Supervisor', icon: 'users' },
  { key: 'poin', label: 'Poin penilaian', icon: 'list' },
  { key: 'bulan', label: 'Bulan', icon: 'calendar' },
  { key: 'pengaturan', label: 'Pengaturan', icon: 'sliders' },
  { key: 'riwayat', label: 'Riwayat edit', icon: 'clock' },
]
const TITLES: Record<string, [string, string]> = {
  nilai: ['Penilaian performa', 'Nilai bulanan supervisor Kosbaik'],
  iuran: ['Iuran wajib', 'Pemasukan dan status pembayaran iuran'],
  supervisor: ['Kelola supervisor', 'Tambah, ubah nama, atur urutan, atau nonaktifkan'],
  poin: ['Poin penilaian', 'Aspek dan indikator yang dinilai tiap bulan'],
  bulan: ['Pilihan bulan', 'Daftar bulan di tab Penilaian dan Iuran'],
  pengaturan: ['Pengaturan', 'Periode, iuran standar, dan keperluan dana'],
  riwayat: ['Riwayat edit', 'Siapa mengubah apa, dan kapan'],
}

function Inner({ editable, user }: { editable: boolean; user?: { name: string; onLogout: () => void } }) {
  const { settings } = useMeta()
  const [tab, setTab] = useState('nilai')
  const [msg, setMsg] = useState<{ msg: string; kind: ToastKind } | null>(null)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const on = (e: Event) => {
      setMsg((e as CustomEvent).detail)
      clearTimeout(timer)
      timer = setTimeout(() => setMsg(null), 2600)
    }
    window.addEventListener('toast', on)
    return () => { window.removeEventListener('toast', on); clearTimeout(timer) }
  }, [])

  const [title, sub] = TITLES[tab]
  return (
    <>
      <Shell items={editable ? ADMIN : PUBLIC} tab={tab} onTab={setTab} title={title} subtitle={sub}
        period={settings.period_label} admin={editable ? user : undefined}>
        {tab === 'nilai' && <Scores editable={editable} />}
        {tab === 'iuran' && <Dues editable={editable} />}
        {editable && tab === 'supervisor' && <PeoplePanel />}
        {editable && tab === 'poin' && <PointsPanel />}
        {editable && tab === 'bulan' && <MonthsPanel />}
        {editable && tab === 'pengaturan' && <SettingsPanel />}
        {editable && tab === 'riwayat' && <History />}
      </Shell>
      <div className={'toast ' + (msg?.kind ?? '') + (msg ? ' show' : '')} role="status" aria-live="polite">{msg?.msg}</div>
    </>
  )
}

export default function Dashboard(props: { editable: boolean; user?: { name: string; onLogout: () => void } }) {
  return <MetaProvider><Inner {...props} /></MetaProvider>
}
