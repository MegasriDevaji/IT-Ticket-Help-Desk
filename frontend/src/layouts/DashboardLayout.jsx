import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'

export default function DashboardLayout({ items }) {
  const { pathname, hash, key } = useLocation()

  useEffect(() => {
    if (!hash) return undefined

    let attempts = 0
    let timeout
    const scrollToSection = () => {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else if (attempts < 30) {
        attempts += 1
        timeout = window.setTimeout(scrollToSection, 100)
      }
    }
    scrollToSection()
    return () => window.clearTimeout(timeout)
  }, [pathname, hash, key])

  return (
    <div className="dashboard-shell">
      <Sidebar items={items} />
      <main className="main-content"><Outlet /></main>
    </div>
  )
}
