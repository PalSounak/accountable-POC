## Authentication

Accountable uses Supabase Auth with an email address and password. There is no sign-up page; users are added in the Supabase dashboard. Google sign-in, magic links, and password reset are not included. The sign-in page includes a language selector; see [localization](localization.md).

The browser holds only the Supabase publishable key. The backend checks the Supabase Auth token on every API request using a pooled HTTP client with a bounded timeout, and obtains the user from the verified token, never from request data. Every page shows the sign-in screen while signed out, and every API route refuses unauthenticated requests. Signed-in users have equal access; roles and permissions are not included.

At local startup, the backend loads Supabase settings from the repository-root environment file. Missing Supabase settings outside automated test mode are reported as a configuration error; the app must not silently switch to test sign-in. A saved test session is not accepted when Supabase authentication is active.

End-to-end tests and UI checks authenticate without a real password and do not contact Supabase. CI requires no Supabase secrets.
