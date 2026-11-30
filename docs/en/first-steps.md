# First steps
> From learning to enforcing on one host, how to read a decision, and what to do when something breaks.

## 1. Let it learn

speculor records which programs, services and users use what it could cut. The candidates for a policy are rewritten every minute in `/var/lib/speculor/learned.toml`.

The longer it learns, the fewer surprises: a week that includes a reboot and an update is the comfortable path. When you cannot wait that long, do all of this in a few hours:

1. Leave it running through the host's normal work.
2. Reboot once (`sudo reboot`): some programs act only at boot.
3. Update and restart what the host serves: `sudo apt update && sudo apt upgrade`, then restart your main services.
4. Run the scheduled jobs now: `systemctl list-timers --all`, then `sudo systemctl start <name>.service` for each one that matters (logrotate, backups, certificate renewal).
5. Exercise your applications: deploys, backups, containers starting.
6. Write the candidates now: `sudo speculor ctl snapshot`.

What a short window cannot see (a monthly job, a rare admin task) shows up later as a denial with a hint. speculor keeps learning while it enforces.

## 2. Choose what stays allowed

First read what learning wrote. The file opens with warnings: what the policy would break, and what a short window may have missed. Then come the cut and the allow rules it proposes:

```sh
sudo less /var/lib/speculor/learned.toml
```

Then choose:

```sh
sudo speculor review
```

It shows what learning saw each program do and what each surface is, with boxes to allow. It writes `/etc/speculor/policy.toml` only after showing what changes (the old file is kept beside it), then reloads the service.

The policy is a plain file too. After editing it by hand: `sudo speculor policy check /etc/speculor/policy.toml`, then `sudo systemctl reload speculor`.

## 3. Rehearse

The package runs the service in rehearsal (`--observe` in `/etc/speculor/speculor.env`): it reports what the policy would deny and denies nothing. Watch it while the host works:

```sh
journalctl -u speculor -f
journalctl -u speculor SPECULOR_VERDICT=AUDIT
```

An `AUDIT` line is a denial that would have happened. If it is legitimate, allow it (section 6) and reload.

## 4. Enforce

Empty the arguments in `/etc/speculor/speculor.env`:

```sh
SPECULOR_ARGS=
```

then `sudo systemctl restart speculor`. `status` now says `mode: enforcing`.

## 5. Reading a decision

```
2026-11-30T12:42:29Z DENY  socket_create AF_ALG (38)  /usr/bin/python3.10 uid 65534 (nobody) pid 2021  [no allow rule]
```

When (UTC), the verdict (`DENY`, `AUDIT`, `ALLOW`), the operation and what it touched, the program, the user, the process, and why. Lines name the surface, never a CVE. The first denial of each program also logs a hint with the command to undo it. Repeats are counted in the kernel and reported once every 10 seconds.

## 6. When something breaks

Find the line: `journalctl -u speculor SPECULOR_VERDICT=DENY`. Then, from the narrowest fix to the broadest:

- **Allow that program.** Add to `/etc/speculor/policy.toml`, then `sudo systemctl reload speculor`:
  ```toml
  [[allow]]
  hook = "socket_create"
  family = 38
  exe = "/usr/lib/iwd/iwd"
  unit = "iwd.service"       # or euid = 0
  ```
  A rule always names who (`unit`, `cgroup` or `euid`), never a path alone: anyone could start that program and inject code into it.
- **User namespaces only:** `sudo speculor ctl relax` stops cutting their creation at once (the operations cut inside them stay cut); `sudo speculor ctl restore` cuts it again.
- **A shield:** `[shields] disabled = ["<id>"]` in the policy, then reload.
- **Back to rehearsal:** `SPECULOR_ARGS=--observe`, then restart.
- **Stop:** `sudo systemctl stop speculor` detaches everything at once.

A policy file that does not parse leaves the current one in force.

## Everyday commands

| Command | What it does |
|---|---|
| `sudo speculor status` | Mode, policy, hooks, decisions, learning, shields |
| `sudo speculor review` | Choose what stays allowed; writes the policy and reloads |
| `sudo systemctl reload speculor` | Apply an edited policy |
| `sudo speculor ctl snapshot` | Write what was learned now |
| `sudo speculor ctl canary` | Make every kernel check test itself now (they also do every 5 minutes) |
| `sudo speculor posture` | What an attacker can reach on this host (read-only) |
| `sudo speculor report` | One file with what is needed to look into a problem; nothing is sent anywhere |
