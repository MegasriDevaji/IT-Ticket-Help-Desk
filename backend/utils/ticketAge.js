const formatTicketAge = (createdAt, now = new Date()) => {
  const elapsedMs = now.getTime() - new Date(createdAt).getTime();
  const days = Math.max(0, Math.floor(elapsedMs / 86400000));

  if (days === 0) return 'Raised today';
  if (days === 1) return 'Raised 1 day ago';
  if (days < 14) return `Raised ${days} days ago`;

  const weeks = Math.floor(days / 7);
  if (weeks === 1) return 'Raised 1 week ago';
  return `Raised ${weeks} weeks ago`;
};

const addTicketAge = (ticket, now = new Date()) => {
  const plain = typeof ticket.toObject === 'function' ? ticket.toObject() : { ...ticket };
  if (plain.status !== 'Resolved') {
    plain.ticketAge = formatTicketAge(plain.createdAt, now);
  } else {
    plain.ticketAge = null;
  }
  return plain;
};

module.exports = { formatTicketAge, addTicketAge };
