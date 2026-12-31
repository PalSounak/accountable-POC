# Localization

**Status: Implemented for the current MVP surfaces.** Spanish and Japanese translations are available, with fluent-speaker review still required before release.

Target locales for Accountable's web interface are English (`en-US`), Spain Spanish (`es-ES`) with neutral wording, and Japanese (`ja-JP`) in polite business style. English is the default and fallback. The browser language is not detected automatically.

## Language selection

- The language selector is available on the sign-in page and in the signed-in user menu, at every supported screen size. Each option uses its own name: English, Español, 日本語.
- A user can change language without signing out, losing unsaved form input, navigating away, or losing filters or scroll context.
- A signed-in user's selected language is saved to their profile and follows them across devices. Before sign-in, an explicitly selected language is saved in the browser.
- Preference precedence is saved profile, explicitly selected browser preference, then English.
- The selected locale is reflected in the document's `lang` attribute.

## Translation coverage

All system-generated text shown to users is localized, including login and password-reset pages where available; navigation, forms, tables, dialogs, notifications, validation and API error messages, empty/loading/error states, charts, dashboards, date pickers and third-party components; page titles, image alt text and ARIA labels; and system-defined values such as statuses, stages, priorities, and roles. System emails and generated exports are localized where those features exist.

Admin-defined custom-field labels and picklist options are localized. User-entered content—including customer names, notes, email addresses, and custom-field values—is not translated.

## Text and formatting

- Use the framework's standard i18n library, with one resource file per locale and descriptive keys. Do not add hardcoded UI strings.
- Use named placeholders and locale-aware plural rules; do not construct sentences by concatenating translated fragments.
- Missing translations fall back to English and are logged. Raw translation keys are never shown to users.
- Dates, times, numbers, and currency are formatted for the selected locale. Stored values remain locale-neutral; each record retains its currency, with display format localized. Times use the user's time zone, independent of language.
- Preserve UTF-8 through storage and all relevant search, export, PDF, and email paths.
- Load only the active language where practical. Escape translated content and interpolated values.
- While a Japanese input method editor is composing text, Enter must not submit the form.
- Switching languages completes within one second on a typical broadband connection.
- Support the current and previous major versions of Chrome, Edge, Firefox, and Safari, including mobile.

## Layout and accessibility

Localization preserves Accountable's existing theme, spacing, and component styles. Layouts accommodate Spanish text approximately 30% longer than English (and proportionally more for short labels) and Japanese glyphs using an appropriate font fallback and comfortable line height. Labels may wrap; only secondary content may be truncated, and its full text remains available to touch and keyboard users.

At 360, 390, 768, 1024, 1366, and 1920 px, localized pages have no overlapping or clipped text and no unintended page-level horizontal scrolling. Wide tables scroll within their own containers. Touch targets are at least 44 × 44 px. Images contain no text. The language selector supports keyboard and screen-reader use, and the localized experience meets WCAG 2.2 AA.

The existing brand typography remains in place; Japanese fallback fonts support missing glyphs. See [visual design](visual-design.md), [responsive behavior](responsive.md), and [accessibility](accessibility.md).

## Verification and release

- Automated checks ensure locale resources have matching keys and placeholders; linting blocks new hardcoded UI strings.
- Pseudo-localization and screenshot checks cover the supported languages at all six viewport widths.
- Verify preference persistence after refresh, a new login, and on another device; immediate switching without loss of form state or page context; locale formatting; IME composition; UTF-8 Spanish accents and Japanese characters in CSV, PDF, and email output; fallbacks; and regression behavior.
- Have fluent Spanish and Japanese speakers review translations before release. Mark machine-generated translations for human review.
- Release behind a feature flag with a rollback option.

## Scope dependencies and open decisions

The current product specification excludes password reset, custom fields, import/export, and email integrations. Localization requirements for those surfaces apply if and when those features are introduced; they do not add those features to the product by themselves.

Decisions still needed: whether customer-facing emails should use the customer's language; whether Japanese users need family-name-first display, honorifics, or furigana; and who owns future translation updates.
