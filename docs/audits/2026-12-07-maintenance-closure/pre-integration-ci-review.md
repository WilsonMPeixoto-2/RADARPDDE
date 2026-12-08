# Fechamento de CI e integração — PRs #594, #595 e #596

Observação concluída em **2026-12-08 01:48 UTC / 2026-12-07 22:48 Brasília**. Revisão somente leitura do GitHub e dos objetos Git locais. Nenhuma ref, review, configuração, arquivo do repositório ou workflow foi alterado; nenhuma suíte foi repetida ou disparada. Os arquivos auxiliares desta revisão estão em `/tmp`.

**Atualização após o merge do #594:** o integrador publicou f0688f16e17ac508d451b82012dc9631be5aa4f6 na main. Vercel, manifesto público e smokes de Production/Excel foram confirmados. Porém, o check externo Supabase Preview falhou com a mesma mensagem já registrada no merge do #593: versões remotas de migrations ausentes localmente. Portanto, não declarar todos os checks pós-merge verdes. A comparação e a identificação histórica das versões estão na seção final deste parecer. O #595 também recebeu posteriormente o novo HEAD dae1d38dcfea3deb8874513a03a0f4c199fa4014, cujos resultados são acompanhados separadamente; os 30/30 abaixo dizem respeito ao c146b807.

## Decisão

**Não encontrei falha de CI, review bloqueante, conflito de merge ou incompatibilidade de contratos que exija corrigir os três HEADs antes da integração.** Os três PRs ainda são drafts: precisam ser marcados como prontos pelo integrador. O #596 precisa terminar direcionado à main, após a integração do #595; sua base observada ainda é a branch do #595.

Ordem simples recomendada: **#594 → #595 → retarget do #596 para main → #596**, preservando a ancestralidade com merge commits. A publicação automática e os smokes que exigem um SHA exato devem ser observados entre os merges pertinentes; não executar os três merges rapidamente sem conferir qual commit está no alias de Production. Não há motivo, pelos resultados encontrados, para rerodar ritualmente as 30 suítes já aprovadas em cada HEAD.

## Estado por SHA

