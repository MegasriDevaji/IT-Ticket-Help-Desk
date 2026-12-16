import { Navigate, Route, Routes } from 'react-router-dom'
import { LayoutDashboard, PlusCircle, Ticket, Inbox, Briefcase, CircleCheck, Users, BarChart3, LogOut } from 'lucide-react'
import Login from './pages/Login.jsx'
import UserDashboard from './pages/UserDashboard.jsx'
import TechnicianDashboard from './pages/TechnicianDashboard.jsx'
import ManagerDashboard from './pages/ManagerDashboard.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import DashboardLayout from './layouts/DashboardLayout.jsx'

const userItems = [
  { to: '/user', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/user?section=raise', label: 'Raise Ticket', icon: PlusCircle },
  { to: '/user?section=tickets', label: 'My Tickets', icon: Ticket },
  { label: 'Logout', icon: LogOut, action: true },
]
const technicianItems = [
  { to: '/technician', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/technician?section=pending', label: 'Tickets to Accept', icon: Inbox },
  { to: '/technician?section=ongoing', label: 'My Ongoing Tickets', icon: Briefcase },
  { to: '/technician?section=resolved', label: 'Resolved Tickets', icon: CircleCheck },
  { label: 'Logout', icon: LogOut, action: true },
]
const managerItems = [
  { to: '/manager', label: 'Dashboard Overview', icon: LayoutDashboard },
  { to: '/manager?section=tickets', label: 'All Tickets', icon: Ticket },
  { to: '/manager?section=technicians', label: 'Technician Management', icon: Users },
  { to: '/manager?section=reports', label: 'Reports', icon: BarChart3 },
  { label: 'Logout', icon: LogOut, action: true },
]

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute roles={['user']} />}><Route element={<DashboardLayout items={userItems} />}><Route path="/user" element={<UserDashboard />} /></Route></Route>
      <Route element={<ProtectedRoute roles={['technician']} />}><Route element={<DashboardLayout items={technicianItems} />}><Route path="/technician" element={<TechnicianDashboard />} /></Route></Route>
      <Route element={<ProtectedRoute roles={['manager']} />}><Route element={<DashboardLayout items={managerItems} />}><Route path="/manager" element={<ManagerDashboard />} /></Route></Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
