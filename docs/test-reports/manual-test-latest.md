# Manual Test Engine Report

- Mode: `write`
- API Base: `http://localhost/api/v1`
- Generated At: `2026-06-29T10:39:25.113Z`
- Passed: `37`
- Failed: `0`

| Result | Step | Detail |
| --- | --- | --- |
| PASS | API health | Retail POS gateway is healthy |
| PASS | Auth login | Login successful as superadmin@retailpos.local |
| PASS | Auth profile | Super Admin (Super Admin) |
| PASS | Dashboard snapshot | sales=12, purchases=2 |
| PASS | Outlets list | count=2 |
| PASS | Accounts list | count=5 |
| PASS | Products list | count=3 |
| PASS | Inventory stock | rows=3 |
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
| PASS | Create category | QA Category 1782729563226 |
| PASS | Create brand | QA Brand 1782729563226 |
| PASS | Create outlet | QA3226 |
| PASS | Load outlet accounts | cash=yes, bank=yes |
| PASS | Create product | QA-SKU-1782729563226 |
| PASS | Create customer | QA Customer 1782729563226 |
| PASS | Create supplier | QA Supplier 1782729563226 |
| PASS | Inventory adjustment | Stock adjustment recorded |
| PASS | Create sale | INV-1782729564784 |
| PASS | Sale payment | Sale payment recorded |
| PASS | Create purchase | PUR-1782729564936 |
| PASS | Purchase GRN | Goods received successfully |
| PASS | Purchase return | Purchase return recorded |
| PASS | Create expense | Expense recorded successfully |
| PASS | Create income | Income recorded successfully |
| PASS | Account transfer | Fund transfer recorded |

