# Community Case Proposals (`contributions/`)

This directory accepts **redacted, contamination-safe** case proposals via GitHub Pull Requests.

## Rules

1. One JSON file per proposed case: `contributions/<slug>.json` (see `EXAMPLE_CASE_PROPOSAL.json`).
2. **Do NOT commit** full prompts, raw clue media, or ground-truth answers here!
3. Generate your sealed local archive and redacted proposal JSON at [https://detective-dojo.github.io/submit/](https://detective-dojo.github.io/submit/), then commit only the redacted JSON (which includes your `bundle_sha256` cryptographic commitment).
