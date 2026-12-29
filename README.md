# Detective Dojo · Official Website & Native Harbor Task PR Hub

Public website and community **Native Harbor `1.4`** task contribution hub for **Detective Dojo** (`https://detective-dojo.github.io/`), a real-world multimodal reasoning benchmark spanning 78 cases across six tracks.

- **Website:** https://detective-dojo.github.io/
- **Harbor Task Studio:** https://detective-dojo.github.io/submit/
- **Official Teaser V8 (EN):** https://detective-dojo.github.io/watch/
- **Hugging Face Org:** https://huggingface.co/Detective-Dojo
- **Hugging Face Dataset (`DD78`):** https://huggingface.co/datasets/Detective-Dojo/DD78

## Highlights

- **Master–Detail 78-Case Visual & Multi-File Explorer** (`#cases`): Sticky left 6-track editorial rail + live schematic specimen card alongside the full 78-case visual browser with bilingual 1-sentence questions, full-duration video & audio playback, and interactive **Multi-File Switcher** for all 8 multi-file cases (`#082`, `#128`, `#133`, `#139`, `#140`, `#151`, `#152`, `#155`).
- **Interactive Benchmark Distribution & Capability Matrix** (`#distPanel`): 6 Tracks × 5 Modalities stacked bar chart, Offline/Web/Deliverable/Multi-file splits, 3 Frontier Difficulty Pillars, and click-to-filter integration.
- **Native Harbor `1.4` `1 PR = 1 Task` Contributions** (`tasks/`): Every community PR submits a drop-in Harbor `1.4` task folder (`tasks/<track>-<slug>/{task.toml, instruction.md, verifier.md, meta.json}` + optional `environment/inputs/`), validated automatically by `.github/workflows/validate-task-pr.yml` using Python `tomllib` (checks Harbor `schema_version = "1.4"`, `separate` verifier, `/app/inputs/` & `/logs/artifacts/` contract, canary string, and 4 privacy/review attestations). Large raw media (`> 5 MB`) is supported via **Hugging Face Dataset PRs** or optional client-side SHA-256 vaults.
- **Harbor + Two-Stage Trusted Judge Overview** (`#protocol`) & **Data-Driven Leaderboard** (`data/leaderboard.json`, `"published": false` until independent verification clears results).

## Contributing a Native Harbor Task

1. Read [TASK_DESIGN.md](TASK_DESIGN.md) and [CONTRIBUTING.md](CONTRIBUTING.md), or inspect [`tasks/EXAMPLE-acoustic-watch-rate/`](tasks/EXAMPLE-acoustic-watch-rate/).
2. Open the [Harbor Task Studio](https://detective-dojo.github.io/submit/) to generate CI-validated `task.toml`, `instruction.md`, `verifier.md`, and `meta.json` files (or export a ready-to-run Harbor task folder `.zip`).
3. Submit a single-task PR on GitHub (`≤ 5 MB/file`) or Hugging Face (`> 5 MB` raw video/audio/3D).

## Local Preview

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```
