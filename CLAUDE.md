# Productivity App — Claude Instructions

## @claude todo tasks

When the user says "check my todo list", "complete task", or anything referencing their daily list, do the following:

1. **Fetch the todo lists**:
```bash
curl -s http://localhost:5500/api/todos/
```

2. **Find @claude tasks**: search all bullets whose `text` contains `"@claude"` and `done` is `false`.

3. **Show the matching tasks** (date + section + bullet text) and confirm which one to work on, or confirm if there's only one.

4. **Work on the task.**

5. **Mark it done** when finished — PUT to `http://localhost:5500/api/todos/{id}` with the full updated `sections` array (set the bullet's `done: true`, preserve everything else).

## Project structure
- Backend: Flask at `http://localhost:5500`
- Frontend: Vite/React at `http://localhost:5174`
