# Consultar o RADAR Intelligence em outra sessão

**Entrada para situação atual, histórico e preparação de comunicações.** Abra a versão de `main` e anote o commit. Use o Supabase do RADAR PDDE 2026 com a autorização disponível. Uma conta nova precisa de acesso às fontes institucionais. O histórico do chat é dispensável.

## Antes de responder

1. Abra o [índice da main](rodadas.json) e execute o [controle de versões](../../tools/radar-intelligence/consultas/controle.sql). Compare o marco e a revisão. Para verificar a publicação, confira o arquivo no commit indicado e na main. Uma rotina de leitura não publica no GitHub.
2. Se houver mudança, identifique a origem e a abrangência. Para a situação atual, consulte o banco por escola e competência mesmo que o índice esteja atrasado. Informe a defasagem da publicação e verifique se afeta a resposta. Evite substituir a leitura atual por um relatório antigo.
3. Para a posição de uma data passada, informe a hora e o fuso do corte. Para novos pedidos às escolas, use a situação atual e o controle de revisão da minuta.

## Escolha a pergunta

| Pergunta | Consulta de leitura | Como interpretar |
| --- | --- | --- |
| O que está registrado agora para um mês? | [Situação atual](../../tools/radar-intelligence/consultas/atual.sql) | Informe o mês de origem e as escolas. Comece com `resumo`. Use `ficha` para obter os documentos, os IDs, as versões e as providências. |
| O que estava registrado naquele momento? | [Posição histórica](../../tools/radar-intelligence/consultas/historico.sql) | Informe o mês e a data de corte com fuso. O último evento até o corte determina a competência da ocorrência naquele instante. |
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

1. Consulte `atual` em modo `ficha`. Leia o motivo, o texto, as tentativas e a análise. Confira também os contatos gerais da escola, inclusive os posteriores à análise, e as alterações posteriores no Outlook ou no Drive quando pertinentes. Um pedido da direção precisa estar aberto, ter a escola como responsável e próximo ator e conter uma ação ainda necessária.
2. Separe as filas. Resolvidas, canceladas, providências internas e reanálises ficam fora. As filas `revisar_*` exigem conferência individual. As anotações internas com responsabilidade escolar foram separadas por decisão registrada. A revisão de texto perde validade com alteração do ID, versão, texto ou novo contato ou tentativa. Um novo contato geral da escola também invalida a revisão anterior da minuta. Confira o assunto antes de associá-lo a um pedido. A classificação de candidata é uma triagem para revisão humana.
3. Repita a mesma consulta, com o mesmo escopo, no modo `minuta`, informando em `revisao_esperada` a revisão recebida. Com o gerador, use `--modo minuta --revisao` seguido da revisão. Se o controle indicar mudança, a consulta não devolve pedidos. Recupere a ficha atual. Uma consulta antiga nunca autoriza o envio.
4. Use apenas o campo `pedido` e confira o conteúdo. Reúna o mesmo documento por escola, competência e grupo, preservando todos os IDs. A declaração é comum e os extratos das ações do Qualidade compartilham conta. Confira se as solicitações coincidem antes de agrupar. Nunca junte despesas somente por fornecedor ou valor. Identifique arquivo, aba e campo por extenso e atribua os ajustes internos à equipe do PDDE da GAD. Aplique o [guia de redação](../auditoria-operacional/aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md).
5. Confira novamente a revisão antes de entregar ou usar uma minuta salva. Uma autorização para preparar rascunho não inclui envio. Para afirmar envio, confirme Itens Enviados ou evidência individual correspondente. A revisão cobre o RADAR consultado. Uma resposta recebida por fora ou um documento novo exige sua própria conferência.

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
