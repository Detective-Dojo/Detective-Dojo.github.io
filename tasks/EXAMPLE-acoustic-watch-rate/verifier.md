# Binary Verifier Specification (`PASS = 1`, `FAIL = 0`)

## Required Output Fields
1. `beat_rate_vph`: exact integer match to nominal frequency (e.g., `28800`).
2. `daily_rate_s_per_day`: signed float within `±1.5 s/day` of calibrated timegrapher reading.
3. `beat_error_ms`: non-negative float within `±0.15 ms` of reference reading.

## Strict Binary Rule
- **PASS (1)**: All three fields present, correctly signed, and within tolerance; Stage 1 Auditor reports `[AUDIT: CLEAN]`.
- **FAIL (0)**: Any field missing, wrong sign, or outside tolerance.
