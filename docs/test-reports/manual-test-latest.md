# Manual Test Engine Report

- Mode: `write`
- API Base: `http://localhost/api/v1`
- Generated At: `2026-07-01T18:14:12.924Z`
- Passed: `37`
- Failed: `0`

| Result | Step | Detail |
| --- | --- | --- |
| PASS | API health | Retail POS gateway is healthy |
| PASS | Auth login | Login successful as superadmin@retailpos.local |
| PASS | Auth profile | Super Admin (Super Admin) |
| PASS | Dashboard snapshot | sales=20, purchases=6 |
| PASS | Outlets list | count=4 |
| PASS | Accounts list | count=11 |
| PASS | Products list | count=5 |
| PASS | Inventory stock | rows=5 |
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
| PASS | Create category | QA Category 1782929650861 |
| PASS | Create brand | QA Brand 1782929650861 |
| PASS | Create outlet | QA0861 |
| PASS | Load outlet accounts | cash=yes, bank=yes |
| PASS | Create product | QA-SKU-1782929650861 |
| PASS | Create customer | QA Customer 1782929650861 |
| PASS | Create supplier | QA Supplier 1782929650861 |
| PASS | Inventory adjustment | Stock adjustment recorded |
| PASS | Create sale | INV-1782929652717 |
| PASS | Sale payment | Sale payment recorded |
| PASS | Create purchase | PUR-1782929652909 |
| PASS | Purchase GRN | Goods received successfully |
| PASS | Purchase return | Purchase return recorded |
| PASS | Create expense | Expense recorded successfully |
| PASS | Create income | Income recorded successfully |
| PASS | Account transfer | Fund transfer recorded |

