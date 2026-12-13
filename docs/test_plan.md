# SmartKhata Test Plan (Week 12)

## 1. Scope
This test plan covers the full SmartKhata Phase 1–6 web application: input validation, authentication and security controls (CSRF, rate limiting, session cookies, HTTP headers), multi-tenant shop isolation, Customer CRUD and soft deletion, FIFO credit/payment ledger accounting, dashboard KPIs and reporting (CSV export, printable statements, pagination), privacy-safe Gemini/fallback WhatsApp reminders, leak-free ML feature extraction/training/scoring, and end-to-end browser workflows.

## 2. Test Pyramid
- **Unit Tests (`pytest`):** Fast, offline verification of pure-Python helpers and services (`app/utils.py`, `app/services/ledger.py`, `app/services/reminders.py`, `app/services/risk.py`, `app/ml/features.py`, `app/ml/train_model.py`).
- **Integration Tests (`pytest` + Flask `test_client`):** Route-level verification against in-memory SQLite (`sqlite:///:memory:`) covering SQLAlchemy constraints, CSRF, rate limiting, XSS escaping, CSV formula neutralization, multi-shop `404` isolation, and `RiskScore` persistence.
- **End-to-End Browser Tests (`pytest-playwright`, headless Chromium):** Full UI journeys running against an isolated local WSGI server (`werkzeug.serving.make_server`) backed by a temporary SQLite database (`tmp_path / "e2e.db"`), with external `wa.me` redirects intercepted offline.
- **Manual / Visual Verification:** Periodic manual checks for print-to-PDF layout (`statement.html`), Chart.js rendering (`dashboard.html`), and Supabase Postgres migration (`flask init-db`).

## 3. Environments
- **Local Development / CI Test Environment:** Windows 10 / Ubuntu Linux (`ubuntu-latest`), Python `3.12`, SQLite in-memory (unit/integration) and temporary file SQLite (E2E), `GEMINI_API_KEY` cleared (`""`) for deterministic offline runs.
- **Staging / Production Target:** Python `3.12`, Flask + Gunicorn, Supabase PostgreSQL (`psycopg` v3), `APP_ENV=production` enforcing `SECRET_KEY` and `SESSION_COOKIE_SECURE=True`.

## 4. Measured Code Coverage
Measured with `python -m pytest tests --ignore=tests/e2e --cov=app --cov-report=term-missing` (**93 passed, 95% total coverage across 757 statements**):

| Module | Statements | Missed | Coverage |
| --- | ---: | ---: | ---: |
| `app/services/ledger.py` | 43 | 0 | **100%** |
| `app/services/reminders.py` | 75 | 4 | **95%** |
| `app/services/risk.py` | 38 | 0 | **100%** |
| `app/utils.py` | 39 | 0 | **100%** |
| `app/models.py` | 59 | 0 | **100%** |
| `app/main.py` | 250 | 6 | **98%** |
| `app/ml/features.py` | 35 | 1 | **97%** |
| `app/ml/make_synthetic.py` | 59 | 5 | **92%** |
| `app/ml/train_model.py` | 48 | 6 | **88%** |
| `app/__init__.py` | 53 | 6 | **89%** |
| `app/auth.py` | 58 | 10 | **83%** |
| **Total (`app`)** | **757** | **38** | **95%** |

## 5. Starter Test Cases (`T01`–`T18`)

| ID | Scenario | Automated Test Mapping |
| --- | --- | --- |
| `T01` | Indian phone normalization, `Decimal` amount bounds, and future-date rejection | `tests/test_utils.py` (`test_normalize_phone_*`, `test_parse_amount_*`, `test_parse_date_*`) |
| `T02` | `/health` DB connectivity and security headers (`X-Frame-Options`, `nosniff`) | `tests/test_models.py` (`test_health_returns_ok_and_security_headers`) |
| `T03` | `Entry` positive-amount / `entry_type` check constraints and unique `Shop.phone` | `tests/test_models.py` (`test_entry_rejects_*`, `test_duplicate_shop_phone_raises_integrity_error`) |
| `T04` | Valid shop registration hashes password; duplicate phone & `< 8` char password rejected | `tests/test_auth.py` (`test_register_valid_shop_*`, `test_register_rejects_*`) |
| `T05` | Identical generic login error, missing CSRF `400`, and 6th rapid login `429` | `tests/test_auth.py` (`test_login_wrong_password_*`, `test_login_without_csrf_token_*`, `test_login_rate_limit_*`) |
| `T06` | Unauthenticated `/` redirects `302` to `/login`; `POST /logout` clears session | `tests/test_hello.py` (`test_root_requires_login_redirect`), `tests/test_auth.py` (`test_logout_clears_session`) |
| `T07` | Customer CRUD validation, HTML XSS escaping, and soft delete (`is_active=False`) | `tests/test_customers.py` (all 4 tests) |
| `T08` | Multi-tenant shop isolation (`404` on detail/edit/delete/entries/statement/remind & search) | `tests/test_isolation.py` (all 5 tests) |
| `T09` | FIFO repayment allocation, overpayment `advance`, and `late_days` boundary (`30` vs `31`) | `tests/test_ledger.py` (all 5 tests) |
| `T10` | Ledger entry creation, running balance, advance display, invalid inputs, and `Overdue` badge | `tests/test_entries.py` (all 5 tests) |
| `T11` | Dashboard KPIs (`total`, `customers_with_dues`, `overdue_count`), top 5 debtors, monthly summary | `tests/test_dashboard_reports.py` (`test_dashboard_kpis_top_debtors_and_monthly_summary`) |
| `T12` | Shop-scoped CSV export and formula-injection neutralization (`=`, `+`, `-`, `@`) | `tests/test_dashboard_reports.py` (`test_export_csv_filters_shop_and_neutralizes_formula_injection`) |
| `T13` | Printable statement HTML escaping and 50-row ledger pagination preserving total `#balance` | `tests/test_dashboard_reports.py` (`test_customer_statement_*`, `test_customer_detail_pagination_*`) |
| `T14` | Reminder placeholder validation, URL blocking, cache hits, timeout/error fallback, Gemini no-PII prompt | `tests/test_reminders.py` (8 unit tests) |
| `T15` | Reminder consent/phone/balance guards, `wa.me` redirect, 3-day cooldown, no phone in logs | `tests/test_reminders.py` (`test_remind_route_*`) |
| `T16` | Leak-free ML features, right-censoring of 10-day open credits, exact math, no-PII synthetic data | `tests/test_features.py` (all 4 tests) |
| `T17` | Chronological ML training (`roc_auc > 0.5`), `MIN_CREDITS` `"unknown"` guard, `RiskScore` persistence | `tests/test_train_model.py`, `tests/test_risk.py` (all 6 tests) |
| `T18` | End-to-end Playwright journeys: register, ledger balance, dashboard/statement, `wa.me` intercept, `404` isolation | `tests/e2e/test_flow.py` (all 3 journeys) |
