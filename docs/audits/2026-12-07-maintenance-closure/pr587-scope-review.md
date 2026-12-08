# Revisão de encerramento — PR #587 e conjunto de atualizações

**Levantamento:** 07/12/2026, fuso America/Sao_Paulo. Revisão estática e consulta somente de leitura aos metadados/jobs/logs do GitHub. Nenhuma conexão ao banco institucional, execução de SQL, operação de Git mutável, merge, alteração de grant ou edição do repositório foi realizada. Este arquivo é a única saída escrita desta revisão.

## Conclusão para a integração

Os três PRs recentes de preparação/atualizações são **#594, #595 e #596**. Há uma interpretação plausível para os “quatro PRs” sem incluir nova frente: **#593**, correção de Glob/ExcelJS, já foi integrado no próprio marco da main `272ffbbd`. A busca remota confirmou #593 fechado; o histórico local confirma o merge pelo assunto `fix(deps): eliminar Glob vulnerável preservando ExcelJS (#593)`. A identificação de #587 como quarto PR ainda depende do esclarecimento já solicitado pelo integrador. Não presumir que a contagem autoriza aplicação de migrations ou nova operação institucional.

O **#587 não está pronto para merge integral no estado examinado**: adiciona duas migrations sem reconciliar os contratos que exigem o inventário exato de versões. Esse bloqueio está reproduzido nos logs, não é hipótese. Há também falhas de dependências e de um teste temporal na sua base antiga, já tratadas na main atual. As quatro importações documentais do #587 feitas no #596 são exatas; não equivalem à integração do PR inteiro nem à validação das cinco tabelas no ambiente atual.

A orientação do proprietário sobre possíveis tarefas futuras deve constar do fechamento como **pensamento preliminar**, sem plano de execução, fila ativa, nova autorização de desenvolvimento ou operação institucional.

## 1. Referências examinadas

