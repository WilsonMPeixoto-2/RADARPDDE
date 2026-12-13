# Auditoria operacional do RADAR PDDE

Esta é a entrada para a conferência de prestações de contas e os lançamentos institucionais no RADAR PDDE 2.0. A equipe pode retomar trabalhos de contas e chats diferentes a partir dos mesmos arquivos na `main`.

**Radar Intelligence** é o nome dado pelo proprietário à evolução desse trabalho: análises cruzadas, memória versionada, aprendizado entre agentes e consultas que aproveitam o que já foi conferido. O [mapa de fontes e preparação do ambiente](../radar-intelligence/README.md) ajuda a recuperar esse acervo e suas dependências. Para executar a missão, continuam valendo o roteiro abaixo, as decisões aplicáveis e a autorização própria da rodada.

**Para consultas gerenciais no ChatGPT (sem nova auditoria ou lançamentos):** seguir o [procedimento de inteligência analítica imediata](runbooks/CONSULTAS_ANALITICAS.md). Essa frente é independente da entrega de funcionalidades no site. Consulte primeiro fontes atualizadas e memória autorizada; devolva a informação, análise, visualização ou relatório pedido, sem reabrir missões concluídas.

**Cobranças e comunicação com as escolas.** Toda solicitação documental precisa de exigência previamente estabelecida e aplicável à unidade e à etapa. Nesta etapa, o comprovante de encaminhamento dos documentos de inventário está dispensado. Consulte a [decisão vigente](DECISION_LOG.md#cobrança-documental-e-redação-para-as-escolas) e o [roteiro de revisão e redação](aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md).

**Antes de repetir uma tentativa**, procure o sintoma nos [aprendizados por problema](#encontrar-uma-solução-pelo-problema) ou na [busca local dos procedimentos](../radar-intelligence/README.md#recuperar-um-aprendizado). Registre a solução verificada e seus limites na passagem da própria rodada.

## Roteiro de leitura e aplicação

**Ao iniciar ou retomar uma missão**, percorra as etapas 1 e 2 antes do próximo ato. A atribuição da rodada e o tipo de trabalho determinam a leitura, inclusive quando o caso parecer familiar.

1. **Localize sua missão.** Abra o [estado atual](CURRENT_STAGE.md), siga o checkpoint ali indicado e confronte a última intervenção com o [registro de rodadas](missoes/REGISTRO_DE_RODADAS.md). Identifique conta executora, programa, competência, escolas, autorização e próximo ato. Confira se o [handoff](handoffs/README.md) da própria rodada trouxe uma retificação posterior.
2. **Recupere os critérios.** Leia o [Prompt Mestre](PROMPT_MESTRE.md), as [decisões do proprietário](DECISION_LOG.md) e a [metodologia por escola](METODOLOGIA.md). Para a etapa em curso, leia os capítulos correspondentes do [protocolo integral](PROMPT_MESTRE_INTEGRAL.md) e os [aprendizados](aprendizados/README.md) pertinentes, incluindo o [padrão de qualidade de execução de novembro](aprendizados/PADRAO_QUALIDADE_EXECUCAO_2026-11-29.md), registrado a pedido do proprietário. Aplique a decisão vigente quando um relato histórico trouxer orientação superada.
3. **Traduza a análise para o RADAR.** Antes de lançar ou diagnosticar falha, confronte os originais com o registro atual e seu histórico. Use o [modelo do sistema](../reference/SYSTEM_CANONICAL_MODEL.md), a [matriz de operações](../reference/FUNCTIONAL_CONTRACT_MATRIX.md) e o [procedimento do RADAR](runbooks/RADAR.md) para determinar qual registro corresponde ao fato e o efeito esperado. Para revisar outro agente, reconstrua também o que estava documentado na data do lançamento original. A data da gravação só comprova quando o registro foi criado.
4. **Confira o resultado e deixe a retomada.** Após uma operação, releia o registro, seus vínculos e a projeção pertinente. Registre na ficha ou no checkpoint já utilizado a evidência, o critério aplicado, a providência, o resultado observado e o que permanece em aberto. Atualize o [relatório da rodada](relatorios/README.md) e siga o [guia de passagem](handoffs/README.md).

**Como aplicar a leitura.** Para um débito do Qualidade, os capítulos 9 a 12 orientam a confrontar extrato, demonstrativo, comprovante e documento fiscal. A [decisão sobre despesa a identificar](DECISION_LOG.md#despesa-a-identificar) permite distinguir o débito sem elementos de identificação da despesa conhecida que aguarda classificação da ação. A conclusão dessa conferência determina se cabe abrir o provisório. Se o achado envolver bem permanente, o capítulo 17 e o registro patrimonial passam a integrar a análise.

| Referência | Conteúdo |
| --- | --- |
| [Missões](missoes/README.md) | Checkpoints vigentes, por programa e competência |
| [Registro de rodadas](missoes/REGISTRO_DE_RODADAS.md) | Autoria, datas, análises iniciais e revisões posteriores |
| [Relatórios](relatorios/README.md) | Arquivos Word e cobertura de cada versão |
| [Aprendizados](aprendizados/README.md) | Casos reais que orientam verificações futuras |
| [Procedimentos técnicos](runbooks/README.md) | Acesso aos originais, recuperação de arquivos e verificação de gravações |

O RADAR contém os registros oficiais do trabalho. O SharePoint institucional conserva os originais. O Word reúne evidências, cobertura e continuidade. Neste GitHub, a equipe compartilha a metodologia, os checkpoints e versões publicáveis dos relatórios.

## Encontrar uma solução pelo problema

Ao retomar, localize primeiro a [rodada e as versões observadas](missoes/REGISTRO_DE_RODADAS.md). Consulte as [decisões vigentes](DECISION_LOG.md) e o [protocolo integral](PROMPT_MESTRE_INTEGRAL.md). Os exemplos de novembro e dezembro de 2026 registram como investigar. Confirme o caso atual antes de aplicar uma solução.

| Dificuldade | Caminho que funcionou e limite |
| --- | --- |
| Acesso ao Drive, caminhos das pastas ou prévia em branco | Confirme a conta Rioeduca. Abra PDDE 2026 e role a lista até o código completo da escola. Confira a área compartilhada e a interna. Se a prévia falhar, procure o PDF no visualizador nativo. O [guia do SharePoint](runbooks/SHAREPOINT.md) trata do visualizador e da cópia íntegra. A [memória de origem](../continuity/metodologia-auditoria-documental-radar-pdde.md) registra variações nos nomes das pastas. Falha de acesso não demonstra falta da escola. |
| Inventário de PDFs já realizado | Procure a matriz privada do Básico de outubro de 2026, com inventário de PDFs na aba 17, planilhas e fórmulas na 18, documentos comuns na 19 e limites nas abas 12 e 13. Confira disponibilidade, caminho, versão e hash antes de aproveitar a leitura. Guarde cada localização mesmo quando o conteúdo se repete. A [trilha de outubro](../continuity/auditoria-pdde-basico-2026-10.md) aponta o registro de trabalho restrito. |
| Documentos mal escaneados, com baixa legibilidade ou visibilidade ruim | Examine a [imagem do original](runbooks/SHAREPOINT.md#verifique-o-conteúdo) ampliada. Use o OCR como apoio. Se o carimbo continuar ilegível, registre página, limite e o que falta confirmar. O silêncio do OCR não prova ausência. |
| “Confere com o original”, atesto ou carimbo pouco legível | A conferência visual de outubro encontrou o carimbo na primeira página e o atesto em outra. Examine frente, verso, anexos e anotações além do OCR. Registre página e legibilidade. Distinga conferência da cópia, recebimento do objeto, quitação e validação fiscal no portal. Consulte o capítulo 12 do protocolo integral e os [casos de conferência](aprendizados/README.md). |
| Erros recorrentes nas prestações de contas | Ao pesquisar “erros dos diretores”, confira primeiro se houve falha de acesso, leitura ou referência. Os [casos reais](aprendizados/README.md) ajudam a detectar pagamentos distintos de mesmo valor, recomposições e notas mistas. Use esses exemplos para orientar a conferência, sem presumir autoria ou frequência. |
| Análises cruzadas de pagamento sem identificação ou ação incerta | Concilie conta, extrato, demonstrativo, comprovante e documento fiscal. [Diferencie despesa a identificar de dúvida sobre a ação](runbooks/RADAR.md). Nos capítulos 9 a 17, verifique pesquisas, retenções, Assessoria, BB Gestão Ágil e bens conforme o caso. |
| Planilha intacta e conclusão diferente | A referência externa pode ter mudado. [Reavalie as dependências](aprendizados/REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md) antes de manter a conclusão. Confira fórmulas, células de origem, valores armazenados e abas ocultas. |
| Falha de sessão ou troca por limite de cota | Releia a versão e os vínculos antes de repetir gravações. A [retomada do grupo 2](relatorios/BASICO_NOVEMBRO_2026_GRUPO_2_2026-11-29.md) preservou o ID e os lançamentos do primeiro executor. Consulte a [passagem entre agentes](handoffs/README.md). |
| Como recuperar os e-mails das escolas | Parta do código completo e confira o endereço no diretório do [Outlook institucional](runbooks/OUTLOOK_DRIVE_E_MEMORIA.md#outlook-institucional-e-comunicações-por-lote) ou em correspondência verificada. Resolva divergências entre cadastro e histórico antes de enviar. |
| O texto ainda cobra algo já atendido ou o envio parece ter falhado | [Revise cada providência](aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md) e confira o código da escola e o destinatário institucional. Consulte [Itens Enviados e Rascunhos](runbooks/OUTLOOK_DRIVE_E_MEMORIA.md) antes de repetir qualquer envio autorizado. O [fechamento de 03/12](relatorios/2026/2026-12-03-outlook-drive-radar.md) distingue envio anterior, envio da rodada e minuta. |

## Como registrar um aprendizado

Para que a memória coletiva seja pesquisável, registre o obstáculo nas palavras usadas pelo operador, a data e a rodada, o que falhou, a solução comprovada ou hipótese, a evidência de verificação e quando o método deixa de valer. Atualize o procedimento existente e inclua aqui o caminho para encontrá-lo. Preserve o histórico se uma orientação mudar. Mantenha dados individualizados no ambiente autorizado. Confira se a próxima busca encontra a fonte pelo problema observado.

## Referências integrais e cobertura

- [Protocolo integral v2.2](PROMPT_MESTRE_INTEGRAL.md) — 29 capítulos, edição publicável reconciliada; o resumo é a entrada rápida.
- [Escopo de referência](missoes/ESCOPO_XXXI_RA.md) e [modelo de matriz](missoes/MATRIZ_MODELO.md).
- [Caderno de aprendizado](aprendizados/CADERNO_2026-11-28.md) — registro histórico complementar, não diretriz concorrente.

Consultar as decisões de armazenamento e individualização em [DECISION_LOG.md](DECISION_LOG.md).
