'use client'
import { useEffect, useRef, useState } from 'react'
import { toast } from '@/lib/toast'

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

type M = { key: string; label: string; short: string; year: number }

export function MonthRail({ months, value, onChange }: { months: M[]; value: string; onChange: (k: string) => void }) {
  const active = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    active.current?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [])
  const years = new Set(months.map((m) => m.year))
  return (
    <div className="rail" role="group" aria-label="Pilih bulan">
      {months.map((m, i) => (
        <button key={m.key} ref={m.key === value ? active : undefined} aria-pressed={m.key === value}
          className={m.key === value ? 'on' : ''} onClick={() => onChange(m.key)}>
          {m.short}{years.size > 1 && (i === 0 || months[i - 1].year !== m.year) ? <small> {m.year}</small> : null}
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
