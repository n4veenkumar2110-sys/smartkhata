# SmartKhata — Final Report, Presentation, Viva Q&A, and Release Notes

---

## 1. Three-Minute Demo Video Script (Demo Data Only)

> **Rule:** Record using the synthetic `Demo Stores` account (`scripts/seed_demo.py`) or a fresh demo shop—never real customer records or `.env` values.

- **0:00 – 0:30 | Problem & Shop Onboarding**
  - Introduce SmartKhata: small retail shops still track credit (*udhaar*) in paper notebooks or closed-source apps.
  - Open `/register` (or `/login`), show CSRF-protected form, normalized 10-digit Indian mobile input, and land on the Dashboard (`/`).
- **0:30 – 1:15 | Customer Creation & FIFO Ledger**
  - Navigate to `/customers`, add a demo customer (`"Ravi"`, `9876500001`, messaging consent checked).
  - Record a `Rs. 450` credit and a `Rs. 200` UPI payment; point out `#balance` updating live to `Rs. 250.00` and newest-first chronological running balances.
- **1:15 – 1:55 | Explainable ML Risk & Privacy-Safe WhatsApp Reminder**
  - Point out the **Late-Payment Risk** card (`unknown` below 3 credits -> scored `low`/`medium`/`high` with up to 3 plain-language reasons and advisory disclaimer once >= 3 credits exist).
  - Click **Send reminder** in Tamil or English and show the URL-encoded `https://wa.me/91...` pre-filled message (explaining that customer names/phones/amounts never leave the server to Gemini).
- **1:55 – 2:30 | Dashboard, CSV Export & Printable Statement**
  - Return to `/` to show the 3 KPI cards, **Top 5 Debtors**, and **Monthly Credit vs Recovered** Chart.js bar chart.
  - Click **Export CSV** (`/export/entries.csv`) and open **Printable Statement** (`/customers/<id>/statement`).
- **2:30 – 3:00 | Tamil UI Toggle, Tests & Closing**
  - Click **தமிழ்** in the navbar (`POST /ui-language`) to switch headings/KPIs into Tamil script, then switch back to **EN**.
  - Mention quality gates: `101` automated tests (`98` unit/integration + `3` Playwright E2E), `95%` coverage, `ruff` clean, and `pip-audit` clean.

---

## 2. College Project Report Outline (11 Chapters)

1. **Chapter 1: Introduction** — Problem statement (paper *khata* tracking for small shops), objectives, scope, and academic motivation.
2. **Chapter 2: Literature & Competitor Survey** — Comparison with Khatabook, OkCredit, and paper ledgers (`docs/competitors.md`); privacy and transparency gaps.
3. **Chapter 3: System Requirements & Feasibility** — Functional/non-functional requirements, Windows 10 (4 GB RAM) & low-cost cloud constraints, Python 3.12 / Flask / PostgreSQL stack.
4. **Chapter 4: System Architecture & Database Design** — Modular blueprint + service-layer architecture, 6-table ER schema (`shops`, `customers`, `entries`, `reminders`, `risk_scores`, `audit_log`), SQL views/functions (`sql/extras.sql`).
5. **Chapter 5: Security & Privacy Engineering** — Password hashing, CSRF, rate limiting, `shop_id` IDOR defense (`404`), RLS, CSV formula neutralization, zero-PII `AuditLog`.
6. **Chapter 6: Ledger Accounting & FIFO Repayment Engine** — `Decimal` precision, chronological running balances, `allocate_fifo` `deque` algorithm, and `late_days` overdue logic.
7. **Chapter 7: Multilingual Reminders & Privacy-Safe AI** — Placeholder-only Gemini prompts (`{NAME}`, `{AMOUNT}`, `{SHOP}`), `ThreadPoolExecutor` timeout fallback, 3-day cooldown, Tamil/English UI i18n.
8. **Chapter 8: Predictive Late-Payment Risk Modeling** — Leak-free feature extraction, right-censoring, synthetic data generation (`6,612` rows), chronological 80/20 split, 4-model comparison (`random_forest` ROC-AUC `0.9627`), and `docs/model_card.md`.
9. **Chapter 9: Testing & Continuous Integration** — Test pyramid (`98` unit/integration + `3` headless Playwright E2E = `101` tests, `95%` coverage), GitHub Actions CI, `pip-audit`.
10. **Chapter 10: Pilot Study & Limitations** — Consent-first bilingual pilot framework (`docs/pilot_consent.md`, `docs/pilot_notes.md`), synthetic-data caveats, and honest reporting principles.
11. **Chapter 11: Conclusion & Future Enhancements** — Summary of deliverables, real-data model recalibration (`scripts/export_training_rows.py`), and future roadmap.

---

## 3. Ten-Slide Presentation Outline

