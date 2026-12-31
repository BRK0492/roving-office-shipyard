# Working in this repository

- **Setting up a yard for somebody?** Follow [docs/setup.md](docs/setup.md).
- Never commit or print `yard.local.json`, a passcode, or `~/.roving-office/endpoint.json`.
- Before you finish: `npm ci`, `npm run lint`, `npm test`. For anything visible, also look at
  the page: `node server.cjs`, then open the address it prints.
- The models in `assets/shipyard` are built. Change `tools/shipyard-models` and run
  `npm run yard:models`.
- After changing the lockfile, `.github/workflows/ci.yml` or anything listed in
  `third-party/components.json`, run `node bin/gen-third-party.mjs`.
- After changing `hooks/`, `bin/aop-send.cjs`, `bin/aop-plugin-hook.sh`, `bin/lib/` or
  `bin/mappers/`, raise the version in `package.json`, `.claude-plugin/plugin.json` and
  `.codex-plugin/plugin.json`. Claude Code only fetches a plugin again when its version changed.
- Do not add company names, logos or liveries, on ships either. See [NOTICE](NOTICE).
- Comments in older code may name files of the original project that this fork removed.
