# Estado
> O que funciona hoje, e o teste por trás de cada parte. Pré-alfa.

Uma parte só aparece como funcionando quando um teste a exercita num kernel real.

| Parte | Estado | Testado por |
|---|---|---|
| Motor: as checagens do kernel, ligadas de um de dois jeitos, cada uma se testando antes de contar | Funciona | O lab como root no kernel Ubuntu do runner do CI, a cada push; labs em VM no 5.15, 6.1, 6.6, 6.12, 7.3 |
| Aprendizado: quem usa o quê, política candidata com avisos, entre reboots | Funciona | `vm-learn.sh`: aprender → ensaiar → aplicar; a política aprendida nega uma cópia idêntica byte a byte, outro usuário e um programa não identificável. `vm-persist.sh`: dois boots |
| Regras de permissão: identidade do executável + serviço ou usuário, resolvidas de novo depois de atualizações e reinícios | Funciona | `vm-allowlist.sh`, `vm-identity.sh`: ext4 e subvolumes btrfs |
| Corte padrão: tipos de socket pouco usados, SCTP/DCCP, user namespaces (criação e o que se faz dentro), montagens dentro deles, TLS do kernel, terminais como link de rede | Funciona | `vm-userns.sh`; um exploit real do CVE-2024-1086 parado só pelo corte por dentro (kernel 6.1.70, VM) |
| Carga de módulos: matriz de pedidos, integridade da carga, usermode helper | Funciona | `vm-matrix.sh`, inclusive um `modprobe_path` plantado que nunca roda |
| O serviço: status, controles, campos no journal, cada checagem se testando a cada 5 minutos | Funciona | `vm-daemon.sh`; systemd real num servidor Ubuntu 24.04 |
| Continuidade: sem buraco em queda, reinício, atualização | Funciona | `vm-fdstore.sh`; atualizações de pacote com systemd real |
| `speculor review`: a allowlist no terminal | Funciona | `vm-review.sh`, dirigido por um terminal no Ubuntu 22.04 e 24.04 |
| Escudos: feed assinado, escudos de classe e de falha, auditoria e depois aplicação | Funciona | `vm-shield.sh`, `shield-sign-e2e.sh` |
| `speculor posture`: relatório de exposição do host | Funciona, só leitura | CI a cada push |
| `speculor report` | Funciona | Testes do pacote |
| Pacote (.deb) | Funciona | `vm-deb-test.sh` no Ubuntu 22.04, Ubuntu 24.04 e Debian 12 (132 checagens) |

Os scripts estão no [repositório](https://github.com/ThallesOwnsIt/Speculor/tree/main/scripts).
