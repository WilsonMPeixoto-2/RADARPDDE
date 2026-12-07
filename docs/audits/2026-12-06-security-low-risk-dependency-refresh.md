# Correção de segurança e manutenção de baixo risco — 06/12/2026

**Estado:** candidata com lockfile gerado e aceitação de risco estrita em homologação na branch `chore/security-low-risk-deps-20261206`; sem integração ou publicação.
**Autorização:** proprietário solicitou em chat, em 06/12/2026, a atualização de cross-spawn e das sete versões de baixo risco listadas abaixo. O proprietário solicitou depois executar os testes e continuar até terminar tudo, compreendendo a integração do lote aprovado após os gates. Não inclui outras atualizações diretas, infraestrutura ou dados.
**Baseline:** `023aaa458f9a6a091e063a7c597b4d58fc972dcf` (main).
**Motivo:** [CI de 04/12](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47396859367) bloqueou a cadeia transitiva cross-spawn 7.0.6 (ESLint), CVE-2026-137199, [aviso crítico](https://github.com/advisories/GHSA-ghv9-86vm-4v8m). Alvo 7.1.2 na mesma major, inclui as correções subsequentes. Override restrito à linha 7; sem flexibilizar a política de segurança.

| Pacote | Anterior | Autorizado |
| --- | --- | --- |
| `eslint` | 10.15.0 | 10.16.0 |
| `@playwright/test` | 1.65.1 | 1.65.2 |
| `msw` | 3.0.8 | 3.0.9 |
| `prettier` | 3.10.1 | 3.10.2 |
| `stylelint` | 18.1.0 | 18.2.0 |
| `fast-check` | 4.10.2 | 4.11.0 |
| `knip` | 6.45.1 | 6.52.0 |
| `cross-spawn` (transitiva dev) | 7.0.6 | 7.1.2 |

**Método:** manifestos exatos, lockfile gerado pelo npm 11 / Node 24 em runner GitHub, atualização das expectativas estritamente de versão e tracker. Sandbox sem resolução DNS para GitHub e registry. Workflow temporário restrito à branch, token somente leitura; retirar antes do PR. Não adicionar dependências diretas. Não editar regras de lint/arquitetura ou exceções de auditoria para passar testes. 
**Próximo ato:** confirmar instalação e auditoria; executar CI vigente (incluindo Knip, regressão, checks e Supabase descartável, sem dados reais); registrar resultados negativos, pendentes e evidências. Não fazer merge/deploy sem autorização aplicável e gates aprovados. A aceitação temporária de picomatch até 18/12 não é ampliada nem criada por este lote.

## Geração e verificação do lockfile

- [Runner 47706984399](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47706984399), preparação `27141f0fbf58015848fea29e264048509dcce36d`, job `146263663380`: sucesso; Node 24.22.3, resolução npm verificada por asserções de todas as versões diretas e Cross-spawn 7.1.2 (dev-only).
- Bytes originais recuperados dos 172 fragmentos ordenados no log; SHA Git `d19588704bdec63d2165336703125aec27444cda` conferido independentemente pela criação do blob no GitHub. 264.018 bytes. 543 entradas no lockfile; 60 entradas de pacote com mudanças de versão, adição ou remoção, todas dev-only. Nenhuma versão de dependência de runtime alterada. Workflow temporário removido na candidata.
- Instalação limpa, testes, auditoria e CI de PR ainda não comprovados nesta etapa. Próximo ato: abrir PR sobre main e verificar os gates do HEAD exato antes de integrar.

## Decisão superveniente e risco residual — 06/12/2026

O proprietário, ciente do impedimento moderado preexistente, autorizou expressamente: “Vamos continuar sem travar as atualizações por conta de algo pré-existente”. A exceção aplica-se apenas a GHSA-C6WH-W8C3-CV3G, severidade moderada, seis pacotes e sete caminhos exatos com versões e integridades idênticas ao baseline. Revisão até 18/12/2026 23:59:59 UTC (prazo escolhido para coincidir com o de picomatch). Nova versão, integridade, caminho, consumidor não autorizado, alerta novo, ausência de lockfile ou escalada de severidade bloqueiam. Não desabilitar gates, não ampliar aceitação de picomatch.

**Evidências:** [PR #588](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/588), [auditoria do SHA anterior](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47707180998), [artefato bruto](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47707180998/artifacts/16011806643). npm ci aprovado; 0 críticas, 0 altas, 6 moderadas relacionadas ao mesmo advisory Glob, 1 baixa de minimatch GHSA-3924-R96C-GP9W (11.0.9, preexistente). Comparação de 95 entradas não-dev completas: nenhuma diferença. Caminhos fixados:
- `node_modules/archiver@5.3.2`
- `node_modules/archiver-utils@2.1.0`
- `node_modules/zip-stream/node_modules/archiver-utils@3.0.4`
- `node_modules/exceljs@4.4.0`
- `node_modules/glob@7.2.3`
- `node_modules/rimraf@2.7.1`
- `node_modules/zip-stream@4.1.1`

**Fundamentação:** [advisory oficial](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g), publicado upstream 30/11, revisado 04/12, CVE-2026-144291: falha de ignore absoluto quando root/cwd contém chaves. A faixa publicada abrange 7.2.3, mas upstream testou 14.0.4, não versões anteriores. Correção 14.0.6 tem API incompatível com consumidores legados (rimraf 2.7.1 usa callbacks). npm recomenda downgrade para ExcelJS 0.3.0, não aceitável. Bundle oficial de navegador conferido (947702 bytes), cinco arquivos de runtime inspecionados; frontend estático usa Workbook documental/writeBuffer, não o caminho Node/streaming. Risco residual não eliminado; aceitação limitada documentada. Nenhuma dependência de produção, política funcional, Supabase ou dado institucional alterado. Excel SME, Ajv, CodeQL, Dependency Review, regressão visual, Lighthouse, backup, ciclos reais e Supabase readiness passaram no SHA anterior; os gates que falharam por Glob devem ser reexecutados no SHA final, assim como a suíte completa.

Próximo ato: executar CI no SHA final incluindo contraprovas da exceção. Integrar somente após gates aprovados; revisar Glob e minimatch até 18/12 em frente separada, sem downgrade ou override incompatível. A exceção expira automaticamente. Não declarar risco eliminado nem publicação antes da prova.


## Correção determinística do cenário temporal E2E

A candidata `cfa14d97a256dcf4cf9c3b51736de3d0054fbb55` aprovou o job Dependências e segurança (run [47712683493](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47712683493), job 146281786400): 0 críticas, 0 altas, 6 moderadas aceitas exclusivamente por alcance; bundle oficial e cinco arquivos de runtime conferidos. Sem correção material do risco residual. A primeira rodada da candidata `0a34cba7` teve 16 workflows aprovados e quatro reprovados ao finalizar: dois por Glob e dois com o cenário E2E temporal (pré-production também bloqueado pelo Glob). Em ambos os E2E, 295 passaram, 100 foram pulados conforme configuração e um falhou, mesmo no retry, com TypeError ao acessar future.key. Evidências: [E2E](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47707181152) job 146264315290 e [pré-production](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47707181128) job 146264315624. O teste é byte idêntico ao baseline main (blob e2b041b10bdf66e8fd4a0200ae3a5a12b9dabbca); depende de new Date() e limita o exercício a 2026-12; em dezembro não existe competência futura em 2026. Classificação conforme TEST_GOVERNANCE: defeito do fixture temporal, não mudança de contrato/produto. Fixar somente Date no navegador para 15/11/2026 antes de carregar o app, manter timers e todas as asserções de navegação, aviso, bloqueio e reabilitação; conferir explicitamente novembro/dezembro. Nenhuma mudança de lógica funcional, dados, dependências ou regras de segurança. Necessária contraprova no SHA resultante e conclusão do CI; não dispensar nenhum gate.

## Encerramento comprovado — 07/12/2026

PR #588 integrado por squash em `91186f1c3524f632d8ab9ad57ad71c1d13d89ae6`. HEAD homologado `8672755f` com 20/20 workflows aprovados, incluindo reexecução de sincronização e de ensaio de seis sessões [47712855117](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47712855117); 1.611 testes unitários aprovados. 7/7 workflows de push aprovados. [Monitoramento Production](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47749881454) confirmou manifesto publicado no domínio oficial; [Vercel READY](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/HrPGwXtuUfeTcJ7CaLj8eX1JDdo1). [Auditoria pós-merge](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47749881469): 0 críticas, 0 altas, 6 moderadas aceitas por alcance, 1 baixa. Risco residual Glob não resolvido; prazo da exceção preservado. Novo lote independente autorizado em 07/12, [checkpoint](2026-12-07-supabase-security-priorities.md). Não repetir lote encerrado.
