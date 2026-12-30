# Security and privacy

PromptDockyard is a static browser app and local CLI. It does not call a model, store API keys, or send prompt text to a server. User input is displayed with text APIs; there is no template code execution, arbitrary regular-expression execution, or remote prompt loading.

## Limits

Browser drafts are unencrypted `localStorage`. Exported files include their contents in plain text. The host sees normal website requests. GitHub Pages sites for the same user share an origin. A person or script with access to that origin or browser profile may access local drafts. Use synthetic material for public bug reports and demos.

Inspect checks are advisory heuristics. They do not establish that a prompt is safe, detect every credential, or prevent prompt injection in another tool. Response checks evaluate text/format rather than factual accuracy. AGENTS.md and CLAUDE.md exports need human review before use.

Imports reject unsupported schema versions, oversized fields, invalid rule types, and dangerous variable keys. Comparison has a line-pair work limit. These controls have local tests; no independent security audit has been performed.

## Reporting a vulnerability

Use the repository's **Security → Report a vulnerability** option if available. If private reporting is unavailable, open an issue asking the maintainer to establish a private reporting channel; do not include exploit details, credentials, or private user text in that request. A response time or bounty is not promised.

## Supported release

Security fixes currently target the latest 1.x release. Service-worker cache names must change when shipping updated cached assets. Users can clear this site's browser storage to remove local drafts and cached files; export important work first.
