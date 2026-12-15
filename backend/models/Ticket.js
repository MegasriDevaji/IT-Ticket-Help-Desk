const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    authorId: { type: String, required: true },
    authorName: { type: String, required: true },
    authorRole: { type: String, enum: ['user', 'technician', 'manager'], required: true },
    message: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const auditSchema = new mongoose.Schema(
  {
    previousTechnicianId: { type: String, default: null },
    previousTechnicianName: { type: String, default: null },
    newTechnicianId: { type: String, default: null },
    newTechnicianName: { type: String, default: null },
    reason: { type: String, trim: true, default: '' },
    changedBy: { type: String, required: true },
    changedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const ticketSchema = new mongoose.Schema(
  {
    requesterName: { type: String, required: true, trim: true },
    requesterId: { type: String, required: true },
    category: {
      type: String,
      required: true,
      enum: ['Hardware issue', 'Software issue', 'Credential and account issues']
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    claimedUrgency: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    proposedTechnicianId: { type: String, default: null },
    proposedTechnicianName: { type: String, default: null },
    assigneeId: { type: String, default: null },
    assigneeName: { type: String, default: null },
    assignmentStatus: {
      type: String,
      enum: ['Pending Acceptance', 'Accepted', 'Manager Assigned', 'Unassigned'],
      default: 'Unassigned'
    },
    acceptedAt: { type: Date, default: null },
    actualPriority: { type: String, enum: ['Low', 'Medium', 'High'], default: null },
    status: {
      type: String,
      enum: ['New', 'In Progress', 'Resolved', 'Reopened'],
      default: 'New'
    },
    resolutionNotes: { type: String, default: '', trim: true },
    resolvedAt: { type: Date, default: null },
    comments: { type: [commentSchema], default: [] },
    assignmentAudit: { type: [auditSchema], default: [] }
  },
  { timestamps: true, collection: 'tickets' }
);

ticketSchema.index({ title: 'text', requesterName: 'text' });

module.exports = mongoose.model('Ticket', ticketSchema);
