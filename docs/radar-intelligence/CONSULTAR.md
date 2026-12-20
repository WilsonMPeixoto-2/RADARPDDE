# Consultar o RADAR Intelligence em outra sessão

**Entrada para situação atual, histórico e preparação de comunicações.** Abra a versão de `main` e anote o commit. Use o Supabase do RADAR PDDE 2026 com a autorização disponível. Uma conta nova precisa de acesso às fontes institucionais. O histórico do chat é dispensável.

## Escolha a pergunta

| Pergunta | Consulta de leitura | Como interpretar |
| --- | --- | --- |
| O que está registrado agora para um mês? | [Situação atual](../../tools/radar-intelligence/consultas/atual.sql) | Informe o mês de origem e as escolas. Comece com `resumo`. Use `ficha` para obter os documentos, os IDs, as versões e as providências. |
| O que estava registrado naquele momento? | [Posição histórica](../../tools/radar-intelligence/consultas/historico.sql) | Informe o mês e a data de corte com fuso. O último evento até o corte determina a competência da ocorrência naquele instante. |
| O que mudou em uma ocorrência, ficha ou despesa? | [Trajetória](../../tools/radar-intelligence/consultas/trajetoria.sql) | Informe a tabela e o ID. Compare o antes e o depois, inclusive exclusões e mudanças de mês. |
| O que a equipe registrou em uma rodada? | [Comparar a rodada](../../tools/radar-intelligence/consultas/corte.sql) | Informe o ID em [rodadas.json](rodadas.json). O resultado só abrange os registros incluídos naquele corte. |
| Onde estão os rendimentos, relatórios e comunicações? | [Fontes por escola e mês](../../tools/radar-intelligence/consultas/fontes.sql) | Localize a revisão financeira, as evidências e as minutas com a data de observação. Consulte a [lista de relatórios](../auditoria-operacional/relatorios/README.md). |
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

## Como preparar minutas sem repetir cobranças

1. Consulte `atual` em modo `ficha`. Leia o motivo, o texto, as tentativas e a análise. Confira o último contato e alterações posteriores no Outlook ou no Drive quando pertinentes. Um pedido da direção precisa estar aberto, ter a escola como responsável e próximo ator e conter uma ação ainda necessária.
2. Separe as filas. Resolvidas, canceladas, providências internas e reanálises ficam fora. As filas `revisar_*` exigem conferência individual. As anotações internas com responsabilidade escolar foram separadas por decisão registrada. A revisão de texto perde validade com alteração do ID, versão, texto ou novo contato ou tentativa. A classificação de candidata é uma triagem para revisão humana.
3. Repita a mesma consulta, com o mesmo escopo, no modo `minuta`, informando em `revisao_esperada` a revisão recebida. Com o gerador, use `--modo minuta --revisao` seguido da revisão. Se o controle indicar mudança, a consulta não devolve pedidos. Recupere a ficha atual. Uma consulta antiga nunca autoriza o envio.
4. Use apenas o campo `pedido` e confira o conteúdo. Reúna o mesmo documento por escola, competência e grupo, preservando todos os IDs. A declaração é comum e os extratos das ações do Qualidade compartilham conta. Confira se as solicitações coincidem antes de agrupar. Nunca junte despesas somente por fornecedor ou valor. Identifique arquivo, aba e campo por extenso e atribua os ajustes internos à equipe do PDDE da GAD. Aplique o [guia de redação](../auditoria-operacional/aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md).
5. Confira novamente a revisão antes de entregar ou usar uma minuta salva. Uma autorização para preparar rascunho não inclui envio. Para afirmar envio, confirme Itens Enviados ou evidência individual correspondente. A revisão cobre o RADAR consultado. Uma resposta recebida por fora ou um documento novo exige sua própria conferência.

## Reutilizar evidência e saber onde parar

Na memória financeira, `rendimentos-jan-nov-2026-v2` guarda a conferência de 17/12 em **centavos**. A chave por escola, programa e competência leva ao extrato ou motivo da lacuna, demonstrativo, aba, célula, valores anterior e posterior e versão da cópia relida quando disponível. Sem movimento comprovado no mês completo corresponde a zero. Uma lacuna continua sem valor. O saldo de fórmula em uma cópia antiga pode estar sem recálculo. Confirme o saldo vigente antes de afirmar que persiste uma diferença.

