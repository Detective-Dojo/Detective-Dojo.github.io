# Detective Dojo · Official Website & Community Task PR Hub

Public website and community task intake repository for **Detective Dojo** (`https://detective-dojo.github.io/`), a real-world multimodal reasoning benchmark spanning 78 cases across six tracks.

- **Website:** https://detective-dojo.github.io/
- **Task PR Studio:** https://detective-dojo.github.io/submit/
- **Official Teaser V8 (EN):** https://detective-dojo.github.io/watch/
- **Hugging Face Org:** https://huggingface.co/Detective-Dojo
- **Hugging Face Space:** https://huggingface.co/spaces/Detective-Dojo/Detective-Dojo

## Highlights

- **Interactive Benchmark Distribution & Capability Matrix** (`#cases`): 6 Tracks × Modality stacked bar breakdown, 3 Frontier Difficulty Pillars (`Hidden-State Inversion`, `Cross-Modal Forensics`, `Spatial & Physical Reconstruction`), Offline/Web & Deliverable splits, and click-to-filter exploration.
- **All-78 Visual & Multi-File Explorer** (`#allCases`): Real compressed source previews with full-duration video & audio playback, bilingual 1-sentence human-readable questions (`EN` / `ZH`), and an interactive **Multi-File Switcher** for all 8 multi-file cases (`#082`, `#128`, `#133`, `#139`, `#140`, `#151`, `#152`, `#155`).
- **GitHub-Native `1 PR = 1 Task` Contributions** (`tasks/`): Inspired by Vision's Last Exam, community contributors open one Pull Request per task folder (`tasks/<track>-<slug>/{task.json, README.md, verifier.md}`), automatically checked by `.github/workflows/validate-task-pr.yml` (`dd-task-pr-v1`, canary string, privacy attestations, and `≤ 5 MB` Git size bounds), with an optional client-side SHA-256 vault for large or embargoed media.
- **Harbor + Two-Stage Trusted Judge Overview** (`#protocol`) & **Data-Driven Leaderboard** (`data/leaderboard.json`, `"published": false` until independent verification clears results).

## Repository Layout

- `index.html`, `style.css`, `site.js` — Bilingual (`EN` / `?lang=zh`) landing page, 72-frame interactive motion study, unscored harbour audiovisual practice case, six tracks + Distribution matrix, 78-case visual explorer & lightbox, V8 trailer modal, and leaderboard loader.
- `submit/index.html`, `submit/submit.js` — **Task PR Studio**: live CI preflight checker, tabbed `task.json` / `README.md` / `verifier.md` / PR description generator, 1-click GitHub PR links, full task folder `.zip` export, and optional local WebCrypto SHA-256 vault.
- `watch/index.html` — Standalone full-page player for `media/detectivedojo_teaser_v8_en.mp4` with 9 chapter jumps.
- `tasks/` — Community task PR directory (`tasks/README.md` + `tasks/EXAMPLE-acoustic-watch-rate/`).
- `TASK_DESIGN.md`, `CONTRIBUTING.md`, `.github/PULL_REQUEST_TEMPLATE/new_task.md`, `.github/workflows/validate-task-pr.yml` — Community contribution guide and automated PR validation.
- `data/cases_index.json` (`dd78-visual-catalog-v3`), `data/leaderboard.json`, `data/submit_config.json`.

## Contributing a New Task (`1 PR = 1 Task`)

1. Read [TASK_DESIGN.md](TASK_DESIGN.md) and [CONTRIBUTING.md](CONTRIBUTING.md), or inspect the reference example in [`tasks/EXAMPLE-acoustic-watch-rate/`](tasks/EXAMPLE-acoustic-watch-rate/).
2. Use the browser-based [Task PR Studio](https://detective-dojo.github.io/submit/) to generate CI-validated `task.json`, `README.md`, and `verifier.md` files (plus an optional local SHA-256 `.zip` if your raw media exceeds 5 MB).
3. Open a Pull Request modifying exactly one folder under `tasks/<track>-<slug>/` titled `[Task] <task-id>: <short description>`.

## Local Preview

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/`, `http://127.0.0.1:8000/?lang=zh`, `http://127.0.0.1:8000/submit/`, and `http://127.0.0.1:8000/watch/`.
