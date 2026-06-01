# Comments — Frontend (React SPA)

Minimal React single-page app for the comments board. It talks to the NestJS
backend (in `../backend`) over REST + WebSocket.

Stack: React 19, React Router 7 (SPA mode), Tailwind CSS 4, socket.io-client.

## Features

- Comment form: User Name, E-mail, Home page (optional), CAPTCHA (image), Text.
- Client + server validation (User Name: latin/digits, e-mail, URL home page).
- HTML toolbar buttons (`[i] [strong] [code] [a]`) that wrap the selection.
- Live preview (server-sanitized) without page reload.
- Cascading replies (unlimited nesting).
- Top-level comments are sortable by **User Name**, **E-mail**, **Date** (asc/desc),
  default order is LIFO (newest first), paginated 25 per page.
- File attachments: images (JPG/GIF/PNG, resized to ≤320×240 by the server) or a
  `.txt` file (≤100 KB), with client-side checks.
- Lightbox viewer (fade/zoom) for images and text files.
- Realtime updates via WebSocket (`comment:created`).
- XSS safe: only the server-sanitized HTML is rendered.

## Getting started

The backend must be running first (defaults to `http://localhost:3000`):

```bash
cd ../backend && npm run start:dev
```

Then start the frontend:

```bash
npm install
npm run dev          # http://localhost:5173
```

### Configuration

The API origin defaults to `http://localhost:3000`. Override it with an env var:

```bash
# .env
VITE_API_URL=http://localhost:3000
```

## Build

```bash
npm run build        # outputs a static SPA to build/client
npm run typecheck
```
