These rules apply to all code merged into this repository.

1. Code
Names must describe intent: getUnpaidInvoices, not getData2.
Functions should do one job and use early returns over deep nesting.
Comments should explain why, not repeat the code.
Formatting and linting must be automated. Don't argue style in reviews.
Existing patterns should be followed before new ones are introduced.
Dead code, commented-out code and debug prints must not be merged.

2. Errors and logging
Errors must not be silently ignored.
Users must not see stack traces or internal details.
Logs should be structured and include a request ID.
Network calls must have timeouts. Retries must be limited and safe to repeat.

3. Testing
New logic must have tests, including failure cases.
Bug fixes must include a test that fails without the fix.
Tests must not depend on execution order or live production services

4. Security
Secrets must never be committed.
All external input must be validated on the server.
Database queries must be parameterized.
Every protected action must check authentication and authorization.
Passwords, tokens and personal data must never be logged.

