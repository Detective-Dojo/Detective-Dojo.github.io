# Verification Specification — `measurement-acoustic-watch-rate`

> **Canary:** `DETECTIVEDOJO-CANARY-DD78-DO-NOT-TRAIN`
> **Scoring:** Strict binary (`CLEAN PASS = 1`, `PARTIAL / FAIL = 0`).

## Expected Deliverable

- **Format:** `text` (`/logs/artifacts/answer.txt`)
- **Expected script / units:** Numeric `(vph, s/day, ms)`
- **Network policy:** `offline` (`no-network` enforced by Harbor)

## Objective PASS / FAIL Criteria

1. Nominal beat rate (`vph`) matches the calibrated timegrapher ground truth exactly (e.g., `28800 vph`).
2. Signed daily rate error (`s/day`) is within `±3.0 s/day` of the calibrated reference with matching sign (`+` fast / `-` slow).
3. Beat error (`ms`) is within `±0.2 ms` of the calibrated reference.
4. Submission contains one unambiguous final tuple with no unranked alternatives.

## Stage 1 & Stage 2 Guardrails

- **Stage 1 (Auditor):** Confirms offline isolation (`no-network`) and inspects observable tool actions for leakage or evasion.
- **Stage 2 (Verifier):** Isolated host-side verifier (`environment_mode = "separate"`) compares `/logs/artifacts/answer.txt` against private timegrapher reference values.
