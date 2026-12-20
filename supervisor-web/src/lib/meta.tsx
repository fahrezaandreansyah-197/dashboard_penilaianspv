'use client'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { DEFAULT_INDICATORS, DEFAULT_SETTINGS, toMonthOpt, type MonthOpt } from './config'
import type { Indicator, MonthRow } from './types'

type Meta = {
  ready: boolean
  indicators: Indicator[]
  months: MonthRow[]
  settings: Record<string, string>
  scoreMonths: MonthOpt[]
  duesMonths: MonthOpt[]
  reload: () => Promise<void>
}
const Ctx = createContext<Meta | null>(null)

// bila tabel belum ada (migrasi belum dijalankan) pakai rentang bawaan Agu 2026 - Jul 2027
const fallbackMonths = (): MonthRow[] =>
  Array.from({ length: 12 }, (_, i) => {
    const idx = 7 + i
    const y = 2026 + Math.floor(idx / 12)
    const m = (idx % 12) + 1
    return { key: `${y}-${String(m).padStart(2, '0')}`, has_scores: true, has_dues: y > 2026 || m >= 10 }
  })

export function MetaProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  const [indicators, setIndicators] = useState<Indicator[]>(DEFAULT_INDICATORS)
  const [months, setMonths] = useState<MonthRow[]>(fallbackMonths())
  const [settings, setSettings] = useState<Record<string, string>>(DEFAULT_SETTINGS)

  const reload = useCallback(async () => {
    const [i, m, s] = await Promise.all([
      supabase.from('indicators').select('*').order('point'),
      supabase.from('months').select('*').order('key'),
      supabase.from('settings').select('*'),
    ])
    if (!i.error) {
      const rows = i.data as Indicator[]
      setIndicators(DEFAULT_INDICATORS.map((d) => rows.find((r) => r.point === d.point) ?? d))
    }
    if (!m.error) setMonths(m.data as MonthRow[])
    if (!s.error) setSettings({ ...DEFAULT_SETTINGS, ...Object.fromEntries((s.data as { key: string; value: string }[]).map((r) => [r.key, r.value])) })
    setReady(true)
  }, [])
  useEffect(() => { reload() }, [reload])

  const value = useMemo<Meta>(() => ({
    ready, indicators, months, settings, reload,
    scoreMonths: months.filter((m) => m.has_scores).map((m) => toMonthOpt(m.key)),
    duesMonths: months.filter((m) => m.has_dues).map((m) => toMonthOpt(m.key)),
  }), [ready, indicators, months, settings, reload])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useMeta() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useMeta di luar MetaProvider')
  return v
}
