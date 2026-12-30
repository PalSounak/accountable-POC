The project has not yet started building.

The MVP intent is clarified and the design specification is complete.

Three standalone dashboard and pipeline mockup alternatives are in `docs/mockups/`, each with Dashboard and Pipeline views and Playwright screenshots beside the HTML.

The MVP plan is archived at `docs/changes/mvp/plan.md`.
The plan has been audited against the complete MVP specification and expanded with the target folder structure, documentation conventions, resource coverage, verification matrix, and unit/end-to-end proof.

## Implementation status

### Completed

- Tooling: project-level Copilot CLI `reviewer` and `ui-check` agents provide read-only branch review and browser UI inspection with screenshots saved to the ignored `.playwright-mcp/` directory.

- Dark mode: tokenized light/dark themes, persistent accessible navigation toggle, theme-aware charts and surfaces, viewport coverage, unit/browser proofs, and required dashboard/pipeline screenshots. `npm run check` passes.

- Documentation: `docs/spec.md` defines the post-change light and dark modes, theme persistence, navigation placement, tokenized colors, accessibility, and verification expectations.
- Documentation: MVP intent and implementation plan are archived under `docs/changes/mvp/`; `docs/spec.md` is the product-wide source of truth.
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

### Running the MVP

- `npm run dev` starts the FastAPI backend and Vite frontend together.
- `npm test` runs backend pytest, frontend Vitest, and Playwright browser tests.
- `npm run seed` resets the local development database to the sample data.
