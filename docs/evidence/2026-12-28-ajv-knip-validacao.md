# Manutenção independente — Ajv e Knip (28/12/2026)

Base verificada: `0801d15d0e6750e2f790a57fe7582a29923083d5` (main).
Patch preparado no estudo Atlas, aplicado e validado em checkout separado:
Ajv 8.20.0 → 8.21.0; Knip 6.58.0 → 6.59.0;
fast-deep-equal transitivo 3.1.3 → 3.1.5.
O estudo visual permanece na branch de documentação,
`docs/radar-atlas-identidade-20261228`; não entra nesta manutenção.

## Provas locais

Node 26.15.1, npm 11.21.3; instalação limpa por `npm ci --ignore-scripts --no-audit --no-fund`.
- `npm run build:ajv` duas vezes e comparação byte a byte com o patch: idênticos.
  SHA256 de vendor/ajv.js: `f6225e5c2223b46ed4aef707b66005db58b8d2cd7db266c6df137b2ada3c2ce8`.
- `npm run test:readiness` exit 0, incluindo 1.718 testes unitários e 8 de integração sem falhas,
  checks de continuidade, arquitetura, matriz, referências, lint, Excel, alinhamento Supabase,
  artefatos gerados, tipos e auditoria funcional estrutural.
- `npm run analyze:unused` Knip 6.59.0: exit 0.
- `npm ls --all` exit 0; `npm audit --json`: zero vulnerabilidades conhecidas;
  `npm outdated --json`: objeto vazio.
- Rótulo do esbuild no resumo da esteira corrigido de 0.28.1 para 0.28.2
  (versão efetivamente fixada e instalada); sem mudança nos gates.
- `git diff --check` sem erros.

Não houve alteração de regras financeiras, layout, dados reais, migrations ou produção.
Ainda é necessária a CI integral da branch candidata e, posteriormente, aprovação
para a integração/publicação. Nenhuma validação local substitui a CI ou comprova deploy.
