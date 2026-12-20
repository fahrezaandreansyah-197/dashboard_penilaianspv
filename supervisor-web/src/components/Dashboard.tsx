'use client'
import { useEffect, useState } from 'react'
import Scores from './Scores'
import Dues from './Dues'
import History from './History'
import type { ToastKind } from '@/lib/toast'

type Tab = 'nilai' | 'iuran' | 'riwayat'

export default function Dashboard({ editable }: { editable: boolean }) {
  const [tab, setTab] = useState<Tab>('nilai')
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

  const tabs: [Tab, string][] = [['nilai', 'Penilaian'], ['iuran', 'Iuran'], ...(editable ? [['riwayat', 'Riwayat edit'] as [Tab, string]] : [])]
  return (
    <>
      <nav className="tabbar" aria-label="Menu utama">
        <div className="tabbar-in">
          {tabs.map(([k, label]) => (
            <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{label}</button>
          ))}
        </div>
      </nav>
      <div className="page">
        {tab === 'nilai' && <Scores editable={editable} />}
        {tab === 'iuran' && <Dues editable={editable} />}
        {tab === 'riwayat' && editable && <History />}
      </div>
      <div className={'toast ' + (msg?.kind ?? '') + (msg ? ' show' : '')} role="status" aria-live="polite">{msg?.msg}</div>
    </>
  )
}
