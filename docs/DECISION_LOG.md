> **Desdobramentos de decisões entre chats e releases:** [política de propagação e impactos](reference/DECISION_IMPACT_POLICY.md). Uma ADR não perde efeitos futuros quando apenas um componente foi implementado; registrar obrigações em outras superfícies. O [mapa inicial de T0–T6](continuity/prontuario-t0-t6/decision-impact.json) exemplifica o método e não substitui a totalidade deste registro.

# RADAR PDDE — Registro de decisões

**Atualizado em:** 14 de dezembro de 2026

Este documento registra decisões duradouras. Não é diário de commits. Uma decisão somente é substituída por decisão expressa com impacto e status documentados.

## Reconciliação das decisões após os hotfixes

O contrato terminal de Inventário está vigente e implementado pelo #265: salvar/editar NF preserva Inventariada e metadados históricos; forward rejeita esse estado; o banco impede UPDATE que o rebaixe. As transições legítimas anteriores e row_version permanecem. Não criar uma segunda correção para as mesmas rotas.

As menções seguintes ao plano R1–R9 registram o planejamento de 03/09. A fila atual depende do código e de CURRENT_STAGE.md. Os PRs #271/#272 foram integrados em 06/09/2026, respectivamente nos merges `c8549f61fddb3827ba4b9640b59040e2c51f22be` e `54fa1ddfd6869c4fc1cfe70b60b365d4be9053e6`. A [auditoria daquele candidato](audits/2026-09-06-pr272-inventory-auth-review.md) permanece histórica; seus limites não devem ser confundidos com PR ainda aberto. O [mapa de reconciliação de 08/10](audits/2026-10-08-reconciliacao-planos-demandas.md) distingue entregas posteriores e residuais, sem substituir contratos de negócio.

## Convenções

- **Aprovada:** vigente;
- **Aprovada e implementada:** vigente e refletida no produto;
- **Cumprida:** gate ou condição já satisfeita;
- **Substituída:** outra decisão passou a prevalecer;
- **Revogada:** deixou de valer;
- **Proposta:** depende de decisão.

---

## ADR-001 — Contrato único de repositório

**Status:** Aprovada e implementada; contingência de Production refinada pela ADR-045

`LocalStorageRepository` e `SupabaseRepository` implementam o mesmo contrato. Interface e serviços não dependem do mecanismo concreto.

**Consequência atual:** Supabase é canônico em Production. LocalStorage permanece para desenvolvimento e testes explicitamente configurados; Production não usa fallback local silencioso.

---

## ADR-002 — Production permanece local

**Status:** Substituída pela ADR-023

Production permaneceu local durante o gate de pré-conexão. A decisão cumpriu sua finalidade de proteção e não representa o ambiente atual.

---

## ADR-003 — Primeira conexão em Preview exclusivo

**Status:** Substituída pela ADR-023 quanto ao estágio; vigente como regra de ativação

Mudança nova de infraestrutura deve ser validada primeiro em ambiente isolado. Preview aprovado não autoriza automaticamente Production.

---

## ADR-004 — Quatro perfis funcionais visíveis

**Status:** Aprovada e implementada

O seletor operacional apresenta Controlador, Assistente de Verbas Federais, SME (Gestão) e Equipe de Inventário. `technical_admin` não é quinto perfil funcional visível.

---

## ADR-005 — Administrador técnico separado da Assistente

**Status:** Aprovada e implementada

`technical_admin` opera infraestrutura, perfis, escopos, importações e auditoria. Não recebe identidade nem operação cotidiana da Assistente.

---

## ADR-006 — Assistente lidera e administra a equipe da CRE

**Status:** Aprovada e implementada

A Assistente pode cadastrar, editar, convidar, desativar e redistribuir Controladores e integrantes do Inventário dentro do escopo autorizado, com efeitos em persistência, Auth e auditoria.

A atribuição anterior de manutenção cotidiana à SME está substituída.

---

## ADR-007 — Cadastro de integrante inclui convite e conta

**Status:** Aprovada e implementada

O cadastro cria ou atualiza diretório, conta Auth, perfil e vínculo funcional, impede duplicidade e registra auditoria. Desativação bloqueia acesso e preserva histórico. Falha parcial exige compensação.

---

## ADR-008 — Gestão de contas ocorre em backend protegido

**Status:** Aprovada e implementada

O navegador chama Edge Function autenticada. Auth Admin e RPCs privilegiadas permanecem server-side. `service_role` ou segredo equivalente nunca chega ao frontend.

---

## ADR-009 — SME exerce acompanhamento gerencial

**Status:** Aprovada

A SME acompanha CREs, dados consolidados e parâmetros autorizados. Não substitui a Assistente na gestão cotidiana da equipe da CRE. O recorte operacional é detalhado pela ADR-022.

---

## ADR-010 — Exclusão física é técnica e excepcional

**Status:** Aprovada e implementada

Remover integrante na interface significa desativação lógica, redistribuição quando necessária, bloqueio de acesso e auditoria. `DELETE` físico permanece excepcional e técnico.

---

## ADR-011 — Operações compostas são atômicas

**Status:** Aprovada e implementada

Mudanças interdependentes usam transação ou RPC: competências, escola e programas, verificação e log, reanálise, nota, bem, Gestão de Equipe, importação, promoção e rollback.

---

## ADR-012 — Migração de dados progressiva e reversível

**Status:** Aprovada

Fluxo obrigatório:

```text
snapshot → validação → plano → dry-run → staging
         → retomada → reconciliação → promoção atômica
         → reconciliação do destino → rollback comprovado
```

Seed local não é dado institucional e não é aplicado implicitamente em ambiente remoto.

---

## ADR-013 — Concorrência otimista explícita

**Status:** Aprovada e implementada

Registros mutáveis usam `row_version`. Conflitos não são sobrescritos silenciosamente; o usuário deve reavaliar o estado atual.

---

## ADR-014 — Vercel Preview usa build prebuilt verificado

**Status:** Aprovada

Preview conectado deve usar build verificado e manifesto próprio. Preview não usa `--prod` e não é promovido como artefato de Production.

---

## ADR-015 — GitHub, Vercel e Supabase são fontes operacionais

**Status:** Aprovada

O estado atual é determinado por código remoto, banco/autorização efetivos e deployment real. Memória de chat e documentos históricos não substituem verificação.

---

## ADR-016 — Alterações acompanham todas as camadas

**Status:** Aprovada

Mudança de ação, perfil ou fluxo exige verificar interface, serviço, persistência, migration/RPC, Auth/RLS, auditoria, testes, documentação e implantação.

---

## ADR-017 — Mobile preserva conteúdo e capacidade

**Status:** Aprovada

Responsividade pode reorganizar tabelas em cartões, mas não remover informações, filtros ou ações essenciais.

---

## ADR-018 — Correções pontuais não redefinem o estágio principal

**Status:** Aprovada

Hotfix visual ou textual não substitui automaticamente a frente estrutural vigente. `CURRENT_STAGE.md` controla a sequência operacional.

---

## ADR-019 — Não iniciar nova frente sem encerrar a anterior

**Status:** Aprovada

Cada sessão ou PR declara a tarefa como concluída, bloqueada, substituída ou parcialmente concluída, com itens restantes explícitos.

---

## ADR-020 — Dependências fixadas e atualizações intencionais

**Status:** Aprovada; risco conhecido atual refinado pela ADR-047

Versões permanecem fixadas e lockfile versionado. Nova biblioteca exige necessidade comprovada, análise de changelog e gates completos. A major operacional do Node deve ser deliberadamente fixada antes do release oficial.

---

