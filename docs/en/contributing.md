# Contributing
> Bugs, fixes, suggestions and features go through GitHub. Security problems go to security@speculor.pro.

- **Bugs:** open an issue in the [speculor repository](https://github.com/ThallesOwnsIt/Speculor/issues/new/choose) with the *Bug report* template. If a cut broke something legitimate, quote the `DENY` line: it names the surface and how to allow it. `sudo speculor report` writes one file with what is needed; read it before attaching it, since it names programs, services and users of the host.
- **Suggestions and features:** an issue with the *Suggestion or feature* template: an idea, a feature you miss, a surface you think should be cut, or something that could work better. Say what you want to do, why, and what you do today instead.
- **Fixes:** a pull request, focused and with tests. For anything larger than a small fix, open an issue first.
- **This website:** open an issue in the speculor repository naming the page.

Issues and pull requests can be written in English or Portuguese.

## License of contributions

speculor is AGPL-3.0-only. Your first pull request asks you to sign the [Contributor License Agreement](https://github.com/ThallesOwnsIt/Speculor/blob/main/CLA.md). In short: you keep your copyright; the maintainer may also license your contribution under commercial terms (for those who want to use speculor in proprietary software without the AGPL's obligations); every contribution stays available to everyone under the AGPL.

## Building and testing

The commands, the BPF lab and the VM labs are in [CONTRIBUTING.md](https://github.com/ThallesOwnsIt/Speculor/blob/main/CONTRIBUTING.md). Before a pull request:

```sh
cargo fmt --all
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked
```

If you touched BPF code, run the lab and the VM labs that cover what you changed. A component is called working only when a test exercises it on a real kernel.
