# Production Deployment Checklist

## Pre-Deployment

- Set a strong `JWT_SECRET`
- Replace default PostgreSQL credentials
- Confirm `APP_ORIGIN` matches the public frontend URL
- Provision database backups
- Confirm firewall rules for port `80`
- If using HTTPS, also open port `443`

## First-Time Setup

1. Build images:
   - `docker compose -f docker-compose.prod.yml build`
2. Start services:
   - `docker compose -f docker-compose.prod.yml up -d`
3. Initialize schema:
   - `docker compose -f docker-compose.prod.yml exec backend-1 npm run prisma:push`
4. Seed demo data if needed:
   - `docker compose -f docker-compose.prod.yml exec backend-1 npm run prisma:seed`

## HTTPS Setup

1. Copy [.env.prod.example](/C:/Users/Asus/OneDrive/Documents/Playground/apps/retail-pos/.env.prod.example:1) to `.env`
2. Set:
   - `APP_ORIGIN=https://your-domain`
   - `ENABLE_TLS=true`
   - `JWT_SECRET=<strong-secret>`
3. Place certificate files in [infra/load-balancer/certs](/C:/Users/Asus/OneDrive/Documents/Playground/apps/retail-pos/infra/load-balancer/certs:1):
   - `fullchain.pem`
   - `privkey.pem`
4. Rebuild and restart the stack:
   - `docker compose -f docker-compose.prod.yml build`
   - `docker compose -f docker-compose.prod.yml up -d`

Gateway behavior with TLS enabled:

- Port `80` stays available for health checks and redirects browser traffic to HTTPS
- Port `443` serves the application and API over TLS
- The gateway only enables HTTPS when both certificate files exist and `ENABLE_TLS=true`

## Load Balancer Topology

- `load-balancer`: public entrypoint on port `80`
- `frontend`: serves the built React application
- `backend-1` and `backend-2`: API instances behind the gateway
- `postgres`: shared database

Routing behavior:

- `/` -> frontend container
- `/api/` -> balanced across `backend-1` and `backend-2`
- `/health` -> gateway health
- `/health/api` -> backend pool readiness
- `/health/frontend` -> frontend container health
- In TLS mode, non-health HTTP traffic redirects to `https://`

## Runtime Checks

- Gateway health check: `http://<host>/health`
- API pool check: `http://<host>/health/api`
- Frontend check: `http://<host>/health/frontend`
- Public API sample: `http://<host>/api/v1/auth/me`
- HTTPS API sample: `https://<host>/api/v1/auth/me`

## Recommended Next Additions

- Replace `prisma db push` with tracked Prisma migrations for release promotion
- Add managed certificate automation or place the gateway behind a cloud edge/load balancer
- Configure real password reset email delivery
- Add monitoring and log aggregation
