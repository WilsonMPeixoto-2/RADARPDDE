# Integridade entre despesas permanentes e patrimônio — investigação e correção

## Escopo e situação

Esta evidência integra a missão de auditoria e homologação da integridade do RADAR PDDE. O escopo desta frente é a autoridade de gravação fiscal, seus efeitos patrimoniais e os caminhos relacionados. A autorização recebida permite investigar, reproduzir em ambiente descartável, corrigir software e preparar integração; não permite inventar regularização documental.

Base examinada: `main@5340cc061165e4726ddaa982c920b1173e6949dc`. Teste RED: `8b18eecb1d04526410df3a48449ee07a17098385`. Primeira correção validada: `e83a56dc5972bf07f8ea989ecd0c208706932a53`. Revisão intermediária de contexto: `28c876742a5971a25ae684a252b00ef79bd474fc`. Correção atual de compartilhamento e locks: `e76bd4b5`. Composição de contratos 73: `7dc5c19a`; provas compostas: `f1072032`. Os commits desta frente, isoladamente, não comprovam integração, aplicação hospedada ou publicação. Essas etapas pertencem ao encerramento consolidado da missão.

**Resultado:** reproduzida uma lacuna real na RPC fiscal que admite criar uma despesa permanente sem bem, converter uma despesa em permanente sem bem e remover implicitamente o vínculo de uma permanente. A primeira correção passou 25 asserções novas. Uma investigação complementar comprovou vínculos com avaliação de outro contexto e patrimônio de escola/competência/número divergentes. A revisão independente rejeitou a candidata intermediária por alteração incoerente de bem compartilhado e deadlock com encaminhamento patrimonial. A correção atual passou **540 asserções em 22 suítes SQL sobre a reconstrução de 73 migrations**, incluindo 40 asserções de contexto e 25 de vínculo. Disputas reais confirmaram as duas ordens de anexo de bem compartilhado e o encaminhamento concorrente sem deadlock. Os 409 testes da versão intermediária permanecem evidência histórica, sem homologar o SQL atual. A causa individual das duas ocorrências institucionais ainda exige evidência privada de documentos e auditoria; não decorre automaticamente dessa reprodução.

Nenhum documento fiscal original, credencial, registro escolar real ou resultado privado do banco é reproduzido nos arquivos desta frente. Todas as massas de teste são sintéticas.

## Regras e decisões preservadas

- O [modelo canônico](../../reference/SYSTEM_CANONICAL_MODEL.md), §§ 9.3 e 9.9, determina que despesa `permanente` gera ou mantém bem vinculado e que a exclusão patrimonial não deixa a despesa órfã.
- O [contrato de correção](../../reference/PRONTUARIO_CORRECAO_CONTRATO.md) preserva autorização, recomposição transacional, versões, idempotência, identidade e independência da bonificação.
- D020 e a [política de propagação](../../reference/DECISION_IMPACT_POLICY.md) orientam análise de impactos. A consulta `node scripts/check-prontuario-impact.mjs --query --surface=db` recuperou as obrigações de fingerprint e de preview/apply com versões, bloqueio e recibo. A correção não altera essas autoridades.
- D024 orienta a auditoria documental por agentes; D025 encerrou T0–T6 no alcance já entregue. Este trabalho é correção comprovada de integridade no escopo da nova missão, sem reabertura geral daquela evolução ou nova funcionalidade de Intelligence.
- Não foi criada constraint geral sobre os registros históricos. Uma permanente já órfã permanece editável e visível ao monitor, aguardando regularização fundamentada. Também não se altera o tratamento de outras categorias de despesa, nem se infere a classificação de um documento a partir da ausência do vínculo.

## Diagnóstico técnico comprovado

### Autoridades percorridas

O serviço `src/application/invoice-service.js` usa `src/domain/invoice-effects.js` para planejar o bem de uma despesa permanente. A identidade da intenção estabiliza os IDs da nota e do bem; o repositório encaminha a operação para `save_invoice_with_effects`, sua variante idempotente v2, ou a identificação de saída provisória Qualidade. O frontend usual fornece o efeito patrimonial. Não foi reproduzido um defeito no planner que o omita.

