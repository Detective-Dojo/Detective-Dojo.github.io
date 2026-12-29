# Contributing Cases to Detective Dojo

Thank you for helping build **Detective Dojo**, a real-world multimodal reasoning benchmark!

To encourage open community contributions (inspired by **Humanity's Last Exam / Vision Last Exam**) **without contaminating the held-out evaluation benchmark**, we use a **two-part commit-and-reveal PR workflow**:

## Step 1 — Package Your Private Case Locally (`/submit/`)

1. Open **[https://detective-dojo.github.io/submit/](https://detective-dojo.github.io/submit/)**.
2. Fill in your case metadata, attach your clue evidence files (`inputs/`) and optional judge-only reference media (`private_gt/`), and write the prompt, ground truth, and verification rubric.
3. Click **Generate Private Case Bundle (`.zip`)**. Everything runs 100% locally in your browser — nothing is uploaded publicly.
4. Note the **Archive SHA-256** fingerprint printed on screen.

## Step 2 — Open a Public GitHub Pull Request (Redacted Proposal Only)

1. Click **Download Redacted PR Proposal (`.json`)** (or copy the generated JSON) on `/submit/`.
2. Add your redacted JSON file under `contributions/<your-case-slug>.json` and open a Pull Request against `Detective-Dojo/Detective-Dojo.github.io` (`main`).
   - Quick link: [Create a new proposal file & PR on GitHub](https://github.com/Detective-Dojo/Detective-Dojo.github.io/new/main/contributions)
3. **NEVER include** full verbatim prompts, raw evidence files, or ground-truth answers in a public PR or public Issue — include **only** the redacted metadata and your private `.zip` bundle's `bundle_sha256` commitment hash!

## Step 3 — Private Review & Co-Authorship

Once maintainers review your PR proposal for track fit, modality diversity, and verification clarity, we will contact you privately to transfer your sealed `.zip` archive (verified against your PR's `bundle_sha256`), run automated frontier difficulty screening, and complete independent adjudication.

Contributors whose original cases are accepted are credited on release and eligible for **co-authorship** on the benchmark paper.

## Links

- **Official Website**: https://detective-dojo.github.io/
- **Case Submission Studio**: https://detective-dojo.github.io/submit/
- **Hugging Face Organization**: https://huggingface.co/Detective-Dojo
- **Hugging Face Interactive Space**: https://huggingface.co/spaces/Detective-Dojo/Detective-Dojo
