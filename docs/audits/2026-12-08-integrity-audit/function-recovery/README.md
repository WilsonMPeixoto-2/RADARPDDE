# Recuperação delimitada da definição fiscal

**Data:** 08/12/2026. **Classe:** prova técnica e procedimento subordinados ao
checkpoint desta missão e ao runbook de migrations/recuperação. Não autoriza
executar a reversão em Production nem substitui recuperação de dados.

## Conclusão e alcance

É possível preservar e restaurar exatamente o objeto alterado pela candidata
fiscal: `radar_private.save_invoice_with_effects_impl(jsonb,jsonb,jsonb,integer,integer,integer,jsonb)`.
O ensaio descartável comprovou a aplicação da candidata, preservação dos dados,
uma operação fiscal legítima posterior e a recuperação da definição anterior
sem modificar os registros existentes ou os produzidos pela operação posterior.

Essa é uma **cópia recuperável da definição de um objeto**, adequada para
preparar sua compensação técnica. **Não é backup institucional completo, backup
de dados, PITR ou prova de que um responsável dispõe de cópia atual recuperável
do acervo.** Nenhum dump institucional foi criado, baixado ou publicado nesta
revisão. A disponibilidade e a suficiência do backup de dados continuam não
confirmadas; este ensaio não torna esse critério geral da missão aprovado.

## Fonte reservada e reprodução local

O integrador preservou a definição e os metadados observados em leitura no
Supabase institucional em **cópia reservada disponível ao responsável, fora do
Git**. O checkpoint único registra a rejeição automática da publicação desses
dois artefatos e a alternativa adotada. Não há nesta pasta cópia do corpo
extraído de produção, foto de proprietário/ACL ou link para o arquivo reservado.

Os dois roteiros de prova capturam `pg_get_functiondef` **exclusivamente no banco
local reconstruído com as 72 migrations originais**, antes de qualquer escrita.
Validam o endpoint descartável, o histórico de versões e o MD5 esperado. A
definição decodificada de JSON fica em memória e serve para a restauração no
mesmo ensaio; seu conteúdo não é exportado. A comparação completa de
proprietário, ACL e demais propriedades permanece entre as três posições do
objeto local, sem depender de uma lista administrativa transportada de produção.

| Identificação | Valor |
|---|---|
| SHA-256 do arquivo histórico reservado, bytes preservados | `6b4f69dc3774fa56a6b4c6a404e0150e49e40476998e20f6d47f8eaa40deb2f8` |
| SHA-256 da definição exata capturada no baseline local por JSON | `44659ef32b2c46e89dd98f5c2bdf3945f102ac909e03b523d6c19bd9d6450b4b` |
| MD5 esperado da definição, confirmado na captura local | `501237c356338518652676642a1402f3` |
| Candidata examinada | `e76bd4b5`; prova composta `f1072032` |
| Migration | `20261208030446_permanent_invoice_rpc_link_integrity.sql` |
| SHA-256 da migration examinada | `6611a554a39c230fbf2e6e69b8bf27f9e0bd38980617fc8a6c6cf9dd29dbfd83` |
| MD5 da definição após aplicação local | `38e175c0ddb411014ceee520c868bb74` |

A definição exata retornada pelo PostgreSQL e o arquivo histórico **não têm os
mesmos bytes**. Os novos recibos mostram que acrescentar deliberadamente um
único `\n` de transporte à definição local produz o hash `6b4f69dc…` do arquivo
reservado. O hash `44659ef3…` identifica o valor exato decodificado de JSON; o
MD5 esperado identifica esse mesmo valor no catálogo. Essa distinção explica
os hashes diferentes sem alegar igualdade de arquivos. O ensaio restaura o
valor exato local, acrescentando somente o separador SQL necessário à transação;
não carrega nem modifica o arquivo histórico para executar a prova.

## Alcance efetivo da candidata

A migration contém uma transação com `CREATE OR REPLACE FUNCTION`. Não chama a
função fiscal durante a aplicação, não modifica tabela ou índice, não executa
backfill, não muda a assinatura e não concede/revoga privilégios. Os comandos
de gravação no corpo são código de operações futuras, não DML executada ao
definir a função.

No ensaio, foram preservados OID, assinatura, tipo de retorno, linguagem,
proprietário, ACL, `search_path`, volatilidade, comportamento com nulos,
paralelismo, custo e demais propriedades comparadas. No catálogo dos schemas
`public` e `radar_private` reconstruídos localmente, somente o hash do corpo
desta função mudou. A restauração devolveu o catálogo ao valor original.

