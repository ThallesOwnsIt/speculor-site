# Run it yourself
> Try the cuts in a throwaway VM, with the released package: install, learn, rehearse, enforce, and watch the kernel say no.

You need an **x86_64 VM with Ubuntu 24.04** (or 22.04, or Debian 12) that you can throw away. Any kind works: [Lima](https://lima-vm.io), Multipass, a cloud VM. The package is amd64 only, so on an Apple Silicon Mac the VM has to emulate x86_64, which works but is slow.

With Lima, for example:

```sh
limactl start --name=speculor template://ubuntu-24.04
limactl shell speculor
```

Everything below runs inside the VM.

## 1. The path, before speculor

Before installing anything, open a socket of a family servers rarely use (AF_ALG, the kernel's crypto API), as your normal user:

```sh
python3 -c 'import socket; socket.socket(socket.AF_ALG, socket.SOCK_SEQPACKET); print("opened")'
```

It prints `opened`. Do not run it again until step 4: once speculor is learning, it would count this as something the VM uses and propose an allow rule for it.

## 2. Install (it starts learning)

Download and check the package as in [install](/docs/install/), then:

```sh
sudo apt install ./speculor_*_amd64.deb
sudo speculor status          # mode: learning only; every hook with its tier and self-test
```

## 3. Let it learn for a few minutes, then propose

Leave the VM alone for a couple of minutes (restart a service or two if you like), then write what was learned and use it as the policy:

```sh
sudo speculor ctl snapshot
sudo cp /var/lib/speculor/learned.toml /etc/speculor/policy.toml
sudo speculor policy check /etc/speculor/policy.toml
sudo systemctl reload speculor
```

Read the top of the file: it warns about what the policy would break and what a short window cannot see. `sudo speculor review` is the interactive way to do the same.

## 4. Rehearse

The package runs the service with `--observe`: the policy is applied without denying.

```sh
python3 -c 'import socket; socket.socket(socket.AF_ALG, socket.SOCK_SEQPACKET); print("opened")'
journalctl -u speculor -n 5 --no-pager
```

It still prints `opened`, and the journal has an `AUDIT` line: what would have been denied.

## 5. Enforce

```sh
sudo sed -i 's/^SPECULOR_ARGS=.*/SPECULOR_ARGS=/' /etc/speculor/speculor.env
sudo systemctl restart speculor
python3 -c 'import socket; socket.socket(socket.AF_ALG, socket.SOCK_SEQPACKET); print("opened")'
journalctl -u speculor -n 5 --no-pager
```

Now Python fails with `PermissionError: [Errno 1] Operation not permitted`, and the journal has the `DENY` line, naming the surface, the program and the user. Everything the VM used while learning keeps working:

```sh
curl -sI https://speculor.pro | head -1      # everyday sockets keep working
sudo speculor status                         # mode: enforcing
```

Another cut path to try as your user: an SCTP socket, a transport inside IPv4 that the default policy cuts (`python3 -c 'import socket; socket.socket(socket.AF_INET, socket.SOCK_STREAM, 132)'`).

## 6. Clean up

`sudo systemctl stop speculor` detaches everything at once; `sudo apt purge speculor` removes it. Or delete the VM: `limactl delete -f speculor`.

## Without a VM

The [live demo](/demo/) runs the same attempts on a real server, and the speculor [CI](https://github.com/ThallesOwnsIt/Speculor/actions/workflows/ci.yml) runs every hook's deny test on a real Ubuntu kernel on every push.
