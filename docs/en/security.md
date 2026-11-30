# Security
> How to report a vulnerability in speculor, and what happens next.

Email **[security@speculor.pro](mailto:security@speculor.pro)**. Do not open a public issue for it. GitHub's private vulnerability reporting also works ("Report a vulnerability" in the [repository's Security tab](https://github.com/ThallesOwnsIt/Speculor/security)).

Include what you found and what an attacker gains, the steps or a proof of concept, `speculor --version`, the distribution and `uname -r`.

## What counts

- An operation the policy cuts that still succeeds, on a kernel and tier `speculor status` reports as working.
- Making a hook look working when it is not.
- Accepting a feed, shield or root rotation that is not validly signed; rollback; freeze.
- Privilege escalation or policy changes through the daemon, its control socket, its files, or the package scripts.
- An allow rule matching a program it should not.

A flaw in the Linux kernel itself goes to the kernel's security team (security@kernel.org).

## What happens next

We confirm receipt within 3 business days and give a first assessment within 10. We agree on a disclosure date with you; by default the fix and an advisory are published within 90 days of the report, sooner when the fix is ready. You are credited unless you prefer not to be. There is no bug bounty.

The full policy: [SECURITY.md](https://github.com/ThallesOwnsIt/Speculor/blob/main/SECURITY.md).
