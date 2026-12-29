# Contributing to Detective Dojo (`1 PR = 1 Task`)

We welcome community contributions of original, real-world multimodal reasoning tasks — inspired by the open GitHub PR workflows of **Vision's Last Exam** and **Humanity's Last Exam**, combined with **Detective Dojo's** Harbor sandbox and two-stage trusted verification.

Accepted high-quality original tasks shipped into upcoming benchmark releases (`v1.1+`) receive **public contributor credit** and are eligible for **paper co-authorship**.

---

## Quick Start (`1 PR = 1 Task`)

1. **Read [TASK_DESIGN.md](./TASK_DESIGN.md)** and check the current **Wanted Directions** (especially **3D geometry / `.glb`**, **sensor & toolpath logs**, **multi-view reconstruction**, and **identification**).
2. **Fork** [`Detective-Dojo/Detective-Dojo.github.io`](https://github.com/Detective-Dojo/Detective-Dojo.github.io) and create one folder under `tasks/`:
   ```text
   tasks/<track>-<short-slug>/
     task.json       # Structured metadata, summary question, verifier rules & canary
     README.md       # Human-readable overview, preview note & frontier model failure log
     verifier.md     # Objective binary PASS/FAIL specification & tolerances
     preview.webp    # Optional clean, privacy-safe preview thumbnail (≤ 1 MB)
   ```
   Copy [`tasks/EXAMPLE-acoustic-watch-rate/`](./tasks/EXAMPLE-acoustic-watch-rate/) as your template, or generate the files visually at **[https://detective-dojo.github.io/submit/](https://detective-dojo.github.io/submit/)**.
3. **Open a Pull Request** targeting `main` using the prefix:
   - `[Task] <task-id>: <short description>` (new benchmark task)
   - `[Fix] <scope>: <short description>` (bug or preview fix)
   - `[Infra] <short description>` (website / tooling improvement)
4. **Automated CI Check**: GitHub Actions (`validate-task-pr.yml`) will automatically verify your `task.json` schema, single-task PR scope, canary string, and file size bounds.

---

## Handling Large Media or Private Ground Truth

- **Open PR lane (Recommended for most tasks)**: Put your `task.json`, `README.md`, `verifier.md`, and a clean, privacy-checked preview image (`≤ 1 MB`) directly in the PR so maintainers and the community can review the idea immediately.
- **Large raw media (`> 5 MB`) or embargoed answer key**: Keep raw videos/audio/ground truth out of Git history! Use **[https://detective-dojo.github.io/submit/](https://detective-dojo.github.io/submit/)** to build a local `.zip` bundle and paste its `bundle_sha256` into `task.json`. Once your PR passes design review, maintainers will arrange private transfer and verify the SHA-256 hash.

---

## PR Checklist & Rules

- **1 PR = 1 Task**: Never bundle multiple unrelated tasks in one Pull Request.
- **Human Review & AI Disclosure**: You may use coding agents to scaffold files or verifier scripts, but the task itself, solvability check, and PR description **must be human-verified**. Disclose any AI tools used in the PR form.
- **Privacy First**: Ensure zero unmasked faces, workstation IDs, badges, or personal information appear in any preview or media file.
- **Allow Maintainer Edits**: Keep *"Allow edits by maintainers"* checked on your PR.
- **Frozen Baselines**: The 78-case `DD78-EN02` baseline remains version-locked; merged community tasks enter the next versioned release (`v1.1`).

---

## Project Ecosystem

- **Official Website & 78-Case Visual Explorer**: https://detective-dojo.github.io/
- **Visual Task PR Builder**: https://detective-dojo.github.io/submit/
- **Hugging Face Organization**: https://huggingface.co/Detective-Dojo
- **Hugging Face Interactive Space**: https://huggingface.co/spaces/Detective-Dojo/Detective-Dojo
