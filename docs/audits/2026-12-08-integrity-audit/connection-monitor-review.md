# Conexão e monitores: investigação e correções delimitadas

**Classe:** checkpoint técnico da missão de integridade, subordinado aos contratos
canônicos. **Base examinada:** `5340cc061165e4726ddaa982c920b1173e6949dc`.
Este documento registra a subfrente de conexão/monitoramento; não substitui a
homologação integrada nem declara Production regularizada.

## Escopo e preservação

A missão autorizou auditoria, correções e integração comprovadas. Production
permanece restrita a consultas e evidências existentes nesta subfrente. Nenhum
registro institucional foi inserido, alterado ou excluído; nenhuma migration,
função instalada, RLS ou permissão institucional foi modificada aqui.

Foram consultados `AGENTS.md`, os contratos funcionais e superfícies do produto,
estado corrente, método de engenharia, matriz/validade dos testes, D020/D024/D025,
runbook Supabase, governança de testes e decisões de Realtime. O fechamento da
manutenção de dependências permanece preservado. Não há pacote atualizado nem
nova funcionalidade do RADAR Intelligence nesta alteração.

## Defeito comprovado no contrato efetivamente executado pelo monitor SQL

O workflow `production-data-integrity.yml` executa
`supabase/verification/production-integrity-health.sql`. O validador JavaScript
existente já exigia os 20 controles e a soma das contagens, mas não integra esse
caminho remoto. O SQL verificava apenas versão, estado e total declarados.

O ensaio no PostgreSQL 17, com o SQL original, aceitou como saudável 12 respostas
inválidas, incluindo controles ausentes, vazios ou incompletos e total zero
incompatível com duas ocorrências. Portanto, os testes do validador JavaScript
não cobriam o contrato SQL utilizado pelo workflow.

A correção exige o conjunto exato dos 20 códigos, contagens numéricas inteiras
não negativas dentro do limite seguro do JavaScript, total igual à soma e estado
coerente com esse total. Não foi retirado nem suavizado controle de dados. A
função de produção não é alterada: corrige-se seu consumidor de verificação.

Os erros distinguem `PRODUCTION_INTEGRITY_SCHEMA_INVALID`,
`PRODUCTION_INTEGRITY_CONTRACT_INVALID` e `PRODUCTION_INTEGRITY_FAILED`. Na
última categoria, o diagnóstico contém somente códigos canônicos e contagens;
campos arbitrários do payload não são impressos. O resumo do workflow separa
configuração, vinculação e consulta e não atribui automaticamente falhas de
acesso/rede à integridade dos registros.

### Reprodução e regressão real

`scripts/test-production-integrity-health.mjs` executa o SQL de verificação real
contra 16 respostas sintéticas. Exige flag explícita de ambiente descartável,
host de loopback e usuário local `postgres`. A substituição da função pública
ocorre somente dentro de `BEGIN`/`ROLLBACK`; o ensaio compara definição, dono e
ACL antes e depois. O job existente `migration-smoke` incorpora esse teste no
PostgreSQL 17, sem criar outro workflow.

| Rodada | Resultado observado |
| --- | --- |
| SQL original | 1/16 passou; 12 payloads inválidos indevidamente saudáveis; dois rejeitados com categoria insuficiente; um sem diagnóstico agregado por controle |
| Primeira tentativa da correção | 16/16 falharam por erro sintático em expressão `CASE`; erro corrigido antes do resultado final |
| SQL corrigido | 16/16 passaram; definição, dono e ACL preservados pelo rollback |

SHA-256 do SQL original:
`aecc17900a026775fed40ac5db0133899e8ced7bc28d5b09bab725b41293ad56`.
SHA-256 do SQL aprovado:
`74284de5a5edf1e1b2f1d68602bc34d0acc961f52bea23d58c53c87eed6e4bd8`.
Os resultados estruturados completos constam em
[`monitor-sql-before.json`](monitor-sql-before.json) e
[`monitor-sql-after.json`](monitor-sql-after.json).

O banco descartável foi reconstruído com as migrations da base examinada,
exceto a de Realtime gerenciada pelo Supabase, conforme o job PostgreSQL genérico
canônico. Essa prova exercita PL/pgSQL real; não homologa Supabase Auth, Realtime,
PostgREST nem as migrations remotas ausentes. O bootstrap usa a compatibilidade
local de `pg_jsonschema` prevista pelo projeto.

## Monitor autenticado: leitura como padrão e bloqueio antes da rede

