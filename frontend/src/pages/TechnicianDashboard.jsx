import { useCallback, useEffect, useState } from 'react'
import { LayoutDashboard, Inbox, Briefcase, CircleCheck, LogOut } from 'lucide-react'
import Header from '../components/Header.jsx'
import StatCard from '../components/StatCard.jsx'
import TicketTable from '../components/TicketTable.jsx'
import TicketDetails from '../components/TicketDetails.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Loading from '../components/Loading.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PriorityBadge from '../components/PriorityBadge.jsx'
import { ticketApi } from '../api/api.js'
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
  const [processing, setProcessing] = useState(false)
  const [search, setSearch] = useState('')

  const extract = (data) => data?.tickets || data?.data?.tickets || data?.data || (Array.isArray(data) ? data : [])

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await ticketApi.list({ limit: 100 })
      const tickets = extract(data)
      setPending(tickets.filter((ticket) =>
        ticket.proposedTechnicianId === user?.id && ticket.assignmentStatus === 'Pending Acceptance'))
      setOngoing(tickets.filter((ticket) => ticket.assigneeId === user?.id))
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [user?.id])

  useEffect(() => { load() }, [load])

  const act = async (ticket, action, extra = {}) => {
    setProcessing(true); setError(''); setMessage('')
    try {
      await ticketApi.action(ticket._id || ticket.id, { action, ...extra })
      setMessage(action === 'accept' ? 'Ticket accepted successfully.' : 'Ticket rejected.')
      setRejectTicket(null); setReason('')
      await load()
    } catch (e) { setError(e.message) } finally { setProcessing(false) }
  }

  const resolved = ongoing.filter((ticket) => String(ticket.status).toLowerCase() === 'resolved')
  const active = ongoing.filter((ticket) => String(ticket.status).toLowerCase() !== 'resolved')
  const high = active.filter((ticket) => String(ticket.actualPriority).toLowerCase() === 'high')
  const pendingFiltered = pending.filter((ticket) => matchesTicketSearch(ticket, search))
  const activeFiltered = active.filter((ticket) => matchesTicketSearch(ticket, search))
  const resolvedFiltered = resolved.filter((ticket) => matchesTicketSearch(ticket, search))
  const notifications = [
    ...pending.map((ticket) => ({
      id: `offer-${ticket._id || ticket.id}`,
      title: 'Ticket offer awaiting acceptance',
      message: ticket.title,
      to: '/technician#pending',
    })),
    ...active.map((ticket) => ({
      id: `active-${ticket._id || ticket.id}`,
      title: `Assigned ticket · ${ticket.status}`,
      message: ticket.title,
      to: '/technician#ongoing',
    })),
    ...resolved.map((ticket) => ({
      id: `resolved-${ticket._id || ticket.id}`,
      title: 'Resolved ticket',
      message: ticket.title,
      to: '/technician#resolved',
    })),
  ].slice(0, 7)

  return (
    <>
      <Header title="Technician workspace" subtitle="Manage assignments and ticket progress" search={search} onSearch={setSearch} notifications={notifications} />
      {message && <div className="toast success">{message}<button onClick={() => setMessage('')}>×</button></div>}
      {error && <div className="toast error">{error}<button onClick={() => setError('')}>×</button></div>}
      <section className="stats-grid">
        <StatCard label="Pending acceptance" value={pending.length} icon={Inbox} tone="orange" />
        <StatCard label="Active tickets" value={active.length} icon={Briefcase} tone="blue" />
        <StatCard label="Resolved tickets" value={resolved.length} icon={CircleCheck} tone="green" />
        <StatCard label="High priority" value={high.length} icon={LayoutDashboard} tone="red" />
      </section>

      <section className="panel" id="pending"><div className="panel-header"><div><span className="eyebrow">Offers</span><h2>Tickets to accept</h2></div></div>
        {loading ? <Loading /> : pendingFiltered.length ? <div className="table-wrap"><table><thead><tr><th>Ticket</th><th>Title</th><th>Requester</th><th>Category</th><th>Urgency</th><th>Age</th><th>Actions</th></tr></thead><tbody>{pendingFiltered.map((ticket) => (
          <tr key={ticket._id || ticket.id}><td>#{ticket.ticketId || ticket._id || ticket.id}</td><td>{ticket.title}</td><td>{ticket.requester?.name || ticket.requester?.username || ticket.requesterName || '—'}</td><td>{ticket.category}</td><td><PriorityBadge priority={ticket.claimedUrgency} /></td><td>{ticket.createdAt ? `${Math.max(0, Math.floor((Date.now() - new Date(ticket.createdAt)) / 86400000))}d` : '—'}</td><td><div className="table-actions"><button className="btn accept" disabled={processing} onClick={() => act(ticket, 'accept')}>Accept</button><button className="btn reject" disabled={processing} onClick={() => setRejectTicket(ticket)}>Reject</button></div></td></tr>
        ))}</tbody></table></div> : <EmptyState title="No pending offers" description="Tickets proposed to you will appear here." />}
      </section>

      <section className="panel" id="ongoing"><div className="panel-header"><div><span className="eyebrow">Assigned work</span><h2>My ongoing tickets</h2></div></div>
        {loading ? <Loading /> : activeFiltered.length ? <TicketTable tickets={activeFiltered} columns="technician" onView={setSelected} /> : <EmptyState title={active.length ? 'No matching active tickets' : 'No active tickets'} description={active.length ? 'Try another search.' : 'Accepted tickets will appear here.'} />}
      </section>
      <section className="panel" id="resolved"><div className="panel-header"><div><span className="eyebrow">Completed work</span><h2>Resolved tickets</h2></div></div>
        {loading ? <Loading /> : resolvedFiltered.length ? <TicketTable tickets={resolvedFiltered} columns="technician" onView={setSelected} /> : <EmptyState title={resolved.length ? 'No matching resolved tickets' : 'No resolved tickets'} description={resolved.length ? 'Try another search.' : 'Resolved tickets will appear here.'} />}
      </section>
      <TicketDetails ticket={selected} role="technician" onClose={() => setSelected(null)} onChanged={load} />
      <ConfirmDialog open={!!rejectTicket} title="Reject ticket offer" confirmLabel="Reject ticket" tone="danger" loading={processing} onClose={() => { setRejectTicket(null); setReason('') }} onConfirm={() => reason.trim() ? act(rejectTicket, 'reject', { reason: reason.trim() }) : setError('A rejection reason is required.')}>
        <label>Rejection reason<textarea rows="4" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain why you cannot accept this ticket" /></label>
      </ConfirmDialog>
    </>
  )
}
