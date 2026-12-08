# Reconciliação de migrations e cobertura privada do backup

## Escopo e evidências de origem

Esta frente executa a missão de integridade autorizada pelo proprietário, sobre a
main inicial `5340cc061165e4726ddaa982c920b1173e6949dc`. Preserva os dados e as
permissões institucionais. Não executa reset, repair, reaplicação de SQL nem
escrita sintética no banco hospedado. O estado consolidado da missão pertence ao
checkpoint deste diretório; este documento detalha apenas a reconciliação e os
testes de backup.

A [revisão anterior do #587](../2026-12-07-maintenance-closure/pr587-scope-review.md)
foi recuperada e confrontada novamente com o código, o histórico Git e os
metadados atuais do PR. Os resultados abaixo distinguem origem recuperada,
validação descartável e comprovação institucional ainda necessária.

## 1. Originais recuperados e reconciliação de 72 versões

O PR permanece aberto no levantamento, com HEAD
`4f1b778e182b2d6077740cb5ca0622b589344557`. As duas migrations foram introduzidas
pelo commit [`8a902e27e847052e763d4f373182980de867c068`](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/8a902e27e847052e763d4f373182980de867c068),
de 03/12/2026 às 19:44:11 UTC. A autoria Git registrada não identifica, por si só,
o agente ou processo que executou o SQL no Supabase.

| Migration | Blob Git original | Bytes | MD5 do arquivo original |
| --- | --- | ---: | --- |
| `20261203193122_pdde_operational_evidence.sql` | `8f3001b55f435c3fb94eeb24999a7d633fb4c8bb` | 5653 | `954258b31f660fa61b34ecd7b1875d3c` |
| `20261203194118_pdde_evidence_nullable_program.sql` | `dac97b7d0edfe1a9a59b172ec168f241717eb666` | 258 | `51d08287cfa633143652a1ea11b4f4f0` |
| `20261205013707_pdde_financial_memory.sql` | Recuperado do histórico administrativo | 6576 | `1b3809edc29275a66e152dd47546a8a5` |

O primeiro SQL cria cinco tabelas privadas, seus índices, chaves e constraints;
habilita RLS e revoga os privilégios de tabela de `PUBLIC`, `anon`,
`authenticated` e `service_role`. O segundo permite `program_id` nulo no
snapshot. Nenhum dos dois contém carga de dados ou RPC pública. A manutenção de
`USAGE` no schema para funções privadas já utilizadas pelo RADAR é independente
do bloqueio dessas tabelas e deve ser preservada.

As buscas iniciais pelo identificador e pelo nome da memória financeira no Git
não recuperaram seu SQL. Depois da conexão autorizada ao Supabase, o integrador
recuperou os três originais diretamente de
`supabase_migrations.schema_migrations`, em transação somente leitura. Cada
arquivo corresponde **byte a byte ao único elemento de `statements`** da
migration remota; os dois primeiros também correspondem aos blobs do #587.
O [receipt de recuperação](evidence/migration-recovery.json) registra hashes,
versões e confronto, sem divulgar o identificador pessoal `created_by`.

O SHA-256 do terceiro original é
`3bfd01ab058f42481464081653ae271a69751e98650c16a973bfe0a416142b6c`.
Ele cria `radar_private.pdde_financial_memory`, um helper privado e três RPCs
públicas: `list_pdde_financial_memory`, `read_pdde_financial_memory` e
`save_pdde_financial_memory`. A tabela tem RLS, chave por escola/memória/revisão,
FK escolar, limites de payload e coerência de identidade. As RPCs já existentes
no ambiente institucional usam `SECURITY DEFINER`, `search_path` controlado e
guard de identidade, perfil ativo e autorização escolar. A gravação usa lock
transacional por escola/chave, revisão otimista e replay idempotente vinculado
ao ator e conteúdo. Nenhuma permissão foi alterada nesta recuperação.

A coluna administrativa de autoria foi preservada privadamente para
continuidade. Ela não comprova, sozinha, qual agente ou ferramenta executou a
migration. O timestamp do identificador também não é tratado como log exato de
aplicação.

### Correspondência com o ambiente hospedado

O histórico remoto completo foi reconfirmado: **72 migrations**, com exatamente
as três versões ausentes da main inicial. Depois da recuperação, os 72 arquivos
locais e o inventário remoto possuem a mesma sequência ordenada de versões.
`remote-post-apply.sql`, o runbook de conexão e o alinhamento final foram
atualizados para esse conjunto comprovado. Não houve reaplicação de SQL,
renumeração, repair, reset remoto ou criação de migration vazia.

O workflow canônico `supabase-remote-validation.yml` recebeu um modo manual de
coleta somente de metadados. Ele reutiliza os secrets e os gates existentes,
restringe o projeto a `scnryinorqeucbfkioxo` e executa uma transação `READ ONLY`
com limites de tempo. O resultado contém versões, nomes e hashes do histórico,
catálogo e ACL; não contém linhas institucionais nem corpos de SQL. O modo não
executa `db push`, repair ou reset e não certifica alinhamento por si só.

O diagnóstico também foi executado pelo **Supabase CLI 3.5.0 real**, apontado
somente para PostgreSQL local. A primeira tentativa com `BEGIN/SET/WITH/COMMIT`
foi recusada pelo contrato de instrução preparada do CLI. O arquivo final contém
uma única consulta `WITH ... SELECT`; o CLI estabelece `--read-only` e
`PGOPTIONS` limita tempo e locks, sem `--yes` nesse modo. O resultado JSON
confirmou `transaction_read_only=on`, retornou as cinco tabelas privadas e não
incluiu a linha sintética sentinela nem o SQL original. O consumidor `psql` do
backup envolve a mesma consulta em sua própria transação somente leitura.

`--output-format json` mantém a resposta JSON na saída padrão; o CLI retorna um
array de linhas e os metadados estão em `[0].integrity_metadata`. O primeiro CI
da candidata `e4b292d7` executou a consulta, mas reprovou o consumidor que esperava
indevidamente um envelope `rows`. O artifact real permitiu corrigir o parser;
o teste de regressão executa o bloco do workflow e preserva as contraprovas de
cardinalidade, leitura obrigatória, versões completas e ausência de SQL original.
Avisos do CLI devem ser classificados conforme o
alvo real: o alerta de uma tabela sintética local não é achado de produção.

Os SQL recuperados foram revisados integralmente antes do versionamento: são
DDL e definição de funções, sem carga institucional ou credenciais. A prova
estrutural abaixo complementa o confronto de versões e hashes.

### Comparação do conteúdo das 69 migrations anteriores

A correspondência do catálogo atual não comprova, isoladamente, que o conteúdo
histórico de cada migration era idêntico ao arquivo versionado. Essa lacuna de
evidência foi examinada separadamente: os 69 arquivos da main inicial foram
comparados com os hashes, tamanhos e quantidades de comandos registrados em
`supabase_migrations.schema_migrations`. Uma consulta administrativa em
`READ ONLY`, de 08/12/2026 às 03:50:25 UTC, reconfirmou as 72 versões, nomes e
hashes sem alteração desde a coleta de catálogo e retornou fingerprints dos
**799 comandos, individualmente e na ordem registrada**. O
[receipt de conteúdo](evidence/migration-history-content.json) contém somente
metadados técnicos, hashes, classificações e limites.

| Resultado nos 69 arquivos anteriores | Quantidade | Evidência |
| --- | ---: | --- |
| Bytes do arquivo iguais ao SQL registrado | 5 | Hash e tamanho exatos |
| Diferença somente na quebra de linha final | 11 | Hash exato após remover whitespace final |
| Diferença somente em separadores e espaços nas fronteiras dos comandos | 49 | Quantidade, ordinal, tamanho e hash de cada comando iguais após normalização |
| Diferença somente em comentários e formatação revisados | 4 | Originais consultados privadamente e tokens relevantes/literais comparados |

O terceiro grupo compreende os 48 históricos divididos em múltiplos comandos e
`20260809165500`, cujo único comando omite o ponto e vírgula final. A
normalização preservou integralmente comentários, literais e corpos de funções;
removeu somente o separador SQL externo e whitespace nas fronteiras. Conferir
os fingerprints por ordinal evita depender apenas do hash da concatenação por
quebras de linha.

Nos quatro casos restantes, os originais administrativos foram recuperados em
leitura para revisão restrita. `20260721152515` e `20260721152634` diferem em
comentários; `20260917011723` contém no Git um comentário explicativo do índice;
`20260816214535` contém comentários e formatação adicional da mesma função
PL/pgSQL. A comparação lexical preservou literais e tokens, incluindo o corpo
da função. Não foi identificada alteração dos comandos executáveis nesses
quatro casos. Os originais completos e os diffs permaneceram no destino privado;
nenhum SQL histórico foi reescrito para forçar igualdade de hashes.

As três migrations recuperadas nesta missão continuam com bytes exatamente
iguais aos originais, totalizando **8/72 arquivos com identidade de bytes**. Os
demais têm diferenças de representação explicadas acima. A comparação lexical
revisada não é uma prova formal de equivalência semântica geral, nem reconstitui
todos os estados intermediários ou efeitos históricos sobre dados. A
equivalência do catálogo efetivo é evidência independente; não se deve afirmar
identidade byte a byte dos 72 arquivos.

## 2. Absorção seletiva do #587

Os quatro documentos já incorporados pelo #596 mantêm os mesmos blobs do #587:

- `OUTLOOK_DRIVE_E_MEMORIA.md`;
- `REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md`;
- `REGISTRO_DE_RODADAS.md`;
- `2026-12-03-outlook-drive-radar.md`.

Três alterações documentais restantes foram incorporadas seletivamente:
`docs/auditoria-operacional/CURRENT_STAGE.md`,
`docs/auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md` e
`docs/auditoria-operacional/runbooks/README.md`. O estado da auditoria
qualifica expressamente a releitura de 03/12 como evidência histórica, sem
transformá-la em nova consulta. Os exemplos de pilotos e evolução permanecem
possibilidades metodológicas; não constituem uma nova fila autorizada de
desenvolvimento do RADAR Intelligence.

A revisão automática de aprovação rejeitou a publicação pelo GitHub
`create_tree` dos corpos integrais de quatro arquivos, por conterem conteúdo
institucional extenso. A integração mantém esses arquivos idênticos à main:
`docs/auditoria-operacional/DECISION_LOG.md`,
`docs/auditoria-operacional/README.md`,
`docs/auditoria-operacional/aprendizados/README.md` e
`docs/auditoria-operacional/relatorios/README.md`. Seus acréscimos de rotas do
#587 não são declarados incorporados. O conteúdo metodológico permanece
recuperável pelos quatro documentos já preservados no #596 e pelas rotas de
continuidade mantidas em `AGENTS.md`, no estado da auditoria e nos dois runbooks
acima. Não se republicaram os corpos rejeitados nem se tentou contornar a
revisão. O catálogo derivado deve ser regenerado na composição final, refletindo
os arquivos efetivamente integrados.

A rota equivalente de `AGENTS.md` deve ser incorporada pelo integrador junto ao
checkpoint corrente, evitando sobreposição de edições. Os dois SQL do PR foram
recuperados e homologados seletivamente; não se fez merge integral da branch
antiga.

## 3. Testes da memória operacional recuperada

A suíte `supabase/tests/database/pdde-operational-evidence.test.sql` foi preparada
e executada contra PostgreSQL 17.12 e pgTAP 1.3.3 reais em ambiente local isolado,
com os dois SQL originais instalados. Resultado: **42/42 assertions aprovadas**.
Todos os registros de teste são sintéticos e a transação é revertida.

O teste cobre as cinco tabelas privadas, ausência de exposição pública e de
políticas permissivas, RLS, ACL dos quatro papéis, acesso efetivamente negado sob
`authenticated`, chaves e FKs, duplicação por rodada, estados e deltas
monetários, integridade de confirmação de envio e nulabilidade de programa.
Também prova a preservação exata de `9007199254740993` centavos em `bigint`, a
distinção entre valores nulos e zero e a preservação de posições históricas em
rodadas distintas.

### Memória financeira e segurança das RPCs existentes

`pdde-financial-memory.test.sql` acrescenta **48/48 assertions aprovadas**:
ausência de identidade/perfil, perfil inativo, SME e inventário sem autorização
financeira, controlador de outra CRE, controlador colaborador e escopo explícito
somente de leitura. Prova negação de acesso direto à tabela, ausência de grants
anônimos, autoria pela sessão, preservação histórica, revisão otimista, replay
do mesmo ator e recusa de replay por outro ator. Cobre também payload inválido,
período invertido, identidade escolar divergente, limite de tamanho e valores
monetários/nulos em JSONB.

O alerta de três RPCs públicas `SECURITY DEFINER` foi investigado no seu contrato
efetivo. Os guards e as provas negativas preservam as fronteiras de acesso
originais. Não se converteu esse alerta, isoladamente, em alteração de grants ou
de arquitetura da memória existente.

O script `test-pdde-financial-memory-concurrency.mjs`, incorporado ao workflow de
readiness existente, controla duas sessões por uma barreira observada no lock
real do PostgreSQL. Requisições idênticas produziram duas respostas iguais e
**uma revisão**. Conteúdos distintos sobre a mesma revisão produziram **um
sucesso, um `OPTIMISTIC_CONFLICT` e uma revisão**, sem gravação parcial. Os
registros, a escola e a identidade sintéticos foram removidos no destino
descartável. [Receipt de concorrência](evidence/financial-memory-concurrency.json).

Na reconstrução final desta frente, as duas suítes de memória e os testes
canônicos de security hardening passaram **113/113**, sem skips. A nova seção do
contrato pós-aplicação passou no estado correto e rejeitou quatro contraprovas:
RLS desabilitado, grant indevido de tabela, remoção de `search_path` da RPC e
grant do helper privado. Todas as contraprovas foram revertidas.
[Receipt SQL](evidence/memory-sql-proof.json).

### Reconstrução e comparação com o catálogo institucional

Um banco PostgreSQL 17.12 vazio recebeu as **72 migrations originais** em ordem.
O [receipt de reconstrução](evidence/schema-reconstruction.json) registra os
arquivos e SHA-256. As dependências gerenciadas de Auth e Realtime foram
representadas por um harness mínimo, e `pg_jsonschema` utiliza a função de
compatibilidade do bootstrap genérico. PostgreSQL e pgTAP são reais. Esse
alcance não simula funcionamento dos serviços nem substitui o reset da pilha
Supabase, Auth, Realtime e typegen em CI.

O catálogo institucional foi lido em transação `READ ONLY`. A primeira
comparação identificou diferenças de ACL da plataforma ausentes do bootstrap
genérico. A consulta autorizada a `pg_default_acl` confirmou grants de
`postgres/public` somente a `postgres` e `service_role`. Esses defaults e o
`USAGE` de `postgres` em `public` foram reproduzidos **apenas em um segundo banco
descartável**, antes do replay. Nenhuma permissão remota foi modificada.

Na comparação final, coincidem integralmente os dois schemas, **30 relações,
334 colunas, 184 constraints, 93 índices, 59 triggers, 80 políticas e as 113
funções de aplicação**, incluindo seus corpos por hash, RLS, proprietários e
ACL. Não restaram diferenças nos objetos compartilhados.
[Receipt comparativo](evidence/schema-reconstruction-comparison.json).

O ambiente remoto contém adicionalmente **24 funções pertencentes à extensão
`plpgsql_check` 2.8 no schema `public`**, confirmadas por `pg_extension` e
`pg_depend`. Elas são uma diferença da plataforma, explicitamente registrada,
e não foram copiadas como implementação de aplicação nem removidas do remoto.

### Tipos públicos

O gerador remoto de tipos também trouxe as funções de `plpgsql_check`, metadados
`__InternalSupabase`/PostgREST e diferenças de formatação do template. Copiar o
arquivo integral ocultaria essas diferenças. Foram incorporadas somente as
**três assinaturas financeiras exatas geradas pelo Supabase**, preservando o
restante do contrato versionado. Nenhuma tabela de `radar_private` foi exposta.
`npm run typecheck:database` passou; a equivalência com o typegen do CLI fixado
permanece gate obrigatório do candidato em CI.

## 4. Lacuna comprovada no verificador de backup

No baseline `5340cc06`, `schemaFingerprint()` e `tableDataEvidence()` limitavam
a comparação geral a `public`. Os dados e objetos de `radar_private`, os estados
de RLS e os privilégios não participavam dessa equivalência. O dump podia conter
esses objetos sem que a verificação detectasse sua perda ou alteração após a
restauração. Trata-se de uma lacuna comprovada do verificador, não de evidência
de perda em backups anteriores.

A contraprova executou as funções exatas do baseline contra PostgreSQL real e
aplicou cinco alterações exclusivamente privadas, uma por vez. **As cinco
passaram indevidamente pelo fingerprint anterior**. A implementação corrigida
detectou **5/5**, e cada reversão recuperou o fingerprint original:

| Alteração sintética no ambiente descartável | Baseline detectou? | Correção detectou? |
| --- | --- | --- |
| Conteúdo de uma rodada privada | Não | Sim |
| Desabilitação de RLS | Não | Sim |
| Concessão de `SELECT` a `authenticated` | Não | Sim |
| Inclusão de coluna privada | Não | Sim |
| Inclusão de função privada | Não | Sim |

O [receipt sanitizado](evidence/backup-private-fingerprint-proof.json) identifica
a versão-base e o SHA-256 do script corrigido utilizado na prova. Contém apenas
nomes técnicos, resultados e limites, sem dados institucionais.

### Correção do gate existente

`verify-supabase-backup-restore.mjs` passa a utilizar o catálogo do preflight para
comparar `public` e `radar_private`, incluindo RLS, ACL, proprietários, funções,
triggers, constraints, índices, políticas e colunas. As tabelas são identificadas
por schema e nome, evitando colisões. A verificação específica de Auth e do
histórico de migrations permanece.

O gate de duas pilhas Supabase continua sendo o mecanismo de backup e
restauração. A nova fixture é exclusivamente sintética, criada na origem local
antes do dump. Depois da equivalência, o destino descartável executa as cinco
contraprovas com reversão. As URLs são limitadas a PostgreSQL em loopback e o
opt-in explícito permanece obrigatório. O workflow existente ganha somente a
referência ao novo teste unitário no filtro de caminhos.

As verificações unitárias específicas e os contratos existentes foram executados
juntos: **13/13 testes aprovados**, sem skips. A prova PostgreSQL foi executada
separadamente do dump/restauração de duas pilhas: ela demonstra detecção e
reversibilidade das cinco falhas, mas não deve ser apresentada como execução
concluída do gate completo de Supabase.

### Falha de fidelidade da restauração revelada pelo CI

Os dois gates sobre `e4b292d74f4571ae171dec1629cc339407ca13ae` recusaram a
equivalência de schema, embora dados, Auth e histórico de migrations
coincidissem: [pré-produção, run 47983673617](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47983673617)
e [backup independente, run 47983673718](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47983673718).
Os artefatos preservaram hashes, sem o catálogo antes/depois; portanto não se
atribui retroativamente uma lista exata de objetos aos dois jobs.

A investigação reproduziu um defeito real do procedimento de restauração. A
migration histórica `20260714180621` revoga defaults e privilégios excessivos de
`anon`/`authenticated` na origem. Uma pilha Supabase nova contém concessões
iniciais, que voltavam a ser herdadas pelos objetos criados durante a
restauração. O dump não emite necessariamente uma revogação para um grant que
não existe na origem. A
[documentação oficial de `db dump`](https://supabase.com/docs/reference/cli/supabase-config#supabase-db-dump)
explica esse comportamento e orienta remover defaults antes de restaurar.

A reprodução utilizou PostgreSQL 17.12, o script de dump emitido pelo CLI
3.5.0 e destinos com os defaults públicos do bootstrap Supabase. O caso sem
esses defaults passou, demonstrando a limitação de um harness genérico. Com
eles, a restauração antiga acrescentou grants em **um schema, 22 relações e 57
funções**, sem diferenças nos demais campos ou nos dados. Os defaults explícitos
do proprietário `postgres`, presentes no Supabase, também foram reproduzidos;
a primeira tentativa de comparar defaults expôs essa diferença do harness,
que foi corrigida somente no clone sintético de origem.

O reparo prepara exclusivamente a segunda pilha recém-criada: remove os grants
iniciais dos papéis de API em `public` e os defaults de tabelas, funções e
sequências de `anon`/`authenticated`, antes do schema do backup, na mesma
transação. O dump repõe os grants legítimos da origem. O opt-in e os bloqueios
de destino continuam: a porta da segunda pilha é exigida, a origem não pode ser
o destino e parâmetros libpq não podem redirecionar a URL. O guard SQL recusa
objetos de aplicação existentes antes de qualquer `DROP`/`REVOKE`; a remoção do
histórico inicial também passou à mesma transação. **Nenhum grant, dado ou schema
de produção foi alterado.**

O [receipt RED/GREEN](evidence/backup-restore-default-privileges.json) registra:

- RED: schema divergente exclusivamente por ACL, dados iguais;
- GREEN: catálogo integral, dados e defaults equivalentes;
- cinco contraprovas privadas detectadas e revertidas, incluindo grant e dados;
- 15 testes unitários focais aprovados, sem skips; o novo diagnóstico falhava
  antes da implementação.

A [revisão independente](evidence/independent-backup-positive-grants.json) provou
a recusa de alvo ocupado sem modificar ACL ou histórico e a preservação de
grants positivos deliberados de `anon`, `authenticated` e `service_role` em
tabela, sequência e função, incluindo defaults parciais. A
[contraprova transacional](evidence/backup-restore-preparation-rollback.json)
injetou falha depois da preparação e remoção do histórico; o rollback recuperou
integralmente os privilégios, defaults e conteúdo do histórico inicial.

Uma execução local foi interrompida pela revisão automática por tentativa de
telemetria PostHog do CLI. A conclusão utilizou somente os dumps sintéticos já
gerados, PostgreSQL local e telemetria explicitamente desativada. A tentativa
interrompida e sua retomada sobre alvo parcial não são resultados aprovados; a
prova final usou destinos novos. Os workflows já desabilitam telemetria.

O algoritmo e os campos do fingerprint não foram flexibilizados. O diagnóstico
agora preserva no próprio `evidence.json` a identidade dos objetos divergentes,
os campos e hashes, sem valores de registros ou corpos SQL. A repetição dos
gates completos de duas pilhas no SHA integrado permanece necessária para
confirmar a correção e detectar eventual diferença adicional da plataforma.
O fingerprint permanente cobre ACL efetiva de objetos, mas não
`pg_default_acl`: a igualdade de defaults foi conferida separadamente nesta
prova, sem criar agora outro inventário estrutural amplo.

## 5. Condições que ainda exigem evidência

### Prevenção incorporada aos controles existentes

O checker de readiness agora recusa nomes inválidos e colisões de versão mesmo
quando todas as migrations históricas obrigatórias estão presentes. O parser do
inventário pós-aplicação recusa entradas inválidas em vez de ignorá-las e informa
os IDs ausentes, inesperados e duplicados. Dois testes adicionais falharam antes
da alteração; a suíte resultante passou **15/15**, incluindo os contratos
anteriores, sem skips. A lista somente passou de 69 para 72 após a recuperação
exata dos originais e a comparação integral do histórico remoto.

O runbook existente passa a exigir o mesmo preflight para MCP e outros clientes
administrativos, bloqueio de novas alterações estruturais diante de desvio e
receipt sanitizado que relacione SQL, hash, commit e execução. Esses controles
melhoram rastreabilidade e detecção; não se presume que um checker de CI seja
capaz de impedir sozinho operações de um usuário administrativo fora desse
fluxo. O identificador administrativo de autoria ficou preservado no destino
privado, sem atribuição não comprovada a um agente específico.

O runbook de conexão também foi reconciliado com o checkpoint histórico de
25/11, que já confirma a aplicação de T5; a afirmação anterior de não aplicação
estava obsoleta. A contagem versionada permanece uma informação separada da
posição remota. Os exemplos operacionais e seu checker passam a usar `--remote`,
conforme o CLI 3.5 fixado, e documentam o padrão somente leitura do smoke
autenticado preparado pela frente de conexão. Nenhuma dessas correções
documentais constitui uma nova consulta institucional.

### Prova isolada do mecanismo de aplicação da migration fiscal posterior

Em um clone descartável da reconstrução de 72 versões, o Supabase CLI **3.5.0**
executou dry-run e aplicação da candidata fiscal
`20261208030446_permanent_invoice_rpc_link_integrity.sql`, do commit
`28c876742a5971a25ae684a252b00ef79bd474fc`. O SHA-256 testado consta no
[receipt do CLI](evidence/cli-73-version-proof.json). Ambos os planos indicaram
somente esse arquivo, sem seed nem roles; utilizou-se `--skip-vault`.

O histórico local passou de 72 para 73 com a versão exata `20261208030446`,
preservando as versões anteriores e sem `migration repair`. O dry-run seguinte
retornou `upToDate=true`. O único delta do catálogo de aplicação foi o corpo de
`radar_private.save_invoice_with_effects_impl`; ACL, assinatura e os demais
objetos permaneceram iguais. Isso comprova a preservação de versão pelo CLI no
ambiente isolado; não registra aplicação institucional nem altera o inventário
de 72 deste lote.

Essa execução pertence exclusivamente ao SQL e commit identificados no receipt.
A revisão fiscal posterior encontrou bloqueadores na candidata e exige uma nova
prova da versão corrigida antes de qualquer aplicação; o resultado acima não é
homologação de um SQL posterior nem autorização para aplicar a versão superada.

#### Prova renovada para o SQL corrigido `6611a554`

A frente fiscal executou a reconstrução de 72 migrations com o CLI 3.5.0 real,
preservou um clone de recuperação desse estado e realizou a aplicação
incremental da versão `20261208030446`. O arquivo efetivamente lido pelo CLI foi
conferido independentemente contra o blob do commit
`e76bd4b56a29b33a272e8d60b8313238368d397b`: SHA-256
`6611a554a39c230fbf2e6e69b8bf27f9e0bd38980617fc8a6c6cf9dd29dbfd83`.
O [novo receipt](evidence/cli-73-version-proof-6611a554.json) registra essa prova
e os hashes dos resultados examinados; o receipt do SQL `3357b270` foi mantido
sem alterações como histórico da candidata superada.

Os JSON reais de dry-run e aplicação contêm exatamente um arquivo e listas
vazias de seeds e roles, com alvo PostgreSQL em loopback. O dry-run posterior
retorna `upToDate=true`, sem migrations pendentes. As 72 versões anteriores,
nomes e fingerprints de comandos permaneceram iguais, e a 73ª foi registrada
com o timestamp original. O script de execução usa `--skip-vault`; não executa
repair nem acessa produção.

A comparação independente dos catálogos antes/depois confirmou somente
`definition_md5` de `radar_private.save_invoice_with_effects_impl` alterado:
`501237c356338518652676642a1402f3` para
`38e175c0ddb411014ceee520c868bb74`. Assinatura, ACL, demais funções, schemas,
relações, colunas, constraints, índices, triggers e políticas permaneceram
iguais. Isso renova a prova de aplicação e preservação de identidade para o SQL
corrigido específico; revisão funcional final, gates do candidato, backup
institucional e verificações da publicação continuam tendo evidência própria.

Uma aplicação institucional posterior deve usar o arquivo/SHA aprovado e o
mecanismo oficial que preserva seu timestamp, após os gates e a confirmação do
backup pertinente. O workflow `supabase-remote-post-apply.yml` existente é
explicitamente descartável e inclui pgTAP sintético remoto e implantação de
Edge Function; não deve ser direcionado a Production para esta operação
restrita. O release controlado do PR #562 fornece precedente de dry-run exato,
preflight e postflight, sem reutilização automática de seus antigos SHAs, IDs ou
autorizações. O método MCP que não aceita a versão original não deve ser usado
para aplicar sob outro timestamp e depois reparar o histórico.

### Pendências de homologação

- Integrar o lote reconciliado de 72 migrations e homologar o SHA efetivamente
  composto; qualquer migration fiscal corretiva posterior será uma etapa
  adicional, com contratos e evidência próprios.
- Executar os gates da pilha Supabase completa, typegen e backup/restauração de
  duas pilhas sobre o candidato final. O ensaio PostgreSQL e a equivalência de
  catálogo não substituem esses serviços.
- Confirmar o estado de Supabase Preview no SHA final, a preservação dos dados e
  a disponibilidade e recuperabilidade de backup institucional pertinente a
  qualquer intervenção em produção.

Nenhum resultado descartável certifica backup institucional atual, regularização
de dados escolares, publicação ou conclusão integral da missão. A equivalência
de catálogo aqui comprovada tem o alcance e as diferenças de plataforma
expressamente descritos acima.
