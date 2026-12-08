# Revisão independente — fidelidade e isolamento da restauração descartável

**Data:** 08/12/2026. **Classe:** prova subordinada ao checkpoint da auditoria.
Revisão por agente distinto do autor, sem alterações no worktree de implementação,
sem consultas ou escritas institucionais, sem push e sem alterações fiscais.

## Objeto e conclusão

Revisados os arquivos sobre a base `e4b292d74f4571ae171dec1629cc339407ca13ae`:

| Arquivo | SHA-256 examinado |
|---|---|
| `scripts/verify-supabase-backup-restore.mjs` | `291fdd7be638d87b5e00f5ef11febee3257a2349b9b8ab077534191011f54b70` |
| `supabase/verification/prepare-disposable-restore.sql` | `4b34eb20228a55b4fec9c8cd79eba38c075c9ca1776a58d776d8661871a7b922` |

Não foi identificado bloqueador remanescente nesse delta. A preparação corrige a
herança de permissões do destino descartável, preserva os grants legítimos do
backup e mantém a comparação estrita. A conclusão é sobre os arquivos acima;
os gates de duas pilhas Supabase no commit integrado continuam necessários.

A documentação oficial de [Supabase db dump](https://supabase.com/docs/reference/cli/supabase-db-dump)
explica que defaults da instância de destino podem conceder mais permissões que
as existentes no dump e orienta remover esses defaults antes do schema. O uso
no ensaio foi delimitado ao destino descartável; não é instrução para revogar
permissões do banco institucional.

## Delimitação reforçada durante a revisão

A primeira forma do reparo verificava apenas loopback e ainda removia o histórico
antes da transação da restauração. Isso não provava que a conexão pertencia à
segunda pilha vazia. O autor incorporou os ajustes solicitados:

- A operação recebe explicitamente origem e destino; exige destino
  `55322/postgres` e recusa a mesma identidade de banco da origem.
- O helper compartilhado recusa parâmetros de URI que substituem o endpoint:
  `host`, `hostaddr`, `port`, `dbname`, `service` e `servicefile`.
- Um guard SQL, antes de qualquer REVOKE, recusa `radar_private`, relações
  públicas e funções/procedures públicas que não pertençam a extensões.
- Guard, limpeza dos defaults, remoção do histórico e restauração agora pertencem
  à mesma chamada `psql --single-transaction --variable ON_ERROR_STOP=1`.
- O opt-in do ensaio e a criação da segunda pilha no diretório descartável são
  preservados. O arquivo de preparação não é migration institucional.

A possibilidade de override foi comprovada sem rede externa: a URI local com
porta declarada `1` e parâmetro `port=55439` conectou no PostgreSQL local `55439`,
confirmado por `inet_server_port()`. O novo helper rejeita essa URI. A
[documentação do libpq](https://www.postgresql.org/docs/17/libpq-connect.html#LIBPQ-CONNSTRING-URIS)
permite expressar parâmetros do endpoint na query string; conferir somente o
hostname ou a porta hierárquica seria insuficiente.

## Contraprova independente de grants legítimos

Foi criado outro cluster PostgreSQL 17 descartável. Uma origem exclusivamente
sintética recebeu concessões positivas deliberadas de `anon`, `authenticated`
e `service_role` sobre tabela, sequência e função, além de defaults parciais
legítimos. O destino começou com defaults Supabase mais amplos. O schema foi
obtido executando o script real emitido por `supabase db dump --dry-run`, CLI3.5.

Resultados:

1. Executar a preparação na origem preenchida foi recusado antes de mudança;
   ACL e a linha sintética do histórico permaneceram intactas.
2. Preparar o destino novo e restaurar o dump preservou todos os grants
   positivos examinados, incluindo SELECT anônimo, INSERT autenticado, USAGE
   da sequência e EXECUTE de função por ambos os papéis.
3. ACLs de schema e defaults permaneceram equivalentes. O próprio
   `fingerprintCatalog` do produto foi idêntico nos dois bancos, e
   `schemaCatalogDifferences` retornou nenhuma diferença.
4. O fingerprint final foi
   `ca5a2038ab730964cf524dfe1d0e8c3761ff2acd2fefda84f2d06d784b5a4383`.
5. Os dois arquivos de testes unitários de fingerprints e do gate de backup
   passaram **12/12** na execução independente, sem skips.

O primeiro harness do revisor comparava a ordem textual bruta dos elementos de
ACL e produziu um falso alarme: GRANT replay alterou a ordem, sem mudar as
permissões. O harness passou a usar o fingerprint canônico existente, que já
ordena os privilégios efetivos, e foi executado novamente em dois bancos novos.
Nenhuma regra, fingerprint ou asserção do produto foi afrouxada.

## Fingerprint e diagnósticos

O cálculo conserva as mesmas categorias e o SHA-256 do catálogo completo já
examinado. O novo seletor apenas compartilha a seleção existente entre hash e
diagnóstico. O resultado do diagnóstico não participa de uma exclusão ou
normalização de divergências. O gate ainda falha se schema, dados, Auth ou
histórico não coincidirem.

O diagnóstico inclui identidade de objeto, campos alterados e hashes; não inclui
valores institucionais, SQL de corpos ou conteúdos de documentos. O teste do
autor com sentinela de corpo SQL confirma a ausência desse conteúdo no JSON.
A prova RED/GREEN do autor encontrou 80 objetos divergentes apenas por grants
na reprodução e confirmou equivalência depois da preparação; essa lista não
foi atribuída retroativamente aos logs antigos do CI, que não preservaram os
catálogos necessários para tal conclusão.

## Limites

Esta revisão não executou Docker/Auth/PostgREST/Realtime nem o workflow completo
de duas pilhas. A contraprova mínima acrescenta cobertura da preservação de
grants positivos e da recusa de destino ocupado; não substitui o conjunto do
RADAR ou um ensaio de restauração institucional. Não comprova custódia,
atualidade ou recuperabilidade de backup de produção. Não autoriza alterações
no banco institucional. A frente fiscal e as permissões institucionais
permaneceram inalteradas.
