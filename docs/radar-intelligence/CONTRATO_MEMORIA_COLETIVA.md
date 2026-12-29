# Contrato funcional: memória coletiva do RADAR Intelligence

**Diretriz original reiterada por Wilson em 28/12/2026, 19h11 e 19h19 (Brasília). Não é uma exigência inédita:** [esclarecimento da ADR-057 de 07/12/2026](../DECISION_LOG.md#esclarecimento-da-adr-057--radar-intelligence-e-memória-compartilhada) já determina memória compartilhada, financeira, cronológica e consultas novas sem repetir leituras. Este documento especifica o resultado desejado e critérios de aceitação; não declara funcionalidades ainda não verificadas como concluídas. Complementa `CONSULTAR.md` e a PR #666. Não altera dados reais nem exige duplicação dos arquivos institucionais.

## 1. Finalidade

O Intelligence é uma memória de trabalho institucional, cronológica e compartilhada entre agentes. Deve permitir que uma nova sessão consulte o resultado de uma análise anterior, saiba exatamente o que foi verificado, o que mudou, quais decisões foram tomadas e prossiga apenas com o trabalho novo. Não deve depender da memória de uma conversa de IA particular nem obrigar a reler todas as pastas a cada pergunta.

**Separação de responsabilidades:**

- SharePoint/OneDrive: acervo de documentos originais; preservar localização, identificador e versão quando disponíveis. Não criar segundo acervo de PDFs, Excel ou comprovantes nesta etapa.
- Supabase: fonte única dos dados operacionais, fatos extraídos, revisões, eventos, decisões, análise e evidências estruturadas; as consultas atuais devem concordar integralmente com o que o RADAR PDDE mostra. Não manter uma segunda base operativa divergente.
- GitHub: regras e procedimentos versionados, código, contratos de dados, testes, decisões gerais e índice de referências; não publicar dados individuais ou documentos institucionais em código público. A memória operacional fica no banco autorizado.
- RADAR Intelligence: camada de consulta, comparação, atualização incremental, fechamento de rodadas e apoio a agentes. Pode utilizar evidência documental original quando necessário, não como requisito para cada pergunta.

Não encontrar uma antiga edição de um arquivo não invalida automaticamente o que foi efetivamente registrado na época. A resposta deve distinguir **estado registrado**, **fato extraído com evidência**, **interpretação do analista** e **fato não comprovado**. Se a edição antiga é necessária para uma nova conclusão, localizar no acervo ou assinalar lacuna. Hash e link são referências de origem, não a memória em si.

## 2. Dados mínimos consultáveis e versionados

Todo registro precisa de identidade estável, competência, escola, programa/ação e, quando aplicável, conta e documento de origem. Não consolidar conceitos financeiros distintos numa única coluna.

| Domínio | Dados a preservar |
| --- | --- |
| Bonificação | Critérios e respostas, resultado, observações de análise, data de decisão, responsável, versão e fundamento de mudanças. |
| Análise técnica | Fichas, respostas e comentários, verificações fiscais/contábeis/patrimoniais, divergências, justificativas, conclusão, critérios aplicados. |
| Pendências | ID, motivo e providência solicitada, documento e item associado, situação aberta/aguardando reanálise/resolvida/cancelada, responsável, reanálises, evidência de atendimento parcial ou integral e motivo de reabertura/cancelamento. |
| Despesas e notas | Identidade da nota/fatura, fornecedor, data, descrição e itens, quantidades, valores unitários e total, classificação custeio/capital, ação, pagamentos associados, retenções e divergências. Não duplicar uma nota com subitens nem confundir número de NF com identidade global. |
| Extratos e finanças | Conta e instrumento, competência e período coberto, saldo inicial/final, créditos/repasses, débitos, depósitos, rendimentos, juros, resgates, impostos, devoluções, reprogramação e conciliação. Preserve movimentos relevantes, datas, valores originais e natureza; diferencie valor informado, apurado e lançado na memória. |
| Comunicações | O que se solicitou, a que pendência/nota se refere, data e versão da minuta, conteúdo relevante de mensagens enviadas e respostas, confirmação de envio, entrega posterior e resultado. Minuta não é envio. Mensagens com vários meses devem ser vinculadas a cada competência pertinente. |
| Proveniência | Identificador/link SharePoint, versão ou digest quando disponível, data de observação, referência de página/aba/célula/item, evidência resumida ou valores e contexto suficientes para consulta sem baixar o arquivo. |
| Conhecimento de trabalho | Regras, exceções, decisões de Wilson ou equipe, motivos de interpretação, escopo e vigência, procedimentos, passos executados e pendentes, responsáveis e referências à revisão metodológica no GitHub. |

Valores em centavos ou decimal exato; zero só com comprovação, nulo/desconhecido quando não há prova. Registrar separadamente competência, data de ocorrência bancária/documental, recebimento, análise, gravação e vigência. A correção retroativa jamais deve reescrever silenciosamente a posição que era conhecida antes da correção.

## 3. Fluxos essenciais

### Consulta sem releitura
1. Selecionar carteira autorizada, escola, programa/ação, mês e data de corte (se histórica). Obter ficha consolidada e cobertura, com revisão e horário.
2. Ler os dados estruturados e o histórico do Supabase, inclusive versões, decisões e contatos. Responder perguntas quantitativas ou descritivas com valores e limites; indicação de fonte para auditoria.
3. Não exigir visita ao SharePoint para recuperar a última posição oficial ou uma posição histórica já registrada. Não exigir baixar uma planilha antiga para retornar valores já extraídos. A falta de um campo ou da prova fica explícita, sem bloquear os demais resultados.

### Atualização incremental
1. Começar pela última análise persistida e seu escopo, não por um inventário do zero. Verificar apenas sinais de novos documentos/versões ou mensagens, quando necessário ao objetivo atual.
2. Abrir e analisar somente as novidades e os itens cuja evidência ainda falta ou está em conflito. Comparar com pendências e dados existentes, incluindo entregas retroativas. Uma análise antiga válida não deve ser repetida sem motivo.
3. Preparar diferenças por ID: manter, novo, alterar, resolver parcialmente/integralmente, reabrir, cancelar, aguardar prova. Registrar razão, fonte, valores anterior/novo e quem/quando. A falta de um arquivo não reabre automaticamente a pendência.
4. Gravar pelo fluxo autorizado do RADAR; validar em nova leitura e conferir efeito operacional no site. Preservar histórico, não criar pendência duplicada. Usar revisão esperada e tratar alterações concorrentes; outra sessão que trabalhe sobre versão antiga recebe aviso e precisa reconciliar só o recorte afetado.
5. Atualizar memória financeira, regra/decisão e referências de rodada no mesmo atendimento quando aplicável; separar gravado de planejado. O próximo agente consulta o estado confirmado, sem precisar saber quem fez a etapa anterior.

### Comparação de planilhas
Receber arquivo fornecido pelo usuário, identificar modelo, competência, escolas, ações, contas, tipos de valores e chaves, normalizar com precisão e comparar com a revisão de referência do banco. Relatar correspondências, diferenças, ausências e ambiguidade, por exemplo valor da NF divergente, rendimento não lançado, ou linha duplicada. Não interpretar célula vazia como zero. Mostrar fonte de cada valor e data de corte. Arquivo enviado não altera automaticamente o cadastro; a análise proposta é separada da gravação autorizada.

### Histórico e perguntas
Exemplos obrigatórios: “quais pendências do Básico das minhas escolas ainda estão abertas?”, “quais eram as pendências em novembro no dia 19 de dezembro e quais foram resolvidas depois?”, “quanto a escola recebeu, gastou, teve de rendimento e de saldo por conta/mês?”, “por que foi alterada a análise dessa nota?”, “o que já cobramos e o que ainda falta?”, “compare esta planilha com as últimas análises”. A resposta deve distinguir o que o sistema sabia em T do que uma correção posterior informa sobre T. A data de competência não equivale à data de conhecimento. Nada deve depender do chat que fez a primeira análise.

## 4. Diagnóstico real de 28/12/2026, aproximadamente 19h12 BRT

Consultas de leitura no Supabase institucional (sem alterações). A auditoria `tools/radar-intelligence/consultas/auditoria.sql` comparou as seis tabelas com o último evento integral correspondente (ID, revisão, data e campos): **7.219 registros atuais, 7.219 auditados, zero ausentes e zero divergências** naquele instante.

| Entidade | Registros atuais | Escopo observado |
| --- | ---: | --- |
| Verificações (bonificação e análise) | 2.929 | 163 escolas, 12 competências, ambos campos presentes |
| Notas/despesas registradas | 1.427 | 138 escolas, 12 competências |
| Pendências | 1.811 | 139 escolas, 12 competências |
| Reanálises | 633 | Trilha auditada |
| Contatos | 164 | Trilha auditada |
| Bens | 255 | Trilha auditada |
| Memória financeira privada | 29 revisões/entradas | 25 escolas; 27 entradas com objeto de programas, 2 revisões acima de 1 |
| Comunicações de rodadas | 183 entradas | 38 escolas; 48 entradas com sent_at preenchido, não necessariamente 48 mensagens únicas |
| Valores do Qualidade | 6.780 campos | 163 escolas; 4.824 com referência e 6.780 com valor demonstrativo registrado |

Há 572 posições programa/mês na memória estruturada vigente das 25 escolas. Os campos encontrados são sobretudo banco, base, célula, antes/depois, fonte ou lacuna, situação, linha de conferência; 14 posições têm metadados adicionais de revisão/extrato. Isso não comprova cobertura de todo movimento bancário, todas as contas, notas e meses. A existência de JSON preenchido também não prova que cada análise está completa ou correta.

A consulta `historico.sql` já reconstruía seis categorias por evento, e `alteracoes.sql` compara pendências por ID. A PR #666 (integrada a main em 28/12 às 20h39) amplia índice cronológico, consulta de fontes e leitura de memórias. Há uma boa base: não criar tabelas redundantes sem verificar o modelo existente. Falta verificar/completar uma **consulta operacional integrada** de fatos financeiros, conteúdo de comunicações, todos os campos de análise e regras/decisões versionadas; comparação de planilha e atualização incremental integrada; cobertura de todo o escopo autorizado e prova em outra sessão. Em especial, `historico.sql` suprime payload no retorno; verificar campos importantes armazenados nele antes de certificar reprodução integral. As referências de rodadas não substituem o conteúdo consultável. A trilha das seis tabelas não comprova por si todas as tabelas privadas ou a correção de todos os fatos originais.

## 5. Ordem de implementação e aceitação

1. Inventariar campos efetivamente presentes e integrar consultas existentes numa ficha legível: atual, em data de corte, diferenças por ID, finanças, comunicações e decisões. Produzir mapa de cobertura por escola/programa/competência/categoria. Onde faltar, registrar explicitamente e completar a partir das análises e fontes já disponíveis; só abrir originais necessários. Não copiar documentos completos.
2. Estender a memória financeira conforme lacunas verificadas: contas, movimentações relevantes, rendimentos, juros, depósitos e saldos, com correspondência a notas e fontes; preservar revisões e distinguir data do fato da data da gravação. Verificar se as tabelas/JSON existentes atendem antes de migrar.
3. Consolidar o conteúdo de e-mails e regras/decisões com identificadores estáveis, vínculo às ocorrências, vigência e trilha. Não gerar alegação de envio a partir de minuta.
4. Construir comparador de planilha com casos de teste para modelos variáveis, valores decimalmente exatos, duplicidade, totalizações e ausência de evidência.
5. Demonstrar atualização incremental real (em ambiente seguro ou recorte autorizado) e retomada por agente diferente, sem depender da conversa anterior.
6. Verificar desempenho, uso de índices e consultas concentradas por escopo; não duplicar diariamente todos os dados quando a trilha incremental já permite reconstrução. Preservar históricos e não apagar eventos para otimizar.

**Critérios verificáveis de conclusão:** (a) ausência de divergências em campos relevantes RADAR/Supabase/Intelligence em amostragem de fluxo e auditoria integral de paridade; (b) duas datas históricas reproduzidas com valores e status exatos, inclusive alteração retroativa sem alterar o que era conhecido no primeiro corte; (c) 100% dos campos obrigatórios do recorte identificados como comprovado, desconhecido, não aplicável ou não conferido, nunca escondidos; (d) uma consulta de pendências e uma de finanças realizadas em outra sessão sem abrir SharePoint; (e) comparação de planilha com diferenças explicáveis; (f) nova revisão registrada por outro agente sem duplicação ou perda de informação; (g) nenhuma reanálise integral desnecessária, nenhuma cópia paralela obrigatória dos originais. Documentar resultados, versões, lacunas e próximos passos no repositório autorizado e no registro de rodadas.

Este contrato orienta as próximas entregas. A documentação não constitui evidência de implementação integral. Não bloquear a evolução do Intelligence por falta de cópia histórica integral de um documento, nem confundir memória de dados com sistema de arquivamento.


## 6. Comprovação funcional e falha real — 28/12, 19h23 BRT

A consulta de leitura [memoria_integral.sql](../../tools/radar-intelligence/consultas/memoria_integral.sql) foi executada diretamente no Supabase institucional com cinco recortes (duas escolas, quatro datas históricas e estado vigente), sem abrir SharePoint ou Outlook. Use o gerador `consulta.py memoria_integral` por escola e competência. Limite a uma escola se o conector truncar. Não cria novo banco, não altera registros, não emite comprovante para ações. Para ações/minutas, os controles existentes de `pdde_consultar` e entrega continuam obrigatórios.

A amostra real recuperou fichas completas, despesas, ocorrências, reanálises, bens, revisões financeiras e comunicações. Cortes históricos de duas escolas reproduziram mudanças de situação sem consultar novamente o acervo. Os recortes antigos mostram somente o que já estava gravado naquelas datas.

**Lacuna comprovada:** a auditoria anterior considerava apenas seis tabelas. `quality_provisional_movements` (despesas do Qualidade a identificar) possui 58 registros, 40 com revisão superior a 1, mas nenhum evento correspondente em `public.audit_events`. A inspeção dos gatilhos confirmou apenas atualização de data/versão, sem `capture_audit_event`. A consulta [auditoria.sql](../../tools/radar-intelligence/consultas/auditoria.sql) foi estendida e executada: 7.219 linhas das seis tabelas conciliadas sem divergência; 58 movimentos provisórios sem histórico correspondente, agora explicitamente detectados. Não confundir ausência de trilha nesta tabela com inexistência de evidência em outras fontes.

A correção da persistência exige preparar e testar em ambiente descartável a captura de INSERT/UPDATE/DELETE, partir de um marco explícito para a posição atual dos movimentos sem inventar eventos anteriores à data de observação, e integrar consulta de trajetória e testes da identificação atômica. Os 58 objetos atuais satisfazem o contrato JSON da tabela de eventos; isso não é teste da migration. **Nenhuma migration aplicada, nenhum dado real modificado.** Recuperar versões antigas só com prova disponível e indicar lacunas reais.

Além disso, o contrato de `pdde_consultar` atual não inclui todos os campos de bonificação na ficha, detalhes dos itens em payload, observações completas de reanálises, memória financeira detalhada ou corpo das comunicações. A consulta consolidada expõe dados já existentes e limita as alegações históricas; não resolve campos nunca persistidos. Frente seguinte: completar o histórico dos provisórios e a cobertura financeira/decisões, ligar a consulta de continuidade ao fluxo atual, medir cobertura por carteira, testar outra sessão e comparação de planilha. Não reiniciar as análises existentes nem duplicar os documentos.


## 7. Retomada após a integração da PR #666

A PR #666 está na main f5dbdeffd12a68bea0899a84e1d0c817c4dceac8. A confirmação independente encontrou 52 rodadas, 14.107 posições de pendências em 13 retratos, 1.023 comprovantes de consulta e zero divergências nos campos examinados. O trabalho posterior do Astra foi interrompido, sem novo commit ou gravação confirmada.

A candidata inclui observação inicial explícita dos provisórios existentes no instante da instalação; esta é distinta de uma inclusão original. Registra inclusões, retificações e exclusões posteriores na auditoria canônica, sem alterar o histórico de bonificação, notas ou fichas. O gerador da memória integral reúne as categorias atuais e históricas, com origem declarada para os provisórios. A memória anterior ao marco continua incompleta. A migration é candidata, não aplicada no banco institucional.

Use `python3 -B tools/radar-intelligence/consulta.py memoria_integral --mes 2026-11 --escola 04.00.000`, substituindo o código ilustrativo; acrescente `--corte 2026-12-20T12:00:00-03:00` para uma posição histórica. Executar somente após a migration correspondente; para validação de minuta/alteração use as funções existentes de comprovante. Não reler originais inalterados apenas para recuperar fatos já registrados.

**Validação candidata, 28/12 21h23 BRT:** 102 testes Python (incluindo quatro novos testes do gerador) aprovados; índice de continuidade reconstruído e verificado. A migration foi executada em PostgreSQL WASM (PGlite, instalação temporária, sem adicionar dependências ao RADAR), usando estruturas de origem e registros sintéticos: o marco preservou o objeto e a versão sem inventar inclusão; cortes antes/no marco e depois da retificação/exclusão recuperaram o conteúdo esperado; a auditoria ficou sem divergências; permissões privadas preservadas. Foi preparada suíte pgTAP de 13 verificações para o PostgreSQL/Supabase descartável da CI. O teste WASM não substitui a execução integral em Supabase descartável. Nada foi aplicado ao Supabase institucional. Próximo ato: CI completa e aprovação específica da migration e integração. Depois da instalação, conferir número de observações, nenhum registro operacional modificado, trilha ativa e cortes reais. Histórico anterior ao marco permanece limitado.
