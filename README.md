<p align="center"><img src="assets/icon.svg" width="64" height="64" alt="PromptDockyard logo"></p>

<h1 align="center">PromptDockyard</h1>
<p align="center"><strong>Less prompt hoarding. More good work.</strong></p>
<p align="center">An open workshop for reusable AI instructions.<br>Pick a recipe. Give it context. Check what comes back.</p>

<p align="center">
  <a href="https://code-r-love.github.io/PromptDockyard/"><strong>Open the live workbench ↗</strong></a> ·
  <a href="#try-it-in-60-seconds">Quick start</a> ·
  <a href="data/recipes.json">Recipe library</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="https://github.com/Code-R-Love/PromptDockyard/actions/workflows/ci.yml"><img src="https://github.com/Code-R-Love/PromptDockyard/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-52784e" alt="MIT licensed"></a>
  <img src="https://img.shields.io/badge/recipes-24-52784e" alt="24 original recipes">
  <img src="https://img.shields.io/badge/runtime_dependencies-0-52784e" alt="Zero runtime dependencies">
</p>

![PromptDockyard landing page showing the recipe, context, and test workflow](assets/social.jpg)

## Why this exists

A saved prompt is a starting point. Reusing it well takes context, clear instructions, and a way to check the result. PromptDockyard puts that workflow in one small tool.

This is an **original project and prompt library**, with no copied provider system prompts. Every recipe includes sample inputs, human review questions, and suggested response checks. The recipes are starting points, not claims of superior performance on particular models.

| A prompt collection gives you | PromptDockyard adds |
| --- | --- |
| A block of text | Editable templates with named variables and a rendered preview |
| A new version | Saved snapshots and a line-by-line comparison |
| An answer to eyeball | Explicit text and format checks, plus human review questions |
| A copy button | Markdown, text, AGENTS.md, CLAUDE.md, and chat-message JSON exports |
| A page to browse | A browser workbench, an offline cache, and a dependency-free Node CLI |

## Try it in 60 seconds

