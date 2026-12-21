# Accountable MVP Plan

## Files that change

- `package.json`: add cross-platform workspace scripts for `dev`, `test`, `check`, and `seed`, plus workspace configuration.
- `pyproject.toml` and `uv.lock`: define and lock the Python dependencies and test environment.
- `backend/`: add the FastAPI application and backend tests.
  - `backend/app/__init__.py`: application package marker.
  - `backend/app/main.py`: FastAPI app creation and route registration.
  - `backend/app/database.py`: SQLite connection, schema setup, transactions, and test/prod database selection.
  - `backend/app/models.py`: SQLAlchemy Core table definitions and typed result mappings.
  - `backend/app/schemas.py`: request/response validation shapes and structured API errors/conflicts.
  - `backend/app/routes/`: one small route module per resource (`organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`, `reset.py`).
  - `backend/app/services/`: reusable mutation and aggregate logic (`deletions.py`, `deals.py`, `dashboard.py`, `activities.py`, `seed.py`).
  - `backend/app/utils/dates.py`: local-date compatibility helpers and 12-month/follow-up boundaries.
  - `backend/tests/`: pytest unit and integration tests.
- `frontend/`: add the React/TypeScript/Vite application and frontend unit tests.
  - `frontend/package.json`, `vite.config.ts`, `tsconfig.json`: package and build configuration.
  - `frontend/src/main.tsx`: browser entry point.
  - `frontend/src/app/App.tsx`: application shell and route composition.
  - `frontend/src/app/router.tsx`: navigation and routes.
  - `frontend/src/components/`: shared layout, table, form, dialog, toast, loading, empty, error, badge, date, and chart primitives.
  - `frontend/src/features/organizations/`: organization API hooks, table, form, detail, and tests.
  - `frontend/src/features/contacts/`: contact API hooks, status filter, table, form, detail, timeline, and tests.
  - `frontend/src/features/deals/`: deal API hooks, table, form, detail, timeline, and tests.
  - `frontend/src/features/activities/`: activity form, timeline, edit/delete behavior, and tests.
  - `frontend/src/features/dashboard/`: dashboard aggregates and the line, bar, funnel, summary, recent-activity, and follow-up sections.
  - `frontend/src/features/pipeline/`: board columns/cards, drag/drop and keyboard alternatives, totals, and tests.
  - `frontend/src/lib/api.ts`: typed JSON API client and API error handling.
  - `frontend/src/lib/date.ts`: browser-local today, date formatting, late-deal, and follow-up helpers.
  - `frontend/src/lib/format.ts`: currency, probability, and other display formatters.
  - `frontend/src/styles/`: brand tokens and global layout/styles from `docs/BRAND.md`.
  - `frontend/src/**/*.test.tsx` or `*.test.ts`: focused Vitest coverage beside implementation files.
- `e2e/`: Playwright configuration and complete-browser workflow tests.
- `docs/STATUS.md`: record implementation progress after each completed phase.
- `docs/plan.md`: keep this plan synchronized with the accepted implementation.
- `README.md`: do not change; it belongs to the course guide.

### Code organization and documentation rules

- Keep resources separated by responsibility: routes accept HTTP concerns, services own database mutations and derived calculations, and reusable helpers stay in `utils` or `lib`.
- SQLAlchemy Core is used directly for tables and queries; the implementation must not introduce an ORM layer or raw SQL.
- Use typed models/schemas at backend boundaries and typed API/data models at frontend boundaries; avoid `any`.
- Keep components small and feature-local. Shared primitives live in `components/`, and resource-specific behavior lives in `features/<resource>/`.
- Add concise module/function docstrings or comments only where intent, transaction boundaries, date rules, or probability behavior is not obvious.
- Name files and exports for their purpose (`dashboard.py`, `useDashboard.ts`, `DealForm.tsx`) rather than generic `helpers.py` or `utils.ts` buckets.
- Document environment variables, database locations, test database isolation, start/reset commands, and browser test setup in the normal project setup area. Do not use `README.md`, as it is course-owned.
- Update `docs/STATUS.md` with completed behavior, not a generic “code added” entry.

### Spec coverage that the implementation must preserve

