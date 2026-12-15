import { useEffect, useState } from 'react'
import { ticketApi } from '../api/api.js'
import Loading from './Loading.jsx'
import StatusBadge from './StatusBadge.jsx'
import PriorityBadge from './PriorityBadge.jsx'

export default function TicketDetails({ ticket, role, onClose, onChanged }) {
  const [detail, setDetail] = useState(ticket)
  const [loading, setLoading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [comment, setComment] = useState('')
  const [resolution, setResolution] = useState('')
  const [nextStatus, setNextStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!ticket) return
    setLoading(true)
    setError('')
    setComment('')
    setResolution(ticket.resolutionNotes || '')
    setNextStatus('')
    ticketApi.get(ticket._id || ticket.id).then(({ data }) => setDetail(data.ticket || data.data || data)).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [ticket])

  const action = async (payload) => {
    setError('')
    setProcessing(true)
    try {
      const { data } = await ticketApi.action(detail._id || detail.id, payload)
      setDetail(data.ticket || data.data || data)
      onChanged?.()
      return true
    } catch (e) { setError(e.message) }
    finally { setProcessing(false) }
    return false
  }

  const updateStatus = async () => {
    if (!nextStatus) return
    if (nextStatus === 'Resolved' && !resolution.trim()) {
      setError('Resolution notes are required before resolving.')
      return
    }
    if (await action({ action: 'updateStatus', status: nextStatus, resolutionNotes: resolution })) {
      setNextStatus('')
    }
  }

  if (!ticket) return null
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal detail-modal">
        <div className="modal-header"><div><span className="eyebrow">Ticket #{detail?.ticketId || detail?._id || detail?.id}</span><h3>{detail?.title}</h3></div><button className="close-button" onClick={onClose}>×</button></div>
        {loading ? <Loading /> : (
          <div className="detail-body">
            {error && <div className="form-error">{error}</div>}
            <div className="detail-summary">
              <div><small>Status</small><StatusBadge status={detail?.status} /></div>
              <div><small>Claimed urgency</small><PriorityBadge priority={detail?.claimedUrgency} /></div>
              <div><small>Actual priority</small><PriorityBadge priority={detail?.actualPriority} /></div>
              <div><small>Age</small><strong>{detail?.createdAt ? `${Math.max(0, Math.floor((Date.now() - new Date(detail.createdAt)) / 86400000))} days` : '—'}</strong></div>
            </div>
            <section><h4>Description</h4><p>{detail?.description || 'No description provided.'}</p></section>
            {role === 'technician' && (
              <>
                <section className="detail-actions">
                  <label>Actual priority<select disabled={processing} value={detail?.actualPriority || ''} onChange={(e) => action({ action: 'setPriority', priority: e.target.value })}>
                    <option value="">Select</option><option>Low</option><option>Medium</option><option>High</option>
                  </select></label>
                  <div className="status-control">
                    <label>Status management<select disabled={processing} value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                      <option value="">Choose action</option>
                      {['New', 'Reopened'].includes(detail?.status) && <option>In Progress</option>}
                      {detail?.status === 'In Progress' && <option>Resolved</option>}
                    </select></label>
                    <button className="btn primary" type="button" disabled={processing || !nextStatus} onClick={updateStatus}>Update status</button>
                  </div>
                </section>
                {detail?.status === 'Resolved' && <button className="btn secondary" disabled={processing} onClick={() => action({ action: 'reopen' })}>Reopen ticket</button>}
                {detail?.status === 'In Progress' && <label>Resolution notes<textarea value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Required before resolving" /></label>}
                <section><h4>Comments</h4><div className="comment-list">{(detail?.comments || []).map((item, i) => (
                  <div className="comment" key={i}><strong>{item.authorName || item.author?.name || item.author?.username || item.author || 'User'}</strong><small>{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</small><p>{item.message || item.text || item.comment}</p></div>
                ))}</div><div className="comment-compose"><input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment" /><button className="btn primary" disabled={processing || !comment.trim()} onClick={async () => {
                  if (await action({ action: 'addComment', message: comment.trim() })) setComment('')
                }}>Send</button></div></section>
              </>
            )}
            {detail?.resolutionNotes && <section><h4>Resolution notes</h4><p>{detail.resolutionNotes}</p></section>}
          </div>
        )}
      </div>
    </div>
  )
}
