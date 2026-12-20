'use client'
import { useEffect, useRef, useState } from 'react'
import { toast } from '@/lib/toast'
import type { MonthOpt } from '@/lib/config'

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

export function MonthRail({ months, value, onChange }: { months: MonthOpt[]; value: string; onChange: (k: string) => void }) {
  const active = useRef<HTMLButtonElement>(null)
  // geser hanya deretan tombol (bukan seluruh halaman) agar bulan terpilih terlihat di tengah
  useEffect(() => {
    const el = active.current, rail = el?.parentElement
    if (el && rail) rail.scrollTo({ left: el.offsetLeft - rail.clientWidth / 2 + el.clientWidth / 2 })
  }, [months.length, value])
  return (
    <div className="rail" role="group" aria-label="Pilih bulan">
      {months.map((m, i) => (
        <button key={m.key} ref={m.key === value ? active : undefined} aria-pressed={m.key === value}
          className={m.key === value ? 'on' : ''} onClick={() => onChange(m.key)}>
          {m.short}{i === 0 || months[i - 1].year !== m.year ? <small> {m.year}</small> : null}
        </button>
      ))}
    </div>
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
