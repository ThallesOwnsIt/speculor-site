# Evidence
> The raw files behind the claims on this site: what ran, where, and what came out.

## CVE-2024-1086, stopped by the cut inside user namespaces

CVE-2024-1086 is a use-after-free in nf_tables, the kernel's firewall, that gives local root ([NVD](https://nvd.nist.gov/vuln/detail/CVE-2024-1086)); CISA lists it among known exploited vulnerabilities. An unprivileged user reaches nf_tables by creating a user namespace: a sandbox in which an ordinary user acts as root.

### What ran

| | |
|---|---|
| Kernel | Linux 6.1.70 (Ubuntu mainline build), vulnerable; the fix is in 6.1.76 |
| Machine | A throwaway VM (virtme-ng and QEMU) on the developer's desktop, never a real host |
| Attacker | User `nobody` (uid 65534), with no privileges |
| Exploit | The public proof of concept, [Notselwyn/CVE-2024-1086](https://github.com/Notselwyn/CVE-2024-1086), commit `90615e0` |
| speculor | Development build of 2026-11-28, run in the foreground with `speculor enforce --policy policy-inside-cut.toml` |
| Policy | Creating user namespaces left **open**; only the cut inside them on (`userns_inside = ["netlink-netfilter"]`); nothing else cut, so a failure can only come from that cut |

### What came out

The exploit created its user namespace, set it up, and stopped when it opened its connection to nf_tables: `mnl_socket_open: Operation not permitted`. At the same moment speculor wrote:

```
2026-11-28T05:03:03Z DENY  socket_create AF_NETLINK/NETLINK_NETFILTER (16/12) inside a user namespace  /tmp/caso-b-exploit uid 65534 (nobody) pid 488  [cut inside user namespaces, no allow rule]
```

Two days earlier (2026-11-26), with the same exploit and kernel:

- without speculor, the exploit gave `nobody` a root shell (the output of that run was not kept as a file);
- with the creation of user namespaces cut, it stopped at its first step: `DENY userns_create /tmp/caso-b-exploit uid 65534 (nobody)`.

### Files

| File | What it is |
|---|---|
| [speculor-inside-cut.log](/assets/evidence/cve-2024-1086/speculor-inside-cut.log) | speculor's output for the run above, as written |
| [policy-inside-cut.toml](/assets/evidence/cve-2024-1086/policy-inside-cut.toml) | The policy it enforced |
| [exploit-output.txt](/assets/evidence/cve-2024-1086/exploit-output.txt) | The exploit's messages, transcribed from the terminal at the time (the file says exactly what was kept) |
| [speculor-creation-cut.log](/assets/evidence/cve-2024-1086/speculor-creation-cut.log) | speculor's output for the 2026-11-26 run, creation cut |
| [policy-creation-cut.toml](/assets/evidence/cve-2024-1086/policy-creation-cut.toml) | The policy of that run (comments in Portuguese) |

```
34676a2971b87fd00304bbdb32f464d10776e5824f8389a01961a124a61ce2c8  speculor-inside-cut.log
25b406e1147b5f559c4a9f1484c987865821c4a66579e306c7cb0d2feb683998  policy-inside-cut.toml
051d60355538cca20cf77de88740a18090ee14e60c8f5ed491caabb1be7914d5  exploit-output.txt
4a98f3daf75330a7c4152059c1754b7387885c2fa6306c3009ffc57516900dfb  speculor-creation-cut.log
0b91a384a952fdf6aab7a8ebe5cb66644e88ef891dad3b2392d89c2bbf6ad21c  policy-creation-cut.toml
```

### Reproduce it

Only in a VM you can throw away: the exploit is written to destabilize the kernel.

1. A VM with Linux 6.1.70, or another kernel the exploit supports before its fix (5.15.149, 6.1.76, 6.6.15).
2. Build the exploit from its repository.
3. As root: `speculor enforce --policy policy-inside-cut.toml`.
4. As an unprivileged user, run the exploit. It stops at `mnl_socket_open`, and speculor writes the `DENY` line.

In v0.1.0 the same cut is part of the default policy that learning writes (`userns_inside`).

## Every hook, on every push

The CI of the speculor repository runs the lab as root on the GitHub runner's real kernel. In the run for commit `141dbd9` (2026-11-30, kernel 7.0.0-1020-azure), every hook, in both of its implementations, loaded, passed its self-test, logged, denied and stayed in its scope: 77 checks passed, 0 failed.

- [lab-ubuntu-runner-141dbd9.log](/assets/evidence/ci/lab-ubuntu-runner-141dbd9.log) (SHA-256 `2162e4029252eeba093c7629ea0cb01513940d3be9d06e344ef2f556cab94bdc`)
- [All CI runs](https://github.com/ThallesOwnsIt/Speculor/actions/workflows/ci.yml)

## The live server

The [demo page](/demo/) runs fixed attempts on a real Ubuntu server and shows the kernel's answer next to speculor's line.
