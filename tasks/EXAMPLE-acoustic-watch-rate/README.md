# Example Task · Mechanical Watch Rate from Contact Mic Audio

> Copy this folder to `tasks/<track>-<short-slug>/` and open a `[Task]` PR!

## Clue Overview
A 48 kHz mono audio recording captures the escapement ticks of a mechanical wristwatch resting dial-up (lift angle `52°`) on a quiet bench. Using the sampling clock as the time base, the solver must extract sub-millisecond impulse onset intervals and compute:
1. Nominal beat rate (`vph`)
2. Signed daily rate error (`s/day`, `+` = fast)
3. Beat error (`ms`, half-cycle asymmetry)

## Why Frontier Models Fail
Pure audio captioning cannot resolve sub-millisecond timing offsets. Solvers must write signal-processing code (envelope detection, peak picking, odd/even interval separation, linear regression over hundreds of beats) inside the Harbor sandbox.

## Ground-Truth Provenance
Recorded simultaneously alongside a calibrated timegrapher reference. Raw WAV and ground-truth values are transferred privately upon PR approval (matching `private_bundle_sha256`).
