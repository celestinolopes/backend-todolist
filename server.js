const express = require("express");
const Database = require("better-sqlite3");

const app = express();
const dbPath = process.env.DATABASE_PATH || "todos.db";
const db = new Database(dbPath);
const port = process.env.PORT || 3000;

app.use(express.json());

db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT    NOT NULL,
    done  INTEGER NOT NULL DEFAULT 0
  )
`);

const findTodoById = (id) => db.prepare("SELECT * FROM todos WHERE id = ?").get(id);

// GET /todos
app.get("/todos", (req, res) => {
  const todos = db.prepare("SELECT * FROM todos ORDER BY id DESC").all();
  res.json(todos);
});

// GET /todos/:id
app.get("/todos/:id", (req, res) => {
  const todo = findTodoById(req.params.id);

  if (!todo) {
    return res.status(404).json({ error: "Not found" });
  }

  res.json(todo);
});

// POST /todos
app.post("/todos", (req, res) => {
  const { title } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: "title é obrigatório" });
  }

  const result = db.prepare("INSERT INTO todos (title) VALUES (?)").run(title.trim());
  const todo = findTodoById(result.lastInsertRowid);

  res.status(201).json(todo);
});

// PATCH /todos/:id
app.patch("/todos/:id", (req, res) => {
  const todo = findTodoById(req.params.id);

  if (!todo) {
    return res.status(404).json({ error: "Not found" });
  }

  const title = req.body.title === undefined ? todo.title : String(req.body.title).trim();
  const done = req.body.done === undefined ? todo.done : req.body.done ? 1 : 0;

  if (!title) {
    return res.status(400).json({ error: "title não pode ser vazio" });
  }

  db.prepare("UPDATE todos SET title = ?, done = ? WHERE id = ?").run(title, done, todo.id);

  res.json(findTodoById(todo.id));
});

// DELETE /todos/:id
app.delete("/todos/:id", (req, res) => {
  const result = db.prepare("DELETE FROM todos WHERE id = ?").run(req.params.id);

  if (!result.changes) {
    return res.status(404).json({ error: "Not found" });
  }

  res.json({ ok: true });
});

app.use((req, res) => {
  res.status(404).json({ error: "Rota não encontrada" });
});

app.listen(port, () => {
  console.log(`API rodando em http://localhost:${port}`);
});
