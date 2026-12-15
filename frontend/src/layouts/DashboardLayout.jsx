import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'

export default function DashboardLayout({ items }) {
  return (
    <div className="dashboard-shell">
      <Sidebar items={items} />
      <main className="main-content"><Outlet /></main>
    </div>
  )
}
