import { Inbox } from 'lucide-react'

export default function EmptyState({ title = 'No tickets found', description, actionLabel, onAction }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Inbox size={28} /></div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {actionLabel && <button className="btn primary" onClick={onAction}>{actionLabel}</button>}
    </div>
  )
}
