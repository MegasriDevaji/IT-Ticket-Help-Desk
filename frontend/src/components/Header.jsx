import { useEffect, useRef, useState } from 'react'
import { Bell, Search } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Header({ title, subtitle, search, onSearch, notifications = [] }) {
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const notificationRef = useRef(null)

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!notificationRef.current?.contains(event.target)) setNotificationsOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setNotificationsOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [])

  return (
    <header className="page-header">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      <div className="header-actions">
        {search !== undefined && (
          <label className="header-search">
            <Search size={17} />
            <input aria-label="Search tickets" value={search} onChange={(e) => onSearch(e.target.value)} placeholder="Search tickets..." />
          </label>
        )}
        <div className="notification-menu" ref={notificationRef}>
          <button
            className="icon-button notification-button"
            aria-label={`Notifications${notifications.length ? ` (${notifications.length})` : ''}`}
            aria-expanded={notificationsOpen}
            onClick={() => setNotificationsOpen((open) => !open)}
          >
            <Bell size={19} />
            {notifications.length > 0 && <span className="notification-count">{notifications.length > 9 ? '9+' : notifications.length}</span>}
          </button>
          {notificationsOpen && (
            <section className="notification-panel" aria-label="Notifications">
              <h2>Notifications</h2>
              {notifications.length ? notifications.map((item) => (
                <Link
                  className="notification-item"
                  key={item.id}
                  to={item.to}
                  onClick={() => setNotificationsOpen(false)}
                >
                  <strong>{item.title}</strong>
                  <small>{item.message}</small>
                </Link>
              )) : <p className="notification-empty">You’re all caught up.</p>}
            </section>
          )}
        </div>
      </div>
    </header>
  )
}
