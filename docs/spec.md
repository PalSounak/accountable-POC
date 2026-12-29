# Accountable Product Specification

## Problem

A small business keeps customer and sales information across spreadsheets, inboxes, and personal knowledge. People cannot quickly see which organizations they deal with, who their contacts are, what is in the sales pipeline, what happened last with a customer, or what needs doing next.

## Product summary

Accountable is a local sales CRM for one person and will grow into a broader business operating system. The MVP is a complete sales CRM for one salesperson running on their own computer. It provides a private, accountless view of organizations, contacts, deals, activities, follow-ups, and pipeline progress.

The app runs locally with no internet connection, external account, or integration. It starts with realistic sample data and stores changes in SQLite.

## Scope

### Included

- Dashboard with sales and follow-up summaries
- Organization, contact, and deal management
- Contact status filtering
- Activity and follow-up timelines
- Drag-and-drop sales pipeline
- Local persistence and sample-data reset
- Light and dark visual modes
- Responsive desktop, tablet, and phone layouts
- Automated unit, integration, and browser tests

### Not included

- Sign-in or user accounts
- Multiple users or remote shared data
- Following the device's dark-mode setting
- Email, calendar, phone, or other integrations
- Currencies other than US dollars
- Reports beyond the dashboard
- Tags or custom fields
- Importing or exporting data
- Configurable pipeline stages
- AI features

## User experience

Accountable uses a fixed sidebar above 900 px and a fixed bottom navigation at 900 px and below. Navigation has five destinations:

1. Dashboard
2. Organizations
3. Contacts
4. Deals
5. Pipeline

The sidebar footer shows "Local CRM" and "Stored on this device". The app includes a theme toggle in the persistent navigation area: the sidebar footer above 900 px and the bottom navigation at 900 px and below. Light mode is the default; the selected mode is remembered locally and reapplied after reload and restart. The app does not follow the device's dark-mode setting.

The app supports light and dark modes across desktop, tablet, and phone widths from 320 px upward without page-level horizontal overflow. Existing layouts remain unchanged apart from their theme colors.

## Dashboard

Dashboard is the landing page and includes:

1. **Won revenue line chart**
   - The most recent 12 browser-local month starts, oldest to newest
   - Won deal value per month
   - `$0` for empty months
   - Total won revenue for the window

2. **Closed deals bar chart**
   - One bar per month for won and lost deals
   - Won and lost counts for the window
   - Months use the same 12-month window as the revenue chart

3. **Pipeline funnel**
   - Open deals in stage order: New, Qualified, Proposal, Negotiation
   - Pipeline value and expected revenue for each stage
   - Funnel width derived from stage pipeline value

4. **Open pipeline summary**
   - Open deal count
   - Total open value
   - Total expected revenue

5. **Recent activity**
   - The latest five events, newest first
   - Activities and deal stage-change entries
   - Links to the related contact or deal

6. **Follow-up tasks**
   - Upcoming: incomplete follow-ups due today through 30 calendar days from today, inclusive
   - Overdue: incomplete follow-ups due before today
   - Completed follow-ups remain in timelines but are excluded
   - Each task links to its contact or deal

All figures use whole US dollars with thousands separators, for example `$125,000`.

Dashboard figures update after CRUD operations, deal-stage changes, follow-up completion, and data reset.

## Organizations

Every organization table has search, sortable column headings, add, edit, delete, and detail actions. The default sort is name ascending.

An organization contains:

- Name
- Website
- Industry
- Notes
- Linked contacts
- Linked deals

The organization detail view shows the organization and its linked contacts and deals. A full URL or domain can be entered for the website and is normalized for display.

Deleting an organization requires confirmation and is blocked if it has linked contacts or deals. The confirmation lists every blocking record. Deletion never silently removes linked records.

## Contacts

The contacts table supports search, sorting, status filtering, add, edit, delete, and detail actions. The default sort is name ascending.

A contact contains:

- Name
- Email
- Phone
- Job title
- Organization
- Status: Lead, Qualified, or Customer

The status filter offers All, Lead, Qualified, and Customer. The contact detail view shows organization context and a newest-first timeline.

Deleting a contact requires confirmation and is blocked if it has activities or is the main contact for a deal. The confirmation lists every blocking record.

## Deals

The deals table supports search, sorting, add, edit, delete, and detail actions.

A deal contains:

- Name
- Organization
- Main contact
- Stage
- Value in whole US dollars
- Close probability
- Expected close date while open
- Actual close date after Won or Lost

The default deal sort is open late deals first, then expected close date ascending, then name ascending as a stable tie-breaker.

A deal is late only when it is open and its expected close date is before today's browser-local date. A deal with today's date is not late.

The detail view shows deal context and a newest-first timeline. The main contact must belong to the selected organization.

Deleting a deal requires confirmation and is blocked if it has linked activities. The confirmation lists the blocking activities.

### Deal stages

| Stage | Usual probability |
|---|---:|
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100% |
| Lost | 0% |

A stage change applies the destination stage's usual probability. A probability set manually is kept until the deal changes stage. New deals start at New with 10% probability.

## Pipeline

The pipeline is a six-column board:

- New
- Qualified
- Proposal
- Negotiation
- Won
- Lost

Each open column shows stage name, deal count, total value, and expected revenue. The Won and Lost columns show count and value. They do not contribute to open-pipeline totals.

Cards show deal name, organization, main contact, value, probability, close date, and a text late label when applicable.

Cards can move between columns and be reordered within a column. Reordering can target any position, not only the beginning or end. Board and column totals update immediately.

