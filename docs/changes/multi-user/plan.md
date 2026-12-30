# Sign-in, search, and user menu plan

## Files that change

### Sign-in and database

- `pyproject.toml`, `uv.lock`: add the runtime HTTP dependency used to verify Supabase Auth bearer tokens and pure-Python pg8000 for PostgreSQL connections without a native libpq requirement.
- `backend/app/database.py`: select SQLite in tests and Postgres in production, run schema upgrades at startup, and keep test databases isolated.
- `backend/app/models.py`: add creator and last-editor identity columns to organizations, contacts, deals, and activities.
- `backend/app/migrations/`: add a versioned PostgreSQL migration for attribution columns and row-level security.
- `backend/app/auth.py`: verify bearer tokens with Supabase Auth, expose the public auth configuration, and define test/local made-up identities.
- `backend/app/main.py`: apply migrations and sample-data initialization at startup, register protected API routes, and serve the built frontend for local/Render deployment.
- `backend/app/server.py`: start uvicorn with the host and port used by Render.
- `backend/app/routes/reset.py` and `backend/app/services/seed.py`: seed realistic attribution for local and test data.
- `backend/app/routes/**/*.py`: require the authenticated identity and pass it to every create/update/move operation.
- `backend/tests/`: add authentication, attribution, unauthorized API, migration, and environment-isolation tests.
- `package.json`: add a built-app `start` command.
- `render.yaml`: describe the single FastAPI/React web service and the required Render environment settings.

### Search

- `backend/app/routes/search.py`: add a case-insensitive partial-name search for organizations, contacts, and deals.
- `backend/tests/test_backend.py`: prove search matches partial names regardless of case on SQLite.
- `frontend/src/app/App.tsx`: add a top-bar search field and submit/navigation behavior.
- `frontend/src/lib/api.ts`: send the current access token or test identity on API requests and handle expired/unauthorized sessions.
- `frontend/src/**/*.test.ts` or `*.test.tsx`: add focused Vitest coverage for search result shape and navigation behavior.
- `e2e/accountable.spec.ts`: prove organization, contact, and deal partial-name results.

### User menu and theme

- `frontend/src/lib/auth.tsx`: hold the Supabase/test session, sign-in state, initials, sign-out, and the public auth configuration.
- `frontend/src/features/auth/SignIn.tsx`: render email/password sign-in in production and made-up-team sign-in in local/test mode.
- `frontend/src/app/App.tsx`: remove theme controls from navigation, add the initials menu, and put Light/Dark/System and sign-out in it.
- `frontend/src/lib/theme.ts` and `frontend/src/lib/theme.test.ts`: support and remember Light, Dark, or System and safely follow `prefers-color-scheme`.
- `frontend/src/styles/global.css`: style the top bar, search, sign-in page, and initials menu in both themes.
- `frontend/src/features/shared/Detail.tsx` and record-list/detail components: display creator and last-editor identity for organizations, contacts, deals, and activities.
- `e2e/accountable.spec.ts`: prove signed-out behavior, local/test sign-in, sign-out, system theme, remembered theme, and all protected routes.

### Documentation and deployment

- `docs/STATUS.md`: record completion only after the full implementation and proof pass.
- `docs/specs/authentication.md`, `search.md`, `settings.md`, `shared-behavior.md`, `data.md`, `deployment.md`, `navigation.md`, `verification.md`: keep the implementation-specific docs synchronized.
- `render.yaml`: keep Supabase values as Render environment settings, never in the file.

## Order of work

### Phase 1: Database, migrations, and attribution

- Support `DATABASE_URL` for Postgres and the existing SQLite test/development path.
- Upgrade existing tables with creator and last-editor identity columns without dropping data.
- Add a migration for the Postgres schema and enable row-level security on all record tables.
- Update every create, edit, move, and activity mutation to take identity from the verified backend session, never from request JSON.
- Update list/detail responses and seed data so records expose creator and last-editor identity.
- Render `created by` and `last changed by` information in record detail views.
- Add focused attribution and migration tests.

### Phase 2: Supabase Auth

- Read `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` only from server environment settings.
- Add a public auth-config endpoint for the browser so it receives the publishable key and Supabase URL.
- Sign in with Supabase email/password in the browser and keep the access token in session storage.
- Add a FastAPI bearer-token dependency that verifies the token through Supabase Auth on every protected request, with a short network timeout.
- Never accept user identity from request fields or query parameters.
- In test/local SQLite mode, use made-up team identities and require the test/local authorization header so automated tests remain offline and isolated.
- Show sign-in while signed out and refuse every API route except public auth configuration in Supabase mode.
- Add unauthorized, invalid-token, and attribution unit tests.

### Phase 3: Global search

- Add `/api/search?q=` returning organizations, contacts, and deals with their route, id, name, and type.
- Match partial names case-insensitively using SQLAlchemy expressions that behave on SQLite and Postgres.
- Keep existing table search, sort, and status filters unchanged.
- Add a top-bar search field for any authenticated page.
- Navigate to an exact record on result selection and show an empty state for no matches.
- Add targeted unit and browser proof for each record type and mixed case.

