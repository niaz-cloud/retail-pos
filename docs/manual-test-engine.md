# Manual Test Engine

This project includes a lightweight QA harness for checking the retail POS stack without clicking through every screen manually.

## Commands

From `apps/retail-pos`:

```bash
npm run qa:manual
```

Runs a safe smoke check:
- API health
- login
- auth profile
- dashboard
- outlets
- accounts
- products
- inventory stock
- reports and export endpoints

For a fuller business-flow check:

```bash
npm run qa:manual:write
```

This creates QA-prefixed records and exercises:
- category creation
- brand creation
- outlet creation
- product creation
- customer creation
- supplier creation
- inventory adjustment
- sale creation
- sale payment
- purchase creation
- GRN
- purchase return
- expense creation
- income creation
- account transfer

## Environment Variables

Optional overrides:

```bash
POS_API_BASE=http://localhost:5000/api/v1
POS_TEST_EMAIL=superadmin@retailpos.local
POS_TEST_PASSWORD=Admin@123
```

## Reports

Each run writes:
- `docs/test-reports/manual-test-latest.json`
- `docs/test-reports/manual-test-latest.md`

## Notes

- `qa:manual:write` changes database state by inserting QA records.
- The write mode is useful before client demos and delivery checkpoints.
- The script exits with a non-zero code if any step fails.
