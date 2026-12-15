const fields = [
  '_id',
  'id',
  'ticketId',
  'title',
  'description',
  'category',
  'status',
  'assignmentStatus',
  'claimedUrgency',
  'actualPriority',
  'requesterName',
  'assigneeName',
  'assigneeId',
  'proposedTechnicianName',
  'proposedTechnicianId',
  'resolutionNotes',
]

export const matchesTicketSearch = (ticket, search) => {
  const raw = String(search || '').trim().toLowerCase()
  if (!raw) return true
  const normalized = raw.replace(/^#/, '')

  const values = [
    ...fields.map((field) => ticket[field]),
    ticket.requester?.name,
    ticket.requester?.username,
    ticket.assignedTechnician?.name,
    ticket.assignedTechnician?.username,
    ticket.proposedTechnician?.name,
  ]

  return values.some((value) => {
    const text = String(value ?? '').toLowerCase()
    return text.includes(raw) || (normalized && text.includes(normalized))
  })
}
