'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { FIELD_LABEL, fmtTime, monthLabel } from '@/lib/config'
import type { LogRow } from '@/lib/types'

const val = (field: string, v: string | null) =>
  v == null || v === '' ? '(kosong)' : field === 'is_free' ? (v === 'true' ? 'Ya' : 'Tidak') : v

export default function History() {
  const [rows, setRows] = useState<LogRow[]>([])
  const [error, setError] = useState('')
  const [limit, setLimit] = useState(100)

  useEffect(() => {
    supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(limit)
      .then(({ data, error }) => (error ? setError(error.message) : setRows(data as LogRow[])))
  }, [limit])

  const last = rows[0]
  return (
    <section>
      {last && (
        <div className="cards"><div className="card"><span>Terakhir diedit oleh</span><b>{last.editor}</b>
          <small>{fmtTime(last.at)}</small></div></div>
      )}
      {error && <p className="err">Gagal memuat riwayat: {error}</p>}
      <div className="scroll">
        <table>
          <thead><tr><th className="left">Waktu</th><th className="left">Editor</th><th className="left">Data</th>
            <th className="left">Nama</th><th className="left">Bulan</th><th className="left">Kolom</th><th className="left">Perubahan</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="left">{fmtTime(r.at)}</td><td className="left"><b>{r.editor}</b></td>
                <td className="left">{r.table_name === 'scores' ? 'Penilaian' : 'Iuran'}</td>
                <td className="left">{r.person_name}</td><td className="left">{monthLabel(r.month)}</td>
                <td className="left">{FIELD_LABEL[r.field] ?? r.field}</td>
                <td className="left">{val(r.field, r.old_value)} → <b>{val(r.field, r.new_value)}</b></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7}>Belum ada perubahan.</td></tr>}
          </tbody>
        </table>
      </div>
      {rows.length >= limit && <button className="btn" onClick={() => setLimit(limit + 200)}>Tampilkan lebih banyak</button>}
    </section>
  )
}
