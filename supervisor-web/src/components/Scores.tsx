'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { POINT_KEYS, ago, defaultMonthKey, monthLabel } from '@/lib/config'
import { useMeta } from '@/lib/meta'
import { toast } from '@/lib/toast'
import type { PKey, Person, Score } from '@/lib/types'
import { Card, Empty, MonthRail, NumInput, Segmented, Skeleton } from './Cells'

const total = (s?: Score) => {
  if (!s) return null
  const v = POINT_KEYS.map((k) => s[k])
  if (v.every((x) => x == null)) return null
  return v.reduce<number>((a, b) => a + (b ?? 0), 0) / 5   // sama dengan =SUM(C:G)/5 di Excel
}
const show = (n: number | null) => (n == null ? '–' : String(Number(n.toFixed(2))))
const heat = (v: number | null) => (v == null ? 'none' : v >= 85 ? 'hi' : v >= 80 ? 'mid' : 'lo')
type Group = 'semua' | 'putra' | 'putri'
type Item = { p: Person; s?: Score; rank: number | null; t: number | null }

export default function Scores({ editable }: { editable: boolean }) {
  const { indicators, scoreMonths } = useMeta()
  const [people, setPeople] = useState<Person[]>([])
  const [all, setAll] = useState<Score[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const [group, setGroup] = useState<Group>('semua')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const [p, s] = await Promise.all([
      supabase.from('people').select('*').eq('is_active', true).eq('is_scored', true).order('sort_no'),
      supabase.from('scores').select('*'),
    ])
    if (p.error || s.error) setError((p.error ?? s.error)!.message)
    else { setError(''); setPeople(p.data as Person[]); setAll(s.data as Score[]) }
    setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])

  const keys = scoreMonths.map((m) => m.key)
  const personIds = useMemo(() => new Set(people.map((p) => p.id)), [people])
  const latestWithData = useMemo(() => {
    const withData = new Set(all.filter((s) => total(s) != null && personIds.has(s.person_id)).map((s) => s.month))
    return keys.filter((k) => withData.has(k)).at(-1) ?? null
  }, [all, keys.join(), personIds])  // eslint-disable-line react-hooks/exhaustive-deps
  const month = sel && keys.includes(sel) ? sel : (editable ? null : latestWithData) ?? defaultMonthKey(keys)

  const rows = useMemo(() => Object.fromEntries(all.filter((s) => s.month === month).map((s) => [s.person_id, s])) as Record<number, Score>, [all, month])
  const inGroup = (p: Person) => group === 'semua' || p.gender === group
  const avgFor = (m: string, g: Group = group) => {
    const ts = people.filter((p) => g === 'semua' || p.gender === g)
      .map((p) => total(all.find((s) => s.month === m && s.person_id === p.id))).filter((x): x is number => x != null)
    return ts.length ? ts.reduce((a, b) => a + b, 0) / ts.length : null
  }

  const save = async (person_id: number, key: PKey, value: number | null) => {
    const { data, error } = await supabase.from('scores')
      .upsert({ person_id, month, [key]: value }, { onConflict: 'person_id,month' }).select().single()
    if (error) { toast('Gagal menyimpan: ' + error.message, 'err'); load(); return }
    setAll((a) => [...a.filter((s) => !(s.person_id === person_id && s.month === month)), data as Score])
    toast('Tersimpan')
  }

  const items: Item[] = useMemo(() => {
    const filtered = people.filter(inGroup)
    const ranked = [...filtered].sort((a, b) => (total(rows[b.id]) ?? -1) - (total(rows[a.id]) ?? -1))
    const rank = new Map<number, number>()
    ranked.forEach((p, i) => {
      const prev = ranked[i - 1]
      rank.set(p.id, i > 0 && total(rows[p.id]) === total(rows[prev.id]) ? rank.get(prev.id)! : i + 1)
    })
    return (editable ? filtered : ranked).map((p) => {
      const t = total(rows[p.id])
      return { p, s: rows[p.id], t, rank: t == null ? null : rank.get(p.id)! }
    })
  }, [people, rows, group, editable])  // eslint-disable-line react-hooks/exhaustive-deps

  const scored = items.filter((i) => i.t != null)
  const podium = editable ? [] : scored.slice(0, 3)
  const rest = editable ? items : items.filter((i) => !podium.includes(i))
  const avg = scored.length ? scored.reduce((a, i) => a + i.t!, 0) / scored.length : null
  const best = [...scored].sort((a, b) => b.t! - a.t!)[0]
  const prevKey = [...keys].reverse().find((k) => k < month && avgFor(k) != null)
  const prevAvg = prevKey ? avgFor(prevKey) : null
  const delta = avg != null && prevAvg != null ? avg - prevAvg : null
  const last = Object.values(rows).filter((r) => r.updated_at).sort((a, b) => b.updated_at!.localeCompare(a.updated_at!))[0]
  const aPutra = avgFor(month, 'putra'), aPutri = avgFor(month, 'putri')

  return (
    <>
      {error && <p className="err" role="alert">Data belum bisa dimuat: {error}</p>}
      <div className="grid3">
        <div className="hero">
          <small>Rata-rata nilai {monthLabel(month)}</small>
          <b>{show(avg)}</b>
          <div className="hero-foot">
            {delta != null && <span className={'delta ' + (delta >= 0 ? 'up' : 'down')}>{delta >= 0 ? '+' : ''}{delta.toFixed(1)} dari {monthLabel(prevKey!).split(' ')[0]}</span>}
            {best && <span>Tertinggi: {best.p.name} ({show(best.t)})</span>}
          </div>
        </div>
        <Card title="Sudah dinilai">
          <div className="bignum"><b>{scored.length}</b><span>dari {items.length} supervisor</span></div>
          <div className="prog" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={scored.length}>
            <i style={{ width: `${items.length ? (scored.length / items.length) * 100 : 0}%` }} /></div>
          <div className="split"><div><small>Putra</small><b>{show(aPutra)}</b></div><div><small>Putri</small><b>{show(aPutri)}</b></div></div>
        </Card>
        <Card title="Rata-rata per bulan" hint="Klik batang untuk membuka bulannya">
          <div className="bars tall" role="list">
            {scoreMonths.map((m) => {
              const a = avgFor(m.key)
              return (
                <button key={m.key} role="listitem" className={'bar' + (m.key === month ? ' on' : '')} onClick={() => setSel(m.key)}
                  aria-label={`${m.label}: ${a == null ? 'belum ada nilai' : show(a)}`} title={`${m.label}: ${show(a)}`}>
                  <span className="track"><i style={{ ['--h' as string]: a == null ? 0 : Math.min(1, Math.max(0.04, (a - 60) / 40)) } as React.CSSProperties} /></span>
                  <small>{m.short}</small>
                </button>
              )
            })}
          </div>
        </Card>
      </div>

      <div className="controls">
        <MonthRail months={scoreMonths} value={month} onChange={setSel} />
        <Segmented label="Filter kelompok" value={group} onChange={setGroup}
          options={[{ value: 'semua', label: 'Semua' }, { value: 'putra', label: 'Putra' }, { value: 'putri', label: 'Putri' }]} />
      </div>
      {editable && <p className="hint">Ketik nilai 0–100, lalu tekan Enter atau pindah kolom. Setiap perubahan langsung tersimpan.</p>}

      {loading ? <Skeleton /> : (!editable && scored.length === 0) ? (
        <Empty title={`Belum ada nilai untuk ${monthLabel(month)}`} hint="Coba pilih bulan lain. Nilai diisi admin setelah penilaian bulanan selesai." />
      ) : (
        <>
          {podium.length > 0 && (
            <div className="podium">
              {podium.map((it, i) => (
                <article key={it.p.id} className={`pod p${i + 1}`}>
                  <span className="pod-rank" aria-label={`Peringkat ${it.rank}`}>{it.rank}</span>
                  <div className="pod-main"><h3>{it.p.name}</h3><span className={'dot ' + it.p.gender}>{it.p.gender}</span></div>
                  <div className="pod-total"><b>{show(it.t)}</b><small>nilai akhir</small></div>
                  <div className="pod-mini">
                    {indicators.map((pt, j) => <span key={pt.point} title={`${pt.aspect}: ${it.s?.[POINT_KEYS[j]] ?? '–'}`}>{it.s?.[POINT_KEYS[j]] ?? '–'}</span>)}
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
                  {indicators.map((pt, j) => {
                    const key = POINT_KEYS[j]
                    const v = it.s?.[key] ?? null
                    return (
                      <div key={pt.point} className={'chip ' + heat(v)} title={pt.description}>
                        <small>{pt.short}</small>
                        {editable
                          ? <NumInput value={v} max={100} step={0.5} label={`${pt.aspect} ${it.p.name}`} onSave={(x) => save(it.p.id, key, x)} />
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
          {indicators.map((p) => <div key={p.point}><dt>{p.point}. {p.aspect}</dt><dd>{p.description}</dd></div>)}
        </dl>
        <p className="muted">Nilai akhir adalah rata-rata kelima poin. Warna: teal tua 85 ke atas, teal muda 80–84, kuning di bawah 80.</p>
      </details>
    </>
  )
}
