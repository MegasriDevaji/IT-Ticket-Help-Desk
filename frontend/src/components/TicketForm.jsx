import { useEffect, useState } from 'react'

export default function TicketForm({ user, onSubmit, loading }) {
  const [form, setForm] = useState({
    category: 'Hardware issue',
    title: '',
    description: '',
    claimedUrgency: 'Medium',
  })
  const [error, setError] = useState('')

  useEffect(() => setError(''), [form])

  const submit = async (event) => {
    event.preventDefault()
    if (!form.title.trim() || !form.description.trim()) {
      setError('Ticket title and description are required.')
      return
    }
    try {
      const submitted = await onSubmit(form)
      if (submitted) setForm({ category: 'Hardware issue', title: '', description: '', claimedUrgency: 'Medium' })
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <form className="ticket-form" onSubmit={submit}>
      <div className="form-grid">
        <label>Requester name<input value={user?.name || user?.username || ''} disabled /></label>
        <label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          <option>Hardware issue</option><option>Software issue</option><option>Credential and account issues</option>
        </select></label>
        <label className="span-2">Ticket title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Briefly describe the issue" /></label>
        <label className="span-2">Description<textarea rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Provide steps, symptoms and impact" /></label>
        <label>Claimed urgency<select value={form.claimedUrgency} onChange={(e) => setForm({ ...form, claimedUrgency: e.target.value })}>
          <option>Low</option><option>Medium</option><option>High</option>
        </select></label>
      </div>
      {error && <div className="form-error">{error}</div>}
      <div className="form-actions"><button className="btn primary" disabled={loading}>{loading ? 'Submitting...' : 'Submit ticket'}</button></div>
    </form>
  )
}
