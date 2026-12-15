const Ticket = require('../models/Ticket');
const { technicians } = require('../config/users');

const dashboard = async (req, res, next) => {
  try {
    const threshold = Math.max(1, parseInt(process.env.AGEING_THRESHOLD_DAYS, 10) || 3);
    const now = new Date();
    const ageingCutoff = new Date(now.getTime() - threshold * 86400000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const stats = await Ticket.aggregate([
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                newTickets: { $sum: { $cond: [{ $eq: ['$status', 'New'] }, 1, 0] } },
                inProgressTickets: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
                resolvedTickets: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
                reopenedTickets: { $sum: { $cond: [{ $eq: ['$status', 'Reopened'] }, 1, 0] } },
                pendingAcceptance: { $sum: { $cond: [{ $eq: ['$assignmentStatus', 'Pending Acceptance'] }, 1, 0] } },
                unassignedTickets: { $sum: { $cond: [{ $eq: ['$assignmentStatus', 'Unassigned'] }, 1, 0] } }
              }
            }
          ],
          groupedByTechnician: [
            { $match: { assigneeId: { $ne: null } } },
            { $group: { _id: '$assigneeId', ticketCount: { $sum: 1 } } },
            { $sort: { _id: 1 } }
          ],
          workload: [
            {
              $match: {
                status: { $ne: 'Resolved' },
                $or: [
                  { assigneeId: { $in: technicians.map((tech) => tech.id) } },
                  { proposedTechnicianId: { $in: technicians.map((tech) => tech.id) } }
                ]
              }
            },
            {
              $project: {
                technicianId: {
                  $cond: [
                    { $in: ['$assigneeId', technicians.map((tech) => tech.id)] },
                    '$assigneeId',
                    '$proposedTechnicianId'
                  ]
                }
              }
            },
            { $match: { technicianId: { $ne: null } } },
            { $group: { _id: '$technicianId', openTickets: { $sum: 1 } } }
          ],
          ageingTickets: [
            { $match: { status: { $ne: 'Resolved' }, createdAt: { $lt: ageingCutoff } } },
            { $count: 'count' }
          ],
          monthlyClosed: [
            { $match: { resolvedAt: { $gte: monthStart, $lt: monthEnd } } },
            { $count: 'count' }
          ]
        }
      }
    ]);

    const totals = stats[0].totals[0] || {
      total: 0, newTickets: 0, inProgressTickets: 0, resolvedTickets: 0,
      reopenedTickets: 0, pendingAcceptance: 0, unassignedTickets: 0
    };
    const workloadMap = new Map(
      stats[0].workload.map((item) => [item._id, item.openTickets])
    );

    res.json({
      ageThresholdDays: threshold,
      totalTickets: totals.total,
      statuses: {
        new: totals.newTickets,
        inProgress: totals.inProgressTickets,
        resolved: totals.resolvedTickets,
        reopened: totals.reopenedTickets
      },
      assignment: {
        pendingAcceptance: totals.pendingAcceptance,
        unassigned: totals.unassignedTickets
      },
      ticketsGroupedByTechnician: stats[0].groupedByTechnician,
      workload: technicians.map((tech) => ({
        technicianId: tech.id,
        technicianName: tech.name,
        openTickets: workloadMap.get(tech.id) || 0
      })),
      ticketsOpenLongerThanThreshold: stats[0].ageingTickets[0]?.count || 0,
      ticketsClosedThisMonth: stats[0].monthlyClosed[0]?.count || 0,
      monthRange: { start: monthStart, endExclusive: monthEnd }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { dashboard };
