# update-docs

A [Claude Code](https://claude.com/claude-code) skill that keeps a project's documentation alive.

You type `/update-docs`. It reads what has merged since the last run and updates a **textbook for the project**: pages a new engineer, or a coding agent with zero context, can read front to back. It then opens one docs PR for you to review.

Documentation rots because nobody is asked to update it. This turns "update the docs" into one command.

## What you get

```
docs/
  Home.md               entry page: what the project is, dependency map (Mermaid)
  .last-docs-sync       marker: the commit the docs are current to
  book/
    Contents.md         the order of the book: one nested list of links
    <page>.md           unnumbered pages; insert one by adding a line to Contents.md
    modules/<name>.md   one page per module
  adr/                  decisions: append-only notes, drafts for new ones
  GLOSSARY.md
```

- **A book, not a pile of notes.** Parts in reading order: Start here, The big picture, Modules, Decisions, Operating it, Reference. Pages are inserted and edited as the app grows, and nothing is renamed because filenames carry no numbers.
- **Every page follows one contract.** One plain sentence on what it covers, "Read first" links, a step-by-step explanation with a worked example from the real code, "Where this lives" (paths and symbol names, never line numbers), and prev/next links.
- **Module pages carry their connections.** Each lists "Depends on" and "Used by", regenerated from the real imports on every run so they can't drift.
- **Works anywhere.** Plain relative markdown links and frontmatter, so it reads fine on GitHub, for agents, and in Obsidian: open `docs/` as a vault and the graph and backlinks work. Nothing depends on Obsidian.
- **ADRs are history.** The skill never rewrites a decision. When a merge changes the facts it appends a dated "Update" note. A genuinely new decision is drafted and left for you to confirm.
- **Checked before it ships.** `check-book.mjs` verifies that every link resolves, every page is in the contents, no page is orphaned, and the prev/next footers match. A failing check means no PR.

## Install

Needs `git`, [`gh`](https://cli.github.com) (logged in), and Node 20+.

```sh
git clone https://github.com/abhinav-nc/update-docs-skill
cd update-docs-skill
./install.sh
```

The script copies the skill to `~/.claude/skills/update-docs` and installs the two skills it calls, if they are missing:

| Skill | Role | Installed from |
|---|---|---|
| [graphify](https://pypi.org/project/graphifyy/) | code knowledge graph: module boundaries and imports | `uv tool install graphifyy` (needs [`uv`](https://docs.astral.sh/uv/)) |
| [archify](https://github.com/tt-a1i/archify) | architecture diagrams | git clone into `~/.claude/skills/archify` |

A skill cannot declare dependencies, so this script is the only thing that installs them. They are third-party and not bundled. Without them `/update-docs` still runs, but with no diagram and weaker module boundaries, and it says so in its report. Rerunning `install.sh` is safe: it never overwrites an installed skill.

## Use

```
/update-docs                 everything since the last run
/update-docs since <ref>     everything since a commit, tag or branch
```

It never runs unless you type it.

**First run.** The skill proposes a list of modules (graphify's clusters, checked against your folders) and waits for your yes. Then it writes every page, one subagent per module, and delivers a single docs PR with one commit per file. It also moves `GLOSSARY.md` into `docs/` if it sits elsewhere, and adds one line to `CLAUDE.md` telling agents to read `docs/book/Contents.md` first.

**Later runs.** It touches only pages made stale by what merged, and says "nothing to update" for the rest. The marker `docs/.last-docs-sync` moves forward in the same PR, so a rejected run loses nothing.

**What it reports.** Pages added, edited and unchanged; new pages it proposes and where they sit in the contents; ADR notes added; ADRs drafted and waiting for you; glossary changes; when graphify and archify were last rebuilt.

## What it does and doesn't touch

- Works in its own git worktree, never your checkout, and follows your `CLAUDE.md` conventions (commit and branch rules, checks).
- `graphify-out/` and `.archify/` stay local and gitignored. They are inputs, not deliverables.
- Existing design docs, runbooks and personal logs are linked from the book, not rewritten.

## The link checker on its own

```sh
node ~/.claude/skills/update-docs/check-book.mjs docs
```

Prints each problem and exits non-zero, so it also works in CI.

## Limits

- Tested on a small sample book, not yet across many real projects.
- Dependencies are read from imports, so what the code does at runtime (dynamic imports, services reached over HTTP) needs a human sentence on the page.
- The skill describes what the code does. It cannot know why a decision was made unless an ADR or ticket says so, and the page will say "not recorded" instead of guessing.
- archify's install steps were not verified end to end: check it works after install.

## Files

| File | What it is |
|---|---|
| `SKILL.md` | the procedure Claude follows |
| `check-book.mjs` | the link and structure checker |
| `install.sh` | installs the skill and its two helpers |
