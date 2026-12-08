# RADAR Intelligence — conceito, propósito e evolução

**Origem:** consolidação conceitual apresentada pelo proprietário na conversa de 07/12/2026, horário de Brasília, em complemento à explicação do trabalho dos agentes. **Classe:** registro conceitual e de possibilidades preliminares; não constitui plano aprovado ou declaração de infraestrutura integralmente implantada. As decisões vigentes e seus limites estão na [ADR-057 e complementos](../DECISION_LOG.md#adr-057--gestão-analítica-e-inteligência-operacional-do-radar). O estado desta preparação está no [checkpoint](../audits/2026-12-07-radar-intelligence-foundation.md).

## Propósito

O RADAR Intelligence é uma iniciativa de inteligência institucional aplicada à gestão, fiscalização e prestação de contas de recursos públicos da educação. Agentes especializados devem consultar, interpretar e relacionar fontes heterogêneas, preservando o conhecimento acumulado, a memória financeira, a evolução documental e a rastreabilidade das evidências.

A finalidade é permitir investigações complexas em linguagem natural, análise financeira e documental, reconstrução histórica, identificação de inconsistências, relatórios e apoio à decisão. O lançamento de uma informação no RADAR inicia uma nova etapa de aproveitamento daquela informação. A utilidade da iniciativa ultrapassa dashboards, telas ou relatórios predefinidos.

O objetivo expresso pelo proprietário é que uma análise relevante não precise ser repetida apenas porque o conhecimento produzido na primeira vez não foi preservado de forma recuperável.

## Relação com o RADAR PDDE

| Frente | Papel principal | Relação com a outra frente |
| --- | --- | --- |
| RADAR PDDE | Registrar avaliações, despesas, pendências, patrimônio, acompanhamento e histórico operacional | Fonte canônica dos registros administrativos e destino das operações institucionalmente autorizadas |
| RADAR Intelligence | Investigar, cruzar, interpretar, recuperar conhecimento e apoiar decisões | Aproveita os registros do RADAR e outras fontes; pode produzir análises no ChatGPT antes de existir uma funcionalidade nativa |

Essa distinção organiza responsabilidades, sem criar uma segunda verdade sobre os registros do sistema. A existência de uma análise nova não altera automaticamente uma pendência, uma avaliação ou um contato.

## Fontes e memória institucional

| Fonte | Informação que pode sustentar | Conferência necessária |
| --- | --- | --- |
| RADAR / Supabase | Registros atuais, versões, relações e histórico administrativo | Identidade do registro, escopo, situação e instante da consulta |
| SharePoint / OneDrive | Originais disponibilizados pelas escolas e suas versões | Identidade na origem, exercício, bytes lidos, páginas/células e acesso efetivo |
| GitHub | Decisões, métodos, contribuições, continuidade e conteúdo publicável | SHA, estado da contribuição e decisões posteriores, incluindo branches ainda não integradas |
| Outlook | Minuta, envio observado, comunicação e resposta quando comprovados | Caixa correta, item, data e natureza da evidência; envio não comprova entrega ou leitura |
| Sistemas governamentais | Repasses e outros dados oficiais pertinentes | Fonte autorizada, data de referência, cobertura e definição do dado |
| Memória das auditorias | Observações, cruzamentos, conclusões, intervenções, dificuldades e soluções | Rodada, versões, dependências, cobertura e vínculo entre análise anterior e revisão |

A memória liga essas fontes por identidade, relacionamentos, versões, evidências e história. O maior valor preservado pode ser a explicação de uma relação: por que um crédito é devolução, como duas transferências quitam uma despesa, qual justificativa explica uma diferença, qual versão regularizou um documento ou qual ação financia uma despesa em conta compartilhada.

## Relações financeiras e evolução temporal

Um eventual modelo mais amplo precisaria admitir **muitos pagamentos para uma despesa e muitos vínculos documentais para cada fato**. Também precisa representar pagamentos que agrupam obrigações, valores alocados, retenções, estornos, devoluções e recomposições. A relação deve ser explicável e percorrível em ambos os sentidos.

Exemplo inteiramente sintético: uma despesa de R$ 1.500,00 está ligada a pagamentos de R$ 1.000,00 e R$ 500,00. Cada pagamento remete ao seu extrato e comprovante; a despesa remete à versão da nota, ao demonstrativo, à pesquisa e à conclusão. Juntar todos os anexos sem respeitar o grão pode multiplicar o valor da despesa. A validação precisa reconciliar relações e montantes, não apenas encontrar texto semelhante.

Separar data do fato, competência, período do documento, data de observação, data da análise, versão do registro e data de gravação/publicação. A pergunta “o que sabíamos naquela data?” tem recorte diferente de “qual é a situação hoje?”. Uma escola pode corrigir o original antes da atualização da pendência no RADAR. A inteligência deve mostrar essa diferença e a evidência que a sustenta; a revisão autorizada deve preservar a conclusão anterior e a nova.

Reuso também ocorre em níveis distintos. O valor extraído de uma planilha escolar inalterada pode continuar útil, enquanto a conclusão de divergência precisa ser recalculada porque a planilha de referência mudou. Uma regra posterior pode mudar a providência sem mudar os fatos documentais. Um hash igual sustenta identidade de bytes; não prova que todas as dependências da conclusão continuam iguais.

## Evidência concreta recuperada na contribuição #587

O [PR #587](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/587) estava **aberto e não integrado**, no SHA `4f1b778e182b2d6077740cb5ca0622b589344557`, na consulta desta sessão. Seus documentos registram operações anteriores e leituras no Supabase; esta preparação não refez a inspeção do banco.

| Evidência documentada | Alcance e limite |
| --- | --- |
| 163 demonstrativos, 2.608 comparações por ação e 652 totais | Rodada de 03/12, com recorte e fechamento próprios; os totais não devem ser somados novamente às ações |
| 1.536 posições históricas de pendências | Snapshot de 03/12; posição histórica não substitui `public.pendencies` atual |
| 23 envios confirmados | O fechamento distingue 18 envios na rodada, cinco anteriores e uma minuta adicional com envio não apurado; não significa entrega ou leitura |
| Cinco tabelas em `radar_private` | Catálogo de rodadas, fontes, valores, comunicações e snapshots, com definição SQL na branch do PR |
| 136 de 163 arquivos com SHA-256 igual na reconferência de 04/12 | 83,4% dos arquivos; os 163 foram abertos antes da comparação de hashes. Potencial de evitar releituras, sem economia de tempo medida |
| 27 arquivos com bytes diferentes | A mudança de bytes não foi equivalente à mudança de todos os valores: o relato identifica alteração de três valores do Bloco 2 em duas escolas |
| Referência SME atualizada e correção autorizada de R$ 36.000,00 em 13 arquivos | Evidência histórica de 04/12, com preservação das fórmulas e releitura dos originais; não autorização para nova edição nem posição financeira atual |

Fontes: [fechamento de 03/12](../auditoria-operacional/relatorios/2026/2026-12-03-outlook-drive-radar.md), [procedimento de fontes, datas e consultas](../auditoria-operacional/runbooks/OUTLOOK_DRIVE_E_MEMORIA.md) e [aprendizados de 04/12](../auditoria-operacional/aprendizados/REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md). A [proveniência da incorporação documental](evidence/pr587-document-provenance.json) preserva SHA, blob e hash dos arquivos originais.

O fechamento completo da reconferência de 04/12 e a releitura parcial das 13 correções ainda constavam como próxima carga autorizada no relato. Não marcar essa etapa como feita sem uma prova posterior. A memória financeira integral por movimentação também permanece uma expansão proposta, não consequência automática das cinco tabelas existentes.

## Perguntas que orientam a evolução

| Família | Exemplos de investigação | Condição para resposta confiável |
| --- | --- | --- |
| Financeira | Saldo efetivo em determinada data; créditos sem explicação; pagamentos ainda sem vínculo; recebido, executado e reprogramado | Extratos e cobertura por conta/período; separar transferência interna, repasse, rendimento, despesa registrada e pagamento comprovado |
| Documental | Documentos alterados; página/célula que comprova uma despesa; pendência atendida no Drive e ainda aberta no RADAR | Fonte atual e anterior, versões, comparação do conteúdo relevante e estado administrativo |
| Cruzada | SME × demonstrativos; notas × extratos × pagamentos; patrimônio vinculado a despesas | Chaves canônicas, relações múltiplas, granularidade, nulos e reconciliação de totais |
| Gerencial | Providências da escola versus reanálise; concentração de inconsistências; recursos com execução ainda não comprovada | Critério de priorização, fonte, corte e cobertura visíveis; nenhuma ausência convertida em zero |
| Histórica | Origem de uma conclusão; conhecimento disponível na data; motivo de abertura, modificação ou encerramento | Evidência datada, versões, análise e trilha administrativa distintas |
| Comunicação | Cobranças já enviadas; solicitações que precisam de revisão; minuta individualizada com providências ainda devidas | Confirmação na fonte de comunicação, regra vigente e pendências atuais; minuta não equivale a envio |

Esses exemplos não limitam o conjunto de perguntas. O agente deve conseguir recuperar a investigação anterior ou construir outra: identificar fontes pertinentes, formular consultas e cruzamentos, verificar resultados e apresentar conclusão fundamentada. Consultas parametrizadas ajudam a repetir corretamente trabalhos frequentes, mas não substituem essa capacidade de investigação.

## Duas frentes de evolução

**Imediata:** agentes usam as fontes já autorizadas, com cobertura explícita, para consultas, análise documental/financeira, reconstrução histórica, visualização e relatórios. O conhecimento útil e as dependências da conclusão são preservados para outro chat, modelo ou executor. Essa frente já foi exercitada, conforme as rodadas documentadas.

**Permanente:** memória financeira mais ampla, reprocessamento incremental, consultas integradas, sugestões, painéis e chat no site são possibilidades futuras. O proprietário não aprovou um plano nem uma fila para essas possibilidades nesta conversa; sua eventual avaliação depende de um pedido próprio. A manutenção e a preparação desta entrega devem ser encerradas. As consultas já exercitadas pelos agentes continuam disponíveis sob demanda, nas condições das fontes e autorizações existentes.

O [guia da preparação](README.md#possibilidades-futuras-sem-plano-aprovado) distingue a entrega executada das possibilidades preliminares. A seleção de tecnologias depende do trabalho demonstrado. Python, DuckDB, PostgreSQL, processamento de PDF/Excel, formatos analíticos, Graph, MCPs e ferramentas de visualização são recursos possíveis; não uma lista de instalações automáticas no site.

## Critérios permanentes de qualidade

Reutilizar antes de repetir; relacionar conclusões à evidência; explicitar atualidade e completude; preservar precisão e granularidade financeira; manter história e revisão; confirmar cada informação na fonte que a sustenta; respeitar a autorização própria de qualquer ação; produzir continuidade que sobreviva ao chat. Capacidade de analisar e sugerir não é autorização automática para decidir administrativamente, gravar ou comunicar.

O benefício deverá ser medido em tarefas reais: menor esforço de recuperação, menos releituras desnecessárias, conclusões mais verificáveis, menos divergências silenciosas, melhor cobertura e respostas úteis a perguntas novas. Os números de uma rodada histórica e os testes sintéticos de ferramentas não demonstram sozinhos esses ganhos.