- Every dashboard, table, detail, form, confirmation, chart, funnel, and pipeline state listed in `docs/spec.md`.
- Cross-platform `npm run dev`, `npm test`, and `npm run seed`; backend and frontend must start together and remain offline-capable.
- Separate persistent development data and isolated test data; tests must not mutate the user's database.
- Responsive layouts from 320 px phones through large desktop displays, fixed desktop sidebar, light-only surfaces, brand fonts/colors, local skeletons, empty/error/loading states, and accessible keyboard/focus behavior.
- No sign-in, account UI, dark mode, integrations, extra currencies, custom fields, imports/exports, or mutable pipeline stages.
- Dashboard and pipeline values must be live-derived from SQLite rather than duplicated or stale caches.

## Order of work

### Phase 1: Project foundation and data

- Create the npm workspace and frontend/backend development commands.
- Create the SQLite schema and SQLAlchemy Core tables for organizations, contacts, deals, and activities, including timestamps and indexes needed for sort/search/list operations.
- Implement local-date helpers, stage-probability helpers, website URL normalization, and whole-US-dollar formatting.
- Add FastAPI startup behavior that creates or upgrades the local schema and initializes sample data only for a new database.
- Add realistic sample data covering the required 12 organizations, 24 contacts, 18 deals, and about 40 activities.
- Implement the `seed` reset command and a test database configuration isolated from user data.
- Verify the app package layout and command contract before feature work: `npm run dev`, `npm test`, and `npm run seed`.

### Phase 2: Backend CRUD and relationships

- Implement organization list/detail/create/update/delete endpoints with list search and sort support.
- Implement contact list/detail/create/update/delete endpoints with status filtering and organization context.
- Implement deal list/detail/create/update/stage-move/delete endpoints with late and close-date semantics.
- Implement activity list/create/update/delete endpoints and exactly-one-of-contact-or-deal validation.
- Implement dashboard aggregate and recent-activity endpoints plus the reset endpoint/command.
- Return structured deletion conflicts containing the exact blocking linked records; never cascade deletes.
- Limit main-contact choices to the selected organization, clearing incompatible edits instead of persisting invalid relationships.
- Implement stage-change entries with timestamps and the stage probability rules.
- Preserve manually assigned probabilities until the stage changes; stage moves and stage edits apply usual destination probability.
- Implement atomic card stage moves and explicit position reordering, with Won/Lost close-date behavior and transactional rollback on failure.
- Keep delete, stage-move, position, and timeline operations in named service functions with integration tests.

### Phase 3: Shared frontend shell and record screens

- Build the fixed 224 px sidebar, brand typography/colors, desktop layout, route shell, navigation active state, and shared loading, empty, error, confirmation, success-toast, and accessible-focus states.
- Build organization tables/search/sorts/details plus required organization fields and normalized clickable website display.
- Build contact tables/search/sorts/status filter/details plus Lead/Qualified/Customer badges and organization context.
- Build deal tables/search/sorts/default late-first ordering/detail views plus stage/value/probability/close-date presentation.
- Build organization, contact, deal, and activity add/edit forms with required-field marks, inline duplicate/validation errors, cancel behavior, primary actions, and  close-after-save behavior.
- Make the deal organization/main-contact relationship enforce the selected organization and clear incompatible contact choices.
- Build activity form behavior for notes/calls/emails, exactly-one relationship selection, preselection from contact/deal detail, optional follow-up, done state, edit/delete, and newest-first timelines.
- Build organization, contact, and deal delete confirmations that name each blocking record and omit/disable destructive action where required.
- Use browser-local today consistently for deal-late and follow-up calculations; do not send server-UTC dates for these decisions.

### Phase 4: Dashboard and pipeline

