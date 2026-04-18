# todo-app

A full-stack todo application with a separate backend and frontend.

## Features

- ✅ Create, edit, and delete todos
- ✅ Mark todos as complete / incomplete
- ✅ Filter todos by status (All / Active / Completed)
- ✅ Clear all completed todos
- ✅ Mobile responsive design
- ✅ Accessible (ARIA labels, keyboard navigation, live regions)
- ✅ Dark mode support

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 19, Vite, TypeScript          |
| Backend  | Bun, Hono, Zod, SQLite (bun:sqlite) |

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) ≥ 1.0

### Backend

```bash
cd backend
bun install        # or: npm install
bun run dev        # starts on http://localhost:3000
```

### Frontend

```bash
cd frontend
npm install
npm run dev        # starts on http://localhost:5173
```

The frontend reads the backend URL from the `VITE_API_URL` environment variable (defaults to `http://localhost:3000`).

---

## API Reference

| Method | Path          | Body                          | Description           |
|--------|---------------|-------------------------------|-----------------------|
| GET    | `/todos`      | —                             | List all todos        |
| POST   | `/todos`      | `{ title: string }`           | Create a new todo     |
| PATCH  | `/todos/:id`  | `{ title?, completed? }`      | Update a todo         |
| DELETE | `/todos/:id`  | —                             | Delete a todo         |
