# Manutenção de dependências — 25/12/2026

Base confirmada: `main@f843af696baf6e31c18e47a4eeea1357193c6c94` (#662).
Escopo: manutenção de pacotes solicitada pelo proprietário em 25/12, sem mudança de código funcional, configuração de produção, banco, permissões ou dados institucionais.

| Pacote de desenvolvimento | Anterior | Candidato |
| --- | --- | --- |
| Knip | 6.57.0 | 6.58.0 |
| Stylelint | 18.2.0 | 18.3.0 |

Consulta ao registry npm após instalação limpa identificou somente esses dois pacotes diretos desatualizados. O lockfile foi regenerado pelo npm 12.2.3 no Node 26.15.0; após novo `npm ci`, `npm outdated --json` retornou `{}` (exit 0). As 89 entradas não-dev do lockfile, excluindo sua raiz, são idênticas à base. O inventário vivo e os testes de contrato mantêm os pins exatos sincronizados; evidências históricas foram preservadas.

## Evidência local

- Instalação limpa: 381 pacotes instalados; nenhum uso de --force ou --legacy-peer-deps.
- Knip e lint CSS: exit 0; Knip registrou três sugestões de padrões redundantes (sem exclusão ou mudança de configuração).
- Primeira prontidão: 1.711/1.714 unitários, três falhas de pins/inventário. Após reconciliar os pins nos testes e inventário, 15/15 testes de contrato e a prontidão integral passaram (1.714/1.714 unitários, 8/8 integrações). Lint: 42 avisos de segurança e 295 avisos E2E, zero erros; limites preservados.
- `npm audit --json`: zero vulnerabilidades conhecidas, 474 entradas. Política ExcelJS e auditoria de runtime passaram sob Node/npm do projeto (uma tentativa com runtime do ambiente Node 24 não é prova de vulnerabilidade).
- `npm run build:vercel`: exit 0, artefato local, Supabase desabilitado, sem deploy.
- `git diff --check`: sem problemas.

A validação local não substitui os workflows remotos, jornadas autenticadas ou homologação de produção. Não alterar a main antes dos gates remotos; nenhuma migration ou mutação institucional executada.
