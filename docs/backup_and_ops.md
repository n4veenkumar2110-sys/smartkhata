# SmartKhata — Backup & Operations Guide

## 1. Weekly Backup Routine
1. **In-App Ledger Backup:**
   - Sign in to your SmartKhata shop account and click **Export CSV** (`/export/entries.csv`).
   - Save the downloaded `smartkhata_entries.csv` into a private, password-protected local folder (for example, `Documents\SmartKhata-Backups\YYYY-MM-DD\`).
2. **Supabase Table Snapshot:**
   - Open your Supabase project -> **Table Editor**.
   - Export `shops`, `customers`, `entries`, `reminders`, `risk_scores`, and `audit_log` as CSV files to the same private local folder.
3. **Security Rule:**
   - **Never** upload or commit database CSV backups, `.env`, or customer phone/ledger snapshots to GitHub or any public repository.

---

## 2. Performance & Health Monitoring
- **Warm Dashboard Latency Target:** `< 2s` response time on Render for `GET /` when the web service is warm.
- **Database Resilience:** SQLAlchemy runs with `pool_pre_ping=True` and `pool_recycle=280` to automatically recover from idle PostgreSQL connection drops.
- **Uptime Check:** `GET /health` verifies live database connectivity (`SELECT 1`) and returns HTTP `200` `{"status": "ok"}`.
- **Audit Trail Verification:** Security events (`register`, `login_success`, `export_csv`, `customer_delete`) are recorded in `audit_log` using shop/customer IDs only—never customer names, phone numbers, or rupee amounts.
