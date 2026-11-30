# Documentation
> What speculor is, how to install it, and how it works.

speculor learns which parts of the kernel a Linux server actually uses, and cuts the rest, live. Each cut is a BPF program on a kernel security hook; there is no reboot and no kernel module.

It runs a cycle of four steps:

1. **Observe.** Installed, it only watches and records who uses what. Nothing is denied.
2. **Propose.** What it saw becomes a candidate policy: the default cut for this host, plus an allow rule for each thing the host uses.
3. **Rehearse.** The policy runs without denying; what it would deny is logged as `AUDIT`.
4. **Apply.** The policy denies. Each `DENY` line names the surface, the program, and how to allow it.

## Where to go

- [Install](/docs/install/): download, check the signature, install.
- [First steps](/docs/first-steps/): from learning to enforcing, and what to do when something breaks.
- [Run it yourself](/docs/run-it-yourself/): try the cuts in a throwaway VM.
- [How it works](/docs/how-it-works/): where it cuts, how each cut tests itself, who an allow rule matches.
- [Architecture](/docs/architecture/): the full design document.
- [Status](/docs/status/): what works today, and the test behind each part.
- [Contributing](/docs/contributing/) · [Security](/docs/security/)

## What it is not

It does not patch the kernel, and it cannot cut a surface the server uses. Nothing can promise protection against every unknown flaw. It shrinks what an attacker can reach. Keep updating your kernel.
