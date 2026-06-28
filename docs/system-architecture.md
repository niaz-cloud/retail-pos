# System Architecture

## 1. Overview

The platform is designed as a modular retail operations system supporting:

- POS and billing
- Inventory and purchasing
- Accounting and ledgers
- Customer and supplier relationship management
- Multi-outlet operations
- Role-based administration and reporting

## 2. High-Level Architecture

### Frontend

- React.js with Vite for fast builds
- Tailwind CSS for design system and theme control
- React Router for protected route flows
- React Query for server-state caching and synchronization
- Axios for API communication
- Recharts for dashboard and reporting visualization

### Backend

- Node.js + Express.js REST API
- JWT access token authentication
- Role-based access control with permission matrix
- Service layer for business rules
- Controller layer for HTTP orchestration
- Prisma ORM for database access

### Database

- PostgreSQL as primary relational database
- Prisma schema includes auditing, ledgers, stock movement, journal entries, and outlet-aware transactions

## 3. Core Domain Modules

### Identity and Access

- Users
- Roles
- Permissions
- Outlet access scoping
- Password reset workflow

### Sales and POS

- Product search and barcode lookup
- Cart building and checkout
- Multi-method and partial payments
- Due generation and collection
- Receipt and invoice data pipeline

### Inventory

- Product, category, and brand catalogs
- Branch-wise stock balances
- Stock movement ledger
- Adjustments, wastage, and low-stock controls

### Purchasing

- Suppliers
- Purchase orders and GRN flow
- Purchase invoices and returns
- Payables tracking

### CRM

- Customer profiles
- Customer ledger
- Due statements and collection records
- Supplier ledger and payable tracking

### Accounting

- Cash, bank, and mobile banking accounts
- Income and expense records
- Double-entry journals
- General ledger
- P&L and balance sheet source data
- Inter-account transfers

### Multi-Outlet

- Centralized super admin control
- Outlet-level inventory and sales
- Outlet-scoped permissions and reporting

## 4. Backend Request Flow

1. Client sends request with JWT.
2. Auth middleware verifies token and loads user context.
3. RBAC middleware validates required permission.
4. Controller validates payload and delegates to service.
5. Service executes transactional business rules through Prisma.
6. Response formatter returns standardized API payload.

## 5. Production Readiness Principles

- Clear separation of controller, service, and persistence concerns
- Route-level authorization policies
- Transaction-aware stock and ledger updates
- Outlet scoping for all sensitive queries
- Standardized error handling
- Auditable stock and accounting movement history
- Reusable frontend component and page layout system

## 6. Recommended Deployment Topology

- Frontend deployed to Vercel, Netlify, or Nginx static hosting
- Backend deployed behind Nginx or a container platform
- PostgreSQL managed instance
- Object storage for product images and invoice assets
- Redis later for caching, queues, and token blacklisting

## 7. Implementation Sequence

1. Auth and RBAC
2. Master data: outlets, users, roles, categories, brands, products
3. Inventory movement engine
4. POS sales and payments
5. Purchase and GRN flow
6. Customer and supplier ledgers
7. Accounting journals and account balances
8. Reports and export pipelines
