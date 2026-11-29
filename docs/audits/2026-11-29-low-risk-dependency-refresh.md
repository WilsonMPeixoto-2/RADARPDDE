# Manutenção de dependências de baixo risco — 29/11/2026

**Estado final:** integrada, homologada e publicada em Production. O checkpoint candidato abaixo é histórico e foi superado pelas provas de encerramento.

**Autorização:** proprietário aprovou em chat a execução das atualizações seguras e de baixo risco identificadas na nova auditoria de 29/11. Frente independente de T0–T6 e auditoria institucional. Não reaproveitar PRs Dependabot antigos como evidência atual.

**Base de preparação:** `57a11251b99845fcba42a3cdd8ce63efabfb23d0`; base reconciliada para candidatura: `bf26ad0524cd5cceca6446d9b910ed739c51ec5a`. Os quatro commits intermediários alteraram exclusivamente documentação de auditoria operacional, preservada integralmente.

| Componente | Anterior | Candidata | Fonte primária |
| --- | --- | --- | --- |
| `@axe-core/playwright` | 4.14.0 | 4.14.1 | [npm](https://www.npmjs.com/package/@axe-core/playwright/v/4.14.1) |
| `@types/node` | 24.19.2 | 24.19.4 | [npm](https://www.npmjs.com/package/@types/node/v/24.19.4) |
| `msw` | 3.0.6 | 3.0.8 | [npm](https://www.npmjs.com/package/msw/v/3.0.8) |
| `dependency-cruiser` | 18.8.0 | 18.9.0 | [npm](https://www.npmjs.com/package/dependency-cruiser/v/18.9.0) |
| `stylelint` | 18.0.0 | 18.1.0 | [npm](https://www.npmjs.com/package/stylelint/v/18.1.0) |
| `stylelint-config-recommended` | 19.0.0 | 19.1.0 | [npm](https://www.npmjs.com/package/stylelint-config-recommended/v/19.1.0) |
| CodeQL init/analyze | 4.39.3 | 4.39.5 | [release](https://github.com/github/codeql-action/releases/tag/v4.39.5) |
| Dependency Review | 5.0.0 | 5.0.1 | [release](https://github.com/actions/dependency-review-action/releases/tag/v5.0.1) |

## Preparação e provas

- Sandbox local sem acesso direto ao registry npm; não gerar lockfile artificialmente.
- Workflow temporário isolado em `d27e5e2d59b008ec2c76507b539ec1ca8068d1df`, execução [46300310637](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46300310637), job `141463467290`: concluído com sucesso. Node 24.22.3 / npm 11.19.1. Geração por npm install --package-lock-only --ignore-scripts --save-dev --save-exact; npm ci; arquitetura, lint CSS, MSW, typecheck e política de segurança aprovados.
- Artefato [15326190000](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46300310637/artifacts/15326190000), auditoria [15325691945](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46300310637/artifacts/15325691945). Verificados localmente os hashes Git dos bytes originais do ZIP: package.json `6a604178b213e37de26219fc06562b667b8191ff`; package-lock.json `285450f73f27041a812e283e488840b25f489008`. A candidatura referencia exatamente esses blobs. Retirar o workflow temporário da árvore candidata; histórico e run continuam rastreáveis.
- CodeQL SHA `915412ff23e8b7659517e607487dbeae018f2934`, Dependency Review SHA `bbc44d14a204704ccc493733616cd1e93a0321ec`, conferidos nos respectivos commits de tag upstream. Preservar configurações, permissões e gates.
- Reconciliar versões esperadas no teste de contrato de tooling e no tracker. Nenhuma alteração de regra CSS, lint, arquitetura ou política de segurança; nenhuma exceção nova.

## Próximo ato e limites

Abrir PR sobre main, validar todos os gates disparados sobre o HEAD candidato, revisar alterações transitivas e resultados de npm audit/Dependency Review/CodeQL. Registrar falhas, skips e reexecuções sem reinterpretá-los como aprovação. Integrar somente com evidências suficientes; conferir SHA da main e publicação Vercel separadamente. Reverter exclusivamente o merge de manutenção se houver regressão. Não alterar SDK/CLI Supabase, Node major, demais candidatas moderadas, configuração Vercel, migrações, Auth/RLS ou registros institucionais. Nenhum teste contra dados reais. 

## Encerramento comprovado

- Autorização expressa do proprietário: integrar a produção quando pronto.
- [PR #582](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/582), candidata `84f153658262711a6f00699069ddeff1f2fa2592`, base `03ee6532249e93858cc1cb9d4fd5dc0dbc92c8b5`: **20/20 workflows aprovados na primeira tentativa**, inclusive E2E desktop, comparação de seis sessões concorrentes, CodeQL JS/TS e Actions, Dependency Review nativo (fallback não aplicável), homologação integral e Supabase readiness. [Saúde das dependências](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46305359001): npm audit sem vulnerabilidades, assinaturas e Knip aprovados.
- Merge squash `1a66c7b930bd6eb3ce6491ec45101f9a3b672b23` em 29/11/2026 às 20:32:59 UTC. [Vercel status success](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/2g1r2mLMFGnVz6R1GD7yySjAiCGx). **7/7 workflows pós-merge aprovados**, todos na primeira tentativa: [RADAR](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46307131631), [visual](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46307131617), [Supabase readiness](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46307131567), [CodeQL](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46307131644), [dependências](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46307131591), [Lighthouse](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46307131647), [monitoramento Production](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/46307131546) — site, assets, bloqueio anônimo e Edge Functions aprovados.
- Conferência pública posterior: [manifesto Production](https://radarpdde-fix.vercel.app/radar-build-manifest.json) retornou SHA `82a4a3b1734f32a371636420a18fad88eda9f169`, Vercel e runtime `production`, `dataMode=supabase-production`, `supabaseRepositoryEnabled=true`, `productionActivationApproved=true` e cinco flags de correções/histórico `true`. [Vercel success do SHA conferido](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/9yR4uQG42fSnneFnCnbk5r49S6KE). Os cinco commits entre merge e manifesto alteram exclusivamente documentação de auditoria operacional. Blobs de package.json e package-lock.json idênticos à candidata homologada; SDK 2.119.0 e CLI 3.2.0 preservados. Nenhuma mutação de dados institucionais, migration ou configuração de Production foi realizada nesta manutenção.
- O fechamento documental subsequente não muda código nem dependências; se disparar outro deploy, não constitui nova release funcional. Revalidar manifesto quando necessário. **Lote encerrado; nenhuma próxima ação autorizada sobre dependências moderadas ou Supabase.** Se ocorrer regressão, analisar evidência e reverter seletivamente o merge #582 sem apagar commits institucionais posteriores.