A autoridade final do banco, `radar_private.save_invoice_with_effects_impl`, aceita `p_asset` opcional. Na definição vigente da migration `20260930003000_expense_verification_field_ownership.sql`, a ausência desse objeto e do vínculo não impedia o resultado permanente sem bem. O frontend não substitui a validação da autoridade transacional, pois clientes autorizados também podem chamar a RPC diretamente.

| Caminho reproduzido | Comportamento anterior | Resultado com a correção |
| --- | --- | --- |
| Criar permanente por v1, sem `p_asset` e sem vínculo | Nota persistida; o contexto e o log também podiam ser persistidos | Exceção de validação; todos os efeitos da chamada revertidos |
| Criar permanente por v2, sem bem | Nota órfã e recibo idempotente de sucesso | Exceção e rollback também do recibo |
| Reclassificar consumo para permanente, sem bem | Reclassificação persistida sem patrimônio | Exceção e preservação da classificação anterior |
| Editar permanente vinculada omitindo o vínculo | UPDATE desvinculava; o trigger apagava o bem derivado | Exceção reverte UPDATE, DELETE do trigger e versões |
| Criar permanente com seu bem na mesma chamada | Operação legítima | Preservada |
| Analisar permanente mantendo vínculo e omitindo atualização do bem | Operação legítima | Preservada |
| Reclassificar permanente para consumo, com versões corretas | Retirada coordenada do efeito patrimonial | Preservada |
| Editar uma permanente que já estava órfã | Possível sem comprovar patrimônio inexistente | Preservada, mantendo o alerta de integridade |
| Regularizar órfã mediante bem documentado | RPC pode criar e vincular sem substituir a nota | Preservada; testada exclusivamente com massa sintética |

O trigger `public.delete_unlinked_invoice_asset`, introduzido em `202608060002_functional_integrity_remediation.sql`, explica a perda do bem no quarto cenário: uma alteração de `linked_asset_id` elimina o efeito patrimonial exclusivo anterior. A guarda faltante na RPC permitia alcançar esse efeito mantendo a classificação permanente.

### Histórico e hipóteses

O arquivo da autoridade de setembro possui SHA-256 `cb3aebc3c56d003f003ff63368c1a1aacd49e5b714cea03f2e67dea1369af663` nos snapshots `4011a2b8` (14/11), `fe582fab` (18/11) e `5340cc06`. A lacuna de validação não foi introduzida pela manutenção de dependências de dezembro. Essa equivalência de código não comprova qual versão estava aplicada no PostgreSQL institucional no momento de cada registro.

