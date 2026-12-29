# Integração coordenada — desempenho e memória do RADAR (28/12/2026)

## Escopo e ordem autorizada

O proprietário aprovou as correções em resposta à recomendação da Rota A em 28/12/2026 às 22h35 BRT. A referência é a mensagem de síntese sobre as duas frentes e sua aprovação subsequente. A main inicialmente estava em `f5dbdeffd12a68bea0899a84e1d0c817c4dceac8`; o banco institucional tinha 75 migrations, última `20261220152351_pdde_consulta_comprovada`.

| Entrega | Revisão preservada | Finalidade |
|---|---|---|
| #640 | b6ff8eac9f5e99a32de113d04f882fd6759e7cb8 | Leituras operacionais, política RLS e RPC JSON |
| #641 | f358e55a635081de10c8e54235ea2949e646bcf1 | Amplificação de leituras, atualização incremental e sincronização |
| #667 | e60b2ea12e0d280d163ca693a06c9280bc7849a1 | Histórico de provisórios e recuperação de memória integral |
| #668 | 17a3fd397807133a680021aae50f7d2e7defee66 | Comparação de planilhas com a memória de rendimentos |
| #669 | e886b62793fdd04805263b00a37677987534b092 | Retomada por recorte, evidência histórica e reconstrução |

Os cinco heads foram combinados sem substituir as branches dos agentes. As duas migrations têm timestamps distintos; o conflito estava no pressuposto de que cada uma seria a 76ª. A ordem candidata é `20261220163000_optimize_operational_reads_and_rls_helpers.sql`, depois `20261229002000_pdde_provisional_memory.sql`. O manifesto, o contrato de verificação pós-aplicação e a contagem passam a 77. Ambos os conjuntos de verificações de permissões e objetos foram preservados. O índice de continuidade e os gatilhos CI da memória foram reconciliados.

## Verificação do conjunto

- 127 testes Python em `tools/radar-intelligence` aprovados; índice regenerado e atual.
- `node scripts/check-supabase-final-alignment-current.js` aprovou o conjunto de 77 arquivos.
- `git diff --check` sem irregularidades.
- `npm run test:readiness` integrado aprovado (Node 26.15.0; npm local 11.21.3, CI usa npm 12.2.3): 1.755 testes unitários e 8 de integração sem falhas, lint, tipo do banco, artefatos gerados, contratos, readiness e auditoria de persistência.
- As 14/16/14 verificações individuais de #640/#641/#667 foram aprovadas, #668 teve 7/7. Os resultados individuais não substituem a verificação combinada.
- O PR combinado precisa passar por CI completo, incluindo os testes de RLS/paridade, carga concorrente, backup/restauração, memória privada e integração de frontend. Não desativar gates para publicação.

## Publicação com duas migrations

1. Verificar que a main não mudou e que os cinco heads continuam os esperados. Não sobrescrever contribuições posteriores.
2. Preflight somente leitura: histórico de migrations, existência dos objetos e permissões atuais, contagens/digests das tabelas de negócio e memória. Usar dados sintéticos em CI; não executar testes que alterem o banco institucional.
3. Somente depois da validação integrada, aplicar a otimização de leitura, conferir RPC e RLS, então aplicar a memória de movimentos provisórios e reler tabela privada, trigger e view. Nenhuma atualização de fatos escolares deve ser realizada pela implantação.
4. Se a aplicação for via ferramenta administrativa que atribui versões pelo relógio do servidor, confirmar o histórico real e a identidade do SQL exato em cada entrada. A reconciliação dos nomes de arquivos candidatos e da lista pós-apply deve refletir os identificadores reais, na mesma ordem, sem renomear SQL já versionado/aplicado ou inventar registros. Conferir novamente readiness e CI antes do merge.
5. Publicar a candidata na main e verificar a produção Vercel pelo commit. Acompanhar latência e erros de leitura/gravação sem induzir operações reais de teste.
6. A carga de reconstrução privada de oito registros derivados é separada da migration; manter as fontes históricas, inserir apenas IDs inéditos após comprovar referência oficial e confirmar a recuperação em nova sessão. Nenhuma cópia dos documentos institucionais originais ou conteúdo individual deve entrar no GitHub.

**Estado após a primeira validação:** os 20 workflows do PR #670, head `30165e143c367f0e3e06ec48016893ed45121dc1`, foram aprovados. A main continuava no mesmo commit e os cinco heads de origem não mudaram.

## Aplicação institucional, 28/12/2026 às 23h00–23h01 BRT

As duas migrations foram aplicadas com autorização, via ferramenta administrativa que gera o identificador de versão pelo relógio do servidor. A ordem e o SQL foram preservados integralmente:

| Candidata | Versão real registrada | Resultado |
|---|---|---|
| `20261220163000_optimize_operational_reads_and_rls_helpers.sql` | `20261229020021` | RPC JSON instalada; 8 políticas de leitura set-based e RLS mantida em 8 tabelas, 3 helpers com security definer; RPC security invoker, anon sem execução |
| `20261229002000_pdde_provisional_memory.sql` | `20261229020110` | 58 observações iniciais iguais aos provisórios; 0 eventos fabricados; trigger habilitado e view restrita |

A comparação direta do SQL de cada migration com `supabase_migrations.schema_migrations.statements[1]` retornou verdadeiro. Foram confirmadas 77 versões em ordem. A versão do servidor substitui o nome de arquivo candidato (byte do SQL preservado). Não foi alterado o histórico remoto. O contrato completo `supabase/verification/remote-post-apply.sql` foi executado em leitura contra o projeto institucional, retornando `CONTRATO_POS_APLICACAO_OK`, sem qualquer erro.

As contagens e os digests das 13 tabelas preexistentes foram idênticos antes e depois de cada migration: 163 escolas, 2.929 fichas, 1.427 despesas, 255 bens, 1.811 pendências, 633 tentativas, 164 contatos, 58 provisórios, 49.491 eventos de auditoria, 58 rodadas/marcos de evidência, 14.107 posições de pendências, 29 memórias financeiras e 183 registros de comunicação. A memória inicial de 58 provisórios ocupa sua própria tabela privada, com RLS e sem acesso anon/authenticated/service_role. O histórico não simula eventos antigos. Nenhuma bonificação, análise, despesa ou pendência foi alterada.

**Estado:** Supabase confirmado e reconciliado neste candidato. O site ainda usa a versão anterior até a validação da reconciliação de nomes, integração e confirmação Vercel. Não reaplicar migrations.
