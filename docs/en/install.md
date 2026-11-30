# Install
> Download the package, check its signature, install it. It starts in learning mode and denies nothing.

## Requirements

- Ubuntu 22.04 or newer, or Debian 12 or newer, on x86_64 (amd64).
- A kernel with BTF: `ls /sys/kernel/btf/vmlinux` must show the file.
- systemd and root.

Start on a host where a short interruption is acceptable. speculor can deny operations; the [first steps](/docs/first-steps/) make sure it only does so after you have reviewed what it learned.

## Download and check

The release's `SHA256SUMS` is signed with the maintainer's SSH signing key, the one GitHub publishes for the account. Replace the version with the [latest release](https://github.com/ThallesOwnsIt/Speculor/releases/latest):

```sh
v=0.1.0
base=https://github.com/ThallesOwnsIt/Speculor/releases/download/v$v
curl -fL -O $base/speculor_${v}-1_amd64.deb -O $base/SHA256SUMS -O $base/SHA256SUMS.sig
curl -fsS https://api.github.com/users/ThallesOwnsIt/ssh_signing_keys \
  | grep -o '"key": *"[^"]*"' | cut -d'"' -f4 | sed 's/^/speculor-release /' > allowed_signers
ssh-keygen -Y verify -f allowed_signers -I speculor-release -n file -s SHA256SUMS.sig < SHA256SUMS
sha256sum -c SHA256SUMS
```

`ssh-keygen` must print `Good "file" signature for speculor-release`, and `sha256sum` must print `OK`.

## Install

```sh
sudo apt install ./speculor_*_amd64.deb
sudo speculor status
```

Right after install the service is running and **only learns**: `status` shows `mode: learning only`, every kernel check and when it last tested itself, and the health. Continue with the [first steps](/docs/first-steps/).

## Remove

`sudo apt remove speculor` stops the service and detaches everything; what it learned and your policy stay. `sudo apt purge speculor` deletes them too.

## From source

On any systemd host with BTF, from the [repository](https://github.com/ThallesOwnsIt/Speculor): `scripts/install.sh` as your user (it asks sudo for the install); `scripts/install.sh --uninstall` removes it and keeps the policy and what was learned. Building needs the pinned Rust toolchain, clang, libelf, zlib and pkg-config; see [contributing](/docs/contributing/).
