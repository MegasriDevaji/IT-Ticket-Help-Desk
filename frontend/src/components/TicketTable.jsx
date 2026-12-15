import StatusBadge from './StatusBadge.jsx'
import PriorityBadge from './PriorityBadge.jsx'

const value = (object, ...keys) => {
  for (const key of keys) {
    if (object?.[key] !== undefined && object?.[key] !== null) return object[key]
  }
  return '—'
}

export default function TicketTable({ tickets = [], columns = 'user', onView, onAction }) {
  const formatDate = (date) => date ? new Date(date).toLocaleDateString() : '—'
  const age = (date) => date ? `${Math.max(0, Math.floor((Date.now() - new Date(date)) / 86400000))}d` : '—'

  if (!tickets.length) return null

  if (columns === 'manager') return (
    <div className="table-wrap"><table>
      <thead><tr><th>Ticket</th><th>Requester</th><th>Title</th><th>Category</th><th>Urgency</th><th>Priority</th><th>Status</th><th>Proposed / Assignee</th><th>Age</th><th>Actions</th></tr></thead>
      <tbody>{tickets.map((ticket) => (
        <tr key={ticket._id || ticket.id}>
          <td>#{ticket.ticketId || ticket._id || ticket.id}</td>
          <td>{value(ticket.requester, 'name', 'username') || value(ticket, 'requesterName')}</td>
          <td><button className="link-button" onClick={() => onView?.(ticket)}>{ticket.title}</button></td>
          <td>{ticket.category}</td><td><PriorityBadge priority={ticket.claimedUrgency} /></td>
          <td><PriorityBadge priority={ticket.actualPriority} /></td><td><StatusBadge status={ticket.status} /></td>
          <td>{value(ticket.proposedTechnician, 'name', 'username')} / {value(ticket.assignedTechnician, 'name', 'username')}</td>
          <td>{age(ticket.createdAt)}</td>
          <td><button className="table-action" onClick={() => onAction?.(ticket)}>Assign</button></td>
        </tr>
      ))}</tbody>
    </table></div>
  )

  if (columns === 'technician') return (
    <div className="table-wrap"><table>
      <thead><tr><th>Ticket</th><th>Title</th><th>Requester</th><th>Category</th><th>Urgency</th><th>Priority</th><th>Status</th><th>Age</th><th></th></tr></thead>
      <tbody>{tickets.map((ticket) => (
        <tr key={ticket._id || ticket.id}>
          <td>#{ticket.ticketId || ticket._id || ticket.id}</td>
          <td><button className="link-button" onClick={() => onView?.(ticket)}>{ticket.title}</button></td>
          <td>{value(ticket.requester, 'name', 'username') || value(ticket, 'requesterName')}</td>
          <td>{ticket.category}</td><td><PriorityBadge priority={ticket.claimedUrgency} /></td>
          <td><PriorityBadge priority={ticket.actualPriority} /></td><td><StatusBadge status={ticket.status} /></td>
          <td>{age(ticket.createdAt)}</td>
          <td><button className="table-action" onClick={() => onView?.(ticket)}>View</button></td>
        </tr>
      ))}</tbody>
    </table></div>
  )

  return (
    <div className="table-wrap"><table>
      <thead><tr><th>Ticket</th><th>Title</th><th>Category</th><th>Claimed urgency</th><th>Actual priority</th><th>Status</th><th>Assigned technician</th><th>Created</th><th>Age</th><th></th></tr></thead>
      <tbody>{tickets.map((ticket) => (
        <tr key={ticket._id || ticket.id}>
          <td>#{ticket.ticketId || ticket._id || ticket.id}</td>
          <td><button className="link-button" onClick={() => onView?.(ticket)}>{ticket.title}</button></td>
          <td>{ticket.category}</td><td><PriorityBadge priority={ticket.claimedUrgency} /></td>
          <td><PriorityBadge priority={ticket.actualPriority} /></td><td><StatusBadge status={ticket.status} /></td>
          <td>{value(ticket.assignedTechnician, 'name', 'username') || 'Unassigned'}</td>
          <td>{formatDate(ticket.createdAt)}</td><td>{age(ticket.createdAt)}</td>
          <td><button className="table-action" onClick={() => onView?.(ticket)}>View</button></td>
        </tr>
      ))}</tbody>
    </table></div>
  )
}
