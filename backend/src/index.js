require('dotenv').config();
const app = require('./app');
const prisma = require('./prismaClient');
const { startReminderScheduler } = require('./services/reminder.scheduler');

const PORT = process.env.PORT || 5000;

async function main() {
  try {
    await prisma.$connect();
    console.log('✅ Connected to PostgreSQL via Prisma');
    startReminderScheduler();

    app.listen(PORT, () => {
      console.log(`🚀 TaskFlow API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to connect to database:', error.message);
    process.exit(1);
  }
}

main();

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
