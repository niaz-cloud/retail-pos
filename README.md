# Retail POS Platform

Production-oriented starter for a POS, inventory, accounting, and multi-outlet management system.

## Apps

- `backend/`: Express + Prisma + PostgreSQL API
- `frontend/`: React + Vite + Tailwind admin application
- `docs/`: Architecture, API, and delivery roadmap

## Current Scope

This initial implementation ships:

- System architecture documentation
- Prisma schema covering RBAC, POS, inventory, purchasing, accounting, and outlets
- Express backend foundation with JWT auth and RBAC middleware
- REST API scaffolding for core modules
- React admin shell with protected routes, theme toggle, dashboard, POS, management modules, and role-aware navigation

## Local Run Guide

1. Start PostgreSQL with Docker:
   - `cd apps/retail-pos`
   - `docker compose up -d`
2. Initialize the database:
   - `cd backend`
   - `npm install`
   - `npm run db:init`
3. Start the API:
   - `npm run dev`
4. Start the frontend in a second terminal:
   - `cd ../frontend`
   - `npm install`
   - `npm run dev`

The seeded login is:

- Email: `superadmin@retailpos.local`
- Password: `Admin@123`

The backend accepts local frontend origins like `http://localhost:5173` through `http://localhost:5176` by default.

## Next Steps

1. Add printable invoice and receipt export flow
2. Add richer accounting reports and statement exports
3. Add media upload storage for product images
4. Add automated tests and deployment configuration
