# Detective Dojo · Task Design Guide

Detective Dojo evaluates whether frontier multimodal and coding agents can reconstruct hidden facts from real-world physical clues inside an isolated **Harbor** execution sandbox.

Every contributed task must satisfy **four core standards**:

---

## 1. Track Classification (`track`)

Choose the single primary track that best matches the core reasoning challenge:

| Track ID | Track Name | Typical Clue & Output |
|---|---|---|
| `transcription` | Language & transcription | Out-of-view writing/typing, motion blur, mosaic, Braille, cursive, lip-reading → exact text |
| `sequences` | Sequences & events | Sleight-of-hand card tracking, hidden dial/dice state, ATM cycles, spin classification → ordered state/sequence |
| `spatial` | Spatial inference | 3D point clouds (`.glb`), fractured geometry, G-code + IMU matching, acoustic localization, outdoor geolocation → pairing / 3D geometry / coordinates |
| `reconstruction` | Reconstruction | Torn/shredded paper, irregular jigsaws, crumpled prints, lensless PSF deconvolution, holograms → flat image reconstruction |
| `measurement` | Measurement | Watch beat rate, Doppler speed, pouring acoustics, rPPG pulse, vinyl groove audio → numeric estimate with explicit tolerance |
| `identification` | Identification | Silent guitar fretwork, isolated drums, transmitted light, material impact acoustics, multi-source vessel/aircraft ID → canonical identity |

---

## 2. Frontier Difficulty Pillars (`pillar`)

Every task should stress at least one **human-or-AI bottleneck** where superficial captioning fails:

1. **Hidden-State Inversion (`inversion`)**: The target signal is physically occluded, blurred, muted, or indirect (e.g., pen cap trajectory, thumb kinematics, floor light shadows, blurred pixels) and must be inverted mathematically or kinematically.
2. **Cross-Modal Forensics (`forensics`)**: Solvers must fuse subtle cues across modalities or time — acoustic transients, millisecond timing offsets, Doppler shifts, optical rPPG pulses, or sleight-of-hand frame sequences.
3. **Spatial & Physical Reconstruction (`spatial`)**: Solvers must restore precise geometry, spatial adjacency, or 3D structure (jigsaws, crumpled sheets, 3D point clouds, lensless imaging, wave superposition) where *"looks roughly similar"* is NOT enough.

---

## 3. Strict Binary Verifiability (`{0, 1}`)

- Every task is graded **strictly binary (`CLEAN PASS = 1`, `PARTIAL/FAIL = 0`)** by an independent two-stage Trusted Judge (Stage 1 Auditor + Stage 2 Isolated Verifier).
- Provide **objective, zero-ambiguity acceptance rules**:
  - Exact text / ordered sequence / pairing, OR
  - Explicit numeric tolerance (e.g., `±0.5 s/day`, `< 10 m`), OR
  - Verifiable spatial layout & landmark rules for image reconstructions (`PNG`/`JPG` output).
- **Tool-friendly yet hard**: Agents run inside Harbor Docker with Python, OpenCV, FFmpeg, SciPy, Pillow, and Trimesh. Good tasks reward writing real signal-processing, computer-vision, or geometry scripts — not guessing or reverse-image searching.

---

## 4. Originality, Privacy & Anti-Contamination

- **Original or rights-cleared**: Clue media must be newly captured, synthetically generated, or properly licensed — never scraped from public puzzle walkthroughs.
- **Privacy clean**: Scrub any faces, personal IDs, workstation badges, license numbers, or private metadata **before** uploading previews or submitting a PR.
- **Frontier self-testing**: Test your task against at least one frontier model (e.g., GPT, Gemini, DeepSeek, Claude) and document how it failed in your PR.
- **Canary string**: Include `"canary": "DETECTIVEDOJO-CANARY-DD78-DO-NOT-TRAIN"` in every `task.json`.
