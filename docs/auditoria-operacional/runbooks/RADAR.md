# RADAR e Supabase na auditoria operacional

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

Acesso administrativo não equivale a identidade de operador. Não simular sessão, não contornar RLS, autoria ou atomicidade. Operação compatível exige escopo, versão, transação, consistência e autoria verdadeira. Omitir patch de bonificação integralmente; comparar campos, resultado, indicador de consolidação e histórico antes/depois. Verificar persistência em consulta independente. Se não houver interface autenticada, declarar verificação visual pendente. Consulte o [protocolo integral](../PROMPT_MESTRE_INTEGRAL.md).

## Recuperação de acesso confirmada em setembro — 28/11/2026

O perfil persistente de navegador Firecrawl `radar-pdde-operacional` conservou a sessão do Controlador após encerramento e reabertura. Verificar a sessão e o perfil efetivos antes de qualquer gravação; navegação direta para /escolas/{código} e seleção explícita da competência, pois reload pode restaurar outubro. Quando o modal permanecer aberto após salvar, consultar Supabase antes de reenviar; a persistência pode ter ocorrido mesmo sem fechamento do modal. Usar identificação canônica autenticada; preservar integralmente o estado consolidado, inclusive projeções automáticas de assessoria e patrimônio. Não guardar credenciais ou links de controle. [Resultados reais](../handoffs/REGULARIZACAO_LANCAMENTOS_SETEMBRO_2026-11-28.md).

A recuperação foi comprovada pela conta pessoal (Plus) na rodada de setembro. Em outro contexto, confirme a sessão e o fluxo da operação específica. Para os quatro registros de outubro, aplique a retificação acima. [Registro de rodadas](../missoes/REGISTRO_DE_RODADAS.md).
