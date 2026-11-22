const { Router } = require('express');
const { body, param, query } = require('express-validator');

const {
  createTask,
  createTaskFromPrompt,
  getTasks,
  getTaskStats,
  getPendingAlarms,
  updateTask,
  deleteTask,
} = require('../controllers/task.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = Router();

// All task routes require authentication (PDF §10)
router.use(authenticate);

const VALID_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
const VALID_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

// ─── POST /api/tasks ──────────────────────────────────────────────────────────
router.post(
  '/ai-parse',
  [
    body('prompt')
      .isString().withMessage('Prompt must be a string.')
      .bail()
      .trim()
      .notEmpty().withMessage('Prompt is required.')
      .isLength({ max: 2000 }).withMessage('Prompt must be 2000 characters or fewer.'),
  ],
  validate,
  createTaskFromPrompt
);

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Task title is required.'),
    body('description').optional().isString(),
    body('priority')
      .optional()
      .toUpperCase()
      .isIn(VALID_PRIORITIES)
      .withMessage(`Priority must be one of: ${VALID_PRIORITIES.join(', ')}.`),
    body('status')
      .optional()
      .toUpperCase()
      .isIn(VALID_STATUSES)
      .withMessage(`Status must be one of: ${VALID_STATUSES.join(', ')}.`),
    body('category').optional().isString().trim(),
    body('dueDate').optional({ nullable: true }).isISO8601().withMessage('dueDate must be a valid ISO 8601 date.'),
  ],
  validate,
  createTask
);

// ─── GET /api/tasks ───────────────────────────────────────────────────────────
router.get(
  '/',
  [
    query('status').optional().toUpperCase().isIn(VALID_STATUSES).withMessage('Invalid status filter.'),
    query('priority').optional().toUpperCase().isIn(VALID_PRIORITIES).withMessage('Invalid priority filter.'),
    query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer.'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100.'),
  ],
  validate,
  getTasks
);

// ─── GET /api/tasks/stats ─────────────────────────────────────────────────────
// Dashboard stats — must be before /:id to avoid route conflict
router.get('/stats', getTaskStats);
router.get('/alarms', getPendingAlarms);

// ─── PATCH /api/tasks/:id ─────────────────────────────────────────────────────
router.patch(
  '/:id',
  [
    param('id').notEmpty().withMessage('Task ID is required.'),
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty.'),
    body('description').optional().isString(),
    body('priority')
      .optional()
      .toUpperCase()
      .isIn(VALID_PRIORITIES)
      .withMessage(`Priority must be one of: ${VALID_PRIORITIES.join(', ')}.`),
    body('status')
      .optional()
      .toUpperCase()
      .isIn(VALID_STATUSES)
      .withMessage(`Status must be one of: ${VALID_STATUSES.join(', ')}.`),
    body('category').optional().isString().trim(),
    body('dueDate').optional({ nullable: true }).isISO8601().withMessage('dueDate must be a valid ISO 8601 date.'),
  ],
  validate,
  updateTask
);

// ─── DELETE /api/tasks/:id ────────────────────────────────────────────────────
router.delete(
  '/:id',
  [param('id').notEmpty().withMessage('Task ID is required.')],
  validate,
  deleteTask
);

module.exports = router;
