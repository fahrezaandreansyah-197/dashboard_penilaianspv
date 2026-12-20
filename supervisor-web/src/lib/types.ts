export type Person = {
  id: number
  name: string
  gender: 'putra' | 'putri'
  sort_no: number
  is_scored: boolean
}
export type PKey = 'p1' | 'p2' | 'p3' | 'p4' | 'p5'
export type Score = {
  person_id: number
  month: string
  p1: number | null
  p2: number | null
  p3: number | null
  p4: number | null
  p5: number | null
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
