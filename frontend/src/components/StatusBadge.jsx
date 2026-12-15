export default function StatusBadge({ status }) {
  const key = String(status || 'unknown').toLowerCase()
  const label = key.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
  return <span className={`badge status-${key.replaceAll(' ', '-')}`}>{label}</span>
}
