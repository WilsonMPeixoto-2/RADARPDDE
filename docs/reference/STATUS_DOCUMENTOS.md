# Matriz de validade documental

## Auditoria operacional das prestações de contas

- [Índice da auditoria](../auditoria-operacional/README.md) — rota de entrada da frente institucional.
- [Prompt Mestre](../auditoria-operacional/PROMPT_MESTRE.md) e [metodologia](../auditoria-operacional/METODOLOGIA.md) — diretrizes vigentes do proprietário e sua aplicação à conferência documental.
- [Estado atual da auditoria](../auditoria-operacional/CURRENT_STAGE.md) — quadro de retomada com um [checkpoint vigente por missão](../auditoria-operacional/missoes/README.md).
- [Decisões operacionais](../auditoria-operacional/DECISION_LOG.md) — origem, vigência e efeito das decisões. As diretrizes avulsas e as notas de conferências anteriores preservam seu valor histórico nas datas indicadas.

### Radar Intelligence — esclarecimento de 07/12/2026

O [estudo de produto de 08/12/2026](../radar-intelligence/development/2026-12-08-product-proposal/README.md) é **exploratório, não canônico**. Preserva reflexão, proposta integral e Word por autorização do proprietário. Não altera regras do produto, permissões, prioridade de implementação ou estado de implantação.

A [análise funcional de experiência humana de 08/12/2026](../audits/2026-12-08-human-ux-review/README.md) também é **estudo não canônico**. Examina o RADAR PDDE operacional, com base de código fixada e alcance da observação autenticada explícito. Suas prioridades são recomendações para decisão do proprietário, não fila de execução aprovada nem declaração de defeitos sistêmicos.

