import { useState } from 'react'
import StatusBadge from './StatusBadge.jsx'
import PriorityBadge from './PriorityBadge.jsx'

export default function TicketTable({ tickets = [], columns = 'user', onView, onAction }) {
  const [now] = useState(() => Date.now())
  const formatDate = (date) => date ? new Date(date).toLocaleDateString() : '—'
  const age = (ticket) => {
    if (String(ticket.status).toLowerCase() === 'resolved') return 'Resolved'
    if (ticket.ticketAge) return ticket.ticketAge
    return ticket.createdAt ? `${Math.max(0, Math.floor((now - new Date(ticket.createdAt)) / 86400000))}d` : '—'
  }

  if (!tickets.length) return null

  if (columns === 'manager') return (
    <div className="table-wrap"><table>
      <thead><tr><th>Ticket</th><th>Requester</th><th>Title</th><th>Category</th><th>Urgency</th><th>Priority</th><th>Status</th><th>Proposed / Assignee</th><th>Age</th><th>Actions</th></tr></thead>
      <tbody>{tickets.map((ticket) => (
        <tr key={ticket._id || ticket.id} className={ticket.assignmentStatus === 'Manager Assigned' ? 'manager-assigned-row' : undefined}>
          <td>#{ticket.ticketId || ticket._id || ticket.id}</td>
          <td>{ticket.requester?.name || ticket.requester?.username || ticket.requesterName || '—'}</td>
          <td>
            <div className="title-cell">
              <button className="link-button" onClick={() => onView?.(ticket)}>{ticket.title}</button>
              {ticket.assignmentStatus === 'Manager Assigned' && (
                <span className="badge badge-manager-assigned">Manager Assigned</span>
              )}
            </div>
          </td>
          <td>{ticket.category}</td><td><PriorityBadge priority={ticket.claimedUrgency} /></td>
          <td><PriorityBadge priority={ticket.actualPriority} /></td><td><StatusBadge status={ticket.status} /></td>
          <td>{ticket.proposedTechnicianName || ticket.proposedTechnician?.name || '—'} / {ticket.assigneeName || ticket.assignedTechnician?.name || '—'}</td>
          <td>{age(ticket)}</td>
          <td><button className="table-action" onClick={() => onAction?.(ticket)}>Assign</button></td>
        </tr>
      ))}</tbody>
    </table></div>
  )

  if (columns === 'technician') return (
    <div className="table-wrap"><table>
      <thead><tr><th>Ticket</th><th>Title</th><th>Requester</th><th>Category</th><th>Urgency</th><th>Priority</th><th>Status</th><th>Age</th><th></th></tr></thead>
      <tbody>{tickets.map((ticket) => {
        const isManagerAssigned = ticket.assignmentStatus === 'Manager Assigned'
        return (
          <tr key={ticket._id || ticket.id} className={isManagerAssigned ? 'manager-assigned-row' : undefined}>
            <td>#{ticket.ticketId || ticket._id || ticket.id}</td>
            <td>
              <div className="title-cell">
                <button className="link-button" onClick={() => onView?.(ticket)}>{ticket.title}</button>
                {isManagerAssigned && (
                  <span className="badge badge-manager-assigned">Manager Assigned</span>
                )}
              </div>
            </td>
            <td>{ticket.requester?.name || ticket.requester?.username || ticket.requesterName || '—'}</td>
            <td>{ticket.category}</td><td><PriorityBadge priority={ticket.claimedUrgency} /></td>
            <td><PriorityBadge priority={ticket.actualPriority} /></td><td><StatusBadge status={ticket.status} /></td>
            <td>{age(ticket)}</td>
            <td><button className="table-action" onClick={() => onView?.(ticket)}>View</button></td>
          </tr>
        )
      })}</tbody>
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
          <td>{ticket.assigneeName || ticket.assignedTechnician?.name || ticket.assignedTechnician?.username || 'Unassigned'}</td>
          <td>{formatDate(ticket.createdAt)}</td><td>{age(ticket)}</td>
          <td><button className="table-action" onClick={() => onView?.(ticket)}>View</button></td>
        </tr>
      ))}</tbody>
    </table></div>
  )
}
