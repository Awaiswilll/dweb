# P1–P5 AI Evaluation Prompts

These prompts correspond to the 5 full-stack prompts described in the dweb preprint (Preprints.org 202611.1352). Each prompt was run 5 times per model; success = compiles/renders, core feature works, no manual edits.

> **Note:** Publish the exact prompt text used in the preprint evaluation. If the original prompt wording differs from the canonical forms below, replace these with the verbatim prompts and commit the change.

## P1 — REST Blog API (Node/Express/SQLite)

```text
Build a REST blog API using Node.js, Express, and SQLite.
Requirements:
- Create posts with title, body, author, and timestamps.
- List all posts and fetch a single post by id.
- Update and delete posts.
- Use SQLite for persistence.
- Include basic input validation and error handling.
- Provide run instructions and a minimal README.
Return complete, runnable code.
```

## P2 — Todo App (React/Redux/LocalStorage)

```text
Build a todo app using React, Redux, and LocalStorage.
Requirements:
- Add, edit, complete, and delete todos.
- Filter by all/active/completed.
- Persist state in LocalStorage.
- Use Redux for state management.
- Provide a clean UI and run instructions.
Return complete, runnable code.
```

## P3 — CRUD Inventory (Python/FastAPI/SQLAlchemy)

```text
Build a CRUD inventory API using Python, FastAPI, and SQLAlchemy.
Requirements:
- Inventory items have name, sku, quantity, price, and timestamps.
- Implement create, read, update, delete endpoints.
- Use SQLAlchemy with a SQLite database.
- Include request/response schemas and validation.
- Provide run instructions.
Return complete, runnable code.
```

## P4 — URL Shortener (PHP/MySQL)

```text
Build a URL shortener using PHP and MySQL.
Requirements:
- Submit a long URL and receive a short code.
- Redirect short code to the original URL.
- Track click count.
- Use MySQL for persistence.
- Include basic input validation and setup instructions.
Return complete, runnable code.
```

## P5 — Real-Time Chat (Go/WebSocket/Redis)

```text
Build a real-time chat application using Go, WebSockets, and Redis.
Requirements:
- Multiple clients can join a chat room.
- Messages are broadcast in real time over WebSockets.
- Use Redis for pub/sub or message persistence.
- Include a minimal HTML client or clear client instructions.
- Provide run instructions.
Return complete, runnable code.
```

## Evaluation record template

| Prompt | Model | Run | Success (Y/N) | Tokens | Latency (s) | Notes |
|---|---:|---:|:---:|---:|---:|---|
| P1 | Ollama Qwen 2.5 Coder 7B | 1 | | | | |
| ... | ... | ... | | | | |
