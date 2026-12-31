# Intent: CRM Localization (English, Spanish, Japanese)

Status: Draft for review

## 1. Goal
Let every user work in the CRM web application in English, Spanish or Japanese, with a layout that looks and behaves consistently on desktop, tablet and mobile.

## 2. Scope
| Language | Locale | Notes |
|---|---|---|
| English | `en-US` | Default and fallback |
| Spanish | `es-ES` | Spain Spanish with neutral wording |
| Japanese | `ja-JP` | Polite business style (です・ます) |

**In scope: all system-generated UI text**
- Navigation, menus, headers, footers, breadcrumbs, tabs
- Buttons, links, labels, placeholders, tooltips, help text
- Tables, column headers, filters, sorting, pagination
- Dialogs, toasts, banners, validation and error messages (including those from the API)
- Empty, loading and error states; login and password reset pages
- Charts, legends, dashboards, date pickers and third-party components
- Page titles, `alt` text, ARIA labels
- System emails, notifications and generated exports
- System-defined values (statuses, stages, priorities, roles)
- Localized labels and options for admin-defined custom fields and picklists

**Out of scope**
- Translating user-entered data (customer names, notes, emails)
- Translating custom field values entered by users; only custom field labels and picklist options are localized
- Right-to-left languages
- Currency conversion

## 3. User behaviour
- English is selected by default; the browser language is not auto-detected.
- A language selector is available on the login page and in the header or profile menu, on all screen sizes.
- Each language is listed by its own name: English, Español, 日本語.
- Switching applies immediately, without logging out, losing unsaved form input, or changing the current page, filters or scroll context.
- A signed-in user's choice is saved to their profile and follows them across devices. Before sign-in it is kept in the browser.
- Precedence: saved profile, then an explicitly selected browser-stored preference, then `en-US`.

## 4. Technical requirements
- No hardcoded UI strings. Use the standard i18n library of the existing framework.
- One resource file per locale, with descriptive keys such as `contacts.form.save`.
- Use named placeholders and locale-aware plural rules. Never build sentences by joining fragments.
- Missing keys fall back to English, are logged, and never show the raw key to users.
- Format dates, times and numbers by locale. Keep stored values unchanged and locale-neutral.
- Keep each record's currency. Only its display format changes.
- Show times in the user's time zone, which is independent of language.
- Use UTF-8 end to end, including database, search, CSV export, PDF and email.
- Set the `lang` attribute on the `<html>` element.
- Load only the active language where practical.
- Handle Japanese input method (IME) composition: Enter must not submit while composing.

## 5. Layout and visual design
Test viewports: mobile 360 and 390 px, tablet 768 and 1024 px, desktop 1366 and 1920 px.

- Keep the existing theme, spacing and component styles in all languages.
- Use flexible widths. Allow for Spanish text about 30% longer than English, more for short labels.
- Provide a Japanese font fallback (for example `"Noto Sans JP", "Hiragino Sans", "Yu Gothic", "Meiryo", sans-serif`) and a comfortable line height.
- Labels may wrap. Truncate only secondary content, and make the full text reachable by touch and keyboard.
- No overlapping, clipped text or unintended horizontal page scrolling. Wide tables scroll inside their own container.
- Touch targets are at least 44 × 44 px.
- No text embedded in images.

## 6. Quality requirements
- Accessibility: WCAG 2.2 AA; the selector works with keyboard and screen reader.
- Performance: switching completes within 1 second on a typical broadband connection.
- Security: escape translated content and interpolated values.
- Compatibility: current and previous major versions of Chrome, Edge, Firefox and Safari, including mobile.

## 7. Acceptance criteria
- [ ] A new user sees the application in English.
- [ ] Selecting Spanish or Japanese updates all in-scope text on every page.
- [ ] The choice persists after refresh, new login and on a second device.
- [ ] Switching on a half-filled form keeps the input.
- [ ] No raw keys or unintended English text in Spanish or Japanese.
- [ ] Dates, numbers and currencies display correctly for each locale.
- [ ] All key pages pass visual checks in 3 languages at all 6 viewport widths.
- [ ] CSV, PDF and email output shows Spanish accents and Japanese characters correctly.
- [ ] Existing features pass regression tests.

## 8. Testing
- Automated check that all locale files have the same keys and placeholders.
- Lint rule that blocks new hardcoded UI strings.
- Pseudo-localization to find untranslated and overflowing text.
- Screenshot tests for the language and viewport matrix.
- Review by fluent Spanish and Japanese speakers before release.

## 9. Delivery plan
1. Audit the UI and list all strings and formats.
2. Add the i18n framework and move English text into resource files.
3. Add the selector and preference storage.
4. Add translations and fix layouts.
5. Test, then release behind a feature flag with a rollback option.

## 10. Risks and open questions
- Should emails use the recipient's language? Recommended: yes for CRM users; decide separately for customers.
- Do Japanese users need family-name-first display, honorifics or name reading (furigana) fields?
- Who owns translation updates for future features?

## 11. Instructions for the coding agent
- Inspect the codebase before proposing a design.
- Present a plan and wait for approval before changing code.
- Work in small steps, one module at a time.
- Do not change business logic or stored data beyond the language preference.
- Flag machine-generated translations for human review.
