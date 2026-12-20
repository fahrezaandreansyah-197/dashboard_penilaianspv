import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Performa & Iuran Supervisor 2026-2027',
  description: 'Penilaian performa dan iuran wajib supervisor Kosbaik periode 2026-2027',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id"><body>
      <header><h1>Performa & Iuran Supervisor <small>2026-2027</small></h1></header>
      <main>{children}</main>
    </body></html>
  )
}
