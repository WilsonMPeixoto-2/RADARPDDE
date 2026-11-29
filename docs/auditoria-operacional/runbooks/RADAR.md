# RADAR e Supabase na auditoria operacional

## Consulte os vínculos vigentes

O site é o ponto de uso do controlador. Use o Supabase institucional autorizado para confirmar o cadastro, a abrangência e as gravações. Inspecione o esquema vigente. Estruturas consultadas incluem `schools`, `programs`, `school_programs`, `competences`, `verifications`, `registered_invoices`, `pendencies`, `assets` e `quality_provisional_movements`. Cruze também histórico, observações e retificações quando disponíveis. Classifique a ação pelo cadastro e pela conta pertinente.

Antes de modificar, confira a situação e a versão do registro. Busque no histórico se a providência já foi executada. Confira o contexto da despesa, da pendência e do bem. Quando o vínculo for comprovado, corrija a despesa existente. A categoria de boleto de internet verificada nos lançamentos é `boleto_internet`. Se a aplicação exigir dado fiscal ainda indisponível, mantenha a posição de identificação e indique o que falta.

## Grave e releia

Use a operação técnica autorizada que preserve vínculos, versões e histórico. Valide escola, ação, competência, identificador e `row_version`. Confira coluna e propriedade correspondente do `payload` quando o esquema usar as duas. Grave o histórico pela operação pertinente. Verifique o efeito real da chamada e releia o registro em consulta separada. Confira a projeção no site quando houver acesso autenticado.

Proteja a bonificação pela comparação antes e depois. Um método já usado compara a impressão digital das linhas de `verifications` da escola, agregadas em ordem de identificador. Use um alias inequívoco para a linha completa, como `to_jsonb(assessment.*)`. Um alias que coincidiu com uma coluna de versão invalidou a conferência. Se o fluxo técnico puder alterar a bonificação, use uma operação que preserve a invariância antes de concluir a gravação.

## Saída sem ação definida

No Qualidade, o campo de saídas sem ação definida guarda pendências de identificação. Conte o débito uma vez, inclusive se houver uma despesa já cadastrada com os mesmos dados. Para identificar ou vincular uma saída, confirme a conta, a ação, a despesa, a data, o valor e a operação usada pelo sistema.

Em 28/11/2026, a conferência no RADAR e no Supabase de produção confirmou que **Identificar despesa** abre um formulário de cadastro. O comando `identify_quality_provisional_movement` recusa o identificador de uma despesa já cadastrada e exige um novo documento fiscal para dar baixa. A mensagem do formulário promete um vínculo sem esclarecer essa exigência. [Regra do comando](../../../supabase/migrations/20261024120000_quality_provisional_movements.sql#L152-L157).

Para uma saída com despesa já cadastrada, a baixa depende de um fluxo que vincule o cadastro existente. As pendências de correção fiscal têm tramitação própria, conforme os documentos examinados. Registre quais vínculos ainda precisam ser concluídos e preserve o histórico dos dois registros.

## Autoria e integridade

Acesso administrativo não equivale a identidade de operador. Não simular sessão, não contornar RLS, autoria ou atomicidade. Operação compatível exige escopo, versão, transação, consistência e autoria verdadeira. Omitir patch de bonificação integralmente; comparar campos, resultado, indicador de consolidação e histórico antes/depois. Verificar persistência em consulta independente. Se não houver interface autenticada, declarar verificação visual pendente. Consulte o [protocolo integral](../PROMPT_MESTRE_INTEGRAL.md).

## Recuperação de acesso confirmada em setembro — 28/11/2026

O perfil persistente de navegador Firecrawl `radar-pdde-operacional` conservou a sessão do Controlador após encerramento e reabertura. Verificar a sessão e o perfil efetivos antes de qualquer gravação; navegação direta para /escolas/{código} e seleção explícita da competência, pois reload pode restaurar outubro. Quando o modal permanecer aberto após salvar, consultar Supabase antes de reenviar; a persistência pode ter ocorrido mesmo sem fechamento do modal. Usar identificação canônica autenticada; preservar integralmente o estado consolidado, inclusive projeções automáticas de assessoria e patrimônio. Não guardar credenciais ou links de controle. [Resultados reais](../handoffs/REGULARIZACAO_LANCAMENTOS_SETEMBRO_2026-11-28.md).

A recuperação foi comprovada pela conta pessoal (Plus) na rodada de setembro. Em outro contexto, confirme a sessão e o fluxo da operação específica. Para as saídas de outubro com despesa já cadastrada, confira o vínculo suportado com o registro existente antes de confirmar qualquer gravação. [Registro de rodadas](../missoes/REGISTRO_DE_RODADAS.md).
