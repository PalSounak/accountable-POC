# Localization implementation plan

## Files that change

- `frontend/package.json` and `package-lock.json`: add the selected React i18n dependency after confirming it meets the existing framework and loading requirements.
- New `frontend/src/i18n/` configuration and resource files for `en-US`, `es-ES`, and `ja-JP`; include locale-key and placeholder parity checks.
- `frontend/index.html`, `frontend/src/main.tsx`, `frontend/src/app/App.tsx`, and `frontend/src/features/auth/SignIn.tsx`: initialize the active locale, set the document language, and expose the selector before and after sign-in.
- `frontend/src/features/{dashboard,organizations,contacts,deals,pipeline,shared}/`, `frontend/src/components/`, and `frontend/src/app/`: replace system UI text with resource keys, including navigation, forms, tables, menus, errors, empty states, charts, and accessible names.
- `frontend/src/lib/format.ts`, `frontend/src/lib/date.ts`, and `frontend/src/styles/global.css`: localize date, number, and currency display; preserve stored values and existing styling while adding Japanese font fallbacks and wrapping behavior.
- `frontend/src/lib/auth.tsx` and a new frontend preference helper: apply the saved profile preference after sign-in, and persist the pre-sign-in choice in browser storage.
- `backend/app/models.py`, `backend/app/main.py`, `backend/app/database.py`, a new authenticated preference route under `backend/app/routes/`, and a new Postgres migration: store and retrieve only the signed-in user's locale. Keep SQLite tests isolated.
- `frontend/src/lib/*.test.ts(x)`, `backend/tests/test_backend.py`, and `e2e/accountable.spec.ts`: add focused unit, API, and browser coverage.
- `docs/spec.md`, relevant `docs/specs/` pages, and `docs/STATUS.md`: keep requirements, implementation status, and verification guidance aligned.

## Order of work

1. **Audit and foundation.** Inventory user-visible strings, API errors, date/number formatting, persisted enums, and existing feature boundaries. Confirm the i18n library and preference-storage shape before implementation. Establish locale resources and parity checks; move English strings first, then set the document `lang`.
2. **Locale selection and preference.** Implement the sign-in selector and signed-in menu control. Apply selection immediately without remounting forms or changing route, filters, or scroll. Persist pre-sign-in selection in browser storage and signed-in selection through an authenticated preference API and database migration. Verify identity ownership and fallback precedence.
3. **Translate and format by feature.** Localize shared navigation and components, then auth, dashboard, organizations, contacts, deals, pipeline, and detail views. Localize system enum labels, errors, accessible text, and date/number/currency display without translating user data or changing stored values. Handle Japanese IME composition.
4. **Responsive and quality pass.** Add Spanish/Japanese translations, Japanese font fallback, and wrapping/truncation fixes. Run pseudo-localization and screenshot checks across the specified language and viewport matrix; review translations with fluent speakers. Release behind a feature flag with a rollback path after checks pass.

## Risks

- The current product does not include password reset, custom fields, import/export, or email integrations. Their localization remains conditional; do not introduce those product features as part of this work.
- Profile-based persistence requires a new preference store and authenticated API path. The design must protect per-user ownership, work with Supabase Postgres and isolated SQLite tests, and avoid changing existing CRM data.
- Existing API and component messages are English prose, so complete coverage may need stable error identifiers and careful migration to locale resources. Missing or unmatched keys must fall back safely and be logged rather than shown.
- Date/time formatting must not change date classification or stored values; currency display must preserve each record's currency. Japanese IME composition and longer translations can cause subtle input or layout regressions.
- Spanish/Japanese translations require fluent review. Customer email language, Japanese name conventions, and long-term translation ownership remain open decisions.

## Proof

### Unit and API tests

- Frontend unit tests verify all locale resources have matching keys and named placeholders, missing-key fallback, preference precedence and persistence, immediate locale updates, `lang` updates, locale-aware date/number/currency formatting, unchanged stored values, and Enter handling during IME composition.
- Backend tests verify preference reads and writes require authentication, accept only supported locales, isolate preferences by authenticated user, persist across requests, and do not alter CRM records. Existing test-mode authentication and SQLite isolation continue to work.
- Run `npm run test:unit`, then `npm run check:quick` for format, lint, type, secret, and unit checks.

### End-to-end tests

- Extend `e2e/accountable.spec.ts` to verify English default without browser auto-detection; language selection on sign-in and in the user menu; keyboard accessibility; immediate switching without loss of form contents, route, filters, or scroll; and persistence after refresh, sign-out/sign-in, and a second-device-style browser context.
- Check all key pages for missing keys or unintended English, localized date/number/currency output, all six required viewport widths in all three locales, no page-level horizontal overflow, and readable/available full text. Measure language switching against the one-second target and verify current/previous Chrome, Edge, Firefox, and Safari, including mobile.
- Run `npm run test:e2e` and the full `npm run check`, including existing regression tests. Verify UTF-8 output for CSV, PDF, and email only for those output features that are in product scope.
