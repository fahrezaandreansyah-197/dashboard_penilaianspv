'use client'
import Icon from './Icons'

export type NavItem = { key: string; label: string; icon: string }

export default function Shell({ items, tab, onTab, title, subtitle, period, admin, children }: {
  items: NavItem[]; tab: string; onTab: (k: string) => void
  title: string; subtitle: string; period: string
  admin?: { name: string; onLogout: () => void }
  children: React.ReactNode
}) {
  return (
    <div className="app">
      <aside className="side">
        <div className="brand">
          <img src="/logo.png" alt="Logo Kosbaik" width={46} height={46} />
          <div><b>Kosbaik</b><small>Performa &amp; iuran supervisor</small></div>
        </div>
        <nav aria-label="Menu utama">
          {items.map((it, i) => (
            <button key={it.key} className={'nav' + (tab === it.key ? ' on' : '') + (admin && i === 2 ? ' sep' : '')}
              aria-current={tab === it.key ? 'page' : undefined} onClick={() => onTab(it.key)}>
              <Icon name={it.icon} /><span>{it.label}</span>
            </button>
          ))}
        </nav>
        {admin && (
          <div className="side-foot">
            <div className="me"><span className="av">{admin.name.slice(0, 1).toUpperCase()}</span>
              <div><b>{admin.name}</b><small>Admin</small></div></div>
            <button className="ghost-btn" onClick={admin.onLogout}><Icon name="logout" size={16} /> Keluar</button>
          </div>
        )}
      </aside>

      <div className="main">
        <header className="mtop">
          <img src="/logo.png" alt="Logo Kosbaik" width={36} height={36} />
          <b>Kosbaik</b>
          {admin && <button className="ghost-btn" onClick={admin.onLogout}>Keluar</button>}
        </header>
        <nav className="mnav" aria-label="Menu utama">
          {items.map((it) => (
            <button key={it.key} className={tab === it.key ? 'on' : ''} aria-current={tab === it.key ? 'page' : undefined}
              onClick={() => onTab(it.key)}><Icon name={it.icon} size={17} />{it.label}</button>
          ))}
        </nav>
        <div className="content">
          <div className="ph">
            <div><h1>{title}</h1><p>{subtitle}</p></div>
            <span className="period">Periode {period}</span>
          </div>
          {admin && <p className="adminnote">Mode admin: semua perubahan tersimpan otomatis dan tercatat atas nama {admin.name}.</p>}
          {children}
        </div>
      </div>
    </div>
  )
}
