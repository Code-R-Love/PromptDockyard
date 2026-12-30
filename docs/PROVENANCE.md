# Provenance and evaluation status

Version 1.0.0 was created for Code-R-Love as an original open-source project, with AI-assisted code and content development. The maintainer is responsible for reviewing contributions and released behavior.

- Application code, recipe wording, sample fixtures, icon, and CSS were created for this project.
- Screenshots depict this project's actual browser interface using synthetic sample inputs.
- No extracted provider system prompts, proprietary prompt collections, or third-party prompt texts are redistributed.
- Recipe samples and the JSON answer in the README are hand-written fixtures. They are not model benchmark results.
- Unit and CLI tests verify deterministic software behavior. Browser checks verify visible workflows and layout. Neither establishes that a recipe improves output on a particular model.
- The application makes no model calls. Provider output quality, speed, token usage, and cost have not been measured in this release.
- CI uses GitHub-maintained actions. Badge images in the GitHub README are external; the application itself loads no external scripts or fonts.

If you contribute real evaluation results, include task, exact prompt, model identifier/version, settings, date, input set, raw outputs, scoring method, and limitations. Keep private or licensed data out of the repository.
