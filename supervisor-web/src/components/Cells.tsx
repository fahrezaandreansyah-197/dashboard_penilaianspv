'use client'
import { useEffect, useState } from 'react'
import { toast } from '@/lib/toast'
import { rupiah, toMonthOpt, type MonthOpt } from '@/lib/config'

export function NumInput({ value, onSave, max, step = 1, label }: {
  value: number | null; onSave: (v: number | null) => void; max?: number; step?: number; label: string
}) {
  const [v, setV] = useState(value == null ? '' : String(value))
  useEffect(() => setV(value == null ? '' : String(value)), [value])
  const commit = () => {
    const next = v.trim() === '' ? null : Number(v)
    if (next !== null && (Number.isNaN(next) || next < 0 || (max !== undefined && next > max))) {
      toast(`Isi angka antara 0 dan ${max ?? 'tak terbatas'}.`, 'err')
      setV(value == null ? '' : String(value))
      return
    }
    if (next !== value) onSave(next)
  }
  return (
    <input className="cell" type="number" inputMode="decimal" step={step} min={0} max={max}
      aria-label={label} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
  )
}

export function TextInput({ value, onSave, label, multiline, placeholder, className = '' }: {
  value: string; onSave: (v: string) => void; label: string; multiline?: boolean; placeholder?: string; className?: string
}) {
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  const commit = () => {
    const t = v.trim()
    if (!t) { toast('Isian ini tidak boleh kosong.', 'err'); setV(value); return }
    if (t !== value) onSave(t)
  }
  return multiline
    ? <textarea className={'field ' + className} aria-label={label} placeholder={placeholder} rows={3} value={v}
        onChange={(e) => setV(e.target.value)} onBlur={commit} />
    : <input className={'field ' + className} aria-label={label} placeholder={placeholder} value={v}
        onChange={(e) => setV(e.target.value)} onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
}

export function MonthSelect({ months, value, onChange }: { months: MonthOpt[]; value: string; onChange: (k: string) => void }) {
  const opts = months.some((m) => m.key === value) ? months : [...months, toMonthOpt(value)].sort((x, y) => x.key.localeCompare(y.key))
  return (
    <label className="monthsel">
      <span>Bulan</span>
      <select className="field" aria-label="Pilih bulan" value={value} onChange={(e) => onChange(e.target.value)}>
        {opts.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
      </select>
    </label>
  )
}

/** Isian uang: tampil "Rp 75.000", saat diketik hanya angka. */
export function RupiahInput({ value, onSave, label }: { value: number | null; onSave: (v: number | null) => void; label: string }) {
  const [focus, setFocus] = useState(false)
  const [v, setV] = useState('')
  const commit = () => {
    setFocus(false)
    const digits = v.replace(/\D/g, '')
    const next = digits === '' ? null : Number(digits)
    if (next !== value) onSave(next)
  }
  return (
    <input className="cell money" inputMode="numeric" aria-label={label} placeholder="Rp 0"
      value={focus ? v : value == null ? '' : rupiah(value)}
      onFocus={(e) => { setV(value == null ? '' : String(value)); setFocus(true); const t = e.target; setTimeout(() => t.select(), 0) }}
      onChange={(e) => setV(e.target.value.replace(/\D/g, ''))}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
  )
}

export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} aria-pressed={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

export function Skeleton({ rows = 6 }: { rows?: number }) {
  return <div className="skel" aria-hidden>{Array.from({ length: rows }, (_, i) => <span key={i} />)}</div>
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return <div className="empty"><b>{title}</b>{hint && <p>{hint}</p>}</div>
}

export function Card({ title, hint, children, className = '' }: { title?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={'card ' + className}>
      {title && <div className="card-h"><h2>{title}</h2>{hint && <p>{hint}</p>}</div>}
      {children}
    </section>
  )
}
