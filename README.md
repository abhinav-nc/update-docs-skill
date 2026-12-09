# update-docs

A Claude Code skill. Type `/update-docs` and it brings a project's living documentation up to date after changes merge: a textbook in `docs/book/` (ordered by `Contents.md`, readable by a new engineer or an agent with no context), append-only ADR notes, the glossary, and local graphify and archify rebuilds. It opens one docs PR. See `SKILL.md` for the full procedure.

## Install

    git clone <this repo> && cd update-docs-skill && ./install.sh

Needs `git`, `gh`, `node` 20+. The script also installs the two skills it calls, if missing: [graphify](https://pypi.org/project/graphifyy/) (via `uv`) and [archify](https://github.com/tt-a1i/archify) (git clone). A skill cannot declare dependencies, so this script is the only thing that installs them. They are third-party and not bundled here. Without them the skill still runs, minus the diagram and the graph-based module boundaries.

## Use

`/update-docs` (everything since the last run) or `/update-docs since <ref>`. First run proposes the module list and waits for your yes.

`check-book.mjs` is the link checker the skill runs before opening a PR: `node check-book.mjs docs`.
