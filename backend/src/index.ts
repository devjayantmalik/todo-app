import { Hono } from "hono";
import { cors } from "hono/cors";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { Database } from "bun:sqlite";

// ── Database setup ──────────────────────────────────────────────────────────
const db = new Database("todos.db", { create: true });

db.run(`
  CREATE TABLE IF NOT EXISTS todos (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT    NOT NULL,
    completed  INTEGER NOT NULL DEFAULT 0,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  )
`);

// ── Zod schemas ─────────────────────────────────────────────────────────────
const CreateTodoSchema = z.object({
  title: z.string().min(1, "Title is required").max(500),
});

const UpdateTodoSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  completed: z.boolean().optional(),
});

// ── Helpers ─────────────────────────────────────────────────────────────────
type TodoRow = {
  id: number;
  title: string;
  completed: number;
  created_at: string;
};

function rowToTodo(row: TodoRow) {
  return { ...row, completed: row.completed === 1 };
}

// ── App ─────────────────────────────────────────────────────────────────────
const app = new Hono();

app.use(
  "*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })
);

// GET /todos
app.get("/todos", (c) => {
  const rows = db.query("SELECT * FROM todos ORDER BY id DESC").all() as TodoRow[];
  return c.json(rows.map(rowToTodo));
});

// POST /todos
app.post("/todos", zValidator("json", CreateTodoSchema), (c) => {
  const { title } = c.req.valid("json");
  const stmt = db.prepare("INSERT INTO todos (title) VALUES (?) RETURNING *");
  const row = stmt.get(title) as TodoRow;
  return c.json(rowToTodo(row), 201);
});

// PATCH /todos/:id
app.patch("/todos/:id", zValidator("json", UpdateTodoSchema), (c) => {
  const id = Number(c.req.param("id"));
  const data = c.req.valid("json");

  const existing = db.query("SELECT * FROM todos WHERE id = ?").get(id) as TodoRow | null;
  if (!existing) {
    return c.json({ error: "Todo not found" }, 404);
  }

  const title = data.title ?? existing.title;
  const completed = data.completed !== undefined ? (data.completed ? 1 : 0) : existing.completed;

  const stmt = db.prepare(
    "UPDATE todos SET title = ?, completed = ? WHERE id = ? RETURNING *"
  );
  const row = stmt.get(title, completed, id) as TodoRow;
  return c.json(rowToTodo(row));
});

// DELETE /todos/:id
app.delete("/todos/:id", (c) => {
  const id = Number(c.req.param("id"));
  const existing = db.query("SELECT id FROM todos WHERE id = ?").get(id);
  if (!existing) {
    return c.json({ error: "Todo not found" }, 404);
  }
  db.run("DELETE FROM todos WHERE id = ?", [id]);
  return c.json({ success: true });
});

// ── Start ────────────────────────────────────────────────────────────────────
const port = Number(process.env.PORT ?? 3000);
console.log(`Backend running on http://localhost:${port}`);

export default {
  port,
  fetch: app.fetch,
};
