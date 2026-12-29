# Runbook — conexão e operação controlada do Supabase

**Estado:** vigente; Production conectada  
**Atualizado em:** 20 de dezembro de 2026

## 1. Objetivo

Orientar validação, diagnóstico, contingência e recuperação da conexão entre RADAR PDDE e Supabase autorizado.

Este runbook não autoriza, por si só, migration, importação, alteração de Auth/RLS, deployment de Edge Function ou release. Cada operação remota depende do escopo aprovado.

## 2. Baseline

Consultar [`../CURRENT_STAGE.md`](../CURRENT_STAGE.md) e revalidar remotamente antes de operação dependente do ambiente.

Por compatibilidade com o verificador de readiness, este runbook mantém um único espelho machine-readable da contagem versionada: O conjunto versionado contém atualmente **79** migrations. A [reconciliação de 08/12/2026](../audits/2026-12-08-integrity-audit/migration-backup-review.md) recuperou os SQL originais das versões `20261203193122`, `20261203194118` e `20261205013707` diretamente do histórico administrativo e confirmou a sequência completa de 72 versões. Os dois primeiros arquivos também são idênticos aos originais do PR #587. Essa recuperação versiona o que já estava aplicado, sem reaplicar SQL ou alterar o histórico remoto. A ordem vem de `supabase/migrations/`; o estado aplicado deve ser relido antes de nova intervenção. A 73ª versão, `20261208030446`, já está aplicada em Production (73 versões observadas em 18/12/2026). A versão `20261218053000` de `public.read_operational_context` e do índice FK foi confirmada em produção na releitura de 20/12/2026, com 74 versões. A [75ª versão](../../supabase/migrations/20261220152351_pdde_consulta_comprovada.sql) foi aplicada em 20/12/2026 às 12h23 de Brasília, após a conferência das 74 anteriores e a homologação de SQL e pgTAP em banco descartável. O identificador `20261220152351` foi atribuído pelo Supabase. A 76ª versão, `20261229020021`, contém a otimização das leituras operacionais (`public.read_operational_context`, `public.read_operational_context_json`, `public.read_school_operational_context`) e dos helpers/políticas set-based de RLS (`radar_private.*_school_ids`), validada em ambiente descartável e aplicada em Production em 28/12/2026, 23h00 BRT. A 77ª versão, `20261229020110`, contém a memória dos movimentos provisórios, aplicada depois da 76ª em 28/12/2026, 23h01 BRT. O Supabase atribuiu os dois identificadores em ordem na aplicação; o SQL armazenado no histórico é idêntico ao candidato validado. As 77 versões estão confirmadas; as 13 tabelas de negócios e memória preexistentes ficaram byte a byte equivalentes pelos digests pré/pós. O trigger e a observação inicial de 58 provisórios foram confirmados. A publicação de 77 versões e o marco de 61 rodadas foram confirmados em Production. A 78ª versão, `20261229050002_pdde_normalized_financial_memory`, e a 79ª, `20261229050031_pdde_analysis_memory_closure`, foram aplicadas nesta ordem em 29/12/2026 às 02h00 BRT após aprovação das 14 verificações do PR #673. O histórico administrativo contém o SQL original byte a byte (MD5 8d824e3214ebd5b870b200c19447fa38 e 3e1b27a5d36e42210a2cd56b0a1904a2). As 13 tabelas anteriores preservaram os digests e contagens pré/pós. Nenhuma carga financeira foi executada. Os nomes foram reconciliados somente com os IDs efetivos do servidor; não reaplicar.

### Consulta privada entre sessões

Wilson autorizou a função e o registro privado após validação. O [PR 646](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/646) contém o teste em banco descartável e o [procedimento de uso](../radar-intelligence/CONSULTAR.md). O SQL armazenado no histórico administrativo e o corpo da função instalada coincidiram integralmente com o arquivo validado no commit `9ec78567ecf2a6ac3cadf27640981a8a24530c5a`, renomeado para a versão do servidor. O preflight e a verificação após aplicação passaram, com 75 versões na ordem esperada.

A função `radar_private.pdde_consultar` usa os privilégios de quem a executa. A tabela privada tem RLS sem políticas. Foi confirmada ausência de acesso de `anon`, `authenticated` e `service_role` aos novos objetos. Duas leituras separadas localizaram e validaram o comprovante. Comprovante ausente, outra escola, outro mês, finalidade errada ou revisão divergente impediram a devolução de detalhes. O teste não alterou o histórico das pendências. O registro dos comprovantes não interfere na revisão das fichas.

