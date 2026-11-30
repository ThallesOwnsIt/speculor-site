# Primeiros passos
> Do aprendizado à aplicação num host, como ler uma decisão, e o que fazer quando algo quebra.

## 1. Deixe ele aprender

O speculor registra quais programas, serviços e usuários usam o que ele poderia cortar. As candidatas para uma política são reescritas a cada minuto em `/var/lib/speculor/learned.toml`.

Quanto mais tempo ele aprende, menos surpresas: uma semana que inclua um reboot e uma atualização é o caminho confortável. Quando não der para esperar tanto, faça tudo isto em algumas horas:

1. Deixe rodando durante o trabalho normal do host.
2. Reinicie uma vez (`sudo reboot`): alguns programas só agem no boot.
3. Atualize e reinicie o que o host serve: `sudo apt update && sudo apt upgrade`, depois reinicie os serviços principais.
4. Rode as tarefas agendadas agora: `systemctl list-timers --all`, depois `sudo systemctl start <nome>.service` para cada uma que importa (logrotate, backups, renovação de certificado).
5. Exercite as suas aplicações: deploys, backups, containers subindo.
6. Grave as candidatas agora: `sudo speculor ctl snapshot`.

O que uma janela curta não vê (uma tarefa mensal, uma tarefa rara de administração) aparece depois como uma negação com dica. O speculor continua aprendendo enquanto aplica.

## 2. Escolha o que fica liberado

Primeiro leia o que o aprendizado escreveu. O arquivo abre com avisos: o que a política quebraria e o que uma janela curta pode não ter visto. Depois vêm o corte e as regras de permissão que ele propõe:

```sh
sudo less /var/lib/speculor/learned.toml
```

Depois escolha:

```sh
sudo speculor review
```

Ele mostra o que o aprendizado viu cada programa fazer e o que é cada superfície, com caixas para liberar. Só grava `/etc/speculor/policy.toml` depois de mostrar o que muda (o arquivo antigo fica ao lado), e recarrega o serviço.

A política também é um arquivo comum. Depois de editar à mão: `sudo speculor policy check /etc/speculor/policy.toml`, depois `sudo systemctl reload speculor`.

## 3. Ensaie

O pacote roda o serviço em ensaio (`--observe` em `/etc/speculor/speculor.env`): ele informa o que a política negaria e não nega nada. Acompanhe enquanto o host trabalha:

```sh
journalctl -u speculor -f
journalctl -u speculor SPECULOR_VERDICT=AUDIT
```

Uma linha `AUDIT` é uma negação que teria acontecido. Se ela for legítima, libere (seção 6) e recarregue.

## 4. Aplique

Esvazie os argumentos em `/etc/speculor/speculor.env`:

```sh
SPECULOR_ARGS=
```

depois `sudo systemctl restart speculor`. O `status` passa a dizer `mode: enforcing`.

## 5. Como ler uma decisão

```
2026-11-30T12:42:29Z DENY  socket_create AF_ALG (38)  /usr/bin/python3.10 uid 65534 (nobody) pid 2021  [no allow rule]
```

Quando (UTC), o veredito (`DENY`, `AUDIT`, `ALLOW`), a operação e o que ela tocou, o programa, o usuário, o processo e o porquê. As linhas nomeiam a superfície, nunca um CVE. A primeira negação de cada programa também registra uma dica com o comando para desfazê-la. As repetições são contadas no kernel e informadas uma vez a cada 10 segundos.

## 6. Quando algo quebra

Ache a linha: `journalctl -u speculor SPECULOR_VERDICT=DENY`. Depois, da correção mais estreita para a mais larga:

- **Libere aquele programa.** Acrescente em `/etc/speculor/policy.toml`, depois `sudo systemctl reload speculor`:
  ```toml
  [[allow]]
  hook = "socket_create"
  family = 38
  exe = "/usr/lib/iwd/iwd"
  unit = "iwd.service"       # ou euid = 0
  ```
  Uma regra sempre diz quem (`unit`, `cgroup` ou `euid`), nunca só um caminho: qualquer um poderia iniciar aquele programa e injetar código nele.
- **Só user namespaces:** `sudo speculor ctl relax` para de cortar a criação na hora (as operações cortadas dentro deles continuam cortadas); `sudo speculor ctl restore` volta a cortar.
- **Um escudo:** `[shields] disabled = ["<id>"]` na política, depois recarregue.
- **Voltar ao ensaio:** `SPECULOR_ARGS=--observe`, depois reinicie.
- **Parar:** `sudo systemctl stop speculor` solta tudo na hora.

Um arquivo de política que não é lido mantém o atual em vigor.

## Comandos do dia a dia

| Comando | O que faz |
|---|---|
| `sudo speculor status` | Modo, política, hooks, decisões, aprendizado, escudos |
| `sudo speculor review` | Escolher o que fica liberado; grava a política e recarrega |
| `sudo systemctl reload speculor` | Aplicar uma política editada |
| `sudo speculor ctl snapshot` | Gravar agora o que foi aprendido |
| `sudo speculor ctl canary` | Fazer cada checagem do kernel se testar agora (elas também fazem isso a cada 5 minutos) |
| `sudo speculor posture` | O que um atacante alcança neste host (só leitura) |
| `sudo speculor report` | Um arquivo com o necessário para investigar um problema; nada é enviado |
