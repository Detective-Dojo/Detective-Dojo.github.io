# Detective Dojo · Native Harbor Task Design Guide

Every Detective Dojo task is a self-contained **native Harbor multimodal investigation**: an agent receives raw real-world evidence in `/app/inputs/`, runs any local Python/signal/vision/3D tools inside an isolated sandbox, and delivers an objectively verifiable result to `/logs/artifacts/`.

## 1. Six Reasoning Tracks & Three Difficulty Pillars

| Track (`track`) | Focus | Typical Modalities |
|---|---|---|
| `transcription` | Recover obscured, silent, or out-of-frame text/speech | Video, audio, image |
| `sequences` | Track multi-step physical state transitions & occlusion | Video, audio |
| `spatial` | 3D geometry, localization, kinematics, multi-sensor alignment | Image, 3D `.glb`, toolpath/CSV, audio+image |
| `reconstruction` | Flatten, deconvolve, or reassemble distorted/torn visuals | Image, video |
| `measurement` | Quantitative physical/acoustic/timing estimation with tolerances | Audio, video, image |
| `identification` | Cross-modal recognition without direct labels or sound | Video, audio, image |

Each task also maps to one frontier difficulty pillar (`pillar`):
- **`inversion`** — Hidden-state inversion from indirect partial traces.
- **`forensics`** — Fine-grained cross-modal acoustic, timing, material, or micro-motion analysis.
- **`spatial`** — 3D geometry, optical/refractive recovery, or multi-sensor physical reconstruction.

## 2. Native Harbor Directory Contract (`task.toml` `schema_version = "1.4"`)

```text
tasks/<track>-<slug>/
├── task.toml             # schema_version = "1.4", separate no-network verifier
├── instruction.md        # Solver prompt + Workspace block (/app/inputs/, /logs/artifacts/)
├── verifier.md           # Objective strict binary {0, 1} verification rules
├── meta.json             # dd-harbor-task-v1 catalog metadata + canary + attestations
└── environment/inputs/   # Clue files (≤ 5 MB in Git; > 5 MB via HF Dataset PR or private_bundle_sha256)
```

### Workspace & Deliverable Rules (`instruction.md`)
- **Inputs:** mounted read-only at `/app/inputs/` (never embed ground truth or hints in filenames or EXIF).
- **Text / evidence tasks:** write UTF-8 final response to `/logs/artifacts/answer.txt` (+ optional supporting files in `/logs/artifacts/`).
- **Image reconstruction tasks (`one-image`):** write the single reconstructed image to `/logs/artifacts/reconstruction.png` or `.jpg`.
- **Network isolation:** `environment.network_mode = "no-network"` in `task.toml`; authorized web tasks (`independent-web` / `independent-web-audited`) route strictly through the operator's audited research broker.

## 3. Two-Stage Trusted Verification & Safety Guardrails

1. **Stage 1 (Auditor):** Read-only sandbox audits observable actions, search compliance, and absence of reverse-image or solution lookup.
2. **Stage 2 (Verifier):** Isolated host-side verifier (`verifier.environment_mode = "separate"`, `network_mode = "no-network"`) compares deliverables against ground truth and objective metrics (`CLEAN PASS = 1`, `PARTIAL / FAIL = 0`).
3. **Canary & Privacy:** Every task includes `DETECTIVEDOJO-CANARY-DD78-DO-NOT-TRAIN` and passes frame-by-frame PII/badge/face redaction before submission.
