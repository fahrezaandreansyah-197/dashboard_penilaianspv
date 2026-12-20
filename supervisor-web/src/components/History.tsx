'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { FIELD_LABEL, ago, fmtTime, monthLabel } from '@/lib/config'
import type { LogRow } from '@/lib/types'
import { Empty, Skeleton } from './Cells'

const val = (field: string, v: string | null) => {
  if (v == null || v === '') return 'kosong'
  if (field === 'is_free') return v === 'true' ? 'Ya' : 'Tidak'
  if (field === 'paid_amount' || field === 'amount') return 'Rp ' + Number(v).toLocaleString('id-ID')
  return String(Number(v)) === 'NaN' ? v : String(Number(v))
}

export default function History() {
  const [rows, setRows] = useState<LogRow[]>([])
  const [error, setError] = useState('')
  const [limit, setLimit] = useState(100)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(limit)
      .then(({ data, error }) => {
        if (error) setError(error.message); else setRows(data as LogRow[])
        setLoading(false)
      })
  }, [limit])

  return (
    <section>
      {rows[0] && (
        <div className="stats"><div className="stat main"><small>Terakhir diedit oleh</small><b>{rows[0].editor}</b>
          <span>{fmtTime(rows[0].at)}</span></div></div>
      )}
      {error && <p className="err" role="alert">Riwayat belum bisa dimuat: {error}</p>}
      {loading ? <Skeleton /> : rows.length === 0 ? (
        <Empty title="Belum ada perubahan" hint="Setiap nilai atau iuran yang diubah admin akan tercatat di sini." />
      ) : (
        <ol className="feed">
          {rows.map((r) => (
            <li key={r.id}>
              <span className="av" aria-hidden>{r.editor.slice(0, 1).toUpperCase()}</span>
              <div>
                <p><b>{r.editor}</b> mengubah {FIELD_LABEL[r.field] ?? r.field} <b>{r.person_name}</b>
                  <span className="muted"> · {r.table_name === 'scores' ? 'Penilaian' : 'Iuran'} {monthLabel(r.month)}</span></p>
                <p className="diff"><s>{val(r.field, r.old_value)}</s> <span aria-label="menjadi">→</span> <b>{val(r.field, r.new_value)}</b></p>
                <time className="muted" dateTime={r.at} title={fmtTime(r.at)}>{ago(r.at)}</time>
              </div>
            </li>
          ))}
        </ol>
      )}
      {rows.length >= limit && <button className="btn ghost" onClick={() => setLimit(limit + 200)}>Tampilkan lebih banyak</button>}
    </section>
  )
}
