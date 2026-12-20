'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { POINTS, SCORE_MONTHS, defaultMonth, fmtTime } from '@/lib/config'
import type { PKey, Person, Score } from '@/lib/types'
import { MonthSelect, NumInput } from './Cells'

const total = (s?: Score) => {
  if (!s) return null
  const v = POINTS.map((p) => s[p.key])
  if (v.every((x) => x == null)) return null
  return v.reduce<number>((a, b) => a + (b ?? 0), 0) / 5   // sama dengan =SUM(C:G)/5 di Excel
}
const show = (n: number | null) => (n == null ? '–' : String(Number(n.toFixed(2))))

export default function Scores({ editable }: { editable: boolean }) {
  const [people, setPeople] = useState<Person[]>([])
  const [rows, setRows] = useState<Record<number, Score>>({})
  const [month, setMonth] = useState(defaultMonth(SCORE_MONTHS))
  const [group, setGroup] = useState<'semua' | 'putra' | 'putri'>('semua')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const [p, s] = await Promise.all([
      supabase.from('people').select('*').eq('is_scored', true).order('sort_no'),
      supabase.from('scores').select('*').eq('month', month),
    ])
    if (p.error || s.error) setError((p.error ?? s.error)!.message)
    else {
      setError('')
      setPeople(p.data as Person[])
      setRows(Object.fromEntries((s.data as Score[]).map((r) => [r.person_id, r])))
    }
    setLoading(false)
  }, [month])
  useEffect(() => { load() }, [load])

  const save = async (person_id: number, key: PKey, value: number | null) => {
    const { data, error } = await supabase.from('scores')
      .upsert({ person_id, month, [key]: value }, { onConflict: 'person_id,month' }).select().single()
    if (error) { alert('Gagal menyimpan: ' + error.message); load(); return }
    setRows((r) => ({ ...r, [person_id]: data as Score }))
  }

  const list = useMemo(() => {
    const filtered = people.filter((p) => group === 'semua' || p.gender === group)
    const ranked = [...filtered].sort((a, b) => (total(rows[b.id]) ?? -1) - (total(rows[a.id]) ?? -1))
    const rank = new Map<number, number>()
    ranked.forEach((p, i) => {
      const t = total(rows[p.id])
      const prev = ranked[i - 1]
      rank.set(p.id, i > 0 && t === total(rows[prev.id]) ? rank.get(prev.id)! : i + 1)
    })
    // mode admin: urutan tetap (tidak loncat saat mengetik); publik: urut peringkat
    return (editable ? filtered : ranked).map((p) => ({ p, rank: t0(rank.get(p.id)!, total(rows[p.id])) }))
  }, [people, rows, group, editable])

  const last = Object.values(rows).filter((r) => r.updated_at).sort((a, b) => b.updated_at!.localeCompare(a.updated_at!))[0]

  return (
    <section>
      <div className="toolbar">
        <MonthSelect months={SCORE_MONTHS} value={month} onChange={setMonth} />
        <div className="seg">
          {(['semua', 'putra', 'putri'] as const).map((g) => (
            <button key={g} className={group === g ? 'on' : ''} onClick={() => setGroup(g)}>
              {g[0].toUpperCase() + g.slice(1)}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="err">Gagal memuat data: {error}</p>}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Urut</th><th className="left">Nama Supervisor</th>
              {POINTS.map((p, i) => <th key={p.key} title={p.indikator}>{i + 1}<small>{p.aspek}</small></th>)}
              <th>Total Nilai</th>
              {editable && <th className="left">Diedit terakhir</th>}
            </tr>
          </thead>
          <tbody>
            {list.map(({ p, rank }) => {
              const s = rows[p.id]
              return (
                <tr key={p.id}>
                  <td>{rank ?? '–'}</td>
                  <td className="left">{p.name} <span className={'tag ' + p.gender}>{p.gender}</span></td>
                  {POINTS.map((pt) => (
                    <td key={pt.key}>
                      {editable
                        ? <NumInput value={s?.[pt.key] ?? null} max={100} step={0.5} onSave={(v) => save(p.id, pt.key, v)} />
                        : s?.[pt.key] ?? '–'}
                    </td>
                  ))}
                  <td className="total">{show(total(s))}</td>
                  {editable && <td className="left muted">{s?.updated_by ? `${s.updated_by} · ${fmtTime(s.updated_at)}` : ''}</td>}
                </tr>
              )
            })}
            {!loading && list.length === 0 && <tr><td colSpan={9}>Belum ada data.</td></tr>}
          </tbody>
        </table>
      </div>
      {editable && last && <p className="muted">Perubahan terakhir bulan ini: {last.updated_by} · {fmtTime(last.updated_at)}</p>}

      <h3>Poin-poin penilaian</h3>
      <div className="scroll">
        <table className="legend">
          <thead><tr><th>Poin</th><th className="left">Aspek</th><th className="left">Indikator Penilaian</th></tr></thead>
          <tbody>{POINTS.map((p, i) => <tr key={p.key}><td>{i + 1}</td><td className="left">{p.aspek}</td><td className="left">{p.indikator}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  )
}
// peringkat hanya ditampilkan bila nilai sudah terisi
const t0 = (r: number, t: number | null) => (t == null ? null : r)
