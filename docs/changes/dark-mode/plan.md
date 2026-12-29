# Dark Mode Plan

## Files that change

- `frontend/src/main.tsx`: initialize the app's theme before React renders so the first displayed page does not flash light mode.
- `frontend/src/app/App.tsx`: add the accessible theme toggle to the persistent navigation area: the sidebar footer above 900 px and the bottom navigation at 900 px and below.
- `frontend/src/styles/global.css`: replace scattered literal colors with centralized light and dark theme tokens, add the theme data attribute or class rules, and cover all surfaces, controls, text, tables, dialogs, charts, cards, badges, and states in both modes.
- `frontend/src/features/dashboard/Dashboard.tsx`: route chart line, bar, tooltip, and grid colors through theme tokens instead of fixed JSX hex values.
- `frontend/src/lib/theme.ts` or a feature-local equivalent: centralize theme initialization, mode change, and local persistence; no new dependency is required unless implementation tests expose a justified need.
- `frontend/src/**/*.test.ts` or `*.test.tsx`: add focused Vitest coverage for the theme utility and any theme-aware React behavior.
- `e2e/accountable.spec.ts`: add browser coverage for default light mode, toggling, visual mode changes across routes, persistence after reload, and keyboard access.
- `docs/changes/dark-mode/`: add the required dashboard and pipeline screenshots at 1440 px and 900 px in both modes.
- `docs/STATUS.md`: record completed implementation and verification after the change is finished.

No backend, database, API, or package dependency changes are expected. Any later need for a dependency must be documented before it is added.

## Order of work

### Phase 1: Theme foundation

- Define semantic theme tokens for page, panel, card, ink, muted text, controls, lines, sidebar, chart series, status, error, warning, backdrop, and focus surfaces.
- Define the complete light palette to preserve today's existing appearance exactly apart from the toggle.
- Define the dark palette from `docs/BRAND.md`: `#04232E` page background, black cards and panels, Sea Mist `#CDD8DB` ink, and distinguishable accessible information and alert colors.
- Use one root-level theme mechanism that components consume through tokens; do not add page-level or component-level mode-specific color overrides.
- Initialize light mode when no stored choice exists and read the remembered choice locally on subsequent starts and reloads.
- Add the persisted choice without following the operating system or browser preferred-color setting.

### Phase 2: Navigation toggle

- Add an accessible toggle to `frontend/src/app/App.tsx`.
- Place it in the sidebar footer above 900 px and keep the same control available in the fixed bottom navigation at 900 px and below.
- Use a clear light/dark label or icon-and-text state, expose the current effect to assistive technology, and preserve keyboard operation and visible focus.
- Keep all five destinations visible and preserve the existing navigation layout and responsive breakpoints.
- Apply a theme change globally through the root theme mechanism so route changes do not reset or lose the selected mode.

### Phase 3: Surface and component theming

- Replace literal light-mode values in `global.css` with semantic tokens and add dark-mode token mappings.
- Update page backgrounds, sidebar and bottom navigation, headers, cards, panels, tables, inputs, search controls, selects, dialogs, confirmations, badges, timelines, links, loading states, and pipeline columns/cards.
- Keep borders rare and shallow, preserve rounded surfaces and spacing, and avoid outer or edge-only decorative borders.
- Theme chart axes, tick text, tooltips, grid lines, line/bar colors, funnel rows, and other chart indicators for contrast in both modes.
- Keep all status meanings accompanied by text or icons, and verify that bright brand colors are darkened or lightened as needed for text and control contrast.
- Preserve existing layouts and behavior from 320 px upward; only theme colors should change.

### Phase 4: Persistence and route coverage

- Add theme initialization and persistence code, with safe handling for unavailable or invalid stored values.
- Verify the choice remains selected after reload and app restart.
- Exercise every route and shared surface: Dashboard, Organizations, Contacts, Deals, Pipeline, detail views, add/edit forms, activity timelines, confirmations, tables, and charts.
- Verify local persistence and theme application do not depend on backend state or a device dark-mode preference.

