# Manutenção de dependências de baixo risco — 29/11/2026

**Estado:** candidata para homologação remota; não integrada nem publicada neste checkpoint.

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
