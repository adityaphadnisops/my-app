const http = require("node:http");
const { Pool } = require("pg");
const { validateTaskInput } = require("./validation");

const port = Number(process.env.PORT || 3001);
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function sendJson(response, status, value) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(value));
}

async function readJson(request) {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > 32 * 1024) {
      const error = new Error("Request body is too large.");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.status = 400;
    throw error;
  }
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

  try {
    if (request.method === "GET" && url.pathname === "/health") {
      await pool.query("SELECT 1");
      return sendJson(response, 200, { status: "ok" });
    }

    if (request.method === "GET" && url.pathname === "/tasks") {
      const result = await pool.query(
        `SELECT id, title, due_at AS "dueAt", completed_at AS "completedAt",
                reminder_sent AS "reminderSent", created_at AS "createdAt"
         FROM tasks ORDER BY created_at DESC LIMIT 100`
      );
      return sendJson(response, 200, result.rows);
    }

    if (request.method === "POST" && url.pathname === "/tasks") {
      const input = validateTaskInput(await readJson(request));
      if (input.error) return sendJson(response, 400, { error: input.error });

      const result = await pool.query(
        `INSERT INTO tasks (title, due_at) VALUES ($1, $2)
         RETURNING id, title, due_at AS "dueAt", completed_at AS "completedAt",
                   reminder_sent AS "reminderSent", created_at AS "createdAt"`,
        [input.value.title, input.value.dueAt]
      );
      return sendJson(response, 201, result.rows[0]);
    }

    if (request.method === "GET" && url.pathname === "/reminders") {
      const result = await pool.query(
        `SELECT id, task_id AS "taskId", title, due_at AS "dueAt", sent_at AS "sentAt"
         FROM reminders ORDER BY sent_at DESC LIMIT 20`
      );
      return sendJson(response, 200, result.rows);
    }

    const completeMatch = url.pathname.match(/^\/tasks\/(\d+)\/complete$/);
    if (request.method === "PATCH" && completeMatch) {
      const result = await pool.query(
        `UPDATE tasks SET completed_at = COALESCE(completed_at, NOW())
         WHERE id = $1
         RETURNING id, title, due_at AS "dueAt", completed_at AS "completedAt",
                   reminder_sent AS "reminderSent", created_at AS "createdAt"`,
        [completeMatch[1]]
      );
      if (result.rowCount === 0) return sendJson(response, 404, { error: "Task not found." });
      return sendJson(response, 200, result.rows[0]);
    }

    return sendJson(response, 404, { error: "Route not found." });
  } catch (error) {
    if (error.status) return sendJson(response, error.status, { error: error.message });
    console.error("API request failed:", error);
    return sendJson(response, 500, { error: "The server could not complete the request." });
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Task API listening on port ${port}`);
});

async function shutdown() {
  server.close();
  await pool.end();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
