const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const {
  createTicket,
  listTickets,
  getTicket,
  ticketAction
} = require('../controllers/ticketController');

const router = express.Router();
router.use(authenticate);

router.post(
  '/',
  authorize('user'),
  [
    body('requesterName').isString().trim().notEmpty().isLength({ max: 100 }),
    body('category').isIn(['Hardware issue', 'Software issue', 'Credential and account issues']),
    body('title').isString().trim().notEmpty().isLength({ max: 200 }),
    body('description').isString().trim().notEmpty().isLength({ max: 5000 }),
    body('claimedUrgency').optional().isIn(['Low', 'Medium', 'High'])
  ],
  createTicket
);

router.get(
  '/',
  [
    query('status').optional().isIn(['New', 'In Progress', 'Resolved', 'Reopened']),
    query('assigneeId').optional().isString().trim().isLength({ max: 50 }),
    query('assignmentStatus').optional().isIn(['Pending Acceptance', 'Accepted', 'Manager Assigned', 'Unassigned']),
    query('category').optional().isIn(['Hardware issue', 'Software issue', 'Credential and account issues']),
    query('search').optional().isString().trim().isLength({ max: 100 }),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  listTickets
);

router.patch(
  '/:id/action',
  [
    param('id').isMongoId(),
    body('action').isIn([
      'accept', 'reject', 'managerAssign', 'setPriority',
      'updateStatus', 'addComment', 'reassign', 'reopen'
    ]),
    body('technicianId').optional().isString().trim().isLength({ min: 1, max: 20 }),
    body('reason').optional().isString().trim().isLength({ max: 500 }),
    body('priority').optional().isIn(['Low', 'Medium', 'High']),
    body('status').optional().isIn(['New', 'In Progress', 'Resolved', 'Reopened']),
    body('resolutionNotes').optional().isString().trim().isLength({ max: 5000 }),
    body('message').optional().isString().trim().notEmpty().isLength({ max: 2000 })
  ],
  ticketAction
);

router.get('/:id', param('id').isMongoId(), getTicket);

module.exports = router;
