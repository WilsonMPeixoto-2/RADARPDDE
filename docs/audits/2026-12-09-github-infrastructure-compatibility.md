# Infraestrutura GitHub e Vercel — auditoria de 09/12/2026

**Base:** branch de reversão `cdb664b46dbcd96dd920ace3ed77c4db496cae70`.
Esta auditoria é um registro técnico datado, não uma nova regra funcional.

## Workflows e credenciais

- Os 40 arquivos em `.github/workflows` foram inspecionados por referências ao
  token automático, permissões e checkout. Os dois usos diretos são
  `production-system-smoke.yml` e `dependency-review.yml`.
- O monitor de Production restringe o job a `contents: read` e `issues: write`,
  recebe `GITHUB_TOKEN` apenas no passo de incidentes e usa
  `persist-credentials: false` no checkout. O hardening do consumidor está
  separado na PR de autenticação.
- A revisão de dependências restringe o job a `contents: read`, mas seu
  checkout mantinha a credencial em Git sem necessidade para o `curl` posterior.
  Esta PR acrescenta `persist-credentials: false`. A resposta do Dependency
  Review vai para `${RUNNER_TEMP}`; o log apresenta apenas o status HTTP.
- A [CI com base em `main`](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48391224948)
  encontrou outra falha: a sondagem de SBOM retornou 200, mas o endpoint de
  comparação de dependências usado pela action retornou 403. A sondagem agora
  consulta o [endpoint exato de comparação](https://docs.github.com/en/rest/dependency-graph/dependency-review#get-a-diff-of-the-dependencies-between-commits),
  permitindo o fallback bloqueante `npm audit` quando houver 403. A
  [documentação oficial](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review)
  restringe o diff nativo em repositório privado a GitHub Code Security ou
  GitHub Advanced Security. Um SBOM disponível não comprova essa capacidade.
- A [CI da reversão](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48380828223)
  no SHA `cdb664b4` expôs uma falha concreta de CodeQL:
  ambas as matrizes analisaram os arquivos, mas a etapa de análise não
  conseguiu consultar `GET /repos/{owner}/{repo}/actions/runs/{run_id}`
  (`Resource not accessible by integration`). A
  [documentação oficial do endpoint](https://docs.github.com/en/rest/actions/workflow-runs#get-a-workflow-run)
  exige permissão de repositório `Actions: read` para token de instalação.
  `codeql.yml` concedia leitura de conteúdo e escrita de eventos de segurança,
  mas não `actions: read`. Esta PR acrescenta somente essa leitura e desativa
  a persistência do token no checkout do CodeQL. A nova CI deve confirmar.
- O verificador local `node scripts/check-workflow-references.mjs` aprovou 40
  workflows e 371 referências locais após a alteração. A CI do SHA desta PR
  ainda é necessária.

## Dependências, SDKs e MCP

- `npm ci` com a versão 11 exigida pelo repositório instalou 385 pacotes e
  informou **zero vulnerabilidades** para o lockfile atual.
- `package.json` não contém Octokit nem outro SDK de emissão de GitHub App;
  adicionar um deles sem consumidor seria manutenção especulativa.
- `.mcp.json` e `.codex/config.toml` fixam Playwright MCP `0.0.86` e Chrome
  DevTools MCP `1.15.0`, com remoção de headers de rede nas ferramentas de
  diagnóstico. `tests/unit/agent-mcp-config.test.js` passou 2/2.
- A consulta de versões disponíveis no registro npm foi recusada na aprovação
  do comando. Não há conclusão aqui de que os pacotes fixados sejam os mais
  recentes. Nenhum lockfile ou pacote foi alterado.

## Vercel e produção

- Projeto `radarpdde-fix`, ID `prj_GfXuUuO3dF2jykpp9QgyqIDsxg4U`.
  Na consulta, o alias oficial `radarpdde-fix.vercel.app` apontava para o
  deployment READY `dpl_3hhMqazNhAKm3X1t7DWRxjGFTT49`, SHA
  `7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c`. O alias automático de
  `main` apontava para `dpl_ETnrCbwmKeSfmvXCkud4JYrgwH9g`, SHA
  `fdfcd4ce7da2e8787360ccf716142c0528bb430b`. Revalidar ao decidir merge.
- `vercel.json` habilita deploy Git apenas de `main`; branches de manutenção
  não disparam publicação automática. O build de Preview é testado para não
  usar Supabase Production nem credencial administrativa. Sete testes
  direcionados de MCP, Preview e headers de segurança passaram.
- Não foi identificada mudança de Vercel necessária para o formato do token
  GitHub. As credenciais internas do conector Vercel/GitHub não ficam no
  repositório e não foram extraídas nem inspecionadas.

## Próximo gate

Confirmar os resultados da CI por SHA, a resolução da PR de reversão, o estado
dos aliases e a decisão humana antes de integrar qualquer PR ou alterar
Production. A PR #529 de upgrade de Lighthouse/Puppeteer continua aberta e
marcada como bloqueada por `picomatch`; esta manutenção não a incorpora.
O Lighthouse da PR de reversão registrou performance 64% ante o piso de 75%; a
repetição do job deve distinguir variação de uma falha persistente, sem mudar
limites ou interface por conveniência.
