import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Sidebar({ items }) {
  const [open, setOpen] = useState(false)
  const { logout, user } = useAuth()
  const location = useLocation()
  const currentSection = new URLSearchParams(location.search).get('section')

  const handleNavClick = (section) => {
    setOpen(false)
    if (!section) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const target = document.getElementById(section)
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <button className="mobile-menu" aria-label="Toggle menu" onClick={() => setOpen(!open)}>
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <span className="brand-mark">IT</span>
          <div><strong>Support Desk</strong><small>Service Portal</small></div>
        </div>
        <nav>
          {items.map(({ to, label, icon: Icon, action }) => {
            if (action) {
              return (
                <button className="nav-item" onClick={logout} key={label}>
                  <Icon size={18} /><span>{label}</span>
                </button>
              )
            }
            const [path, queryString = ''] = to.split('?')
            const section = new URLSearchParams(queryString).get('section')
            return (
              <NavLink
                key={to}
                to={to}
                end={!section}
                className={() => {
                  const active = location.pathname === path &&
                    (section ? currentSection === section : !currentSection)
                  return `nav-item ${active ? 'active' : ''}`
                }}
                onClick={() => handleNavClick(section)}
              >
                <Icon size={18} /><span>{label}</span>
              </NavLink>
            )
          })}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{user?.name?.charAt(0) || user?.username?.charAt(0) || 'U'}</div>
          <div><strong>{user?.name || user?.username}</strong><small>{String(user?.role || '').toUpperCase()}</small></div>
        </div>
      </aside>
    </>
  )
}
