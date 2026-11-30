# Status
> What works today, and the test behind each part. Pre-alpha.

A part is listed as working only when a test exercises it on a real kernel.

| Part | State | Tested by |
|---|---|---|
| Engine: the kernel checks, attached in either of two ways, each testing itself before it counts | Working | The lab as root on the CI runner's Ubuntu kernel, every push; VM labs on 5.15, 6.1, 6.6, 6.12, 7.3 |
| Learning: who uses what, candidate policy with warnings, across reboots | Working | `vm-learn.sh`: learn → rehearse → enforce; the learned policy denies a byte-identical copy, another user and an unidentifiable program. `vm-persist.sh`: two boots |
| Allow rules: executable identity + service or user, re-resolved after upgrades and restarts | Working | `vm-allowlist.sh`, `vm-identity.sh`: ext4 and btrfs subvolumes |
| Default cut: rarely used socket types, SCTP/DCCP, user namespaces (creating them, and what is done inside), mounts inside them, kernel TLS, terminals as network links | Working | `vm-userns.sh`; a live CVE-2024-1086 exploit stopped by the inside cut alone (kernel 6.1.70, VM) |
| Module autoload: request matrix, load integrity, usermode helper | Working | `vm-matrix.sh`, including a planted `modprobe_path` that never runs |
| The service: status, controls, journal fields, every check testing itself every 5 minutes | Working | `vm-daemon.sh`; real systemd on an Ubuntu 24.04 server |
| Continuity: no gap across crash, restart, upgrade | Working | `vm-fdstore.sh`; package upgrades on real systemd |
| `speculor review`: the terminal allowlist | Working | `vm-review.sh`, driven through a terminal on Ubuntu 22.04 and 24.04 |
| Shields: signed feed, class and flaw shields, audit then enforce | Working | `vm-shield.sh`, `shield-sign-e2e.sh` |
| `speculor posture`: host exposure report | Working, read-only | CI on every push |
| `speculor report` | Working | Package tests |
| Package (.deb) | Working | `vm-deb-test.sh` on Ubuntu 22.04, Ubuntu 24.04 and Debian 12 (132 checks) |

The scripts are in the [repository](https://github.com/ThallesOwnsIt/Speculor/tree/main/scripts).