Em caso de falha na conferência, suspender o reaproveitamento afetado, preservar os recibos, conferir a aplicação da migration e corrigir por nova versão. Sem alteração de rotas públicas, perfil, dados escolares ou interface. O acesso segue restrito à conexão institucional autorizada.

Contratos estáveis:

```text
Production data mode: supabase-production
repositório Production: SupabaseRepository
fallback local em Production: proibido (fail-closed)
Supabase JS: versão fixada em package.json
Supabase CLI: versão fixada em package.json
Node.js: 26.x
```

**Falha de CI, imagens ou typegen:** consultar obrigatoriamente [CI_TOOLCHAIN_REGISTRY.md](CI_TOOLCHAIN_REGISTRY.md). O erro `toomanyrequests` da imagem `postgres-meta` foi solucionado no PR #449 com GHCR **somente no step de geração de tipos**, sem alterar a stack Supabase e sem autorizar mudança remota. Não repetir reexecuções cegamente nem mascarar erros de pgTAP/RLS.

## 3. Regras permanentes

- não reutilizar projeto de outra aplicação;
- não inserir chave administrativa no frontend, GitHub, logs ou artefatos;
- usar somente chave publicável no navegador;
- não confundir Preview com Production;
- manter um perfil institucional ativo por usuário;
- preservar perfis históricos inativos em troca autorizada de função;
- não aplicar seed implicitamente em banco remoto;
- não alterar schema com histórico divergente;
- não permitir que falha de configuração de Production seja convertida em repositório local;
- não publicar dumps SQL como evidência;
- não executar operação remota apenas porque teste local passou;
- não reutilizar contas pessoais/operacionais como identidades técnicas de monitoramento.

## 4. Configuração por ambiente

### Preview

```text
RADAR_DATA_MODE=supabase-preview
RADAR_ENVIRONMENT=preview
RADAR_SUPABASE_REPOSITORY_ENABLED=true
RADAR_SUPABASE_PRODUCTION_ACTIVATION_APPROVED=false
```

Preview também pode usar modo local explicitamente isolado quando não houver projeto Supabase de desenvolvimento.

### Production

```text
RADAR_DATA_MODE=supabase-production
RADAR_ENVIRONMENT=production
RADAR_SUPABASE_REPOSITORY_ENABLED=true
RADAR_SUPABASE_PRODUCTION_ACTIVATION_APPROVED=true
```

O build público pode conter URL e chave publicável. São proibidos credenciais administrativas, senha de banco e tokens administrativos no artefato. Se a configuração Production não puder ser validada, a aplicação operacional deve permanecer indisponível em vez de cair para dados locais.

## 5. Validação estática/local

```bash
npm ci
npm run test:readiness
npm run check:runtime-config
npm run build:vercel
npm run supabase:start
npm run supabase:reset
npm run supabase:test:db
npm run supabase:lint:db
npm run typecheck:database
```

Confirmar scripts e bundles reproduzíveis, migrations em ordem, pgTAP, tipos, Auth local, RLS positiva/negativa e Edge Function quando aplicável.

Para fluxos operacionais críticos, teste de serviço ou de interface isolado não é evidência suficiente. A certificação funcional deve atravessar, quando aplicável:

```text
comando real da aplicação
→ persistência no Supabase descartável
→ leitura direta do repositório
→ reload da página
→ nova leitura/renderização
```

Os workflows `functional-reliability-supabase.yml` e `functional-lifecycle-supabase.yml` exercitam essas jornadas para Nota Fiscal, patrimônio e ciclos correlatos.

## 6. Validação remota somente leitura

Antes de diagnosticar falha funcional, confirmar:

1. projeto correto e estado saudável;
2. deployment de Production e SHA;
3. `radar-build-manifest.json`;
4. `dataMode = supabase-production`;
5. sessão e papel efetivo;
6. `cre_scope` e escopos escolares;
7. histórico de migrations;
8. Edge Functions ativas e JWT;
9. logs de Auth/API/Postgres/Edge Function;
10. resultado da auditoria de integridade;
11. incidentes automáticos abertos.

Não imprimir chaves ou payloads pessoais.

Para investigar o histórico sem exportar SQL ou dados institucionais, o workflow
canônico `supabase-remote-validation.yml` oferece `integrity_metadata_only=true`
exclusivamente no projeto RADAR autorizado. O modo usa `--read-only`, timeouts e
uma consulta preparada única; devolve versões/hashes, catálogo e ACL. A coleta
não equivale à aprovação do alinhamento e não executa aplicação ou repair.

