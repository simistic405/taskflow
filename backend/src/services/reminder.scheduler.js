const cron = require('node-cron');
const prisma = require('../prismaClient');

const checkUpcomingTaskReminders = async () => {
  const now = new Date();
  const within24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const { count } = await prisma.task.updateMany({
    where: {
      status: { not: 'COMPLETED' },
      dueDate: { gte: new Date(now.getTime() - 60 * 1000), lte: within24Hours },
      reminderSent: false,
    },
    data: { reminderSent: true },
  });

  if (count > 0) {
    console.log(`Queued ${count} task reminder(s).`);
  }
};

const startReminderScheduler = () => {
  cron.schedule('* * * * *', () => {
    checkUpcomingTaskReminders().catch((error) => {
      console.error('Task reminder scheduler failed:', error);
    });
  });

  checkUpcomingTaskReminders().catch((error) => {
    console.error('Initial task reminder check failed:', error);
  });
};

module.exports = { startReminderScheduler };
