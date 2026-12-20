export type Person = {
  id: number
  name: string
  gender: 'putra' | 'putri'
  sort_no: number
  is_scored: boolean
  is_active: boolean
}
export type Mark = 'juara1' | 'juara2' | 'juara3' | 'kuning' | 'merah'
export type PKey = 'p1' | 'p2' | 'p3' | 'p4' | 'p5'
export type Score = {
  person_id: number
  month: string
  p1: number | null
  p2: number | null
  p3: number | null
  p4: number | null
  p5: number | null
  mark: Mark | null
  updated_by: string | null
  updated_at: string | null
}
export type Due = {
  person_id: number
  month: string
  amount: number | null
  is_free: boolean
  paid_amount: number | null
  paid_date: string | null
  updated_by: string | null
  updated_at: string | null
}
export type Indicator = { point: number; aspect: string; short: string; description: string }
export type MonthRow = { key: string; has_scores: boolean; has_dues: boolean }
export type LogRow = {
  id: number
  at: string
  editor: string
  table_name: string
  person_name: string | null
  month: string | null
  field: string
  old_value: string | null
  new_value: string | null
}
