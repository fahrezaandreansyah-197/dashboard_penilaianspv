'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { POINTS, SCORE_MONTHS, ago, defaultMonth, monthLabel } from '@/lib/config'
import { toast } from '@/lib/toast'
import type { PKey, Person, Score } from '@/lib/types'
import { Empty, MonthRail, NumInput, Segmented, Skeleton } from './Cells'

const total = (s?: Score) => {
  if (!s) return null
  const v = POINTS.map((p) => s[p.key])
  if (v.every((x) => x == null)) return null
  return v.reduce<number>((a, b) => a + (b ?? 0), 0) / 5   // sama dengan =SUM(C:G)/5 di Excel
}
const show = (n: number | null) => (n == null ? '–' : String(Number(n.toFixed(2))))
const heat = (v: number | null) => (v == null ? 'none' : v >= 85 ? 'hi' : v >= 80 ? 'mid' : 'lo')

type Item = { p: Person; s?: Score; rank: number | null; t: number | null }

export default function Scores({ editable }: { editable: boolean }) {
  const [people, setPeople] = useState<Person[]>([])
  const [rows, setRows] = useState<Record<number, Score>>({})
  const [sel, setMonth] = useState<string | null>(null)
  // publik: buka bulan terbaru yang sudah ada nilainya; admin: bulan berjalan
  const [latest, setLatest] = useState<string | null | undefined>(editable ? null : undefined)
  const month = sel ?? latest ?? defaultMonth(SCORE_MONTHS)
  const ready = latest !== undefined
  useEffect(() => {
    if (editable) return
    supabase.from('scores').select('month').order('month', { ascending: false }).limit(1)
      .then(({ data }) => setLatest(data?.[0]?.month ?? null))
  }, [editable])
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
  useEffect(() => { if (ready) load() }, [load, ready])

  const save = async (person_id: number, key: PKey, value: number | null) => {
    const { data, error } = await supabase.from('scores')
      .upsert({ person_id, month, [key]: value }, { onConflict: 'person_id,month' }).select().single()
    if (error) { toast('Gagal menyimpan: ' + error.message, 'err'); load(); return }
    setRows((r) => ({ ...r, [person_id]: data as Score }))
    toast('Tersimpan')
  }

  const items: Item[] = useMemo(() => {
    const filtered = people.filter((p) => group === 'semua' || p.gender === group)
    const ranked = [...filtered].sort((a, b) => (total(rows[b.id]) ?? -1) - (total(rows[a.id]) ?? -1))
    const rank = new Map<number, number>()
    ranked.forEach((p, i) => {
      const prev = ranked[i - 1]
      rank.set(p.id, i > 0 && total(rows[p.id]) === total(rows[prev.id]) ? rank.get(prev.id)! : i + 1)
    })
    // admin: urutan tetap agar baris tidak loncat saat mengetik; publik: urut peringkat
    return (editable ? filtered : ranked).map((p) => {
      const t = total(rows[p.id])
      return { p, s: rows[p.id], t, rank: t == null ? null : rank.get(p.id)! }
    })
  }, [people, rows, group, editable])

  const scoredItems = items.filter((i) => i.t != null)
  const podium = editable ? [] : scoredItems.slice(0, 3)
  const rest = editable ? items : items.filter((i) => !podium.includes(i))
  const last = Object.values(rows).filter((r) => r.updated_at).sort((a, b) => b.updated_at!.localeCompare(a.updated_at!))[0]

  return (
    <section>
      <div className="controls">
        <MonthRail months={SCORE_MONTHS} value={month} onChange={setMonth} />
        <Segmented label="Filter kelompok" value={group} onChange={setGroup}
          options={[{ value: 'semua', label: 'Semua' }, { value: 'putra', label: 'Putra' }, { value: 'putri', label: 'Putri' }]} />
      </div>
      {editable && <p className="hint">Ketik nilai 0–100, lalu tekan Enter atau pindah kolom. Perubahan tersimpan otomatis dan tercatat atas nama Anda.</p>}
      {error && <p className="err" role="alert">Data belum bisa dimuat: {error}</p>}

      {loading ? <Skeleton /> : (!editable && scoredItems.length === 0) ? (
        <Empty title={`Belum ada nilai untuk ${monthLabel(month)}`} hint="Coba pilih bulan lain. Nilai diisi oleh admin setelah penilaian bulanan selesai." />
      ) : (
        <>
          {podium.length > 0 && (
            <div className="podium">
              {podium.map((it, i) => (
                <article key={it.p.id} className={`pod p${i + 1}`}>
                  <span className="pod-rank" aria-label={`Peringkat ${it.rank}`}>{it.rank}</span>
                  <div className="pod-main">
                    <h3>{it.p.name}</h3>
                    <span className={'dot ' + it.p.gender}>{it.p.gender}</span>
                  </div>
                  <div className="pod-total"><b>{show(it.t)}</b><small>nilai akhir</small></div>
                  <div className="pod-mini">
                    {POINTS.map((pt) => <span key={pt.key} title={`${pt.aspek}: ${it.s?.[pt.key] ?? '–'}`}>{it.s?.[pt.key] ?? '–'}</span>)}
                  </div>
                </article>
              ))}
            </div>
          )}
          <ul className="rows">
            {rest.map((it) => (
              <li key={it.p.id} className="srow">
                <span className="rk">{it.rank ?? '–'}</span>
                <div className="who"><b>{it.p.name}</b><span className={'dot ' + it.p.gender}>{it.p.gender}</span></div>
                <div className="chips">
                  {POINTS.map((pt) => {
                    const v = it.s?.[pt.key] ?? null
                    return (
                      <div key={pt.key} className={'chip ' + heat(v)} title={pt.indikator}>
                        <small>{pt.short}</small>
                        {editable
                          ? <NumInput value={v} max={100} step={0.5} label={`${pt.aspek} ${it.p.name}`} onSave={(x) => save(it.p.id, pt.key, x)} />
                          : <b>{v ?? '–'}</b>}
                      </div>
                    )
                  })}
                </div>
                <div className="tot"><small>Total</small><b>{show(it.t)}</b></div>
                {editable && <p className="last">{it.s?.updated_by ? `Terakhir diedit ${it.s.updated_by}, ${ago(it.s.updated_at!)}` : 'Belum pernah diisi'}</p>}
              </li>
            ))}
          </ul>
          {editable && last && <p className="muted">Perubahan terakhir bulan ini oleh {last.updated_by}, {ago(last.updated_at!)}.</p>}
        </>
      )}

      <details className="legend">
        <summary>Arti kelima poin penilaian</summary>
        <dl>
          {POINTS.map((p, i) => (
            <div key={p.key}><dt>{i + 1}. {p.aspek}</dt><dd>{p.indikator}</dd></div>
          ))}
        </dl>
        <p className="muted">Nilai akhir adalah rata-rata kelima poin. Warna: hijau tua 85 ke atas, hijau muda 80–84, kuning di bawah 80.</p>
      </details>
    </section>
  )
}
