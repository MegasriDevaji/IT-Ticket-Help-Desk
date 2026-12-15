const Ticket = require('../models/Ticket');
const { technicians, findUserById } = require('../config/users');

const getWorkloads = async (excludeTicketId = null) => {
  const workload = Object.fromEntries(technicians.map((tech) => [tech.id, 0]));

  const query = {
    status: { $ne: 'Resolved' },
    $or: [
      { assigneeId: { $in: technicians.map((tech) => tech.id) } },
      { proposedTechnicianId: { $in: technicians.map((tech) => tech.id) } }
    ]
  };
  if (excludeTicketId) query._id = { $ne: excludeTicketId };

  const tickets = await Ticket.find(query).select('assigneeId proposedTechnicianId');
  for (const ticket of tickets) {
    if (ticket.assigneeId && Object.hasOwn(workload, ticket.assigneeId)) workload[ticket.assigneeId] += 1;
    else if (ticket.proposedTechnicianId && Object.hasOwn(workload, ticket.proposedTechnicianId)) {
      workload[ticket.proposedTechnicianId] += 1;
    }
  }

  return workload;
};

const selectLeastLoadedTechnician = async ({ excludedIds = [], excludeTicketId = null } = {}) => {
  const workloads = await getWorkloads(excludeTicketId);
  const available = technicians.filter((tech) => !excludedIds.includes(tech.id));
  if (!available.length) return null;
  return [...available].sort(
    (a, b) => workloads[a.id] - workloads[b.id] || a.id.localeCompare(b.id)
  )[0];
};

const offerLeastLoadedTechnician = async (excludedIds = [], excludeTicketId = null) => {
  const technician = await selectLeastLoadedTechnician({ excludedIds, excludeTicketId });
  return technician
    ? { id: technician.id, name: technician.name }
    : { id: null, name: null };
};

const isTechnician = (id) => Boolean(findUserById(id));

module.exports = { getWorkloads, selectLeastLoadedTechnician, offerLeastLoadedTechnician, isTechnician };