| Referência | SHA fixo | Papel |
| --- | --- | --- |
| Main solicitada | `272ffbbd3db302ac608dad960bb6b63b5c8191ab` | Já contém #588, #589 e #593 |
| [PR #587](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/587) | `4f1b778e182b2d6077740cb5ca0622b589344557` | Memória de Outlook/Drive/PDDE; aberto, não draft no levantamento |
| Candidata do [#596](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/596) | `38c2906a51e5ba42632c7d70d34b1af54aee1e5f` | Preparação de agentes sobre a branch do #595 |
| Ancestral comum main/#587 | `023aaa458f9a6a091e063a7c597b4d58fc972dcf` | Base anterior às três atualizações já integradas |

Operações de leitura utilizadas: `git show`, `git diff`, `git rev-parse`, `git log`, `git ls-tree`, `git grep`; leitura dos arquivos de contrato; busca de PRs e downloads de logs pelo conector GitHub. A contagem estática por árvore, sem checkout, resultou em:

| Árvore | Arquivos de migration | Versões em `remote-post-apply.sql` | Diferença |
| --- | ---: | ---: | --- |
| main `272ffbbd` | 69 | 69 | nenhuma |
| #587 `4f1b778e` | 71 | 69 | `20261203193122`, `20261203194118` |
| candidata `38c2906a` | 69 | 69 | nenhuma |

## 2. O que o #587 contém e o que já foi absorvido

O diff do #587 contra o ancestral comum tem **14 arquivos, 380 linhas acrescentadas**, sem alteração de aplicação JavaScript, pacote npm, workflow ou tipos públicos.

### Quatro arquivos incorporados exatamente na candidata

| Caminho | Blob Git idêntico no #587 e na candidata |
| --- | --- |
| `docs/auditoria-operacional/runbooks/OUTLOOK_DRIVE_E_MEMORIA.md` | `edd9f930bce88dc24f57ef4df8c8a4c4ba85ad4b` |
| `docs/auditoria-operacional/aprendizados/REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md` | `656af40aaa7e707e62e11f37522351b0fe74cc75` |
| `docs/auditoria-operacional/missoes/REGISTRO_DE_RODADAS.md` | `7d2b548308830caf71e47723fe9cc1954f3ffdb0` |
| `docs/auditoria-operacional/relatorios/2026/2026-12-03-outlook-drive-radar.md` | `7b6a03eb2cf67768146b15968ab02b8d2ca4d0e3` |

A associação commit–caminho–blob é verificável nos objetos Git locais. O [receipt versionado da candidata](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/38c2906a51e5ba42632c7d70d34b1af54aee1e5f/docs/radar-intelligence/evidence/pr587-document-provenance.json) registra esses quatro arquivos e seus SHA-256. Não há necessidade de recopiá-los nem de reinterpretar seus dados históricos como observação atual.

### Dez arquivos cujas mudanças do #587 ainda restam

| Arquivo | Conteúdo restante |
| --- | --- |
| `AGENTS.md` | Rota direta para rodadas encerradas, com data de corte, recorte e versão. A candidata possui sua própria rota Radar Intelligence, mas não contém este acréscimo textual do #587. |
| `docs/auditoria-operacional/README.md` | Rota direta para comunicações/conferências/posições anteriores. A candidata tem acréscimos próprios, não o mesmo hunk. |
| `docs/auditoria-operacional/CURRENT_STAGE.md` | Registro datado do fechamento de 03/12, sem substituir a missão corrente. Na candidata o blob ainda é o da main. |
| `docs/auditoria-operacional/DECISION_LOG.md` | Decisão de 03/12 sobre guardar método no GitHub, detalhes no destino institucional e vincular revisões. Na candidata o blob ainda é o da main. |
| `docs/auditoria-operacional/aprendizados/README.md` | Link para o aprendizado de reuso já importado. |
| `docs/auditoria-operacional/relatorios/README.md` | Link para o fechamento e o registro de rodadas. |
| `docs/auditoria-operacional/runbooks/README.md` | Link para o procedimento Outlook/Drive/memória. |
| `docs/auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md` | Rota para memória histórica e seção “Memória financeira para consultas”: fonte/célula/página, pagamentos múltiplos, conta compartilhada, transferências internas, cobertura e distinção entre pagamento e conclusão técnica. É orientação metodológica; exemplos de possíveis pilotos não se tornam tarefas ativas neste encerramento. |
| `supabase/migrations/20261203193122_pdde_operational_evidence.sql` | Criação das cinco tabelas privadas e seus contratos/ACL. Blob `8f3001b55f435c3fb94eeb24999a7d633fb4c8bb`; ausente da main e da candidata. |
| `supabase/migrations/20261203194118_pdde_evidence_nullable_program.sql` | Permite `program_id` nulo no snapshot, preservando ausência de ação na origem. Blob `dac97b7d0edfe1a9a59b172ec168f241717eb666`; ausente da main e da candidata. |

Se houver integração das rotas documentais restantes, preservar as decisões supervenientes e a rota Radar Intelligence da candidata; regenerar o índice de continuidade porque inclui algumas dessas fontes. Os quatro blobs importados não exigem reconciliação de conteúdo.

## 3. Revisão estática de SQL e permissões

Fonte: [migration principal pinada](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/4f1b778e182b2d6077740cb5ca0622b589344557/supabase/migrations/20261203193122_pdde_operational_evidence.sql) e [ajuste de nulabilidade pinado](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/4f1b778e182b2d6077740cb5ca0622b589344557/supabase/migrations/20261203194118_pdde_evidence_nullable_program.sql).

- Cria `pdde_evidence_runs`, `pdde_quality_sources`, `pdde_quality_amounts`, `pdde_mail_dispatches` e `pdde_pendency_snapshots` em `radar_private`. Não cria RPC pública nem muda tabelas operacionais públicas.
- As chaves identificam rodada, escola e granularidade documental; valores monetários usam centavos em `bigint`. `NULL` é preservado nos valores; `vazio_zero`, `diverge`, `coincide` e `nao_conferido` possuem verificações de delta e estado. A segunda migration remove somente o `NOT NULL` de `program_id` no snapshot.
- Habilita RLS nas cinco tabelas, não cria políticas de acesso e revoga privilégios de tabela de `public`, `anon`, `authenticated` **e `service_role`**. Não oferece leitura/escrita pelo SDK comum. A via administrativa que teria produzido as cargas históricas não é recriada nem autorizada por este PR.
- O schema `radar_private` já é usado pelo RADAR para funções canônicas. `supabase/tests/database/security-hardening.test.sql` exige ausência de `USAGE` para `anon` e presença para `authenticated`; **não revogar uso do schema inteiro** para proteger estas novas tabelas. O alcance de tabela do PR é deliberadamente menor.
- `supabase/config.toml` mantém `schemas = ["public"]` e `auto_expose_new_tables = false`. Não há motivo para expor o schema privado na API ao integrar a memória histórica.
- As migrations não contêm carga de dados. O `CREATE TABLE` não usa `IF NOT EXISTS`; uma tentativa futura contra tabelas já criadas fora de um histórico de migration reconciliado pode falhar por objeto existente. Como a descrição do PR afirma que as tabelas foram verificadas no banco institucional, **não inferir** que o histórico remoto está igual ao Git, nem reaplicar ou reparar migrations sem verificar o ambiente e a autorização próprios.

### Limites do contrato, sem ampliação de escopo

O banco valida chaves, alguns formatos, FK internos, estados e deltas; não comprova a veracidade de hashes declarados, completude das referências, vínculo de revisão/fechamento nem autenticidade de documentos. `source_refs` é validado como array JSON, não como protocolo completo de proveniência; `observed_on` é data, não instante de observação. Os próprios métodos descrevem qualificações para múltiplas rodadas e correções. Preservar essa distinção, sem apresentar a integração como certificação das conclusões históricas ou memória financeira completa.

Não identifiquei contradição estática que exija aumentar privilégios ou expor as tabelas. Os riscos de integridade/isolamento ainda precisam de testes específicos versionados: a busca exata pelos cinco nomes em `supabase/tests`, `tests` e `src` no SHA do #587 retornou **zero ocorrências**. O texto do PR relata provas descartáveis anteriores, mas elas não são uma suíte reproduzível adicionada neste diff.

## 4. Falhas de CI do #587 — causas confirmadas

Os runs abaixo foram consultados agora, mas os logs são de **05/12/2026 UTC**, associados ao HEAD `4f1b778e`. Não são execuções novas da main reconciliada. Steps posteriores marcados skipped não contam como aprovados.

| Workflow e job | Evidência concreta | Implicação |
| --- | --- | --- |
| [Validar — run 47461651531, job 145488419132](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47461651531/job/145488419132) | Política de auditoria rejeitou `cross-spawn` crítico e advisory `GHSA-C6WH-W8C3-CV3G` nos caminhos Glob/ExcelJS. A ausência de `unit-tests.xml` é efeito posterior de os testes terem sido pulados. | Falha da base de dependências antiga. Main contém #588/#589/#593; confirmar novamente na integração, sem reintroduzir lockfile antigo ou relaxar política. |
| [Supabase readiness — job 145488419580](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47461651610/job/145488419580) | Unitários 1.608/1.608 e integrações 8/8 passaram; check seguinte falhou: runbook declara 69, diretório contém 71; lista pós-aplicação contém 69 versões. | Bloqueio real do #587. A mesma omissão permanece ao acrescentar seus SQL à candidata atual. |
| [Supabase local — job 145488419281](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47461651610/job/145488419281) | Reset aplicou migrations; `remote-post-apply.sql` falhou com `MIGRATION_HISTORY_MISMATCH`. Os dois IDs adicionais são exatamente os SQL do #587. | pgTAP, typegen, Auth e jornadas seguintes não executados. Não atribuir a falha a gerador de tipos, grant ou runner. |
| [CLI v3 descartável — job 145488418908](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47461651577/job/145488418908) | Prova de conexão somente leitura passou; verificação DO falhou pelo mesmo `MIGRATION_HISTORY_MISMATCH`. Etapa de migrations/tipos foi pulada. | Mesmo contrato desatualizado. O DELETE negado visto antes é a contraprova esperada de somente leitura, não a causa da falha. |
| [Pré-production — run 47461651582](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47461651582) | Jobs `145488419610`, `145488419663` e `145488419718` repetem, respectivamente, contagem, auditoria e histórico. | O gate final falha por dependências reais; não é um novo quarto problema de schema. |
| [Pré-production E2E — job 145488419588](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47461651582/job/145488419588) | 295 passaram, 100 skipped, 1 falhou também no retry: `prontuario-integridade.spec.js:9`, `Cannot read properties of undefined (reading 'key')`. | Teste da base antiga usa a data do relógio e procura competência futura num exercício que termina em dezembro de 2026. Em dezembro `future` inexiste. Main/candidata já fixam 15/11/2026 com `page.clock.setFixedTime` e verificam novembro/dezembro. |

As migrations **passaram na aplicação em PostgreSQL limpo** e no smoke existente em ambos os workflows: jobs `145488419740` (readiness) e `145488419285` (pré-production). Isso favorece validade sintática/aplicação do encadeamento, mas não substitui os testes específicos ausentes de ACL e integridade das cinco tabelas.

## 5. Requisitos proporcionais caso #587 faça parte da integração autorizada

1. Reconciliar sobre a main atual as mudanças remanescentes do #587, preservando correções de segurança, o teste temporal corrigido e as atualizações do #594/#595/#596. Os logs do SHA antigo não homologam essa combinação.
2. Atualizar **três contratos correntes** para 71 migrations, mantendo a distinção entre presença no Git e aplicação institucional: lista de `supabase/verification/remote-post-apply.sql`; contagem machine-readable em `docs/runbooks/SUPABASE_CONNECTION.md:16`; `EXPECTED_MIGRATION_COUNT` em `scripts/check-supabase-final-alignment-current.js:10`. `scripts/check-supabase-readiness.js:309–320` compara a lista com os nomes reais de arquivos e deve permanecer estrito.
3. Versionar teste sintético das cinco tabelas no mecanismo SQL/pgTAP existente: chaves/FK e duplicação por rodada; negativos de estado/delta; centavos e `NULL` versus zero; `program_id` nulo; todos os cinco RLS habilitados; ausência dos privilégios de tabela para os quatro papéis revogados. Preservar acesso às funções privadas já usadas pela aplicação. Não usar registros institucionais como fixtures.
4. Executar os gates descartáveis já existentes após a reconciliação: aplicação das migrations, preflight/pós-aplicação, pgTAP/ACL, smoke e typegen/artefatos. A expectativa estática é **nenhuma nova entidade pública**, pois só `radar_private` muda. `package.json` gera tipos e lint com `--schema public`; `src/types/database.types.ts` deve ser regenerado e comparado semanticamente, sem acrescentar tabelas privadas manualmente ou alterar exposição para fazer o gate passar.
5. Conferir os checks do SHA combinado, inclusive auditoria e o cenário temporal já corrigido. Não marcar como validadas as etapas de typegen/Auth que o run anterior pulou. Não iniciar testes institucionais ou uma nova auditoria financeira para encerrar manutenção.

As etapas acima são condições de integração do conteúdo já proposto, **não um plano de novas funcionalidades ou de novas operações institucionais**. Nenhuma foi executada por esta revisão.

## 6. Identificação dos PRs e escopo de encerramento

| PR | Estado remoto observado | Relação com este encerramento |
| --- | --- | --- |
| [#593](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/593) | fechado; merge confirmado em `272ffbbd` | Correção Glob/ExcelJS já entregue; candidato plausível ao quarto item lembrado |
| [#594](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/594) | aberto, draft | Setup-node 7.2.0; frente atual independente |
| [#595](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/595) | aberto, draft | Tooling/runtime/MCP; base do #596 |
| [#596](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/596) | aberto, draft | Preparação dos agentes, sem migrations novas |
| [#590](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/590), [#591](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/591), [#592](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/592) | abertos | Dependabot de Puppeteer, Lighthouse e setup-node; conteúdo já coberto pelas atualizações consolidadas, não três entregas adicionais a somar |
| [#588](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/588), [#589](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/589) | fechados; merges confirmados em `91186f1c` e `119d325d` | Atualizações anteriores já presentes na main |
| [#587](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/587) | aberto, não draft | Memória histórica e duas migrations; quatro arquivos documentais já aproveitados. Não presumir inclusão a partir da contagem “quatro”. |

Encerramento recomendável: concluir a integração e os checks da preparação/atualizações efetivamente identificadas; registrar quais PRs já estavam integrados e quais substituem Dependabot; preservar o diagnóstico e o destino do #587 sem confundi-lo com uma nova autorização de aplicar SQL. Se o proprietário confirmar #587, corrigir seus bloqueios concretos e validar a combinação antes do merge. A fronteira de operação institucional continua separada do ato de integrar código/documentação ao GitHub.

## 7. Limites e verificabilidade

Não houve inspeção de banco hospedado, conferência de dados de escolas, envio de mensagens, acesso a Outlook/SharePoint, novo experimento financeiro ou estimativa de economia. As afirmações históricas da descrição do #587 sobre cargas e conferências continuam atribuídas àquela entrega. Os contadores e erros de CI acima foram lidos nos jobs citados; a matriz de absorção veio dos blobs dos três SHAs fixos. Não foi produzido merge sintético nem demonstrada ausência de conflitos da combinação completa nesta revisão.
