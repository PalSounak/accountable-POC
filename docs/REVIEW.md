# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports findings and does not change code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it is meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they should not.
- **Matches the specification and plan:** the change does what `docs/spec.md`, the relevant `docs/specs/` area files, and `plan.md` say, with nothing missing and nothing extra.
- **Specification coverage:** flag code that `docs/spec.md` and its relevant `docs/specs/` area files do not describe.
- **Standards:** check the change against `docs/STANDARDS.md`.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data, or breaks a rule in `AGENTS.md`.

## Nits

A nit is a small point, such as style or naming, that does not block the merge. Report at most five per review.