Essa observação local não reproduz event triggers gerenciados do Supabase.
O integrador complementou a prova em 08/12/2026 com leitura remota do catálogo
e dos corpos dos **seis event triggers ativos**, todos no schema `extensions`.
A evidência abaixo foi transmitida pelo integrador; o revisor desta salvaguarda
não executou a consulta remota.

| Event trigger | Evento/filtro observado | Relação com a candidata |
|---|---|---|
| `issue_graphql_placeholder` | `sql_drop`, somente `DROP EXTENSION` | Não dispara para esta definição de função |
| `issue_pg_cron_access` | `ddl_command_end`, somente `CREATE EXTENSION` | Não dispara para esta definição de função |
| `issue_pg_graphql_access` | `ddl_command_end`, somente `CREATE EXTENSION` | Não dispara para esta definição de função |
| `issue_pg_net_access` | `ddl_command_end`, somente `CREATE EXTENSION` | Não dispara para esta definição de função |
| `pgrst_drop_watch` | `sql_drop` | Não dispara para esta definição de função |
| `pgrst_ddl_watch` | `ddl_command_end`, sem filtro de tag | Único pertinente; o corpo apenas notifica `pgrst` com `reload schema` |

O integrador não encontrou event trigger customizado. Na leitura dos corpos,
o único pertinente a `CREATE OR REPLACE FUNCTION` não contém DML ou mudanças
de grants; sua consequência é a notificação para recarga do schema do PostgREST.
Isso complementa a avaliação do alcance da DDL no estado remoto observado,
sem tornar o ensaio PostgreSQL genérico uma reprodução da pilha hospedada.
Permanecem necessários os gates da candidata integrada e a conferência da
definição atual antes da aplicação. Não desabilitar triggers ou alterar
privilégios para reproduzir o resultado.

## Prova executada com captura local

[`local-baseline-proof.json`](local-baseline-proof.json) contém o novo resultado
agregado; [`disposable-proof.py`](disposable-proof.py) conserva a reprodução.
O [segundo roteiro adaptado](independent-6611/proof.py) foi reexecutado em outro
clone vazio e gerou [recibo próprio](independent-6611/local-baseline-proof.json).
Os dois recibos identificam a base `253776a2`, o hash exato do roteiro na árvore
de trabalho e a migration fiscal `6611a554`, que permaneceu inalterada. A nova
execução do segundo roteiro é uma verificação do mecanismo adaptado pelo autor
desta alteração; não se atribui retroativamente ao revisor independente anterior.

1. Partida de clones vazios de PostgreSQL 17 descartável, com o histórico das
   72 migrations originais conferido e a definição capturada localmente antes
   de aplicar a candidata; MD5 validado como `501237c3…`.
2. Criação de fixtures exclusivamente sintéticas, incluindo bem e nota
   vinculados e uma órfã histórica representativa, para não depender apenas de
   tabelas vazias.
3. Captura de metadados e digests de dados; aplicação da candidata.
4. Confirmação de que somente o corpo da função mudou e de que os dados de
   **31 tabelas** nos schemas presentes `auth`, `public`, `radar_private` e
   `supabase_migrations` permaneceram iguais, incluindo uma fixture sintética
   não vazia em cada uma das seis tabelas de memória recuperadas.
5. Execução das duas suítes fiscais: **25/25 + 40/40 = 65/65 pgTAP** aprovados;
   suas transações não alteraram as fixtures persistidas do ensaio.
6. Gravação legítima pela RPC v2 sob o contrato candidato, com dados sintéticos.
7. Restauração da DDL original numa transação; comprovação de igualdade integral
   do catálogo examinado e de preservação dos dados, incluindo a escrita do
   passo anterior.

Os dois clones compararam **31 tabelas**, passaram **65/65 pgTAP** cada um e
preservaram o histórico de migrations. A prova composta mantém uma fixture em
cada uma das seis memórias; o segundo roteiro confirma adicionalmente a
neutralidade da reaplicação local da definição. Ambos comprovam a restauração
integral das propriedades locais da função, incluindo OID, proprietário, ACL e
configuração, sem publicar seus valores administrativos.

Preservar uma escrita posterior demonstra compatibilidade e ausência de
apagamento pela troca de definição. **Não demonstra capacidade de desfazer uma
escrita incorreta nem de recuperar dados perdidos.**

### Limites do ambiente de prova

