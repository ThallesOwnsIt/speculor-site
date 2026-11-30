# How it works
> The cycle, the hooks and what each cuts, how hooks prove themselves, and who an allow rule matches.

The full design is in the [architecture](/docs/architecture/) document. This page is the short version.

## The cycle

| Step | What happens |
|---|---|
| Observe | The service records which programs, services and users use each surface. Nothing is denied |
| Propose | What was learned becomes a candidate policy: the default cut for this host and allow rules for what it uses |
| Rehearse | The policy runs without denying; what it would deny is logged as `AUDIT` |
| Apply | The policy denies: the call fails with `EPERM` and a `DENY` line says which surface, which program, and how to allow it |

Learning goes on while the policy is applied. A denial never becomes a candidate.

## How a decision is made

A process makes a system call → the kernel reaches the security hook behind it → speculor's BPF program reads the operation and who is asking (executable, user, service) → if the operation is cut and no allow rule matches, the call fails with `EPERM` → the decision becomes one journal line (repeats are counted in the kernel and reported every 10 seconds).

## The hooks in this version

| Hook | What it cuts |
|---|---|
| `socket_create` | Rare and specialized socket families; the SCTP and DCCP transports; firewall and IPsec configuration from inside a user namespace |
| `userns_create` | Creating user namespaces, where the host does not use them |
| `kernel_module_request` | An unprivileged program making the kernel load a module |
| `kernel_read_file` | Loading a module that is not root-owned inside `/lib/modules`, or one a shield blocks |
| `bprm_check_security` | The kernel's usermode helper running a file root does not own |
| `socket_setsockopt` | iptables from inside a user namespace; kTLS, ESP over TCP and SMC for programs that do not use them |
| `fs_context_parse_param` | Mounts from inside a user namespace: host-only filesystems, cgroup v1, unused overlay |
| `netlink_send` | Traffic control configuration from inside a user namespace |
| `file_ioctl` | Changing a terminal's line discipline |

Cutting the everyday socket families (unix, IPv4, IPv6, netlink) is outside the scope of this version.

## Hooks prove they work

Each hook has two BPF implementations: **T1**, a BPF LSM program (needs `bpf` in the kernel's active LSM list, which can take one reboot to add), and **T1b**, an `fmod_ret` program on the kernel function behind the same hook (kernel 5.7+ with BTF; no reboot).

Attaching proves nothing: where `bpf` is not active, a T1 program attaches without error and never runs. So after attaching, each hook runs a harmless canary operation and must see its own event before it counts as working, T1 first, then T1b. The self-test repeats every 5 minutes, and `speculor status` shows each hook's tier and last self-test.

On every push, the [CI](https://github.com/ThallesOwnsIt/Speculor/actions/workflows/ci.yml) runs the lab as root on a real Ubuntu kernel: every hook, at every tier, must pass its self-test, audit, deny, and stay in its scope. VM labs repeat this on kernels 5.15, 6.1, 6.6, 6.12 and 7.3.

## Who an allow rule matches

A rule matches **what** runs (the executable's file identity) together with **where** (a systemd unit) or **who** (a user). A rule naming only an executable is refused, because anyone could start that executable and inject code into it. Rules are written with paths and unit names and re-resolved after package upgrades and service restarts; only root-owned files in root-owned directories are accepted.

## Shields

A shield is a signed update of the cuts. Most bring a newer default cut to hosts whose policy predates it; a few cut narrowly for one disclosed flaw until the kernel has the fix. Each arrives in audit and enforces by itself only if nothing outside the allow rules would have been denied.
