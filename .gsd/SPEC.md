# SPEC.md — SmartKhata Full UI/UX Redesign

> **Status**: `FINALIZED`

## Vision
Redesign every SmartKhata template (`base`, `login`, `register`, `dashboard`, `customers`, `customer_detail`, `customer_edit`, `statement`, `404`, `500`) to match the architectural studio design system in `design-reference/website-template-main` using plain CSS and vanilla JavaScript inside Flask + Jinja2 (zero React, zero Node build).

## Goals
1. **Exact Visual Token Fidelity** — Port all CSS tokens (`tokens.css` light/dark and all 4 palettes: Cobalt default, Amber `crextio-gold`, Parchment `piship-parchment`, Monochrome `obsidian-noir`), fluid `clamp()` type scale, `22/16/12px` radius, hairline borders, bento cards, soft shadows, ambient radial glow, 84px drafting grid, hatched progress bars, obsidian monolith bands, thin rounded scrollbar, and self-hosted variable fonts (`Bricolage Grotesque Variable`, `Manrope Variable`, `Fraunces Variable` italic, `JetBrains Mono Variable`, `Noto Sans Tamil`).
2. **Adaptive Navigation & Theme Persistence** — Floating cobalt sidebar on desktop (`>= 1024px`) and crisp bottom navigation bar on mobile (`>= 360px`), plus a persistent theme mode (Light/Dark) and 4-palette switcher (`localStorage`).
3. **Motion & Interactive Overlays (Vanilla JS)** — Main easing `cubic-bezier(0.16, 1, 0.3, 1)`: top scroll progress line, `IntersectionObserver` heading (`y 18px, 560ms`) and section (`y 24px, scale .99, 600ms`) reveals, exact decimal-preserving count-up (`1.05s`), pointer spotlight glow, magnetic primary buttons, desktop-only custom cursor ring, parallax/aperture/tilt on auth visuals, dual-track login marquee (`38s`/`44s`, pause on hover), once-per-session post-login entrance curtain with progress bar, sliding active pills, card/arrow/image hover transitions, flash message toasts (`200ms`), blurred-backdrop confirm modals, `Ctrl/Cmd+K` command palette, `?` shortcuts modal, and short first-visit tour.
4. **Zero Backend Regression & Full Accessibility** — Touch only `app/templates/`, `app/static/`, `app/i18n/*.json` (plus `.gsd/SPEC.md`). Keep all routes, models, services, ML, DB, form names, actions, CSRF tokens, and Jinja logic intact (`no |safe`). Honour `prefers-reduced-motion`, disable pointer/tilt/parallax/magnet on touch devices, never block typing/saving/navigation, keep content visible without JS, keep `statement.html` plain light printable, and ensure WCAG AA contrast + English/Tamil translations.

## Non-Goals (Out of Scope)
- Modifying Flask routes, SQLAlchemy models, services, ML scripts, or existing tests.
- Copying sample text/images from the design template or committing `design-reference/`.

## Constraints
- Flask + Jinja2 only, plain CSS + vanilla JS in `app/static/`.
- Python `ruff` max line length 100 and all existing `pytest` + `tests/e2e` suites must pass unmodified.
- Mobile-first starting at `360px`, WCAG AA contrast across light/dark and all 4 presets.

## Success Criteria
- [x] `SPEC.md` finalized before writing implementation code.
- [x] All 5 self-hosted font families served from `app/static/fonts/`.
- [x] All 10 screens redesigned in `app/templates/` with English + Tamil i18n keys in `app/i18n/*.json`.
- [x] `ruff`, `pytest`, and `tests/e2e` pass without modifying tests or backend code.
- [x] Desktop & mobile, light & dark screenshots captured for every screen + complete effect checklist.
