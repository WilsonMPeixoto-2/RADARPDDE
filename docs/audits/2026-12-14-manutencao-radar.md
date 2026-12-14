# RADAR PDDE e Radar Intelligence – manutenção de 14/12/2026

A base é [d8a71be1](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/d8a71be1f37f858a09f06521412e8d87015a7344). Após a auditoria de versões, o proprietário aceitou a manutenção. Na primeira etapa, a branch `maintenance/radar-deps-20261214` recebeu apenas preparação e testes. Em seguida, o proprietário pediu a aplicação das atualizações. O escopo da integração está registrado no fim deste documento.

## Node.js

A [versão de segurança 24.24.0](https://nodejs.org/en/blog/release/v24.24.0) substitui 24.23.0 nos dois arquivos de desenvolvimento e nas 56 configurações de 37 fluxos. As linhas de compatibilidade permanecem Node 24 e npm 11. Os testes de versão continuam exigindo a correspondência exata de todos os fluxos. A versão efetiva da infraestrutura da Vercel é administrada pela plataforma e não foi alterada diretamente.

## Continuidade

As propostas automáticas #614 a #620 partiram da mesma base. A manutenção confere os requisitos da aplicação e dos agentes em conjunto, preservando as propostas originais. Sem mudanças em dados, permissões institucionais, migrações ou telas. A verificação de continuidade da base passou com 25 decisões e 69 obrigações. O histórico de falhas de cota de artefatos e de acesso à API do CodeQL continua separado da atualização dos pacotes.

## O que foi aplicado na branch

| Grupo | Alteração confirmada | Registro |
| --- | --- | --- |
| Node.js | 24.23.0 → 24.24.0 em desenvolvimento e CI | [edb966e7](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/edb966e7b54fddc8692f9de0e610f3fe205fec78) |
| Ferramentas do RADAR | Dez dependências diretas, lockfile, inventário de capacidades, testes de contrato e versão exigida na validação descartável do Supabase | [a9953795](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/a99537955c7f73664ba55bc9e4bd8421c0c764de) |
| CodeQL | Ações de inicialização e análise fixadas no commit da versão 4.39.6 | [cd17e6bb](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/cd17e6bbaca3b81d22f6e79e2da5b463a769f6ad) |
| Navegadores dos agentes | Playwright MCP 0.0.87 e Chrome DevTools MCP 1.16.0, guias e índice de continuidade | [95fea46f](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/95fea46f64a5ffdaa8027402d03092265785a83f) |
| Análise documental | XlsxWriter 3.3.6, FlatBuffers 26.12.11 e Protobuf 7.37.0. Preparo opcional de português para o Tesseract | [5aae8a9a](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/5aae8a9a25519855c0455dbce16b8fefda8a2d19) |

No GitHub foram conferidos os 64 arquivos que diferem da base até [5aae8a9a](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/5aae8a9a25519855c0455dbce16b8fefda8a2d19). Todos correspondem aos arquivos locais. Nenhum arquivo da base foi removido.

### Versões do RADAR

| Pacote | Anterior | Candidata | Origem |
| --- | --- | --- | --- |
| @playwright/test | 1.65.2 | 1.66.0 | [Playwright](https://github.com/microsoft/playwright/releases/tag/v1.66.0) · #614 |
| supabase | 3.5.0 | 3.6.0 | [CLI](https://github.com/supabase/cli/releases/tag/v3.6.0) · #615 |
| acorn | 8.19.0 | 8.19.2 | [npm](https://www.npmjs.com/package/acorn/v/8.19.2) · #616 |
| @types/node | 24.19.4 | 24.19.5 | [npm](https://www.npmjs.com/package/@types/node/v/24.19.5) · #617 |
| puppeteer-core | 26.0.0 | 26.1.0 | [Puppeteer](https://github.com/puppeteer/puppeteer/releases/tag/puppeteer-v26.1.0) · #618 |
| dependency-cruiser | 18.9.0 | 18.9.1 | [Release](https://github.com/sverweij/dependency-cruiser/releases/tag/v18.9.1) · #619 |
| eslint | 10.16.0 | 10.17.0 | [ESLint](https://github.com/eslint/eslint/releases/tag/v10.17.0) |
| knip | 6.53.0 | 6.56.0 | [Knip](https://github.com/webpro-nl/knip/releases/tag/knip%406.56.0) |
| lighthouse | 13.7.0 | 13.8.0 | [Lighthouse](https://github.com/GoogleChrome/lighthouse/releases/tag/v13.8.0) |
| prettier | 3.10.2 | 3.10.3 | [Prettier](https://github.com/prettier/prettier/releases/tag/3.10.3) |

A rodada preserva Node 24, npm 11, a biblioteca Supabase JS 2.120.0 e o ExcelJS 4.4.0. A proposta #620 coincide com os dois usos do [CodeQL 4.39.6](https://github.com/github/codeql-action/releases/tag/v4.39.6). Não houve alteração na política de permissões dos fluxos. A aprovação das versões não resolve por si só a cota de artefatos nem a autorização do CodeQL.

## Validação local em Linux

- **Instalação.** Node 24.24.0 e npm 11.21.3. Instalação limpa pelo lock, 385 pacotes e `npm ls --all` concluído. As 26 dependências diretas coincidem com a instalação. `npm audit` retornou zero alertas conhecidos. O único apontamento de `npm outdated` nas diretas foi a linha 26 de @types/node. A linha 24 permanece alinhada ao runtime. As dependências transitivas seguem o lock, sem forçar uma migração geral. Continua o aviso de descontinuação de lodash.isequal, indireto do ExcelJS.
- **Prontidão.** A primeira execução teve 1.668/1.669 por ausência, na cópia parcial de testes, do guia de publicação T4. Recuperado o arquivo original do commit base e conferido o hash, os quatro testes afetados e a nova execução integral de `npm run test:readiness` passaram. Resultado final de 1.669 unitários e 8 integrações, sem exclusões. A análise estática registrou 42 avisos de segurança e 292 avisos de testes de navegador, sem erros. Nenhum limite foi ampliado. Auditoria funcional e de persistência aprovada. Continuidade com 25 decisões e 69 obrigações. Os 40 fluxos passaram na conferência de 371 referências locais.
- **Arquivos do site.** Regenerados Ajv, ExcelJS, Fuse.js, Floating UI e cliente Supabase. Os cinco arquivos coincidem com a base. A CLI 3.6.0 iniciou e exibiu ajuda para as operações verificadas. A cláusula `auto_expose_new_tables = false` foi preservada. A pilha Docker de Auth, RLS e migrações não foi executada localmente.
- **Navegador.** O download do Chromium oficial do Playwright recebeu HTTP 403. Usou-se Chromium 141.0.7390.0 disponível, configuração temporária com captura de vídeo desativada e servidor local. Passaram 19 casos de desktop e 5 de tela móvel sem repetição, cobrindo operação local, interface, Excel, demonstração documental e carregamento móvel. Essa amostra não atesta WebKit, o Chromium oficial 160 ou sessões autenticadas.
- **Agentes.** As quatro definições MCP são equivalentes em TOML e JSON. Em modo isolado, `initialize` e `tools/list` responderam com 25 ferramentas no Playwright e 54 no Chrome DevTools. Conferidos SHA-512 do pacote e 17 arquivos dos sete guias oficiais. Nenhuma aba pessoal foi acessada. Índice de 25 fontes reconstruído e validado. Passaram 14 testes de catálogo, 6 de memória operacional e 27 de reuso.
- **Documentos.** Python 3.12.16 e uv 0.13.15. Ambiente isolado com 16 distribuições verificadas por hash e compatibilidade. Passaram 6 verificações de PDF, 13 de Excel e 12 de SQL com dados sintéticos. Tesseract 5.5.0 leu exatamente “Prestação de contas da escola” em uma imagem sintética. O modelo oficial foi fornecido localmente ao [preparo do perfil](../../tools/agent-analytics/README.md#ocr-em-português). A verificação também rejeitou bytes inválidos, preservou o arquivo anterior e confirmou reuso. A resposta de rede foi simulada no teste do instalador, sem comprovação de acesso direto em todo ambiente.

## Primeiro ponto de controle, antes da solicitação de integração

Conferir a disponibilidade dos executores antes de iniciar a revisão de integração. Em 14/12, os jobs de validação do [#619](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49282872235) e do [#620](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49287623841) constavam como falhos, sem etapas executadas nos dados obtidos e sem log recuperável. A causa desses dois jobs não pôde ser determinada. Para poupar uma nova rodada de CI, a candidata foi deixada em branch, sem abrir outro PR automaticamente. Antes de integrar, conferir o novo HEAD da main, os resultados do GitHub, o Supabase descartável e os navegadores oficiais. Evitar incorporar em duplicidade as propostas automáticas já contempladas. Não houve alteração no site, no banco institucional ou nos artefatos do GitHub.

## Integração solicitada em 14/12

O proprietário pediu para efetivar as atualizações diante das falhas e interrupções no GitHub. A base remota e o manifesto de produção ainda coincidiam em `d8a71be1`. O lote reúne as versões de #614 a #620. Mantém fora o rascunho #612, outras frentes, exclusão de artefatos, alterações de plano e qualquer escrita institucional.

No [registro de validação anterior](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49174623793/job/151273150033), a publicação do relatório atingiu a cota antes da auditoria funcional. A validação agora conclui a auditoria antes do primeiro envio. Na comparação de uso real, as métricas consumidas pelo comparador têm prioridade sobre os arquivos volumosos. A conferência estrutural das 47 etapas dos dois fluxos manteve todas as ações, comandos, condições, prazos de retenção, permissões e critérios de falha. Uma cota esgotada ainda pode impedir o envio. A mudança não libera armazenamento nem habilita executores.

Dois testes de ordem falharam na versão anterior e passaram após a correção. No conjunto final passaram 1.671 unitários, 8 integrações e 149 testes de domínio, sem exclusões nesses grupos. Passaram também a verificação de referências dos 40 fluxos, a continuidade, a tipagem e a auditoria de persistência. A construção local em modo Preview gerou o pacote, os três prints do guia e a saída da Vercel. Os limites de navegador e Docker descritos acima permanecem. Resultados do GitHub e publicação devem ser conferidos no PR consolidado e no manifesto do domínio.

Antes da integração, uma consulta somente de leitura ao monitor de integridade encontrou duas notas de material permanente sem vínculo patrimonial. A mesma falha já constava no [monitor de 13/12](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49171389498). Os outros 19 controles retornaram zero. A existência das duas notas foi confirmada, sem correções automáticas ou dados identificáveis neste registro.
