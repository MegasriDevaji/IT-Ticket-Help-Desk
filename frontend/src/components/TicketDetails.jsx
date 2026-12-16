import { useEffect, useState } from 'react'
import { ticketApi } from '../api/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import Loading from './Loading.jsx'
import StatusBadge from './StatusBadge.jsx'
import PriorityBadge from './PriorityBadge.jsx'

export default function TicketDetails({ ticket, role, onClose, onChanged }) {
  const { user } = useAuth()
  const [detail, setDetail] = useState(ticket)
  const [loading, setLoading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [comment, setComment] = useState('')
  const [resolution, setResolution] = useState('')
  const [reopenReason, setReopenReason] = useState('')
  const [nextStatus, setNextStatus] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [now] = useState(() => Date.now())

  useEffect(() => {
    if (!ticket) return undefined
    let active = true
    setDetail(ticket)
    setLoading(true)
    setError('')
    setSuccess('')
    setComment('')
    setReopenReason('')
    setResolution(ticket.resolutionNotes || '')
    setNextStatus('')
    ticketApi.get(ticket._id || ticket.id)
      .then(({ data }) => {
        if (!active) return
        const fetched = data.ticket || data.data || data
        setDetail(fetched)
        setResolution(fetched.resolutionNotes || '')
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [ticket])

  useEffect(() => {
    if (!ticket) return undefined
    const handleEscape = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [ticket, onClose])

  const action = async (payload, successMessage = '') => {
    setError('')
    setSuccess('')
    setProcessing(true)
    try {
      const { data } = await ticketApi.action(detail._id || detail.id, payload)
      const updated = data.ticket || data.data || data
      setDetail(updated)
      setResolution(updated.resolutionNotes || '')
      if (successMessage) setSuccess(successMessage)
      onChanged?.(updated)
      return true
    } catch (e) {
      setError(e.message)
      return false
    } finally {
      setProcessing(false)
    }
  }

  const updateStatus = async () => {
    if (!nextStatus) return
    if (nextStatus === 'Resolved' && !resolution.trim()) {
      setError('Resolution notes are required before resolving.')
      return
    }
    const ok = await action(
      { action: 'updateStatus', status: nextStatus, resolutionNotes: resolution.trim() },
      `Ticket status updated to ${nextStatus}.`
    )
    if (ok) setNextStatus('')
  }

  const reopenTicket = async () => {
    const ok = await action(
      {
        action: 'reopen',
        ...(reopenReason.trim() ? { reason: reopenReason.trim() } : {}),
      },
      'Ticket reopened and returned to the assigned technician.'
    )
    if (ok) setReopenReason('')
  }

  if (!ticket) return null

  const isAssignedTechnician = role === 'technician' && detail?.assigneeId === user?.id
  const canReopen = role === 'user' && detail?.status === 'Resolved' &&
    (!detail?.requesterId || detail.requesterId === user?.id)
  const canChangeStatus = isAssignedTechnician && ['New', 'Reopened', 'In Progress'].includes(detail?.status)
  const canSetPriority = isAssignedTechnician || role === 'manager'
  const isManagerAssigned = detail?.assignmentStatus === 'Manager Assigned'
  const latestAudit = detail?.assignmentAudit?.length ? detail.assignmentAudit[detail.assignmentAudit.length - 1] : null
  const ageText = detail?.status === 'Resolved'
    ? 'Resolved'
    : (detail?.ticketAge || (detail?.createdAt ? `${Math.max(0, Math.floor((now - new Date(detail.createdAt)) / 86400000))} days` : '—'))

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) onClose?.() }}>
      <div className="modal detail-modal">
        <div className="modal-header">
          <div>
            <span className="eyebrow">Ticket #{detail?.ticketId || detail?._id || detail?.id}</span>
            <h3>{detail?.title}</h3>
          </div>
          <button className="close-button" aria-label="Close details" onClick={onClose}>×</button>
        </div>
        {loading ? <Loading /> : (
          <div className="detail-body">
            {error && <div className="form-error">{error}</div>}
            {success && <div className="form-success">{success}</div>}
            {isManagerAssigned && (
              <div className="manager-assigned-banner">
                <span className="badge badge-manager-assigned">Manager Assigned</span>
                <span>
                  Assigned directly by manager
                  {latestAudit?.reason ? ` — Reason: ${latestAudit.reason}` : '.'}
                </span>
              </div>
            )}
            <div className="detail-summary">
              <div><small>Status</small><StatusBadge status={detail?.status} /></div>
              <div><small>Claimed urgency</small><PriorityBadge priority={detail?.claimedUrgency} /></div>
              <div><small>Actual priority</small><PriorityBadge priority={detail?.actualPriority} /></div>
              <div><small>Age</small><strong>{ageText}</strong></div>
            </div>
            <section>
              <h4>Description</h4>
              <p>{detail?.description || 'No description provided.'}</p>
            </section>
            {(canSetPriority || canChangeStatus) && (
              <section className="detail-actions">
                {canSetPriority && (
                  <label>Actual priority
                    <select
                      disabled={processing}
                      value={detail?.actualPriority || ''}
                      onChange={(e) => {
                        if (e.target.value) action({ action: 'setPriority', priority: e.target.value }, 'Actual priority updated.')
                      }}
                    >
                      <option value="" disabled>Select priority</option>
                      <option>Low</option>
                      <option>Medium</option>
                      <option>High</option>
                    </select>
                  </label>
                )}
                {canChangeStatus && (
                  <div className="status-control">
                    <label>Status management
                      <select disabled={processing} value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                        <option value="">Choose next status</option>
                        {['New', 'Reopened'].includes(detail?.status) && <option value="In Progress">In Progress</option>}
                        {detail?.status === 'In Progress' && <option value="Resolved">Resolved</option>}
                      </select>
                    </label>
                    <button
                      className="btn primary"
                      type="button"
                      disabled={processing || !nextStatus}
                      onClick={updateStatus}
                    >
                      {processing ? 'Updating...' : 'Update status'}
                    </button>
                  </div>
                )}
              </section>
            )}
            {isAssignedTechnician && detail?.status === 'In Progress' && (
              <section>
                <label>Resolution notes
                  <textarea
                    rows="3"
                    disabled={processing}
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    placeholder="Required before resolving"
                  />
                </label>
              </section>
            )}
            {role === 'technician' && detail?.status === 'Resolved' && (
              <p className="detail-note">This ticket is resolved. Only the employee who raised it can reopen it.</p>
            )}
            {canReopen && (
              <section className="reopen-box">
                <h4>Need more help?</h4>
                <p>If the issue is still occurring, you can reopen this resolved ticket so the technician can continue working on it.</p>
                <label>Reason for reopening (optional)
                  <textarea
                    rows="2"
                    disabled={processing}
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="Describe why this ticket needs to be reopened"
                  />
                </label>
                <button className="btn primary" type="button" disabled={processing} onClick={reopenTicket}>
                  {processing ? 'Reopening...' : 'Reopen ticket'}
                </button>
              </section>
            )}
            {detail?.resolutionNotes && detail?.status !== 'In Progress' && (
              <section><h4>Resolution notes</h4><p>{detail.resolutionNotes}</p></section>
            )}
            {detail?.assignmentAudit?.length > 0 && (role === 'manager' || role === 'technician') && (
              <section>
                <h4>Assignment history</h4>
                <div className="comment-list">
                  {detail.assignmentAudit.map((entry, i) => (
                    <div className="comment" key={i}>
                      <strong>{entry.previousTechnicianName || 'Unassigned'} → {entry.newTechnicianName || 'Unassigned'}</strong>
                      <small>{entry.changedBy} · {entry.changedAt ? new Date(entry.changedAt).toLocaleString() : ''}</small>
                      {entry.reason && <p>{entry.reason}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}
            <section>
              <h4>Comments</h4>
              <div className="comment-list">
                {(detail?.comments || []).length ? detail.comments.map((item, i) => (
                  <div className="comment" key={i}>
                    <strong>{item.authorName || item.author?.name || item.author?.username || item.author || 'User'}</strong>
                    <small>{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</small>
                    <p>{item.message || item.text || item.comment}</p>
                  </div>
                )) : <p className="detail-note">No comments yet.</p>}
              </div>
              <div className="comment-compose">
                <input
                  disabled={processing}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add a comment"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && comment.trim() && !processing) {
                      e.preventDefault()
                      action({ action: 'addComment', message: comment.trim() }, 'Comment added.').then((ok) => {
                        if (ok) setComment('')
                      })
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn primary"
                  disabled={processing || !comment.trim()}
                  onClick={async () => {
                    if (await action({ action: 'addComment', message: comment.trim() }, 'Comment added.')) setComment('')
                  }}
                >
                  Send
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
