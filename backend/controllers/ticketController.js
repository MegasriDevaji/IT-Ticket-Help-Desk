const { validationResult } = require('express-validator');
const Ticket = require('../models/Ticket');
const { technicians, findUserById } = require('../config/users');
const { offerLeastLoadedTechnician } = require('../services/assignmentService');
const { isValidObjectId, auditAssignment } = require('../services/ticketService');
const { addTicketAge } = require('../utils/ticketAge');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const canViewTicket = (user, ticket) =>
  user.role === 'manager' ||
  (user.role === 'user' && ticket.requesterId === user.id) ||
  (user.role === 'technician' &&
    (ticket.assigneeId === user.id || ticket.proposedTechnicianId === user.id));

const getTicketOr404 = async (id) => {
  if (!isValidObjectId(id)) {
    const error = new Error('Invalid ticket ID');
    error.status = 400;
    throw error;
  }
  const ticket = await Ticket.findById(id);
  if (!ticket) {
    const error = new Error('Ticket not found');
    error.status = 404;
    throw error;
  }
  return ticket;
};

const createTicket = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: 'Validation failed', errors: errors.array() });

    const proposed = await offerLeastLoadedTechnician([]);
    const ticket = await Ticket.create({
      requesterName: req.user.name,
      requesterId: req.user.id,
      category: req.body.category,
      title: req.body.title,
      description: req.body.description,
      claimedUrgency: req.body.claimedUrgency,
      proposedTechnicianId: proposed.id,
      proposedTechnicianName: proposed.name,
      assignmentStatus: proposed.id ? 'Pending Acceptance' : 'Unassigned',
      assigneeId: null,
      assigneeName: null
    });

    res.status(201).json(addTicketAge(ticket));
  } catch (error) {
    next(error);
  }
};