Na consulta de comunicações, a rodada `2026-12-17-minutas-novembro-v4` preserva os textos no campo `draft_checklist` do catálogo privado. O estado de envio ficou sem apuração. A rodada de 03/12 tem escopo e provas próprios. O histórico do Bloco 2 é anual. Para uma ação, conferir a escola, a rodada e os campos em `radar_private.pdde_quality_amounts`. Não somar totais com parcelas.

Para posição do RADAR, use as consultas acima. Para validar uma entrega ou valor documental, compare a identificação, versão ou SHA-256, o período, a cobertura e o critério da análise anterior. Reabra somente a peça que mudou, cuja identidade seja incerta ou cuja prova seja insuficiente para a pergunta. [Critérios de reaproveitamento](../../tools/radar-intelligence/REUSE.md). Uma pasta vazia em um corte anterior não comprova ausência hoje.

## Limites do histórico

A competência identifica o mês a que o lançamento se refere. O corte identifica o instante do registro no sistema. Uma retificação feita em dezembro pode mudar o que consta hoje em outubro. O histórico usa `audit_events.occurred_at` e o ID do evento para desempatar. A hora gravada não certifica o instante exato do commit. A reconstrução abrange fichas, despesas, bens, pendências, tentativas e contatos visíveis na trilha. Sem cobertura, não conclua que a escola estava regular. Saídas provisórias do Qualidade têm posição atual própria. Para histórico dessas saídas, consulte as operações e evidências datadas disponíveis. Não projete o saldo atual no passado.

Para uma decisão técnica consulte a [passagem da retificação](../auditoria-operacional/handoffs/2026-12-19-retificacao-tecnica-38.md), a [decisão operacional vigente](../auditoria-operacional/DECISION_LOG.md), a [memória coletiva](../auditoria-operacional/missoes/REGISTRO_DE_RODADAS.md) e os registros administrativos da ocorrência. Um plano de ajuste não comprova gravação.

## Fechar uma rodada e verificar o GitHub

1. Após gravação autorizada, releia os IDs e versões oficiais. Registre escopo, decisões, provas, lacunas, data real, executor, próxima ação e o que foi reaproveitado. Grave no catálogo privado a referência da rodada e a evidência pertinente. Nunca registre credenciais. Registre uma retificação com nova versão.
2. Execute `controle`. Guarde a revisão vigente em [rodadas.json](rodadas.json), acrescente o ID e o caminho público de cada nova rodada, e use um ID inédito em `marco`. Preserve os arquivos anteriores. Verifique `ligacoes` contra o Supabase. O mapa precisa cobrir todos os registros de evidência exceto os próprios marcos. O controle inclui IDs e versões de cadastro, programa, vínculos e operações, a última revisão financeira, as impressões das rodadas e o conteúdo do catálogo de comunicações. Não atesta completude das pastas, integridade de todos os anexos ou correção do mérito.
3. Versione na mesma entrega a passagem e os índices atualizados. Confirme em `main` o commit integrado, os caminhos e os arquivos. O resultado da consulta `controle` fica com o marco anterior até o fechamento. Se a publicação falhar, retome pelo ID da rodada e pelo que mudou.
4. Com autorização de gravação, use [preparar_marco.py](../../tools/radar-intelligence/preparar_marco.py) com `--commit-main` e `--blob-guia` da leitura confirmada deste arquivo no commit. O gerador imprime SQL de **escrita**. Confira o SQL antes de executar. Ele acrescenta o marco e as posições na mesma instrução apenas se a revisão e as referências corresponderem. Não substitui versões anteriores. Se não houver retorno, verifique o ID e a revisão antes de repetir.
5. Releia `controle` e o arquivo na revisão apontada. Compare commit, caminho, blob, ID do marco e revisão com o índice da `main`. Um commit posterior sem mudança nesses arquivos não invalida o histórico. Se o guia ou o índice mudou, examine a alteração. A conferência do GitHub é externa ao banco. Classifique qualquer diferença como pendente de verificação ou publicação até explicá-la.

Em toda resposta, informe escopo, horário de Brasília, fonte, revisão ou corte e limites. A consulta precisa permitir que outra sessão autorizada reproduza a conclusão.
