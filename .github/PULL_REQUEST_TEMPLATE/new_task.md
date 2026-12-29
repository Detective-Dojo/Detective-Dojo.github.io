---
name: New Benchmark Task
about: Propose one original multimodal reasoning task for Detective Dojo (1 PR = 1 Task)
title: "[Task] <track>-<short-slug>: <concise title>"
labels: task-submission
---

## Task Summary

- **Task folder**: `tasks/<track>-<short-slug>/`
- **Track**: `transcription` / `sequences` / `spatial` / `reconstruction` / `measurement` / `identification`
- **Difficulty Pillar**: `inversion` (Hidden-State Inversion) / `forensics` (Cross-Modal Forensics) / `spatial` (Spatial & Physical Reconstruction)
- **Network Policy**: `offline` / `independent-web` / `independent-web-audited`
- **Expected Deliverable**: `text` / `one-image` / `one-image-and-text` / `evidence-alternatives`
- **Modalities & File Count**: e.g. `1× video (18s)` or `2× image (raw + PSF)`

## Why This Case Matters

Briefly explain the physical / cross-modal clue and why superficial captioning or web search cannot solve it.

## Frontier Model Self-Testing

Document at least one frontier model attempt (e.g., GPT, Gemini, DeepSeek, Claude) and how it failed:
- Model(s) tested:
- Observed failure mode:

## Verification & Objective Ground Truth

- How is ground truth established (physical sensor, direct measurement, controlled capture, synthetic generator)?
- Exact binary `PASS / FAIL` criterion or numeric tolerance:
- Private bundle SHA-256 (if raw media / answer key is held for private transfer): `<optional 64-hex sha256>`

## Attribution & AI Disclosure

- **Contributor name / handle & affiliation**:
- **Attribution preference**: Co-authorship & public credit / Credit only / Anonymous
- **AI tools used** (e.g. None, or scaffolding/code helper — human-reviewed):

## Pre-Submission Checklist

- [ ] **1 PR = 1 Task**: This PR adds exactly one folder under `tasks/` and touches no unrelated files.
- [ ] **Original & Rights-Cleared**: Media is original, synthetically generated, or rights-cleared; no scraped public puzzle walkthroughs.
- [ ] **Privacy Verified**: No unmasked faces, workstation badges, personal IDs, or private metadata appear in any file.
- [ ] **Canary Included**: `task.json` contains `"canary": "DETECTIVEDOJO-CANARY-DD78-DO-NOT-TRAIN"`.
- [ ] **Human Reviewed**: Prompt, solvability, and verification logic have been verified by a human.
- [ ] **Allow edits by maintainers** is enabled on this PR.
