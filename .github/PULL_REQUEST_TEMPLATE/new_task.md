---
name: New Native Harbor Task
about: Submit 1 original multimodal reasoning task in native Harbor 1.4 format
title: "[Task] <track>-<slug>: <short description>"
labels: task-submission
---

## Native Harbor Task Summary
- **Folder:** `tasks/<track>-<slug>/`
- **Track:** `transcription` / `sequences` / `spatial` / `reconstruction` / `measurement` / `identification`
- **Difficulty Pillar:** `inversion` / `forensics` / `spatial`
- **Modalities & File Count:** e.g., `video (2 files)`, `audio (1 file)`, `image + audio`
- **Network Policy:** `offline` / `independent-web` / `independent-web-audited`
- **Deliverable:** `text` (`/logs/artifacts/answer.txt`) / `one-image` (`/logs/artifacts/reconstruction.png`) / `one-image-and-text` / `evidence-alternatives`
- **One-sentence public summary:**

## Media Delivery
- [ ] All clue files ≤ 5 MB committed under `tasks/<track>-<slug>/environment/inputs/`, **OR**
- [ ] Large raw media (> 5 MB) staged via Hugging Face Dataset PR (`Detective-Dojo/DD78`) or local sealed `.zip` (`private_bundle_sha256` recorded in `meta.json`)

## Frontier Self-Test
- **Models tested:**
- **Observed failure mode:**

## Mandatory Checklist (Verified by `validate-task-pr.yml`)
- [ ] This PR adds or edits **exactly one** task folder under `tasks/`
- [ ] `task.toml` conforms to Harbor `schema_version = "1.4"` with `verifier.environment_mode = "separate"` and `network_mode = "no-network"`
- [ ] `instruction.md` includes the `/app/inputs/` and `/logs/artifacts/` workspace contract
- [ ] `verifier.md` specifies objective, strict binary `{0, 1}` PASS/FAIL criteria
- [ ] `meta.json` includes `schema: "dd-harbor-task-v1"` and canary `DETECTIVEDOJO-CANARY-DD78-DO-NOT-TRAIN`
- [ ] **Privacy verified:** inspected all media frames/audio for unmasked badges, faces, addresses, IDs, or personal metadata
- [ ] **Original & human-reviewed:** clue media is original/rights-cleared and manually reviewed
