# Como funciona
> O ciclo, os hooks e o que cada um corta, como os hooks se provam, e quem uma regra de permissão alcança.

O desenho completo está no documento de [arquitetura](/docs/architecture/). Esta página é a versão curta.

## O ciclo

| Passo | O que acontece |
|---|---|
| Observar | O serviço registra quais programas, serviços e usuários usam cada superfície. Nada é negado |
| Propor | O que foi aprendido vira uma política candidata: o corte padrão deste host e regras de permissão para o que ele usa |
| Ensaiar | A política roda sem negar; o que ela negaria é registrado como `AUDIT` |
| Aplicar | A política nega: a chamada falha com `EPERM` e uma linha `DENY` diz qual superfície, qual programa e como liberar |

O aprendizado continua enquanto a política está aplicada. Uma negação nunca vira candidata.

## Como uma decisão é tomada

Um processo faz uma chamada de sistema → o kernel chega ao hook de segurança por trás dela → o programa BPF do speculor lê a operação e quem pede (executável, usuário, serviço) → se a operação está cortada e nenhuma regra de permissão casa, a chamada falha com `EPERM` → a decisão vira uma linha no journal (as repetições são contadas no kernel e informadas a cada 10 segundos).

## Os hooks nesta versão

| Hook | O que corta |
|---|---|
| `socket_create` | Famílias de socket raras e especializadas; os transportes SCTP e DCCP; configuração de firewall e IPsec de dentro de um user namespace |
| `userns_create` | Criar user namespaces, onde o host não os usa |
| `kernel_module_request` | Um programa sem privilégio fazendo o kernel carregar um módulo |
| `kernel_read_file` | Carregar um módulo que não é de root dentro de `/lib/modules`, ou um que um escudo bloqueia |
| `bprm_check_security` | O usermode helper do kernel executar um arquivo que não é de root |
| `socket_setsockopt` | iptables de dentro de um user namespace; kTLS, ESP sobre TCP e SMC para programas que não os usam |
| `fs_context_parse_param` | Montagens de dentro de um user namespace: sistemas de arquivos só do host, cgroup v1, overlay sem uso |
| `netlink_send` | Configuração de controle de tráfego de dentro de um user namespace |
| `file_ioctl` | Trocar a disciplina de linha de um terminal |

Cortar as famílias de socket do dia a dia (unix, IPv4, IPv6, netlink) está fora do escopo da versão atual.

## Os hooks provam que funcionam

Cada hook tem duas implementações BPF: **T1**, um programa BPF LSM (precisa de `bpf` na lista de LSMs ativos do kernel, o que pode custar um reboot), e **T1b**, um programa `fmod_ret` na função do kernel por trás do mesmo hook (kernel 5.7+ com BTF; sem reboot).

Ligar não prova nada: onde `bpf` não está ativo, um programa T1 se liga sem erro e nunca roda. Por isso, depois de ligar, cada hook executa uma operação canária inofensiva e precisa ver o próprio evento antes de contar como funcionando, primeiro o T1, depois o T1b. O autoteste se repete a cada 5 minutos, e o `speculor status` mostra o degrau e o último autoteste de cada hook.

A cada push, o [CI](https://github.com/ThallesOwnsIt/Speculor/actions/workflows/ci.yml) roda o lab como root num kernel Ubuntu real: cada hook, em cada degrau, precisa passar no autoteste, auditar, negar e ficar no seu escopo. Labs em VM repetem isso nos kernels 5.15, 6.1, 6.6, 6.12 e 7.3.

## Quem uma regra de permissão alcança

Uma regra casa **o que** roda (a identidade do arquivo executável) junto com **onde** (uma unidade systemd) ou **quem** (um usuário). Uma regra que nomeia só o executável é recusada, porque qualquer um poderia iniciar esse executável e injetar código nele. As regras são escritas com caminhos e nomes de unidade e resolvidas de novo depois de atualizações de pacote e reinícios de serviço; só arquivos de root em diretórios de root são aceitos.

## Escudos

Um escudo é uma atualização assinada dos cortes. A maioria leva um corte padrão mais novo a hosts cuja política é mais antiga; alguns cortam de forma estreita para uma falha divulgada até o kernel ter a correção. Cada um chega em auditoria e só passa a negar sozinho se nada fora das regras de permissão teria sido negado.
