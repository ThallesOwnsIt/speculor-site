# Documentação
> O que é o speculor, como instalar e como ele funciona.

O speculor aprende o que um servidor Linux realmente usa do kernel e corta o resto, ao vivo. Cada corte é um programa BPF num hook de segurança do kernel; não há reboot nem módulo de kernel.

Ele segue um ciclo de quatro passos:

1. **Observar.** Instalado, ele só observa e registra quem usa o quê. Nada é negado.
2. **Propor.** O que ele viu vira uma política candidata: o corte padrão deste host, mais uma regra de permissão para cada coisa que o host usa.
3. **Ensaiar.** A política roda sem negar; o que ela negaria é registrado como `AUDIT`.
4. **Aplicar.** A política nega. Cada linha `DENY` nomeia a superfície, o programa e como liberar.

## Por onde seguir

- [Instalar](/docs/install/): baixar, conferir a assinatura, instalar.
- [Primeiros passos](/docs/first-steps/): do aprendizado à aplicação, e o que fazer quando algo quebra.
- [Rode você mesmo](/docs/run-it-yourself/): teste os cortes numa VM descartável.
- [Como funciona](/docs/how-it-works/): onde ele corta, como cada corte se testa, quem uma regra de permissão alcança.
- [Arquitetura](/docs/architecture/): o documento de arquitetura completo.
- [Estado](/docs/status/): o que funciona hoje, e o teste por trás de cada parte.
- [Contribuir](/docs/contributing/) · [Segurança](/docs/security/)

## O que ele não é

Ele não corrige o kernel e não consegue cortar uma superfície que o servidor usa. Nada pode prometer proteção contra toda falha desconhecida. Ele diminui o que um atacante alcança. Continue atualizando o seu kernel.
