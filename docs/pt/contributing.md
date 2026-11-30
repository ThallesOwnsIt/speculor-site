# Contribuir
> Bugs, correções, sugestões e funcionalidades passam pelo GitHub. Problemas de segurança vão para security@speculor.pro.

- **Bugs:** abra uma issue no [repositório do speculor](https://github.com/ThallesOwnsIt/Speculor/issues/new/choose) com o modelo *Bug report*. Se um corte quebrou algo legítimo, copie a linha `DENY`: ela nomeia a superfície e como liberar. O `sudo speculor report` gera um arquivo com o necessário; leia antes de anexar, porque ele cita programas, serviços e usuários do host.
- **Sugestões e funcionalidades:** uma issue com o modelo *Suggestion or feature*: uma ideia, uma funcionalidade que falta, uma superfície que você acha que deveria ser cortada, ou algo que poderia funcionar melhor. Diga o que você quer fazer, por quê, e o que faz hoje no lugar.
- **Correções:** um pull request, focado e com testes. Para algo maior que uma correção pequena, abra uma issue antes.
- **Este site:** abra uma issue no repositório do speculor dizendo qual página.

Issues e pull requests podem ser escritos em português ou inglês.

## Licença das contribuições

O speculor é AGPL-3.0-only. O seu primeiro pull request pede a assinatura do [Contributor License Agreement](https://github.com/ThallesOwnsIt/Speculor/blob/main/CLA.md#tradução-para-o-português). Em resumo: você mantém seus direitos autorais; o mantenedor pode também licenciar a sua contribuição sob termos comerciais (para quem quer usar o speculor em software proprietário sem as obrigações da AGPL); toda contribuição continua disponível para todos sob a AGPL.

## Compilar e testar

Os comandos, o lab de BPF e os labs em VM estão no [CONTRIBUTING.md](https://github.com/ThallesOwnsIt/Speculor/blob/main/CONTRIBUTING.md#português). Antes de um pull request:

```sh
cargo fmt --all
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked
```

Se mexeu em código BPF, rode o lab e os labs em VM que cobrem o que mudou. Um componente só é chamado de funcionando quando um teste o exercita num kernel real.
