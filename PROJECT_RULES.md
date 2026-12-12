# SmartKhata Project Rules

## 1. Environment & Stack Constraints
- **Target OS / Hardware:** Windows 10 (4 GB RAM) — keep dependencies and runtime footprint lightweight.
- **Python Version:** Python 3.12 inside `.venv`.
- **Web Stack:** Flask + Jinja2 (server-rendered templates).
- **Formatting & Linting:** `ruff` with max line length `100`.
- **Testing:** `pytest` for automated unit, integration, and end-to-end tests.

## 2. Phased Delivery Discipline
- Build strictly according to the current week/phase scope.
- Do **not** implement future-phase features early (no database models or auth in Phase 0 / Week 1).
- Do **not** install heavy data/ML packages (`pandas`, `numpy`, `scikit-learn`) until Week 9.

## 3. Repository & Security Hygiene
- Main branch is `main`. Keep commits focused and descriptive.
- Never commit `.env`, virtual environments (`.venv/`), caches, or local database files.
- Never print or expose `.env` contents or secret keys in logs, terminal output, or code.
- Keep `.env.example` updated with variable names only (no secret values).

## 4. Code Organization
- `app/` — Flask application entry and core modules.
- `app/services/` — Business logic isolated from HTTP route handlers.
- `app/ml/` — Reserved for Week 9+ machine learning utilities.
- `app/templates/` & `app/static/css/` — Jinja2 HTML templates and CSS assets.
- `sql/` & `scripts/` — SQL scripts and standalone operational utilities.
- `tests/` & `tests/e2e/` — Automated test suites.
- `docs/screenshots/` — Documentation and viva/report screenshots.
- `.github/workflows/` — CI workflows (`ruff` + `pytest`).