1. **Title Slide:** SmartKhata — Privacy-First Digital Credit Ledger with Explainable Risk & Tamil AI Reminders.
2. **Problem & Motivation:** Paper notebooks lose track of overdue credit; existing apps lock data into closed ecosystems.
3. **Objectives & Constraints:** Lightweight Flask + Jinja2 app runnable on 4 GB RAM, strict multi-tenant privacy, zero PII sent to AI.
4. **System Architecture:** Flask blueprints (`auth`, `main`) + pure-Python `services/` (`ledger`, `reminders`, `risk`, `i18n`) + PostgreSQL/SQLite.
5. **Database Schema (6 Tables):** `shops`, `customers`, `entries` (CheckConstraints), `reminders`, `risk_scores`, `audit_log` + RLS.
6. **Core Ledger & FIFO Algorithm:** `Decimal` money math, `collections.deque` FIFO settlement, overdue detection, and CSV/PDF reporting.
7. **Privacy-Safe Tamil & Gemini Reminders:** Placeholder-only AI prompting, URL-injection validator, static Tamil/English fallback, `wa.me` deep links.
8. **ML Pipeline & Evaluation:** `6,612` synthetic rows, chronological 80/20 split, 4 classifiers compared (`random_forest` `0.9627` ROC-AUC vs `0.5000` baseline).
9. **Testing, Security & CI:** `101` automated tests (`95%` coverage), Playwright E2E, `ruff`, `pip-audit`, GitHub Actions CI.
10. **Conclusion, Ethics & Demo:** Advisory-only AI (`MIN_CREDITS=3`), bilingual pilot ethics, and live walkthrough.

---

## 4. Twenty Viva & Interview Q&A

1. **How does `allocate_fifo()` work, and what is its time complexity?**
   It sorts a customer's entries chronologically by `(date, id)` in $O(n \log n)$ and then makes a single linear pass $O(n)$ using a `collections.deque` (`open_credits`). Each credit is pushed once and popped once when settled, settling the oldest unpaid credit first and adding excess payments to `advance`.
2. **Why does `own_customer_or_404()` return HTTP `404` instead of `403` when Shop B accesses Shop A's customer?**
   Returning `403 Forbidden` leaks that the requested `customer_id` exists in another shop (ID enumeration / IDOR oracle). Filtering by `(id, shop_id=current_user.id, is_active=True)` and returning `404` gives attackers no information.
