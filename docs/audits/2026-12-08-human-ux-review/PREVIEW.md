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
| U01 | Filtros progressivos e cabeçalhos compactos, preservando contexto e acesso | Implementada; validação navegada pendente |
| U02 | Localizador de documento/despesa e programa no mês da escola | Implementada; validação navegada pendente |
| U03 | Sequência das escolas da lista de origem, com posição e retorno | Implementada; validação navegada pendente |
| U04 | Busca global independente do filtro local, com contexto dos resultados | Implementada; validação navegada pendente |
| U05 | Providência atual sem filtros equivalentes duplicados; indicador informativo | Implementada; validação navegada pendente |
| U06 | Tabelas com prioridade operacional e cadastro/contatos acessíveis | Implementada; validação navegada pendente |
| U07 | Linguagem precisa de antiguidade, ausência de registros e exportação | Implementada; validação navegada pendente |
| U08 | Histórico e nota levam ao registro atual exato quando resolvível | Implementada; validação navegada pendente |
| U09 | Indicadores compactos no celular com os mesmos recortes e alvos utilizáveis | Implementada; validação navegada pendente |
| Visual | Superfícies, textos, ações, foco e estados coerentes nos dois modos | Implementada; validação navegada pendente |

## Validação e continuidade

Serão usadas as jornadas e os contratos existentes, com regressões focadas nas mudanças de comportamento e inspeção visual das telas preenchidas em 1440×900, desktop mais restrito e celular. A comparação humana considera orientação, hierarquia, legibilidade, encontrabilidade e continuidade. Escritas demonstrativas permanecem no ambiente local isolado.

Resultados ainda não executados não são aprovação. A inspeção do agente não substitui o aceite do proprietário sobre o Preview. O SHA publicado, a URL, o manifesto, os testes e as limitações serão registrados aqui após verificação efetiva.

## Primeiro candidato composto

U01–U09 estão implementadas na branch, junto aos papéis visuais compartilhados. A identidade roxa permanece; a mistura perceptual usa o recurso nativo CSS OKLCH, sem nova dependência ou cópia do motor do SEIRIO. A paleta escura é compartilhada também em 4K, substituindo o override quase preto específico daquela largura. A versão demonstrativa usa oito escolas inteiramente fictícias, três programas e vínculos documentais/patrimoniais explícitos; a inicialização preserva alterações no reload e não roda em Production/Supabase.

A primeira execução unitária integral aprovou 1.661 de 1.662 testes. A única falha exigia o rótulo antigo “Editar Dados”; o contrato foi reconciliado com “Editar cadastro” e sua suíte focada aprovou 5/5. As regressões de navegação aprovaram 29/29 e as de timeline 12/12. O demo e os contratos Preview aprovaram 26/26. Esses conjuntos podem se sobrepor e não devem ser somados como uma bateria única.

Sintaxe, CSS, lint E2E e continuidade passaram no conjunto local. Um aviso adicional de segurança na montagem das opções foi corrigido com APIs DOM; o teto de 42 avisos foi preservado. A revisão por agentes identificou e corrigiu também a representação de uma pendência ativa sem data de referência.

O Chromium local está ausente; a instalação pela CDN falhou com HTTP 403. Tentativas abortadas antes do lançamento não são resultados do produto. Os workflows existentes executarão os E2E completos, incluindo os novos testes; seus artifacts preservam capturas e traces. O navegador do Preview será usado para inspeção humana. Goldens e limites de contraste/overflow permanecem estritos; as imagens alteradas intencionalmente só serão atualizadas após inspeção.

Nenhuma mudança desta candidata foi publicada em Production. Próximo ato: publicar a branch autorizada, confirmar isolamento/SHA e revisar a experiência no Preview.
