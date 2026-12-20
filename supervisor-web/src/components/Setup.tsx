'use client'
import { configured } from '@/lib/supabase'

export default function Setup({ children }: { children: React.ReactNode }) {
  if (!configured) {
    return <p className="err">Supabase belum disetel. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY (lihat README).</p>
  }
  return <>{children}</>
}
