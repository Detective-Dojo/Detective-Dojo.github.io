# Detective Dojo · Official Website

Public GitHub Pages site for **Detective Dojo** (`https://detective-dojo.github.io/`), synchronized with the bilingual editorial design from the Hugging Face Space preview and hosting the official V8 English teaser (`1080p`, fast-start MP4).

## Structure

- `index.html`, `style.css`, `site.js` — Bilingual (EN / `?lang=zh`) landing page, 72-frame interactive motion study, unscored harbour audiovisual practice case, six reasoning tracks, Harbor + two-stage trusted judge method overview, in-page trailer theater modal, and data-driven leaderboard section.
- `watch/index.html` — Standalone full-page player for `media/detectivedojo_teaser_v8_en.mp4` with nine clickable chapter jumps.
- `data/leaderboard.json` — Leaderboard data feed (`"published": false` by default; keeps the public leaderboard in `Coming soon` mode with zero unverified scores until independent verification is complete).
- `fonts/`, `sequence/`, `media/`, `mark.svg`, `grain.svg`, `share.jpg` — Self-hosted static assets and font licenses.

## Local Preview

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/` (or `http://127.0.0.1:8000/?lang=zh` and `http://127.0.0.1:8000/watch/`).

## Publishing Verified Scores

Keep `"published": false` in `data/leaderboard.json` until verified evaluation results are cleared for release. Once cleared, set `"published": true`, `"updated_at": "YYYY-MM-DD"`, and populate `"entries"` with verified aggregate metrics only. No private task data, ground truth, or raw traces belong in this repository.