## ADR-021 — Carteira organiza responsabilidade, não restringe colaboração

**Status:** Aprovada e implementada

A carteira define responsável principal, filtro inicial e priorização. Controladores podem atuar nas escolas da mesma `cre_scope`, preservando `schools.controller_id` e autoria real. Outra CRE exige exceção explícita.

---

## ADR-022 — Gestão SME separa consulta gerencial de operação

**Status:** Aprovada e implementada

Na Gestão SME:

- visão mensal e Prontuário exibem identificação e bonificação, sem análise técnica ou controles operacionais;
- Pendências são consultáveis, mas mutações operacionais são proibidas;
- Registros Internos exibem somente `actor_user_id = auth.uid()`;
- registros sem UUID de autor não são exibidos;
- Administrador técnico mantém leitura integral em sua visão técnica;
- simulação SME reproduz o recorte visual, sem alterar JWT.

A restrição é cumulativa em capacidades, handlers, serviços e RLS. Programas por exercício não integram esta decisão e exigem confirmação funcional própria.

---

## ADR-023 — Production usa Supabase como persistência canônica

**Status:** Aprovada e implementada; contingência refinada pela ADR-045

Production opera com:

```text
environment: production
dataMode: supabase-production
supabaseRepositoryEnabled: true
productionActivationApproved: true
```

Projeto autorizado: `scnryinorqeucbfkioxo`.

Auth, RLS, auditoria, concorrência, reconciliação e rollback permanecem obrigatórios. LocalStorage não é fallback automático de Production; a regra fail-closed é definida pela ADR-045.

---

## ADR-024 — Documentação segue código e ambientes

**Status:** Aprovada; ampliada pela ADR-042

Após mudança material, atualizar READMEs, estágio, contexto, decisões, inventários e handoffs. Quando houver divergência:

1. verificar código, migrations, banco e deployment;
2. corrigir a documentação;
3. não modificar código apenas para coincidir com documento antigo;
4. preservar históricos com classificação explícita;
5. regenerar artefatos pelo script canônico.

---

## ADR-025 — Competência mensal é contexto global único

**Status:** Aprovada e implementada; refinada pela ADR-044

Dashboard, Carteira, Competências, Prontuário, alertas, timeline e exportações consomem uma única competência ativa. Pendências Operacionais preserva a competência global como contexto, porém não a utiliza como filtro implícito da fila; essa exceção é detalhada na ADR-044.

---

## ADR-026 — Competências restantes de 2026 devem ser operacionalizadas

**Status:** Aprovada e implementada; método esclarecido pela ADR-032

Janeiro a dezembro de 2026 estão disponíveis aos perfis conforme permissões, preservando registros anteriores.

O objetivo foi cumprido com as doze competências existentes e alteração transacional de `closing_competence` para `2026-12`. Não houve migration adicional.

---

## ADR-027 — Histórico cronológico é projeção

**Status:** Aprovada e implementada

A timeline consolida verificações, pendências, tentativas, contatos, logs, notas e bens em leitura cronológica. Não cria tabela paralela quando os eventos já possuem entidades canônicas.

---

## ADR-028 — Excel exige certificação de paridade integral

**Status:** Aprovada e implementada

Relatórios Excel são produtos finais institucionais. A certificação percorre:

```text
estado canônico → modelo → workbook/OOXML → célula XLSX
```

O botão principal institucional gera XLSX, o Excel SME possui botão próprio e o CSV permanece fallback. Cada mudança material do gerador exige proteção automatizada e homologação humana no Excel desktop antes da publicação.

**Aplicação atual ao Excel SME:** o produto público possui 27 colunas A:AA. O template-fonte de 30 colunas é projetado com remoção exclusiva das posições K, R e Y. A versão atual foi aberta no Microsoft Excel desktop sem reparo e publicada pelos PRs nº 136 e 137.

---

## ADR-029 — Navegação de retorno preserva contexto operacional

**Status:** Aprovada e implementada

Telas de aprofundamento usam retorno contextual com competência, rota, filtros, rolagem e foco. Telas raiz não recebem botão redundante e modais continuam com Fechar/Cancelar.

---

## ADR-030 — Polimento visual preserva identidade e produto

**Status:** Aprovada

O acabamento pode melhorar hierarquia, espaçamento, legibilidade, ícones, botões, tabelas, cartões, estados e responsividade.

Não pode alterar paleta, logomarca, capacidades, nomenclatura canônica ou fluxos sem decisão específica.

---

## ADR-031 — Liberação oficial depende de gate cumulativo

**Status:** Aprovada

O sistema somente será declarado liberado após jornadas por perfil, avaliação mensal, timeline, exportações homologadas, desktop/mobile, segurança, backup/restauração, UAT, documentação e decisão formal.

A decisão final deve registrar: liberado, liberado com restrições ou não liberado com bloqueadores objetivos.

A ADR-041 esclarece que as jornadas devem provar o percurso ponta a ponta, não apenas telas ou camadas isoladas.

---

## ADR-032 — Disponibilização de competências reutiliza o contrato existente

**Status:** Aprovada e implementada

Quando as competências já existem e o requisito é alterar disponibilidade ou fechamento, reutilizar registros, `closing_competence`, datas e RPC/auditoria existentes. Migration adicional somente cabe quando houver mudança real de schema ou regra não representável.

**Aplicação histórica em 2026:** `closing_competence` foi alterada de `2026-05` para `2026-12`, quando o registro alcançou `row_version = 5`, sem migration nova. `row_version` é mutável e estava em 20 na consulta de 5 de agosto de 2026.

---

## ADR-033 — Divergência do histórico SME bloqueia nova migration

**Status:** Cumprida pela ADR-034

Enquanto os identificadores local e remoto da migration SME divergiam, novas migrations de Production ficaram bloqueadas. O SQL era idêntico e não podia ser reaplicado, renomeado ou mascarado por migration vazia.

---

## ADR-034 — Histórico SME reconciliado sem reaplicação de SQL

**Status:** Aprovada e implementada

O histórico remoto foi reconciliado para o identificador canônico:

```text
GitHub e Supabase Production: 20260728182226_sme_access_governance
identificador derivado 20260728190344: ausente
SHA-256 do SQL: cddda35f4cc08b92093071f888cf958ae052ae82775c91366e4d729434427f0e
```

A operação usou o mecanismo oficial `migration repair` para alterar somente o histórico. O SQL funcional não foi reaplicado. Production possuía 25 versões correspondentes em 5 de agosto de 2026.

**Evidência:** `docs/audits/2026-07-29-reconciliacao-migration-sme-evidencias.md`.

---

## ADR-035 — Node 26 e gate remoto por papel/viewport

**Status:** Revisada em 14/12/2026 por decisão do proprietário.

Node.js 26.x substitui a linha 24.x no projeto e nos builds da Vercel. Desenvolvimento e CI usam 26.15.0. A versão 24.24.0 atende exclusivamente ao produto histórico congelado em `d9bf67f7` no teste de comparação. O gate remoto sobe Supabase descartável e valida os papéis institucionais em Desktop Chrome, Pixel 7/Chromium e iPhone 15/WebKit, sem utilizar Production.

**Documento integral:** `docs/decisions/ADR-035-node24-e-gate-remoto.md`.

---

## ADR-036 — Backup restaurável e recurso pago do Supabase Auth

**Status:** Aprovada e implementada quanto ao gate disponível

Backup lógico e restauração são verificados em pilhas Supabase descartáveis, incluindo schema, dados, Auth e histórico de migrations. A proteção de senhas comprometidas não é requisito enquanto o projeto permanecer no plano Free e não houver autorização financeira.

