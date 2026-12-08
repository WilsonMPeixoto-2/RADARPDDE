# Auditoria de integridade do RADAR PDDE — 08/12/2026

**Estado: execução autorizada em andamento; não homologada integralmente.**

Este é o checkpoint único da missão posterior ao [fechamento da manutenção](../2026-12-07-maintenance-closure/README.md). Relatórios especializados e evidências desta pasta subordinam-se a este registro. Os resultados históricos da manutenção permanecem válidos nos respectivos SHAs; não são atribuídos às candidatas desta missão.

## Autorização e limites

O proprietário autorizou investigação de código e fontes oficiais, consultas administrativas de leitura, recuperação dos SQL originais, reconciliação seletiva do #587, reprodução descartável, correções comprovadas, integração à main e publicação após homologação. A missão inclui investigar individualmente as duas ocorrências fiscais indicadas pelo proprietário e preservar a memória operacional existente.

Operações institucionais corretivas exigem fundamentação documental, auditoria, proteção contra concorrência e backup apropriado. Não há autorização para reset institucional, histórico artificial, migrations vazias, permissões ampliadas, registros fictícios, remoção de dados ou desenvolvimento de novas funcionalidades do RADAR Intelligence. Reparos excepcionais do histórico e operações destrutivas continuam exigindo justificativa e autorização específica. Nenhuma comunicação externa às escolas foi autorizada.

## Estado inicial reconfirmado

- Main: `5340cc061165e4726ddaa982c920b1173e6949dc`, preservando #593–#596.
- Supabase `scnryinorqeucbfkioxo`: `ACTIVE_HEALTHY`, PostgreSQL 17.12; consultas desta investigação executadas em transações `READ ONLY`.
- Histórico administrativo: **72 migrations**, frente a **69 arquivos** na main inicial. As três versões ausentes foram recuperadas do campo `statements`, não recriadas por inferência.
- `production_integrity_check()`: `issues_detected`, `totalIssues=2`; 20 controles, apenas `permanent_invoices_without_linked_asset` com ocorrências. Identificadores e evidências institucionais detalhadas permanecem em fontes privadas autorizadas.
- Inventário estrutural remoto coletado: 30 relações, 334 colunas, 184 constraints, 93 índices, 59 triggers, 137 funções e 80 políticas nos schemas `public` e `radar_private`. A contagem é inventário, não prova isolada de equivalência.
- A geração de tipos foi solicitada apenas para o schema público. O SQL financeiro recuperado já contém três RPCs públicas existentes em produção; isso não autoriza expor tabelas privadas.

## SQL originais recuperados

| Versão | Nome | SHA-256 do SQL original |
| --- | --- | --- |
| `20261203193122` | `pdde_operational_evidence` | `d82e45e670e4a532ebd33624dec60e045fafdeaf692fddda7600da92c629d3f6` |
| `20261203194118` | `pdde_evidence_nullable_program` | `7bb48b926cce91c5c0d34fa555e0d915e7e1361300beab68d36e64874978ff06` |
| `20261205013707` | `pdde_financial_memory` | `3bfd01ab058f42481464081653ae271a69751e98650c16a973bfe0a416142b6c` |

As duas primeiras correspondem byte a byte aos arquivos do #587. Os originais não devem ser reaplicados à produção. A reconstrução estrutural descartável reproduziu os objetos da aplicação; os resultados e os limites estão no relatório especializado abaixo.

## Resultados técnicos em apuração

Reproduções em PostgreSQL descartável identificaram aceitação de comandos fiscais incompletos capazes de persistir nota permanente sem vínculo, além de relações de contexto incoerentes. A investigação da causa de cada registro institucional é independente: reproduzir um defeito não prova que ele originou determinada ocorrência histórica.

Foram também preparadas correções para uma corrida de restauração de sessão, validação insuficiente do resultado do monitor SQL e cobertura incompleta de schemas privados no comparador de backup/restauração. Os testes especializados conservam resultados antes/depois e limites do ambiente. A homologação conjunta, incluindo Auth e navegador reais, ainda não está concluída.

## Critérios de saída e próximas verificações

1. Confrontar originais, catálogo efetivo e reconstrução completa descartável; atualizar contratos estritos e Preview.
2. Preservar e reconciliar seletivamente o #587, sem sobrescrever decisões posteriores.
3. Revisar e testar as correções estruturais e os caminhos legítimos relacionados.
4. Investigar auditoria e documentação original das duas ocorrências; corrigir dados apenas com evidência suficiente.
5. Confirmar backup institucional atual e recuperável antes de alterações institucionais relevantes.
6. Executar gates no SHA efetivo, integrar, confirmar publicação e repetir verificações não destrutivas.
7. Registrar impedimentos reais, caso algum critério não possa ser concluído; não declarar `healthy` por omissão ou flexibilização.

