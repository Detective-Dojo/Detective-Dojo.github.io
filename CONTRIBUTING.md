# Contributing to Detective Dojo (`1 PR = 1 Native Harbor Task`)

We welcome community contributions of original, real-world multimodal reasoning tasks packaged directly in **native Harbor task format** (`task.toml` `schema_version = "1.4"`), ready for isolated execution and two-stage trusted verification.

## Why Native Harbor `1 PR = 1 Task`?

Unlike static metadata forms that require manual re-authoring before evaluation, every Detective Dojo PR follows the exact **Harbor `schema_version = "1.4"`** directory contract used by our benchmark runner (`task.toml`, `instruction.md`, `verifier.md`, `meta.json`). Once reviewed and merged, a task can be staged directly into Harbor with zero format conversion.

## How to Submit

1. **Generate or copy the template**
   - Use the browser-based [Harbor Task Studio](https://detective-dojo.github.io/submit/) to generate CI-ready `task.toml`, `instruction.md`, `verifier.md`, and `meta.json` files (plus a ready-to-run folder `.zip`), or copy [`tasks/EXAMPLE-acoustic-watch-rate/`](tasks/EXAMPLE-acoustic-watch-rate/).
2. **Choose media transport by size**
   - **Small clues (`≤ 5 MB/file`):** commit directly under `tasks/<track>-<slug>/environment/inputs/` in your GitHub PR.
   - **Large raw video, 48 kHz audio, 16-bit TIFF, or 3D `.glb` (`> 5 MB`):** open a paired **Hugging Face Dataset PR** on [`Detective-Dojo/DD78`](https://huggingface.co/datasets/Detective-Dojo/DD78) (native Git/Xet large-file tree, no monolithic `.zip` needed), or seal a local `.zip` in the Task Studio and record its `private_bundle_sha256` in `meta.json`.
3. **Open a single-task Pull Request**
   - Title format: `[Task] <track>-<slug>: <short description>`
   - Automated CI (`.github/workflows/validate-task-pr.yml`) validates `task.toml` via Python `tomllib`, checks the Harbor `/app/inputs/` & `/logs/artifacts/` contract in `instruction.md`, verifies `meta.json` schema + canary string + 4 privacy/review attestations, and enforces the `5 MB` Git limit.

## Quality, Privacy & Recognition

- **Objective binary scoring (`{0, 1}`):** `verifier.md` must specify unambiguous tolerances, exact script/unit rules, or required spatial landmarks.
- **Privacy first:** inspect every frame and audio clip before submission—mask badges, faces, license plates, addresses, and personal metadata.
- **Attribution:** merged tasks preserve full Git contributor history and are eligible for release credit and co-authorship consideration.
- **Versioned releases:** the official `DD78-EN02` 78-case benchmark remains frozen for apples-to-apples comparisons; merged community tasks enter upcoming benchmark releases (`v1.1+`).