**Documento integral:** `docs/decisions/ADR-036-backup-restauracao-e-recurso-pago-auth.md`.

---

## ADR-037 — Integridade de referências locais dos workflows

**Status:** Aprovada e implementada

Workflows devem falhar quando chamadas estáticas verificáveis apontarem para scripts, testes, configurações Playwright, scripts npm, diretórios de trabalho, cache manifests ou Actions locais inexistentes.

**Documento integral:** `docs/decisions/ADR-037-integridade-de-referencias-dos-workflows.md`.

---

## ADR-038 — Atualizações devem produzir integração pertinente

**Status:** Aprovada e implementada

Atualizar biblioteca, ferramenta ou Action apenas para alterar número de versão não basta quando a versão oferece capacidade útil ao RADAR. Cada atualização deve registrar motivo, recursos relevantes, integração adotada, recursos adiados, itens não aplicáveis e evidências.

Atualização somente de versão é aceitável quando o ganho concreto for correção, segurança, compatibilidade, suporte ou manutenção e a ausência de integração adicional estiver justificada.

**Documento integral:** `docs/decisions/ADR-038-atualizacoes-com-integracao-pertinente.md`.

---

## ADR-039 — Evolução tecnológica proativa orientada ao melhor resultado

**Status:** Aprovada

Toda correção, melhoria de layout, mudança de fluxo ou nova capacidade deve avaliar se a tecnologia atual limita o resultado possível.

Propor não significa instalar. Adoção depende de aprovação, branch isolada, versão fixada, análise, gates completos e implantação controlada.

**Documento integral:** `docs/decisions/ADR-039-evolucao-tecnologica-proativa.md`.

---

## ADR-040 — Garantia operacional contínua de Production

**Status:** Aprovada e implementada quanto às fases 1 e 2

Production possui monitor recorrente de commit, manifesto, shell, assets, gate de autenticação, bloqueio anônimo e preflight das Edge Functions. Falha confirmada cria ou atualiza incidente automático; recuperação confirmada encerra o incidente.

Integrada pelos PRs nº 139 e 140.

**Documento integral:** `docs/decisions/ADR-040-garantia-operacional-contínua.md`.

---

## ADR-041 — Confiabilidade funcional ponta a ponta

**Status:** Aprovada

Função crítica somente é considerada concluída quando interface, evento, serviço, repositório, backend, Auth/RLS, persistência, retorno, renderização, releitura e compensação forem comprovados.

A próxima frente deve criar matriz `perfil × tela × ação × backend × permissão × evidência`, seguida de smoke autenticado e provas controladas de escrita.

**Documento integral:** `docs/decisions/ADR-041-confiabilidade-funcional-ponta-a-ponta.md`.

---

## ADR-042 — Reconciliação documental baseada nas fontes remotas

**Status:** Aprovada

Documentação corrente deve ser reconciliada com código, Supabase, Vercel, PRs e evidências. PR aberto não é integrado; Preview não é Production; migration em branch não altera a contagem remota; evidência datada não substitui estado atual.

**Documento integral:** `docs/decisions/ADR-042-reconciliacao-documental-remota.md`.

---

## ADR-043 — Desativação de Controlador exige carteira previamente zerada

**Status:** Aprovada e implementada

A Gestão de Equipe adota sequência obrigatória em duas etapas: as escolas são primeiro transferidas para outro Controlador pelos recursos de alocação individual ou em lote; somente após a carteira atingir zero o comando de desativação é habilitado.

A desativação não redistribui escolas. Ela desativa o acesso e remove a pessoa dos diretórios operacionais, preservando os registros históricos. A regra é protegida na interface, no serviço de aplicação, na Edge Function e na RPC transacional.

---

## ADR-044 — Pendências Operacionais usa visão transversal entre competências

**Status:** Aprovada, implementada e publicada em Production

A competência mensal continua sendo o contexto global único do RADAR PDDE e permanece visível durante a navegação, porém **não limita implicitamente a fila de Pendências Operacionais**.

Por padrão, a página apresenta o passivo de todas as competências e o filtro local inicia em `Todas as competências`. Pendências ativas priorizam as mais antigas; estados encerrados priorizam os acontecimentos mais recentes.

Abrir o detalhe não altera a competência global. Ao seguir para o Prontuário, a competência de origem da pendência volta a ser aplicada.

**Documento integral:** `docs/decisions/ADR-044-pendencias-passivo-transversal.md`.

---

## ADR-045 — Production é fail-closed e não publica seed institucional

**Status:** Aprovada e implementada

Production opera exclusivamente com a configuração remota autorizada. Falha, ausência ou inconsistência de configuração Supabase não pode ativar fallback silencioso para LocalStorage/seed.

O build de Production sanitiza os dados iniciais de escolas/controladores usados no desenvolvimento para que eles não façam parte do bundle público institucional.

LocalStorage, fixtures e seeds descartáveis permanecem disponíveis apenas para desenvolvimento/testes explicitamente configurados.

**Documento integral:** `docs/decisions/ADR-045-production-fail-closed.md`.

---

## ADR-046 — Escritas operacionais usam retorno autoritativo, reconciliação incremental e diagnóstico local

**Status:** Aprovada; implementação incremental avançada; lacunas remanescentes reclassificadas pela reauditoria source-first de 03/09

O caminho normal das escritas inline bem-sucedidas usa feedback imediato, persistência/RPC, retorno autoritativo, incorporação incremental e reconciliação localizada. `renderProntuario()` integral permanece fallback para bootstrap, navegação, erro, retorno incompleto ou inconsistência não reconciliável.

Operações semanticamente idênticas são idempotentes e não devem gerar nova persistência, `row_version` ou log sem mudança real.

O diagnóstico iniciado em 24/08 foi parcialmente superado por entregas posteriores: o submit imediato possui guard, `invoice-effects.js` planeja efeitos e o no-op semântico já existe. A reauditoria de 03/09 encontrou três lacunas atuais: decisões de consistência ainda são injetadas por `operational-write-performance.js`; falta idempotência durável de intenção no save de NF; e o save/remove normal ainda não converge integralmente pelo resultado remoto sem refresh/render completo. O plano source-first trata isso em **R1, R3 e R5**, reaproveitando DataService/StatePort existentes.

A instrumentação local pode medir `click`, `feedback`, RPC, aplicação e estabilização por probe limitada em memória, sem telemetria externa nem dados de negócio. Falha do diagnóstico é fail-open.

`fast-check`, MSW e `dependency-cruiser` permanecem ferramentas de desenvolvimento/teste; Performance API/PerformanceObserver nativos sustentam a medição local.

**Documento integral:** `docs/decisions/ADR-046-escritas-operacionais-incrementais-e-observaveis.md`.

---

## ADR-047 — Vulnerabilidades conhecidas são acompanhadas sem atualização forçada

**Status:** Aprovada

As duas vulnerabilidades moderadas conhecidas na cadeia transitiva ExcelJS/UUID são risco conscientemente aceito no estado de 23/08/2026.

Não executar `npm audit fix --force`, alteração rompente de ExcelJS ou troca oportunista de biblioteca apenas para zerar o relatório. O gate continua bloqueando severidade `high` ou superior.

Reavaliar quando houver correção compatível, aumento de severidade/exposição, caminho materialmente explorável, mudança do contrato Excel ou nova exigência institucional de segurança.

**Documento integral:** `docs/decisions/ADR-047-vulnerabilidades-conhecidas-acompanhamento-sem-atualizacao-forcada.md`.

---

## ADR-048 — Plano pós-PR #200 usa execução incremental e revisão adversarial

