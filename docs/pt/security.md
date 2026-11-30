# Segurança
> Como relatar uma vulnerabilidade no speculor, e o que acontece depois.

Mande um e-mail para **[security@speculor.pro](mailto:security@speculor.pro)**. Não abra issue pública sobre isso. O relato privado de vulnerabilidade do GitHub também serve ("Report a vulnerability", na [aba Security do repositório](https://github.com/ThallesOwnsIt/Speculor/security)).

Inclua o que você encontrou e o que um atacante ganha, os passos ou uma prova de conceito, `speculor --version`, a distribuição e `uname -r`.

## O que conta

- Uma operação que a política corta e que mesmo assim funciona, enquanto o `speculor status` informa aquela checagem como funcionando.
- Fazer um hook parecer funcionando sem estar.
- Aceitar um feed, escudo ou troca de raiz sem assinatura válida; retrocesso de versão; congelamento.
- Escalada de privilégio ou mudança de política pelo daemon, pelo socket de controle, pelos arquivos dele ou pelos scripts do pacote.
- Uma regra de permissão alcançando um programa que não deveria.

Uma falha no próprio kernel Linux vai para a equipe de segurança do kernel (security@kernel.org).

## O que acontece depois

Confirmamos o recebimento em até 3 dias úteis e damos uma primeira avaliação em até 10. Combinamos com você a data de divulgação; por padrão, a correção e um aviso são publicados em até 90 dias a partir do relato, antes se a correção ficar pronta. Você recebe o crédito, a menos que prefira não ser citado. Não há programa de recompensa.

A política completa: [SECURITY.md](https://github.com/ThallesOwnsIt/Speculor/blob/main/SECURITY.md#português).
