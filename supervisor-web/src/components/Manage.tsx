'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { monthLabel, periodStart, toMonthOpt } from '@/lib/config'
import { useMeta } from '@/lib/meta'
import { toast } from '@/lib/toast'
import type { MonthRow, Person } from '@/lib/types'
import { Card, Skeleton, TextInput } from './Cells'
import Icon from './Icons'

const fail = (msg: string) =>
  toast(/duplicate|unique/i.test(msg) ? 'Nama itu sudah dipakai supervisor lain.' : 'Gagal menyimpan: ' + msg, 'err')

/* ───────────── Supervisor ───────────── */
export function PeoplePanel() {
  const [people, setPeople] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [gender, setGender] = useState<'putra' | 'putri'>('putra')
  const [scored, setScored] = useState(true)

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('people').select('*').order('sort_no')
    if (error) fail(error.message); else setPeople(data as Person[])
    setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])

  const upd = async (id: number, patch: Partial<Person>) => {
    const { error } = await supabase.from('people').update(patch).eq('id', id)
    if (error) fail(error.message); else toast('Tersimpan')
    load()
  }
  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    const sort_no = Math.max(0, ...people.map((p) => p.sort_no)) + 1
    const { error } = await supabase.from('people').insert({ name: n, gender, sort_no, is_scored: scored })
    if (error) { fail(error.message); return }
    setName(''); toast(`${n} ditambahkan`); load()
  }
  const move = async (p: Person, dir: -1 | 1) => {
    const list = people.filter((x) => x.gender === p.gender)
    const other = list[list.findIndex((x) => x.id === p.id) + dir]
    if (!other) return
    const [a, b] = await Promise.all([
      supabase.from('people').update({ sort_no: other.sort_no }).eq('id', p.id),
      supabase.from('people').update({ sort_no: p.sort_no }).eq('id', other.id),
    ])
    if (a.error || b.error) fail((a.error ?? b.error)!.message)
    load()
  }
  const remove = async (p: Person) => {
    if (!window.confirm(`Hapus ${p.name} secara permanen?\n\nSeluruh nilai dan iuran ${p.name} ikut terhapus dan tidak bisa dikembalikan.\nJika hanya ingin menyembunyikan, hilangkan centang "Aktif".`)) return
    const { error } = await supabase.from('people').delete().eq('id', p.id)
    if (error) fail(error.message); else toast(`${p.name} dihapus`)
    load()
  }

  return (
    <>
      <Card title="Tambah supervisor / pengurus" hint="Yang “dinilai” muncul di tab Penilaian. Yang tidak dinilai hanya muncul di tab Iuran.">
        <form className="addrow" onSubmit={add}>
          <input className="field" placeholder="Nama" aria-label="Nama baru" value={name} onChange={(e) => setName(e.target.value)} required />
          <select className="field" aria-label="Kelompok" value={gender} onChange={(e) => setGender(e.target.value as 'putra' | 'putri')}>
            <option value="putra">Putra</option><option value="putri">Putri</option>
          </select>
          <label className="chk"><input type="checkbox" checked={scored} onChange={(e) => setScored(e.target.checked)} /> Ikut dinilai</label>
          <button className="btn" type="submit"><Icon name="plus" size={16} /> Tambah</button>
        </form>
      </Card>
      {loading ? <Skeleton /> : (['putra', 'putri'] as const).map((g) => {
        const list = people.filter((p) => p.gender === g)
        return (
          <Card key={g} title={`${g === 'putra' ? 'Putra' : 'Putri'} (${list.length})`} className="flush">
            <div className="scroll">
              <table className="mtable">
                <thead><tr><th>Urutan</th><th className="left">Nama</th><th>Kelompok</th><th>Dinilai</th><th>Aktif</th><th /></tr></thead>
                <tbody>
                  {list.map((p, i) => (
                    <tr key={p.id} className={p.is_active ? '' : 'off'}>
                      <td><span className="mv">
                        <button aria-label={`Naikkan ${p.name}`} disabled={i === 0} onClick={() => move(p, -1)}><Icon name="up" size={16} /></button>
                        <button aria-label={`Turunkan ${p.name}`} disabled={i === list.length - 1} onClick={() => move(p, 1)}><Icon name="down" size={16} /></button>
                      </span></td>
                      <td className="left"><TextInput value={p.name} label={`Nama ${p.name}`} onSave={(v) => upd(p.id, { name: v })} /></td>
                      <td><select className="field sm" aria-label={`Kelompok ${p.name}`} value={p.gender} onChange={(e) => upd(p.id, { gender: e.target.value as 'putra' | 'putri' })}>
                        <option value="putra">Putra</option><option value="putri">Putri</option></select></td>
                      <td><input type="checkbox" aria-label={`${p.name} dinilai`} checked={p.is_scored} onChange={(e) => upd(p.id, { is_scored: e.target.checked })} /></td>
                      <td><input type="checkbox" aria-label={`${p.name} aktif`} checked={p.is_active} onChange={(e) => upd(p.id, { is_active: e.target.checked })} /></td>
                      <td><button className="icon-btn danger" aria-label={`Hapus ${p.name}`} onClick={() => remove(p)}><Icon name="trash" size={16} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      })}
      <p className="muted">Nonaktifkan (hilangkan centang “Aktif”) bagi yang sudah tidak menjabat: namanya disembunyikan dari semua tampilan, tetapi nilai dan iurannya tetap tersimpan.</p>
    </>
  )
}

/* ───────────── Poin penilaian ───────────── */
export function PointsPanel() {
  const { indicators, reload } = useMeta()
  const save = async (point: number, patch: Partial<{ aspect: string; short: string; description: string }>) => {
    const cur = indicators.find((i) => i.point === point)!
    const { error } = await supabase.from('indicators').upsert({ ...cur, ...patch }, { onConflict: 'point' })
    if (error) toast('Gagal menyimpan: ' + error.message, 'err'); else toast('Tersimpan')
    reload()
  }
  return (
    <>
      <p className="hint">Ada 5 poin penilaian. Ubah nama aspek dan penjelasannya di sini. Perubahan langsung tampil di tabel nilai dan di penjelasan poin.</p>
      {indicators.map((i) => (
        <Card key={i.point} title={`Poin ${i.point}`}>
          <div className="formgrid">
            <label>Aspek<TextInput value={i.aspect} label={`Aspek poin ${i.point}`} onSave={(v) => save(i.point, { aspect: v })} /></label>
            <label>Singkatan di tabel<TextInput value={i.short} label={`Singkatan poin ${i.point}`} onSave={(v) => save(i.point, { short: v })} /></label>
            <label className="wide">Indikator penilaian<TextInput multiline value={i.description} label={`Indikator poin ${i.point}`} onSave={(v) => save(i.point, { description: v })} /></label>
          </div>
        </Card>
      ))}
    </>
  )
}

/* ───────────── Bulan ───────────── */
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember']
const keyOf = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`

export function MonthsPanel() {
  const { months, reload } = useMeta()
  const sorted = useMemo(() => [...months].sort((a, b) => a.key.localeCompare(b.key)), [months])
  const latest = sorted.at(-1)?.key
  const nextMonth = useMemo(() => {
    if (!latest) return { y: new Date().getFullYear(), m: 8 }
    const [y, m] = latest.split('-').map(Number)
    return m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 }
  }, [latest])
  const [m, setM] = useState<number | null>(null)
  const [y, setY] = useState<number | null>(null)
  const mm = m ?? nextMonth.m, yy = y ?? nextMonth.y

  const groups = useMemo(() => {
    const g = new Map<number, MonthRow[]>()
    sorted.forEach((r) => { const s = periodStart(r.key); g.set(s, [...(g.get(s) ?? []), r]) })
    return [...g.entries()].sort((a, b) => b[0] - a[0])
  }, [sorted])
  const nextStart = groups.length ? Math.max(...groups.map(([s]) => s)) + 1 : new Date().getFullYear()

  const done = async (error: { message: string } | null, ok: string) => {
    if (error) toast('Gagal menyimpan: ' + error.message, 'err'); else toast(ok)
    reload()
  }
  const addOne = async () => {
    const key = keyOf(yy, mm)
    if (months.some((r) => r.key === key)) { toast(`${monthLabel(key)} sudah ada.`, 'err'); return }
    await done((await supabase.from('months').insert({ key, has_scores: true, has_dues: true })).error, `${monthLabel(key)} ditambahkan`)
    setM(null); setY(null)
  }
  const addPeriod = async () => {
    if (!confirm(`Tambah periode ${nextStart}–${nextStart + 1} (Agustus ${nextStart} sampai Juli ${nextStart + 1})? 12 bulan akan ditambahkan.`)) return
    const rows = Array.from({ length: 12 }, (_, i) => {
      const idx = 7 + i
      return { key: keyOf(nextStart + Math.floor(idx / 12), (idx % 12) + 1), has_scores: true, has_dues: i >= 2 }
    })
    await done((await supabase.from('months').upsert(rows, { onConflict: 'key', ignoreDuplicates: true })).error, `Periode ${nextStart}–${nextStart + 1} ditambahkan`)
  }
  const delPeriod = async (s: number, rows: MonthRow[]) => {
    if (!confirm(`Hapus seluruh periode ${s}–${s + 1} (${rows.length} bulan) dari pilihan bulan?\nNilai dan iuran yang sudah diisi tidak ikut terhapus.`)) return
    await done((await supabase.from('months').delete().in('key', rows.map((r) => r.key))).error, `Periode ${s}–${s + 1} dihapus dari pilihan`)
  }
  const delOne = async (key: string) => {
    if (!confirm(`Hapus ${monthLabel(key)} dari pilihan bulan? Nilai dan iuran bulan itu tidak terhapus.`)) return
    await done((await supabase.from('months').delete().eq('key', key)).error, `${monthLabel(key)} dihapus dari pilihan`)
  }

  return (
    <>
      <p className="hint">Bulan-bulan di bawah menjadi isi dropdown “Bulan” di tab Penilaian dan Iuran. Menghapus bulan atau periode hanya menyembunyikannya dari dropdown; nilai dan iuran yang sudah diisi tetap aman dan muncul lagi bila bulannya ditambahkan kembali.</p>
      <div className="grid2">
        <Card title="Tambah satu bulan">
          <div className="addrow">
            <select className="field sm" aria-label="Nama bulan" value={mm} onChange={(e) => setM(Number(e.target.value))}>
              {BULAN.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
            </select>
            <select className="field sm" aria-label="Tahun" value={yy} onChange={(e) => setY(Number(e.target.value))}>
              {Array.from({ length: 7 }, (_, i) => new Date().getFullYear() - 1 + i).map((t) => <option key={t}>{t}</option>)}
            </select>
            <button className="btn" onClick={addOne}><Icon name="plus" size={16} /> Tambah</button>
          </div>
        </Card>
        <Card title="Tambah periode berikutnya" hint={`12 bulan sekaligus, Agustus ${nextStart} – Juli ${nextStart + 1}. Iuran mulai Oktober.`}>
          <button className="btn" onClick={addPeriod}><Icon name="plus" size={16} /> Tambah periode {nextStart}–{nextStart + 1}</button>
        </Card>
      </div>
      {groups.length === 0 && <p className="muted">Belum ada bulan. Tambahkan di atas.</p>}
      {groups.map(([s, rows]) => (
        <Card key={s} title={`Periode ${s}–${s + 1}`} className="flush">
          <div className="card-act"><span className="muted">{rows.length} bulan</span>
            <button className="mini danger" onClick={() => delPeriod(s, rows)}>Hapus periode</button></div>
          <div className="scroll">
            <table className="mtable">
              <thead><tr><th className="left">Bulan</th><th>Penilaian</th><th>Iuran</th><th /></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key}>
                    <td className="left"><b>{toMonthOpt(r.key).label}</b></td>
                    <td><input type="checkbox" aria-label={`${r.key} penilaian`} checked={r.has_scores}
                      onChange={async (e) => done((await supabase.from('months').update({ has_scores: e.target.checked }).eq('key', r.key)).error, 'Tersimpan')} /></td>
                    <td><input type="checkbox" aria-label={`${r.key} iuran`} checked={r.has_dues}
                      onChange={async (e) => done((await supabase.from('months').update({ has_dues: e.target.checked }).eq('key', r.key)).error, 'Tersimpan')} /></td>
                    <td><button className="icon-btn danger" aria-label={`Hapus ${r.key} dari pilihan`} onClick={() => delOne(r.key)}><Icon name="trash" size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ))}
    </>
  )
}

/* ───────────── Pengaturan ───────────── */
export function SettingsPanel() {
  const { settings, reload } = useMeta()
  const save = async (key: string, value: string) => {
    const { error } = await supabase.from('settings').upsert({ key, value }, { onConflict: 'key' })
    if (error) toast('Gagal menyimpan: ' + error.message, 'err'); else toast('Tersimpan')
    reload()
  }
  return (
    <Card title="Pengaturan umum">
      <div className="formgrid">
        <label>Nama periode<small>Tampil di judul halaman, contoh 2026-2027</small>
          <TextInput value={settings.period_label} label="Nama periode" onSave={(v) => save('period_label', v)} /></label>
        <label>Iuran standar per bulan (Rp)<small>Dipakai tombol “Isi iuran standar” di tab Iuran</small>
          <TextInput value={settings.default_amount} label="Iuran standar" onSave={(v) => /^\d+$/.test(v) ? save('default_amount', v) : toast('Isi dengan angka saja, tanpa titik.', 'err')} /></label>
        <label>Arti tanda kuning<small>Tampil di samping nama yang diberi tanda kuning di tab Penilaian</small>
          <TextInput value={settings.flag_yellow_label} label="Arti tanda kuning" onSave={(v) => save('flag_yellow_label', v)} /></label>
        <label>Arti tanda merah<small>Tampil di samping nama yang diberi tanda merah</small>
          <TextInput value={settings.flag_red_label} label="Arti tanda merah" onSave={(v) => save('flag_red_label', v)} /></label>
        <label className="wide">Keperluan dana<small>Satu baris satu keperluan. Tampil di bawah tab Iuran.</small>
          <TextInput multiline value={settings.purposes} label="Keperluan dana" onSave={(v) => save('purposes', v)} /></label>
      </div>
    </Card>
  )
}