Antes da correção, qualquer `workflow_dispatch` habilitava e exigia CRUD fiscal
sintético em Production. Isso impedia usar a execução manual para a consulta
autenticada de leitura exigida nesta missão. Agora `write_cycle` é um input
booleano com valor padrão `false`; a escrita só é habilitada pelo valor explícito
`true`, além da autorização específica e da conta elegível com `allowWrite`.
Esta missão não executa esse ciclo de escrita.

A allowlist antiga do monitor reconhecia somente `current_app_role`. As RPCs
`read_operational_context` e `read_school_operational_context`, usadas pelo
repositório atual e declaradas `STABLE SECURITY INVOKER` nas migrations, eram
tratadas como mutação. Elas foram incluídas explicitamente, sem aceitar RPCs por
prefixo ou nome semelhante.

O monitor antes apenas observava requisições após seu envio. Agora a rota do
Playwright aborta requisições potencialmente mutantes antes de alcançar o
servidor. Apenas GET/HEAD/OPTIONS, os POSTs de token/logout do Auth e as três
RPCs de leitura conhecidas são aceitos. POST desconhecido, Storage, Edge Function,
RPC mutante, PATCH, PUT e DELETE são bloqueados. Service workers são bloqueados
no contexto de leitura para não contornar a interceptação.

Mensagens brutas de console/página não são mais publicadas, pois esconder apenas
e-mail/JWT não evita a divulgação de IDs, valores ou texto documental. O monitor
mantém somente categorias de erro conhecidas e prefixos genéricos de requisições,
sem query, body, origem ou identificador de registro. Permanecem desabilitados
trace, screenshot, vídeo e upload de artefatos de Production.
O reporter de Production publica somente perfil canônico, estado, tentativa e
categoria; suprime call logs, URL, argumentos de `fill`, stack e saídas brutas
dos workers que o reporter padrão poderia mostrar em uma falha. O teste usa
marcadores privados sintéticos para demonstrar essa supressão.

Os testes reproduziram a ausência do opt-in manual, as RPCs de leitura ausentes,
a ausência do bloqueio anterior ao envio, vazamento de mensagem e POST não
classificado. Depois da correção, o conjunto focal passou em **25/25 testes**
unitários, sem skips. As expressões de seleção de escrita do YAML são executadas
com diferentes eventos/inputs; não se verifica somente a presença textual de
um rótulo. A conferência de referências encontrou **40 workflows/369 referências
válidas**. ESLint passou sem erros; quatro warnings preexistentes permaneceram
no smoke de Production.

`tests/e2e/production-read-guard.spec.js` verifica, em HTTP local sintético, que
duas RPCs de leitura chegam ao servidor e a RPC de escrita não chega. A execução
local não alcançou o teste: Chromium 1255 estava ausente e seu download do CDN
foi bloqueado pelo ambiente. A prova de navegador permanece pendente de runner
com Chromium homologado; não é contabilizada como aprovada.

### Como executar a verificação autenticada autorizada

Após publicar e revisar o candidato, utilizar o workflow existente
`production-authenticated-read.yml` com `write_cycle=false`. Ele depende das
contas reais já autorizadas no secret `RADAR_PRODUCTION_AUTH_ACCOUNTS_JSON`
(compatível com o nome legado) e da variável
`RADAR_PRODUCTION_AUTH_SMOKE_ENABLED=true` (compatível com a legada). Não se
deve disparar a versão antiga do workflow para esta missão de leitura.

Um workflow aguardando provisionamento não comprova leitura autenticada. A
prova só existe quando o job de smoke foi efetivamente executado e aprovado
contra a versão publicada, com conta válida; nenhum resultado histórico é
reatribuído ao candidato.

## Evidência dos dois alertas históricos

Os logs dos jobs fornecidos pelo proprietário foram consultados diretamente:

| Job | SHA executado | Instante UTC do erro | Conteúdo comprobatório |
| --- | --- | --- | --- |
| [146513504890](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47785132702/job/146513504890) | `91186f1c3524f632d8ab9ad57ad71c1d13d89ae6` | 07/12/2026 08:57:52 | `issues_detected`, `totalIssues=2` |
| [147160437495](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47972060600/job/147160437495) | `5340cc061165e4726ddaa982c920b1173e6949dc` | 08/12/2026 02:36:09 | `issues_detected`, `totalIssues=2` |

