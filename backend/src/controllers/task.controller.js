const prisma = require('../prismaClient');
const { parseWithGemini, parseWithRules } = require('../services/ai-task-parser.service');

// ─── POST /api/tasks ──────────────────────────────────────────────────────────
/**
 * Create a task (PDF §10).
 * Task is scoped to the authenticated user's ID.
 */
const createTask = async (req, res, next) => {
  try {
    const { title, description, priority, status, category, dueDate } = req.body;

    const task = await prisma.task.create({
      data: {
        title,
        description: description || null,
        priority: priority || 'MEDIUM',
        status: status || 'PENDING',
        category: category || null,
        dueDate: dueDate ? new Date(dueDate) : null,
        userId: req.user.id,  // scoped to authenticated user (PDF §10)
      },
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      task,
    });
  } catch (error) {
    next(error);
  }
};

// ─── POST /api/tasks/ai-parse ─────────────────────────────────────────────────
const createTaskFromPrompt = async (req, res, next) => {
  try {
    const { prompt } = req.body;
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    let parsedTask;
    let parser = 'rules';

    if (apiKey) {
      try {
        parsedTask = await parseWithGemini(prompt, apiKey);
        parser = 'gemini';
      } catch (error) {
        console.error('Gemini task parsing failed; using the rule-based parser:', error.message);
        parsedTask = parseWithRules(prompt);
        parser = 'rules-fallback';
      }
    } else {
      parsedTask = parseWithRules(prompt);
    }

    const task = await prisma.task.create({
      data: {
        ...parsedTask,
        userId: req.user.id,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Task created from your prompt.',
      task,
      parser,
    });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/tasks ───────────────────────────────────────────────────────────
/**
 * Retrieve current user's tasks (PDF §10).
 * Supports search by title and filter by status or priority (PDF §3, §5).
 */
const getTasks = async (req, res, next) => {
  try {
    const { search, status, priority, category, page = 1, limit = 20 } = req.query;

    const where = {
      userId: req.user.id,  // only the authenticated user's tasks
    };

    // Search by title (PDF §5 — Search and Filter module)
    if (search) {
      where.title = { contains: search, mode: 'insensitive' };
    }

    // Filter by status
    if (status) {
      where.status = status.toUpperCase();
    }

    // Filter by priority
    if (priority) {
      where.priority = priority.toUpperCase();
    }

    // Filter by category
    if (category) {
      where.category = { equals: category, mode: 'insensitive' };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: Number(limit),
      }),
      prisma.task.count({ where }),
    ]);

    res.json({
      success: true,
      data: tasks,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/tasks/stats ─────────────────────────────────────────────────────
/**
 * Dashboard statistics — total, pending, in-progress, completed counts (PDF §5).
 * Also returns completion rate for Analytics module.
 */
const getTaskStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [total, pending, inProgress, completed, overdue] = await Promise.all([
      prisma.task.count({ where: { userId } }),
      prisma.task.count({ where: { userId, status: 'PENDING' } }),
      prisma.task.count({ where: { userId, status: 'IN_PROGRESS' } }),
      prisma.task.count({ where: { userId, status: 'COMPLETED' } }),
      prisma.task.count({
        where: {
          userId,
          dueDate: { lt: new Date() },
          status: { not: 'COMPLETED' },
        },
      }),
    ]);

    // Priority distribution
    const byPriority = await prisma.task.groupBy({
      by: ['priority'],
      where: { userId },
      _count: { priority: true },
    });

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    res.json({
      success: true,
      stats: {
        total,
        pending,
        inProgress,
        completed,
        overdue,
        completionRate,
        byPriority: byPriority.reduce((acc, item) => {
          acc[item.priority] = item._count.priority;
          return acc;
        }, {}),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/tasks/alarms ────────────────────────────────────────────────────
const getPendingAlarms = async (req, res, next) => {
  try {
    const alarms = await prisma.task.findMany({
      where: {
        userId: req.user.id,
        reminderSent: true,
        status: { not: 'COMPLETED' },
      },
      select: { id: true, title: true, dueDate: true },
      orderBy: { dueDate: 'asc' },
    });

    res.json({ success: true, alarms });
  } catch (error) {
    next(error);
  }
};

// ─── PATCH /api/tasks/:id ─────────────────────────────────────────────────────
/**
 * Update a task (PDF §10).
 * Operation scoped to authenticated user — cannot update another user's task.
 */
const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, priority, status, category, dueDate } = req.body;

    // Verify ownership (PDF testing strategy: user cannot update another user's tasks)
    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }
    if (existing.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden. You do not own this task.' });
    }

    const nextDueDate = dueDate ? new Date(dueDate) : null;
    const dueDateChanged = dueDate !== undefined &&
      (existing.dueDate?.getTime() ?? null) !== (nextDueDate?.getTime() ?? null);
    const reminderNeedsReset =
      dueDateChanged ||
      (status !== undefined && existing.status === 'COMPLETED' && status.toUpperCase() !== 'COMPLETED');

    const updated = await prisma.task.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(priority !== undefined && { priority: priority.toUpperCase() }),
        ...(status !== undefined && { status: status.toUpperCase() }),
        ...(category !== undefined && { category }),
        ...(dueDate !== undefined && { dueDate: nextDueDate }),
        ...(reminderNeedsReset && { reminderSent: false }),
      },
    });

    res.json({
      success: true,
      message: 'Task updated successfully.',
      task: updated,
    });
  } catch (error) {
    next(error);
  }
};

// ─── DELETE /api/tasks/:id ────────────────────────────────────────────────────
/**
 * Delete a task (PDF §10).
 * Operation scoped to authenticated user — cannot delete another user's task.
 */
const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verify ownership
    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }
    if (existing.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden. You do not own this task.' });
    }

    await prisma.task.delete({ where: { id } });

    res.json({ success: true, message: 'Task deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  createTaskFromPrompt,
  getTasks,
  getTaskStats,
  getPendingAlarms,
  updateTask,
  deleteTask,
};
