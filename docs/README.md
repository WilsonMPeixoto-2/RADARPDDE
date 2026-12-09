# Documentação do RADAR PDDE

- [Preview de usabilidade — implementação U01–U09 e linguagem visual](audits/2026-12-08-human-ux-review/PREVIEW.md): candidata autorizada, evidências e URL.

**Auditoria operacional PDDE.** A [entrada da auditoria](auditoria-operacional/README.md) reúne diretrizes, metodologia, missões, relatórios e retomada dos lançamentos institucionais.

**Radar Intelligence — memória e ambiente dos agentes.** [Mapa e preparação](radar-intelligence/README.md) reúne as fontes de continuidade já existentes, o uso de versões e dependências para reaproveitar análises e a preparação analítica isolada. [Esclarecimento do proprietário](DECISION_LOG.md#esclarecimento-da-adr-057--radar-intelligence-e-memória-compartilhada). O estado da entrega fica em [CURRENT_STAGE](CURRENT_STAGE.md); a rota operacional acima continua sendo a entrada para missões institucionais.

**Radar Intelligence — estudo exploratório de produto (08/12/2026).** [Reflexão e proposta](radar-intelligence/development/2026-12-08-product-proposal/README.md), com pesquisa, texto integral e Word original, versionados por solicitação do proprietário. Não é plano de execução aprovado.

**RADAR PDDE — experiência humana (08/12/2026).** [Análise funcional de usabilidade](audits/2026-12-08-human-ux-review/README.md), baseada no código atual e em navegação autenticada: encontrabilidade, continuidade entre escolas, organização de filtros, leitura de tabelas e hierarquia visual. Estudo de propostas; nenhuma alteração funcional foi implementada.

**FRENTE VIGENTE EM 25/11/2026:** [continuidade e protocolo](continuity/prontuario-t0-t6/README.md) · [checkpoint único](continuity/prontuario-t0-t6/CHECKPOINT.md) · [decisões e contribuições](continuity/prontuario-t0-t6/registry.json). T0–T5 estão publicados; o [PR #565](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/565) e o checkpoint registram merge, migration 69 e T5 ativo. A continuidade cobre as lacunas posteriores e a [D023 — registro remoto sistemático e usabilidade humana permanente](continuity/prontuario-t0-t6/D023_CONTINUIDADE_REMOTA_E_USABILIDADE.md), aplicada na política, catálogo, método e gate existentes. Revalidar ambiente quando necessário, sem repetir releases concluídas.

**Arquivo histórico — registro de 14/11 (não é rota vigente):** [contrato funcional de destino](reference/PRONTUARIO_CORRECAO_CONTRATO.md), [plano integrado original](superpowers/plans/2026-11-14-prontuario-visual-correcao-integrada.md) e [handoff original](handoff/2026-11-14-prontuario-correcao-integrada.md). Estes arquivos preservam contexto e decisões; execução corrente segue o checkpoint acima.

**Cobertura horizontal pós-upgrade (candidato de 23/10):** o
[PR #484](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/484)
integrou a auditoria histórica, a matriz viva e a rota de agentes à
`main@1cd0543db00585fe7d0e979fa685c6415480c629`.
A nova
[triagem individual B1–B3](audits/2026-10-23-capability-triage-b1-b3.md) e a
[reconciliação B4](audits/2026-10-23-capability-triage-b4.md)
registram decisões para **26/26 dependências diretas** no
[controle de oportunidades](TECHNOLOGY_CAPABILITIES_TRACKER.md), mas esta
segunda rodada só estará integrada quando seu próprio PR for homologado.
O aprofundamento F01–F15 **não** foi encerrado pela cobertura de pacotes.

**Programa de aproveitamento de capacidades (roteiro vivo, 23/10):**
[matriz de cobertura de todas as 26 dependências e carteira de aprofundamentos](TECHNOLOGY_CAPABILITIES_TRACKER.md),
vinculada à [issue #481](https://github.com/WilsonMPeixoto-2/RADARPDDE/issues/481).
Essa matriz complementa, sem substituir, a auditoria histórica A0–A9:
cada pacote precisa de decisão individual sobre capacidades; cada investigação
profunda tem estado, prova e condição de retomada. Ela não cria 26 issues,
não altera regras de negócio e não afirma melhorias de desempenho.

**Retomada consolidada em 23/10/2026, após #478/#482/#483:** ler o
[checkpoint canônico atualizado](CURRENT_STAGE.md) e, para entender as decisões,
testes, contraprovas, mudanças de direção e limites da modernização de 22–23/10,
a [auditoria aprofundada A0–A9](audits/2026-10-23-modernization-decision-trace.md).
O A9 foi encerrado como pesquisa instrumental, **não como correção de performance**.
O #483 foi o hotfix de Zod; a issue #481 continua aberta na ordem original.
A auditoria é histórica e não substitui as regras de negócio e os documentos
canônicos. **Revalidar o HEAD, checks e ambiente antes de novos trabalhos.**

**Histórico da retomada anterior ao fechamento #482/#483:**

**Estado de retomada em 23/10/2026 (fotografia anterior aos merges #482/#483):** [`CURRENT_STAGE.md`](CURRENT_STAGE.md)
registra os merges #474, #476, #477, #475, **#479 e #480**. O
[relatório de continuidade](audits/2026-10-23-modernization-continuity-review.md)
confronta os pilotos históricos, preserva as falhas e mede a redução de um job
em relatórios documentais. O Knip profundo continua opcional;
[guia de interpretação](runbooks/KNIP_DEEP_DIAGNOSTIC.md). O **#479 protege apenas
a interface JS de identidade fiscal** por TypeScript, sem gate geral de
serviços, e o **#480 corrige o critério de captura E2E**, sem alteração de UI.
Não integrar integralmente branches antigas de auditoria nem reabrir a CLI #472.

**Histórico da manutenção, verificado em 22/10/2026:** [`CURRENT_STAGE.md`](CURRENT_STAGE.md)
registra o [merge do PR #472](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/472),
`main@caf2de3e`, CLI Supabase **2.121.0**, 19/19 workflows no candidato,
**8/8 checks de push pós-merge** e Vercel Production `READY` no deployment
`dpl_3yrGPc9tfMyyFsXrMzvRhxJP7dJs`. Supabase institucional
`ACTIVE_HEALTHY` (PostgreSQL 17.11.0.003), sem migrations nem mudanças
de permissões nesta entrega. [Prova causal e encerramento](evidence/2026-10-22-supabase-cli-grants/README.md).
O MSW 3 (#443), a sincronização escolar #427 e os upgrades do tooling
estão encerrados em seus escopos. [#446](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/446),
[#447](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/447) e Caso A da [#460](https://github.com/WilsonMPeixoto-2/RADARPDDE/issues/460)
continuam em investigação, não constituem melhorias integradas.
Os blocos datados a seguir preservam história, **não são fila de tarefas**.

**Reconciliação documental e saneamento de PRs concluídos em 08/10/2026.** O [PR #431](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/431) foi integrado; [CURRENT_STAGE.md](CURRENT_STAGE.md) descreve a prioridade atual de verificação do produto. O [relatório original](audits/2026-10-08-reconciliacao-planos-demandas.md) e o [checkpoint de governança](audits/2026-10-08-governanca-prs-pos431.md) preservam critérios, históricos e limites.

**Encerramento atualizado em 19/10:** as sete correções delimitadas da Etapa 5 foram
encerradas pelo #438; a ordenação do Prontuário foi integrada e publicada pelo #448.
O [handoff da Etapa 5](audits/2026-10-11-controller-journey/HANDOFF.md) é histórico.
[CURRENT_STAGE.md](CURRENT_STAGE.md) registra evidências e residuais; não há handoff
de execução corrente designado. Isso não encerra a auditoria ampla A–N ou o desempenho sistêmico.

**Manutenção de 21/10:** Prettier #462, Actions #444, Supabase JS #457,
medição E2E #463, Playwright #461, portas de CI #467, acessibilidade #466 e
Axe #464 foram integrados. A [reconciliação de tooling](evidence/2026-10-21-tooling-mobile-reconciliation.md)
preserva SHAs, provas, falhas iniciais e limites de publicação. É evidência datada,
não nova autoridade funcional; [CURRENT_STAGE.md](CURRENT_STAGE.md) mantém o estado
mutável. A issue #460 continua aberta apenas para os casos não resolvidos, sem
reabrir a medição geométrica já corrigida no #463.

**MSW 3, avaliação histórica de 21/10 (integrado no #443):** [evidência do harness de rede](evidence/2026-10-21-msw3-network-harness.md), incluindo a contraprova da opção renomeada e os quatro cenários originais. CI/publicação do HEAD final no #443; não representa melhoria de runtime ou fluidez.

**Continuação de 21/10:** dependency-cruiser 18.7.0 (#469), ESLint 10.13.0
(#470) e Knip 6.42.1 (#471) mantêm configurações e runtime. As provas locais,
falhas iniciais e composição estão indexadas em [CURRENT_STAGE.md](CURRENT_STAGE.md);
CI e publicação devem corresponder ao HEAD final de cada PR. Não atribuir
melhora de fluidez a atualizações de ferramentas de análise.

**Classe documental:** Canônico — índice e rota de leitura  
**Atualizado em:** 23 de outubro de 2026

## 1. Rota obrigatória

A documentação possui uma única porta de entrada. Não começar por plano, auditoria, PR ou handoff antigo.

Ordem:

1. [`../AGENTS.md`](../AGENTS.md) — regras de trabalho e precedência;
2. [`reference/SYSTEM_CANONICAL_MODEL.md`](reference/SYSTEM_CANONICAL_MODEL.md) — modelo integrado do produto: superfícies, perfis, entidades, fluxos, estados, autoridades, diferenças deliberadas e invariantes;
3. [`reference/PRODUCT_SURFACE_CATALOG.md`](reference/PRODUCT_SURFACE_CATALOG.md) — modelo mental do usuário: finalidade de cada tela, jornada, hierarquia visual, encontrabilidade e papel de cada superfície;
4. [`CURRENT_STAGE.md`](CURRENT_STAGE.md) — estado funcional, prioridade e evidências de encerramento/publicação;
5. **handoff corrente explicitamente apontado em `CURRENT_STAGE.md`, quando houver** — contexto detalhado da frente ativa, sem ganhar autoridade funcional sobre o modelo canônico;
6. [`reference/ENGINEERING_METHOD.md`](reference/ENGINEERING_METHOD.md) — método permanente de engenharia;
7. [`reference/FRONTEND_USER_VALIDATION_GATE.md`](reference/FRONTEND_USER_VALIDATION_GATE.md) — gate permanente de jornada real pelo frontend;
8. [`reference/STATUS_DOCUMENTOS.md`](reference/STATUS_DOCUMENTOS.md) — validade documental e separação entre vigente, gerado, histórico e superado;
9. [`reference/FUNCTIONAL_CONTRACT_MATRIX.md`](reference/FUNCTIONAL_CONTRACT_MATRIX.md) e JSON fonte — operações ponta a ponta quando a frente tocar operação mapeada;
10. ADRs e referências especializadas da área afetada;
11. planos, auditorias, demais handoffs e evidências históricas apenas para compreender o seu momento/SHA.

**Estado funcional corrente:** A + B + C, #397, Fases 1/2 de autonomia/retificação e
#410/#427 estão concluídos. O follow-up de testes #429 também foi integrado.
O escopo original NAV-01/UX-04 entrou pelo #376. As sete correções do #438 e a
ordenação do #448 estão encerradas no escopo registrado em CURRENT_STAGE.
Os indicadores mensais permanecem suspensos; #394 não é uma implementação aprovada.
PROD-UX-08, IDs/readiness e objetivos antigos da Fase D devem ser qualificados
individualmente. Os handoffs #410/#427/#429 e da Etapa 5 são históricos;
não há handoff de execução corrente designado.
A [evidência de publicação](evidence/2026-10-07-aggregate-school-sync/README.md)
preserva certificação, benchmark e limites da sincronização agregada.

O [PR #386](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/386) e o merge funcional `e6b692a97dd5148877c788da11e0c8ae4c8fcd19` registram o encerramento da C3. Commits posteriores exclusivamente documentais podem avançar a `main` e gerar novo deployment sem reabrir a Fase C. Quando o SHA do head ou o deployment ativo importarem para uma nova entrega, verificá-los ao vivo.

Não retomar a antiga fila #378 nem transformar textos pré-merge em pendências atuais.

## 2. Função de cada documento canônico/vigente

**Navegadores e guias de diagnóstico para agentes:**
[AGENT_BROWSER_MCP.md](runbooks/AGENT_BROWSER_MCP.md) descreve Playwright MCP,
sessão autenticada e Chrome DevTools MCP, com os sete guias oficiais versionados,
diagnóstico no endereço real de Production e conexão ao Chrome com login.
Inclui `npm run check:production` e roteiro para investigar e validar melhorias.
É tooling do agente, separado do runtime.

| Documento | Função |
|---|---|
| `AGENTS.md` | roteador obrigatório e regras de trabalho |
| `reference/SYSTEM_CANONICAL_MODEL.md` | mapa integrado do sistema e seus contratos funcionais |
| `reference/PRODUCT_SURFACE_CATALOG.md` | leitura do produto pelo usuário e contrato das superfícies |
| `CURRENT_STAGE.md` | estado funcional, prioridade e evidência de encerramento |
| handoff corrente indicado por `CURRENT_STAGE.md` | contexto detalhado temporário da frente ativa |
| `reference/ENGINEERING_METHOD.md` | método de investigação, implementação e revisão |
| `reference/FRONTEND_USER_VALIDATION_GATE.md` | prova obrigatória pela interface real |
| `reference/STATUS_DOCUMENTOS.md` | validade e classificação da documentação |
| `DECISION_LOG.md` + ADRs | decisões duráveis e especializações |
| matriz funcional JSON/MD | contrato operacional executável/gerado |

O objetivo é impedir que o mesmo assunto volte a ser reconstruído a partir de documentos parcialmente sobrepostos ou apenas pelo código de uma função isolada.

## 3. Fontes de verdade

Para saber o que existe de fato:

1. código do SHA analisado;
2. Supabase/Auth/RLS/RPCs/Edge Functions e dados efetivos;
3. artefato Vercel do ambiente analisado;
4. decisões funcionais vigentes;
5. testes atuais que representam o contrato vigente;
6. documentação canônica/vigente;
7. históricos, planos e memória de conversa.

Documentação antiga não redefine o código. Quando há divergência, investigar qual fonte está desatualizada antes de alterar o produto.

## 4. Princípios funcionais e arquiteturais consolidados

O modelo detalhado está em `SYSTEM_CANONICAL_MODEL.md`; a finalidade humana das telas está em `PRODUCT_SURFACE_CATALOG.md`. Em resumo:

- Supabase é a persistência canônica de Production;
- memória/cache local pode acelerar o frontend quando funciona como projeção descartável e converge para o Supabase;
- no modo remoto, `localStorage` não deve virar banco operacional concorrente nem mascarar falha de persistência;
- coleções operacionais crescentes devem ser consultadas por contexto/limite, não reintroduzidas no bootstrap global;
- competência global usa `RadarCompetenceContext`;
- Pendências é passivo transversal;
- página de Pendências mede antiguidade histórica e Dashboard/Carteira podem medir tempo da ação corrente;
- bonificação, análise técnica e Pendência são dimensões independentes;
- NF usa análise/Pendência individual por `registered_invoice_id`, com bonificação agregada;
- `a_identificar` novo nasce `Incorreto + Pendência` atomicamente;
- `boleto_internet` é tipo de gasto de NF, apenas Educação Conectada;
- Consulta Assessoria é individual por NF de serviço;
- `Inventariada` é terminal;
- commit remoto confirmado e sincronização local são fronteiras diferentes;
- performance não é autoridade de negócio;
- diferença de projeção entre telas só é defeito quando contradiz a finalidade confirmada daquelas superfícies;
- mudança que afeta usuário exige validação pela interface real.

## 5. Documentação especializada vigente

Consultar conforme a área materialmente afetada:

- [`handoff/2026-10-01-controller-type-retification.md`](handoff/2026-10-01-controller-type-retification.md) — **histórico concluído**, Fase 2 e UX integradas pelo #404; ver também o relatório de evidências da publicação;
- [`handoff/2026-09-30-pos-publicacao-pr397-retomada.md`](handoff/2026-09-30-pos-publicacao-pr397-retomada.md) — histórico da publicação concluída do #397 e evidências reutilizáveis;
- [`evidence/2026-09-30-pr397-production-release/README.md`](evidence/2026-09-30-pr397-production-release/README.md) — evidência concluída de merge, SQL, deployment, smoke e restauração; JSONs sem dados operacionais ou segredos;
- [`handoff/2026-09-30-pr397-independencia-despesas-bonificacao.md`](handoff/2026-09-30-pr397-independencia-despesas-bonificacao.md) — histórico do candidato #397, com reclassificação após a publicação;
- [`decisions/ADR-055-independencia-despesas-bonificacao.md`](decisions/ADR-055-independencia-despesas-bonificacao.md) — decisão vigente sobre independência dos ciclos e propriedade de campos;
- [`handoff/2026-09-28-prod-ux-08-drawer-clipping.md`](handoff/2026-09-28-prod-ux-08-drawer-clipping.md) — histórico da demanda PROD-UX-08, a reproduzir na versão atual antes de correção;
- [`handoff/2026-09-28-prod-func-09-date-business-investigation.md`](handoff/2026-09-28-prod-func-09-date-business-investigation.md) — handoff histórico concluído de PROD-FUNC-09, integrado pelo PR #392 e confirmado em Production sem nova escrita;
- [`handoff/2026-09-27-post-abc-expense-baseline-audit.md`](handoff/2026-09-27-post-abc-expense-baseline-audit.md) — handoff histórico concluído da baseline pós-A+B+C da jornada Despesa a identificar/Pendências;

- [`evidence/2026-09-27-phase-c3-codeql.md`](evidence/2026-09-27-phase-c3-codeql.md) — evidência técnica histórica da entrega C3 e dos dois achados CodeQL;
- [`evidence/2026-09-27-pr378-tooling/DESIGN_TOOLING.md`](evidence/2026-09-27-pr378-tooling/DESIGN_TOOLING.md) — avaliação datada de ferramentas para evolução visual; **leitura obrigatória quando a fila corretiva atual encerrar e antes da próxima frente ampla de layout/design**; sem adoção automática de bibliotecas;
- [`handoff/2026-09-26-tooling-modernization-a-b.md`](handoff/2026-09-26-tooling-modernization-a-b.md) — **histórico concluído** da modernização de tooling A/B;
- [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md) — referência funcional/arquitetural detalhada; **afirmações temporais de PR, SHA, fila ou deployment nele não representam o estado corrente e cedem ao estado efetivo e a `CURRENT_STAGE.md`**;
- [`handoff/2026-09-25-desktop-expense-journey.md`](handoff/2026-09-25-desktop-expense-journey.md) — **handoff histórico concluído** da jornada desktop de Despesa a identificar;
- [`handoff/2026-09-19-performance-sync-modernization.md`](handoff/2026-09-19-performance-sync-modernization.md) — histórico concluído da modernização de performance/sincronização;
- [`decisions/ADR-054-sincronizacao-operacional-realtime.md`](decisions/ADR-054-sincronizacao-operacional-realtime.md) — decisão vigente sobre invalidação Realtime entre sessões;
- [`DECISION_LOG.md`](DECISION_LOG.md) — decisões duradouras;
- [`architecture/`](architecture/) — contratos arquiteturais específicos;
- [`decisions/`](decisions/) — ADRs;
- [`reference/VERCEL_OBSERVABILITY.md`](reference/VERCEL_OBSERVABILITY.md) — integração e validação de Web Analytics/Speed Insights em Production; registra também o fechamento do #416 e evita reintrodução de dependência redundante;
- [`reference/SUPABASE_DATA_DICTIONARY.md`](reference/SUPABASE_DATA_DICTIONARY.md) — dicionário de dados;
- [`reference/SUPABASE_PERMISSIONS_MATRIX.md`](reference/SUPABASE_PERMISSIONS_MATRIX.md) — matriz de permissões;
- [`reference/TEST_GOVERNANCE.md`](reference/TEST_GOVERNANCE.md) — interpretação dos testes.

## 6. Histórico

Diretórios como `audits/`, `handoff/`, `superpowers/plans/`, `evidence/` e `history/` preservam rastreabilidade. Eles não formam uma fila implícita de execução.

A única exceção temporária é o **handoff corrente** explicitamente nomeado por `CURRENT_STAGE.md`. Quando a frente encerrar, ele volta a ser histórico sem reescrita retrospectiva.

R1–R9 são identificadores históricos. A classificação atual pertence exclusivamente a `CURRENT_STAGE.md`.

Auditorias de candidato pré-merge podem conter frases como “aguarda integração”. Depois do merge, essas frases permanecem como evidência histórica do momento em que o documento foi produzido e não devem competir com `CURRENT_STAGE.md`.

## 7. Regra de criação e manutenção da documentação

Novo documento canônico não pode ficar solto no repositório.

Na mesma entrega que criar ou alterar fonte canônica, atualizar quando aplicável:

1. `AGENTS.md`;
2. este índice;
3. `reference/STATUS_DOCUMENTOS.md`;
4. `reference/SYSTEM_CANONICAL_MODEL.md` se regra, autoridade, fluxo ou invariante mudar;
5. `reference/PRODUCT_SURFACE_CATALOG.md` se mudar finalidade, jornada, ação, encontrabilidade ou semântica visual de uma superfície;
6. `CURRENT_STAGE.md` se a mudança alterar estado/prioridade;
7. o vínculo de handoff corrente quando a frente mudar.

Documento histórico não deve ser reescrito para fingir atualidade. Deve ser preservado e, quando necessário, reclassificado por uma fonte canônica posterior.

- [Reconciliação causal da CLI Supabase — 22/10/2026](evidence/2026-10-22-supabase-cli-grants/README.md): defaults de grants, matriz nativa 2 × 2 e candidata #472.
