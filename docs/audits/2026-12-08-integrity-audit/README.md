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
| Publicação do conjunto técnico | Duas rejeições anteriores da revisão automática de aprovação em `create_tree`. A primeira motivou a exclusão de quatro corpos documentais institucionais; a segunda abrangeu runbooks e detalhes técnicos de produção. Em 08/12 o proprietário autorizou expressamente publicar códigos, SQL originais, correções, testes sintéticos, contratos, documentação e evidências técnicas desta missão, incluindo envio ao #597, homologação, integração e publicação após validação. O envio será retomado sob essa autorização; qualquer novo bloqueio deve ser registrado sem contorno. |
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
