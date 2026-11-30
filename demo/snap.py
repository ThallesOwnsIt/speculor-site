#!/usr/bin/python3 -I
"""Writes the demo server's status for the API, every 5 seconds. Runs as root.

`speculor status` needs root (its control socket is root-only). This is the only part of the demo that runs as
root, and all it does is run `speculor status --json` and write the result, with the host's facts, to
/run/speculor-demo/status.json (readable by everyone; it holds nothing secret).
"""
import json
import os
import platform
import shutil
import subprocess
import time

OUT = "/run/speculor-demo/status.json"
SPECULOR = next((p for p in ("/usr/sbin/speculor", "/usr/local/sbin/speculor") if os.path.exists(p)), None) or shutil.which("speculor") or "speculor"


def distro():
    try:
        with open("/etc/os-release") as f:
            for line in f:
                if line.startswith("PRETTY_NAME="):
                    return line.split("=", 1)[1].strip().strip('"')
    except OSError:
        pass
    return "Linux"


def once():
    try:
        r = subprocess.run([SPECULOR, "status", "--json"], capture_output=True, text=True, timeout=10)
        status = json.loads(r.stdout) if r.stdout.strip() else {"ok": False, "message": r.stderr.strip()}
    except (subprocess.SubprocessError, ValueError, OSError) as e:
        status = {"ok": False, "message": str(e)}
    doc = {
        "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "host": {"distro": distro(), "kernel": platform.release(), "arch": platform.machine()},
        "status": status,
    }
    tmp = OUT + ".tmp"
    with open(tmp, "w") as f:
        json.dump(doc, f)
    os.chmod(tmp, 0o644)
    os.replace(tmp, OUT)


def main():
    while True:
        once()
        time.sleep(5)


if __name__ == "__main__":
    main()