1. **[Open the workbench](https://code-r-love.github.io/PromptDockyard/).** No account or API key.
2. Pick **Strict JSON extraction** and replace the sample source with your own non-sensitive example.
3. Copy the rendered prompt into your chosen AI tool.
4. Paste the model's response into **Test bench** and run the checks.
5. Inspect the answer yourself. A valid JSON response can still be wrong.

For an immediate browser-only test, paste this illustrative answer into that recipe's Test bench:

```json
{"vendor":"Harbor Stationery","invoice_number":"INV-104","currency":"NZD","total":82.5}
```

Both included checks pass. Remove `INV-104`, or wrap the JSON in Markdown fences, to see a failure. **This example is a hand-written fixture, not output from a model benchmark.**

## The workbench

![Desktop workbench with the recipe library, editable template, and live preview](assets/workbench.jpg)

| Tool | What it does | Boundary |
| --- | --- | --- |
| **Build** | Detects `{{variables}}`, fills a preview, copies and exports | Literal substitution; no prompt execution |
| **Inspect** | Finds unresolved variables, common omissions, selected risky phrases, and a few credential patterns | Heuristics; can miss problems and flag harmless text |
| **Compare** | Shows added, removed, and unchanged lines against a baseline or snapshot | Textual difference, not a performance ranking |
| **Test bench** | Checks contains, excludes, valid JSON, and maximum whitespace-separated words | Does not establish truth, usefulness, safety, or model quality |

Drafts and favorites save to this browser. A project export includes the template, variable values, baseline, response, rules, and up to 20 rendered-text snapshots. Import validates the schema before replacing the current draft. **Export your current project before importing a different one.** Recipe selection and blank-prompt creation preserve the previous rendered prompt in snapshots, but not a full prior workspace.

Use arrow keys, Home, and End to move between tool tabs. Layouts adapt to desktop and phone screens. No external fonts, model SDKs, or analytics scripts are loaded by the app.

## 24 original recipes

| Category | Recipes |
| --- | --- |
| Research | Evidence-first research brief |
| Engineering | Reproducible bug triage · Focused code review · Repository agent instructions · Behavioral test designer · Reversible migration plan |
| Data | Strict JSON extraction · Data quality review · SQL from a known schema · Metric definition contract |
| Operations | Calm incident update · Support reply with boundaries · Operational runbook · Project handover brief |
| Product | Decision memo with tradeoffs · Small, testable feature spec · Unbiased user interview guide |
| Writing | Release notes people can use · Plain-language editor · Meeting notes to accountable actions · Marketing claim audit |
| Learning | Active-recall study coach · Code explanation without guesswork · Find the misconception |

The source of truth is [`data/recipes.json`](data/recipes.json). Recipe links may use `?recipe=bug-triage#workbench`; only a public recipe ID goes in the URL, never your draft. A recipe link loads that recipe and saves your prior rendered prompt as a snapshot.

## Run locally

Requires **Node.js 20 or newer**. There are no packages to install.

```sh
git clone https://github.com/Code-R-Love/PromptDockyard.git
cd PromptDockyard
npm start
```

Open **http://127.0.0.1:4173**. On Windows PowerShell, use `npm.cmd start` if script execution blocks `npm.ps1`. Open through a web server; double-clicking `index.html` does not support module and data loading reliably.

```sh
npm test          # core and real CLI behavior
npm run check    # recipe data validation
npm run build    # generates dist/ for any static host
```

The local development server listens only on `127.0.0.1`. `PORT` can override 4173. `node scripts/serve.mjs dist` serves the built app.

## Command-line tools

Run directly from a checkout. No global install or npm registry package is required.

```sh
node bin/dock.mjs list
node bin/dock.mjs render bug-triage
node bin/dock.mjs render agent-contract --format agents
node bin/dock.mjs render data-extract --vars examples/extraction-inputs.json --format json
node bin/dock.mjs inspect examples/prompt.txt --json
node bin/dock.mjs diff examples/before.txt examples/after.txt
node bin/dock.mjs test examples/answer.json --rules examples/rules.json --json
```

`render` defaults to the recipe's sample inputs. Passing `--vars` replaces those samples; missing variables remain visible and produce exit code 1. Output written by shell redirection follows your shell's encoding settings; use UTF-8 when saving files.

Rule files are JSON arrays:

```json
[
  {"type":"json"},
  {"type":"contains","value":"INV-104"},
  {"type":"not_contains","value":"password"},
  {"type":"max_words","value":100}
]
```

Contains/excludes checks are case insensitive. Valid JSON means the **entire answer** parses, without stripping fences. It does not validate a schema. Word counts use whitespace boundaries, so they are not a language-aware tokenizer. There are no token or cost estimates.

Exit codes: **0** successful command/passing checks; **1** failed response checks or inspection errors; **2** invalid input or execution error. Inspection hints and warnings alone do not fail a command.

## Privacy, storage, and offline use

- The app sends no prompt contents, model requests, telemetry, or analytics. The web host still receives normal page and asset requests.
- Drafts use `localStorage`, without encryption or sync. Browser data can be cleared or blocked. Other users of the same browser profile may access it. Do not rely on it as a backup.
- Downloaded projects and reports contain the text you entered, including responses and snapshots. Review them before sharing.
- After a successful first online load and service-worker activation, the app can reopen from its cache. The status says **Offline ready** once the cache is ready. The first load needs a network connection unless you serve the checkout locally.
- Browser storage and offline caches belong to an origin. A GitHub Pages project can share its origin with other projects under the same GitHub user; use a separate local browser profile or isolated host for sensitive work.
- Copying a prompt into another AI service is a separate action governed by that service's policies.

Text fields are rendered as text rather than inserted as HTML. Project imports have type and size validation, including a 2 MB file limit. These are defensive implementation choices, not an independent security audit. See [SECURITY.md](SECURITY.md).

## Project map

```text
index.html / styles.css / app.js   Browser UI
src/core.js                       Shared rendering, validation, diff, and checks
data/recipes.json                 Original recipes and sample material
bin/dock.mjs                      CLI
scripts/                         Static build, server, recipe validation
test/                            Core and CLI tests
examples/                        Reproducible, hand-written fixtures
.github/workflows/               CI and GitHub Pages deployment
```

## Help make it useful

The most valuable contribution is **a real use case with an observable check**. Start with the [contribution guide](CONTRIBUTING.md), [recipe schema](docs/recipe-format.md), and [roadmap](docs/ROADMAP.md). Good first contributions include clearer examples, accessibility fixes, and documented failure cases.

If this saves you time, a GitHub star helps people discover it. Please share what worked and what failed; there is no claim that a template performs well until someone tests it for a specific task and model.

## License and provenance

[MIT](LICENSE), copyright 2026 Code-R-Love. Code, recipes, and sample fixtures were created for this project. No provider branding implies endorsement. No extracted provider system prompts or third-party prompt collections are included. See [provenance notes](docs/PROVENANCE.md).