**Status:** Aprovada quanto ao método incremental/adversarial; sequência operacional de 26/08 posteriormente substituída

O plano de 26/08/2026 substituiu o plano de 24/08 naquele checkpoint. Sua ordem numerada abaixo é histórica e foi posteriormente substituída pelo plano source-first de 03/09; permanecem vigentes o método de revalidar premissa, escrever RED, limitar o diff, revisar adversarialmente e provar gates. O PR #199 permanece como registro histórico do planejamento inicial e o PR #200 como primeiro hotfix funcional já integrado.

A ordem aprovada é:

```text
G0 → PR1 → PR2 → PR3.1 → PR3.2 → PR3.3 → PR4 → PR5
→ PR6 → PR6B → PR7A → PR7B → PR8A → PR8B
→ PR9A → PR9B → PR9C → encerramento
```

Cada entrega deve revalidar a premissa, demonstrar RED, implementar a menor correção suficiente, buscar consumidores fora dos arquivos previstos, passar por revisão adversarial independente, cumprir gates proporcionais e registrar publicação/reversão antes da próxima entrega.

Decisões específicas incorporadas:

- PR5 fortalece IDs persistentes sem atribuir a duplicidade atual ao fallback de `InvoiceService`; produtores dependentes exclusivamente de `Date.now()` serão eliminados após inventário, incluindo `DirectoryService`;
- PR3 é dividido em PR3.1, PR3.2 e PR3.3, com gates próprios;
- PR8 é dividido em PR8A e PR8B;
- PR9C só define orçamento por hipótese depois do baseline e do ruído medidos em PR9A/PR9B;
- `web-vitals` e `Server-Timing` são possibilidades condicionais posteriores ao PR9A, não tarefas antecipadas, e não autorizam telemetria externa.

Exclusões definitivas desta frente:

- antigo item 20 da auditoria, sobre autoridade server-side mais ampla;
- proteção de senhas vazadas no Supabase Auth;
- PR #195;
- deduplicação de NF por conteúdo.

**Documentos integrais:** `docs/handoff/2026-08-26-retomada-plano-mestre-pos-pr200.md` e `docs/superpowers/plans/2026-08-26-plano-mestre-correcoes-pos-auditoria.md`.

---

## ADR-049 — Boleto de pagamento de Internet como documento exclusivo de Educação Conectada

**Status:** Histórica; superada no modelo ativo pelos PRs #208/#209 e especializada pelo ADR-050

`boletoInternet` integra a bonificação e a análise técnica somente em `CONECTADA`. A categoria aceita `Sim`, `Não` e `Não se aplica`; `Incorreto` usa a Pendência documental atômica existente. Ela não cria Nota Fiscal, bem, efeito financeiro ou Consulta Assessoria.

Todos os caminhos públicos de escrita devem rejeitar a chave fora de Educação Conectada, inclusive bonificação, análise, retificação e abertura de Pendência.

Consolidações conectadas anteriores à chave permanecem válidas por projeção `Não se aplica / Correto`, sem backfill nem materialização durante a leitura. Registros ainda não consolidados precisam avaliar a categoria explicitamente. O Excel SME permanece com 27 colunas.

**Documentos:** `docs/architecture/avaliacao-mensal.md` e `docs/handoff/2026-08-27-hotfix-boleto-internet.md`.

**Regra sucessora vigente:** `boleto_internet` é tipo de gasto dentro de `notaFiscal`, exclusivo de `CONECTADA`. A chave documental `boletoInternet` não possui linha, bonificação, análise ou Pendência autônoma e não deve ser recriada.

## ADR-050 — Análise e Pendência individual por registro de Notas Fiscais

**Status:** Aprovada, integrada e publicada pelo PR #211

`notaFiscal` permanece agregada para bonificação, mas análise técnica e Pendência são individuais por `registered_invoice_id`. `a_identificar` nova nasce `Incorreto + Pendência` atomicamente; identificação posterior ocorre em **Pendências → Registrar novo envio**, preservando o ID.

Consulta Assessoria também é individual por NF de serviço. Pendência da NF A não bloqueia a NF B. O lookup genérico por documento não é válido para esse fluxo; `Incorreto` é confirmado pela operação atômica, e o `InvoiceService` impede alterações comuns enquanto a própria NF possui Pendência ativa.

Novo envio e reanálise fiscal ou de Assessoria exigem a Pendência e a tentativa reais, no estado correto e com versão esperada. A reanálise usa a tentativa mais recente ainda não analisada e não pode reescrever o conteúdo enviado pela escola. Identificação como bem permanente cria patrimônio novo e correspondente; não reaproveita bem anterior nem aceita vínculo oculto em outro tipo.

A classificação de Production foi refinada por autoria: dos 20 `a_identificar` anteriores ao contrato, 16 são legítimos de Controladores e foram preservados como **Registro legado** sem história inventada; 4 eram fixtures da conta técnica. A limpeza fail-closed removeu 12 despesas/NFs de teste e três Pendências fiscais genéricas dos cenários do hotfix.

A antiga decisão de reparar o Boleto 1234 foi superada porque boleto e Pendência foram comprovados como dados de teste. Ambos foram removidos pela limpeza, com logs preservados.

O resumo técnico fiscal continua derivado internamente, mas não aparece como etiqueta agregada no cabeçalho: os estados ficam nas linhas e o cabeçalho mostra bonificação e quantidade de Pendências. A reconferência visual posterior foi executada, originou o PR #214 e foi sucedida pelos refinamentos aprovados até o PR #249; mockups ou anotações anteriores não autorizam restaurar o layout superado.

**Documento integral:** `docs/decisions/ADR-050-analise-pendencia-individual-notas-fiscais.md`.  
**Evidência de dados:** `docs/evidence/2026-08-29-pr211-classificacao-dados-legados.md`.

---

## ADR-051 — Adiamento deliberado do hardening de escrita direta em registered_invoices

**Status:** Aprovada — implementação deliberadamente adiada

A auditoria pós-publicação do PR #211 confirmou o fluxo funcional normal e não encontrou corrupção atual em Production, mas identificou uma lacuna residual de integridade para tentativas de escrita direta em `registered_invoices`, especialmente nos campos `id`, `verification_id` e `source_context_key`.

Por decisão explícita do responsável pelo produto, essa blindagem adicional do Supabase **não será executada durante as frentes atuais de correção funcional**. Ela somente será retomada depois que todas as implementações previstas nesses planos estiverem concluídas e validadas.

Até esse gatilho, o estado é **risco conhecido, aceito temporariamente e adiado**, não “resolvido”. O tema não reabre o PR #211, não bloqueia o plano source-first e não deve ser transformado em gate de R1–R9.

**Documento integral:** `docs/decisions/ADR-051-adiamento-hardening-registered-invoices.md`.

---

## Evento pós-ADR-050 — fechamento visual pelo PR #214

A inspeção visual final do hotfix de Notas Fiscais identificou overflow horizontal da grade individual em desktop de 1280 px. O defeito não alterava as regras funcionais, mas podia cortar/deslocar o controle **Enviada à Assessoria**.

O PR #214 ajustou exclusivamente a composição responsiva desktop, preservando as quatro áreas canônicas e adicionando regressão E2E de largura/alinhamento. Foi integrado em `main` no merge `cc842af7b7bc6341dab68aa55a533a2017923bcf` e publicado no deployment Vercel `dpl_33e4bM4z5YrbP5YGhfsr88pgwDPX`, `READY`.

Monitoramento de Production e homologação do Supabase passaram após a publicação. O Lighthouse móvel permanece dívida separada e não bloqueante.


---

## Evento pós-ADR-050 — correção de fronteira pelo PR #215

