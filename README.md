# dzencode-comments

A small full-stack comments board (SPA test task).

![Comments app](docs/screenshot.png)

- **Backend** — NestJS + Prisma (PostgreSQL), Redis/BullMQ, WebSocket, server-side
  CAPTCHA, HTML sanitization, image/text file uploads.
- **Frontend** — React 19 SPA (React Router 7, Tailwind CSS 4, socket.io-client).

```
.
├── backend/             # NestJS API
├── frontend/            # React SPA
├── Dockerfile           # single multi-stage image (API serves the built SPA)
├── docker-compose.yml   # app + PostgreSQL + Redis
└── .env.example
```

## Features

- Comment form: **User Name** (latin + digits), **E-mail**, **Home page** (optional URL),
  **CAPTCHA** (image), **Text**.
- Validation on **both** client and server.
- Allowed HTML tags only: `<a href title>`, `<code>`, `<i>`, `<strong>` — with
  closing-tag (valid XHTML) checking and a tag toolbar (`[i] [strong] [code] [a]`).
- Live message preview without page reload.
- Cascading replies (unlimited nesting).
- Top-level comments sortable by **User Name / E-mail / Date** (asc & desc),
  default order is **LIFO**, paginated **25 per page**.
- File attachments: images (JPG/GIF/PNG, downscaled to ≤320×240) or `.txt` (≤100 KB),
  shown in a lightbox with visual effects.
- Realtime updates over **WebSocket**.
- Hardened against XSS (only server-sanitized HTML is rendered) and SQL injection
  (Prisma parameterized queries).

---

## Get the code

```bash
git clone https://github.com/aleksandrvasilyev/dzencode-comments.git dzencode-comments
cd dzencode-comments
```

Already cloned earlier? Pull the latest changes instead:

```bash
git pull
```

---

## Run with Docker (recommended)

This is the simplest way — one command starts the app, PostgreSQL and Redis.
Migrations run automatically on startup. Run these from the project root
(the folder you just cloned into).

```bash
cp .env.example .env          # optional: tweak secrets/ports
docker compose up --build
```

Then open **http://localhost:3000**.

- App (SPA + API + WebSocket): `http://localhost:3000`
- API base: `http://localhost:3000/api`
- Swagger docs: `http://localhost:3000/api/docs`

Stop and remove everything (including the database volume):

```bash
docker compose down -v
```

### How the single image works

The `Dockerfile` is multi-stage:

1. builds the React SPA into static files;
2. builds the NestJS app and generates the Prisma client;
3. produces a runtime image where **NestJS serves the SPA** from `./client` and the
   API under `/api`. Because everything is the same origin, no CORS/host config is
   needed in the browser.

---

## Run locally (without Docker)

You need **Node 20+**, a **PostgreSQL** instance and a **Redis** instance running.

### 1. Backend

```bash
cd backend
cp .env.example .env           # set DATABASE_URL, REDIS_HOST, etc.
npm install
npx prisma migrate deploy      # or: npx prisma migrate dev
npm run start:dev              # http://localhost:3000/api
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

In local dev the SPA calls the backend on `http://localhost:3000` by default.
Override with a `frontend/.env` if needed:

```bash
VITE_API_URL=http://localhost:3000
```

---

## Useful scripts

Backend (`backend/`):

| command | description |
| --- | --- |
| `npm run start:dev` | dev server with watch |
| `npm run build` | compile to `dist/` |
| `npm run start:prod` | run the compiled server |
| `npx prisma migrate dev` | create/apply a migration |

Frontend (`frontend/`):

| command | description |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | static SPA build (`build/client`) |
| `npm run typecheck` | typecheck |
