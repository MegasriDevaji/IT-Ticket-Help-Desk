const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');

const isValidObjectId = (id) => mongoose.isValidObjectId(String(id));

const auditAssignment = (ticket, previous, next, reason, changedBy) => {
  ticket.assignmentAudit.push({
    previousTechnicianId: previous.id,
    previousTechnicianName: previous.name,
    newTechnicianId: next.id,
    newTechnicianName: next.name,
    reason,
    changedBy,
    changedAt: new Date()
  });
};

module.exports = { isValidObjectId, auditAssignment };
