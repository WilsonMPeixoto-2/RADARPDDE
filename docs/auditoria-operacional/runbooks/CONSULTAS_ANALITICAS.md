# Consultas analíticas imediatas do RADAR — procedimento de execução por agentes

[Executar consultas reproduzíveis](../../radar-intelligence/CONSULTAR.md) para posição vigente, corte histórico, comparação por ID, validação de comprovantes antes de minutas, documentos e conferência de versões. Os exemplos abaixo são consultas específicas. A contagem bruta de abertas com a escola inclui textos de providências internas e pode reunir vários vínculos do mesmo documento.

**Direção aprovada:** [ADR-057 e complementação de 29/11/2026](../../DECISION_LOG.md#adr-057--gestão-analítica-e-inteligência-operacional-do-radar). **Natureza:** procedimento operacional de leitura/análise, não contrato de funcionalidades novas, não missão de auditoria nem autorização de escrita. Reutilizar [modelo canônico](../../reference/SYSTEM_CANONICAL_MODEL.md), [decisões operacionais](../DECISION_LOG.md), [estado da auditoria](../CURRENT_STAGE.md), [registro de rodadas](../missoes/REGISTRO_DE_RODADAS.md), [índice de relatórios](../relatorios/README.md) e [RADAR](RADAR.md).

## 1. Regra central

A pergunta de trabalho deve ser respondida agora, no alcance das fontes acessíveis e autorizadas. Não aguardar nova tela, biblioteca, módulo ou integração. O site continuará evoluindo em frente independente. Não iniciar auditoria de documentos, alterações no RADAR, migrations, alterações de permissões, envio de e-mail ou escrita em SharePoint por inferência de pedido de consulta. O usuário pode solicitar rascunho para revisar; um rascunho não comprova contato.

## 2. Fontes e recortes

Para localizar a cobertura e a data de uma posição anterior, abra o [registro de rodadas encerradas](../missoes/REGISTRO_DE_RODADAS.md#rodadas-encerradas). O [procedimento de consulta](OUTLOOK_DRIVE_E_MEMORIA.md) orienta a leitura das evidências do Outlook e do Bloco 2. Para pendências atuais, use `public.pendencies` e a hora da consulta. Para comparar posições ou atualizar a conferência das planilhas, confirme a data de corte e as versões de origem.

| Pergunta | Fonte primária | Complemento |
| --- | --- | --- |
| Pendências atuais, reanálise, histórico e contatos | Supabase/RADAR atual, leitura autorizada | Decisões, relatórios e checkpoints para contexto |
| Despesas cadastradas, bens e vínculos | Registros canônicos atuais e IDs | Relatórios anteriores e originais para evidência fiscal |
| Repasse efetivo, pagamentos comprovados, saldo e rendimento | Extratos CC/investimento e demais comprovantes autorizados; evidência documental já preservada e identificada | Relatórios Word e fichas individuais; confrontar RADAR e demonstrativos |
| Cobertura e evolução de uma rodada | Checkpoint, registro de rodadas, versão do relatório | RADAR para posição vigente; originais para dúvidas materiais |

Conferir escopo de escola/CRE/RA, programa e ação, competência de origem, exercício, data de corte e situações. Não misturar automaticamente as 27 escolas de XXXI RA com todo o cadastro. A lista de programas do banco contém ações integradas; confirmar agrupamento do Qualidade no contrato e cadastro, não usar filtro textual por nome inexistente ou assumir que todo legado sem ação pertence ao Qualidade. Distinguir escopo de análise, registro e verificação. Se o pedido não delimitar período ou escola, usar recorte razoável explicitado, sem solicitar dados já disponíveis. Verificar conexão e identidade autorizada; se fonte privada inacessível, responder a parcela comprovável e indicar lacuna. Não presumir que os relatórios detalhados de todas as contas estão no GitHub público.

## 3. Fluxo de análise e entrega

1. Interpretar a decisão operacional que o usuário precisa tomar. Recuperar as regras vigentes e confirmar as dimensões do recorte.
2. Consultar o RADAR/Supabase com operações somente de leitura; agrupar no PostgreSQL quando útil. Respeitar capacidades e limites de acesso, sem ampliar permissões ou usar credenciais de administração como identidade de operador. Não carregar dados pessoais ou bancários desnecessários.
3. Recuperar evidências já analisadas em GitHub, Biblioteca e relatórios autorizados. Identificar versão, competência, cobertura e fonte; buscar os originais somente quando necessário à conclusão e com acesso autorizado.
4. Cruzar por identificadores canônicos de escola, programa/ação, competência, despesa, pendência e evidência. Não juntar por nome/valor isolado. Conferir unicidade, campos ausentes, datas, totais, correspondência entre resumo e detalhe e divergências entre fotografia documental e banco atual.
5. Entregar informação acionável em linguagem natural: síntese, tabela ordenada, gráficos/visualizações quando úteis, filtros explícitos, próximos atos, fontes e ressalvas. Se solicitado, entregar Word .docx ou Excel .xlsx real e verificável; não apenas link de compartilhamento. Gerar rascunhos de e-mail por escola com ocorrências abertas sob sua responsabilidade, agrupadas por competência/programa, sem destinatário inventado e sem marcar contato como realizado.
6. Se o método for novo ou útil para futuros agentes, registrar definição da consulta, fonte, recorte, critérios, validações, limitações e eventual melhoria de produto na trilha remota apropriada. Não publicar dados institucionais individualizados, credenciais, documentos restritos, identificadores bancários ou resultados que exijam ambiente privado. Manter resultado detalhado na conversa/arquivo autorizado; não criar fonte de verdade concorrente.

## 4. Perguntas que podem ser respondidas com os dados atuais

- Pendências abertas por escola/programa/competência, ranking e distribuição por documento/erro; separar Aguardando reanálise; resolvidas e canceladas em histórico, não cobrança.
- Lista de ocorrências para cobrança da escola, histórico de contatos, tempo desde abertura/última providência, reanálises pendentes. Não chamar de prazo vencido sem data/regra comprovada. Prazo de bonificação não substitui prazo de regularização.
- Despesas registradas por escola, competência, programa/ação e tipo; inconsistências documentais e vínculos com patrimônio; registros provisórios ainda não identificados em recorte próprio.
- Cobertura das auditorias, lacunas de documentação, evolução e próximos atos a partir das fichas e checkpoints, sem confundir ausência de registro com ausência de despesa.
- Relatórios gerenciais em diferentes recortes; valor registrado versus pago/comprovado; recursos recebidos, saldo e rendimentos **na parcela documental conciliada**.

## 5. Consultas reutilizáveis: exemplos verificados em leitura

Antes de executar, conferir esquema e permissões atuais, substituir parâmetros pelo recorte solicitado. Exemplos ilustram o Básico setembro–novembro/2026 **em todo o cadastro autorizado**, não o grupo de 27 escolas. Não gravar os resultados institucionais neste arquivo.

```sql
SELECT competence_origin, status, next_actor, count(*) AS occurrences,
       count(DISTINCT school_id) AS schools
FROM public.pendencies
WHERE program_id = 'BASIC'
  AND competence_origin IN ('2026-09','2026-10','2026-11')
GROUP BY competence_origin, status, next_actor
ORDER BY competence_origin, status, next_actor;
```

Somar situações somente dentro da mesma granularidade; não somar escolas distintas entre meses como se fossem escolas únicas. Ativas: Aberta e Aguardando reanálise. Para cobrança, selecionar apenas Aberta sob responsabilidade da Escola. O filtro por responsável sozinho pode incluir casos históricos resolvidos/cancelados com responsável legado. Conferir contagem direta e por agrupamento.

```sql
SELECT competence_id, count(*) AS records, count(amount) AS with_amount,
       count(DISTINCT school_id) AS schools_with_records,
       sum(amount) AS registered_amount
FROM public.registered_invoices
WHERE program_id = 'BASIC'
  AND competence_id IN ('2026-09','2026-10','2026-11')
GROUP BY competence_id
ORDER BY competence_id;
```

Quantidade e soma de despesas **cadastradas** não representam pagamento comprovado nem execução financeira integral. Para detalhes, verificar tipo, vínculo, valor e identidade da despesa. Em Qualidade, não somar movimento provisório identificado com despesa correspondente. Verificar pagamentos parciais, descontos, recomposições, estornos, encargos e transferências.

## 6. Gestão financeira antes da implementação nativa

Levantar as fontes de evidência por escola, programa/conta, mês e data de corte. Exemplos documentais existentes: [rodada Qualidade setembro](../relatorios/QUALIDADE_SETEMBRO_2026_RODADA_2026-11-29_0022.md) registra saldos de aplicação, rendimentos e débitos conciliados em parte das escolas; [consolidação novembro](../handoffs/QUALIDADE_NOVEMBRO_2026_GRUPO_4_BUSINESS_2026-11-29.md) distingue total fiscal registrado de pagamento comprovado e explicita acervo incompleto antes do fechamento. Reutilizar o que estiver efetivamente documentado; não projetar valores faltantes nem repetir a auditoria completa para cada pergunta.

Matriz de análise sugerida: escola | programa/conta | período/corte | saldo inicial confirmado | créditos FNDE | outros créditos/rendimentos | pagamentos conciliados | estornos/recomposições | saldo CC final | saldo investimento final | saldo total confirmado | fonte/página | cobertura | observações. Valores desconhecidos = não confirmados, não zero. Saldos de conta compartilhada de Qualidade não devem ser atribuídos a cada ação sem evidência; aplicações/resgates internos não contam como nova entrada/saída do recurso consolidado. Distinguir saldo bancário de disponibilidade normativa/compromissos e saldo inicial de repasse do período. Para percentual de execução definir denominador, período, tratamento de rendimentos/estornos e cobertura; não inferir execução só pela soma fiscal. Quando apenas alguns extratos forem comprovados, mostrar cobertura e resultado parcial, não ranking completo.

### Memória financeira para consultas

As orientações abaixo preservam o método discutido no PR #587. Exemplos de pilotos dependem de escopo e autorização próprios; sua integração documental não abre uma nova tarefa nem implementa funcionalidades do RADAR Intelligence.

Comece por uma escola e uma competência com extratos completos de conta corrente e aplicação. Reaproveite a conciliação e o julgamento técnico anteriores, e consulte a evidência indispensável à pergunta. A resposta pode reunir documentos fiscais, pagamentos, saldos, conciliação, retificações e pendências já analisados.

| Pergunta | Evidência e critério |
| --- | --- |
| Onde consta o pagamento? | Localize a despesa pelo ID, documento e escola. Ligue a linha do extrato e o comprovante à página do fiscal e à linha do demonstrativo. Exiba emissão, débito e competência quando forem diferentes. |
| Qual era o saldo no período? | Confronte conta corrente e aplicação, com as duas datas de posição, e reconcilie entradas, saídas externas e rendimento líquido. Preserve a cobertura de cada extrato. |
| Por que entrou esse crédito? | Use a linha do extrato para valor, data e pagador. Ligue a fonte que fundamenta a classificação, como referência do repasse, justificativa de recomposição ou comprovante de estorno. Mostre classificação em aberto quando a origem permitir apenas confirmar o crédito. |
| O que mudou e quando? | Compare o registro e a conclusão técnica entre cortes. Preserve ID, versão, data do fato, data da observação e data da retificação. Para um vínculo novo, cite as evidências que o sustentam. |

Registre as referências com identificador de fonte, período, versão e página ou célula. Uma despesa pode ter parcelas e um débito pode quitar mais de um documento. Uma nota mista pode ter componentes de custeio e capital. Mantenha as duas pontas do resgate ou da aplicação como uma transferência interna. Atribua despesas à ação com evidência, especialmente quando a conta do Qualidade for compartilhada. Garanta que cada saída entre uma vez no total.

Para uma consulta anterior, use a conclusão do corte pedido. Para situação atual, confronte os registros vigentes e confira a fonte necessária. A relação entre o pagamento e o documento fiscal permite localizar o que foi pago. A decisão técnica e o estado da pendência indicam o que ainda precisa de providência.

Para testar o método, use um caso com extratos integrais e outro com lacuna documental. Inclua perguntas sobre valores iguais em datas diferentes, um crédito com identificação parcial, uma alteração cadastral e uma despesa com mais de uma categoria. Compare as respostas com os originais e as decisões anteriores. Registre cobertura, referências válidas, documentos reabertos, tempo e pontos que exigiram análise humana. Guarde os dados da amostra e as evidências nos destinos privados autorizados.

## 7. Produtos e evolução

Usar recursos disponíveis no ChatGPT para consulta, cruzamento, cálculo reproduzível, visualização e relatórios; usar JavaScript/Python/SQL e bibliotecas do projeto quando adequados, sem instalar dependências na aplicação por uma consulta isolada. Aproveitar ExcelJS nas exportações Excel nativas, ferramentas de documento para Word, Data para análise/visualização quando acessível. O formato de entrega depende do pedido: resposta imediata, tabela/visualização, relatório ou arquivo. Os agentes devem explicar o resultado, não expor complexidade de consulta desnecessária ao controlador.

Exemplos de pedidos: “Mostre as pendências abertas do Básico de outubro por escola e prepare os textos de cobrança”; “Mostre os gastos registrados de setembro a novembro e separe o que tem comprovação bancária nos relatórios”; “Levante os saldos confirmados do Qualidade de setembro com indicação das escolas sem evidência”; “Mostre bens vinculados a despesas ainda aguardando inventariação”; “Compare a evolução das pendências e mostre quais exigem minha ação”. Nenhuma dessas solicitações autoriza alteração de registros ou envio.

A cada consulta recorrente, considerar se vale transformá-la em funcionalidade do site sob G01–G08. Aproveitar o aprendizado e os layouts aprovados, sem confundir protótipo do ChatGPT com tela implementada. Validar a utilidade com o usuário antes de iniciar desenvolvimento. A consulta atual não deve depender desse desenvolvimento.
