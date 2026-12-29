# Community Tasks (`tasks/`)

Each subdirectory under `tasks/` represents **one proposed Detective Dojo benchmark task** submitted via a single Pull Request (`1 PR = 1 Task`).

## Directory Convention

```text
tasks/<track>-<short-slug>/
  task.json      # Required: schema dd-task-pr-v1 metadata + canary + attestations
  README.md      # Required: task overview, clue explanation & frontier failure notes
  verifier.md    # Required: objective binary PASS/FAIL specification
  preview.webp   # Optional: clean, privacy-verified visual thumbnail (≤ 1 MB)
```

See [`EXAMPLE-acoustic-watch-rate/`](./EXAMPLE-acoustic-watch-rate/) for a complete template, or generate a ready-to-submit task folder visually at [https://detective-dojo.github.io/submit/](https://detective-dojo.github.io/submit/).
