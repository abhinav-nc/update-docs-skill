---
name: update-docs
description: Update a project's living documentation book (docs/book), ADR notes, glossary, graphify and archify after changes merged. Only when the user types /update-docs (optionally "since <ref>"). Never run it on your own.
---

# update-docs

Keeps a project's docs current. The main product is **the book**: a textbook in `docs/book/` that a new engineer, or an agent with zero context, can read front to back. It opens cleanly as an Obsidian vault (open `docs/`), but uses only plain relative markdown links and frontmatter, so it also works on GitHub and for agents.

Read the project's `CLAUDE.md` first for its conventions (worktree rule, commit rule, checks, branch names). Where it disagrees with this file, `CLAUDE.md` wins.

## 0. Setup

1. Work in your own worktree, never the primary checkout (`git worktree add ../<repo>-wt-docs -b docs/update-<date> origin/main`). Check `git branch --show-current` before every commit.
2. Find the range. Read `docs/.last-docs-sync` (JSON: `{ "commit": "<hash>", "modules": [...] }`). If the user gave `since <ref>`, use that instead. No marker means **first run**: range is the whole repo.
3. `git log --first-parent <commit>..origin/main` and the diff list what changed. Merged ticket numbers in the log point at issues and ADRs worth reading.

## 1. Refresh the inputs (local, gitignored, never committed)

Preflight: graphify and archify are separate skills this one calls. Check `~/.claude/skills/graphify` and `~/.claude/skills/archify` exist. If one is missing, tell the user (`./install.sh` in this skill's repo installs both), skip that input, say so in the report, and carry on: the book can still be written from the code, just with less reliable module boundaries and no diagram.

- **graphify**: rebuild or update `graphify-out/` (invoke the `graphify` skill; use its update mode if a graph exists).
- **archify**: regenerate the architecture diagram (invoke the `archify` skill) when architecture-level code changed (new process, module, external service, flow).
- Use the graph for module boundaries and import dependencies. Verify with the real imports; do not write dependencies from memory.
- Note in your final report when each was last rebuilt.

## 2. Modules

- **First run only:** propose the module list (graphify communities checked against folders), show it to the user and wait for confirmation. Save the confirmed list in the marker. Later runs reuse it; a new module needs the user's yes.
- **First run:** write every page, one subagent per module, in parallel.
- **Later runs:** touch only pages whose module appears in the diff, plus pages the diff makes false (a renamed env var mentioned elsewhere). Write "nothing to update" for the rest. Do not rewrite a page that is still true.

## 3. The book

Layout:

```
docs/Home.md                 entry: one-paragraph product summary, Mermaid dependency map, link to Contents
docs/book/Contents.md        THE ORDER: a nested list of links, grouped into parts
docs/book/<slug>.md          pages; unnumbered filenames so inserting never renames anything
docs/book/modules/<slug>.md  module pages (same rules as any page)
```

Parts, in order: **Start here** (what it is and who uses it, glossary, how to run it, a one-page map, "For agents") · **The big picture** (processes, end-to-end request flows) · **Modules** (one page each, dependency order) · **Decisions** (ADR index grouped by topic) · **Operating it** (config and env vars, admin console, evals, go-live) · **Reference** (API, data model, registries).

Inserting a page: create the file, add one line to `Contents.md` at the right place, regenerate nav footers. When a change brings in a topic with no page, propose the page and its place, then add it; list it in the report.

**Reader contract, every page:**
- Opens with one plain sentence on what the page covers.
- "Read first" links to prerequisites (omit only on the first page).
- Explains how it works step by step, with one small worked example taken from the real code. Defines terms on first use, linking to the glossary.
- Links to another page instead of repeating it.
- "Where this lives": file paths and symbol names only, never line numbers.
- Ends with the nav footer, exactly:
  `<!-- nav -->← [Previous title](prev.md) · [Next title](next.md) →<!-- /nav -->` (omit the missing side on the first and last page; links relative to the page). Regenerate all footers from `Contents.md` order every run.
- Plain prose, no filler. Say what is not done or not known instead of guessing; if the code and an ADR disagree, say so on the page.

**Module pages** also carry frontmatter and these sections:

```
---
type: module
depends_on: [other-module]
used_by: [other-module]
adrs: ["0046"]
tags: []
---
```
Purpose · How it works · Public interface · Depends on · Used by · Config and env vars · Data it owns · Tests · Related ADRs · Gotchas. "Depends on" and "Used by" are both written out as links and both regenerated from the real imports every run, so they cannot drift.

## 4. ADRs and glossary

- ADRs are append-only history. Never change a decision or rewrite the reasoning. When a merged change alters the facts, append a dated `## Update <date>` note with a link to the ticket or PR.
- For a genuinely new decision, **draft** the ADR (next number, project's template) and list it in the report for the user to confirm. Do not present a draft as accepted. Use the project's `domain-modeling` skill if it has one.
- Glossary: add new terms, fix stale ones. **First run:** if `GLOSSARY.md` is outside `docs/`, `git mv` it into `docs/` and update every path that mentions it (`CLAUDE.md`, `docs/agents/*`, README).
- `CLAUDE.md`: make sure one line tells agents to read `docs/book/Contents.md` first. Fix commands or architecture lines the diff made wrong.

## 5. Leave alone

`docs/designs/*`, `go-live.md`, `ui-review.md`, `docs/actions/`, `docs/superpowers/`: the book links to them from the right chapter. Do not absorb or rewrite them. `docs/learning.md` is the user's personal log: not part of the book; touch it only if the project's `CLAUDE.md` requires a per-file entry.

## 6. Check, commit, deliver

1. Run `node ~/.claude/skills/update-docs/check-book.mjs docs` from the repo root. Every link must resolve, every page be in `Contents.md`, no orphans, footers matching. **If it fails, fix and rerun; if you cannot, stop and report. Never open the PR on a failing check.**
2. Run the project's own checks if the diff touched anything they cover (docs only: usually none).
3. Update `docs/.last-docs-sync` with the new commit (`origin/main` head at the time of the run) in the same PR. It only takes effect when the PR merges, so a rejected run loses nothing.
4. One commit per file, per the project convention. One PR titled `docs: update book (<date or range>)`. Merge it yourself once checks pass if `CLAUDE.md` says so; otherwise stop at the open PR. Clean up the worktree afterwards.
5. Do not commit `graphify-out/` or `.archify/` (gitignored).

## 7. Report (in chat, brief)

Pages added / edited / unchanged · new pages proposed and where in the contents · ADR notes added · ADRs drafted and waiting for confirmation · glossary changes · graphify and archify last rebuilt · anything skipped or unknown.

## Never

Run without the user typing `/update-docs`. Invent behaviour you did not read in code. Change an ADR's decision. Edit the primary checkout. Open a PR with a failing book check.
