# Contributing to PromptDockyard

Bring a concrete problem, a clear example, and a way to tell whether the result helped. Smaller contributions are easier to review.

## Run the project

Use Node.js 20+. No installation step is needed. Run `npm start` for the browser app, `npm test` for core and CLI checks, `npm run check` for recipe validation, and `npm run build` to generate the static site. On Windows, `npm.cmd` works when PowerShell blocks `npm.ps1`.

## Contribute a recipe

1. Check whether an existing recipe already covers the task.
2. Add one object to `data/recipes.json` using the [documented fields](docs/recipe-format.md).
3. Write original text you have permission to license under MIT. Do not contribute copied provider prompts, private conversations, credentials, or personal records.
4. Include realistic, synthetic sample inputs, at least two human review questions, and a useful deterministic response check.
5. If you tested a model, record the exact model/version, date, settings, inputs, raw outputs, and evaluation criteria. Label manual examples and untested proposals plainly. Do not claim provider-wide compatibility from one example.
6. Update documented recipe counts in the README, app, and validator when adding a recipe. Run the checks.

Before opening a PR, explain the task, what changed, and what you verified. Include a failure case when it helps the reviewer. UI changes should include desktop and phone screenshots plus a keyboard check. Keep untrusted content rendered as text and preserve the no-telemetry design.

## Report a bug

Use the issue template. Share the browser/Node version, expected and actual behavior, a minimal synthetic example, and steps to reproduce. Remove private text from exports and screenshots first. Security-sensitive reports belong in the private reporting process in [SECURITY.md](SECURITY.md).

## Review and conduct

Discuss the work, avoid personal attacks, and respect contributors' time and privacy. Contributions are reviewed by the maintainer; acceptance and response times are not guaranteed. By submitting a contribution, you agree to license it under this repository's MIT license.