O teste manual pós-publicação encontrou falha real ao abrir Pendência a partir de análise individual `Incorreto` em Nota Fiscal e Consulta Assessoria. A causa foi a duplicação indevida de `row_version` como `payload.rowVersion` na fronteira canônico → legado → adapter.

O PR #215 corrigiu a fronteira sem alterar a ADR-050: versão otimista permanece top-level, payloads de negócio não carregam chaves de versão, Production foi limpa pela migration `20260830223000_payload_row_version_boundary` e as RPCs de abertura passaram a ignorar somente essas chaves técnicas nas comparações de payload.

Após a correção, Production ficou com 44 migrations, zero contaminação de versão nos payloads auditados e os dois fluxos originalmente falhos foram comprovados por smokes transacionais reais com rollback.

Merge funcional: `19ba20cb7b8a8415070d4a8711a8af0eb23e1fa7`.  
Redeploy operacional: `24e1934541b92e4399798556c05fd164c9c43801`.  
Vercel Production: `dpl_TXwRPK2Sv72u5HtQVF3Z7ejJby3k`, `READY`.

---

## ADR-052 — Autoridade única e contrato executável para fluxos críticos

**Status:** Aprovada e implementada nos fluxos críticos atuais; expansão sistêmica de readiness ainda pendente

Fluxo crítico P0/P1 deve possuir autoridade funcional explícita, cadeia de bootstrap tratada como contrato e prova executável de que a composição real foi instalada.

Consulta Assessoria fica explicitamente dividida por operação, não por duplicação de regra:

- edição ordinária: `InvoiceService.updateServiceAdvisory`;
- abertura `Incorreto + Pendência`: `service-advisory-pendency.js`;
- novo envio corretivo: `service-advisory-corrective-submission.js`;
- reanálise: `service-advisory-pendency.js`;
- persistência: RPC específica correspondente.

A CI deve falhar se o bootstrap deixar de instalar as extensões críticas, se a ordem funcional for invertida, se um módulo assumir silenciosamente responsabilidade de outro ou se a composição real no navegador não instalar os wrappers esperados.

**Documento integral:** `docs/decisions/ADR-052-autoridade-unica-fluxos-criticos.md`.


---

## ADR-053 — Comunicação externa não expõe o nome do sistema interno

**Status:** Aprovada e vigente

`RADAR PDDE` é a identificação do sistema interno de acompanhamento e pode aparecer em superfícies internas, documentação técnica, logs e materiais de uso do próprio sistema. O nome **não deve integrar textos gerados para comunicação oficial externa com unidades escolares**, incluindo e-mail, WhatsApp, ofício ou texto de cobrança copiado pelo usuário.

As mensagens externas devem se referir diretamente ao objeto administrativo pertinente, como PDDE, documentação, pendência ou unidade escolar, sem citar a ferramenta interna usada para produzir ou acompanhar a informação.

O gerador de cobrança deve terminar somente em **Atenciosamente**, sem assinatura automática de equipe ou do sistema. O contrato de testes deve impedir a reintrodução de `RADAR PDDE` no bloco de texto externo gerado.

**Aplicação inicial:** hotfix de 02/09/2026 no gerador de cobrança, removendo a expressão “no RADAR PDDE” da mensagem de ausência de pendências.

---

## Evento de governança — reconciliação do plano mestre em 03/09/2026

A execução futura do plano mestre de 26/08 foi reconciliada contra a `main`, Vercel Production e Supabase Production atuais.

Decisões de sequência:

- PR4 antigo foi superado pelo estado atual dos dados e não deve gerar migration automática;
- PR6B, PR7B e PR9B foram atendidos por caminhos posteriores e saem da fila de implementação;
- PR3, PR6, PR7A e PR8 permanecem parciais, com escopo reduzido ao que ainda falta;
- PR5, PR9A e PR9C permanecem pendentes reais;
- ADR-051 continua adiada até o fechamento funcional;
- decisões posteriores sobre BB Ágil N/A, individualização por NF, Boleto dentro de Notas Fiscais, comunicação externa, exportação de Pendências e ordem visual do PDDE Básico não podem ser revertidas pelo plano histórico.

Documento canônico: `docs/handoff/2026-09-03-reconciliacao-documental-e-plano-mestre.md`.


---

## Evento de governança — plano remanescente source-first em 03/09/2026

Depois da reconciliação documental, o código-fonte foi reaberto no SHA `18150cc9ef7e15e2e777041fce541b847af517e1` para verificar novamente o que ainda existe, sem inferir pendências pelos checkboxes do plano de 26/08.

A reauditoria decidiu:

- usar fases **R1–R9**, que não correspondem a números de Pull Request do GitHub;
- executar **R1 antes do readiness**, porque `operational-write-performance.js` ainda injeta decisões de consistência;
- preservar `RadarProductExtensionsReady`, `radar:application-services-ready` e ADR-052;
- combinar em R3 a idempotência durável do save com **uma única RPC v2 já capaz de devolver resultado remoto completo**;
- reaproveitar `DataService.remoteResultIsAuthoritative`, `incrementalStateEntities` e `StatePort.applyEntities()` em R5;
- unificar semântica operacional de Pendências em R4 sem redesenhar tabs/drawer/mobile;
- transformar a antiga PR7A em **R6, gate de equivalência sem diff obrigatório**;
- manter PR9B encerrado e executar instrumentação causal/otimização apenas em R7/R8;
- fechar a frente em R9 e somente então reavaliar ADR-051.

Sequência canônica:

```text
R1 → R2A → R2B → R2C → R3 → R4 → R5 → R6 → R7 → R8 → R9
→ reavaliar ADR-051 em frente separada
```

**Plano executável:** `docs/superpowers/plans/2026-09-03-plano-remanescente-source-first.md`.  
**Evidência:** `docs/audits/2026-09-03-reauditoria-codigo-fonte-plano-remanescente.md`.

O evento de reconciliação imediatamente anterior permanece válido como histórico da transição, mas sua antiga sequência PR3/PR5/PR6/PR8/PR9 deixou de ser a fila corrente.

---

## ADR-054 — Sincronização operacional usa invalidação Realtime e releitura canônica

**Status:** Aprovada, implementada e publicada em Production pelo PR #332

Sessões do RADAR não compartilham registros operacionais pelo WebSocket. O Supabase Realtime Broadcast é usado somente para sinalizar que o contexto mudou.

Contrato vigente:

    mudança persistida no PostgreSQL
    → trigger emite Broadcast privado mínimo
    → outra sessão recebe invalidação
    → relê o contexto no Supabase
    → RLS filtra o que aquela sessão pode acessar
    → DataService/StatePort reconciliam
    → UI converge

O canal privado canônico é `radar:operational`, com evento `operational-change`. O payload não transporta escola, usuário, valor, documento ou conteúdo de negócio.

A invalidação é emitida por alterações em `verifications`, `registered_invoices`, `pendencies`, `pendency_attempts`, `pendency_contacts` e `assets`.

Se a sessão estiver editando, o refresh fica pendente e é aplicado quando a interface volta a ser segura. Reconexão força releitura para recuperar possíveis eventos perdidos.

Postgres Changes, streaming de registros pelo Broadcast, polling frequente e cache agressivo não são a estratégia principal desta frente.

**Documento integral:** `docs/decisions/ADR-054-sincronizacao-operacional-realtime.md`.


---

## ADR-055 — Despesas e bonificação são fluxos operacionais independentes

**Status:** Aprovada para implementação no PR corrente

