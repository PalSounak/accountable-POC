The project has not yet started building.

The MVP intent is clarified and the design specification is complete.

Three standalone dashboard and pipeline mockup alternatives are in `docs/mockups/`, each with Dashboard and Pipeline views and Playwright screenshots beside the HTML.

The MVP plan is archived at `docs/changes/mvp/plan.md`.
The plan has been audited against the complete MVP specification and expanded with the target folder structure, documentation conventions, resource coverage, verification matrix, and unit/end-to-end proof.

## Implementation status

### Planned

- Review pending: fluent-speaker and release validation for English, Spain Spanish, and Japanese localization remain before release.

### Completed

- Localization: English, Spain Spanish, and Japanese resources, locale-aware formatting, sign-in and user-menu selectors, and authenticated per-user preferences are implemented across the current MVP surfaces. Unit/API/browser proofs cover fallback, locale keys, preference isolation, and immediate switching.

- Tooling: project-level Copilot CLI `reviewer` and `ui-check` agents provide read-only branch review and browser UI inspection with screenshots saved to the ignored `.playwright-mcp/` directory.

- Themes: tokenized light/dark themes with remembered Light, Dark, or System choice in the user's menu, system-setting support, theme-aware charts and surfaces, viewport coverage, unit/browser proofs, and required dashboard/pipeline screenshots. `npm run check` passes.

- Documentation: `docs/spec.md` summarizes the shared, Supabase-backed product and indexes product-area details in `docs/specs/`, including authentication, search, themes, deployment, and verification.
- Documentation: MVP intent and implementation plan are archived under `docs/changes/mvp/`; `docs/spec.md` indexes the detailed product-area specifications in `docs/specs/`.
- Documentation: `AGENTS.md` points to `docs/STANDARDS.md`, and `docs/REVIEW.md` includes standards in its review passes.
- Documentation: `docs/IMPROVE.md` defines the Deploy-time harness improvement step.
- Tooling: Lefthook formats staged frontend/backend files before lint, type, and Gitleaks checks; Copilot CLI hooks run `check:quick` at turn end and deny edits to `.env`.
- Project checks: `npm run check` runs frontend formatting, lint and type checks, backend Ruff and ty checks, Gitleaks, unit tests, and end-to-end tests; `npm run check:quick` omits end-to-end tests.
- CI: GitHub Actions runs Gitleaks before setup and checks on every branch push, using Node 26, uv's latest release, and the runner's Google Chrome; failed checks upload the Playwright HTML report.
- Phase 1: project foundation, FastAPI/SQLite schema, sample data, reset command, and npm workspace commands.
- Phase 2: organizations, contacts, deals, activities, dashboard aggregates, structured delete conflicts, relationship validation, stage moves, and stage-change timeline entries.
- Phase 3: fixed sidebar, dashboard and record screens, organization/contact/deal tables, add/edit forms, detail views, timelines, confirmations, and brand-aligned desktop layouts.
- Phase 4: 12-month dashboard charts, pipeline funnel, follow-up cards, and a six-column draggable pipeline with explicit move controls.
- Phase 5: focused backend and frontend unit tests plus initial Playwright Chrome end-to-end coverage.
- Responsive layouts from 320 px phones through large desktop displays, with a fixed bottom navigation at 900 px and below, fluid dashboard grids, and local table/pipeline scrolling. Dashboard overflow and navigation layouts are covered at phone, tablet, breakpoint, and desktop widths.
- Multi-user: Supabase email/password sign-in, protected API routes, test/local made-up identities, creator and last-editor attribution, global mixed-case search, initials menu, sign-out, and Light/Dark/System themes are implemented. Local startup loads Supabase settings, rejects stale test sessions in Supabase mode, and reports missing auth configuration rather than silently falling back to test sign-in. PostgreSQL uses the pure-Python pg8000 driver to avoid native libpq DLL requirements; SQLite-only PRAGMAs are registered only for SQLite engines so PostgreSQL startup reaches the sign-in flow. Migrations and Render startup configuration are included.
- Data access: contact and deal creation returns detail only after the write transaction commits; list and dashboard queries batch related data to avoid per-record database round trips; Supabase Auth verification reuses a bounded-timeout HTTP connection pool.

### Running the MVP

- `npm run dev` starts the FastAPI backend and Vite frontend together.
- `npm test` runs backend pytest, frontend Vitest, and Playwright browser tests.
- The local app uses Supabase for shared data and requires an internet connection; tests use isolated SQLite databases and do not contact Supabase.
