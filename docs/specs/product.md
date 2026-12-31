## Problem

A small team needs a shared view of its organizations, contacts, deals, activities, and follow-ups. Without a common CRM, information is scattered and people cannot quickly see the sales pipeline, recent customer activity, or what needs doing next.

## Product summary

Accountable is a web-based sales CRM shared by a small team. Users sign in and work on the same organizations, contacts, deals, activities, follow-ups, and pipeline. Records show who added them and who last changed them.

The app uses Supabase Auth and Supabase Postgres. Using the app requires an internet connection. Supabase starts with the sample data; existing local SQLite data is not migrated.

## Scope

### Included

- Dashboard with sales and follow-up summaries
- Organization, contact, and deal management
- Email-and-password sign-in for users provisioned in Supabase
- Shared team data with creator and last-editor attribution
- Global search for organizations, contacts, and deals
- Contact status filtering
- Activity and follow-up timelines
- Drag-and-drop sales pipeline
- Light, dark, and system theme modes
- Localization requirements for English (`en-US`), Spain Spanish (`es-ES`), and Japanese (`ja-JP`); see [localization](localization.md)
- Render web deployment
- Responsive desktop, tablet, and phone layouts
- Automated unit, integration, and browser tests

### Not included

- Roles or permissions; every signed-in user can do everything
- Moving existing data from the local SQLite database to Supabase
- Sign-up, Google sign-in, magic links, or password reset
- Email, calendar, phone, or other integrations
- Currencies other than US dollars
- Reports beyond the dashboard
- Tags or custom fields
- Importing or exporting data
- Configurable pipeline stages
- AI features
