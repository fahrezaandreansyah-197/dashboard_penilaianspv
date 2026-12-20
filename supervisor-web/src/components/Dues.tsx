'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { ago, defaultMonthKey, monthLabel, rupiah } from '@/lib/config'
import { useMeta } from '@/lib/meta'
import { toast } from '@/lib/toast'
import type { Due, Person } from '@/lib/types'
import { Card, Empty, MonthRail, NumInput, Skeleton } from './Cells'

export default function Dues({ editable }: { editable: boolean }) {
  const { duesMonths, settings } = useMeta()
  const [people, setPeople] = useState<Person[]>([])
  const [dues, setDues] = useState<Due[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const defaultAmount = Number(settings.default_amount) || 75000

  const load = useCallback(async () => {
    const [p, d] = await Promise.all([
      supabase.from('people').select('*').eq('is_active', true).order('sort_no'),
      supabase.from('dues').select('*'),
    ])
    if (p.error || d.error) setError((p.error ?? d.error)!.message)
    else { setError(''); setPeople(p.data as Person[]); setDues(d.data as Due[]) }
    setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])

  const keys = duesMonths.map((m) => m.key)
  const ids = useMemo(() => new Set(people.map((p) => p.id)), [people])
  const live = useMemo(() => dues.filter((d) => ids.has(d.person_id)), [dues, ids])
  const latest = useMemo(() => keys.filter((k) => live.some((d) => d.month === k)).at(-1) ?? null, [live, keys.join()])  // eslint-disable-line react-hooks/exhaustive-deps
  const month = sel && keys.includes(sel) ? sel : (editable ? null : latest) ?? defaultMonthKey(keys)

  const byKey = useMemo(() => new Map(live.map((d) => [`${d.person_id}|${d.month}`, d])), [live])
  const collected = (m: string) => live.filter((d) => d.month === m).reduce((a, d) => a + (d.paid_amount ?? 0), 0)
  const billed = (m: string) => live.filter((d) => d.month === m && !d.is_free).reduce((a, d) => a + (d.amount ?? 0), 0)
  const saldo = live.reduce((a, d) => a + (d.paid_amount ?? 0), 0)
  const thisMonth = live.filter((d) => d.month === month)
  const wajib = thisMonth.filter((d) => d.amount && !d.is_free).length
  const lunas = thisMonth.filter((d) => d.amount && !d.is_free && d.paid_amount).length
  const maxBar = Math.max(1, ...duesMonths.map((m) => billed(m.key)), ...duesMonths.map((m) => collected(m.key)))

  const save = async (person_id: number, patch: Partial<Due>) => {
    const { data, error } = await supabase.from('dues')
      .upsert({ person_id, month, ...patch }, { onConflict: 'person_id,month' }).select().single()
    if (error) { toast('Gagal menyimpan: ' + error.message, 'err'); load(); return }
    setDues((all) => [...all.filter((d) => !(d.person_id === person_id && d.month === month)), data as Due])
    toast('Tersimpan')
  }

  const fillDefault = async () => {
    const todo = people.filter((p) => { const d = byKey.get(`${p.id}|${month}`); return !d?.is_free && !d?.amount })
    if (!todo.length) { toast('Semua orang sudah punya iuran bulan ini.'); return }
    const { error } = await supabase.from('dues').upsert(todo.map((p) => ({ person_id: p.id, month, amount: defaultAmount })), { onConflict: 'person_id,month' })
    if (error) { toast('Gagal menyimpan: ' + error.message, 'err'); return }
    await load()
    toast(`Iuran ${rupiah(defaultAmount)} diisi untuk ${todo.length} orang`)
  }

  const status = (d?: Due) =>
    d?.is_free ? <span className="pill free">FREE</span>
    : d?.paid_amount ? <span className="pill ok">Lunas</span>
    : d?.amount ? <span className="pill no">Belum</span>
    : <span className="muted">Belum ditagih</span>

  const noData = !loading && thisMonth.length === 0 && !editable
  const purposes = (settings.purposes ?? '').split('\n').map((s) => s.trim()).filter(Boolean)

  return (
    <>
      {error && <p className="err" role="alert">Data belum bisa dimuat: {error}</p>}
      <div className="grid3">
        <div className="hero">
          <small>Total saldo</small><b>{rupiah(saldo)}</b>
          <div className="hero-foot"><span>Seluruh iuran yang sudah lunas</span></div>
        </div>
        <Card title={`Terkumpul ${monthLabel(month)}`}>
          <div className="bignum"><b>{rupiah(collected(month))}</b></div>
          {wajib > 0 ? (<>
            <div className="prog" role="progressbar" aria-valuemin={0} aria-valuemax={wajib} aria-valuenow={lunas}><i style={{ width: `${(lunas / wajib) * 100}%` }} /></div>
            <p className="muted">{lunas} dari {wajib} orang sudah lunas · tagihan {rupiah(billed(month))}</p>
          </>) : <p className="muted">Belum ada tagihan bulan ini.</p>}
        </Card>
        <Card title="Iuran per bulan" hint="Batang tua: terkumpul. Batang muda: tagihan.">
          <div className="bars tall" role="list">
            {duesMonths.map((m) => (
              <button key={m.key} role="listitem" className={'bar' + (m.key === month ? ' on' : '')} onClick={() => setSel(m.key)}
                title={`${m.label}: terkumpul ${rupiah(collected(m.key))} dari ${rupiah(billed(m.key))}`}
                aria-label={`${m.label}: terkumpul ${rupiah(collected(m.key))} dari ${rupiah(billed(m.key))}`}>
                <span className="track ghost" style={{ ['--g' as string]: billed(m.key) / maxBar } as React.CSSProperties}>
                  <i style={{ ['--h' as string]: collected(m.key) / maxBar } as React.CSSProperties} />
                </span>
                <small>{m.short}</small>
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="controls">
        <MonthRail months={duesMonths} value={month} onChange={setSel} />
        {editable && <button className="btn" onClick={fillDefault}>Isi iuran standar {rupiah(defaultAmount)}</button>}
      </div>
      {editable && <p className="hint">Isi jumlah yang dibayar atau klik “Tandai lunas”. Centang FREE bagi yang dibebaskan dari iuran.</p>}

      {loading ? <Skeleton /> : noData ? (
        <Empty title={`Belum ada data iuran ${monthLabel(month)}`} hint="Iuran bulan ini belum diinput oleh admin." />
      ) : (
        (['putra', 'putri'] as const).map((g) => (
          <Card key={g} title={g === 'putra' ? 'Putra' : 'Putri'} className="flush">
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
          </Card>
        ))
      )}

      {purposes.length > 0 && (
        <Card title="Keperluan dana"><ul className="uses">{purposes.map((k) => <li key={k}>{k}</li>)}</ul></Card>
      )}
    </>
  )
}