### Phase 4: User menu and theme

- Move theme controls out of the sidebar and into the signed-in user menu.
- Support Light, Dark, and System choices; persist the choice locally and safely fall back to Light for unavailable or invalid storage.
- Resolve System through `matchMedia("(prefers-color-scheme: dark)")` and update live when the device preference changes.
- Keep the same menu keyboard-accessible and usable across desktop and mobile layouts.
- Add initials and sign-out behavior beside the top-bar search.
- Preserve signed-in theme state across route changes and reloads.
- Add Vitest and Playwright proof for storage, invalid values, system changes, menu operation, and sign-out.

### Phase 5: Deployment and final verification

- Add `render.yaml` for one FastAPI web service that serves the built frontend and API.
- Set `PYTHON_VERSION`, timezone, migration/start behavior, and host from environment settings without committing secrets.
- Add a cross-platform `start` command that builds the frontend and starts uvicorn.
- Serve the built frontend from FastAPI and keep `/api` routes protected.
- Add no-secret CI-safe end-to-end authentication using test/local identity only.
- Run targeted unit and browser tests before the final check.
- Run `npm run check` and update `docs/STATUS.md` only after it passes.

## Risks

- **Supabase JWT and identity verification changes:** verify the bearer token by calling the Supabase Auth user endpoint with the publishable key and a short timeout, rather than decoding untrusted claims.
- **Test mode accidentally reaches Supabase:** test/local auth activates only for isolated SQLite test databases or explicit test/local mode and never performs network verification.
- **Attribution columns are omitted or spoofed:** centralize authenticated identity extraction and add identity columns/values in mutation services; payload fields cannot override them.
- **Existing SQLite/Postgres data lacks attribution columns:** startup migration inspects existing columns and adds missing ones without recreating or deleting records.
- **Global search syntax differs by database:** use SQLAlchemy `lower()` and `contains()` expressions instead of database-specific SQL.
- **Theme storage or system preference throws:** catch storage/media-query failures, use a Light fallback, and apply the resolved theme before React renders.
- **A test or stale session leaks signed-in state:** test auth uses only session/header state and sign-out removes it; production never relies on a request-supplied user.
- **FastAPI static mounting hides API routes:** register API routers before the frontend catch-all and keep `/api/auth/config` public only in Supabase mode.
- **Render starts before migrations finish:** run migrations synchronously in lifespan/startup before accepting traffic.
- **Row-level security blocks the backend:** Supabase RLS policies protect direct Data API access; backend access continues through the database connection and server-side authorization.
- **New runtime dependencies increase startup risk:** pin compatible ranges, use pg8000 to avoid platform-specific libpq binaries, and keep Supabase Auth network calls timeout-bounded.

## Proof

### Unit tests

- Backend authentication:
  - Protected routes return 401 when signed out in Supabase mode.
  - Invalid or expired bearer tokens are rejected.
  - Supabase Auth verification supplies the user id and display name, never the request body.
  - Test/local mode accepts only explicit made-up identities and makes no network call.
- Backend database and attribution:
  - Creator and last-editor columns exist on organizations, contacts, deals, and activities.
  - Creating a record records the authenticated creator and last editor.
  - Editing or moving a record changes only the last-editor identity and updated timestamp.
  - Seed/reset attribution is present and tests remain on isolated SQLite databases.
- Backend search:
  - Partial organization, contact, and deal names match in mixed case.
  - Empty queries return no cross-resource results.
- Frontend Vitest:
  - Theme defaults to Light, restores valid choices, falls back for invalid/missing storage, resolves System, and follows live preference changes.
  - Auth session parsing and sign-out clear token state safely.
  - Global search result models reject malformed API responses.
  - API requests attach bearer/test auth and treat 401 as a signed-out state.
- Unit tests must remain offline and finish under one second for the complete unit suite.

### End-to-end tests

- Start with no real Supabase session and verify the sign-in screen is shown.
- Sign in using the test/local made-up identity and verify protected pages load.
- Verify an API request without authorization is refused in protected production-mode tests.
- Create or edit an organization, contact, deal, and activity and verify detail views show creator and last-editor names.
- Verify search in the top bar finds an organization, contact, and deal by partial mixed-case name.
- Verify table search/sort/filter behavior remains available alongside global search.
- Verify the initials menu shows Light, Dark, and System, is keyboard accessible, remembers the choice, and signs out.
- Verify System follows and reacts to the device setting, and reload/persistence works for explicit choices.
- Navigate every route while signed in, open detail and form/dialog states, and verify no signed-out fallback appears.
- Reset, reload, and restart the app and verify data and attribution persist; verify signed-out state returns after sign-out.
- Resize across 320 px through desktop widths and verify search, initials menu, bottom navigation, and no page-level overflow.
- Run `npm run check` as the final proof; it must pass formatting, lint, type checks, secret scanning, backend/frontend unit tests, and Playwright tests without contacting Supabase or CI secrets.