- Build the dashboard title/context/add-deal action and all five data areas: won-revenue line chart, won/lost bar chart, pipeline funnel, open-pipeline summary, recent activity, and upcoming/overdue follow-up cards.
- Use the most recent 12 local-month starts for chart windows, whole-US-dollar formatting, empty `$0` months, stage-ordered funnel widths, and visible/count labels.
- Include stage-change entries and activities in dashboard recent activity, newest first, with links and short descriptions.
- Build follow-up cards as today-through-30-days upcoming, before-today overdue, incomplete only; preserve completed entries in timelines.
- Recalculate all dashboard figures and follow-up task counts immediately after CRUD, stage, completion, deletion, and reset actions.
- Build the six-column pipeline board with stage totals and open-pipeline totals.
- Build cards with name, organization, contact, value, probability, close date, and late text; add stage and close-count labels for Won/Lost.
- Add drag-to-stage and within-column reordering anywhere in a column, plus an explicit move/reorder control or dialog that works with keyboard and screen readers.
- Persist stage, probability, close-date behavior, and explicit card position immediately and refresh totals from the API after every mutation.

### Phase 5: Verification and polish

- Add and run focused backend and frontend unit tests.
- Add and run Playwright end-to-end coverage.
- Inspect all mockups and screens at laptop/desktop widths, using `docs/BRAND.md`; phone and tablet layouts are covered in Phase 6.
- Verify semantic table headers, navigation and dialog keyboard access, icon accessible names, visible focus, text alongside color, chart summaries, and no-contrast-reliant status meaning.
- Verify Chrome console output, persistence after refresh/restart, reset behavior, no-cascade linked-delete handling, and offline local operation.
- Run all tests through the root `npm test` command and fix failures before marking the phase complete.
- Update `docs/STATUS.md` only after each completed phase.

### Phase 6: Responsive phone, tablet, and desktop layouts

- Support viewport widths from 320 px phones through large desktop displays without a page-level minimum width or horizontal overflow.
- Keep the 224 px fixed sidebar above 900 px; use fixed bottom navigation at 900 px and below, with all five destinations visible and keyboard-accessible.
- Use a two-column dashboard between 901 px and 1439 px, three columns at 1440 px and above, and one column at 900 px and below. Let grid children shrink to the available content width, including the space consumed by the desktop sidebar and page padding.
- Keep charts responsive within their panels, preserve readable funnel values, and wrap long activity and follow-up text instead of expanding the page.
- Keep page headers and toolbars usable on narrow screens, tables scrollable inside their own panels, and detail, timeline, modal, and pipeline layouts usable on phone and tablet viewports.
- Add Playwright coverage at narrow phone widths and around each layout breakpoint, as well as tablet portrait/landscape and large desktop resolutions.
- At each viewport, verify the dashboard heading and key panels remain visible, the responsive navigation is positioned correctly, and the document width does not exceed the viewport.
- Run the frontend build/unit tests and Playwright responsive checks after changes.

## Risks

- **Card position and totals drift:** concurrent or partial stage moves can leave inconsistent order or calculations. Keep stage, probability, close-date, and position changes in one atomic backend operation and re-fetch derived totals.
- **Manual probability is overwritten:** stage changes must apply destination probabilities only when moving stages, while reordering and unrelated edits preserve a manually set probability. Encode this in move/update helpers and test it directly.
- **Date rules vary by browser or server timezone:** local today, late deals, and follow-up windows must use a shared frontend and backend date convention. Avoid UTC date truncation and test boundary dates.
- **Linked deletions cascade accidentally:** centralize delete guards and return structured conflicts before mutation; tests must cover each blocking relationship.
- **Pipeline interaction is inaccessible or unstable:** use a mature drag-and-drop library, plus explicit move controls or an alternative form action for keyboard and screen-reader users.
- **Dashboard and board totals disagree:** derive both from the same database aggregates and stage/probability rules rather than maintaining separate cached frontend figures.
- **Sample data is not realistic or complete:** validate counts and date coverage, including late deals, next-30-day follow-ups, overdue/completed follow-ups, and won/lost deals across the prior 12 months.
- **Local persistence or reset is unsafe:** isolate test databases and make `seed` replace only the app’s local development/test data, never user data outside the reset command.
- **Website and relationship normalization causes invalid edits:** validate full URLs/domains at the API boundary, normalize displayed links consistently, and atomically clear or reject incompatible organization/main-contact selections.
- **Close-date behavior is inconsistent:** open deals use the expected close date for late and due-date display; Won/Lost moves should set/update actual close date as specified by the form/move behavior without changing completed historical close dates accidentally.
- **Table and form behavior is visually inconsistent:** reuse shared table, form, dialog, badge, toast, loading, empty, and error components instead of duplicating each resource’s UI.
- **Charts or drag-and-drop add custom implementation risk:** prefer mature charting and drag-and-drop libraries and preserve API/keyboard fallbacks for browser and accessibility failures.
- **“No console errors” is not checked by automation alone:** Playwright and manual Chrome-owner review must cover all screens and all destructive/creation flows.
- **Generated code becomes hard to maintain:** enforce typed boundaries, feature-local folders, small route/service modules, self-explaining names, and comments only for non-obvious rules.