## 7. Migrations

### Consulta/dry-run

```bash
supabase migration list --remote
supabase db push --remote --dry-run
```

### Aplicação real

```bash
supabase db push --remote
```

A presença do comando não constitui autorização. Aplicação real exige branch/PR, histórico alinhado, reset, pgTAP, lint, tipos, backup/restauração, análise do SQL, reversão e escopo autorizado.

Seguir [`SUPABASE_MIGRATION_AND_ROLLBACK.md`](SUPABASE_MIGRATION_AND_ROLLBACK.md).

## 8. Remediações recentes incorporadas

As migrations correntes incluem, conforme `CURRENT_STAGE.md` e a branch de estabilização vigente:

- reparo de Auth legado e lookup seguro da equipe;
- remediação funcional de exercício, nota/bem e tentativa de pendência;
- integridade da identidade institucional das escolas;
- avaliação da consulta à Assessoria Contábil individualizada no payload de cada NF de serviço, com resumo mensal derivado;
- suporte à despesa provisória `a_identificar` e persistência atômica de análise/pendência;
- individualização de análise/Pendência de `notaFiscal` por `registered_invoice_id`;
- integridade transacional na mudança de Nota Fiscal permanente para natureza não patrimonial, com remoção versionada do bem derivado;
- preservação de `pendency_attempts.available_at` separada de `submitted_at`;
- vínculo de pendência de Assessoria Contábil com `registered_invoice_id`, permitindo individualização por NF;
- operações compostas de Assessoria Contábil para persistir análise, pendência, verificação e log de forma coerente;
- sincronização do próximo ator das Pendências nas transições do fluxo;
- migration integrada `20260904040000_functional_reliability_inventory_sync`, que sincroniza atomicamente o encaminhamento de bem derivado com `encampInventario` no Prontuário e remove aliases internos de versão do payload das verificações;
- migration integrada `20260905231000_inventory_terminal_state`, que impede no banco qualquer regressão de um bem já `Inventariada` para estado patrimonial anterior. Sua presença e o trigger habilitado foram confirmados por consulta de metadados em 06/09/2026; revalidar no ambiente antes de outra publicação.\n- migration `20260919234500_rls_set_based_access`, que preserva os mesmos escopos institucionais, mas calcula conjuntos de escolas autorizadas uma vez por statement para evitar reavaliação RLS linha a linha.
- migration `20260920013656_realtime_operational_invalidation`, que emite somente invalidações operacionais mínimas por Broadcast privado para sincronizar sessões sem transportar registros de negócio pelo canal.
- migration `20260922234500_fix_permanent_identification_asset_description`, que alinha a validação do novo envio à descrição patrimonial canônica derivada do programa.
- migration `20260929143215_read_operational_context`, que consolida a leitura operacional por competência e suas dependências históricas em uma única RPC set-based sob RLS do chamador.
- migration `20260929213000_expense_bonification_independence`, que permite materializar atomicamente o contexto mensal estrutural na primeira despesa sem exigir ou alterar bonificação/consolidação.
- migration corretiva candidata `20260930003000_expense_verification_field_ownership`, que preserva decisões manuais/consolidação nos helpers existentes de despesa e mantém os efeitos técnicos e as projeções operacionais. Testar em banco descartável e consultar o histórico compartilhado antes de planejar aplicação; presença neste PR não comprova publicação.

Não reaplicar SQL já aplicado para “corrigir” histórico.

## 9. Monitor geral de Production

Workflows principais:

```text
.github/workflows/production-system-smoke.yml
.github/workflows/production-data-integrity.yml
```

O monitor geral verifica publicação, manifesto, ambiente, shell, Auth gate, assets, bloqueio anônimo, preflight e incidentes.

A auditoria de dados chama `production_integrity_check()` e falha se contrato/status/contagens agregadas forem inválidos.

Falha de monitor deve ser classificada pelo componente exato antes de assumir indisponibilidade geral.

## 10. Auth e perfis

Papéis:

- `controller`;
- `federal_assistant`;
- `sme_management`;
- `inventory`;
- `technical_admin`.

Diagnóstico de login:

1. sessão;
2. `user_profiles.active`;
3. `profiles.active`;
4. `current_app_role()`;
5. `cre_scope`, vínculos e `user_school_scopes`;
6. gate da aplicação;
7. leitura de dados autorizada.