## Candidata de reconciliação — PR #597

A candidata publicada no [PR #597](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/597) reúne as 72 migrations, a recuperação seletiva do #587, o comparador de backup privado, o monitor estrito e a correção de sessão. O conjunto técnico foi enviado no HEAD `e4b292d74f4571ae171dec1629cc339407ca13ae`, após a autorização expressa do proprietário. Sua árvore `a20074b71370070ccace8ca62727635e6e6138e7` é exatamente igual à composição local `731236aa` e ao merge sintético `988ee402`. O checkpoint anterior `e9d12c93` continha somente documentação inicial. A migration fiscal nova será tratada em candidata separada, após os controles pertinentes à alteração institucional.

O PR avançou para `394518b54b1c298df2ea9c648583b2aa93f045ea`, árvore
`e27d4bdd422bd698612279af48a138ae1d5532ea`, com as correções comprovadas dos
gates da CLI e de restauração. O GitHub confirmou a árvore idêntica à composição
local `504c6c64`; a nova CI está em execução. A candidata fiscal abaixo incorpora
exatamente essa base técnica.

- [Reconciliação, catálogo e backup](migration-backup-review.md): originais iguais ao histórico; reconstrução estrutural com zero divergência nos objetos da aplicação e classificação explícita das diferenças gerenciadas.
- [Conexão, sessão e monitor](connection-monitor-review.md) e [revisão independente](independent-connection-review.md): defeitos reproduzidos e provas antes/depois; a primeira CI da composição aprovou as jornadas em navegador com Auth real descartável, conforme o recibo abaixo. A leitura autenticada institucional permanece sem prova atual.
- [Leitura inicial de produção](evidence/production-readonly-baseline.json): dez consultas complementares sem ocorrências; seis tabelas de memória com 8.686 registros. Digest serve para comparação de preservação, não como backup.
- Manifesto e smoke não autenticado do domínio oficial confirmaram `5340cc06`, 54 assets e bloqueio anônimo HTTP401. Não certificam a jornada autenticada.

As evidências de subfrentes identificam os commits locais examinados e hashes dos arquivos. Quando a candidata remota consolidada tiver SHA diferente, sua homologação deve constar separadamente; não atribuir-lhe automaticamente os testes de outra árvore.

Este checkpoint não declara correção dos dados, aplicação de nova migration, merge ou publicação em Production desta missão. Essas ações serão registradas somente após confirmação direta.

## Validação composta e impedimentos atuais

`npm run test:readiness` terminou com exit code 0 na composição local
`fde2fc3c`: **1.643 testes unitários e 8 testes de integração aprovados, sem
falhas nem skips**. Os ajustes posteriores até `d9d689bb` alteram documentação
e o catálogo de continuidade, sem modificar esse código. O recibo CLI
acrescentado em `e23d5c60` refere-se ao SQL fiscal candidato identificado no
próprio recibo; não homologa automaticamente uma revisão posterior.

A revisão independente da candidata fiscal de SHA-256 `3357b270…` encontrou
dois bloqueadores adicionais em PostgreSQL real descartável: editar a identidade
de um bem compartilhado pode tornar outra NF incoerente; a nova ordem de locks
da candidata provoca deadlock com um encaminhamento patrimonial que concluía
na baseline. A candidata foi retida e corrigida no SQL de SHA-256
`6611a554a39c230fbf2e6e69b8bf27f9e0bd38980617fc8a6c6cf9dd29dbfd83`.
A composição fiscal separada `918e1619` recebeu 540/540 asserções pgTAP e
revisão independente, com novas provas de concorrência e recuperação. Os ensaios
favoráveis do SQL anterior permanecem históricos. A composição completa ainda
aguarda os gates de Supabase/Auth/CI e não foi aplicada institucionalmente.

| Dependência | Estado comprovado em 08/12/2026 |
| --- | --- |
| Publicação do conjunto técnico | Duas rejeições anteriores da revisão automática de aprovação em `create_tree` foram preservadas na documentação. Em 08/12 o proprietário autorizou expressamente publicar códigos, SQL originais, correções, testes sintéticos, contratos, documentação e evidências técnicas desta missão, incluindo envio ao #597, homologação, integração e publicação após validação. O novo envio foi aceito; o commit `e4b292d7` foi publicado e a branch conferida. |
| CI do checkpoint remoto | Cinco workflows concluídos com sucesso no HEAD `e9d12c93`; validam a árvore desse checkpoint, sem as correções locais. Não substituem CI da candidata composta. |
| Supabase Preview | O check desse HEAD está `skipped`: criação de branches por PR desativada na integração. Não é prova de reconciliação aprovada. O histórico remoto continua com 72 versões e a main com 69. |
| Vercel do checkpoint | Deploy ignorado pelo filtro de build de documentação. Produção permanece na main `5340cc06`. |
| Leitura autenticada de produção | No run `47969050947`, contratos e aviso de provisionamento passaram, mas o job de leitura autenticada foi `skipped`. Não há prova atual de execução com contas provisionadas. |
| Documentos institucionais | Links originais das duas escolas recuperados da memória privada. O conector SharePoint atual não abriu os links; no navegador foi confirmada a exigência de autenticação Rioeduca. Nenhum documento fiscal original foi presumido lido. |
| Backup institucional atual | Disponibilidade, custódia e restauração de um backup adequado ao ato institucional ainda não confirmadas. A prova descartável de recuperação de função tem alcance limitado ao objeto e não substitui backup dos dados. |

A atualização do corpo do PR registra os impedimentos e a publicação técnica
autorizada. Os detalhes institucionais desnecessários à revisão permanecem nas
fontes privadas autorizadas; não foram copiados para logs públicos para superar
a falta de acesso documental.

## Candidata fiscal separada — corte `6611a554`

A candidata local de 73 migrations incorpora a base de reconciliação e a correção
fiscal revisada em `e76bd4b5`; o registro histórico dos bloqueadores de `3357b270`
acima foi preservado. A [frente fiscal](fiscal-asset-integrity.md) reúne alcance,
RED/GREEN, análise dos locks, limites de DML direto/importação e as provas
compostas. A reconstrução via CLI aplicou todos os 72 originais e somente a
73ª versão corretiva, preservou o histórico anterior e terminou sem pendências
no dry-run. As 22 suítes SQL passaram 540/540 asserções; a recuperação delimitada
comprovou preservação de 31 tabelas com fixtures não vazias nas seis memórias.

O SQL completo de pós-apply permaneceu estrito e falhou pela ausência da extensão
`pg_jsonschema` no harness PostgreSQL genérico; Supabase completo e jornadas
autenticadas mantêm os gates próprios. O histórico institucional observado
continua em 72. A composição segue para a branch autorizada
`fix/invoice-asset-integrity-20261208`, com a migration original
`20261208030446_permanent_invoice_rpc_link_integrity.sql`. Não houve merge,
aplicação hospedada ou regularização das ocorrências. A CI deve comprovar essa
árvore na pilha Supabase completa; documentação institucional e backup de dados
continuam com seus limites explícitos. Os quatro índices operacionais preservam
exatamente os bytes da main inicial.

O merge da candidata fiscal deve ser tratado como possível aplicação automática
da 73ª versão pela integração Supabase. Antes dele, reconferir a definição remota,
ACL e histórico, a [recuperação delimitada](function-recovery/README.md) e o
[recibo de segurança da integração](evidence/integration-publication-safety.json).
Não usar `apply_migration` com versão automática nem `repair` para adaptar o
histórico a esta migration. A cópia da definição permite compensação do objeto;
não certifica recuperação de dados ou de operações posteriores.

### Publicação fiscal: artefatos reservados e prova local

A revisão automática de aprovação de `create_tree` recusou publicar
`function-recovery/production-before.sql` e
`function-recovery/production-before-metadata.json`: eram a cópia integral da
definição observada em produção e sua foto administrativa de proprietário/ACL.
A rejeição não foi contornada. Os dois arquivos foram retirados da árvore
candidata; a cópia exata ficou reservada, fora do Git, disponível ao responsável.
Nenhum identificador ou link privado de custódia integra esta documentação.
Esse bloqueio específico pertence à candidata fiscal e não altera o PR #597.

A alternativa substitui a dependência dos arquivos reservados nos dois roteiros
de recuperação pela captura, **em memória**, da definição reconstruída no banco
local de 72 migrations. O MD5 esperado é validado antes de qualquer escrita.
As comparações integrais de OID, proprietário, ACL, configuração e demais
propriedades foram mantidas; a foto administrativa de produção não é necessária
à prova. A migration fiscal conserva SHA-256 `6611a554…`.

Os [novos recibos de recuperação](function-recovery/README.md) resultam de dois
clones sintéticos frescos: **65/65 pgTAP em cada roteiro**, 31 tabelas preservadas,
catálogo restaurado e escrita legítima posterior mantida. A prova composta
inclui fixtures não vazias nas seis memórias. Os recibos históricos permanecem
inalterados. A definição local exata tem SHA-256 `44659ef3…`; uma cópia em memória
com um único newline adicional de transporte produz `6b4f69dc…`, o hash raw do
arquivo histórico reservado. Os bytes diferentes são explicitamente
distinguidos. Não houve leitura ou escrita de produção, push ou aplicação
hospedada para essa adaptação; ela não certifica backup dos dados institucionais.

### Conferência institucional antes da integração

A [nova consulta somente leitura](premerge-production-readonly.sql), de
08/12 às 01:28 em `America/Sao_Paulo`, confirmou os mesmos nomes, versões e
fingerprints de statements das 72 migrations desde a coleta inicial. As seis
tabelas de memória conservaram exatamente as contagens e os digests de seus
8.686 registros. O corpo fiscal continua no hash original `501237c3…` e o
monitor mantém duas ocorrências, sem flexibilização.
[Resultado agregado](evidence/premerge-production-readonly.json).

O [preflight CORS hospedado](evidence/premerge-edge-preflight.json), executado
pelo script canônico com duas requisições OPTIONS, retornou 200 para a origem
autorizada e 403 para a origem indevida. Essa é a posição anterior ao merge;
não substitui a conferência posterior de publicação ou uma sessão autenticada.

A revisão automatizada Codex solicitada no #597 não concluiu: os comentários
`7505836803` e `7505839621` registram limite de utilização de code reviews.
Não houve revisão submetida nem achado inline nessa tentativa. As revisões
críticas locais e independentes estão preservadas; não foram apresentadas como
aprovação do serviço automatizado.

## Direcionamento causal confirmado pelo proprietário

Em 08/12 o proprietário pediu priorizar a hipótese de lançamentos históricos
incompletos durante o trabalho de vários agentes no Drive e no Supabase,
preservando as correções comprovadas e evitando reformular fluxos canônicos
funcionais. A consulta administrativa somente leitura confirmou o agregado
informado: **154 de 512** INSERT/UPDATE de notas entre 16 e 18/11 sem
`actor_user_id` nem `request_id`, usando `America/Sao_Paulo`. O mesmo recorte
nominal em UTC contém 152 de 510; explicitar o fuso evita contradição aparente.
[Evidência agregada](evidence/assisted-entry-history-aggregate.json).

Nas duas ocorrências investigadas, o histórico privado distingue a conversão
de uma despesa a identificar para permanente sem vínculo e a inserção de outra
já permanente sem vínculo. Não foram recuperados eventos correspondentes de
criação/exclusão do patrimônio no recorte examinado. Ausência de autor ou
recibo não identifica o executor nem prova, sozinha, SQL direto. A coluna de
autor também possui FK com `ON DELETE SET NULL`, limite que impede tratar o
valor atual nulo como prova isolada da identidade original.

O fluxo fiscal usual examinado prepara o efeito patrimonial e usa a RPC
atômica. A correção candidata preservada limita-se às entradas malformadas
efetivamente reproduzidas nessa autoridade. DML administrativo, métodos
genéricos e importação têm outro alcance; não foram acrescentadas constraints
genéricas nem mudanças de permissões para tentar regularizar o legado. A
regularização das ocorrências depende de evidência documental suficiente.

## Primeira homologação remota e correções dos gates

O [recibo observado da CI](evidence/pr597-ci-e4b292d7.json) conserva os resultados
da árvore `a20074b7`, seus IDs e URLs. No corte de 08/12 às 04:11 UTC havia 11
workflows aprovados, dois com falha e quatro em andamento; o arquivo é uma
posição histórica, não aprovação da release. Os jobs verdes comprovam 1.643
unitários, 149 testes de domínio, oito integrações, **1.097 asserções SQL em 49
arquivos**, 19 jornadas de frontend/Auth/RLS/performance, cinco de login tardio
e histórico protegido, duas de confiabilidade real e 16 contratos SQL. Os
jobs de leitura institucional e Supabase Preview ficaram `skipped` e não foram
contabilizados como validação de produção.

Dois defeitos de homologação impediram a integração dessa candidata:

1. O consumidor JSON da prova CLI esperava `result.rows`, mas o Supabase CLI
   3.5 retorna um array. O SQL remoto descartável havia concluído em leitura
   obrigatória, com as 72 versões. A correção local `1d45016a` executa o bloco
   real do YAML em testes, aceita o array e rejeita envelopes, cardinalidades
   ou garantias incorretas: RED com duas falhas, GREEN com cinco testes aprovados.
2. A comparação estrita do backup detectou diferença de catálogo, embora dados,
   Auth e migrations fossem iguais. A reprodução identificou privilégios
   padrão adicionais herdados no destino novo durante a restauração. A
   correção pertence somente ao ensaio descartável e conserva a comparação
   de ACL; a prova e a revisão ficam no [relatório de migrations e backup](migration-backup-review.md).

A nova árvore precisa passar novamente pelos gates aplicáveis. Nenhum retry
da árvore que falhou foi usado para encobrir essas causas, e as provas locais
dos reparos não foram atribuídas ao HEAD `e4b292d7`.
