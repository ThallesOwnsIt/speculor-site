# Rode você mesmo
> Teste os cortes numa VM descartável, com o pacote publicado: instalar, aprender, ensaiar, aplicar, e ver o kernel dizer não.

Você precisa de uma **VM x86_64 com Ubuntu 24.04** (ou 22.04, ou Debian 12) que possa jogar fora. Qualquer tipo serve: [Lima](https://lima-vm.io), Multipass, uma VM na nuvem. O pacote é só amd64; num Mac com Apple Silicon a VM precisa emular x86_64, o que funciona, mas é lento.

Com o Lima, por exemplo:

```sh
limactl start --name=speculor template://ubuntu-24.04
limactl shell speculor
```

Tudo a seguir roda dentro da VM.

## 1. O caminho, antes do speculor

Antes de instalar qualquer coisa, abra um socket de uma família que servidores quase nunca usam (AF_ALG, a API de criptografia do kernel), como o seu usuário normal:

```sh
python3 -c 'import socket; socket.socket(socket.AF_ALG, socket.SOCK_SEQPACKET); print("opened")'
```

Ele imprime `opened`. Não rode de novo até o passo 4: com o speculor aprendendo, ele contaria isso como algo que a VM usa e proporia uma regra de permissão para isso.

## 2. Instalar (ele começa aprendendo)

Baixe e confira o pacote como em [instalar](/docs/install/), depois:

```sh
sudo apt install ./speculor_*_amd64.deb
sudo speculor status          # mode: learning only; cada checagem do kernel e o último teste
```

## 3. Deixe aprender alguns minutos, depois proponha

Deixe a VM quieta por uns dois minutos (reinicie um ou dois serviços, se quiser). Depois grave o que foi aprendido e use como política:

```sh
sudo speculor ctl snapshot
sudo cp /var/lib/speculor/learned.toml /etc/speculor/policy.toml
sudo speculor policy check /etc/speculor/policy.toml
sudo systemctl reload speculor
```

Leia o topo do arquivo: ele avisa o que a política quebraria e o que uma janela curta não consegue ver. O `sudo speculor review` é o jeito interativo de fazer o mesmo.

## 4. Ensaiar

O pacote roda o serviço com `--observe`: a política é aplicada sem negar.

```sh
python3 -c 'import socket; socket.socket(socket.AF_ALG, socket.SOCK_SEQPACKET); print("opened")'
journalctl -u speculor -n 5 --no-pager
```

Ele ainda imprime `opened`, e o journal tem uma linha `AUDIT`: o que teria sido negado.

## 5. Aplicar

```sh
sudo sed -i 's/^SPECULOR_ARGS=.*/SPECULOR_ARGS=/' /etc/speculor/speculor.env
sudo systemctl restart speculor
python3 -c 'import socket; socket.socket(socket.AF_ALG, socket.SOCK_SEQPACKET); print("opened")'
journalctl -u speculor -n 5 --no-pager
```

Agora o Python falha com `PermissionError: [Errno 1] Operation not permitted`, e o journal tem a linha `DENY`, com a superfície, o programa e o usuário. Tudo o que a VM usou enquanto aprendia continua funcionando:

```sh
curl -sI https://speculor.pro | head -1      # os sockets do dia a dia continuam funcionando
sudo speculor status                         # mode: enforcing
```

Outro caminho cortado para tentar como o seu usuário: um socket SCTP, um transporte dentro do IPv4 que a política padrão corta (`python3 -c 'import socket; socket.socket(socket.AF_INET, socket.SOCK_STREAM, 132)'`).

## 6. Limpar

`sudo systemctl stop speculor` solta tudo na hora; `sudo apt purge speculor` remove. Ou apague a VM: `limactl delete -f speculor`.

## Sem VM

A [demo ao vivo](/demo/) faz as mesmas tentativas num servidor de verdade, e o [CI](https://github.com/ThallesOwnsIt/Speculor/actions/workflows/ci.yml) do speculor roda o teste de negação de cada hook num kernel Ubuntu real a cada push.
