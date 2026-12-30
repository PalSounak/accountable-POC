## Verification

The product is complete when:

- Signed out, every page shows the sign-in screen and every API route refuses requests.
- Signed in, users can use the product as before against the shared Supabase data.
- Every organization, contact, deal, and activity shows who added it and who last changed it.
- Global search finds an organization, a contact, and a deal by part of a name, regardless of case.
- The user menu remembers the selected theme, and System follows the device's setting.
- All record tables search, sort, add, edit, and delete correctly.
- Refresh and restart preserve changes.
- Linked deletion is blocked with exact blocking records and no silent cascade.
- Contact status filtering and detail timelines work.
- Pipeline stage moves, reordering, probabilities, close dates, and totals persist.
- Browser-local date rules classify late deals and follow-ups correctly.
- Completed follow-ups remain in timelines and leave task counts.
- Dashboard figures derive from current Supabase data.
- `npm run check` passes without contacting Supabase, with or without Supabase settings in the environment file.
- End-to-end tests and UI checks sign in without a real password and require no CI secrets.
- Every unit test, old and new, completes in under one second on the developer's computer.
- The built app runs locally as it does on Render and can sign in against Supabase.
