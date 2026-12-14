# RADAR PDDE e Radar Intelligence – manutenção de 14/12/2026

A base é [d8a71be1](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/d8a71be1f37f858a09f06521412e8d87015a7344). Após a auditoria de versões, o proprietário aceitou a manutenção. O trabalho está em `maintenance/radar-deps-20261214` para revisão. A autorização foi aplicada à preparação e aos testes. Integração, publicação, exclusão de artefatos e o PR #612 ficam fora desta rodada.

## Node.js

A [versão de segurança 24.24.0](https://nodejs.org/en/blog/release/v24.24.0) substitui 24.23.0 nos dois arquivos de desenvolvimento e nas 56 configurações de 37 fluxos. As linhas de compatibilidade permanecem Node 24 e npm 11. Os testes de versão continuam exigindo a correspondência exata de todos os fluxos. A versão efetiva da infraestrutura da Vercel é administrada pela plataforma e não foi alterada diretamente.

## Continuidade

As propostas automáticas #614 a #620 partiram da mesma base. A manutenção confere os requisitos da aplicação e dos agentes em conjunto, preservando as propostas originais. Sem mudanças em dados, permissões institucionais, migrações ou telas. A verificação de continuidade da base passou com 25 decisões e 69 obrigações. O histórico de falhas de cota de artefatos e de acesso à API do CodeQL continua separado da atualização dos pacotes.