### Phase 5: Automated proof

- Add focused Vitest coverage for default theme selection, valid stored choice, invalid or missing stored choice, and mode transitions.
- Add Playwright coverage for the default, toggle, reload, route coverage, and keyboard behavior requirements.
- Add no-horizontal-overflow and navigation-position assertions for existing responsive viewports while checking both modes.
- Run targeted unit and browser tests before the full check.

### Phase 6: Screenshots and final verification

- Capture `dashboard` and `pipeline` in both modes at 1440 px desktop and 900 px tablet widths.
- Save four named dashboard/pipeline screenshot pairs in `docs/changes/dark-mode/`; include mode and viewport in each filename.
- Inspect screenshots for readable text, distinguishable controls and status states, missing theme surfaces, chart contrast, modal/panel behavior, and no page-level overflow.
- Run `npm run check` and update `docs/STATUS.md` only after the full suite passes.

## Risks

- **Light mode changes accidentally:** the token migration can alter a literal or derived value. Phase 1 should establish a light-mode baseline and snapshot key screens before broad CSS migration.
- **Dark text or charts lack sufficient contrast:** semantic tokens must be paired and explicitly reviewed; chart labels, tooltips, muted text, and brand accents need mode-specific contrast while remaining centralized.
- **Theme flashes on startup:** theme initialization must run before the React UI renders, so a remembered dark choice does not briefly show light mode.
- **Persistence is unavailable or malformed:** theme reads and writes must fall back safely to light and must not prevent the app or tests from starting.
- **Scattered mode overrides return:** keep component and chart colors on shared semantic tokens, with no per-page `dark` selectors or component-local hex values.
- **Toggle placement differs by breakpoint:** place the control in the sidebar footer above 900 px and bottom navigation at 900 px and below, matching the existing navigation pattern.
- **Responsive bottom navigation loses room:** adding the toggle must not hide or squeeze any of the five destinations or create overflow at phone widths.
- **Chart libraries ignore CSS tokens:** pass current chart colors from theme-aware values or token-backed CSS variables, and verify SVG output rather than only surrounding panels.
- **Dialogs or overlays retain modal light styles:** audit Modal, ConfirmDialog, form inputs, validation, and backdrop states because they may be mounted outside ordinary page layout.
- **Screenshots become stale or nondeterministic:** reset sample data, use fixed viewports and route state, and wait for loaded headings and chart panels before capture.

## Proof

### Unit tests

- Frontend Vitest for theme utility behavior:
  - Missing storage returns the light default.
  - A valid stored light or dark choice is restored.
  - Invalid stored values fall back safely to light.
  - Applying or changing the mode updates the root theme without changing route or navigation state.
- Frontend Vitest for theme-aware chart values or shared token consumers:
  - Chart series and text colors resolve for both modes.
  - No component relies on an unsupported or undefined theme token.
- Unit tests must not read a live user preference or depend on another test changing shared storage.

### End-to-end tests

- Start with a clean browser profile and verify that light mode is the default.
- Verify the toggle is visible and keyboard accessible in the persistent desktop sidebar footer.
- Toggle to dark mode and verify the page, navigation, and representative panels change theme.
- Navigate across all five routes and open a representative detail, form, dialog, table, timeline, and pipeline card to prove that the mode persists across route and component transitions.
- Resize to 900 px and below and verify the toggle remains in the fixed bottom navigation with all five destinations usable and no page-level horizontal overflow.
- Reload the page in dark mode and verify dark mode remains selected and is visible after the first loaded render.
- Toggle back to light mode, reload, and verify light mode remains selected.
- Verify light and dark visual states do not rely on color alone for status or late-deal meaning.
- Capture the dashboard and pipeline screenshots at 1440 px and 900 px in each mode, saving the four viewport/mode combinations for both views in `docs/changes/dark-mode/`.
- Run `npm run check` as the final proof; it must pass formatting, lint, type checks, secret scanning, backend and frontend unit tests, and Playwright end-to-end tests.
