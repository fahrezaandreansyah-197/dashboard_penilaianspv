'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { BOOL_FIELDS, FIELD_LABEL, MARK_LABEL, SETTING_LABEL, TABLE_LABEL, ago, fmtTime, monthLabel } from '@/lib/config'
import type { LogRow } from '@/lib/types'
import { toast } from '@/lib/toast'
import { Card, Empty, Skeleton } from './Cells'

const val = (field: string, v: string | null) => {
  if (v == null || v === '') return 'kosong'
  if (field === 'mark') return MARK_LABEL[v] ?? v
  if (BOOL_FIELDS.has(field)) return v === 'true' ? 'Ya' : 'Tidak'
  if (field === 'paid_amount' || field === 'amount') return 'Rp ' + Number(v).toLocaleString('id-ID')
  if (/^-?\d+(\.\d+)?$/.test(v)) return String(Number(v))
  return v.length > 60 ? v.slice(0, 57) + '…' : v
}

function describe(r: LogRow): { text: React.ReactNode; diff?: boolean } {
  const who = <b>{r.editor}</b>
  const f = FIELD_LABEL[r.field] ?? r.field
  switch (r.table_name) {
    case 'scores':
    case 'dues':
      return { diff: true, text: <>{who} mengubah {f} <b>{r.person_name}</b><span className="muted"> · {TABLE_LABEL[r.table_name]} {monthLabel(r.month)}</span></> }
    case 'people':
      if (r.field === 'dibuat') return { text: <>{who} menambah supervisor <b>{r.person_name}</b></> }
      if (r.field === 'dihapus') return { text: <>{who} menghapus supervisor <b>{r.person_name}</b></> }
      return { diff: true, text: <>{who} mengubah {f} supervisor <b>{r.person_name}</b></> }
    case 'indicators':
      return { diff: true, text: <>{who} mengubah {f} <b>{r.person_name}</b></> }
    case 'months': {
      const m = monthLabel(r.person_name)
      if (r.field === 'dibuat') return { text: <>{who} menambah bulan <b>{m}</b></> }
      if (r.field === 'dihapus') return { text: <>{who} menghapus bulan <b>{m}</b> dari pilihan</> }
      return { diff: true, text: <>{who} mengubah {f} bulan <b>{m}</b></> }
    }
    case 'audit_log':
      return { text: <>{who} menghapus seluruh riwayat edit sebelumnya</> }
    default:
      return { diff: true, text: <>{who} mengubah pengaturan <b>{SETTING_LABEL[r.person_name ?? ''] ?? r.person_name}</b></> }
  }
}

export default function History() {
  const [rows, setRows] = useState<LogRow[]>([])
  const [error, setError] = useState('')
  const [limit, setLimit] = useState(100)
  const [loading, setLoading] = useState(true)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(limit)
      .then(({ data, error }) => {
        if (error) setError(error.message); else setRows(data as LogRow[])
        setLoading(false)
      })
  }, [limit, tick])

  const clear = async () => {
    if (!confirm('Hapus SELURUH riwayat edit? Tindakan ini tidak bisa dibatalkan. Yang tersisa hanya catatan bahwa Anda menghapusnya.')) return
    const { error } = await supabase.rpc('clear_audit_log')
    if (error) { toast('Gagal menghapus riwayat: ' + error.message, 'err'); return }
    toast('Riwayat dihapus'); setTick((t) => t + 1)
  }

  return (
    <>
      {rows[0] && (
        <div className="grid3 one">
          <div className="hero"><small>Terakhir diedit oleh</small><b>{rows[0].editor}</b>
            <div className="hero-foot"><span>{fmtTime(rows[0].at)}</span></div></div>
        </div>
      )}
      {rows.length > 0 && <div className="hist-act"><button className="btn ghost danger-btn" onClick={clear}>Hapus semua riwayat</button></div>}
      {error && <p className="err" role="alert">Riwayat belum bisa dimuat: {error}</p>}
      {loading ? <Skeleton /> : rows.length === 0 ? (
        <Empty title="Belum ada perubahan" hint="Setiap perubahan yang dilakukan admin akan tercatat di sini." />
      ) : (
        <Card title="Semua perubahan" hint="Yang terbaru di atas">
          <ol className="feed">
            {rows.map((r) => {
              const d = describe(r)
              return (
                <li key={r.id}>
                  <span className="av" aria-hidden>{r.editor.slice(0, 1).toUpperCase()}</span>
                  <div>
                    <p>{d.text}</p>
                    {d.diff && <p className="diff"><s>{val(r.field, r.old_value)}</s> <span aria-label="menjadi">→</span> <b>{val(r.field, r.new_value)}</b></p>}
                    <time className="muted" dateTime={r.at} title={fmtTime(r.at)}>{ago(r.at)}</time>
                  </div>
                </li>
              )
            })}
          </ol>
        </Card>
      )}
      {rows.length >= limit && <button className="btn ghost" onClick={() => setLimit(limit + 200)}>Tampilkan lebih banyak</button>}
    </>
  )
}
