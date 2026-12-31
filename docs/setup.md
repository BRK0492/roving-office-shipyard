# Set up your own shipyard

Written for Claude Code and for people. It takes about ten minutes. Run every command in
the folder of this repository.

**If you are Claude:** do the steps in order and check each one before the next. Steps marked
**Yours** are for the person: they involve a passcode, an account or a sign-in. Say what to
do, and wait. Never ask for the passcode in the chat, never print
`~/.roving-office/endpoint.json`, and never commit `yard.local.json`.

## 1. Check what is there

```bash
node --version
```

It must be 24 or newer. There is nothing to install for the yard itself.

## 2. Open an office of your own

The office receives what your agents do and passes it on to the yard. This makes one on
therovingoffice.com, the free public server of the original project. No account is needed:

```bash
npm run setup -- --crew "Design, Backend, Tests"
```

Put your own team names there. These teams are always in the yard, also when idle. To change
them later, run the same command with other names.

- The office's address (its keycard) and your teams go into `yard.local.json`.
- The write token goes into `~/.roving-office/endpoint.json`. It exists nowhere else, so keep
  that file. Whoever has it can change your office.
- If this computer already feeds another office, the command stops and tells you.

Rather keep everything on your own computer? Run `npm run serve` in a second terminal, leave
it open, and add `--office http://localhost:8080` to the command above. Such a yard cannot go
online with step 6.

## 3. Yours: choose a passcode

Without a passcode, anyone who has the address can watch. In a terminal of your own:

```bash
npm run setup -- --passcode
```

It asks twice and does not show what you type.

## 4. Connect Claude Code

```bash
npm run connect:claude
```

This installs the plugin from this folder. Sessions that are already open don't notice, so
start new ones. To check it:

```bash
npm run connect:claude:status
```

If it says that `claude` is missing, you have only the desktop app. Then ask Claude to run the
two commands in this step for you: inside a session they find the app's own copy.

### Tell the yard which team a session belongs to

A session with the name of one of your teams moves that team's worker. Any other session gets
a worker of its own while it is active. The name comes from the first of these that exists:

1. the environment variable `ROVING_OFFICE_TEAM`;
2. a file `.roving-office-team` in the project folder, or a folder above it;
3. the file `~/.roving-office/team-name`, for everything on this computer.

For example, in the project of your Design team:

```bash
echo "Design" > .roving-office-team
```

"Design", "design" and "Design Team" are the same team.

## 5. Open the yard

```bash
npm run yard
```

Open the address it prints and type your passcode. Start a Claude Code session with a team
name and ask it something: within a few seconds the worker gets up and goes to work.

## 6. Put it online (optional)

For your phone, or to share it. You need a [Cloudflare](https://dash.cloudflare.com/sign-up)
account; the free plan is enough. **Set the passcode first.**

**Yours:** sign in. Your browser opens and asks you to allow it.

```bash
npx wrangler@4 login
```

Look at what would go online, then do it:

```bash
npm run yard:deploy -- --dry-run
npm run yard:deploy
```

It prints an address ending in `workers.dev`. Your yard is at that address with
`/office/<your keycard>` behind it. The page can only watch: it passes on reading, typing the
passcode and "somebody is watching", for your office alone. Run the command again after every
change. The name in the address is `worker` in `yard.local.json`.

### A link that signs you in

Put `#code=` and your passcode behind the address:

```text
https://<your address>/office/<your keycard>#code=<your passcode>
```

The browser never sends the part after `#` to a server, and the page removes it from the
address bar. The link itself is a key, so keep it to yourself.

## Teams in the cloud

Claude Code sessions in the cloud, or on other computers, can feed the same yard.

1. Install the plugin there:

   ```bash
   claude plugin marketplace add BRK0492/roving-office-shipyard
   claude plugin install roving-office-shipyard@roving-office-shipyard
   ```

2. Give them the office. Put a file with `{"url": "...", "token": "..."}`, the same two values
   as in your `~/.roving-office/endpoint.json`, somewhere only those sessions can read. Set
   `ROVING_OFFICE_ENDPOINT_FILE` to its path. Never put it in a repository.
3. Let the environment reach `therovingoffice.com`.
4. Let every team set its name at the start:

   ```bash
   mkdir -p ~/.roving-office && echo "Design" > ~/.roving-office/team-name
   ```

Without an office to reach, the plugin does nothing.

## Change how it looks

- **Name on the page:** `Shipyard` in [index.html](../index.html).
- **Where things stand:** [src/shipyard/plan.js](../src/shipyard/plan.js).
- **The hall, the tug and the workers:** [tools/shipyard-models](../tools/shipyard-models).
  The sign on the wall is in `yard.js`, the tug in `tug.js`, where you
  can dock another ship. Then run `npm run yard:models`,
  which needs Google Chrome.

## When something is off

| What you see | What to do |
| --- | --- |
| "No office yet" | Do step 2 |
| Your teams rest while a session is busy | Start a new session after step 4, and run `npm run connect:claude:status` |
| A worker without your team's name | The name is missing or spelled differently from the crew |
| "The live office did not answer" | therovingoffice.com is down or out of reach; try again later |
| Teams stay away after a new passcode | Only viewers type it again; the sessions need nothing |

## Remove it

```bash
npm run disconnect:claude
npm run disconnect:remote
```

The second one deletes the write token. If the yard is online, delete the Worker in your
Cloudflare dashboard.
