# Manual Test Engine Report

- Mode: `smoke`
- API Base: `http://localhost:5000/api/v1`
- Generated At: `2026-06-28T16:00:16.347Z`
- Passed: `21`
- Failed: `0`

| Result | Step | Detail |
| --- | --- | --- |
| PASS | API health | Retail POS API is healthy |
| PASS | Auth login | Login successful as superadmin@retailpos.local |
| PASS | Auth profile | Super Admin (Super Admin) |
| PASS | Dashboard snapshot | sales=118, purchases=5 |
| PASS | Outlets list | count=4 |
| PASS | Accounts list | count=5 |
| PASS | Products list | count=7 |
| PASS | Inventory stock | rows=7 |
| PASS | Report /reports/sales/daily | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/sales/monthly | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/profit | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/expenses | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/customer-dues | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/supplier-dues | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/product-profit | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/category-profit | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/stock | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/profit-loss | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/balance-sheet | status=200; type=application/json; charset=utf-8 |
| PASS | Report /reports/export/pdf | status=200; type=text/html; charset=utf-8 |
| PASS | Report /reports/export/excel | status=200; type=text/csv; charset=utf-8 |