Os logs não contêm IDs ou detalhamento de controles. A igualdade da contagem não
comprova identidade das duas ocorrências. A resposta HTTP 400 da consulta remota
contém a exceção PL/pgSQL de integridade, portanto não comprova indisponibilidade
do banco. A execução administrativa também não comprova frontend, Auth ou RLS.

## Defeito de concorrência na autorização da sessão

O `SessionService` aguardava perfil, papel e escopos e publicava o resultado sem
verificar se a sessão havia sido encerrada ou substituída durante essas leituras.
A execução da lógica real, com latências controladas apenas na fronteira do SDK,
demonstrou sete comportamentos indevidos na base examinada:

- uma resposta antiga podia publicar `authenticated` depois de `SIGNED_OUT`;
- a microtask de `SIGNED_IN` iniciava autorização mesmo após um logout posterior;
- a autorização da conta anterior podia substituir identidade/escopos da nova;
- o refresh de token em trânsito podia conservar metadados da sessão anterior;
- erro de autorização do login anterior podia executar logout sobre a conta nova;
- `getSession` concluído após logout iniciava consultas com contexto já inválido;
- o `AuthBootstrap` real podia emitir `radar:auth-resolved` após logout durante a
  primeira restauração.

Isso comprova defeito no estado do frontend. Não comprova contorno das políticas
RLS, acesso a documentos não autorizados ou origem das duas ocorrências fiscais.
Essas hipóteses não são deduzidas do resultado.

A correção mantém uma geração interna da sessão. Eventos reservam a geração
antes de enfileirar trabalho; logout, troca de identidade/token e descarte do
serviço invalidam o trabalho anterior. Respostas ou erros tardios deixam de
publicar contexto e de executar cleanup sobre a sessão nova. Login e evento do
mesmo token continuam compartilhando uma única validação, e consultas de perfil,
papel e escopos permanecem paralelas. Tokens não são adicionados a `getState`, ao
contexto público nem ao diagnóstico.

O teste de preservação de erro do login atual detectou uma regressão na primeira
tentativa da correção: o callback de evento invalidava a geração antes do cleanup
do próprio login. Essa invalidação redundante foi removida. O login atual sem
autorização continua retornando o erro institucional e encerrando sua sessão;
somente resultados comprovadamente substituídos são descartados.

O ensaio final com o código original confirmou **7 falhas/1 aprovação** nos oito
casos novos. A implementação corrigida passou **31/31 testes focais**, incluindo
os oito novos casos, deduplicação, paralelismo, normalização sem tokens, gate,
bootstrap e invalidação de sessão existentes. Não houve skips.
As evidências completas são [`session-before.log`](session-before.log) e
[`session-after.log`](session-after.log). SHA-256 do serviço aprovado:
`816de502a5136c02c95ce9824a572243c45500b7acc89c0bff9c7208392c681b`.

A revisão crítica por outro agente não encontrou bloqueador. A solução toma os
eventos do Supabase Auth como autoridade corrente; não promete ordenação de
intenções de logins simultâneos antes de o SDK produzir seus eventos.
O filtro D020 retornou zero obrigações mapeadas para o arquivo, o que não constitui
prova de ausência de impacto; o impacto é autenticação, gate e bootstrap.

A jornada adicionada ao `supabase-auth-local.spec.js` usa as contas sintéticas do
ambiente descartável e os componentes reais: login na aba A, restauração na B com
respostas reais de autorização pausadas, logout pelo botão da aba A, descarte das
respostas antigas na B e novo login pelo formulário. A pausa ocorre na rede e não
fabrica autorização, contexto de aplicação ou resposta de banco. A execução
Chromium/Supabase dessa jornada estava pendente no corte local desta subfrente;
sintaxe e lint passaram sem erros. O warning de skip do ambiente local é
preexistente e não equivale a teste executado. A execução real posterior está
identificada abaixo pelo SHA e job de CI.

## Limites e verificação integrada ainda necessária

### Complemento posterior: barreira de leitura em navegador real

O integrador executou `production-read-guard.spec.js` com Playwright 1.65.2 e
Chromium headless 156.0.8078.129 extraído dos pacotes oficiais do Debian em
diretório descartável. **1/1 teste passou, sem skips**: duas RPCs permitidas
alcançaram o servidor HTTP local e a RPC mutante foi bloqueada antes de chegar
ao servidor. A primeira tentativa não iniciou o teste por ausência do arquivo
ICU de `chromium-common`; a extração do pacote correspondente resolveu essa
dependência do executor. Nenhum pacote do projeto foi alterado.