A autorização do ciclo de despesas decorre do perfil/capacidade e das regras próprias do registro. O valor de `bonification.notaFiscal` e a existência de `bonus_result` não autorizam nem bloqueiam cadastro, edição, exclusão, análise fiscal individual, Consulta Assessoria ou ações derivadas de Pendência.

Operações de despesa preservam `bonus_result`: não reabrem consolidação. A própria bonificação continua submetida às regras separadas de `VerificationService`.

Quando a primeira despesa antecede qualquer lançamento de bonificação, a operação composta pode materializar atomicamente a `verification` estrutural vazia necessária ao vínculo sem inventar status de bonificação, consolidar ou criar uma segunda ação administrativa.

**Documento integral:** `docs/decisions/ADR-055-independencia-despesas-bonificacao.md`.

---

## ADR-056 — Colaboração transversal entre escolas: carteira não é autorização de acesso

**Data da decisão:** 18/10/2026  
**Status:** Aprovada expressamente pelo proprietário do RADAR; implementação e testes de cada superfície a reconciliar com esta decisão.  
**Escopo:** escolas cadastradas no RADAR (atualmente unidades da 4ª CRE); não altera o universo de escolas existentes no cadastro.

O RADAR PDDE é **uma ferramenta interna de organização de trabalho de um pequeno grupo de colegas**, criada e mantida pelo proprietário, e não um sistema oficial de governo. A atribuição de uma escola a um Controlador, uma carteira, um campo `controller_id` ou um filtro **serve exclusivamente para organizar responsabilidade, apresentação, priorização e autoria; não é impedimento para a atuação colaborativa de outros usuários autorizados**.

**Regra funcional autorizada:** os colegas autenticados e habilitados para determinada operação podem realizar **essa operação em todas as escolas cadastradas no RADAR**, independentemente de quem seja o responsável pela carteira. Não é necessário pedir transferência de escola nem atribuição individual para acessar, editar, registrar ou concluir o trabalho que seu perfil funcional já permite realizar. O proprietário não deseja restrições geográficas/escolares artificiais nem testes que reproduzam tais bloqueios. Isto esclarece e prevalece sobre interpretações anteriores de ADR-021 e da matriz de permissões que transformem a carteira em barreira de acesso. **Perfis continuam descrevendo quais operações pertencem a cada fluxo, não quais escolas podem ser trabalhadas.**

Ao auditar Auth/RLS e frontend, comparar regras e testes com a **experiência real e com esta autorização do proprietário**. Atualizar implementação, testes e documentação de forma coordenada somente quando divergência material for demonstrada. Não declarar esta decisão automaticamente aplicada a todas as camadas antes da contraprova. Preservar identificadores, consistência transacional, autoria, integridade do histórico de Pendências/Notas/Inventário, e diferença entre desativação lógica e exclusão irreversível. Isso protege os dados contra acidentes, não é um bloqueio entre colegas.

**Separação técnica importante:** as garantias pgTAP 32/33 sobre o privilégio PostgreSQL DELETE da credencial de servidor `service_role` **não testam atuação colaborativa entre Controladores ou escolas**. O Production real possui esse grant e rotinas restritas de homologação o utilizam para limpar apenas contas de teste. Ver [auditoria de paridade CLI/RLS de 18/10](audits/2026-10-18-supabase-cli-rls-parity.md); não alterar grants em Production nem expor credenciais administrativas no navegador para simplificar colaboração.

**Prova funcional esperada:** autenticar usuários de diferentes carteiras, confirmar atuação cruzada em escolas cadastradas do RADAR para operações do próprio perfil, manter autoria original, testar gravação/releitura e verificar que os filtros de carteira não retiram permissão. Bloqueios por estado documental, concorrência ou integridade continuam sujeitos a seus próprios contratos e não devem ser confundidos com restrição de escola.


---

## ADR-057 — Gestão analítica e inteligência operacional do RADAR

**Data:** 29/11/2026. **Status:** aprovada como direção estratégica expressa pelo proprietário; desdobramentos técnicos e funcionalidades específicos em planejamento, não implementados nem autorizados para publicação por este registro. **Origem:** conversa do projeto RADAR PDDE 2.0, após a análise de aproveitamento tecnológico; permalink não disponível. Trecho do proprietário: “Muito mais do que um ambiente de lançamentos e registros de informações, estamos percebendo que há uma demanda urgente pelo gerenciamento em massa e análises cruzadas de informações, com produção de relatórios, análises visuais, gestão de pendências, controle de prazos etc. Ou seja, lançar a informação no sistema é apenas o início do trabalho.” Também exemplificou consultas de pendências por programa/competência, pendências abertas por escola e geração de e-mail, e início de gestão financeira de repasses FNDE/PDDE, despesas e recursos disponíveis. O desenvolvimento e o aproveitamento tecnológico devem focar esses objetivos, a função real dos Controladores e a usabilidade humana.

### Direção vigente

- Evoluir de registro e acompanhamento para gestão operacional, inteligência analítica e apoio à decisão. O lançamento é ponto de partida: investigação → identificação → classificação → análise → registro/validação → cruzamento → ação → acompanhamento → verificação.
- Toda decisão técnica futura deve avaliar relevância para operações reais, usabilidade, segurança/integridade, benefício perceptível e verificável, esforço e risco. Priorizar recursos e dados existentes antes de acrescentar dependências, telas ou complexidade. Não confundir visualização de dados com análise acionável, volume de registros com progresso, ou ferramenta instalada com benefício entregue.
- Tratar gestão transversal de pendências, consultas cruzadas, relatórios e preparação de comunicações como necessidades centrais. Consultas devem combinar escola, programa/ação, competência de origem, situação, responsável e demais dimensões pertinentes, explicitar recorte, completude e data, permitir verificar detalhes e conduzir aos registros canônicos. Preservar a distinção entre passivo histórico e providência atual, e entre pendência da escola e reanálise pelo Controlador. Separar antiguidade de prazo efetivamente definido; prazo de bonificação não é prazo de regularização. Geração de rascunho de e-mail não significa envio, contato realizado ou autorização de comunicação externa. Carteira é filtro organizacional conforme ADR-056, nunca nova restrição.
- Evoluir gestão financeira por evidências, separando valores creditados, saldos anteriores, rendimentos, despesas registradas, débitos efetivamente conciliados, estornos/recomposições, transferências internas e saldos verificados em extrato com data de corte. Manter distinção entre programa, ação e categoria de recurso quando demonstrada. Não atribuir saldo de conta compartilhada a uma ação sem base; não deduzir saldo disponível apenas de notas fiscais; não chamar falta de evidência de zero nem presumir autorização de gasto. A gestão financeira não substitui prestação de contas oficial, decisão normativa, bonificação ou fluxo patrimonial.

### Evidência e condições iniciais (baseline `214a31acea12942537f47e47ca64ae504ef45135`)

