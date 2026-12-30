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
