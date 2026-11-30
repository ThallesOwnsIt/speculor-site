#!/usr/bin/python3 -I
"""The live demo's API, behind Caddy at https://demo.speculor.pro/api. Python standard library only.

    GET  /api/state       the server's status (written by snap.py) and the demo's recent decision lines
    POST /api/try/<id>    run one fixed attempt (probe.py) and return the kernel's answer and speculor's lines
    GET  /api/health

Runs as the unprivileged `speculor-demo` user, in the systemd-journal group to read speculor's decision lines.
The public feed shows only decisions about this user's attempts: other programs on the host stay private
(only their count is shown, from `speculor status`). Tries open only while speculor enforces: in rehearsal,
learning would record them as things this host uses.
"""
import json
import os
import re
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
STATUS = os.environ.get("SPECULOR_DEMO_STATUS", "/run/speculor-demo/status.json")
PROBES = {"af_alg": "denied", "sctp": "denied", "userns_nft": "denied", "modload": "denied", "ldisc": "denied", "tcp": "allowed"}
HOOKS = {"af_alg": "socket_create", "sctp": "socket_create", "userns_nft": "socket_create", "modload": "kernel_module_request",
         "ldisc": "file_ioctl"}
ORIGINS = {"https://speculor.pro", "https://www.speculor.pro", "http://localhost:8000"}
PER_IP_SECONDS = 10
GLOBAL_PER_MINUTE = 30
SELF_TRY_SECONDS = 300
UID = os.getuid()
LINE = re.compile(r"^\S+Z\s+(DENY|AUDIT|ALLOW)\s+")

lock = threading.Lock()
last_try = {}
recent = []
cache = {"at": 0.0, "body": None}


def iso(us):
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(int(us) / 1e6))


def journal(since_us=None, limit=200):
    """speculor's decision lines about this user's attempts, oldest first."""
    cmd = ["journalctl", "-u", "speculor.service", "-o", "json", "--no-pager", "-n", str(limit), f"SPECULOR_UID={UID}"]
    if since_us:
        cmd += ["--since", f"@{since_us / 1e6:.3f}"]
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=5).stdout
    except subprocess.SubprocessError:
        return []
    lines = []
    for raw in out.splitlines():
        try:
            e = json.loads(raw)
        except ValueError:
            continue
        verdict = e.get("SPECULOR_VERDICT")
        msg = e.get("MESSAGE")
        if not verdict or not isinstance(msg, str):
            continue
        ts = int(e.get("__REALTIME_TIMESTAMP", "0"))
        if since_us and ts < since_us:
            continue
        lines.append({"at": iso(ts), "us": ts, "pid": e.get("SPECULOR_PID"), "hook": e.get("SPECULOR_HOOK", ""), "verdict": verdict,
                      "text": LINE.sub("", msg.splitlines()[0])})
    return lines


def read_status():
    try:
        with open(STATUS) as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def public_status(st):
    keep = ["version", "started", "mode", "policy_loaded", "allow_rules", "cuts", "user_namespace_creation",
            "hooks_off", "decisions", "held_by_systemd", "degraded"]
    out = {k: st.get(k) for k in keep if k in st}
    out["hooks"] = [{k: h.get(k) for k in ("hook", "tier", "working", "last_canary")} for h in st.get("hooks", [])]
    if isinstance(st.get("learning"), dict):
        out["learning"] = {"observations": st["learning"].get("observations")}
    sh = st.get("shields")
    if isinstance(sh, dict):
        out["shields"] = {"feed_version": sh.get("feed_version"),
                          "shields": [{k: s.get(k) for k in ("id", "title", "mode")} for s in sh.get("shields", [])]}
    return out


def state():
    now = time.monotonic()
    with lock:
        if cache["body"] is not None and now - cache["at"] < 3:
            return cache["body"]
    doc = read_status()
    if not doc or not isinstance(doc.get("status"), dict) or doc["status"].get("ok") is False:
        return None
    body = {"at": doc["at"], "host": doc["host"], "status": public_status(doc["status"]),
            "events": [{k: v for k, v in e.items() if k not in ("us", "pid", "hook")} for e in journal(limit=60)]}
    with lock:
        cache.update(at=now, body=body)
    return body