O ensaio atual usa clones vazios do baseline local reconstruído com 72 migrations.
A recuperação de definição não modifica esse histórico; a prova separada de
aplicação da 73ª versão conserva os recibos reais da CLI. O
PostgreSQL genérico não reproduz Auth HTTP, PostgREST, Realtime nem event
triggers hospedados. O coletor canônico foi reutilizado para comparar objetos;
nenhuma lista artificial de migrations foi criada. Grants de uso dos
schemas `auth`/`extensions` foram preparados exclusivamente no harness
descartável para os claims sintéticos e pgTAP. Não são alterações propostas à
Production. O ensaio não substitui reconstrução completa ou os gates da CI.

Na preparação da prova histórica anterior, ocorreram erros do harness: literal Python, ausência da tabela
gerenciada de migrations, visibilidade inicial do pgTAP e delimitador SQL ao
compor a restauração. Foram corrigidos no harness, com nova cópia do baseline
descartável; o ensaio final passou. Nenhum desses erros foi tratado como
defeito do produto ou omitido por flexibilização de uma asserção.

Os recibos anteriores foram preservados sem alteração:

- [`disposable-proof.json`](disposable-proof.json): ensaio composto anterior de
  `6611a554`, com fonte DDL então fornecida pelo integrador.
- [Recibo independente anterior](independent-6611/proof.json): 30 tabelas no
  clone genérico sem histórico de CLI; não descreve a reexecução adaptada atual.
- [`disposable-proof-3357-historical.json`](disposable-proof-3357-historical.json):
  candidata intermediária rejeitada na revisão funcional; não homologa `6611a554`.

Para repetir o mecanismo atual, preparar dois clones vazios das 72 migrations
no endpoint local `127.0.0.1:55439`, usuário local `postgres`, com os nomes
`radar_recovery_local72` e `radar_recovery_local72_independent`. Executar o
roteiro correspondente com `PGDATABASE` explícito e
`RADAR_ALLOW_DISPOSABLE_FUNCTION_RECOVERY=true`. O harness sintético deve conter
pgTAP e as dependências locais de Auth; os roteiros recusam redirecionamento por
`PGHOSTADDR`, `PGSERVICE` ou `PGSERVICEFILE`. Nunca apontar esses ensaios para
um banco institucional ou reutilizar suas fixtures como dados reais.

## Procedimento de eventual compensação

A cópia reservada da definição é uma fonte de recuperação sob custódia do
responsável. Não deve ser publicada como evidência nem colocada diretamente no
diretório de migrations automáticas de uma instalação limpa.

Se uma regressão exigir restaurar esta definição, o integrador deve:

1. Identificar precisamente o incidente, a candidata aplicada e as operações
   posteriores. Preferir correção por avanço quando houver efeito em dados.
2. Conferir o hash da DDL preservada e reler a definição atual, seu proprietário,
   ACL e configuração. Interromper se o objeto já tiver outra alteração não
   reconciliada.
3. Preparar uma **nova migration compensatória**, com identidade histórica
   própria, guardas para o hash esperado e a DDL original preservada. Não apagar
   a migration anterior nem executar `migration repair` para simular reversão.
4. Validar a compensação no descartável equivalente e executar os gates
   pertinentes. Aplicar somente no escopo operacional autorizado.
5. Confirmar que o objeto voltou à definição esperada e que registros,
   auditorias e idempotência continuam preservados. Executar diagnóstico de
   integridade e leitura autenticada pertinente.

Restaurar a definição anterior também **reabre as falhas fiscais comprovadas**.
Não constitui regularização das duas notas institucionais e não deve ser
apresentado como correção dos dados. A decisão de compensar precisa considerar
esse efeito, além da preservação histórica e das operações concorrentes.

## Backup institucional permanece uma questão separada

O runbook registra backup pontual de **13/10/2026**, com limitações explícitas de
custódia e senha histórica. Esse registro não comprova acesso atual nem cobre
as alterações e a memória operacional/financeira posteriores. O gate de duas
pilhas da manutenção de dezembro demonstra a mecânica de backup/restauração
com fixtures; não certifica o acervo institucional atual.

A evidência aqui produzida permite avaliar o risco e a recuperação **do objeto
DDL específico**. A conclusão sobre backup institucional suficientemente
recente, custódia e recuperação de dados exige evidência própria em destino
restrito autorizado. Este trabalho não propõe nem autoriza exportar dados
institucionais para artifacts do GitHub, mesmo cifrados.
