# Community Native Harbor Tasks (`tasks/`)

Each community Pull Request contributes **exactly one native Harbor `1.4` task folder** under `tasks/<track>-<slug>/`:

```text
tasks/<track>-<slug>/
├── task.toml             # Required: Native Harbor 1.4 config (schema_version = "1.4", separate verifier)
├── instruction.md        # Required: Solver prompt + /app/inputs/ & /logs/artifacts/ contract
├── verifier.md           # Required: Strict binary {0, 1} verification rules and tolerances
├── meta.json             # Required: dd-harbor-task-v1 catalog metadata, canary, & privacy attestations
└── environment/inputs/   # Optional: Small clue files (≤ 5 MB/file in Git; large media goes via HF PR or sealed vault)
```

See [`EXAMPLE-acoustic-watch-rate/`](EXAMPLE-acoustic-watch-rate/) for a complete CI-verified reference, or generate all four files directly in the [Harbor Task Studio](https://detective-dojo.github.io/submit/).
