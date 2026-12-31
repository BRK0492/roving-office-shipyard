# What this fork changed

Forked from [atlassian-labs/roving-office](https://github.com/atlassian-labs/roving-office)
0.15.7, commit `19e70dc`, in December 2026.

**New**

- The shipyard: hall, tug, work places, tools and workers (`src/shipyard`, `assets/shipyard`,
  `tools/shipyard-models`). It replaces the office rooms, furniture, characters and lighting.
- A fixed crew: teams that are always in the yard and rest when there is nothing to do.
- "Checkup": while a team's helpers check its work, its own worker does the checking.
- `gate/`: a page that can only watch one office, on your computer or as a Cloudflare Worker.
- `tools/setup.mjs`, `tools/deploy.mjs` and `docs/setup.md`.
- Team names for sessions, an endpoint file of your own choice, and far less detail in what
  goes to an office on another computer (`bin/lib/team.cjs`).
- Direct links that carry the passcode behind a `#`.

**Changed**

- The Claude Code plugin is called `roving-office-shipyard`, so it can stand beside the original.
- Phones: the panels are sheets along the bottom, following a worker uses the full width, and the
  help panel lists what a finger does.
- Name tags stack instead of hiding each other, and the list follows every change of status.

**Removed**

- Brand artwork: the Atlassian, Rovo, Jira, Claude and OpenAI marks. Letters replace them.
- The office buildings and surroundings, and the tools and tests for them.
- The documentation site, the published plugin archives and the Fly.io deployment. The
  original documentation is at [therovingoffice.com/docs](https://therovingoffice.com/docs).