A [complementação da ADR-057](../DECISION_LOG.md#esclarecimento-da-adr-057--radar-intelligence-e-memória-compartilhada) registra o nome e a intenção da frente agêntica existente. [Fontes e preparação](../radar-intelligence/README.md) é um **guia da preparação entregue e de possibilidades preliminares**, não um novo cânone funcional. A orientação de encerramento registra que essas possibilidades não são plano formal nem fila de execução aprovada. O catálogo estruturado é um índice verificável das referências, sem prevalência sobre as fontes. Manifestos de reuso e provas sintéticas não certificam a validade de uma análise institucional.

A hipótese de que seria necessário localizar um repositório separado com esse nome, registrada na revisão inicial de ferramentas de 07/12, está **superada pelo esclarecimento do proprietário e pela leitura do acervo**. As evidências históricas daquela revisão conservam seu alcance técnico. Datas de checkpoints de novembro não anulam as decisões e os aprendizados operacionais de dezembro.

**Rota persistente de retomada T0–T6:** [registro/protocolo](../continuity/prontuario-t0-t6/README.md), [decisões e sugestões rastreadas](../continuity/prontuario-t0-t6/registry.json) e [checkpoint operacional](../continuity/prontuario-t0-t6/CHECKPOINT.md). Classe: **registro de proveniência e estado transitório**, subordinado às decisões funcionais aprovadas. O [handoff de 15/11](../handoff/2026-11-15-prontuario-integracao-verificada.md) e as seções antigas com título “vigente” são **fontes históricas datadas**, não roteadores de execução concorrentes. Atualizar checkpoint e registro antes de encerrar chat com avanço material.


## Precedência em 25/11/2026

**T0–T5 publicados e T5 ativo.** O [PR #565](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/565) foi integrado em `31c27155eb2169032a36cb050082ae080965053d`; a conferência de 25/11, cerca de 13h50 de Brasília, encontrou esse SHA no [manifesto oficial](https://radarpdde-fix.vercel.app/radar-build-manifest.json), cinco flags ativas e 69 migrations no Supabase institucional. A fonte de continuidade é o bloco de abertura do [CHECKPOINT](../continuity/prontuario-t0-t6/CHECKPOINT.md), com provas, limites e próximo ato. Os registros anteriores que dizem T5 candidato/OFF ou 68 migrations são fotografias superadas pela publicação.

**Diretriz permanente D023:** [continuidade remota e usabilidade humana](../continuity/prontuario-t0-t6/D023_CONTINUIDADE_REMOTA_E_USABILIDADE.md), decisão aprovada com transcrição de origem, complementar a D020/D021. A [política transversal](DECISION_IMPACT_POLICY.md) governa o registro remoto; o [catálogo](PRODUCT_SURFACE_CATALOG.md), o [método](ENGINEERING_METHOD.md) e o [gate de frontend](FRONTEND_USER_VALIDATION_GATE.md) incorporam a experiência humana em paralelo à engenharia. O registro de origem não é manual concorrente nem prova de conformidade de todas as telas.

**Continuidade pós-publicação:** sugestões do perfil Inventário ainda exigem integração comprovada; o experimento documental real está concluído no escopo de leitura, e o desempenho global continua sem ganho causal demonstrado. Estados antigos do mapa de obrigações devem ser reconciliados individualmente com as provas, preservando lacunas de T6 e aceite; não inferir ausência de release por um estado documental atrasado.

## Arquivo histórico — preparação do PR #565 antes da publicação de 25/11

O bloco a seguir conserva o estado pré-publicação. A precedência atual está na abertura acima.

**T0–T4 e a revisão pós-T4 do PR #564 publicados; T5/D022 candidata no PR #565.** A publicação verificada corresponde a `7523782bdc572a631783deeae2ea59be048dd725`; o [smoke de produção](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/45560905562) aprovou esse SHA após a autorização expressa do proprietário. O #564 publicou histórico legível, Guia do Controlador, análise agregada, protótipo documental sintético e helper preparatório T5, sem migration. As 68 migrations institucionais, o backup recuperável e o dry-run do #562 permanecem documentados no checkpoint.

A frente atual está em `feat/t5-historico-granular-20261125`, [PR #565](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/565): persistência e interface granular T5, orientação gerencial D022, pequena experiência documental real entregue privadamente e otimizações medidas. As oito obrigações de UI estão em candidatura, sem equivalência automática entre implementação, CI, aceite humano e publicação. A migration 69 só foi aplicada em Supabase descartável e a flag T5 permanece desligada por padrão. Reutilizar as provas do #562/#564 sem repetir operações institucionais concluídas; conferir o novo HEAD e os resultados no checkpoint.

As seções históricas do plano, runbooks, handoffs e matrizes não substituem o [checkpoint atual](../continuity/prontuario-t0-t6/CHECKPOINT.md). O mapa de obrigações mantém obrigações futuras de T5/T6 mesmo quando uma decisão foi aplicada em T4.

## Arquivo histórico — fotografia anterior ao PR #535 (16–20/11, superada pela rota acima)

> **Não usar como fila corrente:** a seção abaixo preserva o estado anterior ao fatiamento em releases no [PR #535](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/535).

A integração oficial de origem estava em `fix/prontuario-integrado-validado-20261115@20409c12`. O [PR #534](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/534) foi adotado como base funcional do PR #535 e segue como branch colaboradora do Antigravity. O [PR #532](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/532) (`2235821c`) já foi integralmente absorvido (`diff` zero). A referência publicada é `main@69954645`.

**Ordem histórica (substituída por `docs/continuity/prontuario-t0-t6/README.md`):**
1. [`AGENTS.md`](../../AGENTS.md) e [`CURRENT_STAGE.md`](../CURRENT_STAGE.md), que registram prioridade, publicação e branches.
2. [Contrato aprovado](PRONTUARIO_CORRECAO_CONTRATO.md): regra funcional e desbloqueio orientado ao operador.
3. [Plano original T0–T6, atualizado por estado](../superpowers/plans/2026-11-14-prontuario-visual-correcao-integrada.md) e [matriz de transição](PRONTUARIO_PLANO_TRANSICAO_INTEGRAL_T0_T6.md): obrigações e critérios de aceite.
4. **[Handoff histórico de evidências por SHA](../handoff/2026-11-15-prontuario-integracao-verificada.md)**, seção **“Estado vigente — reconciliação de 16–17/11/2026”** (preservado como histórico; a fila atual está em `CHECKPOINT.md`).

**Estado efetivo em 20/11.** O [Supabase readiness de `5a41653b`](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/44670962311) aprovou 773 verificações pgTAP em 43 arquivos, incluindo 77 de correção, três provas de concorrência e quatro jornadas autenticadas T2/T3. A execução verificou persistência após recarga e leitura em outra sessão. A comparação visual de T1 e o alcance exato das provas de T2/T3 constam do [checkpoint vigente](../handoff/2026-11-15-prontuario-integracao-verificada.md). A candidata acrescenta a jornada de reabertura e nova identificação no PDDE Qualidade. O aceite do proprietário e a integração seletiva precedem T4/T5. T6 depende da homologação conjunta.

**Evidência documental atual:** [auditoria de branches, código, docs e provas de 16/11](../audits/2026-11-16-reconciliacao-branches-codigo-documentacao-t0-t6.md) e [pacote de auditoria e reconciliação atualizado em 17/11](../audits/2026-11-15-antigravity-argon-prontuario/RELATORIO.md). São relatórios de conferência, **não** segundo handoff de execução.

**Histórico comparativo, sem segunda autoridade:** Argon original 14/11, Manus, Gemini (`d55747b9`) e Antigravity. Os seis refinamentos de Antigravity `1cb118fd` já entraram na branch de integração `20409c12` por aproveitamento seletivo: **não reexecutar**. As frentes PR #515 e #522 (layout/legibilidade da fila de Pendências), PR #523 (recuperação de autenticação, incidente separado), `chore/supabase-cli3-2-remote-safety-20261117@7414b21e` (CLI `3.2.0`, issue #530) e `chore/deps-browser-validation-blocked-20261117@baf158ab` (issue #528) permanecem isoladas; não trazer seus diffs automaticamente. Os PRs #524 (`74f92c08`) e #526 (`58ca0c0a`) já foram integrados na `main@58ca0c0a` e sincronizados nesta branch.

**Precedência de evidências:** comportamento real do código/SQL do SHA e ambiente consultados > decisões e ADRs > testes reproduzidos > documentação canônica > relatórios históricos. Código candidato não prova funcionamento em Produção, CI com RPC simulada não prova RLS/persistência e aceite do proprietário não é substituído por parecer automatizado.

O [handoff original do Argon (14/11)](../handoff/2026-11-14-prontuario-correcao-integrada.md), o [relatório histórico do Manus](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/audit/manus-auditoria-frente-integrada-20261114/docs/audits/2026-11-14-manus-auditoria-frente-integrada/RELATORIO.md) e o estudo visual de 13/11 preservam contexto, mas suas restrições anteriores que contrariam o contrato aprovado não prevalecem. Evitar justificativa obrigatória e bloqueios históricos por comodidade técnica.

**Classe documental:** Canônico. **Rota temporária e status atualizados em:** 17/11/2026.  
**Corpo histórico abaixo:** linhas e registros originais de 23/10/2026 e datas anteriores; preservar fatos pretéritos sem usá-los como instruções de retomada.

## Preview de usabilidade — 08/12/2026

O [checkpoint de implementação](../audits/2026-12-08-human-ux-review/PREVIEW.md) acompanha a autorização posterior para implementar U01–U09 em Preview. É registro da candidata, subordinado aos contratos de superfície e ao gate de frontend; não declara publicação em Production nem aprova desenvolvimento do Intelligence.

## 1. Finalidade e precedência

Este arquivo define quais documentos orientam o presente. Em conflito, aplicar:

1. código do SHA efetivamente analisado;
2. Supabase/Auth/RLS/RPCs/Realtime e dados efetivos;
3. artefato Vercel publicado;
4. decisões/ADRs vigentes;
5. testes atuais do contrato;
6. documentos canônicos;
7. auditorias, handoffs, planos e memória histórica.

PR aberto, Preview ou documento antigo não altera Production.

## 2. Rota canônica vigente

**Cobertura de capacidades (segunda rodada documental de 23/10,
ainda candidata):** [B1–B3](../audits/2026-10-23-capability-triage-b1-b3.md)
e [B4](../audits/2026-10-23-capability-triage-b4.md) fundamentam
**26/26 decisões de triagem** na
[matriz viva](../TECHNOLOGY_CAPABILITIES_TRACKER.md). A classificação
`DECISÃO DE TRIAGEM CONCLUÍDA` não substitui validação de produto
nem encerra F01–F15. O #484 foi integrado na
`main@1cd0543db00585fe7d0e979fa685c6415480c629`; estes dois
relatórios e a higiene de Knip requerem homologação do novo PR.
Não citar o commit do PR #484 como prova dos arquivos adicionados depois.

**Rota de governança tecnológica (23/10):**
[`TECHNOLOGY_CAPABILITIES_TRACKER.md`](../TECHNOLOGY_CAPABILITIES_TRACKER.md)
é o registro **vivo** de cobertura individual de 26 pacotes e dos
aprofundamentos associados (F01–F15), coordenado pela issue #481.
O [relatório de decisões A0–A9](../audits/2026-10-23-modernization-decision-trace.md)
permanece histórico, sem ser fila de implementação ou baseline de Production.
A existência do registro não equivale a decisão final de todos os pacotes.

**Reconciliação posterior aos merges de 23/10:** a fotografia de referência
anterior à presente entrega documental é `main@fef3e7834edefbe178e241c4957c52fa781bf877`
(#483). A [auditoria aprofundada da modernização](../audits/2026-10-23-modernization-decision-trace.md)
é **evidência retrospectiva de decisões, testes, contraprovas, falhas e
limitações de A0–A9**, não regra funcional, especificação aprovada, handoff
de execução ou confirmação permanente de ambiente. O
[`CURRENT_STAGE.md`](../CURRENT_STAGE.md) indica o estado mutável, os
merges #478/#482/#483 e a ordem original da issue #481. **#482 A9 está
integrado como pesquisa instrumental, #483 como hotfix de dependências; #460
Caso A, #446 e #447 permanecem independentes.** Não atribuir a A9 uma
correção de desempenho/UX nem ler os históricos pré-merge abaixo como tarefas.

**Registro histórico anterior a #482/#483:** o texto de "fronteira atual"
logo abaixo foi produzido antes desses merges e fica subordinado ao
checkpoint de abertura.

**Fronteira atual (23/10):** ler o topo de
[`CURRENT_STAGE.md`](../CURRENT_STAGE.md) e o
[relatório de continuidade](../audits/2026-10-23-modernization-continuity-review.md).
#474/#476/#477/#475/#479/#480 estão integrados. O Knip profundo é opt-in;
**somente** o contrato JS de identidade fiscal ganhou gate TypeScript no #479
(não o checkJs amplo A4). O #480 ajustou o critério de captura dos botões de NF
em E2E, sem CSS ou mudanças financeiras. A redução de CI foi medida em apenas
um job e no diff documental específico; não inferir ganho de fluidez do site.

**Checkpoint histórico da CLI (22/10, após merge #472):** ler o histórico de
[`CURRENT_STAGE.md`](../CURRENT_STAGE.md). O
[PR #472](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/472) está **integrado** em `main@caf2de3e`;
CLI 2.121.0, **19/19 workflows do candidato e 8/8 checks de push pós-merge**,
Vercel `READY`, banco institucional sem mudanças de schema/grants.
O [fechamento do MSW #443](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/678d83692ed526bf01bfedf18eca0b5e227ce96c/docs/evidence/2026-10-21-msw3-release.md)
é evidência versionada em **commit documental separado**; não presumir
arquivo na `main`. Não reexecutar matrizes ou ciclos homologados apenas porque
um checkpoint histórico diz "aguardando", "Draft" ou "candidato".

| Arquivo | Classe | Uso |
|---|---|---|
| docs/audits/2026-10-23-capability-triage-b1-b3.md | Auditoria datada B1–B3 | Decisões individualizadas de nove dependências previamente T0, com fontes e limites; não altera contrato de produto |
| docs/audits/2026-10-23-capability-triage-b4.md | Auditoria datada B4 | Decisões reconciliadas de 17 dependências já analisadas em A0; conclusão horizontal 26/26 sem encerramento das frentes F |
| docs/TECHNOLOGY_CAPABILITIES_TRACKER.md | **Registro operacional vivo, não ADR nem especificação funcional** | Cobertura formal das 26 dependências e vínculo com aprofundamentos F01–F15, blocos B1–B4 e issue #481; o status do ambiente deve ser revalidado em GitHub/Production, e T0/T1/T2 não significam conclusão | 
| docs/audits/2026-10-23-modernization-decision-trace.md | Auditoria retrospectiva de continuidade A0–A9 (22–23/10) | Fonte de contexto integrada ao roteador: decisões, motivos, contraprovas, PRs, CI e limites; não define regra de negócio, solução de performance nem handoff funcional | 
| docs/audits/2026-10-23-modernization-continuity-review.md | Auditoria datada e evidência de continuidade | revisão de A0–A6, merges #475/#477, contraprovas e limites do TS7/Knip, falhas preservadas e medição do job documental; não é especificação de arquitetura ou benchmark de fluidez |
| docs/audits/2026-10-23-js-contract-boundary-experiment.md | Evidência A7 integrada no #479 | baseline TS válida do consumidor fiscal, contraprova TS2551 no runner, JSDoc sem mudança executável; não habilita tipagem ampla |
| docs/audits/2026-10-23-invoice-capture-viewport-diagnostic.md | Diagnóstico do teste integrado no #480 | evidência de screenshot 1366×768, botões operacionais integralmente visíveis, 21/21 ciclos Supabase reais; não autoriza relaxamento de outras asserções |
| docs/runbooks/KNIP_DEEP_DIAGNOSTIC.md | Runbook vigente de diagnóstico opt-in | interpretar arquivos/exports/tipos e referências textuais de loaders; não autoriza exclusão automática nem gate por contagem histórica |
| docs/audits/2026-10-11-controller-journey/HANDOFF.md | Handoff histórico da Etapa 5 | auditoria imersiva A–N de 11–13/10; as sete correções delimitadas foram encerradas pelo PR #438; não tratar checkpoints pré-merge como frente corrente |
| docs/audits/2026-10-11-controller-journey/ENVIRONMENT.md e CONTEXT.md | Evidência histórica datada | limitações e invariantes do experimento A–N em seu SHA; não homologação de novas jornadas nem justificativa para reabrir #438 |
| AGENTS.md | Canônico | roteador obrigatório |
| docs/runbooks/CI_TOOLCHAIN_REGISTRY.md | Runbook operacional vigente de infraestrutura de CI | diagnóstico Docker ECR/GHCR, erro postgres-meta, versões de CLI, runner Ubuntu 24/26, atualização segura e roteamento de evidências; leitura obrigatória para agentes que alteram tooling ou workflows |
| docs/audits/2026-10-18-supabase-cli-rls-parity.md | Auditoria histórica com adendo de resolução causal | hipótese explicada pela mudança do default de auto_expose_new_tables no #472; preserva o estado apurado em 18/10, sem autorizar GRANT/REVOKE em Production |
| docs/evidence/2026-10-22-supabase-cli-grants/README.md e matrix.json | Evidência de release concluído da CLI | matriz causal 2×2, 674 pgTAP originais, 19/19 workflows, 8/8 pós-merge no SHA caf2de3e, Vercel READY; não há migration em Production |
| docs/superpowers/specs/2026-10-04-operational-sync-simplification-design.md | Design de referência do #410 | direção implementada; confrontar capacidades e limites com código/ADRs vigentes |
| docs/superpowers/plans/2026-10-04-operational-sync-simplification-implementation.md | Plano histórico do #410 | checkpoints preservados; não forma fila de reimplementação |
| docs/evidence/2026-10-04-pr410-school-scope/README.md e JSONs | Evidência da caracterização | cobertura, exclusões, RLS, relações entre escolas e limites das provas locais; não certifica a RPC futura |
| docs/reference/SYSTEM_CANONICAL_MODEL.md | Canônico | autoridades, fluxos e invariantes |
| docs/reference/PRODUCT_SURFACE_CATALOG.md | Referência vigente | superfícies e jornadas |
| docs/reference/SUPABASE_INTEGRATION_AUDIT.md | Referência de integração vigente | SDK 2.118.0, PostgreSQL hospedado 17.11 e CLI **2.121.0 integrada no #472**; versões e prova causal em CURRENT_STAGE e evidência do #472 |
| docs/reference/VERCEL_OBSERVABILITY.md | Referência operacional vigente | contrato de instrumentação Web Analytics/Speed Insights, estado de ativação, validação de campo e decisão de não usar o pacote redundante do #416 |
| docs/CURRENT_STAGE.md | Canônico | estado funcional e prioridade; head/deployment exatos devem ser revalidados ao vivo quando relevantes |
| docs/evidence/2026-10-21-msw3-network-harness.md | Evidência de migração integrada à main | MSW 3, interceptação RED/GREEN, 19/19 workflows do candidato, 7/7 checks de push pós-merge, sem mudança de produto |
| [docs/evidence/2026-10-21-msw3-release.md](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/678d83692ed526bf01bfedf18eca0b5e227ce96c/docs/evidence/2026-10-21-msw3-release.md) | Encerramento em commit documental separado | resultados finais, provas e falhas iniciais do #443; não está automaticamente na main |
| docs/evidence/2026-10-21-tooling-mobile-reconciliation.md | Evidência datada de reconciliação | merges #462/#444/#457/#463/#461/#467/#466/#464, CI e limites de publicação; não é handoff corrente nem homologação de desempenho sistêmico |
| docs/evidence/2026-10-21-dependency-cruiser-18-7.md, docs/evidence/2026-10-21-eslint-10-13.md e docs/evidence/2026-10-21-knip-6-42.md | Evidências datadas de candidatos e composição | escopo de lockfiles, contratos, RED/GREEN de versões e provas locais; CI/publicação finais identificados por SHA nos #469/#470/#471, sem homologação geral de fluidez |
| docs/evidence/2026-10-21-tooling-refresh.md e docs/evidence/2026-10-21-supabase-sdk-update.md | Checkpoints históricos de candidatos | preservam RED/GREEN e limites locais; menções a Draft/aguardar CI foram superadas pelos merges de 21/10 e pela evidência de reconciliação |
| docs/handoff/2026-10-07-pr429-reconnect-proof.md | Histórico concluído | #429 integrado em 07/10; candidato final 761560c0 com nove workflows verdes, RED e contraprova registrados; não reabre produto/performance |
| docs/audits/2026-10-08-reconciliacao-planos-demandas.md | Evidência datada de reconciliação | planos, demandas, regras posteriores e PRs confrontados na base a5a67d34; não cria regra ou fila independente de CURRENT_STAGE |
| docs/handoff/2026-10-07-aggregate-school-sync.md | Histórico concluído | #427 integrado e publicado; RED/GREEN, métricas e registro de encerramento |
| docs/evidence/2026-10-07-aggregate-school-sync/README.md e JSONs | Evidência concluída | certificação #427, benchmark pareado, merge/deployment e limites do smoke público |
| docs/handoff/2026-10-04-pr410-start.md | Histórico concluído | #410 integrado; checkpoints pré-merge não abrem novamente a implementação |
| docs/handoff/2026-10-01-controller-type-retification.md | Histórico concluído | Fase 2 de autonomia e UX, integrada pelo #404 e publicada em Production em 02/10/2026 |
| docs/handoff/2026-09-30-pos-publicacao-pr397-retomada.md | Histórico concluído da publicação | provas do #397 e limites do smoke; prioridade superada pela frente autorizada em 01/10 |
| docs/handoff/2026-09-30-pr397-independencia-despesas-bonificacao.md | Histórico concluído do candidato | checkpoints anteriores à publicação; bloqueios e instruções pré-merge foram superados pelo encerramento |
| docs/evidence/2026-09-30-pr397-production-release/README.md e JSONs | Evidência concluída da publicação | merge, SQL aplicado, deployment, smoke sem escrita e backup verificado; não representam novos testes em Production |
| docs/handoff/2026-09-28-prod-ux-08-drawer-clipping.md | Histórico de demanda a verificar | reprodução do clipping desktop na versão atual ainda necessária; não é handoff corrente |
| docs/decisions/ADR-055-independencia-despesas-bonificacao.md | Decisão vigente implementada | propriedade de campos e capacidades de despesas independentes da consolidação |
| docs/handoff/2026-09-28-prod-func-09-date-business-investigation.md | Histórico concluído | PR #392 integrado; data 27/09 confirmada em Production sem nova escrita |
| docs/handoff/2026-09-27-post-abc-expense-baseline-audit.md | Histórico concluído | baseline pós-A+B+C homologada; origem dos achados PROD-FUNC-09 e PROD-UX-08 |
| docs/evidence/2026-09-27-pr378-tooling/DESIGN_TOOLING.md | Avaliação técnica datada / sucessor obrigatório após fila corretiva | leitura obrigatória antes da próxima frente ampla de evolução visual; ferramentas e versões devem ser revalidadas antes de adoção |
| docs/handoff/2026-09-26-tooling-modernization-a-b.md | Histórico concluído A/B | integrado e publicado pelo PR #378; não é handoff corrente |
| docs/handoff/2026-09-25-desktop-expense-journey.md | Handoff histórico concluído | checkpoints preservados e adendo de encerramento |
| docs/handoff/2026-09-19-performance-sync-modernization.md | Handoff histórico concluído | modernização de performance/sincronização encerrada em 21/09 |
| docs/decisions/ADR-054-sincronizacao-operacional-realtime.md | Decisão vigente | contrato de sincronização entre sessões |
| docs/reference/ENGINEERING_METHOD.md | Canônico | método de engenharia |
| docs/reference/FRONTEND_USER_VALIDATION_GATE.md | Canônico | prova de interface real |
| docs/reference/TEST_GOVERNANCE.md | Canônico | interpretação de testes |
| docs/runbooks/AGENT_BROWSER_MCP.md | Runbook técnico vigente | Playwright MCP e Chrome DevTools MCP; diagnóstico de Production, conexão à sessão autenticada, configuração portátil e sete guias oficiais |
| docs/reference/functional-contract-matrix.json e módulos | Contrato executável | cobertura funcional |
| docs/reference/FUNCTIONAL_CONTRACT_MATRIX.md | Gerado | visão humana da matriz |
| docs/DECISION_LOG.md e docs/decisions/*.md | Decisão vigente | regras especializadas |

## 3. Baseline operacional e frentes separadas

A/B foram integradas e publicadas no #378; C1 foi concluída no #384; C2 no #385; C3 no #386. **A + B + C estão encerradas.**

A baseline funcional que comprovou o encerramento da C3 é:

- merge funcional `e6b692a97dd5148877c788da11e0c8ae4c8fcd19`;
- Production de encerramento `dpl_vp8YKMA9pGDMZD7RQRjQDM8qkYC5`, `READY`;
- manifesto no mesmo SHA e em `supabase-production`;
- smoke com 50 assets válidos e bloqueio anônimo `blocked-401`.

Commits posteriores exclusivamente documentais não reabrem uma fase encerrada nem representam, por si, mudança funcional do RADAR. Como a `main` pode avançar por manutenção documental e a Vercel pode publicar esses commits, o head e o deployment exatos devem ser consultados ao vivo quando forem necessários para uma nova entrega.

A **Fase D não foi iniciada como pacote**, mas seus objetivos precisam ser reconciliados com as entregas #396/#410/#427. NAV-01/UX-04 do antigo #375 entraram pelo #376; não são implementação pendente. PROD-UX-08 e os indicadores históricos do #394 aguardam verificação atual. IDs/readiness conservam residuais a qualificar, sem incidente atual demonstrado nesta reconciliação.

A baseline principal dessa jornada foi homologada. `PROD-FUNC-09` foi encerrado pelo PR #392 e confirmado em Production no merge `8284a02faf3d9381ad42e66b6d93677d396e8515`; a data civil e o instante técnico ficaram coerentes na tentativa original, sem escrita. O #397 foi integrado no merge `a5e200e5c3d7955cea0a6122bde1904469771ac3` e publicado com SQL compatível, preservando a leitura contextual do #396. A evidência de publicação está em `docs/evidence/2026-09-30-pr397-production-release/`; a retomada pós-publicação foi encerrada e preservada em `docs/handoff/2026-09-30-pos-publicacao-pr397-retomada.md`. A CI de 45 checks e os 20 ciclos reais descartáveis pertencem ao candidato `0e149e1...`; o smoke do novo deployment em Production foi observacional, sem CRUD.

A Fase 2 de autonomia/UX também está encerrada: PR #404, merge `de7bebb06b867ebd557ff83cd9194fe3d45f5903`, deployment Production `dpl_CLYY92KojCXpmQcL8xXQkmc3TdgG` `READY`, com smoke HTTP 200 na raiz e na rota profunda `/escolas/04.31.001`, sem escrita real. Seu handoff e relatório são histórico/evidência concluída. Os handoffs de #410/#427/#429 também são históricos concluídos. Essa entrega não constitui nova homologação de PROD-UX-08 ou de uma rodada posterior de navegação.

O servidor canônico e suas correções não alteraram schema, migrations, RPCs, RLS, serviços de domínio, layout ou persistência canônica.

**Sucessão prevista:** com `PROD-FUNC-09` já encerrado, depois de encerrar `PROD-UX-08` e os refinamentos imediatos que permanecerem válidos, a próxima decisão de produto deve recuperar `docs/evidence/2026-09-27-pr378-tooling/DESIGN_TOOLING.md` antes de abrir uma frente ampla de layout/design. Essa obrigação preserva o debate sobre Figma, design system, tokens, componentização, iconografia, tipografia, galeria de estados e tooling visual sem transformar a avaliação datada em adoção automática.

## 4. Handoff corrente e histórico — fotografia de 22/10/2026 (SUPERADA)

**Este parágrafo preserva o estado de 22/10, não o estado de 16/11: o handoff vigente agora é o checkpoint de integração de 15/11, com seção de 16/11 explicitada na abertura deste documento.**

Na data-base de 22/10, não havia handoff de execução corrente designado no checkpoint daquela data de
`CURRENT_STAGE.md`. A manutenção CLI #472 está encerrada; não reabrir seus testes sem novo risco. `docs/audits/2026-10-11-controller-journey/HANDOFF.md` é histórico:
preserva a auditoria A–N e os checkpoints das sete correções encerradas pelo #438,
sem constituir uma atribuição atual nem certificar o desempenho sistêmico.
#410/#427/#429 e a ordenação do #448 estão encerrados nos respectivos escopos.
O relatório de 08/10 é evidência da reconciliação; checkpoints preservados não
reabrem as entregas concluídas. Uma futura frente deve ser designada explicitamente
em `CURRENT_STAGE.md`, sem retomar automaticamente o handoff antigo.

Demanda histórica a verificar: `docs/handoff/2026-09-28-prod-ux-08-drawer-clipping.md` — ponto de reprodução do clipping desktop. A triagem atual prevê observação da versão vigente antes de qualquer correção; #397/#404 não comprovam seu encerramento.

Handoffs históricos concluídos:

- `docs/handoff/2026-10-07-pr429-reconnect-proof.md` — prova causal integrada; não aguarda novas rodadas para encerrar;
- `docs/handoff/2026-10-07-aggregate-school-sync.md` — #427, benchmark e publicação;
- `docs/handoff/2026-10-04-pr410-start.md` — sincronização por escola integrada;

- `docs/handoff/2026-10-01-controller-type-retification.md` — Fase 2 integrada pelo #404 e publicada em Production;
- `docs/handoff/2026-09-30-pr397-independencia-despesas-bonificacao.md` — preserva a investigação e os checkpoints do candidato; a consolidação posterior encerrou dependências, publicação e backup;
- `docs/handoff/2026-09-28-prod-func-09-date-business-investigation.md` — formatter de data civil corrigido e confirmado em Production pelo PR #392;
- `docs/handoff/2026-09-27-post-abc-expense-baseline-audit.md` — baseline pós-A+B+C homologada, preservada como contexto e evidência;
- `docs/handoff/2026-09-26-tooling-modernization-a-b.md`;
- `docs/handoff/2026-09-25-desktop-expense-journey.md`;
- demais handoffs anteriores. As antigas pendências descritas neles não formam fila atual.

`docs/evidence/2026-09-27-phase-c3-codeql.md` registra a reprodução RED → GREEN e a correção dos achados da C3. É evidência técnica histórica da entrega; o fechamento remoto, merge e publicação estão registrados no PR #386 e consolidados em `CURRENT_STAGE.md`.

## 5. Handoffs anteriores

Passam a ser classificados como históricos executados, entre outros:

- docs/handoff/2026-09-14-pr306-final-maintenance.md;
- docs/handoff/2026-09-13-pr301-production-release.md;
- docs/handoff/2026-09-13-uat-operacional-certificacao-452d972.md;
- docs/handoff/2026-09-13-uat-operacional-checkpoint-4a7a41dc.md;
- docs/handoff/2026-09-13-relatorio-tecnico-consolidado-pos-pr300-uat.md.

Eles preservam rastreabilidade, mas não formam fila automática de execução.

## 6. Decisão vigente de sincronização

A ADR-054 permanece referência vigente para sincronização operacional:

- Broadcast privado apenas invalida;
- Supabase continua sendo a fonte canônica;
- RLS continua decidindo o que cada sessão pode ler;
- payload Realtime não transporta dados de negócio;
- edição em andamento não é atropelada;
- reconexão provoca releitura de recuperação;
- invalidação que chega durante leitura em voo exige nova releitura;
- falha transitória da releitura preserva pendência e recebe uma retry controlada;
- escrita que aborta leitura Realtime não elimina a necessidade de convergência;
- término da escrita drena refresh pendente quando necessário;
- Postgres Changes não é a estratégia principal desta frente.

## 7. Contrato atual de persistência e convergência

    Supabase = fonte canônica persistente
    memória/cache = projeção descartável permitida
    localStorage != banco operacional paralelo
    Broadcast = sinal de invalidação, não estado

Convergência esperada:

    remoto persistido = projeção local = UI = estado após reload

Entre sessões:

    sessão A grava
    → sessão B recebe invalidação
    → sessão B relê pela própria RLS
    → sessão B converge sem F5

Interleavings adicionais protegidos:

    Broadcast durante leitura em voo
    → nova releitura obrigatória

    releitura falha
    → pendência preservada + uma retry controlada

    escrita aborta leitura Realtime
    → stale/aborted preserva pendência
    → retry e drenagem pós-write restauram convergência

## 8. Documentos históricos

Planos, audits, handoffs e backlogs não apontados por `CURRENT_STAGE.md` não formam fila automática.

`PROJECT_CONTEXT.md` continua útil para contexto funcional, mas SHAs, PRs, deployments, migrations e próximos passos temporais cedem ao estado efetivo e a `CURRENT_STAGE.md`.

## 9. Manutenção

Ao mudar baseline funcional ou frente ativa:

- atualizar `CURRENT_STAGE.md`;
- atualizar este arquivo;
- atualizar `docs/README.md` quando a rota de retomada ou o estado de fase mudar;
- apontar no máximo um handoff corrente;
- registrar ADR quando a mudança for arquitetural e durável;
- preservar handoffs/auditorias antigos como histórico;
- não reescrever evidência antiga para parecer atual;
- distinguir baseline funcional de head/deployment técnico ao vivo;
- não criar ciclos de commits apenas para registrar no próprio repositório o SHA/deployment gerado por uma alteração exclusivamente documental.