| PR | Base observada | HEAD exato | GitHub Actions | Check runs, incluindo integrações | Reviews e estado |
| --- | --- | --- | --- | --- | --- |
| [#594](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/594) | main, 272ffbbd3db302ac608dad960bb6b63b5c8191ab | 35d9f66bafa5978c2a1eabdc655ffcaf5cb556ba | 30/30 workflows concluídos com success | 58: 53 success, 5 skipped; nenhuma falha/pendência | draft; mergeable=true; 0 reviews; 0 threads; nenhum reviewer solicitado |
| [#595](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/595) | main, 272ffbbd3db302ac608dad960bb6b63b5c8191ab | c146b80776657c767a59be7258b0da574e5805a7 | 30/30 workflows concluídos com success | 58: 53 success, 5 skipped; nenhuma falha/pendência | draft; mergeable=true; 0 reviews; 0 threads; nenhum reviewer solicitado |
| [#596](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/596) | chore/intelligence-tooling-refresh-20261207, c146b80776657c767a59be7258b0da574e5805a7 | 38c2906a51e5ba42632c7d70d34b1af54aee1e5f | 1/1 workflow concluído com success | 4: 2 success, 2 skipped; nenhuma falha/pendência | draft; mergeable=true, mergeable_state=clean; 0 reviews; 0 threads; nenhum reviewer solicitado |

As contagens de workflows não significam execução dos jobs de Production que foram intencionalmente pulados. Os dois status externos, Vercel e Vercel Deployments, estão success nos três SHAs; isso também não comprova, isoladamente, um preview publicado ou o deploy desses commits em Production.

Fontes dos checks por SHA: [#594](https://api.github.com/repos/WilsonMPeixoto-2/RADARPDDE/commits/35d9f66bafa5978c2a1eabdc655ffcaf5cb556ba/check-runs?per_page=100), [#595](https://api.github.com/repos/WilsonMPeixoto-2/RADARPDDE/commits/c146b80776657c767a59be7258b0da574e5805a7/check-runs?per_page=100), [#596](https://api.github.com/repos/WilsonMPeixoto-2/RADARPDDE/commits/38c2906a51e5ba42632c7d70d34b1af54aee1e5f/check-runs?per_page=100). As três respostas ficaram abaixo do limite de 100 resultados, sem lacuna de paginação.

### Gates materiais já concluídos

- #594: [Gate final pré-production](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47929403351/job/147023429636), success em 07/12 22:16:29 UTC; [comparação de custo e invariantes](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47929403876/job/147022121993), success. Baseline e candidate do volume também concluídos.
- #595: [Gate final pré-production](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47937249470/job/147051442843), success em 07/12 23:01:54 UTC; [comparação de custo e invariantes](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47937249248/job/147053693607), success em 07/12 23:05:55 UTC. O baseline que antes demorava no Chromium terminou com success; não há hang remanescente.
- #596: [Validar RADAR PDDE](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47958158400/job/147113315901), success em 08/12 00:58:56 UTC. Os passos de npm ci, contrato TS, referências de workflows, auditoria, sintaxe, domínio, integração, unitários e cobertura funcional passaram. A classificação de impacto é observacional e não pulou checks.

O gate final pré-production exige sucesso dos oito jobs necessários e rejeita failure, cancelled ou skipped. O #596 tem base diferente de main e adiciona apenas documentação/ferramentas isoladas; vários workflows possuem filtro de base main. **Seu 1/1 não equivale aos 30/30 dos HEADs anteriores.** A prova das novas ferramentas Python é a evidência sintética versionada e revisada no próprio #596 (catálogo 12/12, reuso 27/27, perfil analítico 31 controles); o validate remoto listado acima não executa essas suítes Python.

## Skips, fallback e avisos

Nos #594/#595, os cinco skips são:

1. Auditar invariantes agregadas em Production: o job é condicionado a evento diferente de pull_request; passaram os contratos locais da auditoria.
2. Contas reais × leitura + CRUD fiscal reversível: execução institucional excluída de pull_request por condição explícita.
3. Credenciais de Production pendentes: caminho complementar do mesmo smoke, igualmente não executado no PR.
4. Auth, perfis, RLS e persistência no Preview: job reservado à head_ref qa/supabase-preview-gate-run.
5. Supabase Preview: a integração informa preview por PR desabilitado (#594/#596) ou branch não associada a Supabase Branch (#595).

O #596 apresenta somente os dois skips de Preview acima. Não confundir essas exclusões com homologação de dados/contas reais. Elas não são um novo bloqueio desta atualização de ferramentas.

**Dependency Review usou o diff nativo do GitHub nos #594 e #595.** O passo Revisar diferença de dependências passou; os três passos de fallback ficaram skipped. Portanto, o resultado desses dois runs não foi obtido pelo fallback de npm audit. Fontes: [job #594](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47929403453/job/147013438455) e [job #595](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47937249193/job/147041073764).

O log do [job Dependências e segurança do #595](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47937249470/job/147041301211) confirma 0 vulnerabilidades npm, moderate=0/high=0/critical=0 e 0 erros de ESLint. Registra 42 warnings sob a política existente --max-warnings 42, incluindo atribuições a innerHTML, além do aviso de depreciação de lodash.isequal. O gate passou conforme essa política; não seria correto descrevê-lo como análise sem warnings ou como prova de ausência de vulnerabilidades de aplicação. Não foi realizada nova investigação de explorabilidade desses avisos nesta revisão.

## Compatibilidade da união, sem modificar refs

Foram executados apenas git merge-tree e leituras de objetos já existentes:

| Comparação | Resultado |
| --- | --- |
| #594 + #595 | exit 0; árvore f6d3e6b51118004e0042a00f092c3ea11bfae205; nenhum conflito |
| #594 + #596 | exit 0; árvore b07b7cb3e7d9ab19f6701509d32d5fbb6d12ef0f; nenhum conflito |
| #595 ancestral do #596 | git merge-base --is-ancestor retornou 0 |

A segunda árvore cobre a união dos três PRs. Inspeção dos bytes dessa árvore confirmou:

- 55 usos de actions/setup-node, todos no SHA 8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce (7.2.0).
- 55 node-version, todos 24.23.0; .nvmrc e .node-version iguais a 24.23.0.
- Os dois contratos de SHA alterados no #594 exigem exatamente o SHA que a união contém.
- Nenhuma das 18 fontes do índice de continuidade ficou com SHA-256 obsoleto após a união.
- Entre a mudança própria do #596 e o #594, o único arquivo compartilhado é docs/CURRENT_STAGE.md, conciliado automaticamente sem conflito.
- O delta próprio do #596 contém 46 arquivos de documentação e ferramentas isoladas; não contém produto, schema, package.json, lock npm ou workflows.

A ausência de conflito textual não é uma nova execução das suítes sobre o futuro commit de merge. Ela, os contratos coerentes e a integridade do índice removem os riscos concretos de composição encontrados nesta análise. O validate automático após integração pode confirmar o novo SHA sem repetir manualmente toda a homologação já feita.

Provas locais desta inspeção: pre-integration-merge-trees.json e pre-integration-union-inspection.json. O recorte compacto das respostas GitHub está em pre-integration-github-status.json.

## Ordem, política de branch e publicação

A [main observada](https://api.github.com/repos/WilsonMPeixoto-2/RADARPDDE/branches/main) continuava em 272ffbbd3db302ac608dad960bb6b63b5c8191ab, com protected=false e required_status_checks enforcement_level=off, sem contexts/checks requeridos. A [coleção de rulesets](https://api.github.com/repos/WilsonMPeixoto-2/RADARPDDE/rulesets?includes_parents=true) retornou vazia. O endpoint administrativo de proteção retornou 403 por limitação do conector; os campos de branch acessíveis já informam proteção desabilitada. Não há revisão formal aprovada: há ausência de reviews, não aprovação tácita.

O repositório permite merge, squash e rebase, e não apaga branches automaticamente. **Merge commit é a opção simples para preservar c146b807 como ancestral da main antes do #596.** Squash/rebase do #595 reescreveriam a ancestralidade e exigiriam conferir novamente o diff/base do PR empilhado. Não presumir retarget automático: antes de integrar o #596, conferir que sua base efetiva é main e que seu diff próprio permanece o esperado.

O [vercel.json nesse conteúdo](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/38c2906a51e5ba42632c7d70d34b1af54aee1e5f/vercel.json) permite deploymentEnabled somente para main e seu ignoreCommand libera a main, ignorando as demais branches. Logo, cada merge na main pode iniciar publicação automática, inclusive um merge de documentação. Os status Vercel das branches não substituem a confirmação do commit publicado no alias.

Dois efeitos de CI após a integração merecem acompanhamento proporcional:

- Monitoramento contínuo de Production dispara em todo push à main. Para alterações de runtime/manifesto npm, exige o commit do push; para mudança exclusivamente documental, pode monitorar o commit já publicado com allow-any-commit. Portanto, um smoke verde após o #596 sozinho não comprova que o alias já contém o commit documental final.
- Smoke de Production do Excel SME é disparado quando seu próprio workflow muda — situação dos #594/#595 — e usa expected-commit igual ao SHA do push, até 60 tentativas com intervalo de 10s. Sua concorrência tem cancel-in-progress=false. Um deploy posterior pode ultrapassar o SHA que o smoke anterior ainda espera. Essa é uma razão concreta para observar conclusão da publicação/smoke correspondente antes de avançar ao merge seguinte; não é pedido de rerun.

Os workflows explícitos de importação canônica, aplicação remota de migrations e correções operacionais permanecem workflow_dispatch. A revisão não disparou esses caminhos. Não foram adicionadas migrations por estes PRs; a contribuição documental do #587 não implica aplicação de seu schema. A configuração privada da integração Supabase não foi inspecionada, portanto não se declara uma garantia geral sobre seus efeitos externos.

## Acompanhamento mínimo sugerido ao integrador

1. Reconfirmar os HEADs esperados ao marcar os drafts como prontos e fazer cada merge; não incluir alterações concorrentes inadvertidamente.
2. Integrar #594 e #595 preservando a ancestralidade, observando os checks automáticos e a publicação/smoke por SHA pertinente.
3. Direcionar #596 explicitamente à main, confirmar seu diff de documentação/ferramentas e integrar. Não atribuir ao novo SHA os 30/30 antigos.
4. No fechamento, registrar o SHA final da main, resultado do validate automático e commit efetivamente publicado. Se um gate automático falhar, investigar essa falha específica; não rerodar tudo por rotina.

Nenhum bloqueio adicional verificável foi encontrado antes desses atos de integração.

## Pós-merge #594 — publicação confirmada e falha externa preexistente

O merge f0688f16e17ac508d451b82012dc9631be5aa4f6 foi realizado pelo integrador, não por esta revisão. Às 01:51:32 UTC de 08/12, a leitura HTTP do [manifesto público](https://radarpdde-fix.vercel.app/radar-build-manifest.json), com Cache-Control no-cache, retornou esse SHA exato, vercelEnvironment/runtimeEnvironment production e dataMode supabase-production. Às 01:52:29 UTC, ambos os status Vercel já eram success; [deployment](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/ERZZgi7JCcBnkEFKHtCQXnjUfR7U).

O [smoke Excel](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47965872157/job/147139446223) passou, inclusive o passo que aguarda o deployment e verifica os assets para o SHA esperado. Também passaram validate, monitoramento geral de Production e homologação Production. Na consulta de 01:55:20 UTC havia 10/11 workflows push aprovados, restando Supabase readiness em progresso sem falha; não confundir esse conjunto Actions com o check externo abaixo.

| Evidência | Merge do #593 | Merge do #594 |
| --- | --- | --- |
| SHA | 272ffbbd3db302ac608dad960bb6b63b5c8191ab | f0688f16e17ac508d451b82012dc9631be5aa4f6 |
| Check Supabase Preview | [146911930303](https://github.com/WilsonMPeixoto-2/RADARPDDE/runs/146911930303) | [147139706453](https://github.com/WilsonMPeixoto-2/RADARPDDE/runs/147139706453) |
| Check suite | 129499257563 | 129676081494 |
| Conclusão | failure | failure |
| Término UTC | 2026-12-07T19:16:54Z | 2026-12-08T01:50:43Z |
| Resumo da API | Remote migration versions not found in local migrations directory. | Texto idêntico |
| Detalhamento | output.text=null; annotations_count=0 | output.text=null; annotations_count=0 |

A API deste check externo não oferece lista de versões, log de job ou step de GitHub Actions; details_url aponta ao painel Supabase. O painel/banco não foi acessado. O erro antecede o #594, e o diff de migrations da atualização é vazio. Isso sustenta classificá-lo como recorrência da divergência já documentada, sem atribuí-lo à troca de setup-node ou ao tooling. A identidade atual exata do conjunto divergente não pode ser provada só pela mensagem genérica.

O [fechamento público do #593](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/593#issuecomment-7493428030), escrito em 07/12 às 19:19:24 UTC, registra uma consulta histórica de 72 migrations remotas contra 69 na main, com três ausentes localmente:

- 20261203193122_pdde_operational_evidence;
- 20261203194118_pdde_evidence_nullable_program;
- 20261205013707_pdde_financial_memory.

Segundo esse registro, as duas primeiras estavam no #587 e a terceira não estava no HEAD daquele PR. **Esses nomes/contagens são evidência histórica atribuída ao fechamento; não foram reinspecionados no banco nesta revisão.** O mesmo fechamento proíbe repair/reset ou integração do #587 naquele lote e determina reconciliação institucional separada. Nenhuma dessas operações foi tentada aqui.

Fontes API da comparação: [checks da main após #593](https://api.github.com/repos/WilsonMPeixoto-2/RADARPDDE/commits/272ffbbd3db302ac608dad960bb6b63b5c8191ab/check-runs?per_page=100), [checks da main após #594](https://api.github.com/repos/WilsonMPeixoto-2/RADARPDDE/commits/f0688f16e17ac508d451b82012dc9631be5aa4f6/check-runs?per_page=100). Recorte estruturado: supabase-check-recurrence.json.