Stage moves and explicit card positions persist after refresh and restart. Won and Lost moves update close-date behavior and use their stage probabilities. An explicit move/reorder control provides a keyboard and screen-reader alternative to dragging.

## Activities

An activity has exactly one parent: a contact or a deal.

An activity contains:

- Type: Note, Call, or Email
- Related contact or deal
- Description
- Happened date and time
- Optional follow-up date
- Done state

The form preselects the contact or deal when opened from a detail page. Activities appear in the related timeline, newest first.

Incomplete follow-ups appear in the dashboard as overdue before today or upcoming from today through 30 days forward. Completed follow-ups remain in timelines and leave dashboard task counts. Editing or deleting an activity updates dashboard counts and timelines immediately.

## Stage-change entries

A stage move creates one timeline entry with:

- Title: "Moved to [stage]"
- Detail: "Moved from [old stage] to [new stage]"
- Timestamp

Stage-change entries appear in the deal timeline and dashboard recent activity. They do not create duplicate contact timeline entries.

## Shared record behavior

Forms show required fields, inline validation and duplicate errors, a primary save action, and cancel behavior. Saving closes the form and refreshes the source view. Cancel does not save.

Add and edit forms cover organizations, contacts, deals, and activities. Changing a deal organization clears an incompatible main-contact choice.

Every delete action opens a confirmation dialog that names the record and lists exact blocking records. Blocking records disable or remove the destructive action. No delete operation cascades.

Tables use search and sorting. They may paginate or scroll; no fixed page size is required.

## Data and architecture

- Frontend: React and TypeScript in `frontend/`
- Backend: Python, FastAPI, and SQLAlchemy Core in `backend/`
- Data: local SQLite
- API: JSON over FastAPI
- Frontend/backend communication is local
- Backend code uses SQLAlchemy Core directly, with no ORM layer or raw SQL

The product records local development data separately from test data. Tests use isolated data and do not modify the user's database.

### Core records

**Organization**

- id
- name
- website
- industry
- notes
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
- created_at
- updated_at

An activity must relate to exactly one contact or one deal.

## Sample data

A new database contains:

- 12 organizations across several industries
- 24 contacts across Lead, Qualified, and Customer statuses
- 18 deals across all stages
- About 40 activities

Sample data includes won and lost deals covering the previous 12 months, open late deals, close dates in the next 30 days, overdue and upcoming follow-ups, and completed follow-ups.

## Commands

- `npm run dev` starts the backend and frontend together.
- `npm test` runs backend, frontend, and browser tests.
- `npm run seed` resets the local development database to the sample data.

The reset operation replaces only Accountable's local development or test data. It does not reset data outside the app.

## Visual design

The visual design follows `docs/BRAND.md`.

All colors are centralized as theme tokens. Components and charts do not define separate mode-specific color overrides.

Light mode:

- Page background: `#F0F4F5`
- Cards and panels: white
- Ink: Midnight `#073B4C`
- Primary: Sea Green `#06D6A0`
- Secondary: Marigold `#FFC145`
- Tertiary: Coral `#F78C6B`
- Information: Cerulean `#118AB2`
- Alert: Raspberry `#EF476F`

Dark mode:

- Page background: `#04232E`
- Cards and panels: black
- Ink: Sea Mist `#CDD8DB`
- Brand accents use the same palette, with darkened tones for light surfaces and lightened tones for dark surfaces as needed for text and controls
- Information and alert colors remain distinguishable from surrounding surfaces

Light mode remains visually unchanged apart from the navigation theme toggle. Dark mode applies to every page and section, including charts, dialogs, confirmation messages, forms, tables, timelines, cards, and status indicators. Controls and surfaces do not rely on color alone to communicate state.

Headings and body use Instrument Sans. Accents use Instrument Serif. Numbers and identifiers use JetBrains Mono.

Panels use rounded surfaces and strong spacing without outer or edge-only borders. The interface avoids decorative gradients and never relies on color alone to communicate state.

## Responsive behavior

- Above 900 px: fixed 224 px sidebar and three-column dashboard layout at 1440 px and above
- 901-1439 px: fixed sidebar and two-column dashboard layout
- 900 px and below: fixed bottom navigation and single-column dashboard layout
- Tables, timelines, dialogs, and pipeline layouts remain usable at phone widths
- Charts shrink to panel width
- Long text wraps without expanding the document
- Page-level horizontal overflow is not allowed

## Accessibility

- Navigation, tables, forms, dialogs, and stage controls support keyboard use.
- The theme toggle is keyboard accessible and exposes its current effect.
- Text in dark mode meets the same contrast rules and readability requirements as light mode.
- Icon-only actions have accessible names.
- Tables use semantic headers.
- Visible focus indicators are present.
- Text accompanies color in status and late-deal indicators.
- Charts include visible labels and accessible text summaries.
- Drag-and-drop interactions have keyboard and screen-reader alternatives.

## Verification

The product is complete when:

- The app starts with one command and lands on the dashboard with sample data.
- All record tables search, sort, add, edit, and delete correctly.
- Refresh and restart preserve changes.
- The reset command restores the sample data.
- Linked deletion is blocked with exact blocking records and no silent cascade.
- Contact status filtering and detail timelines work.
- Pipeline stage moves, reordering, probabilities, close dates, and totals persist.
- Browser-local date rules classify late deals and follow-ups correctly.
- Completed follow-ups remain in timelines and leave task counts.
- Dashboard figures derive from current SQLite data.
- The theme toggle changes the app on every page and is remembered across reload and restart.
- A browser test verifies the theme toggle and remembered mode.
- Automated unit and browser tests pass.
