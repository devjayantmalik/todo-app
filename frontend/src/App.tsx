import { useState, useEffect, useRef } from 'react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

type Todo = {
  id: number
  title: string
  completed: boolean
  created_at: string
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json() as Promise<T>
}

function TodoItem({
  todo,
  onToggle,
  onDelete,
  onEdit,
}: {
  todo: Todo
  onToggle: (id: number, completed: boolean) => void
  onDelete: (id: number) => void
  onEdit: (id: number, title: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(todo.title)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  function commitEdit() {
    const trimmed = draft.trim()
    if (trimmed && trimmed !== todo.title) onEdit(todo.id, trimmed)
    else setDraft(todo.title)
    setEditing(false)
  }

  return (
    <li className={`todo-item${todo.completed ? ' completed' : ''}`}>
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={() => onToggle(todo.id, !todo.completed)}
        aria-label={`Mark "${todo.title}" as ${todo.completed ? 'incomplete' : 'complete'}`}
        className="todo-checkbox"
      />

      {editing ? (
        <input
          ref={inputRef}
          className="todo-edit-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitEdit()
            if (e.key === 'Escape') { setDraft(todo.title); setEditing(false) }
          }}
          aria-label="Edit todo title"
        />
      ) : (
        <span
          className="todo-title"
          onDoubleClick={() => setEditing(true)}
          title="Double-click to edit"
        >
          {todo.title}
        </span>
      )}

      <div className="todo-actions">
        <button
          onClick={() => setEditing(true)}
          aria-label={`Edit "${todo.title}"`}
          className="btn-icon btn-edit"
          disabled={editing}
        >
          ✏️
        </button>
        <button
          onClick={() => onDelete(todo.id)}
          aria-label={`Delete "${todo.title}"`}
          className="btn-icon btn-delete"
        >
          🗑️
        </button>
      </div>
    </li>
  )
}

type Filter = 'all' | 'active' | 'completed'

function App() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [newTitle, setNewTitle] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const addInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    apiFetch<Todo[]>('/todos')
      .then(setTodos)
      .catch((e: unknown) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const title = newTitle.trim()
    if (!title) return
    try {
      const todo = await apiFetch<Todo>('/todos', {
        method: 'POST',
        body: JSON.stringify({ title }),
      })
      setTodos((prev) => [todo, ...prev])
      setNewTitle('')
      addInputRef.current?.focus()
    } catch (e: unknown) {
      setError(String(e))
    }
  }

  async function handleToggle(id: number, completed: boolean) {
    try {
      const updated = await apiFetch<Todo>(`/todos/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      })
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)))
    } catch (e: unknown) {
      setError(String(e))
    }
  }

  async function handleDelete(id: number) {
    try {
      await apiFetch(`/todos/${id}`, { method: 'DELETE' })
      setTodos((prev) => prev.filter((t) => t.id !== id))
    } catch (e: unknown) {
      setError(String(e))
    }
  }

  async function handleEdit(id: number, title: string) {
    try {
      const updated = await apiFetch<Todo>(`/todos/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title }),
      })
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)))
    } catch (e: unknown) {
      setError(String(e))
    }
  }

  async function handleClearCompleted() {
    const completed = todos.filter((t) => t.completed)
    try {
      await Promise.all(completed.map((t) => apiFetch(`/todos/${t.id}`, { method: 'DELETE' })))
      setTodos((prev) => prev.filter((t) => !t.completed))
    } catch (e: unknown) {
      setError(String(e))
    }
  }

  const filtered = todos.filter((t) => {
    if (filter === 'active') return !t.completed
    if (filter === 'completed') return t.completed
    return true
  })

  const activeCount = todos.filter((t) => !t.completed).length
  const completedCount = todos.filter((t) => t.completed).length

  return (
    <main className="app" aria-label="Todo application">
      <header className="app-header">
        <h1>My Todos</h1>
      </header>

      <form className="add-form" onSubmit={handleAdd} aria-label="Add a new todo">
        <input
          ref={addInputRef}
          className="add-input"
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="What needs to be done?"
          aria-label="New todo title"
          maxLength={500}
        />
        <button type="submit" className="btn-add" disabled={!newTitle.trim()}>
          Add
        </button>
      </form>

      {error && (
        <div role="alert" className="error-banner">
          {error}
          <button onClick={() => setError(null)} aria-label="Dismiss error" className="btn-dismiss">
            ✕
          </button>
        </div>
      )}

      <section className="filter-bar" aria-label="Filter todos">
        {(['all', 'active', 'completed'] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`btn-filter${filter === f ? ' active' : ''}`}
            aria-pressed={filter === f}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </section>

      {loading ? (
        <p className="status-msg" aria-live="polite">Loading todos…</p>
      ) : filtered.length === 0 ? (
        <p className="status-msg" aria-live="polite">
          {filter === 'all' ? 'No todos yet. Add one above!' : `No ${filter} todos.`}
        </p>
      ) : (
        <ul className="todo-list" aria-label="Todo list">
          {filtered.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onToggle={handleToggle}
              onDelete={handleDelete}
              onEdit={handleEdit}
            />
          ))}
        </ul>
      )}

      {todos.length > 0 && (
        <footer className="app-footer">
          <span aria-live="polite">
            {activeCount} item{activeCount !== 1 ? 's' : ''} left
          </span>
          {completedCount > 0 && (
            <button onClick={handleClearCompleted} className="btn-clear">
              Clear completed ({completedCount})
            </button>
          )}
        </footer>
      )}
    </main>
  )
}

export default App