A [issue #570](https://github.com/WilsonMPeixoto-2/RADARPDDE/issues/570), o checkpoint T0–T6 e o diagnóstico operacional de novembro registram ocorrências anteriores. A issue distinguia a hipótese de escrita assistida da origem individual ainda não reconstruída. A atribuição histórica a SQL assistido deve ser confrontada com `audit_events`, recibos idempotentes, importações e evidências documentais; ela não foi promovida a conclusão pericial nesta frente.

Também foram examinadas exclusão ordinária, proteção de `Inventariada`, correção T5, identificação de despesa, histórico fiscal, importação e recuperação. A correção T5 usa plano, versões e cadeia causal; suas atualizações de NF atingem payload de análise, e não criam arbitrariamente vínculo patrimonial. A exclusão direta isolada de um bem vinculado não reproduziu a órfã no estado atual: a chamada autenticada examinada foi filtrada por RLS (`DELETE 0`); a chamada sintética como postgres foi rejeitada pelo trigger de desvinculação com `INTEGRITY_CONFLICT`, preservando nota e bem após rollback. Não se tornou necessária outra correção para essa hipótese.

A guarda limita-se à autoridade fiscal canônica. O [ensaio de alcance](evidence/direct-table-write-scope.json), executado em transação descartável revertida, comprovou que um perfil `federal_assistant` autenticado conserva os grants e as políticas que permitem INSERT/UPDATE direto de nota permanente sem vínculo. Não é apenas uma possibilidade de `service_role`: o caminho de tabela sob RLS continua disponível ao perfil examinado. O ensaio usa SQL autenticado, sem afirmar que executou HTTP PostgREST; ele demonstra que a regra de banco usada por esse caminho não impõe a guarda da RPC.

A operação normal `InvoiceService.createPersistence` usa `SupabaseRepository.saveInvoiceWithEffects`, pois esse repositório declara `atomicInvoiceEffects: true`; v1, v2 e os wrappers fiscais que os chamam atravessam a função corrigida. Não foi identificado desvio desse caminho no cadastro/edição fiscal normal examinado. O fallback `defaultPersist` pertence a repositórios sem essa capacidade e não é o caminho declarado pelo repositório Supabase. Isso não certifica clientes antigos ou qualquer uso futuro do adaptador.

A edição rápida de inventário aceita número da NF e observações, mas `InventoryService.updateAsset` bloqueia a alteração de número quando encontra uma nota vinculada (`LINKED_INVOICE_FIELD_LOCKED`) e encaminha o operador ao cadastro fiscal. A RPC genérica `save_asset_with_log` mantém autoridade própria e não passa pela função fiscal; chamadas construídas fora dessas regras de interface não recebem proteção universal desta migration.

Os métodos genéricos `SupabaseRepository.save`/`insertOnly` executam upsert/insert, e importação/restauração usam sua própria coordenação, validação de snapshot e checkpoints. Esses ingressos e comandos SQL administrativos não passam automaticamente pela RPC fiscal. O SQL candidato não transforma RLS em uma constraint universal nem impede DML direto de alterar campos não-chave de `assets`. Agentes devem utilizar operações canônicas ou uma intervenção específica autorizada, transacional e auditável, acompanhada da verificação de integridade. Revogar grants ou implantar outra constraint seria uma mudança de contrato e permissões não realizada neste lote; as duas ocorrências institucionais também não foram regularizadas por essa prova sintética.

## Alteração implementada

Arquivo: `supabase/migrations/20261208030446_permanent_invoice_rpc_link_integrity.sql`.

SHA-256 atual: `6611a554a39c230fbf2e6e69b8bf27f9e0bd38980617fc8a6c6cf9dd29dbfd83` (`e76bd4b5`). O SQL `3357b2702c1a66467d90a94b318d38048589e4ac119c835ef151d3531f3d003d` foi retido após dois bloqueadores de revisão e não deve ser usado como candidato final. O hash da primeira candidata, `ae91bd46d876a17ce8e22f1d5cd116799db6803b39e8975df85276b27d22944f`, permanece registrado na evidência histórica `fiscal-validation.json`.

A migration substitui somente a definição privada de `save_invoice_with_effects_impl`. A primeira versão acrescentou 17 linhas após o INSERT/UPDATE da nota e antes do patch da avaliação e do log. A guarda exige vínculo quando o resultado é permanente, exceto se a linha anterior bloqueada já era uma permanente sem vínculo. A revisão atual valida as colunas relacionais da avaliação antes das escritas. Sem patch, usa `FOR KEY SHARE`: as colunas escola/competência/programa pertencem à constraint UNIQUE vigente, portanto a mudança concorrente dessas chaves é bloqueada, enquanto uma atualização patrimonial de conteúdo não-chave pode concluir. Com patch, preserva `FOR UPDATE`. O bem efetivamente vinculado é lido com `FOR KEY SHARE`; os escritores canônicos de seu contexto usam `FOR UPDATE`, que serializa a validação, enquanto encaminhamento de status/processo pode concluir. Não é proteção universal contra DML arbitrário de campos não-chave. Quando `p_asset` muda o contexto de um bem existente, a RPC verifica todas as notas vinculadas contra escola, competência e número finais. Não exige igualdade de programa, valor de cada nota ou relação um-para-um.

A guarda de ausência de vínculo continua depois das verificações otimistas existentes; a identidade da avaliação é conferida antes das escritas. A exceção reverte a chamada inteira, inclusive criação de contexto, alteração de nota, DELETE do bem disparado por trigger, auditoria transacional e recibo v2. `RETURNING` representa a linha devolvida pela escrita atual; não é uma garantia universal contra alterações que um eventual novo AFTER trigger venha a executar.

Não há alteração de tabelas, RLS, grants, schema exposto, assinatura pública, tipos monetários, funções do monitor ou dados institucionais. Não há backfill. A reversão técnica da definição não exigiria apagar dados, mas restauraria a lacuna; eventual rollback hospedado deve preservar a definição anterior e seguir o plano de recuperação consolidado, sem reaplicar migrations históricas indiscriminadamente.

## Provas de regressão

As evidências das candidatas anteriores estão em `evidence/fiscal-validation.json` e `evidence/fiscal-context-validation.json`. A prova atual da composição é [candidate73-validation.json](evidence/candidate73-validation.json), acompanhada do [recibo da reconstrução](evidence/candidate73-reconstruction.json) e do [exame independente da CLI](evidence/cli-73-version-proof-6611a554.json). Os TAP condensados preservam os resultados positivos e negativos. O arquivo de regressão canônico é `supabase/tests/database/permanent-invoice-link-boundary.test.sql`.

### RED/GREEN da autoridade

O teste foi commitado antes da correção e executado sobre o comportamento anterior: **12 asserções aprovadas e 13 reprovadas, de 25**. As reprovações incluem os efeitos de persistência indevida e uma consequência sobre o cenário seguinte, cujo bem já tinha sido apagado. Elas não representam 13 defeitos independentes.

Na definição corrigida, o mesmo teste passou **25/25**. Além das rejeições, comprova consumo legítimo, criação composta, análise sem reescrever patrimônio, reclassificação coordenada, edição de legado sem fabricação, regularização transacional sintética e replay idempotente sem duplicação.

### Concorrência real

A prova `evidence/permanent-link-concurrency-proof.py` usa duas sessões PostgreSQL e uma barreira em BEFORE INSERT. Ambas já observaram a ausência da mesma nota; uma intenção v2 fornece bem, a outra o omite. A intenção malformada é enfileirada primeiro. Não há dependência de atraso arbitrário para simular a disputa.

| Observação | Autoridade anterior | Autoridade corrigida |
| --- | ---: | ---: |
| Intenção válida persistida | Não | Sim |
| Intenção malformada rejeitada | Não | Sim |
| Pares nota/bem | 0 | 1 |
| Permanentes órfãs sintéticas | 1 | 0 |
| Logs da intenção válida | 0 | 1 |
| Logs da intenção malformada | 1 | 0 |
| Recibos persistidos | 1, da intenção malformada | 1, da intenção válida |

Na autoridade anterior, a intenção válida era derrotada por conflito de chave primária após a criação da órfã. Com a guarda, a tentativa malformada é revertida e a intenção legítima pode concluir. As massas e os objetos auxiliares são removidos ao final exclusivamente no banco descartável.

### Suites relacionadas sobre a candidata de código

| Suite SQL | Asserções aprovadas |
| --- | ---: |
| invoice-rpc | 15 |
| invoice-asset-transition | 9 |
| invoice-idempotency | 9 |
| invoice-document-analysis-pendency | 32 |
| corrective-submission-integrity | 19 |
| expense-bonification-independence | 13 |
| expense-verification-ownership | 18 |
| first-expense-authority | 14 |
| inventory-terminal-state | 7 |
| inventory-terminal-delete | 18 |
| operational-correction | 93 |
| context-correction-r2 | 33 |
| bonification-correction-r2 | 30 |
| permanent-invoice-link-boundary | 25 |
| quality-provisional-movements | 22 |
| unidentified-expense | 5 |
| service-advisory-corrective-submission | 17 |
| invoice-bonus-result-clear | 8 |
| invoice-context-boundary | 40 |
| pdde-operational-evidence | 42 |
| pdde-financial-memory | 48 |
| security-hardening | 23 |
| **Total da composição atual** | **540/540** |

O resultado foi lido do TAP; exit code zero do `psql`, isoladamente, não foi considerado aprovação. Nenhuma asserção foi pulada, afrouxada ou marcada como aprovada em outra versão de código. A matriz funcional recebe a referência do teste nos conjuntos fiscal e patrimonial, sem declarar homologadas todas as jornadas antigas.

### Ambiente e limitações da prova

PostgreSQL **17.12**, pacote oficial Debian `17.12-0+deb13u1`, e pgTAP **1.3.3**, extraídos em runtime local do executor, sem alteração das dependências do produto. O banco da prova atual foi criado vazio, recebeu pela CLI 3.5.0 os 72 SQL originais e depois exclusivamente a migration fiscal de hash `6611a554`. Todas as 73 migrations foram executadas, inclusive `20260920013656`, usando dependências mínimas de Auth/Realtime no harness. As seis tabelas privadas recuperadas integram as provas de memória, segurança e recuperação. O dry-run final ficou atualizado; os 72 registros anteriores do histórico permaneceram idênticos. O único delta do catálogo de aplicação entre 72 e 73 foi o hash do corpo da função fiscal, de `501237c356338518652676642a1402f3` para `38e175c0ddb411014ceee520c868bb74`; ACL e demais objetos permaneceram iguais. A prova antiga de 409 asserções usava somente a base de 69 sem Realtime e permanece identificada em seu recibo histórico. A função de JSON Schema é o stub canônico desse bootstrap, não a extensão real `pg_jsonschema`.

O primeiro ciclo ampliado evidenciou limitações desse bootstrap: ausência de USAGE em `auth`/`extensions`, `auth.uid()` aceitando somente o claim individual e um teste comparando `timestamp::text` em fusos distintos. O harness descartável recebeu grants locais, fallback para `request.jwt.claims` e timezone UTC. Nenhum teste ou permissão do produto foi alterado para corrigir essas condições de laboratório. Depois disso, as 18 suites do primeiro ciclo passaram; na revisão intermediária de contexto, passaram as 19 suítes daquele corte. Apenas o helper da primeira regressão nova precisou informar o número fiscal correto do bem, pois usava seu ID interno no lugar da NF. Nenhuma suite canônica anterior foi alterada: suas 362 asserções permaneceram aprovadas.

Essas provas exercitam SQL real, triggers, versões, políticas e transações com roles e claims sintéticos. Não equivalem a login real no Supabase Auth, HTTP PostgREST, execução de Edge Functions, Realtime, migração hospedada, Preview, browser de produção ou backup institucional. A candidata composta ainda deve atravessar os gates aplicáveis do Supabase completo e da release.

### Compartilhamento e locks após a revisão independente

A reprodução independente acrescentou quatro falhas reais ao teste de contexto: corrigir conjuntamente o número de uma NF e do seu bem podia deixar outra NF de programa diferente com o número anterior. O teste RED foi commitado em `75f5814b`; o SQL anterior passou 22 e falhou 4 de 26 asserções. A suíte atual tem 40 casos: preserva os vínculos compartilhados, bloqueia mudança incoerente de competência/escola/número e permite observações, valor independente e correção conjunta de uma NF não compartilhada.

A candidata `3357b270` também introduzia uma espera circular: a edição fiscal segurava a avaliação e esperava o bem, enquanto o encaminhamento segurava o bem e esperava a avaliação. A baseline concluía ambas; a candidata retornava SQLSTATE `40P01`. O uso proporcional de `KEY SHARE` nas leituras remove esse ciclo sem adicionar NOWAIT ou retry para encobrir a regressão. A [reprodução](evidence/invoice-inventory-lock-proof.py) voltou a concluir ambas as operações no SQL `6611a554`, com o status de encaminhamento e a edição fiscal persistidos.

A [prova de compartilhamento](evidence/shared-asset-concurrency-proof.py) controla as duas ordens em sessões reais: mudança do bem primeiro faz o vínculo antigo esperar e ser recusado; anexo primeiro faz a alteração esperar, observar a nova NF e reverter. A intenção recusada não deixa log nem recibo. Reenvio explicitamente atualizado e edição posterior legítima de observações concluem. A prova anterior de mudança concorrente de programa da avaliação foi repetida e continuou rejeitando o contexto antigo.

### Contratos e limites da composição 73

A lista exata do pós-apply e o verificador de alinhamento foram atualizados para os **73 arquivos reais**, sem inventar ou reparar versões. O runbook diferencia esse candidato das **72 versões institucionais observadas**, sem aplicação nova nesta frente. O `check-supabase-readiness.js` já compara dinamicamente a sequência exata, portanto não precisou de alteração artificial de contagem.

Passaram 42 testes unitários focais e oito gates de readiness/alinhamento, matriz, continuidade, impacto, artefatos, persistência funcional e tipos públicos. Não houve alteração na assinatura pública nem necessidade de regenerar tipos por esta função. O readiness completo de `fde2fc3c` não é atribuído a esta árvore. O contrato SQL completo `remote-post-apply.sql` foi executado sem flexibilização e **não foi aprovado** no PostgreSQL genérico: a extensão real `pg_jsonschema` está ausente. Auth HTTP, PostgREST, Realtime, Edge Functions, Preview e gates de Supabase completo continuam com validação externa própria.

## Complemento: contexto relacional e concorrência

Na revisão cruzada foi levantada uma hipótese concreta: `verification_id` existente não era comparado com escola, competência e programa da despesa quando `p_verification_patch` era nulo. O novo teste comprovou esse caminho e também que um patch para avaliação de outro programa da mesma escola alterava indevidamente sua análise. A FK simples confirmava a existência da avaliação, mas não sua identidade de contexto.

A investigação patrimonial confirmou que um ID de bem preexistente dispensava a comparação de escola e que o objeto `p_asset` podia criar ou alterar competência/número fiscal incoerentes com a nota. O monitor já verificava escola/competência/número; a revisão aplica esse contrato na autoridade de escrita, mantendo compartilhamento do mesmo bem entre programas quando a identidade fiscal coincide. A prova não demonstra vazamento de autorização: o perfil sintético empregado podia consultar as duas escolas.

O primeiro RED de contexto foi commitado em `963ffdd83b16c62c0fdc206291906588f03934e1`: 3 aprovações e 16 reprovações de 19. Acrescentou-se a contraprova de edição de um bem existente com rollback de dados e versões. Sobre a autoridade anterior, a versão final do teste resultou em **3/22 aprovadas e 19 reprovadas**; na candidata `28c87674`, passou **22/22**. Os 25 testes de vínculo continuam aprovados com fixtures fiscais coerentes.

A segunda disputa real segura uma alteração de programa da avaliação em uma transação, inicia a gravação fiscal em outra e aguarda o bloqueio observado no PostgreSQL antes de liberar a primeira. Na primeira candidata, a nota e o recibo eram persistidos apesar do contexto alterado. Na revisão de contexto, também repetida sobre a candidata atual, a RPC lê a linha atual após o lock, rejeita o contexto divergente e deixa zero notas/recibos daquela intenção. Uma nova tentativa explicitamente ajustada ao contexto atual conclui com sucesso. Não há retargeting ou retry automático oculto.

### Proveniência do nome da migration

`20261208030446_permanent_invoice_rpc_link_integrity.sql` recebeu timestamp UTC manualmente antes de a skill Supabase ficar disponível ao integrador; **não foi gerado pelo CLI**. A candidata já estava commitada, mas não havia sido aplicada institucionalmente por esta frente. O integrador determinou preservar essa identidade e registrar a cronologia, em vez de simular geração CLI ou renomear o histórico. As correções inseparáveis de contexto revisaram a mesma candidata não aplicada, com novo commit e hash; nenhum arquivo extra de migration foi criado. Novas migrations posteriores devem ser criadas por `supabase migration new`, conforme a orientação transmitida da skill recém-disponível.

## Revisão cruzada e impactos

A [revisão independente final](independent-fiscal-final-review.md), commit de origem `d2201789`, examinou o SQL `6611a554` e não encontrou bloqueador concreto remanescente no delta. Repetiu 65/65 pgTAP, as disputas de compartilhamento e a composição com inventário. No wrapper real de análise fiscal com Pendência, a análise concluiu e o encaminhamento concorrente recebeu conflito otimista legítimo pela versão da avaliação; a retomada explícita preservou análise/Pendência e concluiu o encaminhamento, sem deadlock. Sua recuperação independente de 30 tabelas é complementar à prova composta de 31 tabelas com histórico CLI e seis memórias não vazias; os alcances não foram somados ou confundidos.

Outro agente da missão examinou independentemente o delta inicial de 17 linhas da função contra a autoridade anterior. Não identificou contraindicação no bloqueio transacional, no tratamento do legado ou na preservação das versões; recomendou a precisão sobre `RETURNING`, incorporada no comentário. A revisão não substitui revisão de CI ou validação hospedada.

| Dimensão | Efeito e obrigação |
| --- | --- |
| Domínio | Reafirma vínculo já exigido para permanente; preserva legado documentado e outras categorias |
| Banco | Uma nova migration funcional após a reconciliação, incluindo guardas de vínculo e contexto; não confundir com os três SQL históricos recuperados |
| Autorização | Nenhuma ampliação; wrappers e assinatura pública preservados |
| Serviços/UI | Sem alteração de layout; intenção malformada recebe erro transacional pelo contrato existente |
| Fiscal/patrimônio | Evita novo resultado permanente órfão na RPC; não cadastra nem inventaria bens reais |
| Bonificação/pendências | Autoridades e independência preservadas, com suites relacionadas executadas |
| Consulta/monitor | Nenhuma exclusão de alerta nem mudança dos critérios de integridade |
| Evidências | Novo teste ligado aos conjuntos da matriz funcional; resultados por SHA |
| Release | Aplicação hospedada exige reconciliação, backup pertinente e gates consolidados; não executada por esta frente |

## Investigação institucional ainda necessária

Os dois registros reais requerem inspeção de originais e da trilha administrativa, feita em acesso privado autorizado. A consulta deve distinguir existência histórica do bem, vínculo inicial, mudanças de classificação/contexto, exclusão, importação e chamada canônica. Recomenda-se:

1. `public.audit_events` para cada ID de nota, incluindo INSERT/UPDATE/DELETE, versões antigas/novas, campos alterados, autor, request e tempo.
2. Eventos patrimoniais relacionados por identidade comprovada; escola, competência e número são filtros de investigação, não prova suficiente para vincular automaticamente.
3. `radar_private.invoice_operation_idempotency` filtrado pelo ID em `result #>> '{invoice,id}'`. Um recibo pode comprovar v2; sua ausência não distingue v1, SQL direto ou importação.
4. Logs administrativos, ledger de correção e execuções de importação pertinentes.
5. Documentos originais e versões disponibilizados pela escola, para confirmar natureza e informações necessárias ao bem.

`actor_user_id IS NULL` não identifica um agente, e a ausência de um registro patrimonial atual não prova que ele nunca existiu. A correção institucional deve usar evidência e identidade, sem inventar patrimônio ou alterar classificação para silenciar o alerta. Até essa confirmação, permanece a distinção entre **defeito estrutural reproduzido e corrigido** e **causa das ocorrências reais ainda não estabelecida por esta frente**.
