# The live demo server

What runs behind https://speculor.pro/demo/: a real Linux server with speculor enforcing, and a small API that lets
a visitor make the server's kernel answer one of a few fixed attempts on cut paths.

| File | What |
|---|---|
| `probe.py` | The attempts, one per id: `af_alg`, `sctp`, `userns_nft`, `modload`, `ldisc` (cut paths) and `tcp` (control). A fresh process per try, as the unprivileged `speculor-demo` user. It takes nothing from the visitor but the id |
| `api.py` | `GET /api/state`, `POST /api/try/<id>`, `GET /api/health` on 127.0.0.1:8787. Standard library only. One try per visitor every 10 s, 30 per minute in all. Tries are off unless speculor enforces: in rehearsal, learning would record them as things this host uses |
| `snap.py` | The only part that runs as root: writes `speculor status --json` and the host's facts every 5 s to `/run/speculor-demo/status.json` |
| `*.service` | The two systemd units. The API's unit has no address-family, namespace or system-call filters on purpose: they would refuse the attempts before speculor sees them |
| `Caddyfile` | `demo.speculor.pro/api/*` → the API, with automatic HTTPS |
| `install.sh` | Installs or updates all of it; `--remove` removes it and leaves speculor alone |

The public feed shows only speculor's lines about the demo user's attempts; other programs on the host stay
private (their count is in the status). No visitor address is logged.

## Set up

On Ubuntu 24.04 (amd64) with speculor installed from the release `.deb`:

```sh
sudo bash install.sh
```

Point `demo.speculor.pro` at the host (A/AAAA records) and open ports 80 and 443. Caddy gets the certificate by
itself. Tries open once speculor enforces (`SPECULOR_ARGS=` in `/etc/speculor/speculor.env`, then
`sudo systemctl restart speculor`).

When reviewing what speculor learned on this host, leave unchecked any rule for `python3` run by the
`speculor-demo` user or in `speculor-demo-api.service`: those are the demo's own attempts.
