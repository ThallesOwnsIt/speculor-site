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
| `socket_create` | Socket types servers rarely use (crypto, TIPC, and many more); the SCTP and DCCP protocols; changing firewall or IPsec settings from inside a user namespace |
| `userns_create` | Creating user namespaces, where the host does not use them |
| `kernel_module_request` | A program without privileges making the kernel load a module for it |
| `kernel_read_file` | Loading a kernel module from a file root does not own, outside `/lib/modules`, or one a shield blocks |
| `bprm_check_security` | The kernel starting a helper program (such as modprobe) from a file root does not own |
| `socket_setsockopt` | iptables rules set from inside a user namespace; TLS and other add-ons inside the kernel's TCP, for programs that do not use them |
| `fs_context_parse_param` | Mounting filesystems from inside a user namespace, of kinds the server does not mount that way |
| `netlink_send` | Changing network traffic rules (tc) from inside a user namespace |
| `file_ioctl` | Turning a terminal into a network link (PPP, SLIP, HDLC and others) |

A user namespace is a sandbox in which an ordinary user acts as root; containers use them, and so do many kernel exploits. Cutting the everyday socket types (unix, IPv4, IPv6, netlink) is outside the scope of this version.

## Each check tests itself

A hook is a point where the kernel asks "is this allowed?" before it does something. speculor can attach to each hook in two ways, both with BPF: as a security module program (called T1 in the code; it needs `bpf` in the kernel's list of active security modules, which can take one reboot to add), or on the kernel function behind the same hook (called T1b; no reboot, on kernels 5.7 and newer).

Attaching proves nothing: where `bpf` is not active, a T1 program attaches without error and never runs. So after attaching, speculor makes a harmless call that each check must catch; a check that does not catch it does not count as working, and the other way of attaching is tried. This test repeats every 5 minutes, and `speculor status` shows each check and when it last passed.

On every push, the [CI](https://github.com/ThallesOwnsIt/Speculor/actions/workflows/ci.yml) runs the lab as root on a real Ubuntu kernel: every check, attached both ways, must pass its test, log, deny, and stay in its scope. VM labs repeat this on kernels 5.15, 6.1, 6.6, 6.12 and 7.3.

## Who an allow rule matches

A rule matches **what** runs (the executable's file identity) together with **where** (a systemd unit) or **who** (a user). A rule naming only an executable is refused, because anyone could start that executable and inject code into it. Rules are written with paths and unit names and re-resolved after package upgrades and service restarts; only root-owned files in root-owned directories are accepted.

## Shields

A shield is a signed update of the cuts. Most bring a newer default cut to hosts whose policy predates it; a few cut narrowly for one disclosed flaw until the kernel has the fix. Each arrives in audit and enforces by itself only if nothing outside the allow rules would have been denied.
