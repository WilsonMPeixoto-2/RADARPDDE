# Registro de rodadas da auditoria

Use o [estado atual](../CURRENT_STAGE.md) para retomar sua missão e este registro para saber quem produziu cada análise. Uma rodada é o trabalho atribuído pelo proprietário a um executor em um programa, competência e conjunto de escolas. Os avanços por unidade e grupo ficam no checkpoint dessa rodada.

## Rodadas em execução

| Rodada | Escopo atribuído | Executor da análise | Natureza | Registro de trabalho |
| --- | --- | --- | --- | --- |
| `qualidade-2026-10-business-01` | PDDE Qualidade · outubro de 2026 · 27 unidades em seis grupos | ChatGPT Business | Análise operacional em sequência por escola | [Checkpoint de outubro](../../continuity/auditoria-pdde-qualidade-2026-10-por-unidade.md) |
| `qualidade-2026-09-plus-01` | PDDE Qualidade · setembro de 2026 · mesmas 27 unidades | ChatGPT pessoal (Plus) | Análise operacional e regularização da fila de setembro | [Checkpoint de setembro](../../continuity/auditoria-pdde-qualidade-2026-09.md) · [Última regularização](../handoffs/REGULARIZACAO_LANCAMENTOS_SETEMBRO_2026-11-28.md) |

Escopos confirmados pelo proprietário em 28/11/2026. A sequência numérica distingue rodadas do mesmo executor, programa e competência. Nas referências anteriores, atribua autoria somente quando ela estiver identificada na conversa ou na documentação da execução. Use **autoria não confirmada** quando a única indicação for a conta que publicou o commit.

## Sequência documentada

Horários de Brasília. O horário de cada linha é o do ato descrito. O commit registra a publicação da memória.

| Data e hora | Executor | O que aconteceu | Evidência |
| --- | --- | --- | --- |
| 28/11/2026, 17h18 | ChatGPT Business | Outubro. Posição da rodada com 23 fichas e 10 escolas com análise concluída. | [Resumo Word da rodada](../relatorios/PDDE_Qualidade_Outubro_2026_Resumo_Publicavel.docx) |
| 28/11/2026, até 17h40 | ChatGPT Business | Outubro. Originais disponíveis da Andrade Neves conferidos. Uma pendência aberta, três atualizadas e dados de uma despesa corrigidos. As gravações foram relidas. | [Checkpoint de outubro](../../continuity/auditoria-pdde-qualidade-2026-10-por-unidade.md) |
| 28/11/2026, 19h07–19h15 | ChatGPT pessoal (Plus) | Setembro. Intervenções patrimoniais de Armando Fajardo e Lafayette confirmadas. | [Registro da rodada](../relatorios/QUALIDADE_SETEMBRO_2026_RODADA_2026-11-28_1915.md) |
| 28/11/2026, 20h53 | ChatGPT pessoal (Plus) | Setembro. Conferência de Joseph Bloch com recomposição de encargos comprovada e intervenção patrimonial confirmada. | [Registro de Joseph Bloch](../relatorios/QUALIDADE_SETEMBRO_2026_JOSEPH_BLOCH_2026-11-28.md) |
| 28/11/2026, após 21h05 | ChatGPT pessoal (Plus) | Setembro. Registrada a fila de dez movimentos e verificadas as observações relativas à Lafayette. | [Passagem da fila de setembro](../handoffs/REGULARIZACAO_LANCAMENTOS_SETEMBRO_2026-11-28.md) |
| 28/11/2026, até 21h49 | ChatGPT pessoal (Plus) | Setembro. Nove vínculos gravados e confirmados. Um movimento segue em aberto por falta de comprovação fiscal. Há cinco documentos vinculados com análise fiscal pendente. | [Regularização executada](../handoffs/REGULARIZACAO_LANCAMENTOS_SETEMBRO_2026-11-28.md#regularização-executada--28112026-brasília-sessão-autenticada-recuperada) |
| 28/11/2026, 21h56 | ChatGPT Business | Verificação da memória. A consulta confirmou os vínculos de setembro e as alterações da Andrade em outubro. A inspeção foi cadastral, em apoio à organização do GitHub. | Consulta de leitura ao Supabase e confronto com os dois checkpoints. |

## O que registrar a cada avanço

- Rodada, escopo efetivamente conferido e executor da análise. Quando outra conta gravar ou verificar, registre o executor de cada ato.
- Data da análise, data da gravação no RADAR e data da releitura, conforme disponíveis. Informe o fuso quando houver horário. Use a data do commit para localizar a publicação do relato.
- Evidências e resultado por escola, ação e despesa. Distinga inspeção de originais, conciliação, lançamento confirmado, verificação na interface, etapa pendente e ponto de retomada. Use a [matriz de cobertura](MATRIZ_MODELO.md).
- Versão ou link da ficha de trabalho com acesso confirmado. Publique neste repositório os detalhes aptos à divulgação.

Atualize o checkpoint da sua rodada. Trate os registros das outras rodadas como referências para verificar sobreposições. Um novo executor assume parte do escopo quando o proprietário o designar. Nesse caso, preserve o histórico do executor anterior e registre o alcance e a data da transferência no [estado atual](../CURRENT_STAGE.md).

## Segunda conferência

Quando o proprietário designar uma segunda conferência, abra uma rodada própria com seu executor, data, escopo e referência à rodada examinada. Confira os originais e a versão atual do RADAR. Registre as conclusões que confirmou, as divergências comprovadas e a cobertura desta passagem. Preserve os dois resultados datados e aplique correções cabíveis no registro existente, após verificar sua situação e o histórico. Use o estado de cada rodada para demonstrar se a missão recebeu duas conferências completas ou se a segunda passagem cobriu apenas parte do escopo.

Use os rótulos de conta, autoria e rodada na documentação do GitHub. Os textos de pendências, observações e análises no RADAR seguem a redação institucional habitual, clara, objetiva e sucinta.