O [recibo do navegador](evidence/production-read-guard-browser.json) identifica
versões, hashes dos arquivos, pacotes e alcance. Este ensaio verifica a barreira
de rede com navegador e servidor reais; não substitui o Chromium empacotado do
CI, a jornada com Supabase/Auth completo nem a leitura autenticada institucional.

### Complemento posterior: cobertura das memórias privadas

A [consulta agregada somente leitura](memory-coverage-readonly.sql) e seu
[resultado](evidence/memory-coverage-readonly.json) verificaram a memória
persistida sem consultar novamente os documentos escolares. Os 1.356 grupos
fonte/campo/categoria têm uma linha TOTAL; não houve diferença entre totais e
somas nos grupos completos, versão de snapshot não positiva ou lacuna na
sequência das revisões financeiras.

Todas as 339 fontes têm URI e hash. Treze não têm timestamp de versão; 1.956 das
6.780 linhas de valores preservam algum campo em branco, e 678 grupos não têm
referência integral para a comparação aritmética. Esses números descrevem
cobertura e não representam novos alertas de corrupção ou valores financeiros
iguais a zero. Não houve preenchimento artificial de metadados.

### Complemento posterior: Auth real na CI e consequência da integração Supabase

No HEAD `e4b292d7`, árvore `a20074b7`, o job
[`147198778744`](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47983673617/job/147198778744)
aprovou 19 jornadas com Supabase/Auth reais descartáveis, incluindo logout
durante a autorização em trânsito, descarte da sessão antiga e novo login pelo
gate; também passaram as cinco jornadas de login tardio e histórico protegido.
O [recibo da CI](evidence/pr597-ci-e4b292d7.json) conserva a separação entre esses
resultados e os jobs institucionais ignorados. O conjunto do PR não foi
homologado nesse corte porque os gates da CLI e da restauração falharam.

A reconciliação pode destravar etapas posteriores da integração Supabase da
`main`. A [documentação oficial](https://supabase.com/docs/guides/deployment/branching/github-integration#edge-functions)
informa que a publicação compara o checksum do bundle e `verify_jwt` com a
função hospedada, não apenas os arquivos modificados pelo PR. Portanto, a
ausência de diff em `supabase/functions` neste PR não garante ausência de deploy.

A [comparação integral das fontes](evidence/edge-premerge-source-compatibility.json)
confirmou `team-account-management` hospedada como versão 415, `ACTIVE`, com
`verify_jwt=true`. Os dois módulos compartilhados são idênticos à main; o único
delta de `index.ts` é o pin do SDK **2.119.0 → 2.120.0**, já versionado na
manutenção anterior. Não foi introduzida outra mudança nessa função pela missão.

O código com 2.120.0 executou o gate real descartável nos jobs `147198778744`
e `147198778810`: autorização, rejeição de SME, validação de entrada,
criação/desativação de perfil Inventário, conversão para Controlador reutilizando
o Auth, vínculos, histórico de perfis e login posterior. Nenhum desses cadastros sintéticos
foi executado em Production. O preflight de CORS hospedado precisa de conferência
posterior porque o OPTIONS local é atendido pelo gateway Kong.

Os três arquivos da versão 415 correspondem exatamente ao commit
`9223f3ede2f97e7f41c8ce120087229aaf5b0c46`, que permite recuperar suas fontes.
A API forneceu o hash do bundle hospedado, sem fornecer o artefato Brotli;
uma recompilação futura não tem identidade binária comprovada por esta leitura.
Não houve alteração manual de função, JWT, secrets, configurações ou permissões.
A publicação eventual deve ser confirmada diretamente após o merge, incluindo
versão, fonte, `verify_jwt`, estado e preflight. A cópia da função SQL fiscal
não é salvaguarda da Edge Function nem backup dos dados de Auth.
O [recibo de segurança da integração](evidence/integration-publication-safety.json)
reúne as configurações examinadas, fontes, limites do canal CLI/MCP e condições
de verificação antes e depois do merge. O estado do toggle de produção não foi
exposto pelas ferramentas; nenhum toggle ou configuração foi modificado.

Este checkpoint comprova os defeitos e as correções locais do monitor e da sessão,
além das jornadas reais da árvore identificada. Permanecem os gates da nova
árvore e as consultas autenticadas de leitura depois da publicação. Originais das migrations, backup institucional,
catálogo real, documentos fiscais e regularização das ocorrências pertencem às
demais subfrentes da mesma missão e não são resolvidos por estes testes.
