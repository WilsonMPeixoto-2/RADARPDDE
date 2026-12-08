# Revisão independente — sessão, monitor e leitura autenticada

**Data:** 08/12/2026. **Classe:** evidência subordinada ao checkpoint desta
missão; não é contrato funcional novo. **Revisor:** agente de revisão separado
do autor das alterações, com worktree próprio. Nenhum acesso institucional,
credencial ou alteração remota foi utilizado nesta revisão.

## Objeto e resultado

Revisados os commits `d6edb9ee612e4324249b9f6508a3cc624d891902` e
`5c707f66b10f94c55977b4764b3d77f8727f6982`, comparados com a baseline
`5340cc061165e4726ddaa982c920b1173e6949dc`. Não foi identificado bloqueador
funcional na revisão de código e nos ensaios focais descritos abaixo. A
homologação integrada ainda exige as provas reais de navegador/Auth indicadas
na seção de limites; este parecer não aprova por inferência testes não executados.

### Sessão

`SessionService` continua sendo a autoridade local do estado de autenticação,
com perfil e escopos confirmados pelo Supabase. A geração da sessão invalida
trabalho assíncrono anterior ao logout, troca de conta ou token atualizado. A
reserva da geração ocorre antes da microtask do evento Auth, cobrindo também
eventos enfileirados. O deduplicador continua unindo o login e seu evento Auth
quando representam a mesma sessão; a falha da autorização corrente continua
explícita. A alteração não modifica políticas RLS ou privilégios.

Os testes usam o serviço e o bootstrap reais, controlando somente as respostas
da fronteira Auth/dados. Confirmam identidade, escopos, estado final e ausência
de abertura prematura do produto. Não são apenas contadores de chamadas.

### Monitor

O SQL executado pelo monitor agora exige o conjunto exato dos 20 controles,
valores numéricos inteiros não negativos, soma coerente, versão numérica e estado
compatível com o total. O diagnóstico publica apenas códigos conhecidos e
contagens. A validação não muda a função institucional nem reduz critérios para
as ocorrências existentes.

O ensaio descartável substitui temporariamente a função em uma transação,
executa o SQL verdadeiro e faz `ROLLBACK`. A impressão digital anterior e
posterior inclui definição, proprietário e ACL. A configuração exige host de
loopback e autorização explícita do ensaio; o workflow o executa no serviço
PostgreSQL sintético, sem credenciais de Production.

### Smoke autenticado

O workflow manual e agendado passa a usar leitura por padrão. A opção de escrita
preexistente depende de escolha expressa em `workflow_dispatch` e conta
`allowWrite`; ela não está autorizada por esta missão e não foi executada.

As requisições HTTP mutantes observadas na página são bloqueadas antes do envio,
exceto os endpoints de sessão Auth e as três RPCs de leitura explicitamente
permitidas. O contexto de leitura bloqueia Service Workers para evitar que suas
requisições escapem da interceptação da página. A lista inclui as duas leituras
contextuais efetivamente usadas pelo repositório. O reporter substitui mensagens,
locators e valores por categorias estáveis; trace, vídeo e screenshots de
Production permanecem desativados. A guarda de tráfego é proteção do roteiro,
não uma nova garantia universal de isolamento do banco.

### Consulta complementar

O arquivo `connection-complementary-readonly.sql` então não rastreado foi lido
integralmente: `BEGIN READ ONLY`, timeout, consultas agregadas e `ROLLBACK`.
Não contém DML, DDL ou retorno de linhas/identificadores institucionais. Contagens
de escopos explícitos, constraints não validadas e vínculos exigem interpretação
de contexto; o próprio arquivo não as converte em outro gate de saúde.

## Verificação executada independentemente

Runtime Node `24.23.0`; código sob revisão `5c707f66`.

| Prova | Resultado |
|---|---|
| `session-concurrency`, `auth-startup-performance`, `session-service`, `production-authenticated-read`, contratos dos dois workflows | 37/37 aprovados; zero ignorados/cancelados |
| Novos oito casos de sessão contra somente o `SessionService` original de `5340cc06` | 7 reprovações e 1 aprovação legítima; exit 1 |
| `test-production-integrity-health.mjs` em PostgreSQL 17 descartável | 16/16 aprovados; definição/ACL preservadas pelo rollback |
| SHA-256 do SQL do monitor exercitado | `74284de5a5edf1e1b2f1d68602bc34d0acc961f52bea23d58c53c87eed6e4bd8` |

O arquivo de produto foi restaurado após a contraprova RED. Não foi necessário
alterar a implementação revisada. A primeira invocação do ensaio SQL encontrou
apenas `python` fora do `PATH` reduzido; a execução com `python3` iniciou o
PostgreSQL e completou a prova. Essa falha de invocação não é resultado de teste.

## Limites e próximos gates

- O Chromium fixado não está instalado neste executor. O E2E da guarda HTTP e
  o E2E de duas abas/Auth real continuam **não executados nesta revisão**.
  Devem passar na candidata integrada no ambiente descartável da CI.
- O PostgreSQL genérico comprova o contrato SQL acima; não substitui a pilha
  Supabase completa, Auth, Realtime ou a publicação no Vercel.
- A leitura autenticada de Production depende das contas e habilitação do
  workflow já existentes. Ela deve ser disparada com `write_cycle=false`, e seu
  resultado precisa ser verificado, sem tratar job não executado como aprovado.
- Os logs RED brutos versionados contêm espaços finais; `git diff --check`
  apontou esses espaços no arquivo de evidência. Não há erro de whitespace nos
  arquivos de produto. O log original não foi reescrito para alterar a evidência.

Este parecer é revisão técnica independente por agente e ensaios focais; não
representa a execução do serviço de revisão automatizada Codex nem homologação
integral da missão.
