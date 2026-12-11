# Continuidade V4 — 10/12/2026

O proprietário não aprovou a estética V3: a mudança era concentrada em botões e sidebar, faltava diálogo com outros elementos e a tela piscava/travava ao selecionar cores. A barra de temperatura foi aprovada. A base do Codex f4474814 permanece intocada. Correção técnica separada no [PR #608](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/608), 5a51556d; [prova de desempenho](PERFORMANCE_V4.md).

## Composições em avaliação
- Fiel à V3: padrão reversível, mantém a referência, salvo a proteção do verde Excel.
- Integrada: harmoniza fundos, cartões, campos, cabeçalhos, tabelas e seções estruturais com diferentes offsets de matiz, luminância e croma; coordena texto principal e secundário.
- Expressiva: intensifica os mesmos papéis (1,7× nos parâmetros de superfície), sem saturar todos os elementos de uma cor. Os parâmetros são propostas experimentais; não constituem escolha estética final.
- Preservação de acentos, estados semânticos, marca Excel, gradientes/alfa, geometria e conteúdo. O modelo só transforma papéis estruturais explicitamente mapeados e literais elegíveis. Não é auditoria cromática integral; CSS inline, cores e seletores não inventariados continuam limites. As alternativas calculam contraste sobre pares de referência; não garantem conformidade WCAG em todas as sobreposições, gradientes e estados.
- Painel V3 preservado, acrescentada comparação após a barra. Backdrop experimental mais transparente e sem blur para enxergar a composição e evitar custo de desfoque. Preferências locais e reset explícito para Fiel; caminho anterior disponível se a camada estável não puder ser inicializada.
- Motor e gamut sRGB V3 mantidos. P3, APCA e nova implementação de gamut não foram instalados nesta correção.

## Provas e limitações
RED: a camada anterior não modificava fundos em resposta à preferência de composição. GREEN: 4 testes novos da camada/composição e 2 testes V3 intactos (6/6 local, Node 22). A matriz matemática cobre 9 acentos × 2 composições × 3 posições do slider × 2 modos × 5 papéis de superfície, 1.080 comparações de texto principal/secundário contra fundos sólidos de referência com mínimo 4,5:1; não confundir com contraste da página inteira. Teste E2E adicional no artefato real compara os três estilos, caixas, acento, escritas de origem e reset, ainda não executado localmente. Acesso ao clone bloqueado por DNS e navegação do browser local por política; testes completos dependem da CI. O benchmark da fixture não comprova fluidez no equipamento do proprietário. Não realizar merge, promoção, acesso a banco institucional, nem modificar outros PRs. Revalidar SHA/alias do Preview e obter aceite humano de composição.
