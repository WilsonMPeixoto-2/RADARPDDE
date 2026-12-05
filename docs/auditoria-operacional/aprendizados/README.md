# Aprendizados de conferências reais

[Reutilização das conferências e histórico do PDDE — 04/12/2026](REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md). Caso PROEC, rotas para consulta por data, cobertura de extratos e despesas e propostas para conferência incremental.

Use estes casos para decidir o que verificar. A conclusão de cada escola depende dos seus próprios documentos. Ao incluir um novo aprendizado, informe a data, a rodada e a evidência da solução ou do impedimento. [Registro de rodadas](../missoes/REGISTRO_DE_RODADAS.md).

Para transformar o relatório de uma escola em e-mail, consulte o [roteiro de revisão de pendências e redação para a direção](REVISAO_DE_PENDENCIAS_E_EMAIL.md), com exemplos das conferências de dezembro de 2026.

| Situação | O que a conferência mostrou |
| --- | --- |
| Boleto de internet com juros e multa | O boleto, o comprovante, a justificativa assinada e o crédito posterior vincularam o ressarcimento à despesa. A recomposição integral permitiu encerrar a identificação e registrar o valor líquido. |
| Créditos pequenos sem origem na planilha | Comprovantes anteriores e justificativas identificaram parte dos créditos como ressarcimentos. A pendência passou a pedir a escrituração dos créditos e do rendimento. Outro crédito de valor coincidente ficou por confirmar. |
| Fatura com identificador recorrente ou “Nosso Número” | Compare mês, vencimento, fornecedor, documento da cobrança, valor e débito. O mesmo código pode aparecer em meses distintos. A troca da referência fiscal deve preservar o registro e o histórico da despesa. |
| Dois pagamentos de mesmo valor | Referências e horários bancários confirmaram dois débitos. Os comprovantes disponibilizados repetiam a mesma cobrança. Cada pendência passou a pedir o documento da própria operação. |
| Pix devolvido | Relacione o débito e o crédito. Se a devolução for integral, o efeito líquido é zero. Despesas de mesmo valor em outro programa exigem confronto do beneficiário e do documento antes de qualquer vínculo. |
| Planilha com fórmula incompleta e consolidação assinada | A fórmula começava depois da primeira linha de item. Registre a célula e a faixa corretas e reconheça a consolidação assinada já apresentada. |
| Valor líquido correto com diferença no documento | Desconto, retenção ou ajuste respaldado pode explicar o débito. Ainda pode existir erro próprio na pesquisa de preços ou no Demonstrativo. Refaça o cálculo e indique a correção do documento pertinente. |
| Demonstrativo informa recursos próprios e o Pix indica o CEC | Compare a conta pagadora no comprovante com a escrituração e com o extrato. Procure eventual lançamento no mês seguinte, justificativa ou recomposição antes de decidir. |
| Itens de consumo e bens na mesma nota | Some a parcela de capital conforme o item. Confira a etapa do inventário e o vínculo existente. Número de processo, documento assinado e tombamento são evidências de etapas distintas. |
| Arquivo tem “Investimento” no título | A primeira página pode mostrar conta corrente. Classifique pelo título bancário, conta, competência, saldos e dados do fundo. |

[Registro original dos aprendizados](../../continuity/metodologia-auditoria-documental-radar-pdde.md).

## Caderno incorporado da frente Plus

[Caderno de aprendizado operacional — 28/11/2026](CADERNO_2026-11-28.md). Registro histórico complementar: técnicas de leitura, julgamento crítico, autoria, prevenção de efeitos indiretos na bonificação, recuperação de falhas e cobertura. Aplicar diretrizes vigentes; não converter caso isolado em precedente automático.

## Lições da rodada de 28/11/2026, 19h15

- **Reuso de data de modelo:** data da solicitação patrimonial pode anteceder nota/pagamento embora descrição e valores estejam corretos. Tratar como inconsistência formal, não imputar irregularidade de compra. Reconhecer formulários assinados já existentes; não repetir cobrança. Confirmado pelo proprietário.
- **Arquivo duplicado em outra ação:** nome/pasta não provam vínculo; a NF 222 PROEC foi encontrada também em Adolescências, onde a NF 156 é declarada. Procurar complementos; não inferir automaticamente que a escola deixou de enviar.
- **Realocação justificada e fórmula incompleta:** verificar quantidade × preço por unidade. Economia de transporte aplicada a duas oficinas, justificativa assinada e valores conciliados; não criar pendência pela realocação isoladamente. A consolidação de preços deve refletir o total de duas unidades, sem presumir dano.
- **Data de emissão ≠ competência:** NF emitida em setembro e Pix integral em outubro deve ser analisada na competência de pagamento. Não confundir outro débito do fornecedor com parcela, sem evidência.
- **Histórico JSONB:** details de administrative_logs é objeto JSONB, não texto. Primeira transação foi revertida; confirmar rollback, estrutura existente, nova gravação e hash protegido. Não contornar autoria. [Evidências da rodada](../relatorios/QUALIDADE_SETEMBRO_2026_RODADA_2026-11-28_1915.md).

## Caso real de recomposição e nota mista — 28/11/2026

[Joseph Bloch, setembro](../relatorios/QUALIDADE_SETEMBRO_2026_JOSEPH_BLOCH_2026-11-28.md): boleto 249,99, débito 255,14, depósito 5,15 com justificativa assinada, extrato e reaplicação comprovados. Encargos integralmente recompostos: não criar pendência remanescente pelo atraso. Registrar principal líquido sem perder a trilha do débito e recomposição. Nota mista de 948,32: 548,32 capital, 400 custeio; um único pagamento, dois componentes contábeis, patrimônio só dos bens. Propostas originais anteriores à compra e consolidação posterior não permitem presumir pesquisa tardia; diferenciar data de formalização e data das propostas. Conferir total das propostas, CNPJ e assinatura real; nome digitado não basta. Data impossível de formulário deve ser corrigida, sem imputar irregularidade da aquisição.

## Padrão de qualidade validado nas rodadas de novembro

[Execução operacional reproduzível — 29/11/2026](PADRAO_QUALIDADE_EXECUCAO_2026-11-29.md). Registro solicitado pelo proprietário: preparação, cobertura, conciliação, gravação, proteção da bonificação, recuperação de bloqueios, validação independente e critérios de encerramento; lições concretas e limites. Ler no início/retomada juntamente com os critérios vigentes, não como substituto deles.
