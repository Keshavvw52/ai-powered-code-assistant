# AI Code Assistant

A browser workspace for reviewing, explaining, documenting, testing, translating and refactoring code, built on Google Gemini.

**Live:** https://ai-powered-code-assistant-eta.vercel.app

#deployed link
https://ai-powered-code-assistant-eta.vercel.app/

## Features

| Tool | What you get back |
| --- | --- |
| Review | Grade, score out of 100, and findings (bug / security / performance / style) pinned to lines in the editor |
| Explain | Overview, walkthrough, line notes, parameters, time and space complexity, at beginner, intermediate or expert depth |
| Generate | Snippet, function, module or scaffold from a prompt, streamed, with follow-up refinement |
| Tests | A full test file in the language's usual framework (pytest, Jest, Vitest, testing, JUnit 5, cargo test, GoogleTest) |
| Docs | Doc comments in the native format (docstrings, JSDoc, TSDoc, GoDoc, Javadoc, rustdoc, Doxygen) |
| Translate | Idiomatic ports between Python, JavaScript, TypeScript, Go, Java, Rust and C++ |
| Refactor | Before and after suggestions with metrics, applied to the file one at a time |

Also included: multi-tab Monaco editor (tabs persist in the browser), opening local files, a snippet library, and an activity log of past runs.

Keyboard: `Ctrl/⌘ + Enter` runs the active tool; `Alt + 1–7` switches tools.

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Zustand, Monaco Editor
- **Backend:** Node.js 20+, Express 5, Zod, sql.js (SQLite), JWT auth
- **AI:** Google Gemini via `@google/genai` (streamed over Server-Sent Events)

## Project structure

```text
backend/
  src/
    config/        env + constants
    middleware/    JWT auth
    models/        sql.js database + demo user seed
    prompts/       prompt builders per tool
    routes/        auth, ai (all tools), snippets, history
    services/      Gemini client (JSON + streaming)
frontend/
  src/
    components/    ui primitives, marketing, workspace (editor, tool panel, tools/)
    pages/         Landing, AuthPage, app/ (AppShell, Workspace, Library, Activity)
    lib/           api client, languages, utils
    store/         auth + workspace state
  vercel.json      SPA rewrites so deep links work
```

## Environment variables

`backend/.env` (copy from `backend/.env.example`):

| Variable | Required | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | yes | From Google AI Studio |
| `JWT_SECRET` | yes in production | Server refuses to start in production without it |
| `FRONTEND_URL` | for deployment | Allowed browser origin(s), comma separated |
| `GEMINI_MODEL` | no | Defaults to `gemini-2.5-flash` |
| `PORT` | no | Defaults to `5000` |
| `SEED_DEMO_USER` | no | `false` disables the `demo@example.com` / `demo1234` account |

`frontend/.env` (only needed when the API is on another domain):

```env
VITE_API_BASE_URL=https://your-backend.onrender.com/api
```

In development, Vite proxies `/api` to `http://localhost:5000`.

## Running locally

```bash
cd backend && npm install && npm run dev
cd frontend && npm install && npm run dev
```

Open http://localhost:5173 and sign in with the demo account or create one.

## API

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/signup`, `/api/auth/login` | | Returns `{ token, user }` |
| GET | `/api/auth/me` | required | |
| POST | `/api/review`, `/api/explain`, `/api/refactor` | optional | JSON results |
| POST | `/api/generate`, `/api/generate/refine`, `/api/document`, `/api/tests`, `/api/translate` | optional | SSE stream by default (`stream: false` for JSON) |
| GET/POST/DELETE | `/api/snippets` | required | |
| GET/DELETE | `/api/history`, GET `/api/history/:id` | required | |
| GET | `/api/health` | | |

Rate limits: 20 AI requests per minute per IP, 30 auth attempts per 15 minutes.

## Deployment notes

- The frontend deploys to Vercel as a static SPA. `frontend/vercel.json` rewrites every route to `index.html`.
- The backend stores data in `backend/data/app.db` (SQLite via sql.js). On hosts with an ephemeral filesystem, such as Render's free tier, **accounts, snippets and history reset on every redeploy or restart**. Attach a persistent disk mounted at `backend/data` (or move to a hosted database) if you need them to stick.
