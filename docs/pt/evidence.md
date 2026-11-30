# Evidências
> Os arquivos brutos por trás do que este site afirma: o que rodou, onde, e o que saiu.

## CVE-2024-1086, parado pelo corte dentro de user namespaces

O CVE-2024-1086 é um use-after-free no nf_tables, o firewall do kernel, que dá root local ([NVD](https://nvd.nist.gov/vuln/detail/CVE-2024-1086)); a CISA o lista entre as vulnerabilidades exploradas em ataques reais. Um usuário sem privilégio chega ao nf_tables criando um user namespace: uma caixa de areia em que um usuário comum age como root.

### O que rodou

| | |
|---|---|
| Kernel | Linux 6.1.70 (build mainline do Ubuntu), vulnerável; a correção está no 6.1.76 |
| Máquina | Uma VM descartável (virtme-ng e QEMU) no desktop do desenvolvedor, nunca um host real |
| Atacante | Usuário `nobody` (uid 65534), sem privilégio nenhum |
| Exploit | A prova de conceito pública, [Notselwyn/CVE-2024-1086](https://github.com/Notselwyn/CVE-2024-1086), commit `90615e0` |
| speculor | Build de desenvolvimento de 28/11/2026, em primeiro plano com `speculor enforce --policy policy-inside-cut.toml` |
| Política | Criação de user namespaces **aberta**; só o corte dentro deles ligado (`userns_inside = ["netlink-netfilter"]`); nada mais cortado, então uma falha só pode vir desse corte |

### O que saiu

O exploit criou o user namespace, configurou, e parou ao abrir a conexão com o nf_tables: `mnl_socket_open: Operation not permitted`. No mesmo instante o speculor escreveu:

```
2026-11-28T05:03:03Z DENY  socket_create AF_NETLINK/NETLINK_NETFILTER (16/12) inside a user namespace  /tmp/caso-b-exploit uid 65534 (nobody) pid 488  [cut inside user namespaces, no allow rule]
```

Dois dias antes (26/11/2026), com o mesmo exploit e o mesmo kernel:

- sem o speculor, o exploit deu um shell root ao `nobody` (a saída dessa execução não foi guardada em arquivo);
- com a criação de user namespaces cortada, ele parou no primeiro passo: `DENY userns_create /tmp/caso-b-exploit uid 65534 (nobody)`.

### Arquivos

| Arquivo | O que é |
|---|---|
| [speculor-inside-cut.log](/assets/evidence/cve-2024-1086/speculor-inside-cut.log) | A saída do speculor na execução acima, como foi escrita |
| [policy-inside-cut.toml](/assets/evidence/cve-2024-1086/policy-inside-cut.toml) | A política que ele aplicou |
| [exploit-output.txt](/assets/evidence/cve-2024-1086/exploit-output.txt) | As mensagens do exploit, transcritas do terminal na hora (o arquivo diz exatamente o que foi guardado) |
| [speculor-creation-cut.log](/assets/evidence/cve-2024-1086/speculor-creation-cut.log) | A saída do speculor na execução de 26/11, com a criação cortada |
| [policy-creation-cut.toml](/assets/evidence/cve-2024-1086/policy-creation-cut.toml) | A política dessa execução |

```
34676a2971b87fd00304bbdb32f464d10776e5824f8389a01961a124a61ce2c8  speculor-inside-cut.log
25b406e1147b5f559c4a9f1484c987865821c4a66579e306c7cb0d2feb683998  policy-inside-cut.toml
051d60355538cca20cf77de88740a18090ee14e60c8f5ed491caabb1be7914d5  exploit-output.txt
4a98f3daf75330a7c4152059c1754b7387885c2fa6306c3009ffc57516900dfb  speculor-creation-cut.log
0b91a384a952fdf6aab7a8ebe5cb66644e88ef891dad3b2392d89c2bbf6ad21c  policy-creation-cut.toml
```

### Reproduzir

Só numa VM que você possa jogar fora: o exploit foi escrito para desestabilizar o kernel.

1. Uma VM com Linux 6.1.70, ou outro kernel que o exploit suporta antes da correção (5.15.149, 6.1.76, 6.6.15).
2. Compile o exploit a partir do repositório dele.
3. Como root: `speculor enforce --policy policy-inside-cut.toml`.
4. Como usuário sem privilégio, rode o exploit. Ele para no `mnl_socket_open`, e o speculor escreve a linha `DENY`.

Na v0.1.0, o mesmo corte faz parte da política padrão que o aprendizado escreve (`userns_inside`).

## Cada hook, a cada push

O CI do repositório do speculor roda o lab como root no kernel real do runner do GitHub. Na execução do commit `141dbd9` (30/11/2026, kernel 7.0.0-1020-azure), cada hook, nas suas duas implementações, carregou, passou no autoteste, registrou, negou e ficou no seu escopo: 77 checagens passaram, 0 falharam.

- [lab-ubuntu-runner-141dbd9.log](/assets/evidence/ci/lab-ubuntu-runner-141dbd9.log) (SHA-256 `2162e4029252eeba093c7629ea0cb01513940d3be9d06e344ef2f556cab94bdc`)
- [Todas as execuções do CI](https://github.com/ThallesOwnsIt/Speculor/actions/workflows/ci.yml)

## O servidor ao vivo

A [página da demo](/demo/) faz tentativas fixas num servidor Ubuntu real e mostra a resposta do kernel ao lado da linha do speculor.
