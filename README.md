# ClinicCare frontend

React, TypeScript and Vite frontend for the ClinicCare appointment system. It uses the backend's patient, doctor and admin roles and keeps API requests same-origin through the local Vite proxy.

## Run locally

1. Install Node.js 22.12 or newer and run `npm ci`.
2. Start the backend with its PostgreSQL migrations applied. See the [project setup](../README.md).
3. Copy `.env.example` to `.env` if you need local overrides.
4. Run `npm run dev` and open http://localhost:5173. The default API target is http://localhost:8000.

`npm run build` checks TypeScript and builds the production frontend. Serve `dist/` through a reverse proxy that forwards `/api/v1` to the backend and falls back to `index.html` for application routes. The included Docker stack runs Vite for local development.

Provider credentials belong in the backend environment. Browser `VITE_*` variables must contain public configuration only. Keep screenshots and uploaded documents outside version control.

## Doctor search and accessibility

Specializations are fetched dynamically from the backend.
Search, specialization, sorting and pagination are represented in URL
query parameters. The interface includes responsive layouts, keyboard
navigation, loading states and error recovery.
