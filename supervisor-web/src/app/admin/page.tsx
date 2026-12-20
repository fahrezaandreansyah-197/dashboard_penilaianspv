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

  const check = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return setSt({ status: 'out' })
    const { data } = await supabase.from('admins').select('name').eq('user_id', session.user.id).maybeSingle()
    setSt(data ? { status: 'ok', name: data.name } : { status: 'denied', email: session.user.email ?? '' })
  }
  useEffect(() => { check() }, [])

  const login = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setMsg('Email atau password salah.'); else check()
  }
  const logout = async () => { await supabase.auth.signOut(); setPassword(''); setSt({ status: 'out' }) }

  if (st.status === 'loading') return <div className="page"><p className="muted">Memuat…</p></div>
  if (st.status === 'ok') return (
    <>
      <div className="adminbar"><div className="adminbar-in">
        <span>Mode admin · masuk sebagai <b>{st.name}</b></span>
        <button className="mini" onClick={logout}>Keluar</button>
      </div></div>
      <Dashboard editable />
    </>
  )
  return (
    <form className="login" onSubmit={login}>
      <h2>Masuk sebagai admin</h2>
      <p className="muted">Hanya admin yang bisa mengubah nilai dan iuran. Peserta rapat cukup membuka halaman utama.</p>
      {st.status === 'denied' && <p className="err" role="alert">Akun {st.email} belum terdaftar sebagai admin. <button type="button" className="mini" onClick={logout}>Ganti akun</button></p>}
      <label>Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      {msg && <p className="err" role="alert">{msg}</p>}
      <button className="btn" type="submit">Masuk</button>
      <a href="/">Kembali ke halaman utama</a>
    </form>
  )
}

export default function AdminPage() {
  return (<Setup><Gate /></Setup>)
}
