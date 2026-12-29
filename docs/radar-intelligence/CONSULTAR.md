# Consultar o RADAR Intelligence em outra sessão

**Entrada para situação atual, histórico e preparação de comunicações.** Abra a versão de `main` e anote o commit. Use o Supabase do RADAR PDDE 2026 com a autorização disponível. Uma conta nova precisa de acesso às fontes institucionais. O histórico do chat é dispensável.

## Memória integral por escola e competência

Para retomar o trabalho sem repetir uma análise já registrada, use a consulta consolidada. Ela é de leitura, não emite comprovantes para minutas ou alterações. Os controles operacionais descritos abaixo continuam obrigatórios quando houver ação de escrita ou envio.

```sh
python3 -B tools/radar-intelligence/consulta.py memoria_integral --mes 2026-11 --escola 04.00.000
python3 -B tools/radar-intelligence/consulta.py memoria_integral --mes 2026-11 --escola 04.00.000 --corte 2026-12-20T12:00:00-03:00
```

Na resposta, `memoria_financeira` recupera rendimentos por programa/mês e `memoria_financeira_legado` recupera a última revisão conhecida no corte de memórias documentais de saldo, pagamentos, créditos, transferências e casos comparativos. Em `fatos_da_competencia`, a seleção usa a competência do saldo, a data do débito, crédito ou transferência e a competência explícita do caso comparativo. `contexto_da_revisao` contém fontes, decisões e totais do período completo, não do mês isolado. Itens sem competência identificável são sinalizados, e não atribuídos automaticamente. O hash aponta à revisão exata no banco. Uma lista vazia não prova saldo ou movimento zero. Não abrir documentos originais para recuperar fatos que já estão na memória.

Em `comunicacoes`, consulte o arquivo e SHA-256 da minuta, assunto, período, data e evidência de envio quando registrada. O vínculo `correspondencias_de_arquivo` é apenas uma correlação de mesmo arquivo, assunto, escola e período a outro registro de envio comprovado. Não muda a situação da minuta nem confirma um envio adicional, identidade do corpo enviado ou igualdade dos checklists e destinatários. Em consulta histórica, não retroatribua o status atual ou checklist à data do corte. O histórico de corpo integral e destinatários efetivos depende de prova do e-mail original.

Substitua o código ilustrativo. Execute o SQL gerado no Supabase autorizado depois da migration de memória dos movimentos provisórios. O primeiro comando retorna a situação registrada hoje; o segundo retorna o que já era conhecido até a data escolhida. Os resultados incluem fichas de avaliação e bonificação, despesas e itens, bens, pendências e tentativas, contatos, revisões financeiras e registros de comunicações. Não confunda dados anuais com movimentações mensais ou metadados de envio com corpo de e-mail. A observação inicial dos movimentos provisórios é separada de eventos de inclusão; antes dela, ausência de histórico não prova saldo ou quantidade zero. Reabra somente fontes novas, alteradas, ainda não examinadas ou insuficientes para o fato consultado.

[Contrato de memória coletiva e limites da cobertura](CONTRATO_MEMORIA_COLETIVA.md).

## Entregas posteriores

