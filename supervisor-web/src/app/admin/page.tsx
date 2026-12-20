'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Dashboard from '@/components/Dashboard'
import Setup from '@/components/Setup'

type State = { status: 'loading' } | { status: 'out' } | { status: 'denied'; email: string } | { status: 'ok'; name: string }

function Gate() {
  const [st, setSt] = useState<State>({ status: 'loading' })
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const check = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return setSt({ status: 'out' })
    const { data } = await supabase.from('admins').select('name').eq('user_id', session.user.id).maybeSingle()
    setSt(data ? { status: 'ok', name: data.name } : { status: 'denied', email: session.user.email ?? '' })
  }
  useEffect(() => { check() }, [])

  const login = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(''); setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setMsg('Email atau password salah.'); else check()
  }
  const logout = async () => { await supabase.auth.signOut(); setPassword(''); setSt({ status: 'out' }) }

  if (st.status === 'loading') return <p className="muted" style={{ padding: 24 }}>Memuat…</p>
  if (st.status === 'ok') return <Dashboard editable user={{ name: st.name, onLogout: logout }} />

  return (
    <div className="auth">
      <div className="auth-brand">
        <img src="/logo.png" alt="Logo Kosbaik" width={150} height={150} />
        <h1>Kosbaik</h1>
        <p>Ngekos bareng, baik bareng</p>
      </div>
      <div className="auth-form">
        <form className="login" onSubmit={login}>
          <img className="login-logo" src="/logo.png" alt="" width={56} height={56} />
          <h2>Masuk sebagai admin</h2>
          <p className="muted">Hanya admin yang bisa mengubah nilai dan iuran. Peserta rapat cukup membuka halaman utama.</p>
          {st.status === 'denied' && <p className="err" role="alert">Akun {st.email} belum terdaftar sebagai admin. <button type="button" className="mini" onClick={logout}>Ganti akun</button></p>}
          <label>Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {msg && <p className="err" role="alert">{msg}</p>}
          <button className="btn wide" type="submit" disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>
          <a href="/">Kembali ke halaman utama</a>
        </form>
      </div>
    </div>
  )
}

export default function AdminPage() {
  return (<Setup><Gate /></Setup>)
}
