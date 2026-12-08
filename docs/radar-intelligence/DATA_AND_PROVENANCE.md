# Radar Intelligence — mapa de dados, memória e proveniência existentes

**Natureza:** investigação de leitura; subsídio para planejamento e reuso, não novo contrato funcional.

**Ampliação do recorte após nova fonte indicada pelo proprietário:** a primeira leitura abaixo examinou a main e o HEAD de manutenção `c146b807`. A contribuição [#587](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/587), ainda aberta no SHA `4f1b778e182b2d6077740cb5ca0622b589344557`, contém uma memória estruturada que não estava nessa árvore. Seus dois arquivos SQL e a documentação foram lidos nesta continuação. Portanto, a constatação inicial de ausência de catálogo no schema examinado não pode ser aplicada ao conjunto do projeto. A seção seguinte registra a base recuperada e deve orientar qualquer proposta de persistência.

## Memória estruturada já iniciada — contribuição #587

| Tabela em `radar_private` | Grão e proveniência no SQL | Reuso e limite |
| --- | --- | --- |
| `pdde_evidence_runs` | `run_id`; tipo de rodada; corte `observed_on`; início/fim do escopo; fingerprint; `source_refs`; `recorded_at` | Recuperar rodadas e relações de comparação/revisão. O runbook usa `source_refs @> '[{"role":"fechamento"}]'` para selecionar fechamento. O catálogo cobre os três tipos previstos, não toda memória financeira possível. |
| `pdde_quality_sources` | Uma escola por rodada; lote; nome/URI; `document_version_at`; SHA-256 opcional | Reusar fonte e revisão documentadas. ID imutável de drive/item e cTag/eTag não são colunas próprias nesse SQL; não presumir preenchimento ou equivalência de URI, data e versão de conteúdo. |
| `pdde_quality_amounts` | Rodada + escola + ação + campo 08/09 + categoria; centavos inteiros; células; fórmula; estado da aba; status | Valores ausentes permanecem nulos; `vazio_zero` distingue preenchimento com delta monetário zero. Excluir `TOTAL` ao somar ações. Os campos não constituem razão bancária integral. |
| `pdde_mail_dispatches` | Uma escola por rodada; minuta e hash; destinatários preparados; checklist; estado; assunto/data/evidência do envio | Distinguir preparo e envio confirmado. O estado atual de pendência vem do RADAR, e entrega/leitura da mensagem precisam de prova própria. |
| `pdde_pendency_snapshots` | Rodada + ID da pendência; escola; competência; programa; situação; responsável; motivo; versão/data da origem | Comparar posições históricas com o cadastro vigente por ID. A segunda migration preserva `program_id` nulo da origem; não completar por inferência. |

Fontes SQL pinadas: [estrutura de evidências](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/4f1b778e182b2d6077740cb5ca0622b589344557/supabase/migrations/20261203193122_pdde_operational_evidence.sql) e [preservação de programa nulo](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/4f1b778e182b2d6077740cb5ca0622b589344557/supabase/migrations/20261203194118_pdde_evidence_nullable_program.sql). O SQL habilita RLS nas cinco tabelas e revoga privilégios de `public`, `anon`, `authenticated` e `service_role`. A consulta futura deve usar o acesso autorizado apropriado; não presumir disponibilidade pela API da aplicação nem ampliar grants para facilitar um protótipo.

O [fechamento de 03/12](../auditoria-operacional/relatorios/2026/2026-12-03-outlook-drive-radar.md) e a [revisão de 04/12](../auditoria-operacional/aprendizados/REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md) registram persistência e releitura no Supabase. **Nesta sessão houve leitura do código e dos documentos, não verificação do banco hospedado.** PR aberto, migration presente na branch e operação anterior documentada são estados distintos. A incorporação seletiva nesta candidata trouxe somente documentação publicável, sem SQL ou carga.

A lacuna passa a ser ampliar e ligar a memória existente: observações financeiras por movimentação/conta, vínculos múltiplos com despesas/evidências, identidade estável de fonte, dependências das conclusões e recuperação incremental. Antes disso, conferir acesso, fechamento, cobertura e versões do catálogo existente. O relato de 04/12 ainda marcava a nova carga dessa reconferência e a releitura das 13 correções como próximas operações autorizadas; não as considerar gravadas sem prova posterior.

## Levantamento inicial da árvore de manutenção — alcance histórico

**Recorte:** cópia local do `WilsonMPeixoto-2/RADARPDDE`, branch `chore/intelligence-tooling-refresh-20261207`, HEAD `c146b80776657c767a59be7258b0da574e5805a7`. Inspeção realizada na sessão de 07–08/12/2026; datas operacionais abaixo seguem Brasília quando assim definidas nos documentos. Código, SQL, tipos e documentação foram lidos; nenhuma conexão com banco hospedado, execução de migration, leitura de originais privados ou alteração de aplicação foi realizada.

**Esclarecimento vigente do proprietário:** Radar Intelligence é a evolução agêntica do próprio RADARPDDE, apoiada nos seus documentos de continuidade e dados Supabase. Não é necessário localizar outro repositório. As observações anteriores da manutenção que aguardavam um ambiente separado devem ser reconciliadas com esse esclarecimento; não são bloqueio para este mapa.

## 1. Conclusão

O projeto já possui os componentes necessários para responder muitas perguntas naturais por meio dos agentes: dados relacionais de escolas, despesas, avaliações e pendências; histórico funcional e auditoria técnica; consultas SQL e leituras contextuais; decisões, fichas por rodada, relatórios e aprendizados reutilizáveis. O runbook analítico determina responder a pergunta agora, sem aguardar uma nova tela, e consultar evidências já analisadas antes de voltar aos originais.

A principal lacuna para uma memória analítica confiável é a ligação verificável entre **fonte e versão → trecho observado → conclusão datada → regra vigente → registro canônico atual**. Os elementos estão parcialmente presentes em lugares distintos. Na árvore inicial examinada não havia um catálogo integrado de documentos/revisões; a contribuição #587, identificada depois, acrescenta a base descrita acima. A constatação inicial era limitada à main, não prova de ausência no projeto. Recuperação semântica geral e cobertura financeira integral não decorrem automaticamente desse catálogo.

Fontes de direção: `AGENTS.md`; `docs/DECISION_LOG.md`, ADR-057 e complemento; `docs/auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md`; `docs/auditoria-operacional/DECISION_LOG.md`. O último desses documentos recebeu decisão operacional em 04/12/2026 (`023aaa458f9a6a091e063a7c597b4d58fc972dcf`), mais recente que as rodadas de novembro. O runbook analítico foi introduzido em `d3f6db129de90b681dbd9441d845dd493a3072bc`. A inspeção não se baseou em status de PR antigo.

## 2. Autoridades que devem permanecer distintas

| Camada | Onde está | O que comprova e como reutilizar |
| --- | --- | --- |
| Originais documentais | SharePoint/OneDrive institucional, conforme `docs/auditoria-operacional/runbooks/SHAREPOINT.md` | Conteúdo original, período, páginas, abas, células e assinaturas efetivamente examinados. Acesso atual não foi testado nesta tarefa. Nome, data de upload ou link isolado não comprovam o conteúdo. |
| Estado institucional registrado | Supabase: tabelas, RPCs e RLS versionadas em `supabase/migrations/`; espelho de tipos em `src/types/database.types.ts` | Estado oficial das operações no RADAR. O código versionado descreve o contrato; não prova por si só a aplicação atual de migrations ou os dados existentes no serviço hospedado. |
| Memória de análise | `docs/auditoria-operacional/`, checkpoints de `docs/continuity/`, Word e fichas em destinos autorizados | Evidência examinada, critérios, raciocínio, intervenções, verificação e próximo ato. A memória registra o conhecimento de uma rodada; precisa ser confrontada com versões/fontes e estado atual quando a pergunta for sobre o presente. |
| Aprendizado e decisões | `DECISION_LOG.md`, `aprendizados/`, protocolos e metodologia | Critérios vigentes e técnicas que funcionaram. Um caso individual ensina o que conferir; não transforma sua conclusão em regra universal para outras escolas. |
| Projeções e interface | `src/domain/operational-projection.js`, `src/domain/school-timeline.js`, view models, busca e exportações | Derivações dos registros autorizados. Timeline, índices de busca, caches e gráficos não constituem nova persistência canônica. |
| Evidência de engenharia | `docs/continuity/prontuario-t0-t6/`, `docs/evidence/`, `docs/audits/`, testes e artefatos por SHA | Código/teste/release/decisão técnica daquele corte. Não substitui cobertura documental escolar nem validação atual de dados. |

Essa separação está expressa no índice operacional: RADAR conserva registros oficiais; SharePoint conserva originais; Word reúne evidências/cobertura/continuidade; GitHub conserva método, checkpoints e conteúdo publicável. Referência: `docs/auditoria-operacional/README.md`.

## 3. Tabelas e estruturas existentes

| Estrutura | Dados relevantes | Capacidade reutilizável / limite |
| --- | --- | --- |
| `schools`, `programs`, `school_programs`, `competences`, `controllers` | Identidades canônicas, vínculos, escola/CRE/RA, responsável, competência e prazos | Dimensões para consultas por escola, programa/ação e mês. Carteira organiza trabalho, não cria restrição nova. `bonus_deadline` é prazo de bonificação, não vencimento automático da regularização. |
| `verifications` | Chave única `school_id + competence_id + program_id`; JSONB `analysis`, `bonification`, `payload`; `bonus_result`; `row_version` | Guarda avaliação mensal e consolidação. Não confundir análise técnica, bonificação e situação de pendência. Uma avaliação inexistente ou campo não preenchido não prova ausência de documento. |
| `registered_invoices` | `id`, escola, competência, programa, `verification_id`, `linked_asset_id`, tipo, referência fiscal, `amount numeric(14,2)`, `registered_at`, `source_context_key`, `payload`, versão | Despesas e vínculos fiscais/patrimoniais. Análise fiscal individual e Assessoria aparecem em payloads como `analiseDocumentoFiscal`, `consultaAssessoriaEnviada`, `analiseConsultaAssessoria`. Montante cadastrado não comprova débito pago, execução financeira integral ou saldo disponível. `source_context_key` é contexto operacional, não ID/versionamento de arquivo Microsoft. |
| `pendencies` | ID próprio; escola, `competence_origin`, programa, `document_key`, `registered_invoice_id`, situação, próximo ator, motivo, notas, datas, payload e versão | Passivo transversal e relação individual com a despesa quando aplicável. Para cobrança, selecionar `Aberta` e responsável Escola; `Aguardando reanálise` requer ação do Controlador. Preservar origem histórica e diferenciar idade do problema da espera da etapa atual. |
| `pendency_attempts` | ID, `pendency_id`, número único por pendência, `submitted_at`, `available_at`, `analyzed_at`, resultado, observação, erros, `drive_url`, payload, autoria e versão | Histórico dos envios e reanálises. A identidade persistida da tentativa também identifica sua reanálise. Link e número de tentativa não equivalem à versão imutável de um PDF/XLSX. Correções explícitas preservam a trilha administrativa; não tratar a linha como arquivo original imutável. |
| `pendency_contacts` | Escola; pendência opcional; tipo/data/descrição, cobrança oficial, payload, autoria, versão | Contatos gerais e vinculados, consultáveis separadamente. Um rascunho de e-mail não é contato realizado. Corrigir contato no RADAR não remove mensagem em serviço externo. |
| `assets` | Escola, competência, descrição, tipo, valor, situação patrimonial, processo, observações, membro/data de inventariação, payload, versão | Cruzamento com despesa de origem e fila patrimonial. Estado do RADAR não prova baixa ou situação em SIGMA/SEI/Processo.Rio. |
| `quality_provisional_movements` | Escola/mês, débito/data/valor opcional, descrição/referência/observação, `open` ou `identified`, `registered_invoice_id` único, autoria, versão | Movimento ainda sem ação definida; leitura própria e identificação atômica ligada à despesa. Separar dos totais fiscais e não somar identificado com sua NF. Não é razão bancária completo. |
| `administrative_logs` | Escola, `actor_user_id`, identificador/perfil, ação, `details jsonb`, `event_at` | Histórico funcional e administrativo, inclusive operações e correções. `details` é objeto JSONB; não campo livre de texto SQL. A leitura tem regras próprias de autoria/perfil. Não usar como depósito genérico de memória do modelo. |
| `audit_events` | Tabela/registro/ação, `old_record`, `new_record`, campos alterados, ator, request e instante | Auditoria técnica antes/depois via triggers. Comprova alteração de dados naquele momento, não que o auditor abriu e compreendeu todo o acervo. É leitura de manutenção autorizada; não é o mesmo histórico da interface. |
| `data_import_runs`, `data_import_staging` | Formato/versão de snapshot, `import_id`, `source_hash`, contagens, lotes, reconciliação, snapshot de retorno e estado | Importação técnica retomável, promoção, conferência e rollback. Não representa ingestão de documentos de prestação de contas nem banco de análises agênticas. |
| `radar_private.operational_change_ledger` | `operation_key`, ação, pedido/fingerprint, digest e plano, recibo, nota, estado, transação, ator e datas | Rastreia correção composta, concorrência e idempotência. Acesso direto revogado para `public`, `anon`, `authenticated`; não propor consulta cotidiana a esse livro-razão. |
| `radar_private.invoice_operation_idempotency` | Nome/chave/ator, hash do pedido e resultado, datas | Evita duplicar uma intenção fiscal quando há retry. Hash de pedido não é hash de documento nem prova de autenticidade da fonte. |

**Fontes de schema:** `supabase/migrations/202607130001_core_schema.sql`; `202607130003_audit_and_import.sql`; `202607130005_operational_context.sql`; `20260714220146_preconnection_reversible_import.sql`; `20260823010000_pendency_attempt_availability.sql`; `20260828023000_invoice_document_analysis_pendency.sql`; `20260906065000_invoice_save_idempotency.sql`; `20261024120000_quality_provisional_movements.sql`; `20261114000100_operational_correction_contract.sql`; `20261125064516_t5_granular_history_inventory.sql`; e tipos atuais em `src/types/database.types.ts`.

O arquivo de tipos públicos declara `Views` vazio. A busca de DDL em todas as migrations não encontrou view/materialized view analítica, tabela de versões documentais, embeddings ou repositório de perguntas/respostas. Esta é uma constatação do **schema versionado examinado**, não um inventário ao vivo de todos os esquemas, payloads, documentos ou serviços externos. Os comentários históricos no começo de migrations não prevalecem sobre o conjunto posterior de código e decisões.

## 4. O que cada versão ou hash significa

| Mecanismo existente | Significado correto | Não comprova |
| --- | --- | --- |
| `row_version` + `updated_at` | Mudança e concorrência otimista da linha; trigger incrementa versão e comandos exigem versão esperada | Versão do documento original, identidade de quem analisou o PDF ou corte simultâneo de uma consulta longa |
| `attempt_number` e ID de tentativa | Ordem e identidade de envios no fluxo da pendência | Que dois links representam arquivos distintos ou que os bytes do envio foram preservados |
| `audit_events.old_record/new_record` | Antes/depois do registro alterado | Repositório integral de documentos ou validade substantiva da análise |
| Digest/plano/recibo de correção | Pedido e efeitos causais aprovados, versões e repetição idempotente | Hash fiscal da fonte ou autorização de nova operação |
| `radar-pdde-snapshot`, `version`, `importId`, `exportedAt`, hash e reconciliação | Fotografia técnica de entidades selecionadas, IDs e diferenças entre coleções | Backup completo de todo o banco/Storage, arquivo documental ou ponto único de leitura transacional |
| Commit/blob SHA do Git | Versão exata do arquivo público de método, ficha ou relatório | Data real da análise, gravação ou releitura; autor da análise não deve ser inferido pelo autor do commit |
| Hash do PDF/texto no piloto local | Identidade dos bytes lidos e da extração por página | ID/versão do provedor ou autenticidade fiscal/assinatura criptográfica válida |

`src/data/snapshot-tools.js` implementa ordenação/canonicalização, validação de IDs e referências, SHA-256 e reconciliação por registro (`missing`, `unexpected`, `changed`). `hashSnapshot` cobre formato, versão, importId e entidades, **excluindo `exportedAt`**; isso deve ser explícito ao reutilizar seu digest. `src/data/supabase-repository.js::exportSnapshot` carrega coleções e páginas em chamadas distintas, com concorrência; o método não promete snapshot transacional único. Registrar intervalo/corte e checar mudanças relevantes se a pergunta depender de posição temporal exata.

O catálogo `RADAR_ENTITIES` de `src/data/repository-contract.js` não inclui `quality_provisional_movements`; esse recurso usa caminho próprio em `src/integration/quality-provisional-ux.js`. Logo, o snapshot genérico não deve ser descrito como cobertura integral de todos os fatos financeiros atuais. O livro-razão privado também não faz parte desse catálogo. Esta limitação de alcance não foi tratada como defeito do importador nem alterada.

## 5. Consultas e projeções que já podem ser aproveitadas

| Capacidade | Implementação atual | Reuso e cuidado |
| --- | --- | --- |
| Contexto por competência | RPC `read_operational_context` em `supabase/migrations/20260929143215_read_operational_context.sql` | Uma leitura set-based reúne seis coleções com dependências: avaliações, despesas, pendências, tentativas, contatos vinculados e bens. Inclui passivo ativo/históricos solicitados além do mês. Não chamar esse resultado de “somente o mês” sem aplicar o recorte da pergunta. |
| Contexto por escola | RPC `read_school_operational_context` em `20261004132755_read_school_operational_context.sql`; validação em `src/data/repository-contract.js` | Envelope com escola/mês, estados históricos, `coverage.kind`, completude, coleções e fallback para relação não isolável. `complete` significa completude da função solicitada, não de todo o histórico, todos os contatos ou originais. |
| Paginação e consultas filtradas | `src/data/repository-factory.js`: `querySchoolOperationalContext`, `queryOperationalContext`, `queryFilteredCollection`, `queryByEquality`, `querySchoolContacts` | Cursor determinístico, limites e cancelamento para recortes; contatos gerais precisam da leitura própria. Não reutilizar cache parcial de uma tela como censo de dados. |
| Histórico administrativo | `queryAdministrativeLogs`, mesmo arquivo; `src/integration/administrative-log-read-model.js` | Filtros por escola/ator e cursor composto `event_at,id`, com `hasMore`. Para afirmar histórico completo, esgotar as páginas do recorte autorizado. |
| Situação e próximos atos | `src/domain/operational-projection.js`, `src/domain/pendencias-view-model.js`, `src/domain/invoice-document-analysis.js` | Reutilizar definições atuais de estado, próxima ação, resumo fiscal e os dois relógios. Evitar recalcular uma semântica divergente numa planilha ou consulta natural. |
| Linha do tempo | `src/domain/school-timeline.js` e integração correspondente | Reconstrói eventos a partir de entidades/históricos com deduplicação e recorte. Não persiste acontecimentos derivados. |
| Busca | `src/domain/global-search-index.js`, `src/integration/global-search.js` | Índice contextual para localizar escola, módulo, programa, competência e pendência. Não pesquisa conteúdo integral dos PDFs/Word e não é motor de consulta analítica ou memória semântica. |
| Consultas analíticas escritas | `docs/auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md`; `ops/document-intelligence-poc/operational-indicators.sql` | Há exemplos de SELECTs, CTEs, agregações e cobertura. O SQL de indicadores é de pesquisa, não invocado pelo runtime; contém critérios/exclusões próprios e precisa de recorte explícito antes do reuso. |
| Relatórios e exportações | `src/domain/excel-export-model.js`, `excel-sme-export-model.js`, `pendency-excel-export-model.js`; `src/integration/excel-export-audit.js` | Modelo existente e auditado para exportação nativa. Não disparar exportação “somente de leitura” sem considerar que o fluxo registra auditoria administrativa. |

As RPCs contextuais são `security invoker`. As políticas devem seguir a identidade/capacidades existentes; um SQL livre com credencial administrativa não substitui o perfil operacional. `supabase/migrations/20260919234500_rls_set_based_access.sql` preserva recorte especial de logs para SME e autoria, além de acesso escolar. Não afrouxar RLS para obter resultados analíticos.

## 6. Memória operacional e aprendizado já disponíveis

| Pergunta de retomada | Arquivo/diretório a consultar |
| --- | --- |
| Qual é a missão, autoria, cobertura e próximo ato? | `docs/auditoria-operacional/CURRENT_STAGE.md`, `missoes/README.md`, `missoes/REGISTRO_DE_RODADAS.md` e checkpoint apontado |
| Que evidência e intervenção pertencem à ocorrência? | `missoes/MATRIZ_MODELO.md`, fichas em `relatorios/`, `handoffs/` e `docs/continuity/auditoria-*.md` |
| O relatório integral pode ser recuperado? | `relatorios/README.md`: distingue Word publicável, relatório de trabalho identificado e destino autorizado; nome de arquivo não prova acesso entre contas |
| Qual regra está vigente? | `docs/DECISION_LOG.md`, `docs/auditoria-operacional/DECISION_LOG.md`, `PROMPT_MESTRE.md`, `METODOLOGIA.md` e capítulos pertinentes de `PROMPT_MESTRE_INTEGRAL.md` |
| Que técnica/erro anterior ajuda esta análise? | `aprendizados/README.md`, `CADERNO_2026-11-28.md`, `PADRAO_QUALIDADE_EXECUCAO_2026-11-29.md`, `REVISAO_DE_PENDENCIAS_E_EMAIL.md` |
| Qual foi a proveniência de uma decisão técnica? | `docs/continuity/prontuario-t0-t6/registry.json`, `lineage.json`, `decision-impact.json`, `CHECKPOINT.md` e fontes por SHA |

A matriz operacional já define uma chave lógica suficientemente rica: **rodada + escola + ação/programa + competência + despesa/ocorrência**, com fonte/página/célula/versão, decisão, antes/depois, executor e datas separadas de análise, gravação e releitura. Uma segunda conferência tem rodada e conclusão próprias, ligadas à anterior. Aproveitar esse modelo antes de inventar identidade paralela no banco.

A continuidade de engenharia já tem `schemaVersion`, IDs, `supersedes`, proveniência e verificador (`scripts/check-prontuario-continuity.mjs`). Serve como referência de disciplina documental, mas é específica de T0–T6 e não prova cobertura analítica das escolas.

**Exemplo de atualização indispensável ao reuso:** as orientações de 03–04/12 sobre revisão de cobranças, fundamento de exigibilidade e dispensa do comprovante de encaminhamento de inventário devem ser aplicadas mesmo quando a ficha de novembro pedir essa peça. Reusar a memória exige interpretar sua validade, não apenas selecionar o arquivo mais recente ou repetir uma conclusão antiga.

## 7. O que já existe como experimento, sem integração permanente

- `ops/document-intelligence-poc/` compara textos e pagamentos sintéticos, exige fonte/página/trecho/hash/versão e recusa confirmar sugestão quando a fonte muda. A revisão vive apenas na memória da página. Não conecta Microsoft, Supabase, OCR ou modelo de IA.
- `ops/document-intelligence-poc/local-pdf-pilot/` contém extrator local limitado a três modelos, manifesto de PDF/texto por página e versão do extrator; `--previous-result` detecta mudança de PDF, texto, origem, extrator ou regra. Não é parser geral de notas/extratos nem catálogo documental. As saídas privadas ficam fora do Git. D024 o classifica como referência exploratória; esta investigação não o executou nem o ampliou.
- `docs/audits/2026-12-07-intelligence-tooling/analytics-pilot/` guarda a prova sintética nova de DuckDB 2.0.1: joins, CTE, janela para última versão, DECIMAL, CSV/Parquet e manifesto de origem/ID/versão/SHA-256. É evidência de tooling reutilizável, não atualização de dados institucionais ou novo componente do site.

## 8. Lacunas concretas para consulta natural apoiada em memória

| Prioridade | Lacuna observada | Consequência | Menor encaminhamento útil, ainda sem implementar |
| --- | --- | --- | --- |
| 1 | Referências documentais distribuídas entre texto, links, payloads e arquivos; ausência de catálogo obrigatório de IDs/revisões/trechos | Difícil saber se um relatório usa os mesmos bytes do original atual ou quais conclusões uma alteração invalida | Definir para cada evidência reaproveitada identidade estável, versão observada, hash dos bytes quando disponível, página/aba/célula, data de consulta e ligação aos IDs canônicos. Aproveitar campos/matrizes já documentados; não presumir preenchimento histórico. |
| 1 | Relatórios integrais de algumas contas identificados apenas por nome/localização não verificada | Outro agente pode ter resumo publicável, mas não os fatos detalhados necessários | Conferir acesso ao artefato autorizado e versão antes de depender dele; classificar “referenciado, não recuperado” e responder só a parcela comprovável. |
| 1 | Conclusões e aprendizado em Markdown/DOCX com pouca estrutura comum executável | Reuso depende de leitura manual; revisão não possui invalidação automática por alteração de fonte/regra/banco | Preservar registro de análise derivada com chave da matriz existente, referências, conclusão, status de validade, cobertura, dependências e próxima revisão. Escolher destino autorizado pelo conteúdo; não usar log operacional como memória de chat. |
| 1 | Coberturas distintas: contexto mensal, passivo ativo, contatos gerais, provisórios e relatório histórico | Totais podem parecer comparáveis sem pertencer ao mesmo universo | Registrar escola/ação/período/status/corte, granularidade, páginas consumidas, exclusões e ausências; reconciliar resumo e detalhe com contagem independente. |
| 2 | Snapshot genérico é limitado ao catálogo e produzido em várias leituras | Não garante corte integral simultâneo; provisórios Qualidade ficam fora | Para perguntas pontuais, preferir SELECT agregado ou RPC contextual adequada; para fotografia ampla, explicitar intervalo/cobertura e revalidar versões relevantes. Não anunciar backup completo. |
| 2 | Não existe contrato integrado de pergunta → consulta → parâmetros → fontes → resultado aceito | Consulta recorrente pode ser refeita com filtros/semântica diferentes | Versionar definição reutilizável e parâmetros, corte, consulta e digest do resultado em evidência apropriada; distinguir resultado privado de método publicável. Isso pode ocorrer no fluxo dos agentes sem nova tela. |
| 2 | Base financeira não representa razão bancária/repasse/saldos reconciliados completos | Soma fiscal não permite saldo disponível, ranking integral ou percentual de execução confiável | Reusar parcelas documentais conciliadas com fontes e cobertura; valores desconhecidos permanecem desconhecidos. Estudar modelo financeiro sob ADR-057 antes de ampliar schema. |
| 3 | Busca do produto é navegação por entidades, não recuperação de documentos ou pergunta analítica | Não responde por si só “por que isso foi considerado regular?” entre várias rodadas | Primeiro validar consultas e memória estruturada com casos reais autorizados; só considerar índice textual/semântico se o volume e a dificuldade de recuperação justificarem. Ausência de embeddings não bloqueia a análise atual. |

Não há evidência suficiente nesta leitura para declarar que fontes já registradas em payloads estejam ausentes no banco hospedado. `src/domain/json-contracts.js` permite objetos de compatibilidade flexíveis; `documentoFonte`/`extratoFonte` aparecem em consulta exploratória de cobertura, mas não constituem contrato obrigatório de proveniência. Inspecionar apenas nomes de colunas não resolve esse ponto.

## 9. Reuso imediato recomendado

Para uma pergunta natural real, o fluxo mínimo é: identificar a decisão humana e o recorte; recuperar decisões vigentes e a ficha/rodada correspondente; separar fatos já comprovados de lacunas; reler apenas os registros canônicos relevantes; comparar versões e intervenções posteriores; voltar aos originais somente quando a conclusão exigir evidência ainda inacessível, nova ou alterada; executar cruzamento por IDs, com precisão monetária e controle de cardinalidade; entregar resposta com fontes, cobertura, instante e limites.

Um registro derivado reutilizável pode conter, sem se tornar segunda autoridade institucional: `analysis_id`, rodada, pergunta e parâmetros, IDs do domínio, versão do método, referência/versão/hash das fontes, localização do trecho, data de observação, estado canônico consultado, conclusão distinguindo fato/inferência, cobertura, limitações e motivo/data da invalidação. Trata-se de proposta de contrato de evidência para discussão, não tabela criada nem desenvolvimento autorizado nesta tarefa.

Para contas e documentos compartilhados, conservar originais e saídas restritas nos destinos já autorizados. GitHub recebe método, código sintético e memória apta à divulgação; a mera existência de autorização para consultar não amplia a publicidade dos dados. Não converter diferenças de acesso em ausência documental da escola.

### 9.1 Preparação offline de reuso — proposta mínima para alinhamento

Um CLI somente de biblioteca padrão pode comparar **manifesto de dependências de cada conclusão** com **snapshot observado**, sem banco, rede, produto ou mecanismo de RAG. O manifesto liga a conclusão às identidades/hashes de fontes, às regras/metodologias aplicáveis, às versões de registros canônicos e à consulta/recorte/cobertura. Também registra o inventário de fontes e regras do escopo, para que um documento ou orientação nova seja detectado mesmo quando não integra a lista antiga de dependências.

Saídas propostas:

- `candidate_for_reuse`: todas as comparações requeridas são conhecidas e iguais, com cobertura e inventários completos do mesmo escopo/corte. Significa candidato para o agente revisar; não certificação da correção do conteúdo ou aprovação administrativa.
- `review_required`: mudou fonte, versão, regra, registro, consulta/recorte, cobertura ou inventário; apresentar motivos individualizados, inclusive inclusões e remoções.
- `not_verifiable`: falta observação atual, integridade/identidade verificável ou completude de fonte/regra/registro/inventário exigido. Ausência de informação não é igualdade. Se houver simultaneamente mudança e lacuna, preservar ambos os motivos e usar a condição mais restritiva.

O snapshot deve informar momento da observação e estados explícitos de conhecimento, além dos valores. Timestamps não podem ser convertidos em garantia de atualidade sem um corte definido. Inventário incompleto ou desconhecido não pode produzir um falso candidato ao reuso apenas porque os hashes das dependências conhecidas coincidem. Nenhuma saída autoriza escrita ou dispensa julgamento substantivo. Esta seção preserva a proposta da etapa inicial, antes da implementação. O [CLI entregue depois](../../tools/radar-intelligence/REUSE.md) acrescenta também inventário explícito do conjunto de registros, inclusive o vazio, para detectar inclusões que mudem uma conclusão negativa ou agregada.

## 10. Limites e entrega

- Foram lidos `AGENTS.md`, modelo canônico, catálogo de superfícies, estado corrente, checkpoint de manutenção, método/gate e validade documental, matriz funcional, ADR-057, documentos operacionais e os produtores/consumidores acima.
- A análise estática confirmou caminhos e contratos no HEAD indicado; não certifica estado atual de Production, schema hospedado, permissões efetivas, acesso Microsoft ou completude real das fichas.
- Na etapa inicial de levantamento, nenhum SQL foi executado contra banco, pacote instalado, teste de produto rodado, migration aplicada ou arquivo do repositório alterado. A preparação posterior está no [checkpoint](../audits/2026-12-07-radar-intelligence-foundation.md) e na [evidência do ambiente isolado](evidence/agent-environment.md); ela não executou operações institucionais.
- Este mapa preserva a investigação inicial; a implementação posterior é acompanhada pelo checkpoint da preparação. Não cria outra fonte canônica nem substitui os documentos apontados.
