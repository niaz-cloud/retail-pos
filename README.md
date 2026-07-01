# Retail POS Platform

Retail POS, inventory, accounting, and multi-outlet management system built with React, Express, Prisma, and PostgreSQL.

## Apps

- `backend/`: Express + Prisma + PostgreSQL API
- `frontend/`: React + Vite + Tailwind admin application
- `docs/`: architecture notes, test reports, and delivery assets
- `scripts/`: smoke verification and deployment helpers

## Current Delivery Scope

This project now includes:

- JWT authentication with RBAC for Super Admin, Admin, Manager, and Cashier
- POS, inventory, purchasing, accounting, reporting, and outlet management modules
- Server-side outlet scoping so non-super-admin users stay restricted to their branch data
- Manual smoke engine for API verification
- Production-oriented Docker assets for backend, frontend, and load-balanced gateway routing
- TLS-ready gateway deployment that can serve HTTP now and switch to HTTPS with mounted certificates
- GitHub Actions CI for backend smoke checks and frontend build verification
- Readiness and health endpoints for runtime monitoring

## Demo Accounts

- `superadmin@retailpos.local` / `Admin@123`
- `admin@retailpos.local` / `Admin@123`
- `manager@retailpos.local` / `Admin@123`
- `cashier@retailpos.local` / `Admin@123`

## Local Development

1. Start PostgreSQL:
   - `cd apps/retail-pos`
   - `docker compose up -d`
2. Initialize the database:
   - `npm --prefix backend ci`
   - `npm --prefix backend run db:init`
3. Start the backend:
   - `npm run dev:backend`
4. Start the frontend in another terminal:
   - `npm --prefix frontend ci`
   - `npm run dev:frontend`

Default URLs:

- Frontend: `http://localhost:5174`
- Backend: `http://localhost:5000`
- Ready check: `http://localhost:5000/health/ready`

## Verification

- API smoke suite: `npm run qa:manual`
- API smoke suite without saving reports: `npm run verify:api`
- Frontend production build: `npm run verify:frontend`
- Combined verification: `npm run verify`

Latest generated test reports are stored in [docs/test-reports](/C:/Users/Asus/OneDrive/Documents/Playground/apps/retail-pos/docs/test-reports:1).

## Production Deployment

Production container assets are included for a simple single-host deployment with a gateway load balancer in front of the frontend and two backend API instances:

1. Build images:
   - `npm run docker:prod:build`
2. Start production stack:
   - `npm run docker:prod:up`
3. Stop production stack:
   - `npm run docker:prod:down`

Optional production env file:

- Copy [.env.prod.example](/C:/Users/Asus/OneDrive/Documents/Playground/apps/retail-pos/.env.prod.example:1) to `.env`
- Set `APP_ORIGIN`, `ENABLE_TLS`, and `JWT_SECRET`

Production stack endpoints:

- Gateway: `http://localhost`
- Public API: `http://localhost/api/v1`
- Gateway health: `http://localhost/health`
- Gateway API health: `http://localhost/health/api`
- Gateway frontend health: `http://localhost/health/frontend`

When HTTPS is enabled:

- Gateway: `https://localhost` or your domain
- Public API: `https://localhost/api/v1`
- Place `fullchain.pem` and `privkey.pem` in [infra/load-balancer/certs](/C:/Users/Asus/OneDrive/Documents/Playground/apps/retail-pos/infra/load-balancer/certs:1)
- Set `ENABLE_TLS=true`

Important production notes:

- Override `JWT_SECRET` with a strong secret before deployment.
- Replace default PostgreSQL credentials.
- Run Prisma migrations or `prisma db push` through one backend container before first use.
- Configure a real SMTP or SMS provider for password reset delivery.
- The load balancer currently balances traffic across `backend-1` and `backend-2`. Add more backend services in `docker-compose.prod.yml` if you want more replicas.
- If you turn on TLS, set `APP_ORIGIN` to your final `https://` public URL so auth and CORS stay aligned.

## CI

GitHub Actions workflow:

- installs backend and frontend dependencies
- provisions PostgreSQL
- runs Prisma generate/push/seed
- starts the backend and waits for readiness
- runs the API smoke engine
- builds the frontend

Workflow file: [.github/workflows/ci.yml](/C:/Users/Asus/OneDrive/Documents/Playground/apps/retail-pos/.github/workflows/ci.yml:1)

## Remaining Production Enhancements

- Replace HTML/CSV report export with true PDF/XLSX generation
- Add object storage for product images and media uploads
- Add observability tooling such as centralized logs and error tracking
- Add browser-based end-to-end test coverage for frontend workflows
