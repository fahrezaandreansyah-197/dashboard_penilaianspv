'use client'
import { useEffect, useState } from 'react'

export function NumInput({ value, onSave, max, step = 1 }: {
  value: number | null; onSave: (v: number | null) => void; max?: number; step?: number
}) {
  const [v, setV] = useState(value == null ? '' : String(value))
  useEffect(() => setV(value == null ? '' : String(value)), [value])
  const commit = () => {
    const next = v.trim() === '' ? null : Number(v)
    if (next !== null && (Number.isNaN(next) || next < 0 || (max !== undefined && next > max))) {
      alert(`Isi angka 0${max !== undefined ? ' sampai ' + max : ' atau lebih'}.`)
      setV(value == null ? '' : String(value))
      return
    }
    if (next !== value) onSave(next)
  }
  return (
    <input className="cell" type="number" inputMode="decimal" step={step} min={0} max={max}
      value={v} onChange={(e) => setV(e.target.value)} onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
  )
}

export function MonthSelect({ months, value, onChange }: {
  months: { key: string; label: string }[]; value: string; onChange: (k: string) => void
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Pilih bulan">
      {months.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
    </select>
  )
}
