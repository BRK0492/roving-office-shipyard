# Security

Please do not report a security problem in a public issue. Use **Security > Report a
vulnerability** on this repository's GitHub page. This is a hobby fork without a support
team, so an answer can take a few days. Only `main` gets fixes.

A problem in the original office or on therovingoffice.com goes to
[Atlassian](https://www.atlassian.com/trust/security/report-a-vulnerability).

Good to know:

- Without a passcode, anyone who has an office's address can watch it.
- The write token in `~/.roving-office/endpoint.json` gives full control over your office.
- What the plugin sends is limited by `bin/lib/team.cjs`. If more gets through, please report it.