- Código: `src/domain/pendencias-view-model.js`, `src/integration/task-9-pendencias-page.js`, `src/domain/pendency-excel-export-model.js`, `src/integration/task-10-11-pendency-actions.js`, `src/integration/cycle-b-dashboard.js`. Já existem nove filtros (incluindo busca, escola, competência, programa, documento, erro, responsável, controlador e antiguidade), quatro situações, resumo/exportação Excel, registro de contatos individual e triagem no Dashboard. Reusar e verificar a cobertura/consistência das projeções antes de criar novas telas. Não presumir geração/envio agrupado de e-mail implementados.
- Consulta exclusivamente de leitura a `information_schema` em 29/11: `pendencies`, `pendency_attempts`, `pendency_contacts`, `schools` (email), `programs`, `school_programs`, `competences` (bonus_deadline), `registered_invoices` (amount e vínculos) e `quality_provisional_movements` (amount, debit_date e identificação) existem. Não há tabela pública própria de razão de movimentos bancários, repasses e saldos conciliados. A inspeção não certifica ausência de todas as informações em payloads, documentos, views ou serviços externos. Os dados de despesas isoladamente não certificam execução financeira ou saldo. Não houve leitura de documentos restritos, alteração no banco ou envio de comunicação.
- Reutilizar [issue #481](https://github.com/WilsonMPeixoto-2/RADARPDDE/issues/481) e [tracker de capacidades](TECHNOLOGY_CAPABILITIES_TRACKER.md) para investigações técnicas, preservando seus ensaios e limites. D024 e D025 continuam: auditoria agêntica e engenharia são frentes distintas, não reabrir T0–T6 nem criar extrator/importador/módulo documental por inferência.

### Desdobramentos persistentes — todos planejados, sujeitos a escopo e aceite específicos

| ID / área | Próximo ato proposto e critério de aceite | Estado |
| --- | --- | --- |
| G01 · domínio, consultas e dados | Inventariar consultas existentes e definir dimensões, unidade de contagem, escopo, completude, datas e status. Mesmo filtro deve reconciliar resumo, detalhe e exportação; sem dupla contagem de vínculos/competências. | planned |
| G02 · gestão de pendências e comunicação | Avaliar visão agregada por escola/programa/competência, navegação para ocorrências e rascunho revisável por unidade, com separação de providências escolares e reanálises. Não marcar como enviado ou registrar contato antes do fato. Envio externo exige autorização. | planned |
| G03 · prazos e histórico | Distinguir idade histórica, tempo da providência, data de contato, prazo informado/acordado e vencimento. Definir fonte e regra de cada prazo antes de sinalizar atraso. Preserve autoria, histórico e invariantes. | planned |
| G04 · gestão financeira | Levantar fontes e cobertura de extratos/demonstrativos/repasse/contas; modelar, se aprovado, dados de movimentos únicos e conciliação com saldos e despesas, sem dupla contagem de aplicações/resgates, provisórios identificados, pagamentos parciais ou estornos. Valores incompletos ficam não confirmados; validar reconciliação e corte. | planned |
| G05 · serviços, banco, desempenho e autorização | Projeções de leitura coerentes sobre fonte canônica, agregações eficientes conforme medição, paginação/recorte quando útil, RLS/capacidades existentes, sem acesso privilegiado no frontend. Nenhuma mutação em massa por inferência. Testar consistência após reload, alterações e sessões simultâneas. | planned |
| G06 · UI, layout, relatórios e exportações | Reaproveitar Dashboard, Pendências, Prontuário, busca e exportações; propor visões gerenciais simples, filtros visíveis, gráficos com ação e detalhe correspondente, linguagem natural, contraste, mobile/desktop e teclado. Distinguir estado sem dados de zero. Word da auditoria permanece memória externa; Excel SME continua contrato próprio. | planned |
| G07 · testes e evidências | Baseline de tempo/cliques para consultar, preparar comunicação e reanalisar; usar Playwright/Axe/Lighthouse, pgTAP, Fast-check, MSW e Ajv/TypeScript conforme lacuna. Provar paridade filtro→indicador→detalhe→relatório, invariância de bonificação e histórico, proteção dos dados e ganhos mensuráveis. | planned |
| G08 · documentação, etapas e releases | Planejar e aprovar lotes independentes; registrar decisões, diferenças entre proposto/implementado/testado/publicado e aceite humano. Manter logs, rollback, autorizações e fronteiras. | planned |

**Sequência sugerida (não aprovada em detalhe):** (1) diagnóstico e reaproveitamento de gestão de pendências e relatórios existentes; (2) desenho de comunicação e acompanhamento de prazos; (3) estudo de viabilidade da base financeira em paralelo, seguido de piloto somente após aprovar o modelo e a cobertura; (4) consultas cruzadas e painéis gerenciais integrados. Sem novo pacote, esquema, código ou alteração operacional autorizados por este registro. Próximo ato: elaborar plano específico, com exemplos, critérios de aceite, métricas iniciais e escopo de cada entrega.


### Complementação da ADR-057 — inteligência analítica imediata por agentes

**29/11/2026 · Diretriz expressa do proprietário.** A implementação de funcionalidades permanentes do site e a entrega imediata de informações/visualizações solicitadas no ChatGPT são duas frentes complementares e independentes. O proprietário aprovou a direção e os exemplos conceituais apresentados na discussão da ADR-057 e explicitou: “Enquanto o desenvolvimento destas funcionalidades permanente no site pode demorar um pouco mais, eu preciso dr forma mais imediata que os agentes usem as tecnologias que listamos e entendam essas demandas”. Exemplo: consultar agora gastos das escolas, relatórios e evidências existentes, antes de implementar a gestão financeira nativa. A aprovação conceitual não é autorização irrestrita para publicação ou alterações operacionais.

- **Frente imediata:** agentes executam consultas e análises sob demanda em leitura, combinando RADAR/Supabase, relatórios/checkpoints do GitHub e documentos integrais autorizados quando necessários e disponíveis. Entregam resposta, tabelas, gráficos, painéis interativos na conversa e arquivos Word/Excel quando solicitados; rascunhos de comunicação revisáveis, sem envio automático. Não responder com mero plano de implementação quando a informação já puder ser obtida. Distinguir capacidade de cada sessão/conector; não presumir acesso a documentos privados de outra conta. Consultar fontes já analisadas antes de repetir auditoria.
- **Frente permanente:** G01–G08 mantêm seu estado planejado. Usar pedidos reais e resultados aceitos como evidência de utilidade para priorizar, desenhar e testar futuras funcionalidades do site. Não criar nova dependência, tela, migration, fluxo de escrita ou integração externa apenas para responder uma consulta que pode ser feita agora.
- **Qualidade:** resultados financeiros exigem fonte, período, granularidade, data de corte e completude; despesas cadastradas não equivalem a débitos bancários e saldo de aplicação não equivale automaticamente a saldo total disponível para gasto. Competência de origem, situação e responsável devem ser explícitos; pendência resolvida/cancelada não integra cobrança atual. Relatórios históricos não substituem posição atual; não divulgar documentos restritos, valores individualizados ou dados bancários no repositório público. 
- **Procedimento vigente:** [consultas analíticas imediatas](auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md). Prova inicial de leitura em 29/11: consulta agregada de pendências Básico setembro–novembro por competência de origem, situação e responsável, e despesas cadastradas por competência; totais reconciliados com agrupamento independente. A memória de setembro Qualidade registra exemplos de saldo, rendimento e pagamentos conciliados, demonstrando viabilidade de reaproveitamento documental parcial. Não certificar saldo integral das escolas nem acesso a todos os relatórios de trabalho. Nenhum dado individual foi publicado nesta atualização. Os agentes devem verificar a conexão e o escopo a cada nova solicitação.

### Esclarecimento da ADR-057 — Radar Intelligence e memória compartilhada

**07/12/2026, horário de Brasília · Origem:** esclarecimento expresso do proprietário nesta conversa de manutenção, após o pedido de verificar atualizações atuais e “salve tudo no remoto do github”; permalink da conversa não disponível. **Status:** direção e preparação do ambiente agêntico autorizadas; encerramento desta manutenção e integração das contribuições validadas autorizados. As possibilidades de evolução permanecem preliminares, sem plano ou fila de execução aprovados nesta conversa.

O proprietário explicou que **Radar Intelligence** é a evolução do trabalho já realizado por agentes no próprio RADAR PDDE: localizar documentos das escolas, interpretar peças individuais, cruzar evidências, traduzir conclusões em lançamentos autorizados, conferir resultados e registrar dados, métodos, dificuldades, erros e soluções para continuidade entre agentes. O nome foi utilizado em conversas e planejamentos e não pressupõe uma repartição homônima no repositório. Procurar o conteúdo das pastas de continuidade e as atividades recentes é suficiente para identificar essa frente.

O objetivo é preservar e versionar a evidência efetivamente examinada e o conhecimento produzido, para melhorar análises sucessivas, recuperar aprendizado compartilhado, responder consultas complexas em linguagem natural e produzir visualizações/painéis com menor repetição de leitura e raciocínio. O registro da análise deve permitir distinguir fatos, interpretações, critérios, providências e resultados confirmados. Uma lição de caso permanece contextual; não se torna regra institucional automaticamente.

**Consolidação conceitual posterior na mesma conversa:** o proprietário apresentou a visão de inteligência institucional entre RADAR/Supabase, SharePoint/OneDrive, GitHub, comunicações Outlook, sistemas governamentais e memória das auditorias. O agente deve poder formular investigações novas conforme a pergunta, além de reutilizar consultas conhecidas. A memória financeira deve explicar movimentos e permitir relações múltiplas entre despesas, pagamentos e documentos; uma nota não corresponde necessariamente a um único débito. A recuperação deve preservar o que se sabia em cada data, a evolução das fontes e a origem das conclusões. [Visão e estado documental](radar-intelligence/VISION.md).

Essa consolidação apontou o [PR #587](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/587), no HEAD `4f1b778e182b2d6077740cb5ca0622b589344557`, como memória estruturada já iniciada. Seus registros descrevem cinco tabelas privadas, conferências de 163 demonstrativos, 2.608 comparações, snapshots e histórico de comunicações. O PR estava aberto na consulta desta sessão. A documentação distingue operações anteriores registradas como realizadas no banco de integração na main; não foi feita nova inspeção do Supabase. Aproveitar essa base antes de propor nova persistência ou afirmar ausência de catálogo a partir apenas da main.

**Desdobramento desta autorização:** preparar ferramentas isoladas dos agentes com base nos fluxos comprovados de PDF/Excel/SQL; organizar referências e versões da memória; verificar dependências que tornam uma conclusão reutilizável ou exigem revisão seletiva; registrar a preparação executada, as provas e os limites no GitHub. Reutilizar as identidades, rodadas, fontes, datas separadas e critérios de cobertura já previstos na auditoria operacional. Preservar a versão anterior e a ligação de uma revisão à análise que revisa.

**Atualidade da memória:** a revisão depende de mudanças nos documentos, nos registros canônicos, nos critérios aplicáveis, no método e no recorte da pergunta. Consultar também decisões posteriores à rodada: um documento pode continuar igual enquanto a providência cabível muda. Ausência de observação atual ou de cobertura não equivale a igualdade, inexistência documental ou valor zero. Um catálogo local é instrumento de recuperação, não nova autoridade sobre Supabase, originais ou normas.

Este esclarecimento complementa a frente imediata da ADR-057 e a profissionalização agêntica descrita em D024. Não reabre o ciclo encerrado D025. O pedido de preparação não constitui publicação de um novo módulo, integração automática de documentos, execução de migration, nova auditoria institucional, envio de comunicação ou autorização irrestrita de escrita. Os registros oficiais continuam no RADAR/Supabase e os originais nos destinos autorizados.

**Orientação superveniente de encerramento — 07/12/2026, horário de Brasília.** O proprietário determinou concluir o ciclo de atualização do RADAR PDDE e a preparação analítica já realizada, verificando a completude, a compatibilidade e as provas antes de integrar o conjunto à `main`. Suas ideias sobre aprofundamento de testes, organização do acervo, esboço de interface, novas ferramentas e versionamento em massa são pensamentos preliminares: não constituem plano formal, fila aprovada ou autorização para abrir outra frente agora. A etapa se encerra com as atualizações e a preparação entregues. Estado, SHAs e resultados efetivamente confirmados ficam em [CURRENT_STAGE](CURRENT_STAGE.md) e no [checkpoint de fechamento](audits/2026-12-07-maintenance-closure/README.md); operações institucionais conservam seu escopo próprio. Origem: orientação expressa nesta conversa, sem permalink disponível.

**Rota de consulta e continuidade:** [fontes, ferramentas e possibilidades registradas de Radar Intelligence](radar-intelligence/README.md); estado e provas em [CURRENT_STAGE](CURRENT_STAGE.md). A identificação da frente está resolvida. Acesso a arquivos privados de outras contas, completude das análises e instalações de outros ambientes continuam questões a verificar em cada tarefa, sem voltar a exigir um projeto separado com esse nome.

## Diretriz do proprietário — preservação visual e autoridade de design (09/12/2026)

**Origem:** orientação expressa de Wilson no chat de revisão do PR #600; sem permalink disponível. **Vigência:** permanente, transversal a todo o RADAR PDDE e a todos os agentes. Esta decisão delimita a autonomia estética prevista na regra de julgamento humano do `AGENTS.md` e complementa D023; não enfraquece a obrigação de qualidade técnica, usabilidade ou acessibilidade.

- Preservar, por padrão, tudo que não foi solicitado como objeto de mudança. Um pedido genérico de melhoria, modernização, qualidade ou beleza não autoriza escolher outra direção artística, neutralizar cores, remover gradientes, substituir ícones, fontes ou hierarquia, ou reposicionar elementos. A autorização técnica não equivale a autorização estética.
- Quando houver ambiguidade relevante ou escolha subjetiva com impacto material, o agente deve explicar o efeito, apresentar alternativas concretas comparáveis à baseline (preferencialmente no Preview ou em amostras identificadas), e consultar o proprietário antes da implementação abrangente. Pode pesquisar, demonstrar possibilidades e preparar provas em branch isolada; não transformar uma hipótese em decisão aprovada. Registrar escolhas, limites e autorizações por SHA.
- Correções mínimas necessárias para impedir uma regressão provocada pela própria mudança permanecem dentro do escopo técnico se preservarem identidade, semântica e uso. Se exigirem alteração estética material, apresentar a necessidade e as alternativas previamente. Melhorias independentes ficam em proposta/PR separado.
- Uma dimensão de mudança por PR. Identidade cromática, layout, tipografia, navegação, arquitetura da informação e novas funcionalidades são frentes independentes. Não incorporar integralmente branches exploratórias nem publicar a candidata apenas porque CI passou.
- Homologação técnica e aprovação visual humana são independentes. Antes da publicação de uma mudança visual material, registrar aceite expresso da versão renderizada e do escopo, com SHA correspondente. Uma autorização anterior a uma revisão rejeitada não é transferível. Preservar caminho de retorno e baseline; quando houver rollback, não reaproveitar código rejeitado silenciosamente.

**Aplicação imediata:** nova revisão do motor de cores e contrastes do PR #600. Referência de identidade é a árvore de código de `7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c`, versão restaurada no domínio oficial. O painel de aparência, seus controles de tonalidade, temperatura, densidade e tamanho de leitura são aspectos aprovados; não são aprovação das cores geradas pela revisão rejeitada. Não alterar organização, ícones, localização de comandos ou fluxos. Manter a riqueza cromática e as famílias semânticas do original. O objetivo é tornar a identidade existente paramétrica, não substituí-la.

[Checkpoint de escopo, evidências e alternativas cromáticas](audits/2026-12-09-color-engine-v2/README.md). A implementação e a homologação de uma nova candidata ainda estão pendentes; esta diretriz não autoriza merge ou deploy de Production.