Simulação visual do administrador técnico não altera JWT.

## 11. Gestão de Equipe

```text
DirectoryService
→ TeamAccountGateway
→ team-account-management
→ Auth Admin + RPC transacional
```

### Preflight

- origem oficial deve passar;
- origem indevida deve ser rejeitada;
- `OPTIONS` não depende de autenticação do usuário;
- requisição funcional exige JWT.

### Lookup Auth

A função não deve percorrer o catálogo inteiro com `listUsers`.

Percurso vigente:

```text
e-mail normalizado
→ resolve_team_auth_user_id_by_email
→ getUserById
→ validação de vínculos ativos
→ reutilização ou convite conforme contrato
```

Mais de uma conta para o mesmo e-mail deve resultar em conflito, não escolha arbitrária.

### Cadastro/edição/desativação

1. confirmar papel autorizado;
2. validar diretório/e-mail;
3. verificar conta e vínculo histórico;
4. resolver conta por e-mail quando necessário;
5. rejeitar perfil ativo conflitante;
6. executar operação administrativa de Auth;
7. executar RPC transacional;
8. compensar etapa anterior se a posterior falhar;
9. preservar `code`, `message` e `details` até o frontend;
10. recarregar e confirmar persistência/log.

### Transição entre perfis

- perfil de origem inativo antes da ativação do destino;
- mesma conta pode ser reutilizada sem novo convite;
- máximo de um perfil institucional ativo;
- histórico inativo preservado;
- metadados e bloqueio coerentes;
- falha de RPC restaura estado anterior da conta;
- vínculo ativo conflitante retorna `ACCOUNT_CONFLICT`.

### Carteira escolar

- redistribuição ocorre pela Gestão de Equipe;
- Controlador pode editar cadastro autorizado, mas não `controller_id`;
- seletor deve permanecer imutável para Controlador;
- serviço e banco devem rejeitar tentativa indevida.

## 12. Escolas

Nova escola exige identidade institucional real. Verificar código institucional, designação, denominação, INEP, CNPJ, SICI, competência inicial e Controlador ativo.

Não aceitar geradores artificiais como identidade definitiva. Duplicidades normalizadas de INEP/CNPJ/SICI devem ser bloqueadas.

## 13. Patrimônio, notas e pendências

- bem derivado de NF permanente mantém vínculo por `registered_invoice.linked_asset_id` / `bemId`;
- número da NF de bem derivado não pode ser editado isoladamente pelo Inventário; a NF de origem é a fonte funcional;
- fluxo patrimonial válido é `Não encaminhada → Encaminhada → Inventariada`; inventariar antes do encaminhamento é inválido;
- `Inventariada` é estado patrimonial terminal: salvamento/edição da NF, reencaminhamento ou outra escrita operacional não pode rebaixar o bem para `Encaminhada` ou `Não encaminhada`;
- ao encaminhar posteriormente um bem derivado, bem + `encampInventario` da verificação + log são persistidos pela mesma operação atômica;
- `encampInventario` é projetado pela realidade patrimonial do contexto: sem permanente = `Não se aplica`; algum permanente não encaminhado = `Não`; todos encaminhados/inventariados = `Sim`;
- análise técnica continua dimensão separada da situação de encaminhamento;
- alteração do vínculo de bem derivado em nota não pode deixar órfão;
- `pendency_attempts` deve acompanhar o agregado canônico da pendência e preservar separadamente `available_at` e `submitted_at`;
- pendência de Assessoria vinculada a NF deve manter `registered_invoice_id` coerente e a reanálise não pode alterar NFs irmãs;
- qualquer divergência observada após reload deve ser investigada no RPC/trigger/persistência antes de culpar a interface;
- operações críticas devem ser revalidadas após reload, e cliques repetidos não podem gerar duas gravações concorrentes da mesma intenção.

## 14. Exportações

A exportação deve passar por auditoria inicial via `AuditService` antes do download. Falha dessa auditoria bloqueia o arquivo. O filtro de compatibilidade impede duplicação do log legado.

## 15. Smoke autenticado real de Production

A política vigente permite usar **contas reais autorizadas** no monitor de Production. O workflow `.github/workflows/production-authenticated-read.yml` aceita de uma a cinco contas, uma por perfil, e mantém credenciais fora do repositório e dos artefatos.

A execução agendada e a execução manual padrão são somente leitura. O input
`write_cycle` permanece `false` por padrão. Escrita exige input explicitamente
`true`, autorização específica e uma conta `controller` ou `federal_assistant`
marcada com `allowWrite: true`. A missão de integridade de dezembro de 2026 não
autoriza esse ciclo sintético em Production.

