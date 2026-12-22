const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const intervalMs = Number(process.env.POLL_INTERVAL_MS || 5000);
let running = false;

async function processDueTasks() {
  if (running) return;
  running = true;

  let client;
  let transactionStarted = false;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;
    const result = await client.query(
      `WITH due AS (
         SELECT id FROM tasks
         WHERE due_at <= NOW() AND completed_at IS NULL AND reminder_sent = FALSE
         ORDER BY due_at
         LIMIT 20
         FOR UPDATE SKIP LOCKED
       ),
       marked AS (
         UPDATE tasks AS task SET reminder_sent = TRUE
         FROM due WHERE task.id = due.id
         RETURNING task.id, task.title, task.due_at
       )
       INSERT INTO reminders (task_id, title, due_at)
       SELECT id, title, due_at FROM marked
       RETURNING task_id, title`
    );
    await client.query("COMMIT");
    transactionStarted = false;

    for (const reminder of result.rows) {
      console.log(`Reminder for task ${reminder.task_id}: ${reminder.title}`);
    }
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Reminder transaction rollback failed:", rollbackError);
      }
    }
    console.error("Reminder check failed:", error);
  } finally {
    if (client) client.release();
    running = false;
  }
}

console.log(`Reminder worker polling every ${intervalMs} ms`);
processDueTasks();
const timer = setInterval(processDueTasks, intervalMs);

async function shutdown() {
  clearInterval(timer);
  await pool.end();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
