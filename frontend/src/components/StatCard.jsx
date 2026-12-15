import { ArrowUpRight } from 'lucide-react'

export default function StatCard({ label, value, icon: Icon, tone = 'blue', note }) {
  return (
    <article className={`stat-card tone-${tone}`}>
      <div className="stat-icon">{Icon && <Icon size={20} />}</div>
      <div><p>{label}</p><strong>{value ?? 0}</strong>{note && <small>{note}</small>}</div>
      <ArrowUpRight className="stat-arrow" size={17} />
    </article>
  )
}