def enforcing():
    doc = read_status()
    return bool(doc and isinstance(doc.get("status"), dict) and doc["status"].get("mode") == "enforcing")


def run_probe(name):
    start_us = int(time.time() * 1e6)
    t0 = time.monotonic()
    try:
        r = subprocess.run([os.path.join(HERE, "probe.py"), name], capture_output=True, text=True, timeout=8)
        res = json.loads(r.stdout)
    except (subprocess.SubprocessError, ValueError) as e:
        return {"error": f"probe failed: {e}"}
    ms = int((time.monotonic() - t0) * 1000)
    lines = []
    deadline = time.monotonic() + (2.5 if PROBES[name] == "denied" else 0)
    while time.monotonic() < deadline:
        lines = [l for l in journal(since_us=start_us - 1_000_000, limit=50) if l["pid"] == str(res.get("pid"))]
        if lines:
            break
        time.sleep(0.25)
    repeat = False
    if not lines and name in HOOKS:
        # Repeats of the same program, user and operation are counted in the kernel and reported once per
        # 10 seconds, so a try right after another one has no line of its own: show the one it repeats.
        prior = [l for l in journal(since_us=start_us - 15_000_000, limit=50) if HOOKS[name] in (l["hook"] or "")]
        if prior:
            lines, repeat = prior[-1:], True
    denied_line = any(l["verdict"] == "DENY" for l in lines)
    res.update({
        "expect": PROBES[name],
        "ms": ms,
        "at": iso(start_us),
        "denied": res.get("errno") in ("EPERM", "EACCES") or denied_line,
        "by_speculor": denied_line,
        "repeat": repeat,
        "audited": any(l["verdict"] == "AUDIT" for l in lines),
        "lines": [{k: v for k, v in l.items() if k not in ("us", "pid", "hook")} for l in lines],
    })
    with lock:
        cache["body"] = None
    return res


def self_tries():
    """Keeps the feed alive: one attempt every few minutes, in turn, while speculor enforces."""
    order = [p for p, want in PROBES.items() if want == "denied"]
    i = 0
    while True:
        time.sleep(SELF_TRY_SECONDS)
        if enforcing():
            run_probe(order[i % len(order)])
            i += 1


class Handler(BaseHTTPRequestHandler):
    server_version = "speculor-demo"
    sys_version = ""

    def log_message(self, fmt, *args):
        pass  # no access log: visitors' addresses are not kept

    def client(self):
        if self.client_address[0] == "127.0.0.1":
            fwd = self.headers.get("X-Forwarded-For", "")
            if fwd:
                return fwd.split(",")[0].strip()
        return self.client_address[0]

    def send(self, code, body, extra=None):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        origin = self.headers.get("Origin", "")
        if origin in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def do_OPTIONS(self):
        self.send(204, {}, {"Access-Control-Allow-Methods": "GET, POST", "Access-Control-Max-Age": "600"})

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        if self.path == "/api/health":
            return self.send(200, {"ok": True})
        if self.path == "/api/state":
            body = state()
            return self.send(200, body) if body else self.send(503, {"error": "speculor status unavailable"})
        self.send(404, {"error": "not found"})

    def do_POST(self):
        m = re.fullmatch(r"/api/try/([a-z_]+)", self.path)
        if not m or m.group(1) not in PROBES:
            return self.send(404, {"error": "not found"})
        if not enforcing():
            return self.send(409, {"error": "not enforcing",
                                   "message": "speculor is not enforcing on this server right now, so tries are off"})
        ip = self.client()
        now = time.monotonic()
        with lock:
            wait = PER_IP_SECONDS - (now - last_try.get(ip, -1e9))
            recent[:] = [t for t in recent if now - t < 60]
            if wait > 0 or len(recent) >= GLOBAL_PER_MINUTE:
                retry = max(1, int(wait + 0.999)) if wait > 0 else 10
                return self.send(429, {"retry_after": retry}, {"Retry-After": str(retry)})
            last_try[ip] = now
            recent.append(now)
            if len(last_try) > 10000:
                last_try.clear()
        res = run_probe(m.group(1))
        self.send(500 if "error" in res else 200, res)


def main():
    threading.Thread(target=self_tries, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", 8787), Handler).serve_forever()


if __name__ == "__main__":
    main()
