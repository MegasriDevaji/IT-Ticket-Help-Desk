export default function PriorityBadge({ priority }) {
  const key = String(priority || 'none').toLowerCase()
  return <span className={`badge priority-${key}`}>{priority || 'Not set'}</span>
}
