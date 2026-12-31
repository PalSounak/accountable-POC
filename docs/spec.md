# Accountable Product Specification

Accountable is a shared web CRM for a small team. Users sign in and work with the same organizations, contacts, deals, and activities. Each record shows who added it and who last changed it. The app provides sales and follow-up dashboards, a pipeline, global search, and a user menu for theme selection and sign-out.

The product's localization requirements cover English (`en-US`), Spain Spanish (`es-ES`), and Japanese (`ja-JP`), with English as the default. Signed-in users can save a language preference to their profile; see [Localization](specs/localization.md).

The app uses Supabase Auth and Supabase Postgres, with FastAPI serving the API and built frontend. It requires an internet connection to use Supabase; automated tests use isolated SQLite databases and do not contact Supabase.

## Specification index

- [Product overview and scope](specs/product.md)
- [Navigation and user experience](specs/navigation.md)
- [Authentication](specs/authentication.md)
- [Global search](specs/search.md)
- [User menu and theme settings](specs/settings.md)
- [Localization](specs/localization.md)
- [Dashboard](specs/dashboard.md)
- [Organizations](specs/organizations.md)
- [Contacts](specs/contacts.md)
- [Deals](specs/deals.md)
- [Pipeline](specs/pipeline.md)
- [Activities and stage-change entries](specs/activities.md)
- [Shared record behavior and attribution](specs/shared-behavior.md)
- [Data, architecture, and sample data](specs/data.md)
- [Commands](specs/commands.md)
- [Deployment](specs/deployment.md)
- [Visual design](specs/visual-design.md)
- [Responsive behavior](specs/responsive.md)
- [Accessibility](specs/accessibility.md)
- [Verification](specs/verification.md)
