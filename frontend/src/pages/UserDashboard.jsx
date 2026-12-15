import { useCallback, useEffect, useState } from 'react'
import { LayoutDashboard, PlusCircle, Ticket, LogOut, Clock3, CircleCheck, CircleDashed } from 'lucide-react'
import Header from '../components/Header.jsx'
import StatCard from '../components/StatCard.jsx'
import TicketForm from '../components/TicketForm.jsx'
import TicketTable from '../components/TicketTable.jsx'
import TicketDetails from '../components/TicketDetails.jsx'
import Loading from '../components/Loading.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ticketApi } from '../api/api.js'
import { matchesTicketSearch } from '../utils/searchTickets.js'

export default function UserDashboard() {
  const { user, logout } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data } = await ticketApi.list({ limit: 100 })
      setTickets(data.tickets || data.data || data || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const submit = async (form) => {
    setSubmitting(true); setError(''); setMessage('')
    try {
      await ticketApi.create(form)
      setMessage('Ticket submitted successfully.')
      await load()
      return true
    } catch (e) { setError(e.message); return false } finally { setSubmitting(false) }
  }

  const count = (value) => tickets.filter((ticket) => String(ticket.status).toLowerCase() === value).length
  const filtered = tickets.filter((ticket) =>
    matchesTicketSearch(ticket, search) &&
    (!status || ticket.status === status) &&
    (!category || ticket.category === category))
  const notifications = [...tickets]
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
    .slice(0, 5)
    .map((ticket) => ({
      id: `ticket-${ticket._id || ticket.id}`,
      title: `Ticket ${ticket.status}`,
      message: ticket.title,
      to: '/user#tickets',
    }))

  return (
    <>
      <Header title="Good to see you" subtitle={`${user?.name || user?.username}, here is your support overview`} search={search} onSearch={setSearch} notifications={notifications} />
      {message && <div className="toast success">{message}<button onClick={() => setMessage('')}>×</button></div>}
      {error && <div className="toast error">{error}<button onClick={() => setError('')}>×</button></div>}
      <section className="stats-grid">
        <StatCard label="Total tickets" value={tickets.length} icon={Ticket} tone="blue" />
        <StatCard label="New tickets" value={count('new')} icon={CircleDashed} tone="orange" />
        <StatCard label="In progress" value={count('in progress')} icon={Clock3} tone="purple" />
        <StatCard label="Resolved" value={count('resolved')} icon={CircleCheck} tone="green" />
      </section>
      <section className="content-grid" id="raise">
        <article className="panel raise-panel"><div className="panel-header"><div><span className="eyebrow">New request</span><h2>Raise a ticket</h2></div></div><TicketForm user={user} onSubmit={submit} loading={submitting} /></article>
        <article className="panel quick-panel"><div className="quick-icon"><LayoutDashboard size={24} /></div><h3>Need help?</h3><p>Choose the category that best matches your issue. Your ticket will be routed to the right technician.</p></article>
      </section>
      <section className="panel" id="tickets">
        <div className="panel-header"><div><span className="eyebrow">My history</span><h2>Ticket history</h2></div><div className="filter-row">
          <select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option>New</option><option>In Progress</option><option>Resolved</option><option>Reopened</option></select>
          <select value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option><option>Hardware issue</option><option>Software issue</option><option>Credential and account issues</option></select>
        </div></div>
        {loading ? <Loading /> : filtered.length ? <TicketTable tickets={filtered} onView={setSelected} /> : <EmptyState title={tickets.length ? 'No matching tickets' : 'No tickets yet'} description={tickets.length ? 'Try changing the filters or search term.' : 'Create your first support request.'} actionLabel={!tickets.length ? 'Raise a ticket' : undefined} onAction={() => document.querySelector('#raise')?.scrollIntoView({ behavior: 'smooth' })} />}
      </section>
      <TicketDetails ticket={selected} role="user" onClose={() => setSelected(null)} onChanged={load} />
    </>
  )
}
