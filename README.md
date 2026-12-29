# Detective Dojo · Official Website (`detective-dojo.github.io`)

Static website source for **Detective Dojo** (`https://detective-dojo.github.io/`), featuring the interactive 78-case visual & multi-file explorer, benchmark capability distribution matrix, Case 00 playable demo, official English teaser V8, and the contribution hub.

- **Official Website:** https://detective-dojo.github.io/
- **Main Repository (78 Tasks · `dojo` CLI · Agent Skill · PRs):** https://github.com/Detective-Dojo/Detective-Dojo
- **Contribute Hub:** https://detective-dojo.github.io/submit/
- **Official Teaser V8 (EN):** https://detective-dojo.github.io/watch/
- **Hugging Face Org:** https://huggingface.co/Detective-Dojo

## Quickstart (`dojo` CLI & Agent Skill)

All 78 real task definitions (`tasks/`), the unified `dojo` CLI, and our cross-agent Skill live in **[`Detective-Dojo/Detective-Dojo`](https://github.com/Detective-Dojo/Detective-Dojo)**:

```sh
# Agent Skill (Claude Code · Codex · Antigravity · Cursor)
npx skills add Detective-Dojo/Detective-Dojo

# Unified CLI
uv tool install git+https://github.com/Detective-Dojo/Detective-Dojo
dojo list
dojo new ./my_clues --scrub
dojo submit ./tasks/<task-id>
```

## Local Website Preview

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```
