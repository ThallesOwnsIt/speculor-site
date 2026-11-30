# Instalar
> Baixe o pacote, confira a assinatura e instale. Ele começa aprendendo e não nega nada.

## Requisitos

- Ubuntu 22.04 ou mais novo, ou Debian 12 ou mais novo, em x86_64 (amd64).
- Um kernel com BTF: `ls /sys/kernel/btf/vmlinux` precisa mostrar o arquivo.
- systemd e root.

Comece num host em que uma interrupção curta seja aceitável. O speculor pode negar operações; os [primeiros passos](/docs/first-steps/) garantem que ele só faça isso depois de você revisar o que ele aprendeu.

## Baixar e conferir

O `SHA256SUMS` do release é assinado com a chave SSH de assinatura do mantenedor, a que o GitHub publica para a conta. Troque a versão pela da [versão mais recente](https://github.com/ThallesOwnsIt/Speculor/releases/latest):

```sh
v=0.1.0
base=https://github.com/ThallesOwnsIt/Speculor/releases/download/v$v
curl -fL -O $base/speculor_${v}-1_amd64.deb -O $base/SHA256SUMS -O $base/SHA256SUMS.sig
curl -fsS https://api.github.com/users/ThallesOwnsIt/ssh_signing_keys \
  | grep -o '"key": *"[^"]*"' | cut -d'"' -f4 | sed 's/^/speculor-release /' > allowed_signers
ssh-keygen -Y verify -f allowed_signers -I speculor-release -n file -s SHA256SUMS.sig < SHA256SUMS
sha256sum -c SHA256SUMS
```

O `ssh-keygen` precisa imprimir `Good "file" signature for speculor-release`, e o `sha256sum`, `OK`.

## Instalar

```sh
sudo apt install ./speculor_*_amd64.deb
sudo speculor status
```

Logo depois da instalação, o serviço está rodando e **só aprende**: o `status` mostra `mode: learning only`, cada checagem do kernel e quando ela se testou pela última vez, e a saúde. Siga para os [primeiros passos](/docs/first-steps/).

## Remover

`sudo apt remove speculor` para o serviço e solta tudo; o que ele aprendeu e a sua política ficam. `sudo apt purge speculor` apaga esses também.

## A partir do código

Em qualquer host com systemd e BTF, a partir do [repositório](https://github.com/ThallesOwnsIt/Speculor): `scripts/install.sh` como o seu usuário (ele pede sudo para instalar); `scripts/install.sh --uninstall` remove e mantém a política e o que foi aprendido. Compilar precisa do toolchain Rust fixado, clang, libelf, zlib e pkg-config; veja [contribuir](/docs/contributing/).
