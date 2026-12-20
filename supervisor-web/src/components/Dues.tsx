'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { DUES_MONTHS, KEPERLUAN, defaultMonth, fmtTime, monthLabel, rupiah } from '@/lib/config'
import type { Due, Person } from '@/lib/types'
import { MonthSelect, NumInput } from './Cells'

export default function Dues({ editable }: { editable: boolean }) {
  const [people, setPeople] = useState<Person[]>([])
  const [dues, setDues] = useState<Due[]>([])
  const [month, setMonth] = useState(defaultMonth(DUES_MONTHS))
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [p, d] = await Promise.all([
      supabase.from('people').select('*').order('sort_no'),
      supabase.from('dues').select('*'),
    ])
    if (p.error || d.error) setError((p.error ?? d.error)!.message)
    else { setError(''); setPeople(p.data as Person[]); setDues(d.data as Due[]) }
  }, [])
  useEffect(() => { load() }, [load])

  const byKey = useMemo(() => new Map(dues.map((d) => [`${d.person_id}|${d.month}`, d])), [dues])
  const monthTotal = (m: string) => dues.filter((d) => d.month === m).reduce((a, d) => a + (d.paid_amount ?? 0), 0)
  const saldo = dues.reduce((a, d) => a + (d.paid_amount ?? 0), 0)

  const save = async (person_id: number, patch: Partial<Due>) => {
    const { data, error } = await supabase.from('dues')
      .upsert({ person_id, month, ...patch }, { onConflict: 'person_id,month' }).select().single()
    if (error) { alert('Gagal menyimpan: ' + error.message); load(); return }
    setDues((all) => [...all.filter((d) => !(d.person_id === person_id && d.month === month)), data as Due])
  }

  const status = (d?: Due) =>
    d?.is_free ? <span className="pill free">FREE</span>
    : d?.paid_amount ? <span className="pill ok">Lunas</span>
    : d?.amount ? <span className="pill no">Belum</span> : '–'

  const group = (g: 'putra' | 'putri') => people.filter((p) => p.gender === g)

  return (
    <section>
      <div className="cards">
        <div className="card"><span>TOTAL SALDO</span><b>{rupiah(saldo)}</b></div>
        <div className="card"><span>Terkumpul {monthLabel(month)}</span><b>{rupiah(monthTotal(month))}</b></div>
      </div>
      <div className="toolbar"><MonthSelect months={DUES_MONTHS} value={month} onChange={setMonth} /></div>
      {error && <p className="err">Gagal memuat data: {error}</p>}
      <div className="scroll">
        <table>
          <thead>
            <tr><th>No.</th><th className="left">SPV/Pengurus</th><th>Iuran</th><th>Status</th><th>Lunas (Rp)</th><th>Tgl</th>
              {editable && <th className="left">Diedit terakhir</th>}</tr>
          </thead>
          <tbody>
            {(['putra', 'putri'] as const).map((g) => (
              <FragmentGroup key={g} title={g.toUpperCase()} cols={editable ? 7 : 6}>
                {group(g).map((p) => {
                  const d = byKey.get(`${p.id}|${month}`)
                  return (
                    <tr key={p.id}>
                      <td>{p.sort_no}</td>
                      <td className="left">{p.name}</td>
                      <td>{editable ? (
                        <span className="iuran">
                          <NumInput value={d?.amount ?? null} step={1000} onSave={(v) => save(p.id, { amount: v })} />
                          <label className="chk"><input type="checkbox" checked={d?.is_free ?? false}
                            onChange={(e) => save(p.id, { is_free: e.target.checked })} /> FREE</label>
                        </span>
                      ) : d?.is_free ? 'FREE' : d?.amount ? rupiah(d.amount) : '–'}</td>
                      <td>{status(d)}</td>
                      <td>{editable ? (
                        <span className="iuran">
                          <NumInput value={d?.paid_amount ?? null} step={1000} onSave={(v) => save(p.id, { paid_amount: v })} />
                          {d?.amount && !d.is_free && !d.paid_amount && (
                            <button className="mini" onClick={() => save(p.id, { paid_amount: d.amount, paid_date: new Date().toISOString().slice(0, 10) })}>Lunas</button>
                          )}
                        </span>
                      ) : d?.paid_amount ? rupiah(d.paid_amount) : '–'}</td>
                      <td>{editable
                        ? <input className="cell date" type="date" value={d?.paid_date ?? ''} onChange={(e) => save(p.id, { paid_date: e.target.value || null })} />
                        : d?.paid_date ?? '–'}</td>
                      {editable && <td className="left muted">{d?.updated_by ? `${d.updated_by} · ${fmtTime(d.updated_at)}` : ''}</td>}
                    </tr>
                  )
                })}
              </FragmentGroup>
            ))}
            <tr className="sum"><td colSpan={4} className="left">TOTAL {monthLabel(month)}</td><td colSpan={editable ? 3 : 2} className="left">{rupiah(monthTotal(month))}</td></tr>
          </tbody>
        </table>
      </div>

      <h3>Ringkasan per bulan</h3>
      <div className="scroll">
        <table>
          <thead><tr>{DUES_MONTHS.map((m) => <th key={m.key}>{m.label}</th>)}</tr></thead>
          <tbody><tr>{DUES_MONTHS.map((m) => <td key={m.key}>{rupiah(monthTotal(m.key))}</td>)}</tr></tbody>
        </table>
      </div>
      <h3>Keperluan</h3>
      <ul>{KEPERLUAN.map((k) => <li key={k}>{k}</li>)}</ul>
    </section>
  )
}

function FragmentGroup({ title, cols, children }: { title: string; cols: number; children: React.ReactNode }) {
  return (<><tr className="grp"><td colSpan={cols} className="left">{title}</td></tr>{children}</>)
}
