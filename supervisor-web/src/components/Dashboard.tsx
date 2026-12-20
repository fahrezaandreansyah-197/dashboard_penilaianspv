'use client'
import { useState } from 'react'
import Scores from './Scores'
import Dues from './Dues'
import History from './History'

export default function Dashboard({ editable }: { editable: boolean }) {
  const [tab, setTab] = useState<'nilai' | 'iuran' | 'riwayat'>('nilai')
  const tabs = [['nilai', 'Penilaian'], ['iuran', 'Iuran'], ...(editable ? [['riwayat', 'Riwayat Edit']] : [])] as [typeof tab, string][]
  return (
    <>
      <nav className="tabs">
        {tabs.map(([k, label]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>)}
      </nav>
      {tab === 'nilai' && <Scores editable={editable} />}
      {tab === 'iuran' && <Dues editable={editable} />}
      {tab === 'riwayat' && editable && <History />}
    </>
  )
}
