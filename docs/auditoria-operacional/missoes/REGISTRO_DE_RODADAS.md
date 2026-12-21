# Registro de rodadas da auditoria

## Continuidade entre contas em 20/12/2026

Para saber o que ainda depende de uma escola, [consulte o RADAR](../../radar-intelligence/CONSULTAR.md). Para verificar a cobertura, use o [índice de rodadas](../../radar-intelligence/rodadas.json). Este registro preserva cada data de corte.

| Referência | O que foi recuperado | Limite |
| --- | --- | --- |
| [Retificação das 38 unidades](../handoffs/2026-12-19-retificacao-tecnica-38.md) | Posições anterior e posterior, plano e decisões de julho a novembro. Dos 796 registros, 15 passaram de abertos a resolvidos. | Os seis extratos de outubro da 04.31.011 já integram essas 15 resoluções. |
| `rendimentos-jan-nov-2026-v2` | 25 escolas e 52 séries. Dos 572 meses, 84 já conferiam, 402 foram lançados e relidos e 86 ficaram sem comprovação. | Memória de 17/12. As 42 cópias relidas foram comparadas pelo SHA-256 e pelas células preenchidas. Sem nova varredura de pastas. |
| `2026-12-17-relatorio-conferencia-novembro-v3` | Relatório interno de 17/12. A consulta por escola identifica a página correspondente. As 25 fichas foram localizadas nas 27 páginas preservadas, com verificação da transcrição de cada página. | A posição daquele dia é histórica. A comunicação posterior ficou restrita a novembro. [Recuperar a ficha e a minuta](../../radar-intelligence/CONSULTAR.md#recuperar-a-ficha-do-relatório-e-a-minuta-de-novembro). |
| `2026-12-17-minutas-novembro-v4` | 24 minutas e 103 itens de novembro, com identificação do arquivo e do conteúdo. | A existência de uma minuta não comprova envio. Conferir as alterações posteriores. |
| `2026-12-20-triagem-novembro-01` | 39 revisões para comunicação, com controle do ID, versão e conteúdo. Cinco anotações internas, oito textos mistos e 26 pedidos sem programa estruturado. | A revisão textual não encerra uma ocorrência nem muda sua atribuição oficial. |
| `2026-12-20-continuidade-pdde-01` | Conferência das versões e vínculos de publicação. Os textos de sete ocorrências foram ajustados com autorização específica e permaneceram abertos. | [Integração #644](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/904d75c5a5187ada771e6d28984cae6de2502797). Foram conferidos os 24 arquivos e as 1.804 posições arquivadas às 02h52. |
| `2026-12-20-continuidade-pdde-02` | Inclusão do relatório no índice de 13 rodadas. Ao recuperar o relatório no banco, o controle identificou uma mudança e a conferência de vínculos apontou exatamente o ID ainda ausente da publicação. | Para verificar o fechamento, compare a revisão e o commit em `controle` com o [índice](../../radar-intelligence/rodadas.json). Uma mudança posterior pode exigir nova publicação. |
| `2026-12-20-continuidade-pdde-03` | [Consulta com comprovante e correção retroativa](../../radar-intelligence/CONSULTAR.md). [Implementação e testes #646](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/646). A comparação da 04.31.011 para outubro reproduziu a passagem de nove para três abertas, com seis resoluções desde o corte de 19/12 às 23h59min59s. | Intervenção de infraestrutura autorizada por Wilson. Não altera fichas nem envia comunicações. Confirmar o fechamento pelo ID, commit e revisão em `controle`. |
| `2026-12-20-continuidade-pdde-04` | [Conferência de finalidade, lote e arquivo](../../radar-intelligence/CONSULTAR.md#conferência-final-entre-contas). A validação recusou sete combinações incompatíveis e preservou o resultado ao inverter a ordem do lote. | Continuação da frente de consultas por agentes. Conferir a publicação e o marco no banco. A integração entre logins distintos depende dos acessos de cada conta. Sem alteração de fichas, permissões ou envio. |

A [decisão de continuidade](../DECISION_LOG.md#continuidade-das-consultas-em-20122026) foi registrada em 20/12 na conta de trabalho. A retificação dos sete textos ocorreu às 02h21 e 02h26, horário de Brasília. A releitura confirmou status e histórico preservados. O confronto das seis tabelas com os últimos eventos encontrou 7.137 registros atuais coincidentes. As saídas provisórias têm consulta própria. Os documentos originais e os resultados individuais continuam nos respectivos ambientes institucionais.

Use o [estado atual](../CURRENT_STAGE.md) para retomar sua missão e este registro para saber quem produziu cada análise. Uma rodada é o trabalho atribuído pelo proprietário a um executor em um programa, competência e conjunto de escolas. Os avanços por unidade e grupo ficam no checkpoint dessa rodada.

## Consolidação documental de 17/12/2026 · carteira Alzira

| Rodada no Supabase | Escopo | Resultado preservado | Continuidade |
| --- | --- | --- | --- |
| `2026-12-17-radar-pendencias-nov-alzira-13-02` | 13 unidades · novembro de 2026 · Básico e Qualidade (Educação Conectada) | 26 fichas e 69 registros abertos com texto integral no catálogo privado: 55 providências das unidades e 14 da CRE | [Passagem consolidada](../handoffs/2026-12-17-revisao-de-pendencias-novembro.md#consolidação-superveniente--17122026). Comparar os registros com a posição atual antes de reabrir análises. |

A consolidação preserva o recorte de novembro e não substitui a rodada anterior `2026-12-17-radar-pendencias-nov-revisao-01`, que contém o recorte parcial de outubro. A releitura da memória não equivale a nova conferência dos originais, resolução das pendências ou alteração de situação, responsável ou bonificação.

## Revisão documental de 17/12/2026

**ChatGPT Business** retomou as cinco primeiras creches por solicitação do proprietário. [Passagem, decisões e limites](../handoffs/2026-12-17-revisao-de-pendencias-novembro.md). Rodada `2026-12-17-radar-pendencias-nov-revisao-01` no Supabase. O corte reúne 30 pendências abertas de novembro e duas de outubro vinculadas a pagamentos de novembro. A revisão de texto já havia começado no RADAR. O relatório foi reconstruído e as pendências permanecem sujeitas a reanálise. A atribuição de uma nova rodada depende do pedido vigente.

## Rodadas encerradas

| Data de referência | Operação | Período analisado | Rodada no Supabase |
| --- | --- | --- | --- |
| 2026-12-03 | [Conferência de envios no Outlook](../relatorios/2026/2026-12-03-outlook-drive-radar.md) | Pendências de setembro a novembro de 2026 | `2026-12-03-outlook-pendencias-set-nov` |
| 2026-12-03 | [Conferência do Bloco 2 do PDDE Qualidade](../relatorios/2026/2026-12-03-outlook-drive-radar.md) | Exercício de 2026 | `2026-12-03-qualidade-bloco-2` |
| 2026-12-03 | [Posição histórica das pendências do RADAR](../relatorios/2026/2026-12-03-outlook-drive-radar.md) | Competências de 2026, 4ª CRE | `2026-12-03-radar-pendencias` |

Para consultar ou revisar uma rodada, valide a [data de corte, a versão da fonte e o recorte](../runbooks/OUTLOOK_DRIVE_E_MEMORIA.md#datas-e-versões). As rodadas posteriores podem tratar de uma nova data ou de uma revisão sobre o mesmo período.

### 20/12/2026 · E.M. Raul Pederneiras · Extratos de outubro

**Unidade 04.31.011 · Competência outubro de 2026.** Em 20/12/2026, às 00h14 (horário do Rio de Janeiro), seis pendências de extratos foram resolvidas. A conferência encontrou quatro PDFs na pasta compartilhada. As duas ações do PDDE Qualidade usam a mesma conta e os mesmos extratos.

| Programa ou ação | Documento | PDF conferido | Pendência |
| --- | --- | --- | --- |
| PDDE Básico | Extrato de conta corrente | `10-26 extrato b.pdf` | Resolvida |
| PDDE Básico | Extrato de investimento | `10 extrato inv básico.pdf` | Resolvida |
| PDDE Qualidade · Educação Conectada | Extrato de conta corrente | `10 extrato outubro 2026.pdf` | Resolvida |
| PDDE Qualidade · Educação Conectada | Extrato de investimento | `10 extrato inv qualidade.pdf` | Resolvida |
| PDDE Qualidade · Escola das Adolescências | Extrato de conta corrente | `10 extrato outubro 2026.pdf` | Resolvida |
| PDDE Qualidade · Escola das Adolescências | Extrato de investimento | `10 extrato inv qualidade.pdf` | Resolvida |

O histórico cronológico do prontuário no RADAR e a releitura dos registros no Supabase confirmaram as seis resoluções e a referência do PDF em cada ocorrência. A atualização se limitou às pendências dos extratos. No momento da conferência, os campos de análise técnica dos extratos exibiam “Incorreto” e os três registros da declaração BB Gestão Ágil de outubro estavam abertos.

**Atualização posterior** · Às 01h54 de 20/12, as três fichas técnicas passaram a indicar “Correto (Atrasado)” para os extratos. O [fechamento das 01h56](../handoffs/2026-12-19-retificacao-tecnica-38.md) preservou as seis resoluções. A descrição anterior documenta exclusivamente a posição das 00h14.

A publicação deste registro no repositório público foi autorizada pelo proprietário em 20/12/2026.

### 04/12/2026 · Correção do custeio recebido em 2026 no PROEC

Na conferência da planilha atualizada da SME, o proprietário autorizou preencher o custeio do PROEC em 13 demonstrativos de 2026 da 4ª CRE. Em cada arquivo, o valor foi lançado em `MemóriaQ!C38`, na linha *recebido no exercício*. O campo 09 conservou a fórmula `=MemóriaQ!C38` em `PROEC!D20`.

Depois do salvamento, os 13 arquivos foram baixados novamente do SharePoint. A célula da SME, a entrada da memória e o valor calculado do demonstrativo coincidiram nas 13 unidades. Seis lançamentos de R$ 2.500,00 e sete de R$ 3.000,00 somaram R$ 36.000,00. Os outros 195 campos de ação e categoria da conferência dessas escolas conservaram os valores anteriores. A correção sucede a conferência de 03/12 e usa a referência da SME atualizada em 04/12. As cinco divergências de outras ações identificadas antes da correção ficam fora deste fechamento.

A [revisão de memória e continuidade](../aprendizados/REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md) documenta a cobertura da reconferência, a prova pós-correção e o inventário do que pode ser consultado no Supabase e no acervo. O ID de documentação é `2026-12-04-qualidade-proec-correcao`. Na inspeção de 04/12, a reconferência completa e a releitura pós-correção ainda estavam fora do catálogo de rodadas do Supabase. Na releitura de 20/12, ambas já constavam no banco como `2026-12-04-qualidade-bloco-2-reconferencia` e `2026-12-04-qualidade-bloco-2-pos-correcao-proec`.

## Rodadas em execução

| Rodada | Escopo atribuído | Executor da análise | Natureza | Registro de trabalho |
| --- | --- | --- | --- | --- |
| `qualidade-2026-11-business-01` | PDDE Qualidade · novembro de 2026 · sequência da XXXI RA, em grupos de oito | ChatGPT Business | Conferência dos originais e registro da análise técnica | [Grupo 1](../handoffs/QUALIDADE_NOVEMBRO_2026_BUSINESS_2026-11-29.md) · [Grupo 2](../handoffs/QUALIDADE_NOVEMBRO_2026_GRUPO_2_BUSINESS_2026-11-29.md) · [Grupo 3](../handoffs/QUALIDADE_NOVEMBRO_2026_GRUPO_3_BUSINESS_2026-11-29.md) · [Grupo 4 e consolidação](../handoffs/QUALIDADE_NOVEMBRO_2026_GRUPO_4_BUSINESS_2026-11-29.md) · [Complemento fiscal](../handoffs/QUALIDADE_COMPLEMENTO_FISCAL_JANEIRO_AGOSTO_BUSINESS_2026-11-29.md) |
| `qualidade-2026-10-business-01` | PDDE Qualidade · outubro de 2026 · 27 unidades em seis grupos | ChatGPT Business | Análise operacional em sequência por escola | [Checkpoint de outubro](../../continuity/auditoria-pdde-qualidade-2026-10-por-unidade.md) |
| `qualidade-2026-09-plus-01` | PDDE Qualidade · setembro de 2026 · mesmas 27 unidades | ChatGPT pessoal (Plus) | Análise operacional e regularização da fila de setembro | [Checkpoint de setembro](../../continuity/auditoria-pdde-qualidade-2026-09.md) · [Última regularização](../handoffs/REGULARIZACAO_LANCAMENTOS_SETEMBRO_2026-11-28.md) |
| `basico-2026-11-plus-02` | PDDE Básico · novembro · posições 9–16 da XXXI RA | ChatGPT pessoal (Plus), segundo chat na abertura; primeiro chat na retomada expressamente autorizada | Conferência do acervo disponível concluída; três despesas novas, duas preservadas, 30 pendências e um vínculo patrimonial | [Fechamento grupo 2](../relatorios/BASICO_NOVEMBRO_2026_GRUPO_2_2026-11-29.md) |
| `basico-2026-11-plus-01` | PDDE Básico · novembro de 2026 · Grupo 1 (posições 1–8) | ChatGPT pessoal (Plus), primeiro chat | Primeira conferência documental concluída sobre o acervo disponível; oito avaliações e 24 pendências confirmadas | [Fechamento](../relatorios/BASICO_NOVEMBRO_2026_GRUPO_1_2026-11-29.md#fechamento-da-retomada--29112026-brasília) |
| `basico-2026-11-plus-03` | PDDE Básico · novembro de 2026 · posições 17–24 | ChatGPT pessoal (Plus), primeiro chat | Primeira conferência documental concluída sobre o acervo disponível; 13 despesas novas, uma preservada, 42 pendências abertas e quatro vínculos patrimoniais novos | [Fechamento](../relatorios/BASICO_NOVEMBRO_2026_GRUPO_3_2026-11-29.md) |
| `basico-2026-11-plus-04` | PDDE Básico · novembro · posição 25, CIEP Graciliano Ramos | ChatGPT pessoal (Plus), primeiro chat | Conferência disponível concluída; uma avaliação e três pendências; duas creches fora da atribuição | [Ficha e consolidação](../relatorios/BASICO_NOVEMBRO_2026_GRACILIANO_RAMOS_2026-11-29.md) |

Escopos confirmados pelo proprietário em 28 e 29/11/2026. A sequência numérica distingue rodadas do mesmo executor, programa e competência. Nas referências anteriores, atribua autoria somente quando ela estiver identificada na conversa ou na documentação da execução. Use **autoria não confirmada** quando a única indicação for a conta que publicou o commit.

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

| 28/11/2026, 22h26–22h42 | ChatGPT pessoal (Plus) | Setembro. Cinco análises fiscais anteriores concluídas; Cardeal Câmara: quatro vínculos, quatro análises fiscais, quatro pendências novas e patrimônio, confirmados por releitura. Sete movimentos em aberto. | [Registro da rodada](../relatorios/QUALIDADE_SETEMBRO_2026_RODADA_2026-11-28_2242.md) |

| 28/11/2026, até 23h01 | ChatGPT pessoal (Plus) | Setembro. República do Líbano: três vínculos, três análises fiscais, três pendências, três avaliações técnicas confirmadas. Quatro movimentos em aberto. | [Ficha individualizada](../relatorios/QUALIDADE_SETEMBRO_2026_REPUBLICA_LIBANO_2026-11-28.md) |

| 28/11/2026, 23h11–23h16 | ChatGPT pessoal (Plus) | Setembro: Andrade Neves, Eneyda e São João. Um vínculo correto, uma conferência patrimonial e uma observação atualizada, confirmados no RADAR. Três movimentos atuais abertos, um legado separado. | [Registro da rodada](../relatorios/QUALIDADE_SETEMBRO_2026_RODADA_2026-11-28_2316.md) |

| 29/11/2026, 00h09–00h22 | ChatGPT pessoal (Plus) | Setembro: complemento grupos 4–6; quatro despesas, duas novas saídas abertas, cinco pendências, um bem e nove avaliações confirmadas; cinco saídas abertas no total. | [Registro da rodada](../relatorios/QUALIDADE_SETEMBRO_2026_RODADA_2026-11-29_0022.md) |

| 29/11/2026, até 02h56 | ChatGPT pessoal (Plus) | Setembro: onze avaliações em sete escolas e uma pendência de assessoria confirmadas; oito avaliações remanescentes em cinco escolas. | [Registro da rodada](../relatorios/QUALIDADE_SETEMBRO_2026_RODADA_2026-11-29_0256.md) |

| 29/11/2026, manhã | ChatGPT pessoal (Plus), novo chat | Básico novembro, grupo 1: cinco demonstrativos, quatro extratos parciais, 36 pendências anteriores; nenhuma gravação operacional nesta passagem. | [Registro](../relatorios/BASICO_NOVEMBRO_2026_GRUPO_1_2026-11-29.md) |
| 29/11/2026, 14h49 | ChatGPT Business | Qualidade novembro, grupo 1. Conferidos os originais disponíveis das oito escolas. Verificada a persistência de 14 despesas, 11 novas pendências, seis observações patrimoniais e um saneamento anterior. | [Checkpoint](../handoffs/QUALIDADE_NOVEMBRO_2026_BUSINESS_2026-11-29.md) · [Word publicável](../relatorios/PDDE_Qualidade_Novembro_2026_Grupo_1_Resumo_Publicavel.docx) |
| 29/11/2026, 15h23 | ChatGPT Business | Qualidade novembro, grupo 2. Originais disponíveis das oito escolas conferidos. Confirmadas 13 despesas, 11 pendências abertas e quatro observações patrimoniais no RADAR. | [Checkpoint](../handoffs/QUALIDADE_NOVEMBRO_2026_GRUPO_2_BUSINESS_2026-11-29.md) · [Word publicável](../relatorios/PDDE_Qualidade_Novembro_2026_Grupo_2_Resumo_Publicavel.docx) |
| 29/11/2026, 16h50 | ChatGPT Business | Qualidade novembro, grupo 3. Conferidos os originais disponíveis de oito escolas. Confirmadas quatro despesas e quatro pendências de novembro, oito saídas anteriores identificadas e uma pendência anterior complementada. | [Checkpoint](../handoffs/QUALIDADE_NOVEMBRO_2026_GRUPO_3_BUSINESS_2026-11-29.md) · [Word publicável](../relatorios/PDDE_Qualidade_Novembro_2026_Grupo_3_Resumo_Publicavel.docx) |
| 29/11/2026, 17h22–17h25 | ChatGPT Business | Qualidade novembro. Originais disponíveis do grupo 4 conferidos; uma despesa e uma pendência de novembro, dois vínculos de setembro e duas pendências fiscais de origem confirmadas no RADAR. A posição das 27 escolas foi consolidada. | [Checkpoint do grupo 4](../handoffs/QUALIDADE_NOVEMBRO_2026_GRUPO_4_BUSINESS_2026-11-29.md) · [Word publicável](../relatorios/PDDE_Qualidade_Novembro_2026_Resumo_27_Escolas_Publicavel.docx) |
| 29/11/2026, 18h20–18h24 | ChatGPT Business | Complemento fiscal de janeiro a agosto. Oito análises e oito pendências ligadas às despesas existentes. | [Registro e retomada](../handoffs/QUALIDADE_COMPLEMENTO_FISCAL_JANEIRO_AGOSTO_BUSINESS_2026-11-29.md) |

| 29/11/2026, retomada após 17h24 | ChatGPT pessoal (Plus), primeiro chat | Básico novembro: escopo ampliado pelo proprietário às oito primeiras unidades. Oito demonstrativos, cinco extratos parciais e documentos de competências anteriores distinguidos; oito avaliações e 24 pendências gravadas e relidas. Nenhuma nova despesa comprovada. Bonificação preservada. Conferência do acervo disponível concluída, sem antecipar a conciliação financeira final. | [Fechamento individualizado](../relatorios/BASICO_NOVEMBRO_2026_GRUPO_1_2026-11-29.md#fechamento-da-retomada--29112026-brasília) |

| 29/11/2026, rodada iniciada após 18h54 | ChatGPT pessoal (Plus), primeiro chat | Básico novembro, posições 17–24: oito originais de demonstrativos e documentos pertinentes conferidos; 13 despesas novas, uma existente preservada, 42 pendências, quatro vínculos patrimoniais novos e releitura em produção. Bonificação preservada. | [Grupo 3](../relatorios/BASICO_NOVEMBRO_2026_GRUPO_3_2026-11-29.md) |

| 29/11/2026, retomada à noite | ChatGPT pessoal (Plus), primeiro chat | Transferência expressa do grupo 2 (segundo chat sem cota). Oito escolas conferidas; preservados dois registros anteriores, três despesas novas, cinco avaliações fiscais vinculadas, 30 pendências abertas, um bem; persistência relida, bonificação preservada. | [Grupo 2](../relatorios/BASICO_NOVEMBRO_2026_GRUPO_2_2026-11-29.md) |

| 29–30/11/2026, virada de dia | ChatGPT pessoal (Plus), primeiro chat | Graciliano Ramos conferido, três pendências mensais e uma avaliação gravadas e relidas; 25 unidades designadas concluídas. Proprietário excluiu as duas creches e solicitou memória do padrão de qualidade. | [Ficha](../relatorios/BASICO_NOVEMBRO_2026_GRACILIANO_RAMOS_2026-11-29.md) · [Aprendizado](../aprendizados/PADRAO_QUALIDADE_EXECUCAO_2026-11-29.md) |

## O que registrar a cada avanço

- Rodada, escopo efetivamente conferido e executor da análise. Quando outra conta gravar ou verificar, registre o executor de cada ato.
- Data da análise, data da gravação no RADAR e data da releitura, conforme disponíveis. Informe o fuso quando houver horário. Use a data do commit para localizar a publicação do relato.
- Evidências e resultado por escola, ação e despesa. Distinga inspeção de originais, conciliação, lançamento confirmado, verificação na interface, etapa pendente e ponto de retomada. Use a [matriz de cobertura](MATRIZ_MODELO.md).
- Versão ou link da ficha de trabalho com acesso confirmado. Publique neste repositório os detalhes aptos à divulgação.

Atualize o checkpoint da sua rodada. Trate os registros das outras rodadas como referências para verificar sobreposições. Um novo executor assume parte do escopo quando o proprietário o designar. Nesse caso, preserve o histórico do executor anterior e registre o alcance e a data da transferência no [estado atual](../CURRENT_STAGE.md).

## Segunda conferência

Quando o proprietário designar uma segunda conferência, abra uma rodada própria com seu executor, data, escopo e referência à rodada examinada. Confira os originais e a versão atual do RADAR. Registre as conclusões que confirmou, as divergências comprovadas e a cobertura desta passagem. Preserve os dois resultados datados e aplique correções cabíveis no registro existente, após verificar sua situação e o histórico. Use o estado de cada rodada para demonstrar se a missão recebeu duas conferências completas ou se a segunda passagem cobriu apenas parte do escopo.

Use os rótulos de conta, autoria e rodada na documentação do GitHub. Os textos de pendências, observações e análises no RADAR seguem a redação institucional habitual, clara, objetiva e sucinta.

## Controle de qualidade da memória e identidade da rodada — orientação do proprietário de 28/11/2026

**Escopo independente; conhecimento comum.** Antes de iniciar ou retomar, confirmar a conta executora, ID da rodada, programa, competência, universo e próximo ato da própria atribuição. Um commit, uma data mais recente ou a próxima escola de outra conta não altera o escopo autorizado. Na dúvida, seguir a última atribuição expressa da própria rodada. Se uma sessão não puder determinar sua identidade ou atribuição, não assumir a missão de outra conta por inferência. As frentes do Básico permanecem com checkpoints históricos, sem atribuição automática decorrente da revisão retrospectiva.

**Identidade documental mínima.** Em cada nova ficha, relatório, handoff ou avanço material no GitHub, indicar ID estável da rodada, conta executora (pessoal/Plus ou Business, não apenas nome comum do usuário GitHub), programa/competência, escolas/ações abrangidas, natureza da análise (documental inicial, complementação, releitura cadastral, revisão cruzada ou auditoria de memória), datas reais de análise, gravação, verificação e publicação quando conhecidas, com fuso de Brasília/ISO 8601. Distinguir o autor da análise de quem gravou, verificou ou publicou. Se um horário ou autor histórico não for comprovado, marcar desconhecido; não inferir pelo autor do commit. O ID, o nome e as datas identificam documentação, não alteram textos, autoria funcional, perfis, permissões ou fluxo institucional do RADAR.

**Revisão crítica antes de aproveitar conhecimento.** Ler o conteúdo e confrontar escopo, fatos, fontes, raciocínio, decisão do proprietário, situação atual no RADAR e limitações. Não basta inventariar arquivos, conferir data ou links. Classificar cada contribuição material como confirmada, útil com ressalva, superada, divergente ou não verificável, indicando motivo e fonte. Corrigir orientação vigente quando houver erro; preservar a evidência histórica e indicar a decisão que a supera. Não transformar exemplo específico em regra universal. Uma verificação de memória ou de persistência não constitui nova análise documental dos originais.

**Segunda conferência designada.** Abrir novo ID de rodada, mesmo que a conta já tenha trabalhado naquele programa/mês em outra ocasião; registrar ordinal da conferência da missão (1ª, 2ª etc.), ID(s) da rodada revista, escopo efetivamente revisto e natureza independente/dirigida. O contador de uma conta não é o ordinal da revisão da missão. Reservar checkpoint e fichas próprios para cada nova rodada; manter os das anteriores com versão/SHA de encerramento. Uma retomada da mesma missão pela mesma conta não é uma segunda conferência. Na revisão, registrar por escola/ação/despesa as conclusões confirmadas, alteradas, novas, não verificáveis e motivo/evidência; conferir lançamentos atuais antes de qualquer correção. Não criar pendência duplicada nem contar duas auditorias integrais a partir de uma revisão parcial.

**Publicação concorrente.** Ler HEAD atual e a atribuição antes de editar, modificar apenas a própria linha/rodada ou a orientação comum aprovada, preservar avanços da outra conta e revalidar commit/links. Não usar sobrescrita integral ou escolher checkpoint pelo arquivo mais recentemente modificado. Registrar evento no índice de rodadas e atualizar o ponto de retomada da própria missão. A tabela geral deve apontar para os checkpoints próprios, sem se tornar uma fila única.

## Verificação retrospectiva da frente Plus — 28/11/2026, após 21h57 (Brasília)

Natureza: auditoria de memória e persistência, **não segunda conferência documental**, sem mudança de atribuição e sem gravação escolar. Autor: ChatGPT pessoal (Plus). Consulta restrita aos 27 códigos do escopo aprovado: 612 eventos de 19/11 a 28/11 (Básico setembro 202; Qualidade setembro 225; Básico outubro 115; Qualidade outubro 70), mais 922 de 16 a 18/11. Os eventos incluem diferentes origens e não comprovam cobertura integral nem autoria exclusiva. A consulta preliminar por prefixo incluía escolas fora da lista; prevalece a contagem restrita. Confirmadas intervenções anteriores por nota/pendência em Ary Barroso, Alfredo Gomes, São João Batista, Odilon Braga, Armando Fajardo, Cardeal Câmara, República do Líbano e Andrade Neves. Os checkpoints do Básico registram providências que ainda precisam de reconciliação individual. Qualidade setembro: 58 avaliações, 40 despesas cadastradas, 5 análises fiscais Não analisado (Armando/Lafayette), 32 avaliações patrimoniais Não analisado, 11 saídas abertas (R$ 13.256,89) e 1 legado a identificar (Eneyda). Uma avaliação pendente não prova omissão de lançamento; verificar fonte. Qualidade outubro: quatro saídas já conciliadas documentalmente pela Business aguardam associação às despesas existentes; não duplicar. Esta observação não transfere outubro para Plus. A conferência de 21h56 pela Business é igualmente verificação cadastral, não nova rodada documental. Nenhuma segunda conferência foi designada ou concluída nesta etapa. 
Fontes: [checkpoint setembro](../../continuity/auditoria-pdde-qualidade-2026-09.md), [checkpoint outubro](../../continuity/auditoria-pdde-qualidade-2026-10-por-unidade.md), [Básico setembro](../../continuity/auditoria-pdde-basico-2026-09.md), [Básico outubro](../../continuity/auditoria-pdde-basico-2026-10.md), Supabase Production `audit_events`, `registered_invoices`, `verifications`, `pendencies`, `quality_provisional_movements`.
