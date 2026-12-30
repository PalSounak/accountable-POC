## Data and architecture

- Frontend: React and TypeScript in `frontend/`
- Backend: Python, FastAPI, and SQLAlchemy Core in `backend/`
- Production data: Postgres on Supabase
- Test data: isolated SQLite databases
- API: JSON over FastAPI
- The frontend communicates with the FastAPI backend over the web
- Backend code uses SQLAlchemy Core directly, with no ORM layer or raw SQL

The backend checks the Supabase Auth token on every request and takes the user identity from that verified token. Each organization, contact, deal, and activity records who added it and who last changed it. The browser holds only the Supabase publishable key.
Collection and dashboard endpoints batch related records and counts so query volume does not grow with each returned record.

Tests use isolated SQLite databases and do not contact Supabase or modify the shared database. Supabase starts with sample data. Existing data in a local SQLite database is not migrated.

### Core records

**Organization**

- id
- name
- website
- industry
- notes
- creator identity
- last-editor identity
- created_at
- updated_at

**Contact**

- id
- name
- email
- phone
- job_title
- organization_id
- status
- creator identity
- last-editor identity
- created_at
- updated_at

**Deal**

- id
- name
- organization_id
- main_contact_id
- stage
- value_usd
- probability
- expected_close_date
- actual_close_date
- position
- creator identity
- last-editor identity
- created_at
- updated_at

**Activity**

- id
- type
- contact_id
- deal_id
- description
- happened_at
- follow_up_date
- done
- creator identity
- last-editor identity
- created_at
- updated_at

An activity must relate to exactly one contact or one deal.

## Sample data

A new Supabase database contains:

- 12 organizations across several industries
- 24 contacts across Lead, Qualified, and Customer statuses
- 18 deals across all stages
- About 40 activities

Sample data includes won and lost deals covering the previous 12 months, open late deals, close dates in the next 30 days, overdue and upcoming follow-ups, and completed follow-ups.
