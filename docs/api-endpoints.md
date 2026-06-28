# API Endpoint Documentation

Base URL: `/api/v1`

## Auth

- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /auth/me`

## Users and RBAC

- `GET /users`
- `POST /users`
- `GET /users/:id`
- `PATCH /users/:id`
- `PATCH /users/:id/status`
- `GET /roles`
- `POST /roles`
- `PATCH /roles/:id`
- `GET /permissions`

## Outlets

- `GET /outlets`
- `POST /outlets`
- `GET /outlets/:id`
- `PATCH /outlets/:id`

## Products and Catalog

- `GET /products`
- `POST /products`
- `GET /products/:id`
- `PATCH /products/:id`
- `DELETE /products/:id`
- `GET /products/barcode/:barcode`
- `GET /categories`
- `POST /categories`
- `PATCH /categories/:id`
- `GET /brands`
- `POST /brands`
- `PATCH /brands/:id`

## Inventory

- `GET /inventory/stock`
- `GET /inventory/history`
- `POST /inventory/adjustments`
- `POST /inventory/wastage`
- `GET /inventory/alerts/low-stock`

## Customers

- `GET /customers`
- `POST /customers`
- `GET /customers/:id`
- `PATCH /customers/:id`
- `GET /customers/:id/ledger`
- `GET /customers/:id/statement`
- `POST /customers/:id/payments`

## Suppliers

- `GET /suppliers`
- `POST /suppliers`
- `GET /suppliers/:id`
- `PATCH /suppliers/:id`
- `GET /suppliers/:id/ledger`
- `GET /suppliers/:id/statement`
- `POST /suppliers/:id/payments`

## Purchases

- `GET /purchases`
- `POST /purchases`
- `GET /purchases/:id`
- `POST /purchases/:id/grn`
- `POST /purchases/:id/returns`

## Sales and POS

- `GET /sales`
- `POST /sales`
- `GET /sales/:id`
- `POST /sales/:id/payments`
- `GET /sales/:id/receipt`

## Accounting

- `GET /accounts`
- `POST /accounts`
- `GET /accounts/ledger`
- `POST /accounts/transfers`
- `GET /expenses`
- `POST /expenses`
- `GET /incomes`
- `POST /incomes`
- `GET /journals`
- `POST /journals`
- `GET /reports/profit-loss`
- `GET /reports/balance-sheet`

## Reports

- `GET /reports/dashboard`
- `GET /reports/sales/daily`
- `GET /reports/sales/monthly`
- `GET /reports/sales/custom`
- `GET /reports/profit`
- `GET /reports/expenses`
- `GET /reports/customer-dues`
- `GET /reports/supplier-dues`
- `GET /reports/product-profit`
- `GET /reports/category-profit`
- `GET /reports/stock`
- `GET /reports/export/pdf`
- `GET /reports/export/excel`

## Standard Response Shape

```json
{
  "success": true,
  "message": "Request completed successfully",
  "data": {},
  "meta": {}
}
```
