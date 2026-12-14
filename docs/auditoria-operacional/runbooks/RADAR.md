# RADAR e Supabase na auditoria operacional

Para uma nova competência, [escolha a operação](#escolha-a-operação) antes de aplicar o roteiro de gravação técnica.

## Consulte os vínculos vigentes

O site é o ponto de uso do controlador. Use o Supabase institucional autorizado para confirmar o cadastro, a abrangência e as gravações. Inspecione o esquema vigente. Estruturas consultadas incluem `schools`, `programs`, `school_programs`, `competences`, `verifications`, `registered_invoices`, `pendencies`, `assets` e `quality_provisional_movements`. Cruze também histórico, observações e retificações quando disponíveis. Classifique a ação pelo cadastro e pela conta pertinente.

Antes de modificar, confira a situação e a versão do registro. Busque no histórico se a providência já foi executada. Confira o contexto da despesa, da pendência e do bem. Quando o vínculo for comprovado, corrija a despesa existente. A categoria de boleto de internet verificada nos lançamentos é `boleto_internet`. Se a aplicação exigir dado fiscal ainda indisponível, mantenha a posição de identificação e indique o que falta.

## Grave e releia

Use a operação técnica autorizada que preserve vínculos, versões e histórico. Valide escola, ação, competência, identificador e `row_version`. Confira coluna e propriedade correspondente do `payload` quando o esquema usar as duas. Grave o histórico pela operação pertinente. Verifique o efeito real da chamada e releia o registro em consulta separada. Confira a projeção no site quando houver acesso autenticado.

Proteja a bonificação pela comparação antes e depois. Um método já usado compara a impressão digital das linhas de `verifications` da escola, agregadas em ordem de identificador. Use um alias inequívoco para a linha completa, como `to_jsonb(assessment.*)`. Um alias que coincidiu com uma coluna de versão invalidou a conferência. Se o fluxo técnico puder alterar a bonificação, use uma operação que preserve a invariância antes de concluir a gravação.

## Saída sem ação definida

Use **Despesa a identificar** quando houver um débito no extrato e a documentação disponível naquele momento for insuficiente para identificar a despesa. Examine a nota, o boleto, o comprovante e os demais indícios que permitam reconhecer o bem, o serviço ou o fornecedor. Se a despesa já estiver identificada e faltar apenas determinar a ação integrada, registre a dúvida de classificação na análise e apure a ação.

No **PDDE Qualidade**, várias ações compartilham a conta. Por isso, **Despesa a identificar** fica fora das ações. Enquanto a despesa é desconhecida, falta fundamento para atribuí-la, por exemplo, à Educação Conectada. A indefinição da ação é consequência da falta de identificação da despesa. No **PDDE Básico**, o campo pode ficar dentro do próprio programa porque ele não tem essa subdivisão. O critério para usar o campo é o mesmo nos dois programas.

Quando a escola apresentar os documentos de uma saída provisória do Qualidade, selecione a ação correspondente na própria saída, use **Identificar despesa**, confira os dados e confirme. A confirmação encerra a pendência de identificação e encaminha a despesa para análise na ação escolhida. A análise fiscal ocorre nessa etapa posterior. Conte o débito uma única vez.

**Retificação da rodada de outubro.** O proprietário esclareceu que já havia documentação identificadora e que a dúvida era a ação específica. Os quatro provisórios foram classificados indevidamente. Na retomada, trate o erro de cadastro preservando as despesas válidas e as pendências fiscais independentes. Fica superado o pedido anterior de uma função para vincular esses provisórios a despesas existentes.

## Autoria e integridade

Acesso administrativo não equivale a identidade de operador. Não simular sessão, não contornar RLS, autoria ou atomicidade. Operação compatível exige escopo, versão, transação, consistência e autoria verdadeira. Na técnica e reanálise, omita qualquer alteração de bonificação. Compare campos, resultado, indicador de consolidação e histórico antes e depois. Verificar persistência em consulta independente. Se não houver interface autenticada, declarar verificação visual pendente. Consulte o [protocolo integral](../PROMPT_MESTRE_INTEGRAL.md).

## Recuperação de acesso confirmada em setembro — 28/11/2026

O perfil persistente de navegador Firecrawl `radar-pdde-operacional` conservou a sessão do Controlador após encerramento e reabertura. Verificar a sessão e o perfil efetivos antes de qualquer gravação; navegação direta para /escolas/{código} e seleção explícita da competência, pois reload pode restaurar outubro. Quando o modal permanecer aberto após salvar, consultar Supabase antes de reenviar; a persistência pode ter ocorrido mesmo sem fechamento do modal. Usar identificação canônica autenticada; preservar integralmente o estado consolidado, inclusive projeções automáticas de assessoria e patrimônio. Não guardar credenciais ou links de controle. [Resultados reais](../handoffs/REGULARIZACAO_LANCAMENTOS_SETEMBRO_2026-11-28.md).

A recuperação foi comprovada pela conta pessoal (Plus) na rodada de setembro. Em outro contexto, confirme a sessão e o fluxo da operação específica. Para os quatro registros de outubro, aplique a retificação acima. [Registro de rodadas](../missoes/REGISTRO_DE_RODADAS.md).

## Escolha a operação

Verifique o pedido, a competência, a escola, o programa ou ação, o perfil e o estado salvo. Use a área de análise mensal para os documentos mensais editáveis, a própria despesa para o documento fiscal e a Assessoria, o vínculo do bem para o patrimônio e a ocorrência existente para uma reanálise. A regra das rodadas técnicas que preservavam bonificação encerrada continua válida para elas. Não generalize o encerramento para um mês novo. Em caso de divergência, confira a [matriz funcional](../../reference/FUNCTIONAL_CONTRACT_MATRIX.md) e o [modelo canônico](../../reference/SYSTEM_CANONICAL_MODEL.md).

| Pedido | O que executar | Limite |
| --- | --- | --- |
| Apenas bonificação | Verificar a apresentação no caminho canônico, conforme critérios confirmados, sem análise técnica. | Se houver efeito automático sobre a técnica, confira a prévia. Se contrariar o pedido, pare esse ato e pergunte a Wilson. |
| Apenas análise técnica | Conferir conteúdo e vínculos. Preserve integralmente a bonificação, mesmo vazia. | Não preencha entrega para desbloquear a tela. |
| Reanálise | Rever evidência posterior na ocorrência original. | Preservar data real e bonificação. |
| Correção de bonificação | Confirmar o erro, o escopo específico de retificação, o perfil e a justificativa. | Não usar a auditoria técnica como autorização para retificar. |
| Consulta gerencial ou revisão em leitura | Recuperar dados com corte, fontes e lacunas. | Sem gravação. |

A [pasta compartilhada](SHAREPOINT.md#pasta-compartilhada-primeiro) da unidade inclui a pasta comum de BB Ágil. Uma cópia fora desse caminho não é prova automática de entrega.

### O que posso corrigir

- **Só analisar ou relatar.** Corrija a própria leitura, cálculos e minuta, mantendo rastreabilidade. Sem autorização de escrita, registre a intervenção proposta. Uma ordem de análise não autoriza editar originais, enviar mensagens ou alterar bonificação.
- **Lançamento técnico autorizado.** Corrija o cadastro, a classificação, o texto ou o vínculo interno assim que identificar o erro e houver certeza da correção, dentro da missão e pelo fluxo compatível. Não crie uma tarefa extra para o proprietário. Confira equivalentes, versão e histórico. Preserve os dados corretos. Não atribua erro interno à escola. Corrigir o arquivo da unidade no Drive é uma operação separada.
- **Falta comprovada.** Use “Incorreto” com a pendência correspondente quando a peça já exigível faltar ou estiver incompleta após a conferência. Exija [critério explícito de Wilson e ação que caiba à direção](../DECISION_LOG.md#quem-deve-resolver-o-achado). Em dúvida, pergunte a Wilson antes de classificar. Use “Não analisado” enquanto a matéria não estiver conferida. Acesso insuficiente ou dúvida sobre exigibilidade ficam na ficha para apuração. Registre como observação o esclarecimento sem providência restante, quando útil.
- **Registrar novo envio e reanalisar.** Para pendência aberta, se houver novo envio, use **Registrar novo envio**. Se aguardar reanálise, use **Reanalisar** na mesma ocorrência. Resolva ou reabra conforme a prova. Se a cobrança nasceu indevida, avalie o cancelamento fundamentado dentro da autorização. Uma pendência já cancelada pode coexistir com texto fiscal antigo. Confira os dois registros antes de comunicar. Veja o [caso da NF 55](../aprendizados/MAPA_DE_RETOMADA.md).

### Análise técnica sem entrega preenchida

O [serviço mensal](../../../src/application/verification-service.js) e a [operação com pendência](../../../src/integration/atomic-analysis-pendency.js) exigem o estado de entrega nos fluxos aplicáveis. O resultado “Incorreto” é gravado junto com a abertura de pendência. Se a bonificação já consolidada marcou “Não” e o documento correto chegou depois, use “Correto (Atrasado)” quando indicado.

Sem status de entrega, não invente marcações. Consulte o [precedente de novembro](../relatorios/BASICO_NOVEMBRO_2026_GRUPO_1_2026-11-29.md) e o [padrão de execução](../aprendizados/PADRAO_QUALIDADE_EXECUCAO_2026-11-29.md). Naquela versão, o fluxo autenticado de inicialização do contexto e comando de pendência preservou os campos vazios. Revalide o contrato e o perfil atuais. Respeite a recusa, registre a operação pendente e prossiga nas verificações independentes.

**Despesas.** A [ADR-055](../../decisions/ADR-055-independencia-despesas-bonificacao.md) separa o cadastro e a análise fiscal do ciclo de bonificação. Analise cada documento fiscal e a Assessoria por nota de serviço. O boleto de internet integra a análise fiscal. Não force os resumos mensais. Distinga a saída sem identificação da despesa conhecida que ainda precisa de classificação, conforme o roteiro acima. Confira os vínculos patrimoniais.

### Lançar bonificação

**Básico de novembro, grupo de alinhamento.** Consulte a [decisão de 14/12](../DECISION_LOG.md#revisão-do-básico-em-14-de-dezembro-de-2026). Confira a entrega separadamente da exatidão. Se o extrato enviado para novembro indicar outro mês, reconheça a entrega e atualize a pendência por competência incorreta. Após a reanálise, releia também a observação no detalhe da pendência e corrija eventual texto antigo. Confirme o resultado do programa no Painel após a consolidação autorizada.

**Critérios em aberto.** Para enquadramento, prova da data de disponibilização, prazo, tolerância, entrega parcial, aplicabilidade, correção posterior e momento de consolidar, pergunte a Wilson o que ainda não estiver definido. Até lá, organize as evidências sem julgar os campos em aberto. Uma data de upload isolada, uma planilha vazia, uma conferência anterior ou a opção exibida pelo site não definem o critério. Não deduza a bonificação do resultado técnico nem o contrário.

As regras abaixo descrevem efeitos do software. Não definem o que conta como entrega. Registre apenas se o pedido e o critério permitirem.

1. Confira os seis campos no [fluxo mensal](../../../src/domain/fluxo-operacional.js) e as dependências do serviço. Conta corrente e investimento não aceitam “Não se aplica”. Confira os limites para notas fiscais, Assessoria, BB Ágil e encaminhamento do inventário. O [serviço](../../../src/application/verification-service.js) deriva a Assessoria dos registros das notas e impede BB Ágil como não aplicável se houver pendência ativa correspondente. A dispensa de cobrar protocolo à escola não decide automaticamente esse campo.
2. Registre apenas o que a evidência sustenta. “Não se aplica” em Notas Fiscais é bloqueado com notas registradas e pode alterar Inventário e resumos técnicos quando aceito. Em BB Ágil também há efeito na análise. Confira antes os efeitos previstos e, se a gravação estiver dentro do escopo, releia os campos após salvar.
3. Distingua registrar entrega, consolidar e retificar. Se faltar campo válido, a consolidação fica incompleta. Com todos válidos, algum “Não” resulta em “Inapta”. Sem “Não”, resulta em “Apta”. A projeção não autoriza a consolidação nem prova regularidade técnica. Respeite o escopo e o perfil de cada ato. Releia histórico, resultado e campos em consulta independente.
