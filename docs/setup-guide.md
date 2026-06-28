# Setup Guide

## Backend

1. Copy `backend/.env.example` to `backend/.env`
2. Set `DATABASE_URL`, `JWT_SECRET`, and `APP_ORIGIN`
3. Run:

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

Seeded login:

- Email: `superadmin@retailpos.local`
- Password: `Admin@123`

## Frontend

1. Copy `frontend/.env.example` to `frontend/.env`
2. Run:

```bash
cd frontend
npm install
npm run dev
```

## Suggested Client Demo Flow

1. Login as super admin
2. Review dashboard
3. Create categories, brands, products, and outlets
4. Create supplier and purchase, then mark GRN received
5. Verify inventory and low stock alerts
6. Complete a POS sale
7. Review customer dues, accounts, and reports
