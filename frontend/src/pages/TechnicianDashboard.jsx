import { useCallback, useEffect, useState } from 'react'
import { LayoutDashboard, Inbox, Briefcase, CircleCheck } from 'lucide-react'
import Header from '../components/Header.jsx'
import StatCard from '../components/StatCard.jsx'
import TicketTable from '../components/TicketTable.jsx'
import TicketDetails from '../components/TicketDetails.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Loading from '../components/Loading.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PriorityBadge from '../components/PriorityBadge.jsx'
import { fetchAllTickets, ticketApi } from '../api/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { matchesTicketSearch } from '../utils/searchTickets.js'

export default function TechnicianDashboard() {
  const { user } = useAuth()
  const [pending, setPending] = useState([])
  const [ongoing, setOngoing] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [selected, setSelected] = useState(null)
  const [rejectTicket, setRejectTicket] = useState(null)
  const [reason, setReason] = useState('')
  const [rejectError, setRejectError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [search, setSearch] = useState('')
  const [now] = useState(() => Date.now())

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const tickets = await fetchAllTickets()
      setPending(tickets.filter((ticket) =>
        ticket.proposedTechnicianId === user?.id && ticket.assignmentStatus === 'Pending Acceptance'))
      setOngoing(tickets.filter((ticket) => ticket.assigneeId === user?.id))
    } catch (e) { setError(e.message) } finally {
      if (!silent) setLoading(false)
    }
  }, [user?.id])

  useEffect(() => { load() }, [load])

  const handleTicketChanged = (updatedTicket) => {
    if (updatedTicket && (updatedTicket._id || updatedTicket.id)) {
      const updatedId = updatedTicket._id || updatedTicket.id
      setOngoing((prev) => {
        const exists = prev.some((t) => (t._id || t.id) === updatedId)
        if (!exists) return prev
        return prev.map((t) => ((t._id || t.id) === updatedId ? updatedTicket : t))
      })
    }
    load({ silent: true })
  }

  const act = async (ticket, action, extra = {}) => {
    setProcessing(true); setError(''); setMessage(''); setRejectError('')
    try {
      await ticketApi.action(ticket._id || ticket.id, { action, ...extra })
      setMessage(action === 'accept' ? 'Ticket accepted successfully.' : 'Ticket rejected and reassigned.')
      setRejectTicket(null); setReason('')
      await load({ silent: true })
    } catch (e) {
      if (action === 'reject') setRejectError(e.message)
      else setError(e.message)
    } finally { setProcessing(false) }
  }

  const resolved = ongoing.filter((ticket) => String(ticket.status).toLowerCase() === 'resolved')
  const active = [...ongoing]
    .filter((ticket) => String(ticket.status).toLowerCase() !== 'resolved')
    .sort((a, b) => {
      const aManager = a.assignmentStatus === 'Manager Assigned' ? 1 : 0
      const bManager = b.assignmentStatus === 'Manager Assigned' ? 1 : 0
      return bManager - aManager
    })
  const high = active.filter((ticket) => String(ticket.actualPriority).toLowerCase() === 'high')
  const managerAssignedCount = active.filter((ticket) => ticket.assignmentStatus === 'Manager Assigned').length
  const pendingFiltered = pending.filter((ticket) => matchesTicketSearch(ticket, search))
  const activeFiltered = active.filter((ticket) => matchesTicketSearch(ticket, search))
  const resolvedFiltered = resolved.filter((ticket) => matchesTicketSearch(ticket, search))

  const notifications = [
    ...pending.map((ticket) => ({
      id: `offer-${ticket._id || ticket.id}`,
      version: ticket.updatedAt || ticket.createdAt,
      title: 'Ticket offer awaiting acceptance',
      message: ticket.title,
      highlight: true,
      to: '/technician?section=pending',
    })),
    ...active
      .filter((ticket) => ticket.assignmentStatus === 'Manager Assigned')
      .map((ticket) => ({
        id: `mgr-${ticket._id || ticket.id}`,
        version: `${ticket.status}-${ticket.updatedAt || ''}`,
        title: `Assigned by Manager · ${ticket.status}`,
        message: ticket.title,
        highlight: true,
        to: '/technician?section=ongoing',
        onClick: () => setSelected(ticket),
      })),
    ...active
      .filter((ticket) => ticket.assignmentStatus !== 'Manager Assigned' && ticket.status === 'Reopened')
      .map((ticket) => ({
        id: `reopened-${ticket._id || ticket.id}`,
        version: `${ticket.status}-${ticket.updatedAt || ''}`,
        title: 'Ticket reopened by requester',
        message: ticket.title,
        highlight: true,
        to: '/technician?section=ongoing',
        onClick: () => setSelected(ticket),
      })),
    ...active
      .filter((ticket) => ticket.assignmentStatus !== 'Manager Assigned' && ticket.status !== 'Reopened')
      .map((ticket) => ({
        id: `active-${ticket._id || ticket.id}`,
        version: `${ticket.status}-${ticket.updatedAt || ''}`,
        title: `Assigned ticket · ${ticket.status}`,
        message: ticket.title,
        to: '/technician?section=ongoing',
        onClick: () => setSelected(ticket),
      })),
  ].slice(0, 8)

  return (
    <>
      <Header title="Technician workspace" subtitle="Manage assignments and ticket progress" search={search} onSearch={setSearch} notifications={notifications} />
      {message && <div className="toast success">{message}<button onClick={() => setMessage('')}>×</button></div>}
      {error && <div className="toast error">{error}<button onClick={() => setError('')}>×</button></div>}
      <section className="stats-grid">
        <StatCard label="Pending acceptance" value={pending.length} icon={Inbox} tone="orange" />
        <StatCard label="Active tickets" value={active.length} icon={Briefcase} tone="blue" note={managerAssignedCount ? `${managerAssignedCount} manager assigned` : undefined} />
        <StatCard label="Resolved tickets" value={resolved.length} icon={CircleCheck} tone="green" />
        <StatCard label="High priority" value={high.length} icon={LayoutDashboard} tone="red" />
      </section>

      <section className="panel" id="pending"><div className="panel-header"><div><span className="eyebrow">Offers</span><h2>Tickets to accept</h2></div></div>
        {loading ? <Loading /> : pendingFiltered.length ? <div className="table-wrap"><table><thead><tr><th>Ticket</th><th>Title</th><th>Requester</th><th>Category</th><th>Urgency</th><th>Age</th><th>Actions</th></tr></thead><tbody>{pendingFiltered.map((ticket) => (
          <tr key={ticket._id || ticket.id}>
            <td>#{ticket.ticketId || ticket._id || ticket.id}</td>
            <td>{ticket.title}</td>
            <td>{ticket.requester?.name || ticket.requester?.username || ticket.requesterName || '—'}</td>
            <td>{ticket.category}</td>
            <td><PriorityBadge priority={ticket.claimedUrgency} /></td>
            <td>{ticket.ticketAge || (ticket.createdAt ? `${Math.max(0, Math.floor((now - new Date(ticket.createdAt)) / 86400000))}d` : '—')}</td>
            <td><div className="table-actions"><button className="btn accept" disabled={processing} onClick={() => act(ticket, 'accept')}>Accept</button><button className="btn reject" disabled={processing} onClick={() => { setRejectError(''); setRejectTicket(ticket) }}>Reject</button></div></td>
          </tr>
        ))}</tbody></table></div> : <EmptyState title={pending.length ? 'No matching pending offers' : 'No pending offers'} description={pending.length ? 'Try another search.' : 'Tickets proposed to you will appear here.'} />}
      </section>

      <section className="panel" id="ongoing"><div className="panel-header"><div><span className="eyebrow">Assigned work</span><h2>My ongoing tickets</h2></div></div>
        {loading ? <Loading /> : activeFiltered.length ? <TicketTable tickets={activeFiltered} columns="technician" onView={setSelected} /> : <EmptyState title={active.length ? 'No matching active tickets' : 'No active tickets'} description={active.length ? 'Try another search.' : 'Accepted tickets will appear here.'} />}
      </section>
      <section className="panel" id="resolved"><div className="panel-header"><div><span className="eyebrow">Completed work</span><h2>Resolved tickets</h2></div></div>
        {loading ? <Loading /> : resolvedFiltered.length ? <TicketTable tickets={resolvedFiltered} columns="technician" onView={setSelected} /> : <EmptyState title={resolved.length ? 'No matching resolved tickets' : 'No resolved tickets'} description={resolved.length ? 'Try another search.' : 'Resolved tickets will appear here.'} />}
      </section>
      <TicketDetails ticket={selected} role="technician" onClose={() => setSelected(null)} onChanged={handleTicketChanged} />
      <ConfirmDialog
        open={!!rejectTicket}
        title="Reject ticket offer"
        confirmLabel="Reject ticket"
        tone="danger"
        loading={processing}
        onClose={() => { setRejectTicket(null); setReason(''); setRejectError('') }}
        onConfirm={() => {
          if (!reason.trim()) {
            setRejectError('A rejection reason is required.')
            return
          }
          act(rejectTicket, 'reject', { reason: reason.trim() })
        }}
      >
        {rejectError && <div className="form-error">{rejectError}</div>}
        <label>Rejection reason<textarea rows="4" value={reason} onChange={(e) => { setReason(e.target.value); if (rejectError) setRejectError('') }} placeholder="Explain why you cannot accept this ticket" /></label>
      </ConfirmDialog>
    </>
  )
}
