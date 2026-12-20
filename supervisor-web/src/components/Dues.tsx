'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { DUES_MONTHS, KEPERLUAN, ago, defaultMonth, monthLabel, rupiah } from '@/lib/config'
import { toast } from '@/lib/toast'
import type { Due, Person } from '@/lib/types'
import { Empty, MonthRail, NumInput, Skeleton } from './Cells'

export default function Dues({ editable }: { editable: boolean }) {
  const [people, setPeople] = useState<Person[]>([])
  const [dues, setDues] = useState<Due[]>([])
  const [sel, setMonth] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const [p, d] = await Promise.all([
      supabase.from('people').select('*').order('sort_no'),
      supabase.from('dues').select('*'),
    ])
    if (p.error || d.error) setError((p.error ?? d.error)!.message)
    else { setError(''); setPeople(p.data as Person[]); setDues(d.data as Due[]) }
    setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])

  const latest = useMemo(() => (dues.length ? dues.map((x) => x.month).sort().at(-1)! : null), [dues])
  const month = sel ?? (editable ? null : latest) ?? defaultMonth(DUES_MONTHS)
  const byKey = useMemo(() => new Map(dues.map((d) => [`${d.person_id}|${d.month}`, d])), [dues])
  const monthTotal = (m: string) => dues.filter((d) => d.month === m).reduce((a, d) => a + (d.paid_amount ?? 0), 0)
  const saldo = dues.reduce((a, d) => a + (d.paid_amount ?? 0), 0)
  const thisMonth = dues.filter((d) => d.month === month)
  const wajib = thisMonth.filter((d) => d.amount && !d.is_free).length
  const lunas = thisMonth.filter((d) => d.amount && !d.is_free && d.paid_amount).length
  const maxBar = Math.max(1, ...DUES_MONTHS.map((m) => monthTotal(m.key)))

  const save = async (person_id: number, patch: Partial<Due>) => {
    const { data, error } = await supabase.from('dues')
      .upsert({ person_id, month, ...patch }, { onConflict: 'person_id,month' }).select().single()
    if (error) { toast('Gagal menyimpan: ' + error.message, 'err'); load(); return }
    setDues((all) => [...all.filter((d) => !(d.person_id === person_id && d.month === month)), data as Due])
    toast('Tersimpan')
  }

  const status = (d?: Due) =>
    d?.is_free ? <span className="pill free">FREE</span>
    : d?.paid_amount ? <span className="pill ok">Lunas</span>
    : d?.amount ? <span className="pill no">Belum</span>
    : <span className="muted">Belum ditagih</span>

  const noData = !loading && thisMonth.length === 0 && !editable

  return (
    <section>
      <div className="stats">
        <div className="stat main"><small>Total saldo</small><b>{rupiah(saldo)}</b><span>seluruh iuran yang sudah lunas</span></div>
        <div className="stat"><small>Terkumpul {monthLabel(month)}</small><b>{rupiah(monthTotal(month))}</b>
          {wajib > 0 && <>
            <div className="prog" role="progressbar" aria-valuemin={0} aria-valuemax={wajib} aria-valuenow={lunas}><i style={{ width: `${(lunas / wajib) * 100}%` }} /></div>
            <span>{lunas} dari {wajib} orang sudah lunas</span>
          </>}
        </div>
      </div>

      <div className="controls"><MonthRail months={DUES_MONTHS} value={month} onChange={setMonth} /></div>
      {error && <p className="err" role="alert">Data belum bisa dimuat: {error}</p>}

      {loading ? <Skeleton /> : noData ? (
        <Empty title={`Belum ada data iuran ${monthLabel(month)}`} hint="Iuran bulan ini belum diinput oleh admin." />
      ) : (
        (['putra', 'putri'] as const).map((g) => (
          <div key={g} className="dgroup">
            <h3>{g === 'putra' ? 'Putra' : 'Putri'}</h3>
            <div className="scroll">
              <table className={'dtable' + (editable ? ' edit' : '')}>
                <thead>
                  <tr><th className="left">Nama</th><th>Iuran</th><th>Status</th>{editable ? <><th>Dibayar (Rp)</th><th>Tanggal</th></> : <th>Tgl bayar</th>}</tr>
                </thead>
                <tbody>
                  {people.filter((p) => p.gender === g).map((p) => {
                    const d = byKey.get(`${p.id}|${month}`)
                    return (
                      <tr key={p.id}>
                        <td className="left"><b>{p.name}</b>
                          {editable && <span className="last">{d?.updated_by ? `${d.updated_by}, ${ago(d.updated_at!)}` : ''}</span>}</td>
                        <td>{editable ? (
                          <span className="iuran">
                            <NumInput value={d?.amount ?? null} step={1000} label={`Iuran ${p.name}`} onSave={(v) => save(p.id, { amount: v })} />
                            <label className="chk"><input type="checkbox" checked={d?.is_free ?? false}
                              onChange={(e) => save(p.id, { is_free: e.target.checked })} /> FREE</label>
                          </span>
                        ) : d?.is_free ? 'FREE' : d?.amount ? rupiah(d.amount) : '–'}</td>
                        <td>{status(d)}</td>
                        {editable ? (
                          <>
                            <td><span className="iuran">
                              <NumInput value={d?.paid_amount ?? null} step={1000} label={`Dibayar ${p.name}`} onSave={(v) => save(p.id, { paid_amount: v })} />
                              {d?.amount && !d.is_free && !d.paid_amount && (
                                <button className="mini pri" onClick={() => save(p.id, { paid_amount: d.amount, paid_date: new Date().toISOString().slice(0, 10) })}>Tandai lunas</button>
                              )}
                            </span></td>
                            <td><input className="cell date" type="date" aria-label={`Tanggal bayar ${p.name}`} value={d?.paid_date ?? ''}
                              onChange={(e) => save(p.id, { paid_date: e.target.value || null })} /></td>
                          </>
                        ) : (
                          <td>{d?.paid_date ? new Date(d.paid_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '–'}</td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}

      <h3 className="sect">Iuran terkumpul per bulan</h3>
      <div className="bars" role="list">
        {DUES_MONTHS.map((m) => {
          const t = monthTotal(m.key)
          return (
            <button key={m.key} role="listitem" className={'bar' + (m.key === month ? ' on' : '')} onClick={() => setMonth(m.key)}
              title={`${m.label}: ${rupiah(t)}`} aria-label={`${m.label}: ${rupiah(t)}`}>
              <i style={{ ['--h' as string]: Math.max(0.03, t / maxBar) } as React.CSSProperties} />
              <small>{m.short}</small>
            </button>
          )
        })}
      </div>

      <h3 className="sect">Keperluan dana</h3>
      <ul className="uses">{KEPERLUAN.map((k) => <li key={k}>{k}</li>)}</ul>
    </section>
  )
}
