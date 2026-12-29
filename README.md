# Detective Dojo · Official Website (`detective-dojo.github.io`)

Static website source for **Detective Dojo** (`https://detective-dojo.github.io/`), featuring the interactive 78-case visual & multi-file explorer, benchmark capability distribution matrix, official English teaser V8, and the web entry point to our Agent-First contribution hub.

- **Official Website:** https://detective-dojo.github.io/
- **Main Repository (Agent Skill · `dd-submit` CLI · Community Task PRs):** https://github.com/Detective-Dojo/Detective-Dojo
- **Contribute Hub:** https://detective-dojo.github.io/submit/
- **Official Teaser V8 (EN):** https://detective-dojo.github.io/watch/
- **Hugging Face Dataset (`DD78`):** https://huggingface.co/datasets/Detective-Dojo/DD78

## Contributing a Task

Community task PRs, our cross-agent Skill (`skills/detective-dojo-contribute/SKILL.md`), and the zero-dependency `dd-submit` CLI live in the dedicated main repository **[`Detective-Dojo/Detective-Dojo`](https://github.com/Detective-Dojo/Detective-Dojo)** so cloning and `uvx` stay lightweight without website media assets:

```sh
# Agent Skill (Claude Code · Codex · Antigravity · Cursor)
npx skills add Detective-Dojo/Detective-Dojo

# One-command CLI
uvx --from git+https://github.com/Detective-Dojo/Detective-Dojo dd-submit init ./my_clues --scrub
uvx --from git+https://github.com/Detective-Dojo/Detective-Dojo dd-submit submit ./tasks/<task-id>
```

## Local Website Preview

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```
