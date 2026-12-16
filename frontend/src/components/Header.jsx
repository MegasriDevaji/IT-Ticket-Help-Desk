import { useEffect, useMemo, useRef, useState } from 'react'
import { Bell, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const getNotificationKey = (item) => `${item.id}:${item.version || item.title}:${item.message}`

export default function Header({ title, subtitle, search, onSearch, notifications = [] }) {
  const { user } = useAuth()
  const storageKey = `it_support_read_notifications_${user?.id || 'guest'}`
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [readKeys, setReadKeys] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey)) || []
    } catch {
      return []
    }
  })
  const notificationRef = useRef(null)

  useEffect(() => {
    try {
      setReadKeys(JSON.parse(sessionStorage.getItem(storageKey)) || [])
    } catch {
      setReadKeys([])
    }
  }, [storageKey])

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

  const readSet = useMemo(() => new Set(readKeys), [readKeys])
  const unreadCount = useMemo(
    () => notifications.filter((item) => !readSet.has(getNotificationKey(item))).length,
    [notifications, readSet]
  )

  const persistRead = (nextKeys) => {
    const unique = [...new Set(nextKeys)].slice(-100)
    setReadKeys(unique)
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(unique))
    } catch {
      // Ignore storage quota errors
    }
  }

  const markRead = (item) => persistRead([...readKeys, getNotificationKey(item)])
  const markAllRead = () => persistRead([...readKeys, ...notifications.map(getNotificationKey)])

  return (
    <header className="page-header">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      <div className="header-actions">
        {search !== undefined && (
          <label className="header-search">
            <Search size={17} />
            <input
              aria-label="Search tickets"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search tickets..."
            />
            {search && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => onSearch('')}
              >
                <X size={14} />
              </button>
            )}
          </label>
        )}
        <div className="notification-menu" ref={notificationRef}>
          <button
            type="button"
            className="icon-button notification-button"
            aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
            aria-expanded={notificationsOpen}
            onClick={() => setNotificationsOpen((open) => !open)}
          >
            <Bell size={19} />
            {unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>
          {notificationsOpen && (
            <section className="notification-panel" aria-label="Notifications">
              <div className="notification-panel-header">
                <h2>Notifications</h2>
                {unreadCount > 0 && (
                  <button type="button" className="notification-mark-read" onClick={markAllRead}>
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.length ? notifications.map((item) => {
                const isRead = readSet.has(getNotificationKey(item))
                const className = `notification-item ${isRead ? 'is-read' : 'is-unread'} ${item.highlight ? 'is-highlight' : ''}`
                const handleItemClick = () => {
                  markRead(item)
                  item.onClick?.()
                  setNotificationsOpen(false)
                }
                return item.to ? (
                  <Link
                    className={className}
                    key={item.id}
                    to={item.to}
                    onClick={handleItemClick}
                  >
                    <strong>{item.title}</strong>
                    <small>{item.message}</small>
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={className}
                    key={item.id}
                    onClick={handleItemClick}
                  >
                    <strong>{item.title}</strong>
                    <small>{item.message}</small>
                  </button>
                )
              }) : <p className="notification-empty">You’re all caught up.</p>}
            </section>
          )}
        </div>
      </div>
    </header>
  )
}
