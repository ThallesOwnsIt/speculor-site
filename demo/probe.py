#!/usr/bin/python3 -I
"""One fixed attempt on a cut path, for the live demo. Prints one JSON object.

    probe.py <id>

Runs as the demo's unprivileged user, in a fresh process for every try. It takes no input other than the id,
which must be one of the names below. It reports what the kernel answered; whether speculor wrote a line for
it is for the API to look up in the journal.
"""
import errno
import fcntl
import json
import os
import socket
import struct
import sys

TIOCSETD = 0x5423
N_HDLC = 13
CLONE_NEWUSER = 0x10000000
CLONE_NEWNET = 0x40000000
NETLINK_NETFILTER = 12


def af_alg():
    socket.socket(socket.AF_ALG, socket.SOCK_SEQPACKET).close()


def sctp():
    socket.socket(socket.AF_INET, socket.SOCK_STREAM, 132).close()


def userns_nft():
    # The path of CVE-2024-1086: a new user namespace with its own network, then nf_tables over netlink.
    # Where creating user namespaces stays open, the cut inside them is what stops this.
    try:
        os.unshare(CLONE_NEWUSER | CLONE_NEWNET)
    except OSError as e:
        return {"errno": errno.errorcode.get(e.errno, str(e.errno)), "message": os.strerror(e.errno),
                "step": "creating the user namespace"}
    socket.socket(socket.AF_NETLINK, socket.SOCK_RAW, NETLINK_NETFILTER).close()


def modload():
    # NETLINK_CRYPTO (21) lives in the crypto_user module; when it is not loaded, opening the socket makes the
    # kernel ask for "net-pf-16-proto-21". The socket then fails with EPROTONOSUPPORT, whatever denied the load.
    with open("/proc/modules") as f:
        if any(line.split()[0] == "crypto_user" for line in f):
            return {"skipped": "crypto_user is already loaded here, so no module request would happen"}
    socket.socket(socket.AF_NETLINK, socket.SOCK_RAW, 21).close()


def ldisc():
    master, slave = os.openpty()
    try:
        fcntl.ioctl(slave, TIOCSETD, struct.pack("i", N_HDLC))
    finally:
        os.close(master)
        os.close(slave)


def tcp():
    with socket.create_connection(("127.0.0.1", 8787), timeout=2) as s:
        s.sendall(b"HEAD /api/health HTTP/1.0\r\n\r\n")
        s.recv(64)


PROBES = {"af_alg": af_alg, "sctp": sctp, "userns_nft": userns_nft, "modload": modload, "ldisc": ldisc, "tcp": tcp}


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in PROBES:
        print(json.dumps({"error": "unknown probe"}))
        return 2
    out = {"id": sys.argv[1], "pid": os.getpid(), "errno": None, "message": "ok"}
    try:
        extra = PROBES[sys.argv[1]]()
        if extra:
            out.update(extra)
    except OSError as e:
        out["errno"] = errno.errorcode.get(e.errno, str(e.errno))
        out["message"] = os.strerror(e.errno) if e.errno else str(e)
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    sys.exit(main())
