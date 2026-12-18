# Paleta institucional: ponto de retomada da release

**Responsável pela extração:** Manus, a pedido de Wilson em 09/12/2026. **Escopo:** preferências de aparência da interface autenticada. Este documento registra a candidata; não é comprovante de publicação. O histórico do PR e o manifesto servido em Production são a fonte para o estado da implantação.

| Referência | Revisão |
|---|---|
| Base `main` na abertura | `7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c` (PR #598) |
| Origem do motor e do painel | PR #600, `9384e478435941e5c34c538287a29604bd8cd87f` |
| Branch de continuidade | `release/paleta-institucional-20261209` |

## O que retomar

O PR #600 contém outras mudanças de produto: mantê-lo independente. Esta candidata extrai o motor OKLCH e o painel de preferências, adapta os estilos às telas da `main` e monta o botão «Personalizar aparência» junto ao alternador claro/escuro. Os seis acentos, os tons de superfície, o tamanho de texto e o espaçamento são preferências locais do navegador. Não há escrita de preferências no servidor. Nenhuma operação de busca, cadastro, bonificação, pendência, carteira ou autorização foi transplantada.

O botão «Consolidar bonificação» deve seguir o par dinâmico fundo/texto, inclusive em modo escuro. O contorno do campo de busca deve ser distinguível sem depender de foco. Estado de alerta não deve mudar de significado quando o usuário muda de roxo. A classe de aplicação só é instalada no workspace autenticado; a configuração local para ensaios de acesso deve apontar para o Supabase **descartável** do projeto.

## Validação e publicação

1. Conferir os últimos commits desta branch e o estado do PR antes de reiniciar. Usar Node 24 e `npm ci` conforme o lockfile. Executar `npm run check`, `npm run lint:css`, `npm run test:unit` e o build Vercel de teste. O teste `tests/unit/radar-color-system.test.js` percorre a matriz de cores. Comparar também as cores computadas pelo Chromium nas superfícies reais.
2. Conferir no CI o login descartável, a regressão visual, a validação integral e o Lighthouse. Na **origem #600**, duas execuções haviam excedido por poucos milissegundos o teto de LCP do dashboard (3.500 ms). O resultado da origem não deve ser atribuído a esta candidata. Não elevar o teto de aceitação.
3. Com os gates aprovados, integrar **esta** branch à `main`, sem `--admin`. Confirmar o deployment `production` do projeto Vercel e conferir `radar-build-manifest.json` no endereço estável. Não promover Preview com backend local e não executar ações operacionais de escrita como teste.
4. Se o trabalho parar antes da publicação, informar o SHA remoto, o PR e precisamente o gate pendente. Não aplicar SQL nem alterar o banco institucional. Em caso de regressão após publicação, reverter somente a integração desta release.