## Proof

### Unit tests

- Backend pytest:
  - SQLAlchemy schema, timestamps, required fields, duplicate/invalid input validation, and exactly-one contact/deal activity relationship.
  - Organization CRUD, search/sort data, detail linked counts, and structured delete conflicts for linked contacts/deals.
  - Contact CRUD, status filtering, organization context, and delete conflicts for activities and main-contact deal links.
  - Deal CRUD, organization/main-contact consistency, search/sort/default ordering, late classification, and delete conflicts for activities.
  - Activity CRUD, edit/delete dashboard impact, completion behavior, and newest-first timeline ordering.
  - Stage probability defaults, manual-probability preservation across reorders/edits, stage moves, Won/Lost close-date updates, and stage-change timeline entries.
  - Atomic pipeline stage moves/reordering and rollback behavior.
  - Browser-local `today` boundary behavior: late only before today, upcoming inclusive today through +30 days, overdue before today, and completed follow-up exclusion.
  - Dashboard open counts/value/expected revenue, 12-month monthly revenue and won/lost aggregates, stage funnel values, recent activity, and follow-up cards.
  - Website normalization and whole-US-dollar value validation.
  - Sample-data counts and date coverage; seed/reset restores exactly the sample set without touching test/user database isolation.
- Frontend Vitest:
  - Currency, probability, date, and whole-dollar display formatting.
  - Search, column sort, stable tie-break, status-filter, late, and timeline ordering behavior.
  - Required-field, duplicate/invalid, and cancel/save form behavior.
  - Organization change clearing an incompatible main contact.
  - Activity preselection for contact/deal detail and exactly-one relationship behavior.
  - Delete-dialog blocking states, exact linked-record display, and cancel/destructive action state.
  - Pipeline probability application, manual probability preservation, explicit position updates, and derived totals.
  - Dashboard chart windows, empty months, chart accessible summaries, and recent/follow-up list filtering.
  - Loading, empty, API error, success toast, and navigation active-state behavior.
  - Shared layout and accessibility helpers, including icon-only action names and visible focus behavior where testable.

### End-to-end tests

- Start the app with `npm run dev`, open the dashboard, and verify sample data and navigation.
- Reset the database and verify the same sample set is restored.
- For organizations: search by name/website/industry, sort, add/edit, open detail, delete/cancel, and block deletion with exact linked-record conflicts.
- For contacts: search by name/email/phone/organization, sort, status-filter Lead/Qualified/Customer, add/edit, open detail, timeline, and block delete with exact activity/main-contact conflicts.
- For deals: search by name/organization/main contact, sort, add/edit, open detail, default late-first ordering, cancel/delete, and block delete with exact activity conflicts.
- Create, edit, delete, complete, reopen, and date-bound follow-up activities from contact and deal forms.
- Verify an activity appears once in the correct timeline, completed follow-ups remain visible, and task counts update immediately.
- Move deals through each stage, including Won/Lost, and reorder cards within columns by drag and by keyboard/screen-reader alternative.
- Refresh and restart the app and verify stage, probability, close date, position, and totals persist; verify card drop in arbitrary column positions.
- Verify stage edits create exactly one timeline entry and the dashboard recent activity, and that probability is preserved until the next stage change.
- Verify dashboard won/lost charts, 12-month revenue/funnel values, open summary, recent activity, upcoming tasks, and overdue tasks against changed data.
- Verify empty/loading/error states, inline form errors, confirmations, success feedback, and no-cascade behavior.
- Verify all five screens visually at laptop/desktop widths against brand colors/fonts and the three dashboard/pipeline mockups, with no dark mode or browser-console errors.