3. **How did you configure PostgreSQL connectivity for Supabase and psycopg v3?**
   In `app/__init__.py`, `database_url()` normalizes `postgres://` and `postgresql://` prefixes to `postgresql+psycopg://` so SQLAlchemy 2.x uses `psycopg` v3 (instead of legacy `psycopg2`), alongside `pool_pre_ping=True` and `pool_recycle=280` to handle idle pooler connections cleanly (compatible with Supabase's IPv4 Session pooler URL).
4. **Why did `train_model.py` use a time-based split (`quantile(0.8)`) instead of `train_test_split(..., shuffle=True)`?**
   Random shuffling lets future transactions leak into the training set, inflating test accuracy artificially. Splitting on `day <= cut` (80th percentile) trains strictly on past credits and evaluates on unseen future credits.
5. **What is right-censoring in `build_rows()`, and why is it necessary?**
   An unpaid credit that is only 10 days old (when `late_days=30`) still has 20 days left to be paid on time. Guessing `late=0` or `late=1` would corrupt training labels, so `build_rows()` skips open credits within the grace window until their outcome is actually knowable.
6. **How does `score_customer()` prevent bad predictions on brand-new customers?**
   It enforces `MIN_CREDITS = 3`: if a customer has fewer than 3 prior credits (or if `late_model.joblib` is absent), it returns `level="unknown"`, `probability=None`, and `"Not enough history yet (needs 3 credits)"` instead of guessing.
7. **How does SmartKhata use Gemini without leaking customer PII?**
   `ask_gemini()` sends only language, tone, and literal placeholders (`{NAME}`, `{AMOUNT}`, `{SHOP}`)—never names, phones, or balances. Returned templates are checked by `is_valid_template()` (<= 400 chars, all placeholders present, no `http`/`www.`), cached per `(language, tone, day)`, and filled locally via `fill_template()`.
8. **What happens if the Gemini API key is missing, slow, or returns invalid text?**
   `ask_gemini()` returns `None` immediately when `GEMINI_API_KEY` is blank; `get_template()` runs the callback inside `ThreadPoolExecutor(max_workers=1)` with a timeout (`8.0s`) and falls back to `FALLBACK[(language, tone)]` (`used_ai=False`) on timeout, exception, or validation failure.
9. **What does `AuditLog` store, and how does it avoid privacy leaks?**
   `audit_log` stores only `shop_id`, `action` (`register`, `login_success`, `export_csv`, `customer_delete`), `target` (e.g., `shop:1` or `customer:5`), `ip_address`, and `created_at`—never customer names, phone numbers, or rupee amounts.
10. **Why is `Decimal` used for all money calculations instead of Python `float`?**
    Binary `float` cannot represent base-10 fractions like `0.10` or `200.50` exactly, causing rounding drift in running balances and FIFO allocations. `Decimal` with `.quantize(Decimal("0.01"))` guarantees exact paisa precision.
11. **Why is password hashing used instead of encryption for `Shop.password_hash`?**
    Encryption is two-way (a leaked key exposes passwords), whereas `generate_password_hash()` creates a one-way salted hash verified with `check_password_hash()`, so plaintext passwords are never recoverable even if the database leaks.
12. **How do you defend against Cross-Site Request Forgery (CSRF) and XSS?**
    `CSRFProtect` validates hidden `csrf_token` inputs on every POST form, cookies set `HttpOnly` and `SameSite=Lax`, and Jinja2 auto-escaping (`{{ ... }}` with zero `|safe`) neutralizes `<script>` payloads.
13. **What is CSV formula injection, and how does `/export/entries.csv` prevent it?**
    Spreadsheet apps execute cell strings beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` as formulas. `_safe_csv()` prefixes any such cell with `'` so Excel/LibreOffice treats it as plain text.
14. **Why do you soft-delete customers (`is_active = False`) instead of executing SQL `DELETE`?**
    Hard-deleting a customer would cascade-delete historical ledger entries and distort shop-level monthly revenue/credit totals and audit history. Soft-delete hides the customer from active lists/routes (`404`) while preserving ledger accounting integrity.
15. **How does SmartKhata prevent brute-force login and reminder spam?**
    `Flask-Limiter` enforces `5 per minute` on `POST /login`, `10 per hour` on `POST /register`, and `30 per hour` on `POST /customers/<id>/remind`, plus a database-backed 3-day cooldown per customer on reminders.
16. **How did you avoid N+1 database queries on the Dashboard?**
    `dashboard()` executes a single `shop_id`-filtered `Entry` join against active customers, groups entries by `customer_id` in Python using `defaultdict(list)`, and computes dues, top 5 debtors, and overdue counts in memory.
17. **Why is `pandas` in `requirements-dev.txt` rather than `requirements.txt`?**
    `pandas` is only needed offline for synthetic data generation and model training (`make_synthetic.py`, `train_model.py`). Omitting `pandas` from `requirements.txt` reduces memory footprint on low-RAM production servers, which only need `joblib`, `numpy`, and `scikit-learn` to score.
18. **How do your Playwright E2E tests work offline without hitting WhatsApp or Supabase?**
    `tests/e2e/test_flow.py` spins up an isolated `werkzeug.serving.make_server` thread backed by a fresh temporary SQLite file (`tmp_path / "e2e.db"`) and intercepts `POST /customers/*/remind` 302 redirects via `page.route` so no external `wa.me` network call is needed.
19. **Why do custom `404` and `500` error handlers matter in production, and why call `db.session.rollback()`?**
    Default Flask debug pages expose stack traces and local variables; custom `404.html` and `500.html` hide internal details. Calling `db.session.rollback()` in the `500` handler clears failed transactions so subsequent requests on the pooled connection do not fail with `PendingRollbackError`.
20. **How do you interpret your `0.9627` ROC-AUC score honestly?**
    `0.9627` (`+0.463` over the `0.5000` majority baseline) was measured on `1,308` held-out rows from a `6,612`-row synthetic dataset. Before relying on probabilities in production, real anonymized shop data should be exported with `scripts/export_training_rows.py` and used to recalibrate and re-evaluate the model.

---

## 5. Honest Resume Bullet & LinkedIn Post Templates

### Resume Bullet Template
> - **SmartKhata — Digital Credit Ledger & Risk Advisor** (`Python 3.12`, `Flask`, `PostgreSQL`, `scikit-learn`, `Playwright`): Built a multi-tenant *udhaar* ledger with `Decimal` FIFO repayment allocation, bilingual Tamil/English UI, formula-safe CSV/PDF reporting, and placeholder-only Gemini WhatsApp reminders; trained and evaluated 4 classifiers on a chronological split of 6,612 synthetic records (`Random Forest` ROC-AUC `0.9627`, `+0.463` over baseline), backed by `101` automated tests (`95%` coverage) and GitHub Actions CI. *(Piloted with `[N]` local shop over `[X]` weeks; recorded `[Y]` entries.)*

### LinkedIn Post Template
> Excited to share **SmartKhata** (v1.0) — an open-source, privacy-first digital credit (*udhaar*) ledger I built for small shops using Python 3.12, Flask, PostgreSQL, and scikit-learn.
>
> Key engineering highlights:
> - Exact `Decimal` FIFO repayment allocation (`collections.deque`) + monthly Chart.js & CSV/PDF reporting
> - Multi-tenant `shop_id` isolation (`404` IDOR protection), CSRF, rate limiting, and zero-PII `AuditLog`
> - Tamil/English UI & WhatsApp reminders where customer names, phones, and amounts are **never** sent to Gemini AI
> - Chronologically split ML late-payment risk advisor (`Random Forest` ROC-AUC `0.9627` vs `0.5000` majority baseline on 6,612 synthetic records, `MIN_CREDITS=3` cold-start guard)
> - Verified by `101` automated tests (`98` unit/integration + `3` Playwright E2E, `95%` code coverage), `ruff`, `pip-audit`, and GitHub Actions CI.
>
> *(Optional after pilot completion: Piloted with `[1]` local shop over `[X]` weeks — `[Key takeaway]`.)*
>
> GitHub: https://github.com/n4veenkumar2110-sys/smartkhata