No modo de leitura, o guard bloqueia antes da rede os métodos mutantes, exceto
operações Auth de token/logout e três RPCs de leitura explicitamente permitidas.
Service workers são bloqueados para impedir que contornem a interceptação. Os
erros publicados contêm categorias, sem payloads pessoais. Um smoke aguardando
provisionamento não comprova que a autenticação foi executada.

O cleanup deve confirmar ausência da NF sintética e retorno dos campos funcionais da verificação ao snapshot anterior. Logs administrativos do ciclo permanecem por desenho e não são apagados.

A cobertura de Preview/Supabase descartável não deve ser apresentada como prova de Production. Production requer sua própria verificação. Plano vigente: [smoke autenticado real em Production](../superpowers/plans/2026-10-07-smoke-autenticado-real-production.md).

## 16. Backup e recuperação

```text
.github/workflows/backup-restore-disposable.yml
scripts/verify-supabase-backup-restore.mjs
```

```bash
RADAR_ALLOW_DISPOSABLE_BACKUP_RESTORE=true npm run test:backup-restore
```

O gate usa pilhas descartáveis, compara `public` e `radar_private` com ACL/RLS e
dados sintéticos e não substitui política institucional de retenção/DR. O
[runbook de recuperação](SUPABASE_MIGRATION_AND_ROLLBACK.md#10-backuprestauração-descartáveis)
descreve o alcance e as contraprovas.

## 17. Diagnóstico funcional por camadas

```text
controle visível/habilitado
→ handler
→ serviço
→ repositório
→ requisição
→ CORS/JWT
→ RLS/RPC/trigger
→ banco
→ resposta
→ renderização
→ releitura
```

Classificar a primeira fronteira divergente antes de propor correção.

## 18. Falhas comuns

| Sintoma | Verificação inicial |
|---|---|
| login não avança | sessão, perfil, papel e bootstrap |
| tela sem dados | escopo, RLS, entidade e PostgREST |
| botão não faz nada | handler, capacidade e erro JS |
| CORS | preflight, origem e função publicada |
| conta já existe | lookup exato, perfis ativos e histórico |
| troca de função recusada | vínculo anterior ativo/conflitante |
| conflito aparece como indisponibilidade | payload do erro no gateway |
| Controlador troca carteira | interface, serviço e trigger |
| grava e volta | persistência, conflito e releitura |
| Inventário e Prontuário divergem | vínculo NF↔bem, status patrimonial, RPC composta e verificação |
| inventariação pula etapa | estado anterior do bem e comando `inventory:complete` |
| Excel não gera | competência, manifesto, motor, template e auditoria |
| monitor abre incidente | componente exato do job |
| integridade acusa problema | invariante/contagem antes de consultar registros |

## 19. Contingência e falha de configuração

Production opera em **fail-closed**. Não existe mais sinal de rollback que transforme um deployment Production em `LocalStorageRepository`.

Em caso de indisponibilidade da configuração ou conexão institucional:

1. manter o ambiente Production bloqueado para operação;
2. diagnosticar Vercel, runtime config, Auth e Supabase;
3. usar ambiente local/Preview isolado apenas para diagnóstico;
4. publicar novo artefato Production somente após correção e validação.

O modo local continua existindo para desenvolvimento e testes, mas não é contingência operacional de Production e nunca sincroniza seu estado de volta ao banco institucional.

## 20. Encerramento de investigação

A investigação termina quando causa/fronteira foi identificada, percurso funcional funciona, dado persiste e reaparece após reload, falha parcial não deixa resíduo, existe regressão automatizada e a evidência corresponde ao SHA/ambiente correto.

## Reversão das migrations de individualização e estabilização

Migrations que alteram identidade individual de NF/Pendência ou sincronização patrimonial não devem receber `down` automático após escritas reais.

Procedimento:

1. **Antes da migration:** rollback é não publicar / reverter o deployment candidato.
2. **Depois da migration e antes de qualquer escrita nova:** compensação de banco só pode ser considerada após consulta comprovar ausência de dados escritos sob o novo contrato.
3. **Depois de qualquer escrita nova:** não fazer downgrade destrutivo. Preservar banco e histórico e corrigir por avanço (`fail-forward`).

Na publicação, registrar SHA da `main`, deployment Vercel, migration aplicada e resultado do preflight/pós-apply.
