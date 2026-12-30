# Recipe format

Recipes live in `data/recipes.json`, an array of objects. All included examples are synthetic.

```json
{
  "id":"short-stable-id",
  "title":"A specific task",
  "category":"Writing",
  "description":"One sentence explaining the outcome.",
  "tags":["editing"],
  "prompt":"Edit {{text}}. Return a concise revision. Preserve unknowns.",
  "values":{"text":"A synthetic example."},
  "review":["Are the claims preserved?","Are unknowns still visible?"],
  "rules":[{"type":"max_words","value":100}]
}
```

Variable names start with a letter and use letters, numbers, and underscores. Whitespace inside braces is allowed. Values are literal strings, substituted once; they are never executed and are not recursively rendered. A variable value that itself contains double-brace syntax may be reported as unresolved by Inspect; that heuristic cannot distinguish a literal example from a placeholder.

Every variable needs a non-empty sample value. A rule is one of `contains`, `not_contains`, `json`, or `max_words`. Text checks are case insensitive; JSON parses the entire answer; word limits use whitespace boundaries. Human review questions should cover things these simple checks cannot establish.

The app permits incomplete draft rules, but running tests rejects them. Project exports use `kind: "promptdockyard-project"` and `schemaVersion: 1`, with title, prompt, values, baseline, answer, rules, and history. Unknown fields are dropped on import. A project may contain up to 100 variable entries, 30 rules, 20 snapshots, and 100,000 characters in each text field. Import/export file size is limited to 2 MB.

Prompt and JSON-message exports contain the rendered prompt. Agent-file exports wrap it in a Markdown heading. They do not inspect your repository or transform generic instructions into verified project commands.
