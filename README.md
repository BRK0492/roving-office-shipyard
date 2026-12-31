# Agent Shipyard

A shipyard where your coding agents come to work. Every team is a worker in blue overalls:
they weld, paint and measure while the team is busy, and rest on a bench when it is not.

This is a fork of [The Roving Office](https://github.com/atlassian-labs/roving-office) by
Atlassian Labs. The office became a dry dock with a tug on the blocks; the live connection
to your agents underneath is theirs. It is not made, endorsed or supported by Atlassian.

![The shipyard: a tug on dock blocks in an industrial hall, with workers around it](docs/shipyard.jpg)

> **Disclaimer.** This is a personal hobby project, made with Claude. The tug is modelled after the
> [Damen RSD Tug 2513 Electric](https://www.damen.com/vessels/tugs/electric-tugs/rsd-tug-2513-electric).
> It is not an official Damen product, and it was not commissioned, reviewed or endorsed by Damen.
> The model is based on public sources only: Damen's published dimensions and pictures. The rest is
> measured from those pictures, estimated or assumed. It contains no confidential information from
> Damen, and it is not a design drawing. The Damen name belongs to Damen; it is used here only to say
> where the tug comes from.

## Look around first

You need [Node.js](https://nodejs.org/) 24 or newer and a browser.

```bash
git clone https://github.com/BRK0492/roving-office-shipyard.git shipyard
cd shipyard
node server.cjs
```

Open the address it prints. Made-up workers walk in after a few seconds. Nothing is
installed and nothing leaves your computer.

## Make it yours, with Claude

Open the folder in [Claude Code](https://code.claude.com/docs) and ask:

> Set up my own shipyard, following docs/setup.md. My teams are Design, Backend and Tests.

Claude does the steps it can and tells you which ones are yours, such as choosing the
passcode. The guide is just as easy to follow by hand: **[docs/setup.md](docs/setup.md)**.

You end up with:

- an office of your own, behind a passcode;
- your teams in the yard, also when they have nothing to do;
- if you like, the yard online on your own free Cloudflare account, so it works on your phone.

## What you see

| In the yard | What it means |
| --- | --- |
| Working at a job, such as welding or drilling | The team is writing or running something |
| At a drawing table or the survey instrument, "Researching" | It is looking something up |
| At the survey instrument, "Checkup" | Helpers the team started are checking its work |
| "Waiting" | It has a question for you |
| On a bench or at the coffee cart | Nothing to do right now |

## What is sent

To an office on another computer, such as therovingoffice.com, the plugin sends the team
name, session ids, the kind of activity (such as writing or searching), the type of helpers,
statuses and times. It does not send prompts, answers, titles, file names, commands, folders or
repositories. The list is in [bin/lib/team.cjs](bin/lib/team.cjs), and a test guards it.

## Licence

[Apache License 2.0](LICENSE), like the original. [NOTICE](NOTICE) says who made what, and
[CHANGES.md](CHANGES.md) what this fork changed. Company logos in the original are not in
this version.
