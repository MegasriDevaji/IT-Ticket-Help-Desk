import { Bell, Search } from 'lucide-react'

export default function Header({ title, subtitle, search, onSearch }) {
  return (
    <header className="page-header">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      <div className="header-actions">
        {search !== undefined && (
          <label className="header-search">
            <Search size={17} />
            <input value={search} onChange={(e) => onSearch(e.target.value)} placeholder="Search..." />
          </label>
        )}
        <button className="icon-button" aria-label="Notifications"><Bell size={19} /><span /></button>
      </div>
    </header>
  )
}
