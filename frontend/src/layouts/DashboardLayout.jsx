import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'

export default function DashboardLayout({ items }) {
  const { pathname, search, hash, key } = useLocation()

  useEffect(() => {
    const section = new URLSearchParams(search).get('section') ||
      (hash ? decodeURIComponent(hash.slice(1)) : '')

    if (!section) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return undefined
    }

    const scrollToTarget = () => {
      const target = document.getElementById(section)
      if (!target) return false
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return true
    }

    if (scrollToTarget()) return undefined

    const observer = new MutationObserver(() => {
      if (scrollToTarget()) observer.disconnect()
    })
    observer.observe(document.body, { childList: true, subtree: true })

    const timeout = window.setTimeout(() => observer.disconnect(), 15000)
    return () => {
      observer.disconnect()
      window.clearTimeout(timeout)
    }
  }, [pathname, search, hash, key])

  return (
    <div className="dashboard-shell">
      <Sidebar items={items} />
      <main className="main-content"><Outlet /></main>
    </div>
  )
}
