import { useCallback, useEffect, useState } from 'react'
import { LayoutDashboard, Tickets, Users, BarChart3, LogOut, Clock3, CircleCheck, CircleDashed, AlertTriangle } from 'lucide-react'
import Header from '../components/Header.jsx'
import StatCard from '../components/StatCard.jsx'
import TicketTable from '../components/TicketTable.jsx'
import TicketDetails from '../components/TicketDetails.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Loading from '../components/Loading.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PriorityBadge from '../components/PriorityBadge.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { ticketApi } from '../api/api.js'

export default function ManagerDashboard() {
  const [dashboard, setDashboard] = useState({})
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: '', category: '', technician: '', assignmentStatus: '', urgency: '', priority: '' })
  const [selected, setSelected] = useState(null)
  const [assignTicket, setAssignTicket] = useState(null)
  const [technicianId, setTechnicianId] = useState('')
  const [reason, setReason] = useState('')
  const [processing, setProcessing] = useState(false)

  const extractTickets = (data) => data?.tickets || data?.data?.tickets || data?.data || (Array.isArray(data) ? data : [])

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const [dashboardResponse, ticketsResponse] = await Promise.all([
        ticketApi.managerDashboard(),
        ticketApi.list({ search: search || undefined, ...filters }),
      ])
      setDashboard(dashboardResponse.data?.dashboard || dashboardResponse.data?.data || dashboardResponse.data || {})
      setTickets(extractTickets(ticketsResponse.data))
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [search, filters])

  useEffect(() => { load() }, [load])

  const assign = async () => {
    if (!technicianId || !reason.trim()) { setError('A technician and mandatory reason are required.'); return }
    setProcessing(true); setError('')
    try {
      await ticketApi.action(assignTicket._id || assignTicket.id, { action: assignTicket.assignedTechnician ? 'reassign' : 'assign', technicianId, reason: reason.trim() })
      setMessage('Assignment updated successfully.')
      setAssignTicket(null); setTechnicianId(''); setReason('')
      await load()
    } catch (e) { setError(e.message) } finally { setProcessing(false) }
  }

  const stats = dashboard.summary || dashboard
  const technicians = dashboard.technicians || dashboard.workload || []
  const ageing = dashboard.ageingTickets || dashboard.ageing || []
  const statusCounts = dashboard.statusCounts || {}
  const openTickets = tickets.filter((ticket) => !['Resolved', 'Closed'].includes(ticket.status))
  const maxWorkload = Math.max(1, ...technicians.map((item) => item.totalWorkload || item.total || item.acceptedOpenTickets || 0))
  const filtered = tickets.filter((ticket) => {
    const requester = ticket.requester?.name || ticket.requester?.username || ticket.requesterName || ''
    return (!search || `${ticket.title} ${requester}`.toLowerCase().includes(search.toLowerCase()))
      && (!filters.status || ticket.status === filters.status)
      && (!filters.category || ticket.category === filters.category)
      && (!filters.technician || (ticket.assignedTechnician?.name || ticket.assignedTechnician?.username || ticket.assignedTechnician) === filters.technician)
      && (!filters.assignmentStatus || ticket.assignmentStatus === filters.assignmentStatus)
      && (!filters.urgency || ticket.claimedUrgency === filters.urgency)
      && (!filters.priority || ticket.actualPriority === filters.priority)
  })

  return (
    <>
      <Header title="Manager overview" subtitle="Monitor support operations and technician capacity" search={search} onSearch={setSearch} />
      {message && <div className="toast success">{message}<button onClick={() => setMessage('')}>×</button></div>}
      {error && <div className="toast error">{error}<button onClick={() => setError('')}>×</button></div>}
      {loading ? <Loading /> : <>
        <section className="stats-grid manager-stats">
          <StatCard label="Total tickets" value={stats.totalTickets ?? stats.total ?? 0} icon={Tickets} tone="blue" />
          <StatCard label="New tickets" value={stats.newTickets ?? stats.new ?? statusCounts.New ?? 0} icon={CircleDashed} tone="orange" />
          <StatCard label="In progress" value={stats.inProgress ?? stats.inProgressTickets ?? statusCounts['In Progress'] ?? 0} icon={Clock3} tone="purple" />
          <StatCard label="Resolved" value={stats.resolved ?? stats.resolvedTickets ?? statusCounts.Resolved ?? 0} icon={CircleCheck} tone="green" />
          <StatCard label="Reopened" value={stats.reopened ?? statusCounts.Reopened ?? 0} icon={AlertTriangle} tone="red" />
          <StatCard label="Pending acceptance" value={stats.pendingAcceptance ?? 0} icon={InboxFallback} tone="orange" />
          <StatCard label="Unassigned" value={stats.unassigned ?? 0} icon={Users} tone="purple" />
          <StatCard label="Closed this month" value={stats.closedThisMonth ?? 0} icon={CircleCheck} tone="green" />
        </section>

        <section className="manager-grid">
          <article className="panel"><div className="panel-header"><div><span className="eyebrow">Capacity</span><h2>Technician workload</h2></div></div>
            {technicians.length ? <div className="workload-list">{technicians.map((item) => {
              const total = item.totalWorkload || item.total || ((item.acceptedOpenTickets || 0) + (item.pendingOffers || 0))
              return <div className="workload-item" key={item._id || item.id || item.name}><div className="workload-name"><div className="avatar">{item.name?.charAt(0) || item.username?.charAt(0) || 'T'}</div><div><strong>{item.name || item.username}</strong><small>{item.acceptedOpenTickets || 0} active · {item.pendingOffers || 0} pending</small></div><b>{total}</b></div><div className="progress"><span style={{ width: `${(total / maxWorkload) * 100}%` }} /></div><small>{item.resolvedTickets || 0} resolved</small></div>
            })}</div> : <EmptyState title="No technician data" description="Workload information will appear when technicians are available." />}
          </article>
          <article className="panel"><div className="panel-header"><div><span className="eyebrow">Service health</span><h2>Ticket ageing</h2></div></div>
            {ageing.length ? <div className="ageing-list">{ageing.map((ticket) => <button className="ageing-item" key={ticket._id || ticket.id} onClick={() => setSelected(ticket)}><span className="ageing-alert"><AlertTriangle size={16} /></span><div><strong>{ticket.title}</strong><small>{ticket.assignedTechnician?.name || ticket.assignedTechnician?.username || 'Unassigned'} · {ticket.category}</small></div><b>{ticket.ageInDays || ticket.age || 0}d</b></button>)}</div> : <EmptyState title="No ageing tickets" description="No tickets have crossed the configured threshold." />}
          </article>
        </section>

        <section className="panel" id="tickets"><div className="panel-header"><div><span className="eyebrow">Operations</span><h2>All tickets</h2></div></div>
          <div className="filter-bar">
            <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">Status</option><option>New</option><option>In Progress</option><option>Resolved</option><option>Reopened</option></select>
            <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}><option value="">Category</option><option>Hardware issue</option><option>Software issue</option><option>Credential and account issues</option></select>
            <select value={filters.assignmentStatus} onChange={(e) => setFilters({ ...filters, assignmentStatus: e.target.value })}><option value="">Assignment status</option><option>Pending</option><option>Accepted</option><option>Rejected</option><option>Unassigned</option></select>
            <select value={filters.urgency} onChange={(e) => setFilters({ ...filters, urgency: e.target.value })}><option value="">Claimed urgency</option><option>Low</option><option>Medium</option><option>High</option></select>
            <select value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}><option value="">Actual priority</option><option>Low</option><option>Medium</option><option>High</option></select>
          </div>
          {filtered.length ? <TicketTable tickets={filtered} columns="manager" onView={setSelected} onAction={setAssignTicket} /> : <EmptyState title="No matching tickets" description="Try changing the filters or search term." />}
        </section>

        <section className="manager-grid" id="reports">
          <article className="panel"><div className="panel-header"><div><span className="eyebrow">Status report</span><h2>Ticket distribution</h2></div></div><div className="status-bars">{Object.entries(statusCounts).length ? Object.entries(statusCounts).map(([status, count]) => <div key={status}><div><span>{status}</span><b>{count}</b></div><div className="progress"><span style={{ width: `${Math.min(100, (count / Math.max(1, tickets.length)) * 100)}%` }} /></div></div>) : <EmptyState title="No report data" />}</div></article>
          <article className="panel"><div className="panel-header"><div><span className="eyebrow">This month</span><h2>Resolution summary</h2></div></div><div className="report-number"><strong>{stats.closedThisMonth ?? 0}</strong><span>tickets closed</span></div><div className="report-metrics"><div><b>{ageing.length}</b><small>Ageing tickets</small></div><div><b>{openTickets.length}</b><small>Open tickets</small></div></div></article>
        </section>
      </>}
      <TicketDetails ticket={selected} role="manager" onClose={() => setSelected(null)} onChanged={load} />
      <ConfirmDialog open={!!assignTicket} title={assignTicket?.assignedTechnician ? 'Reassign ticket' : 'Assign ticket'} confirmLabel={assignTicket?.assignedTechnician ? 'Reassign' : 'Assign'} loading={processing} onClose={() => { setAssignTicket(null); setTechnicianId(''); setReason('') }} onConfirm={assign}>
        <p><strong>{assignTicket?.title}</strong></p>
        <label>Technician<select value={technicianId} onChange={(e) => setTechnicianId(e.target.value)}><option value="">Select technician</option>{technicians.map((item) => <option value={item._id || item.id} key={item._id || item.id}>{item.name || item.username}</option>)}</select></label>
        <label>Mandatory reason<textarea rows="4" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain this assignment or reassignment" /></label>
      </ConfirmDialog>
    </>
  )
}

function InboxFallback() { return <AlertTriangle size={20} /> }
