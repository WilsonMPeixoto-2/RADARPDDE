# Preview de usabilidade do RADAR PDDE — 08/12/2026

## Autorização e alcance

Após o estudo e a comparação com o SEIRIO, o proprietário autorizou: **“Vamos implementar todas as suas sugestões de uma vez em uma versão preview.”**

Esta entrega reúne U01–U09 e a aplicação proporcional da linguagem visual: hierarquia de superfícies, pares de cores por função, temas claro/escuro e verificação dos componentes reais. A autorização é para implementar e publicar Preview. Não inclui integração à main, publicação de Production, mudanças de dados institucionais nem desenvolvimento de funcionalidades do RADAR Intelligence.

Fonte das propostas: [estudo funcional e complemento SEIRIO](README.md). Este arquivo concentra o acompanhamento da implementação e as evidências da candidata; não cria uma segunda especificação funcional.

## Base e ambiente

- Main reconfirmada: `7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c`.
- Estudo preservado no PR #599: `d1419aeecd55ad8da64dcee6402506d5d0d115f1`.
- Branch da implementação: `feat/human-ux-preview-20261208`, derivada dessa documentação sobre a mesma base de código.
- Preview planejado pelo caminho Git/Vercel existente, habilitado somente para esta branch.
- Modo demonstrativo local e isolado; nenhum Supabase institucional será usado como fixture.

## Matriz de implementação

| Proposta | Entrega pretendida | Estado |
| --- | --- | --- |
| U01 | Filtros progressivos e cabeçalhos compactos, preservando contexto e acesso | Em implementação |
| U02 | Localizador de documento/despesa e programa no mês da escola | Em implementação |
| U03 | Sequência das escolas da lista de origem, com posição e retorno | Em implementação |
| U04 | Busca global independente do filtro local, com contexto dos resultados | Em implementação |
| U05 | Providência atual sem filtros equivalentes duplicados; indicador informativo | Em implementação |
| U06 | Tabelas com prioridade operacional e cadastro/contatos acessíveis | Em implementação |
| U07 | Linguagem precisa de antiguidade, ausência de registros e exportação | Em implementação |
| U08 | Histórico e nota levam ao registro atual exato quando resolvível | Em implementação |
| U09 | Indicadores compactos no celular com os mesmos recortes e alvos utilizáveis | Em implementação |
| Visual | Superfícies, textos, ações, foco e estados coerentes nos dois modos | Em implementação |

## Validação e continuidade

Serão usadas as jornadas e os contratos existentes, com regressões focadas nas mudanças de comportamento e inspeção visual das telas preenchidas em 1440×900, desktop mais restrito e celular. A comparação humana considera orientação, hierarquia, legibilidade, encontrabilidade e continuidade. Escritas demonstrativas permanecem no ambiente local isolado.

Resultados ainda não executados não são aprovação. A inspeção do agente não substitui o aceite do proprietário sobre o Preview. O SHA publicado, a URL, o manifesto, os testes e as limitações serão registrados aqui após verificação efetiva.

## Estado inicial

Implementação iniciada. Nenhum tema ou fluxo desta candidata foi publicado em Production. Próximo ato: compor as alterações U01–U09, validar as jornadas e publicar a branch de Preview.
