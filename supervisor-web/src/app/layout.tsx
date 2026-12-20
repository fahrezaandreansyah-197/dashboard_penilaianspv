import './globals.css'
import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'Performa & Iuran Supervisor 2026-2027',
  description: 'Penilaian performa dan iuran wajib supervisor Kosbaik periode 2026-2027',
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0e4d3f' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <header className="masthead">
          <div className="masthead-in">
            <h1>Performa &amp; Iuran Supervisor</h1>
            <p>Kosbaik, periode 2026–2027</p>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  )
}