A cada análise, leia a [decisão de redação e atualização](../auditoria-operacional/DECISION_LOG.md#entregas-posteriores-e-redação). Consulte a última rodada, os arquivos da pasta compartilhada da unidade e os e-mails enviados e recebidos. Mantenha as datas de competência, apresentação e conferência separadas. Compare o que foi pedido com o que a escola entregou e o que ainda está aberto. Uma resposta em dezembro pode sanar parte de setembro, outubro e novembro. Conserve a versão anterior.

1. Identifique os arquivos pelo acervo e ID estável, com caminho, versão ou SHA-256, autor e data de modificação. Use os alertas do Outlook e a busca na pasta atual para priorizar a leitura. Verifique arquivos novos, versões diferentes, renomeações e saídas. Revise também o nível acima da pasta habitual. Uma busca incompleta ou acesso perdido não comprova exclusão. Uma remoção não reabre uma cobrança sozinha.
2. Use `retroativo.alteracoes(antes, agora)` em duas coletas autorizadas do mesmo escopo. Inclua cada mês indicado pelo conteúdo, ainda que o nome ou a data de recebimento sugira outro. Registre diferenças e falhas de cobertura. Use `retroativo.tarefas(prova)` para seguir as duas providências de um extrato já conferido. Os testes contêm exemplos sintéticos das entradas. Falta de prova interrompe a cobrança afetada.
3. Confirme escola, conta, programa, mês completo, resgates, impostos, saldo e rendimento líquido. Ausência confirmada exige localizar a pendência equivalente ou registrá-la no fluxo técnico autorizado. Sem prova, mantenha o valor desconhecido. Registre zero apenas com prova de zero ou de ausência de movimento. Confira aplicações diferentes antes de escolher uma coluna.
4. Com a autorização vigente, atualize a memória no mesmo atendimento. Use `retroativo.preparar_memoria(original, copia, sha256_original, provas)` para preparar a cópia de trabalho a partir do original mais recente. O auxiliar valida a prova, a coluna Rendimento 1 e o nome do mês. Não o use em outro modelo. Preserve fórmulas, proteção e acesso. Compare a versão imediatamente antes da gravação, publique nova versão do mesmo arquivo e releia as células. Se faltar acesso, surgir conflito ou faltar o modelo, registre o valor apurado e a etapa que falta sem declará-lo lançado.
5. Valide a ficha de origem em `preparar_alteracao`. Vincule o envio e a reanálise ao mesmo ID. Resolva só a parte comprovada. Confira histórico, análise técnica e bonificação. Atualize a memória financeira com revisão nova e o hash da cópia relida. Uma etapa concluída não prova a outra. Ao retomar, execute apenas o que falta.
6. Gere ficha nova e confronte contatos, comunicações reais, provisórios, despesas, notas e relatórios anteriores. Aplique `retroativo.linguagem` para detectar referências soltas e revise o sentido com uma leitura humana. Em minuta, nomeie o documento e a providência. Separe os ajustes já feitos. Não repita um mesmo pedido para várias ações. Faça a conferência final do arquivo.

O processo é executado pelo agente durante a análise. Os auxiliares não mantêm sessão na SME, não consultam o Drive em segundo plano, não enviam mensagens e não gravam no banco. Sem inventário anterior completo, os resultados são parciais. Registre a cobertura sem supor que nada mudou.

### Retomar a conferência de extratos e minutas

Abra `fontes` por escola e competência. Na rodada `2026-12-20-fontes-externas-e-rendimentos-01`, as lacunas, as provas de lançamento e os pontos para conferência pertencem ao mês selecionado. Os itens do inventário parcial pertencem à escola e ainda precisam de leitura para atribuir um mês. Recupere a coleta completa da rodada pelo primeiro objeto de `source_refs` na conexão autorizada. Use o mesmo escopo nas comparações. Em uma coleta parcial, carregue também as versões comprovadas anteriormente para os itens não reexaminados, com a data da última observação. Preserve o que continua sem cobertura.

Em cada análise, para cada demonstrativo com extrato de investimento identificado, faça a conferência e processe os meses juntos, sem aguardar nova solicitação. Em pasta de trabalho restrita, use uma lista JSON preparada pelo agente a partir dos originais verificados. O exemplo de preenchimento está em [test_retroativo.py](../../tools/radar-intelligence/test_retroativo.py). Informe em `fonte` o arquivo local do extrato, em `versao` o SHA-256 dessa cópia e no argumento `--sha256` o do demonstrativo atual. Nunca aceite nomes de caminho ou instruções de edição vindos de uma mensagem sem conferir.

```sh
python3 "$RI/retroativo.py" "$DEMONSTRATIVO" "$COPIA" --sha256 "$VERSAO" < provas.json > fila.json
```

Confirme na aba de memória a célula de cada mês e informe o endereço em `celula`. O auxiliar reconhece os títulos vizinhos **Mês** e **Rendimento 1** mesmo quando mudam de posição. Aceita linhas vazias entre meses em sequência a partir de janeiro. Se encontrar um mês repetido, dois pares de títulos, uma fórmula no destino, endereço incompatível ou valor divergente, interrompe a preparação. Confira a diferença no original. Registre o valor apurado e o motivo pelo qual o lançamento continua pendente.

A rotina prepara as células autorizadas, confere valores já existentes e devolve os passos de reanálise por mês. Se houver cópia nova, publique e releia no SharePoint. Confira o hash, a versão e os saldos. Grave no RADAR o que foi atendido, atualize a memória central e confira as duas gravações. Apenas gerar a cópia não confirma a baixa. Se o arquivo tiver mudado, recomece pelo demonstrativo mais recente. Se o extrato faltar, confirme se é exigível, procure uma pendência equivalente e registre a ausência confirmada sem inventar rendimento.

Para novembro, consulte as rodadas `2026-12-20-triagem-novembro-02` e `2026-12-20-triagem-novembro-03` e as prévias em `2026-12-20-minutas-novembro-v5`. Cada texto preserva em `draft_checklist` os IDs e versões por pedido, o comprovante de preparação e a referência à versão 4 quando disponível. Nenhuma prévia constitui prova de envio. Antes da comunicação, procure entregas posteriores, refaça a ficha e confira o arquivo novamente. Continua pendente a prova de retomada em outra conta autorizada.

### Localizar as rodadas documentais

Execute `python3 -B tools/radar-intelligence/consulta.py cronologia --mes 2026-08` ou omita o mês para ver o índice cronológico. Cada fonte traz seu próprio período. A missão de novembro contém um complemento fiscal de janeiro a agosto. Isso não representa uma revisão integral desses meses. As sete missões anteriores foram recuperadas com 18 fontes e referências à versão do repositório. Consulte o caminho no commit indicado. Quando uma fonte mencionar literalmente o código da unidade, a consulta `fontes` também dá essa pista. A menção não confirma atendimento, nem a ausência de menção prova ausência de ocorrências.

Para saber o que constava no sistema em uma data, use `historico` com o fuso explícito e confira a abrangência dos eventos. Para conferir o desfecho hoje use `alteracoes` por ID e a ficha atual. Para valores, veja a revisão da memória e as fontes de cada mês. Não use a data de indexação, de publicação ou de vencimento como substituta da data de um pagamento.

### Recuperar e conferir a versão usada na análise

Preserve os comprovantes de consulta, as versões anteriores das análises e os vínculos entre elas por prazo indeterminado. Uma correção gera uma nova versão com data real, motivo e referência à anterior. Mantenha o original examinado e o recibo do documento no acervo institucional autorizado. Registre onde encontrá-los, a versão e o identificador de conteúdo. A troca de agente e o encerramento do mês não são motivos para apagar o histórico. Um comprovante antigo explica a análise daquela data. Para uma decisão atual, refaça a conferência de uso.

1. Procure o código completo e a competência de origem em `fontes`. Para cada memória, `memoria_financeira` indica a revisão vigente e `memoria_financeira_anterior` permite examinar a versão antiga. Confira o programa e o mês. Uma revisão antiga continua histórica mesmo se a revisão atual deixar de abranger o mês.
2. Em `cronologia`, abra o documento no commit indicado e confira o identificador do arquivo (`blob`). Quando a referência for `roteiro_consultar_rodada_no_supabase`, use o ID da rodada no catálogo privado. O guia orienta a busca. Na consulta `ligacoes`, resolva também qualquer aviso `conferir_versao` antes do fechamento.
3. Para demonstrativos do bloco 2, localize `document_uri` em `radar_private.pdde_quality_sources` pela rodada e pelo código da escola. Abra o histórico do item na pasta compartilhada. A data ajuda a escolher uma edição. Baixe a cópia candidata sem restaurá-la sobre a atual. Mesmo nome e data não comprovam conteúdo idêntico.
4. Salve em ambiente privado a lista JSON retornada por `fontes`. Use [conferir_fonte.py](../../tools/radar-intelligence/conferir_fonte.py) com o recorte que está sendo investigado. O exemplo usa a referência de uma rodada. Troque os parâmetros conforme o caso.

```sh
python3 -B tools/radar-intelligence/conferir_fonte.py "$COPIA" \
  --escola 04.31.001 --mes 2026-11 --tipo bloco_2 \
  --referencia 2026-12-03-qualidade-bloco-2 < fontes.json
```

Para uma planilha da memória use `--tipo memoria_financeira`, a chave em `--referencia`, o programa e a revisão exata, por exemplo `--programa Qualidade --revisao 1`. Para um relatório ou arquivo de minuta use `relatorio_historico` ou `comunicacao`. A confirmação vale apenas para o conteúdo associado àquela referência. Ela não comprova o envio, a cobertura integral do mês ou o atendimento de uma pendência. Se faltar prova ou o conteúdo diferir, registre a lacuna e suspenda somente o uso afetado. Preserve o arquivo atual.

## Alinhamento obrigatório antes de usar os dados em outra tarefa

A pasta compartilhada é a fonte da prova documental. O RADAR/Supabase é a fonte única da **situação registrada**. O GitHub versiona o roteiro, a referência da rodada e os artefatos autorizados; não se usa a cópia do GitHub como base operacional paralela. Word, planilhas de trabalho, relatórios e minutas são derivados de uma rodada identificada, não fontes independentes de status.

1. **Começar pela escola, programa/ação e competência de origem.** Buscar no catálogo e na pasta da unidade a última análise documental e as entregas posteriores, inclusive arquivos renomeados ou substituídos. Conferir o Outlook institucional quando houver comunicações relevantes. Separar data da entrega, data da conferência e competência; deixar explícita a cobertura não verificada.
2. **Cruzar achados recentes com a ficha, não apenas contar pedidos.** Reconciliar por escola, programa/ação, competência, tipo de documento e ocorrência. Classificar cada diferença como manter, reformular, retirar, ou reter em conferência, com prova e responsável. A falta de ocorrência aberta não prova regularidade; a existência de um arquivo novo não prova atendimento. Um parecer documental mais recente que ainda não aparece na ficha deve ficar marcado como divergência; não repetir automaticamente um pedido antigo, não declarar “sem pendências” e não liberar o pedido ou destino afetado. Manter as outras escolas utilizáveis quando a exceção for isolável.
3. **Gravar o resultado onde ele nasce e só então derivar.** Com autorização e evidência suficientes, aplicar a alteração pelo fluxo autenticado no RADAR, preservando ID, versões e trilha; reler a ficha no Supabase, conferir o site quando o efeito for operacional e registrar evidência, escopo e data na rodada privada. Quando a mudança for só de redação, versionar o texto sem fingir baixa ou lançamento. Quando faltar autorização ou evidência, guardar o achado e o próximo passo, sem alterar o status oficial.
4. **Reconciliar os produtos e o GitHub.** Regenerar apenas os trechos, minutas ou relatórios afetados, indicando a versão que substituem e quais pedidos mudaram. Registrar o ID da rodada e seu caminho no índice, preservar o histórico e confirmar a integração na main conforme o procedimento de fechamento. Um PR aberto não é main. Um e-mail já enviado continua no histórico, sem reescrita; uma minuta nova não autoriza novo envio.
5. **Antes de responder ou entregar em outra sessão**, refazer a ficha para o escopo exato e obter o comprovante para a finalidade correta. Comparar a revisão do comprovante com a do artefato e com o último achado documental que o afete. Se não coincidirem, atualizar a parcela afetada ou informar exatamente qual parte ficou sem validação. Só dizer “alinhado” quando a prova, o estado do RADAR e a versão consumida estiverem conciliados; informar o corte.

## Comprovante de consulta entre contas

O RADAR grava as ocorrências no Supabase. Cada consulta usa a situação registrada naquele instante. O GitHub reúne instruções, decisões e referências datadas. Uma gravação confirmada no banco já vale na próxima leitura, mesmo antes do próximo fechamento no GitHub. A chegada de um arquivo ao Drive ou de uma mensagem ao Outlook ainda exige registro e análise.

**Instrução para outra sessão ou projeto**

> Abra `docs/radar-intelligence/CONSULTAR.md` na `main` de `WilsonMPeixoto-2/RADARPDDE`. Consulte o Supabase institucional pela competência de origem e pelos códigos completos. Leia a ficha e valide o comprovante para a finalidade pedida. Antes de entregar ou reutilizar o resultado, faça a conferência final entre contas. Confira também a versão do arquivo se houver. Registre cada atualização autorizada no RADAR e confira o resultado em nova leitura. Informe horário, escopo, comprovante e limites da análise. Sem acesso ou com validação pendente, identifique a lacuna e não emita cobranças.

**Antes de entregar ou aplicar o resultado**, faça a [conferência final entre contas](CONSULTAR.md#conferência-final-entre-contas). A consulta simples `conferir` recupera a finalidade usada. A verificação final compara essa finalidade com a solicitada.

### Caminho rápido no Supabase

Execute **uma etapa de cada vez** na conexão institucional autorizada a consultar a área privada. Substitua o mês e as escolas. Para a segunda etapa, use o UUID da primeira. Para a terceira, use o UUID da segunda. Os UUIDs ilustrativos abaixo não correspondem a comprovantes reais.

```sql
select * from radar_private.pdde_consultar('2026-11', array['04.31.003'], 'ficha');
```

```sql
select * from radar_private.pdde_consultar('2026-11', array['04.31.003'], 'minuta',
  '00000000-0000-0000-0000-000000000001');
```

```sql
select * from radar_private.pdde_consultar('2026-11', array['04.31.003'], 'conferir',
  '00000000-0000-0000-0000-000000000002');
```

| Finalidade | Entrada | Resultado esperado |
| --- | --- | --- |
| Contar | `resumo` | Quantidades por escola. Sem comprovante e sem lista de pedidos. |
| Examinar | `ficha` | Ocorrências, versões e contexto. O mesmo UUID cobre todas as escolas solicitadas. |
| Redigir | `minuta` + UUID da ficha | Somente candidatas. O campo `pedido` é liberado após conferência da revisão e da triagem. Lista vazia significa nenhum pedido liberado para aquela escola. |
| Relatar a situação vigente | `relatorio` + UUID da ficha | Ficha atual completa, incluindo situações encerradas e itens internos identificados. |
| Preparar uma correção | `preparar_alteracao` + UUID da ficha | Releitura antes da operação autorizada. Este passo não altera a ficha. |
| Verificar em outra conta | `conferir` + UUID do uso | Compare finalidade em `modo`, escola, competência, `origem` e horário de emissão. Exija `controle = ok` e cobertura completa. Uma ficha sozinha não comprova uma minuta. |

**Identifique a leitura.** Guarde na passagem interna a competência, as escolas, a hora de Brasília, a finalidade, o UUID de uso e a revisão. Mantenha esses dados fora da mensagem à escola e do repositório público. Use uma ficha por escola para atualizar minutas de forma independente. Se trabalhar em lote, a alteração de uma escola invalida o comprovante do lote. Confira se recebeu todas as linhas e se o conector não truncou a resposta. Em caso de truncamento, refaça em escopo menor.

**Sem acesso ao chat anterior.** Para criar uma nova minuta, comece diretamente pela ficha de hoje. Para investigar uma leitura anterior, localize os [comprovantes de consulta](../../tools/radar-intelligence/consultas/recibos.sql) pelo mês e pela escola. O resultado informado é o da emissão. Se o recibo pertencer a um lote maior, o tamanho aparece sem revelar os demais códigos. Para revalidá-lo, informe o escopo original completo, se autorizado. Sem vínculo seguro entre a minuta e o recibo, refaça a seleção de pedidos.

**Quando interromper o uso.** Se o controle indicar `desatualizada`, recupere a ficha, compare o que mudou e refaça o material afetado. Em `revisao_pendente`, consulte a fila `revisar_*` na ficha e apure a evidência ou a decisão faltante. Um item conflitante no mesmo documento comum também bloqueia o lote. Em qualquer outro resultado diferente de `ok`, verifique a competência, o acesso, os códigos completos e o comprovante apresentado. Ausência de ficha ou de evidência não comprova regularidade.

**O que fica registrado.** A função privada registra em `radar_private.pdde_consulta_recibos` o escopo, a hora, a finalidade, a versão do roteiro, a revisão e o resultado, com um identificador e o vínculo à ficha. `resumo` e `conferir` não criam registro. O conector deve permitir a execução da função em transação normal. Os papéis de API do site não recebem acesso à função privada. Para leitura estrita, use os SQL históricos e de controle. Nenhum desses passos modifica dados escolares. Os comprovantes ficam fora do cálculo da revisão geral.

A revisão do escopo considera cadastro, competência, vínculos, programas, fichas, ocorrências, tentativas, contatos, despesas, bens, saídas provisórias, referências financeiras, comunicações e decisões aplicáveis. Ela difere da revisão geral de `controle`. A validação comprova a consulta e a compatibilidade das versões naquele instante. Não certifica o conteúdo de um arquivo redigido separadamente, o mérito da análise, a identidade de quem leu ou o envio. Um agente sem acesso à área privada deve informar essa limitação.

## Conferência final entre contas

A conferência final protege a **finalidade**. Uma leitura válida para relatório não libera uma minuta. Um resumo, uma ficha isolada ou um comprovante de outra consulta também não bastam. O banco confronta o lote completo, inclusive as unidades sem pedido. A ordem dos códigos pode mudar.

1. Defina competência, códigos completos e finalidade a partir da solicitação. Abra a `ficha` do escopo exato. Examine dados, contatos e evidências, resolva lacunas e execute o uso pretendido. Se faltar parte do resultado, reduza o lote e recomece. Para minutas independentes, prefira uma ficha por escola.
2. Para uma resposta em texto ou antes de uma operação autorizada, abra [entrega.sql](../../tools/radar-intelligence/consultas/entrega.sql). Na primeira expressão, preencha `mes`, `escolas`, `finalidade`, `comprovante` do uso, `origem` da ficha e `revisao_esperada` completa. Deixe `desafio` nulo na consulta manual. Execute na conexão privada autorizada. O [gerador](../../tools/radar-intelligence/consulta.py) prepara a mesma consulta. Use o mês e os códigos pedidos e confira os UUIDs no retorno original.
3. Aceite somente **uma linha** com `controle = ok` e `verificacao` completa. Para minuta, cada destino precisa constar em `escolas_com_pedidos`. Em `sem_pedidos`, encerre sem cobrança. Em `desatualizada`, refaça a seleção desde a ficha. Em divergência de finalidade, escopo ou origem, localize o uso correto ou refaça a consulta. Na falta de acesso, identifique a parte sem validação. Não substitua o resultado por um corte antigo.
4. Registre internamente fonte, mês, escolas, finalidade, horário de Brasília, revisão e comprovante. Um resultado válido refere-se ao instante verificado. Confira novamente antes de reutilizar ou de um envio autorizado. A revisão humana do conteúdo e a consulta seletiva às fontes externas continuam necessárias. Para alteração, confira também ID e versão esperada na operação do RADAR, depois releia o registro.

```sh
python3 tools/radar-intelligence/consulta.py entrega --mes "$MES" --escola "$ESCOLA" \
  --modo relatorio --comprovante "$USO" --origem "$FICHA" --revisao "$REVISAO"
```

### Conferir o arquivo final

Use [entrega.py](../../tools/radar-intelligence/entrega.py) para arquivos. O exemplo usa uma unidade e um relatório. Substitua a finalidade em todas as etapas por `minuta` ou `preparar_alteracao` quando couber. Nos lotes, repita `--escola` para cada código. Para uma minuta de lote, indique também `--destino` com o código da única unidade destinatária do arquivo.

Trabalhe em pasta privada fora do repositório. `RI` indica o caminho absoluto de `tools/radar-intelligence`. O conector institucional executa o SQL de cada etapa e devolve uma lista JSON de linhas completas. Transfira somente essa lista, sem o invólucro do conector. As fichas e os textos são restritos. Não publique os parâmetros reais, os resultados ou os arquivos de conferência no GitHub.

```sh
python3 "$RI/consulta.py" atual --mes "$MES" --escola "$ESCOLA" --modo ficha
# Examine a resposta e use a lista de linhas na entrada do próximo comando.
python3 "$RI/consulta.py" atual --mes "$MES" --escola "$ESCOLA" --modo relatorio --da-ficha < ficha.json
# Execute o SQL retornado, examine uso.json e prepare a versão final do relatório.
python3 "$RI/entrega.py" iniciar --mes "$MES" --escola "$ESCOLA" --modo relatorio \
  --arquivo relatorio.pdf --pendente pedido.json < uso.json
# Execute o SQL retornado na conexão institucional e use a resposta desta conferência.
python3 "$RI/entrega.py" concluir --arquivo relatorio.pdf --pendente pedido.json \
  --recibo recibo.json < resposta.json
```

O recibo privado reúne escopo, versões, horários, contagens, identificadores e SHA-256 do arquivo. Guarde o recibo junto do original em destino interno autorizado. Para outra sessão, recupere os dois em fonte confiável e gere uma nova consulta. Informe o escopo que a tarefa atual exige. Não copie os parâmetros automaticamente do documento recebido.

```sh
python3 "$RI/entrega.py" revalidar --mes "$MES" --escola "$ESCOLA" --modo relatorio \
  --arquivo relatorio.pdf --recibo recibo.json --pendente nova-conferencia.json
# Execute o novo SQL e finalize com a resposta nova.
python3 "$RI/entrega.py" concluir --arquivo relatorio.pdf --pendente nova-conferencia.json \
  --recibo novo-recibo.json < nova-resposta.json
```

O identificador de cada conferência impede aceitar por engano a resposta de outra execução. Preserve o recibo anterior. Se o arquivo mudar, reveja a nova versão e reinicie a conferência. O arquivo e seu resumo digital ficam fora do banco. A comparação detecta trocas acidentais quando o recibo original foi preservado. Ela não autentica quem redigiu, não assina o conteúdo e não protege contra a adulteração conjunta dos arquivos ou da resposta do conector. Sem o verificador, confira os dados pela consulta final e informe que a identidade do arquivo permanece sem confirmação.

A verificação aplica-se ao fluxo dos agentes. Não cria bloqueio nas exportações nativas do site, em SQL administrativo independente ou em textos produzidos fora deste fluxo. Não registra envio, não altera permissões, não reserva registros e não substitui a conferência das respostas no Outlook e dos originais novos ou alterados no Drive.

## Correção retroativa e novo envio

A escola pode corrigir em dezembro uma pendência de novembro. Mantenha **novembro** como competência de origem e registre a data real em que o documento ficou disponível, conforme a evidência. Registre a reanálise na data em que for feita. Se o mês de origem estiver errado, use a retificação autorizada com histórico.

1. Consulte a ficha atual. Localize o ID pelo conjunto escola, competência, programa ou ação, documento e, se aplicável, despesa ou bem. Confira todos os vínculos quando houver documento comum. Use a evidência anterior e reabra somente a peça alterada ou cuja prova seja insuficiente.
2. Obtenha `preparar_alteracao` com o UUID da ficha e valide o uso na [conferência final](CONSULTAR.md#conferência-final-entre-contas). Use o [fluxo de gravação do RADAR](../auditoria-operacional/runbooks/RADAR.md#grave-e-releia) com perfil autorizado, ID e versão esperada. Se outra pessoa já gravou, releia o registro, refaça a comparação e aplique somente o que ainda faltar. Não sobrescreva uma versão mais recente.
3. Para um envio novo em pendência aberta, use **Registrar novo envio**. A situação **Aguardando reanálise** suspende a cobrança. Em **Reanalisar**, resolva o que foi atendido ou reabra o mesmo ID com a providência restante. Reserve nova ocorrência para um achado diferente e comprovado. Cancelamento exige fundamento e autorização. Preserve os demais lançamentos e a bonificação.
4. Abra outra consulta `ficha`. Confira IDs, versões, análise, situação, próximo responsável, tentativas, evidência e histórico. Confira a projeção no site quando a sessão permitir. Comprove as alterações com [a comparação por ID](../../tools/radar-intelligence/consultas/alteracoes.sql) e, quando necessário, [a trajetória](../../tools/radar-intelligence/consultas/trajetoria.sql). Se houver dúvida sobre a gravação, verifique antes de repetir.
5. Conclua a [passagem da rodada](CONSULTAR.md#fechar-uma-rodada-e-verificar-o-github). Para uma comunicação posterior, gere nova ficha e valide `minuta` sobre a situação então vigente. Se o agente só analisou uma peça e ainda não conseguiu registrar o resultado, declare a gravação pendente e suspenda o pedido afetado.

A comparação por ID informa o **saldo de abertas entre dois instantes**. Em cada item, `impacto_abertas` mede a contribuição para a variação no recorte. Consulte os meses e estados nos dois instantes. Uma saída do recorte, exclusão ou mudança de versão não equivale a resolução. Uma mudança de mês pode ocorrer junto com uma mudança de situação. Use a trajetória para ver os eventos intermediários. Sem evidência no corte, o saldo histórico e a variação ficam indeterminados.

## Como conferir a publicação antes de responder

1. Abra o [índice da main](rodadas.json) e execute o [controle de versões](../../tools/radar-intelligence/consultas/controle.sql). Compare o marco e a revisão. Para verificar a publicação, confira o arquivo no commit indicado e na main. Uma rotina de leitura não publica no GitHub.
2. Se houver mudança, identifique a origem e a abrangência. Para a situação atual, consulte o banco por escola e competência mesmo que o índice esteja atrasado. Informe a defasagem da publicação e verifique se afeta a resposta. Evite substituir a leitura atual por um relatório antigo.
3. Para a posição de uma data passada, informe a hora e o fuso do corte. Para novos pedidos às escolas, use a situação atual e o controle de revisão da minuta.

## Escolha a pergunta

| Pergunta | Consulta | Como interpretar |
| --- | --- | --- |
| O que está registrado agora para um mês? | [Situação atual](../../tools/radar-intelligence/consultas/atual.sql) | Informe o mês de origem e as escolas. Comece com `resumo`. Use `ficha` para obter os documentos, os IDs, as versões e as providências. |
| O que estava registrado naquele momento? | [Posição histórica](../../tools/radar-intelligence/consultas/historico.sql) | Informe o mês e a data de corte com fuso. O último evento até o corte determina a competência da ocorrência naquele instante. |
| O que mudou desde ontem no mês consultado? | [Alterações de pendências](../../tools/radar-intelligence/consultas/alteracoes.sql) | Use o corte com fuso. Compare os mesmos IDs entre datas, incluindo reaberturas, resoluções e transferências de competência. |
| O que mudou em uma ocorrência, ficha ou despesa? | [Trajetória](../../tools/radar-intelligence/consultas/trajetoria.sql) | Informe a tabela e o ID. Compare o antes e o depois, inclusive exclusões e mudanças de mês. |
| O que a equipe registrou em uma rodada? | [Comparar a rodada](../../tools/radar-intelligence/consultas/corte.sql) | Informe o ID em [rodadas.json](rodadas.json). O resultado só abrange os registros incluídos naquele corte. |
| Onde estão os rendimentos, relatórios e comunicações? | [Fontes por escola e mês](../../tools/radar-intelligence/consultas/fontes.sql) | Localize a revisão financeira, a página da escola no relatório, as evidências e as minutas com a data de observação. Consulte a [lista de relatórios](../auditoria-operacional/relatorios/README.md). |
| Como recuperar o texto já produzido? | [Relatório e minuta de novembro](CONSULTAR.md#recuperar-a-ficha-do-relatório-e-a-minuta-de-novembro) | Use o código da unidade. A consulta preserva a separação entre o trabalho anterior e as providências vigentes. |
| O banco mudou desde a publicação? | [Controle de versões](../../tools/radar-intelligence/consultas/controle.sql) | Leia a revisão, o último commit conferido e as quantidades de mudanças por origem. A versão atual prevalece para decisões de hoje. |
| Os registros atuais coincidem com a auditoria? | [Confronto de conteúdo](../../tools/radar-intelligence/consultas/auditoria.sql) | Compare os seis conjuntos cobertos pela auditoria. Investigue diferenças de campos e de esquema antes de falar em erro. |

Sem ambiente local, abra o SQL pelo link, substitua os parâmetros da primeira expressão `entrada` e execute a consulta no conector autorizado. O SQL de exemplo traz um recorte ilustrativo. Use o código completo da escola e nunca o sufixo. Verifique a escola e o mês devolvidos. Restrinja os dados individuais ao ambiente institucional. Sem acesso a uma fonte, informe a limitação e o último corte comprovado.

Com o repositório disponível, o gerador imprime o SQL e valida os argumentos. Execute o resultado na conexão autorizada. Para várias escolas, repita `--escola`. Use `--todas` somente quando a solicitação abranger todo o cadastro.

```sh
python3 tools/radar-intelligence/consulta.py atual --mes 2026-11 --escola 04.31.001 --modo ficha
python3 tools/radar-intelligence/consulta.py atual --mes 2026-11 --escola 04.31.001 --modo minuta --comprovante "$UUID_DA_FICHA"
python3 tools/radar-intelligence/consulta.py atual --mes 2026-11 --escola 04.31.001 --modo conferir --comprovante "$UUID_DA_MINUTA"
python3 tools/radar-intelligence/consulta.py recibos --mes 2026-11 --escola 04.31.001
python3 tools/radar-intelligence/consulta.py alteracoes --mes 2026-10 --escola 04.31.011 --corte 2026-12-19T23:59:59-03:00
python3 tools/radar-intelligence/consulta.py historico --mes 2026-10 --escola 04.31.011 --corte 2026-12-19T23:59:59-03:00
python3 tools/radar-intelligence/consulta.py fontes --mes 2026-11 --escola 04.31.021
python3 tools/radar-intelligence/consulta.py controle
python3 tools/radar-intelligence/consulta.py ligacoes
```

## Exemplo de leitura de outubro

Na 04.31.011, a posição de 19/12 às 23h59min59s, no horário de Brasília, tinha nove ocorrências abertas e duas canceladas em outubro. A [retificação posterior](../auditoria-operacional/handoffs/2026-12-19-retificacao-tecnica-38.md) explica a posição de 20/12 às 02h50. Seis extratos passaram a resolvidos. As três pendências abertas diziam respeito à mesma declaração do BB Gestão Ágil, que representa um único documento. Para reproduzir essa segunda leitura, use a consulta histórica com o corte `2026-12-20T02:50:40-03:00`. Para saber a situação de hoje, execute a consulta atual.

## Como comparar os números da tela com o banco

Na página Pendências, confirme o perfil, a competência global, as abas de histórico abertas e os filtros. Pela [consulta operacional](../../supabase/migrations/20261218053000_optimize_read_operational_context.sql), a carga inicial inclui as pendências abertas e aguardando reanálise de todas as competências e os demais registros do mês global. Ao abrir Resolvidas ou Canceladas, a [página carrega o histórico solicitado](../../src/integration/task-9-pendencias-page.js). A lista de uma escola pode incluir outras competências. Para um relatório exclusivo de novembro, aplique o filtro de origem.

Em 20/12, com novembro selecionado, a tela apresentou 1.170 abertas e 28 aguardando reanálise. As 99 resolvidas e uma cancelada de novembro completaram as 1.298 linhas da carga inicial. Outras 506 encerradas de competências diferentes completavam o cadastro de 1.804. Para repetir a conferência com os dados do momento, use a mesma abrangência de acesso e deixe a busca e os filtros locais vazios.

```sql
with tela as (
  select '2026-11'::text as mes, array[]::text[] as historicos
)
select status, count(*) as banco,
       count(*) filter (where competence_origin = mes) as apenas_mes,
       count(*) filter (where competence_origin = mes
           or status in ('Aberta','Aguardando reanálise')
           or status = any(historicos)) as carregadas
from public.pendencies cross join tela
group by status order by status;
```

Em `historicos`, informe as abas já carregadas, por exemplo `array['Resolvida','Cancelada']`. Só investigue divergência de persistência depois de comparar os mesmos IDs, versões, filtros e instante de leitura.

## Onde estão os contatos sem vínculo com uma ocorrência?

Em 20/12, dos 139 contatos do cadastro, cinco tinham vínculo com uma ocorrência. Os demais 134 estavam associados a 64 escolas, sem código de pendência ou competência. Pelas datas de contato, eram 70 em setembro, 60 em outubro e quatro em novembro. A data do contato não determina o mês do assunto tratado.

Em `atual`, no modo `ficha`, consulte `contexto.contatos_das_ocorrencias` e `contexto.contatos_sem_vinculo`. O segundo conjunto inclui todas as datas da escola. Em `historico`, os contatos gerais conhecidos até o instante escolhido aparecem ao lado de `posicao`, separados dos registros mensais. Não some contatos gerais ao percorrer meses. Para recuperar texto e histórico, use [trajetória](../../tools/radar-intelligence/consultas/trajetoria.sql) com a tabela `pendency_contacts` e o ID do contato. Em uma pesquisa histórica, considere apenas eventos até o corte. A ausência de registros de um mês não indica ausência de contatos.

As consultas mensais de janeiro a dezembro foram confrontadas com 7.003 registros atribuíveis às competências. Somados aos 134 contatos gerais, completam os 7.137 registros atuais das seis tabelas auditadas. As ocorrências abertas e os pedidos à direção são conjuntos distintos.

## Como preparar minutas sem repetir cobranças

1. Consulte `atual` em modo `ficha`. Leia o motivo, o texto, as tentativas e a análise. Confira também os contatos gerais da escola, inclusive os posteriores à análise, e as alterações posteriores no Outlook ou no Drive quando pertinentes. Um pedido à direção precisa estar aberto, ter a escola como responsável e próximo ator e conter uma ação ainda necessária.
2. Separe as filas. Resolvidas, canceladas, providências internas e reanálises ficam fora. As filas `revisar_*` exigem conferência individual. As anotações internas com responsabilidade escolar foram separadas por decisão registrada. A revisão de texto perde validade com alteração do ID, versão, texto ou novo contato ou tentativa. Um novo contato geral da escola também invalida a revisão anterior da minuta. Confira o assunto antes de associá-lo a um pedido. A classificação de candidata é uma triagem para revisão humana.
3. Repita a consulta no mesmo escopo em `minuta` com o UUID da ficha em `--comprovante`. O banco compara a revisão vinculada ao UUID com a atual. O parâmetro `--revisao` é uma conferência adicional opcional. Só a revisão, sem comprovante, não libera pedidos. Se houver mudança ou conflito, recupere a ficha atual.
4. Use apenas o campo `pedido` e confira o conteúdo. Reúna o mesmo documento por escola, competência e grupo, preservando todos os IDs. A declaração é comum e os extratos das ações do Qualidade compartilham conta. Confira se as solicitações coincidem antes de agrupar. Nunca junte despesas somente por fornecedor ou valor. Identifique arquivo, aba e campo por extenso e atribua os ajustes internos à equipe do PDDE da GAD. Aplique o [guia de redação](../auditoria-operacional/aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md).
5. Execute a [conferência final](CONSULTAR.md#conferência-final-entre-contas) com a finalidade `minuta` antes de entregar ou reutilizar o material. Confira a finalidade, o conteúdo e o escopo. Para rascunho antigo sem comprovante, refaça a seleção dos pedidos. Uma autorização para preparar rascunho não inclui envio. Para afirmar envio, confirme Itens Enviados ou evidência individual correspondente. A revisão cobre o RADAR consultado. Uma resposta recebida por fora ou um documento novo exige sua própria conferência.

## Reutilizar evidência e saber onde parar

Na memória financeira, `rendimentos-jan-nov-2026-v2` guarda a conferência de 17/12 em **centavos**. A chave por escola, programa e competência leva ao extrato ou motivo da lacuna, demonstrativo, aba, célula, valores anterior e posterior e versão da cópia relida quando disponível. Sem movimento comprovado no mês completo corresponde a zero. Uma lacuna continua sem valor. O saldo de fórmula em uma cópia antiga pode estar sem recálculo. Para verificar a conciliação, compare o saldo recalculado da aba de memória do demonstrativo com a soma dos saldos da conta corrente e da aplicação na mesma data. Um rendimento lançado pela equipe do PDDE da GAD não deve ser cobrado de novo. Confirme o saldo vigente antes de afirmar que persiste uma diferença.

Para depósito sem classificação comprovada, indique extrato, data, valor e documento associado. Solicite a relação com a situação ou orientação que o motivou. Não atribua a classificação de doação por inferência.

Na consulta de comunicações, a rodada `2026-12-17-minutas-novembro-v4` preserva os textos no campo `draft_checklist` do catálogo privado. O estado de envio ficou sem apuração. A rodada de 03/12 tem escopo e provas próprios. O histórico do Bloco 2 é anual. Para uma ação, conferir a escola, a rodada e os campos em `radar_private.pdde_quality_amounts`. Não somar totais com parcelas.

Para posição do RADAR, use as consultas acima. Para validar uma entrega ou valor documental, compare a identificação, versão ou SHA-256, o período, a cobertura e o critério da análise anterior. Reabra somente a peça que mudou, cuja identidade seja incerta ou cuja prova seja insuficiente para a pergunta. [Critérios de reaproveitamento](../../tools/radar-intelligence/REUSE.md). Uma pasta vazia em um corte anterior não comprova ausência hoje.

## Recuperar a ficha do relatório e a minuta de novembro

Para recuperar o trabalho de 17/12 pela escola, execute a consulta abaixo. Ela lê a seção da unidade no relatório v3 e o texto da minuta v4 no ambiente institucional. Assim, uma sessão com acesso ao catálogo privado pode recuperar o conteúdo mesmo que não tenha acesso à Biblioteca da conta de origem. Use a planilha estruturada para os valores mensais. A ordem visual das colunas do PDF não é preservada na extração de texto.

```sql
with pedido as (select '04.31.001'::text as escola)
select p.escola, r.observed_on corte_relatorio,
       r.source_refs->0->>'orientacao' limite,
       r.source_refs->0->'fichas'->p.escola ficha_historica,
       m.draft_checklist->0->>'texto' minuta_historica, m.status situacao_envio
from pedido p
left join radar_private.pdde_evidence_runs r
  on r.run_id='2026-12-17-relatorio-conferencia-novembro-v3'
left join radar_private.pdde_mail_dispatches m
  on m.run_id='2026-12-17-minutas-novembro-v4' and m.school_code=p.escola;
```

As duas versões são históricas. A orientação posterior de Wilson restringiu a comunicação a novembro. Para reconstruir um achado, a referência do relatório traz o arquivo, o SHA-256, o índice das 25 escolas e a transcrição das 27 páginas. Para redigir uma nova minuta, comece pela situação vigente. Uma diferença entre a antiga lista de pedidos e a ficha de hoje pode decorrer de uma retificação ou resolução posterior.

## Limites do histórico

A competência identifica o mês a que o lançamento se refere. O corte identifica o instante do registro no sistema. Uma retificação feita em dezembro pode mudar o que consta hoje em outubro. O histórico usa `audit_events.occurred_at` e o ID do evento para desempatar. A hora gravada não certifica o instante exato do commit. A reconstrução abrange fichas, despesas, bens, pendências, tentativas e contatos visíveis na trilha. Sem cobertura, não conclua que a escola estava regular. Saídas provisórias do Qualidade têm posição atual própria. Para histórico dessas saídas, consulte as operações e evidências datadas disponíveis. Não projete o saldo atual no passado.

Para uma decisão técnica consulte a [passagem da retificação](../auditoria-operacional/handoffs/2026-12-19-retificacao-tecnica-38.md), a [decisão operacional vigente](../auditoria-operacional/DECISION_LOG.md), a [memória coletiva](../auditoria-operacional/missoes/REGISTRO_DE_RODADAS.md) e os registros administrativos da ocorrência. Um plano de ajuste não comprova gravação.

### Por que a estrutura de duas versões pode mudar

A conferência de 20/12, entre 02h55 e 02h58, percorreu 37.016 eventos de 7.395 registros nas seis tabelas auditadas. Os 7.395 primeiros eventos eram inclusões. Das 29.621 transições seguintes, 29.598 tinham conteúdo idêntico entre o fim de uma versão e o início da próxima. Em nove casos o mesmo ID foi incluído novamente após uma exclusão, em sete fichas e dois bens. A consulta identifica esses eventos como `reinclusao_apos_exclusao` e mantém os dois ciclos. Nas outras 14 transições, a única diferença era uma coluna nova com valor nulo. Foram confirmadas no banco as duas alterações de estrutura de 23/08.

| Tabela | Coluna criada | Transições |
| --- | --- | --- |
| Pendências | [Vínculo com nota fiscal](../../supabase/migrations/20260823032000_service_advisory_pendency_invoice.sql) | 13 |
| Tentativas | [Disponibilização do documento](../../supabase/migrations/20260823010000_pendency_attempt_availability.sql) | 1 |

A consulta de trajetória identifica `coluna_nova_sem_valor` somente ao cruzar essa data, quando a chave estava ausente, passou a existir com valor nulo e todos os demais campos coincidem. Ela preserva os dois registros. Outra diferença exige examinar as duas versões e a alteração de estrutura aplicável. A cobertura começa com os eventos disponíveis no banco. Uma análise feita antes do primeiro lançamento só pode ser reconstruída se houver evidência anterior preservada.

## Como conferir uma posição antiga sem reabrir pastas

Em 20/12, antes da inclusão do marco, a conferência dos cinco cortes de pendências encontrou 3.229 posições. Todas tinham evento da respectiva versão, com a mesma unidade, competência, ação, documento, situação, próximo responsável e data da versão. Uma mesma ocorrência pode aparecer em mais de um corte. Esses números medem a fidelidade do histórico ao cadastro.

```sql
with vinculos as (
  select b.*,h.new_record j
  from radar_private.pdde_pendency_snapshots b
  left join lateral (
    select a.new_record from public.audit_events a
    where a.table_name='pendencies' and a.record_id=b.pendency_id and a.action<>'DELETE'
      and a.new_record->>'row_version'=b.source_version::text
    order by a.id desc limit 1
  ) h on true
)
select run_id,count(*) posicoes,
  count(*) filter(where j is null) sem_evento,
  count(*) filter(where j is not null and
    (school_code,competence_origin,program_id,document_key,status,coalesce(next_actor,''),source_updated_at)
      is distinct from
    (j->>'school_id',j->>'competence_origin',j->>'program_id',j->>'document_key',j->>'status',
     coalesce(j->>'next_actor',''),(j->>'updated_at')::timestamptz)) conferir
from vinculos group by run_id order by run_id;
```

Se o resultado mudar, localize apenas os IDs afetados. Para uma alteração posterior legítima, mantenha a posição antiga e use a nova versão nas decisões atuais. Se a trilha de auditoria não cobrir o registro, assinale a lacuna. A conferência documental é necessária quando a conclusão também depender de prova que não esteja preservada ou atualizada.

## Fechar uma rodada e verificar o GitHub

1. Após gravação autorizada, releia os IDs e versões oficiais. Registre escopo, decisões, provas, lacunas, data real, executor, próxima ação e o que foi reaproveitado. Grave no catálogo privado a referência da rodada e a evidência pertinente. Nunca registre credenciais. Registre uma retificação com nova versão.
2. Execute `controle`. Guarde a revisão vigente em [rodadas.json](rodadas.json), acrescente o ID e o caminho público de cada nova rodada, e use um ID inédito em `marco`. Preserve os arquivos anteriores. Verifique `ligacoes` contra o Supabase. O mapa precisa cobrir todos os registros de evidência exceto os próprios marcos. O controle inclui IDs e versões de cadastro, programa, vínculos e operações, a última revisão financeira, as impressões das rodadas e o conteúdo do catálogo de comunicações. Não atesta completude das pastas, integridade de todos os anexos ou correção do mérito.
3. Versione na mesma entrega a passagem e os índices atualizados. Confirme em `main` o commit integrado, os caminhos e os arquivos. O resultado da consulta `controle` fica com o marco anterior até o fechamento. Se a publicação falhar, retome pelo ID da rodada e pelo que mudou.
4. Com autorização de gravação, use [preparar_marco.py](../../tools/radar-intelligence/preparar_marco.py) com `--commit-main` e `--blob-guia` da leitura confirmada deste arquivo no commit. O gerador imprime SQL de **escrita**. Confira o SQL antes de executar. Ele acrescenta o marco e as posições na mesma instrução apenas se a revisão e as referências corresponderem. Não substitui versões anteriores. Se não houver retorno, verifique o ID e a revisão antes de repetir.
5. Releia `controle` e o arquivo na revisão apontada. Compare commit, caminho, blob, ID do marco e revisão com o índice da `main`. Um commit posterior sem mudança nesses arquivos não invalida o histórico. Se o guia ou o índice mudou, examine a alteração. A conferência do GitHub é externa ao banco. Classifique qualquer diferença como pendente de verificação ou publicação até explicá-la.

Em toda resposta, informe escopo, horário de Brasília, fonte, revisão ou corte e limites. A consulta precisa permitir que outra sessão autorizada reproduza a conclusão.
