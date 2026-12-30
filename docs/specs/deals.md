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