const listTickets = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const filter = {};

    if (req.query.status) filter.status = req.query.status;
    if (req.query.assignmentStatus) filter.assignmentStatus = req.query.assignmentStatus;
    if (req.query.category) filter.category = req.query.category;

    if (req.query.assigneeId) {
      filter.assigneeId =
        req.query.assigneeId === 'unassigned'
          ? null
          : escapeRegex(req.query.assigneeId);
    }

    if (req.query.search) {
      const rawSearch = req.query.search.trim().slice(0, 100).replace(/^#/, '');
      const search = escapeRegex(rawSearch);
      if (search) {
        const regex = new RegExp(search, 'i');
        filter.$or = [
          { title: regex },
          { requesterName: regex },
          { category: regex },
          { assigneeName: regex },
          { proposedTechnicianName: regex }
        ];
      }
    }

    if (req.user.role === 'user') {
      filter.requesterId = req.user.id;
    } else if (req.user.role === 'technician') {
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ proposedTechnicianId: req.user.id }, { assigneeId: req.user.id }] }
      ];
    }

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Ticket.countDocuments(filter)
    ]);

    res.json({
      tickets: tickets.map((ticket) => addTicketAge(ticket)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const getTicket = async (req, res, next) => {
  try {
    const ticket = await getTicketOr404(req.params.id);
    if (!canViewTicket(req.user, ticket)) return res.status(403).json({ message: 'Forbidden ticket access' });
    res.json(addTicketAge(ticket));
  } catch (error) {
    next(error);
  }
};

const ticketAction = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: 'Validation failed', errors: errors.array() });

    const ticket = await getTicketOr404(req.params.id);
    const action = req.body.action;

    if (action === 'accept') {
      if (req.user.role !== 'technician') return res.status(403).json({ message: 'Only technicians can accept tickets' });
      if (ticket.assignmentStatus !== 'Pending Acceptance') {
        return res.status(409).json({ message: 'Ticket is not pending acceptance' });
      }
      if (ticket.proposedTechnicianId !== req.user.id) {
        return res.status(403).json({ message: 'This ticket was offered to another technician' });
      }

      const accepted = await Ticket.findOneAndUpdate(
        {
          _id: ticket._id,
          assignmentStatus: 'Pending Acceptance',
          proposedTechnicianId: req.user.id
        },
        {
          $set: {
            assigneeId: req.user.id,
            assigneeName: req.user.name,
            assignmentStatus: 'Accepted',
            acceptedAt: new Date()
          }
        },
        { new: true, runValidators: true }
      );
      if (!accepted) return res.status(409).json({ message: 'Ticket acceptance conflicted with another update' });
      return res.json(addTicketAge(accepted));
    }

    if (action === 'reject') {
      if (req.user.role !== 'technician') return res.status(403).json({ message: 'Only technicians can reject tickets' });
      if (ticket.assignmentStatus !== 'Pending Acceptance' ||
          ticket.proposedTechnicianId !== req.user.id) {
        return res.status(409).json({ message: 'You do not have a pending offer for this ticket' });
      }

      const previous = {
        id: ticket.proposedTechnicianId,
        name: ticket.proposedTechnicianName
      };
      const reason = req.body.reason || 'Technician rejected the pending offer';
      const next = await offerLeastLoadedTechnician([req.user.id], ticket._id);

      const rejected = await Ticket.findOneAndUpdate(
        {
          _id: ticket._id,
          assignmentStatus: 'Pending Acceptance',
          proposedTechnicianId: req.user.id
        },
        {
          $set: {
            proposedTechnicianId: next.id,
            proposedTechnicianName: next.name,
            assigneeId: null,
            assigneeName: null,
            assignmentStatus: next.id ? 'Pending Acceptance' : 'Unassigned'
          }
        },
        { new: true }
      );
      if (!rejected) return res.status(409).json({ message: 'Ticket rejection conflicted with another update' });
      if (next.id) {
        auditAssignment(rejected, previous, { id: next.id, name: next.name }, reason, req.user.name);
        await rejected.save();
      }
      return res.json(addTicketAge(rejected));
    }

    if (action === 'managerAssign') {
      if (req.user.role !== 'manager') return res.status(403).json({ message: 'Only the manager can assign tickets' });
      if (ticket.assignmentStatus === 'Accepted') {
        return res.status(409).json({ message: 'Accepted tickets cannot be reassigned through manager override' });
      }
      const technician = technicians.find((tech) => tech.id === req.body.technicianId);
      if (!technician) return res.status(400).json({ message: 'Invalid technician ID' });
      const previous = { id: ticket.proposedTechnicianId, name: ticket.proposedTechnicianName };
      auditAssignment(ticket, previous, { id: technician.id, name: technician.name },
        req.body.reason || 'Manager assignment', req.user.name);
      ticket.proposedTechnicianId = technician.id;
      ticket.proposedTechnicianName = technician.name;
      ticket.assigneeId = technician.id;
      ticket.assigneeName = technician.name;
      ticket.assignmentStatus = 'Manager Assigned';
      ticket.acceptedAt = null;
      await ticket.save();
      return res.json(addTicketAge(ticket));
    }

    if (action === 'setPriority') {
      if (!['technician', 'manager'].includes(req.user.role)) {
        return res.status(403).json({ message: 'Only technicians or the manager can set priority' });
      }
      if (req.user.role === 'technician' && ticket.assigneeId !== req.user.id) {
        return res.status(403).json({ message: 'Only the assigned technician can set priority' });
      }
      ticket.actualPriority = req.body.priority;
      await ticket.save();
      return res.json(addTicketAge(ticket));
    }

    if (action === 'updateStatus') {
      if (req.user.role !== 'technician') return res.status(403).json({ message: 'Only technicians can change status' });
      if (ticket.assigneeId !== req.user.id) return res.status(403).json({ message: 'You are not the official assignee' });

      const allowed = ['New', 'Reopened'].includes(ticket.status) && req.body.status === 'In Progress' ||
        ticket.status === 'In Progress' && req.body.status === 'Resolved';
      if (!allowed) return res.status(409).json({ message: `Invalid status transition: ${ticket.status} to ${req.body.status}` });
      if (req.body.status === 'Resolved') {
        if (!req.body.resolutionNotes || !req.body.resolutionNotes.trim()) {
          return res.status(400).json({ message: 'resolutionNotes is required to resolve a ticket' });
        }
        ticket.resolutionNotes = req.body.resolutionNotes.trim();
        ticket.resolvedAt = new Date();
      }
      ticket.status = req.body.status;
      await ticket.save();
      return res.json(addTicketAge(ticket));
    }

    if (action === 'addComment') {
      if (!canViewTicket(req.user, ticket)) return res.status(403).json({ message: 'Forbidden ticket access' });
      ticket.comments.push({
        authorId: req.user.id,
        authorName: req.user.name,
        authorRole: req.user.role,
        message: req.body.message,
        createdAt: new Date()
      });
      await ticket.save();
      return res.json(addTicketAge(ticket));
    }

    if (action === 'reassign') {
      if (req.user.role !== 'manager') return res.status(403).json({ message: 'Only the manager can reassign tickets' });
      const technician = technicians.find((tech) => tech.id === req.body.technicianId);
      if (!technician) return res.status(400).json({ message: 'Invalid technician ID' });
      const previous = {
        id: ticket.assigneeId || ticket.proposedTechnicianId,
        name: ticket.assigneeName || ticket.proposedTechnicianName
      };
      auditAssignment(ticket, previous, { id: technician.id, name: technician.name },
        req.body.reason || 'Manager reassignment', req.user.name);
      ticket.proposedTechnicianId = technician.id;
      ticket.proposedTechnicianName = technician.name;
      ticket.assigneeId = technician.id;
      ticket.assigneeName = technician.name;
      ticket.assignmentStatus = 'Manager Assigned';
      ticket.acceptedAt = ticket.acceptedAt || new Date();
      await ticket.save();
      return res.json(addTicketAge(ticket));
    }

    if (action === 'reopen') {
      if (req.user.role !== 'user') {
        return res.status(403).json({ message: 'Only the employee who raised the ticket can reopen it' });
      }
      if (ticket.requesterId !== req.user.id) {
        return res.status(403).json({ message: 'Only the employee who raised this ticket can reopen it' });
      }
      if (ticket.status !== 'Resolved') {
        return res.status(409).json({ message: 'Only resolved tickets can be reopened' });
      }

      const reopenReason = req.body.reason?.trim() || req.body.message?.trim();
      const notes = [
        reopenReason ? `Reopen requested by ${req.user.name}: ${reopenReason}` : `Ticket reopened by ${req.user.name}.`,
        ticket.resolutionNotes ? `Previous resolution: ${ticket.resolutionNotes}` : ''
      ].filter(Boolean);

      ticket.comments.push({
        authorId: req.user.id,
        authorName: req.user.name,
        authorRole: req.user.role,
        message: notes.join(' '),
        createdAt: new Date()
      });
      ticket.status = 'Reopened';
      ticket.resolvedAt = null;
      await ticket.save();
      return res.json(addTicketAge(ticket));
    }

    return res.status(400).json({ message: 'Unsupported action' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createTicket, listTickets, getTicket, ticketAction };
