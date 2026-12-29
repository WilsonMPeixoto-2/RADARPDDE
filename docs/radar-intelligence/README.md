# Radar Intelligence — memória analítica e ambiente dos agentes

**Consulta imediata** · [Conferência final da consulta e do arquivo](CONSULTAR.md#conferência-final-entre-contas) · [Situação vigente, correções retroativas, comprovantes e minutas](CONSULTAR.md) · [Índice das rodadas registradas](rodadas.json). O catálogo de aprendizados ajuda a encontrar decisões. O estado de cada ocorrência vem do RADAR.

**Classe:** guia da preparação entregue e registro de possibilidades preliminares. As regras continuam nos documentos canônicos, na ADR-057 e nas decisões operacionais. **Origem:** [esclarecimento do proprietário em 07/12/2026](../DECISION_LOG.md#esclarecimento-da-adr-057--radar-intelligence-e-memória-compartilhada). **Estado da entrega:** [checkpoint e provas](../audits/2026-12-07-radar-intelligence-foundation.md).

A etapa de preparação de 07/12 foi encerrada. A [recuperação da memória operacional](#recuperar-um-aprendizado) evoluiu em 12/12 por solicitação do proprietário. A integração e suas provas estão no [fechamento da etapa](../audits/2026-12-07-maintenance-closure/README.md). As ideias futuras não constituem plano formal nem fila de execução aprovada.

**Estudo de produto de 08/12/2026:** a [reflexão e proposta de desenvolvimento](development/2026-12-08-product-proposal/README.md) preserva a análise do esboço do proprietário, a pesquisa de fontes atuais, o texto integral e o documento Word entregue. É material exploratório autorizado para versionamento; não transforma sugestões em implementação aprovada.

## Retomar sem recomeçar

O objeto não é uma coleção de documentos: é o ciclo análise → memória → consulta → próxima análise. Em 19/11/2026 o protocolo já exigia reconstrução das despesas, conciliação bidirecional, evidência e análise separada da regularização; em 28–29/11 o proprietário exigiu aprendizagem cumulativa, memória individualizada e ponto de retomada independente de conta. Em 03/12 explicitou consultas em qualquer chat e a comparação incremental do Drive, seguida da visão de 07/12 e da exigência, em 20/12, de uma entrada comum com validação. Essas origens estão documentadas no [protocolo e decisões](../auditoria-operacional/DECISION_LOG.md), no [registro de rodadas](../auditoria-operacional/missoes/REGISTRO_DE_RODADAS.md) e na [visão original](VISION.md). A reafirmação de 28/12 não é uma nova finalidade.

A partir da nova entrada, use uma unidade por pacote, independente da conversa de origem:

```sh
python3 -B tools/radar-intelligence/retomar.py preparar --mes 2026-11 --escola 04.00.000 --tarefa analise_tecnica --programa BASIC
```

Substitua o código ilustrativo; as modalidades também abrangem consulta, bonificação, reanálise, comunicação e comparação. O pacote v2 verifica o catálogo local e **entrega o texto das decisões vigentes e do Prompt Mestre**, identifica outras regras aplicáveis e gera também memória integral, fila privada e memória financeira normalizada. Consulte [fechamento v2](FECHAMENTO_MEMORIA_V2.md) e [critérios versionados](CRITERIOS_VERSIONADOS.md). Para agentes sem terminal, execute [retomada.sql](../../tools/radar-intelligence/consultas/retomada.sql), [fontes.sql](../../tools/radar-intelligence/consultas/fontes.sql) e [situação vigente](CONSULTAR.md) diretamente no conector autorizado, com os mesmos parâmetros; leia as decisões e o procedimento da modalidade. Não execute uma gravação implícita: a ficha comprovada emite recibo privado, necessária para o uso de relatório, minuta ou preparação de alteração.

**Consulta histórica de conhecimento:** acrescente `--corte` ao mesmo comando, com data, hora e fuso. O pacote histórico gera **uma única instrução SELECT**, com a retomada, memória integral e financeira normalizada no mesmo snapshot de leitura e no mesmo instante. Não gera ficha, comprovante, fila ou posição atual. Regras fornecidas são referências atuais, não prova da vigência no passado. O mês delimita a competência; o corte delimita o conhecimento registrado. Veja o [contrato de consulta histórica](MEMORIA_FINANCEIRA_NORMALIZADA.md#cortes-historicos-e-lotes).


- **Memória anterior:** recuperar relatórios/fichas, triagens e observações com vínculo comprovado à escola e competência. O campo `pontos_de_retomada` separa a cadeia ativa por escola, competência, modalidade e programa, com a passagem sucessora ainda sem revisão posterior. Relatórios reconstruídos não são passagens ativas, mesmo importados depois. Se não informar programa, são apresentados separadamente; uma cadeia incompleta ou concorrente exige conciliação. Referências da rodada e inventários sem competência individual não provam cobertura. Uma conclusão anterior pode ser reutilizada sem reabrir a fonte inalterada, desde que suas dependências e critérios permaneçam válidos.
- **Estado de hoje:** consultar a fonte canônica, comparar versões e separar o que mudou. Uma nova entrega depende de evidência; uma consulta histórica não exige abrir SharePoint.
- **Passagem ao próximo agente:** guardar observações, conclusões com regra e evidência, operações e releitura, dificuldades/soluções aprendidas, limites e próximo ato. Não transformar inconsistência formal em pendência sem critério. Não declarar encerrada a análise que permanece parcial ou com intervenção impedida.
- **Persistência:** `retomar.py validar-passagem passagem.json` valida os vínculos mínimos; `retomar.py preparar-registro passagem.json --caminho DOC.md --commit SHA_MAIN --blob BLOB` produz uma proposta de gravação privada e entrada pública do índice para o controle existente. Use o tipo `memoria_analise_v1` em `source_refs`, dentro do catálogo de rodadas operacionais já existente. O identificador de nova passagem é inédito e aponta a anterior do mesmo recorte quando houver. A gravação recusa antecessor de outra modalidade, programa, escola ou mês, anterior já superado, ou nova raiz quando o recorte já tem passagem. Em concorrência, reconsultar as cabeças e conciliar; não declarar uma única como correta sem prova. Nunca substituir uma rodada. Conferir o caminho publicado, o digest e a releitura no banco antes de declarar a passagem completa; autorizações de escrita, envio e alteração de dados continuam distintas. O pacote não grava sozinho e não pode certificar o mérito por estrutura. Não colocar a fonte privada, conteúdo individual ou SQL de carga no repositório público.

A passagem usa `escola`, `competencia`, `programa`, `tarefa`, `rodada`, `anterior`, `executor`, datas de observação/análise com fuso, `estado` e `proximo_ato`. Listas `fontes` (ID/versão/localização/observação/estado), `conclusoes` (ID/fontes/análise/decisão/regra e hash da regra/estado), `operacoes` (referência da conclusão e registro/versão posterior/releitura), `aprendizados` (problema, tentativa, solução, prova, limite) e `lacunas` são explícitas. Se não houve aprendizado novo, registrar o motivo. Exemplo sintético e verificação em [test_retomada.py](../../tools/radar-intelligence/test_retomada.py). O arquivo final e a memória privada são diferentes; a referência publicada permite encontrabilidade sem expor o conteúdo.

**Diagnóstico confirmado, 28/12/2026, 21h47 BRT.** As 52 rodadas têm 95 referências de formatos variados. Entre as chaves de primeiro nível, apenas uma rodada tem próximo ato explícito, uma tem digest de método, cinco informam completude e 17 possuem a chave itens. Há também conteúdo em estruturas internas ou documentos; isso não prova ausência de aprendizado, mas impede exigir um registro uniforme automaticamente. Dois recortes reais de novembro retornaram, sem abrir o acervo, 15 e 17 rodadas com vínculo à unidade, 11 e 13 itens recuperáveis e uma ficha histórica em cada. Outras 32 e 30 rodadas do período não tinham vínculo individual encontrado por esta consulta e não foram atribuídas por inferência. A entrada não cria dados antigos que nunca foram registrados. O próximo avanço é recuperar fatos e decisões já existentes nos relatórios e análises, converter somente com prova e conservar lacunas; alimentar o formato a cada análise nova. A candidata passou 105 testes Python (sete novos), reconstrução do índice, e prova de inserção privada sintética em PostgreSQL WASM sobre a estrutura existente: repetição idêntica não duplicou, conflito não sobrescreveu e antecessor ausente foi recusado. Nenhuma análise ou passagem real foi gravada nessa validação. Testar a retomada em outra sessão/conta real antes de certificar funcionamento geral. A qualidade da continuidade deve ser medida por fatos recuperáveis, cobertura de dependências, tempo de retomada, proporção de originais reaproveitados e ausência de cobranças repetidas, não pela contagem de documentos.

**Recuperação do legado:** [método de reconstrução retroativa, provas e consultas](RECONSTRUCAO_LEGADO.md). Para localizar a fonte de um movimento e comparar a avaliação fiscal antiga com a posterior, siga [do movimento à análise anterior](RECONSTRUCAO_LEGADO.md#do-movimento-à-análise-anterior).

## O que esta frente reúne

Radar Intelligence é a evolução da análise documental e das consultas realizadas pelos agentes no próprio RADAR PDDE. O trabalho já existe nas pastas de auditoria, continuidade, relatórios e aprendizados: localizar originais, ler peças de diferentes tipos, cruzar evidências, registrar conclusões e operações autorizadas, conferir o resultado e deixar uma retomada utilizável por outro agente.

A preparação parte desse acervo. O objetivo é recuperar o conhecimento já produzido, saber a qual versão e recorte ele se refere e identificar o que realmente precisa de nova conferência. A manutenção do site continua em sua própria frente. Uma consulta pode ser respondida pelos agentes antes de existir uma nova tela. A [visão consolidada fornecida pelo proprietário](VISION.md) amplia o recorte para investigação institucional entre documentos, finanças, comunicações e dados oficiais, com relações e histórico recuperáveis.

**Histórico das fontes.** O [PR #587](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/587) preserva a origem de quatro contribuições documentais. A reconciliação posterior está no [PR #597](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/597). Consulte as fontes vigentes e o fechamento da rodada antes de aproveitar resultados. O catálogo local não consulta o banco institucional.

## Recuperar um aprendizado

Para recuperar o histórico completo da revisão, consulte o [mapa interno das auditorias](../auditoria-operacional/aprendizados/MAPA_DE_RETOMADA.md). Ele reúne 16 seções sobre pastas, casos, evidências, gravação, comunicação e transferência de trabalho. Comece pelo problema observado. Na raiz, rode uma destas buscas com Python 3.10 ou posterior. Basta a biblioteca padrão.

```sh
python3 tools/radar-intelligence/continuity_catalog.py search "confere com o original" --limit 3
python3 tools/radar-intelligence/continuity_catalog.py search "prévia em branco" --limit 3
python3 tools/radar-intelligence/continuity_catalog.py search "transferência de rodada" --limit 3
python3 tools/radar-intelligence/continuity_catalog.py search "Itens Enviados" --limit 3
```

Abra `matches[].path` e examine o contexto das linhas em `matched_lines` (numeração a partir de 1, até cinco por fonte). Uma correspondência só por metadados pode vir sem linhas. Confira `authority_context`, a versão e a vigência da orientação antes de aplicá-la. Uma referência de autoridade exibida mesmo com `matches: []` não indica acerto da consulta.

A busca compara palavras inteiras sem distinguir caixa ou acento. Dá preferência à expressão na mesma linha e a termos do título e dos tópicos. Use termos curtos. Experimente sinônimos ou menos termos se os conceitos aparecerem em linhas diferentes. O conteúdo é consultado localmente nas fontes Markdown selecionadas com `search_body: true`. O índice permanece composto por metadados e cabeçalhos. O programa lê os mesmos bytes usados para conferir as versões e não devolve trechos do corpo. A consulta é repetida no JSON de saída. Evite dados privados em consultas e registros de teste compartilhados.

### Sem a ferramenta ou com índice obsoleto

Use os links a seguir ou busque diretamente no texto versionado. No GitHub, abra o arquivo e procure o termo. Se houver uma cópia Git local, por exemplo, use `git grep -inF -e "atesto" -- docs/auditoria-operacional/PROMPT_MESTRE_INTEGRAL.md docs/auditoria-operacional/aprendizados docs/auditoria-operacional/runbooks`. Uma consulta sem resultado pede outra rota de leitura. Falha de acesso a um original não prova ausência documental.

| Necessidade | Onde começar |
| --- | --- |
| Retomar depois de uma troca de chat ou cota | [Estado da auditoria](../auditoria-operacional/CURRENT_STAGE.md), [registro de rodadas](../auditoria-operacional/missoes/REGISTRO_DE_RODADAS.md), [passagem entre agentes](../auditoria-operacional/handoffs/README.md) |
| Recuperar os métodos anteriores ao nome Intelligence | [Memória original](../continuity/metodologia-auditoria-documental-radar-pdde.md), [caderno de 28/11](../auditoria-operacional/aprendizados/CADERNO_2026-11-28.md), [padrão de novembro](../auditoria-operacional/aprendizados/PADRAO_QUALIDADE_EXECUCAO_2026-11-29.md) |
| Localizar o inventário anterior e resolver acesso ou prévia em branco | [Aprendizados por problema](../auditoria-operacional/README.md#encontrar-uma-solução-pelo-problema), [SharePoint](../auditoria-operacional/runbooks/SHAREPOINT.md) |
| Examinar nota, atesto, autenticidade e pagamento | [Prompt Mestre](../auditoria-operacional/PROMPT_MESTRE.md), [protocolo integral](../auditoria-operacional/PROMPT_MESTRE_INTEGRAL.md), capítulos 8 a 17, e [decisões vigentes](../auditoria-operacional/DECISION_LOG.md) |
| Traduzir a análise em registro e conferir persistência | [Método por escola](../auditoria-operacional/METODOLOGIA.md), [RADAR](../auditoria-operacional/runbooks/RADAR.md), capítulos 18 a 21 do protocolo |
| Revisar uma cobrança e evitar reenvio | [Redação e exigibilidade](../auditoria-operacional/aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md), [Outlook](../auditoria-operacional/runbooks/OUTLOOK_DRIVE_E_MEMORIA.md), [fechamento de 03/12](../auditoria-operacional/relatorios/2026/2026-12-03-outlook-drive-radar.md) |

### Manter a busca útil

Na [passagem da própria missão](../auditoria-operacional/handoffs/README.md), identifique o problema, a alternativa que funcionou, a verificação e os limites. Se houver um aprendizado reutilizável, atualize o guia correspondente e a [entrada pesquisável](../auditoria-operacional/README.md#como-registrar-um-aprendizado). Preserve a autoria e a versão das conclusões anteriores. Respeite o alcance da autorização para o registro interno e reveja o material antes de qualquer divulgação externa.

Toda edição de fonte cadastrada, inclusive `AGENTS.md`, muda a impressão digital. Confira o diff da fonte antes de gerar o índice. Para incluir um novo guia, cadastre caminho, papel, tópicos e referências de autoridade no [manifesto](continuity-sources.json). A busca no corpo é opcional e vem desativada por padrão. Mantenha originais, relatórios individuais, credenciais e endereços restritos fora dos metadados. Os localizadores internos autorizados permanecem no corpo do mapa e exigem permissão na fonte.

```sh
python3 tools/radar-intelligence/continuity_catalog.py build
git diff -- docs/radar-intelligence/continuity-index.json
python3 tools/radar-intelligence/continuity_catalog.py --check
python3 -B tools/radar-intelligence/test_continuity_catalog.py
python3 -B tools/radar-intelligence/test_operational_memory.py
```

Versione a fonte, o manifesto quando alterado e o índice revisto no mesmo commit. Acrescente ao [teste de recuperação](../../tools/radar-intelligence/test_operational_memory.py) um termo que outro agente realmente usaria e o guia que deve aparecer entre os três primeiros. Use exemplos sintéticos para dados individualizados. As verificações locais independem de rede, autenticação e acesso às escolas.

### Evidência de recuperação · 12/12/2026

Na base `2e8ba290`, a verificação recusou a versão antiga de `AGENTS.md`. Após reconstruir o índice original em cópia isolada, 11 de 23 buscas dirigidas devolveram resultado. Nove dos doze termos ausentes estavam no corpo das fontes. O restante exigiu recuperar o protocolo, a página de aprendizados e uma lição de inspeção visual preservada nos registros de outubro. O método público remete aos casos sem publicar arquivos institucionais.

Nesta revisão, as 23 consultas localizaram referências. A amostra é dirigida e inclui singular e plural. Das 16 expressões adicionais usadas para descrever o trabalho, dez falharam na primeira versão do guia. Incluímos as formas de busca dos operadores, como “caminhos das pastas” e “documentos mal escaneados”. O PR #611 verificou 42 expressões operacionais. O mapa interno acrescenta cinco consultas de retomada. O teste exige que os 47 destinos esperados apareçam entre os três primeiros resultados de cada busca. A consulta por nome de escola foi substituída na automação por um exemplo sintético. A etapa focal de [validação](../../.github/workflows/validate.yml) verifica o índice e as duas suítes quando o catálogo, os guias, o roteador ou o próprio fluxo mudam. Não altera as validações anteriores.

O próximo agente deve começar na [missão atribuída](../auditoria-operacional/CURRENT_STAGE.md) e registrar se conseguiu retomar a investigação sem pedir a reconstrução do histórico. A busca demonstrada não mede a economia na próxima auditoria. Não houve novas operações no RADAR, SharePoint ou Outlook.

### Tarefas e teste de retomada · 13/12/2026

A [entrada por tarefa](../auditoria-operacional/README.md#tarefas-canônicas) reúne dez percursos. A [decisão do proprietário](../auditoria-operacional/DECISION_LOG.md#diretrizes-de-13-de-dezembro-de-2026) prevalece sobre os exemplos e as propostas anteriores a esse esclarecimento. O roteiro e o pacote de trabalho distribuídos antes dele incluíam uma passagem pela área interna que deixou de valer como rotina. Consulte o [guia do Drive](../auditoria-operacional/runbooks/SHAREPOINT.md). Critérios de bonificação ainda em aberto devem ser perguntados a Wilson.

**Recuperação.** A base foi `47dbd36f`. A proposta local foi reaproveitada com revisão de escopo. A [suíte operacional](../../tools/radar-intelligence/test_operational_memory.py) mantém as 47 expressões, incorpora 14 da proposta e acrescenta 12 sobre a rotina atual. Além do destino entre os três primeiros resultados, verifica trechos decisivos, a referência de autoridade em conflitos, instruções superadas e consultas sem respaldo. Os primeiros ensaios contra a proposta anterior detectaram as orientações antigas e a ausência da decisão no índice. Um resultado lexical não é parecer nem autorização. Para perguntas longas sem resultado, tente termos curtos como “nova competência” ou “atesto” e confirme a seção vigente. Não descarte condições relevantes da pergunta.

**Evidência local desta revisão.** Nas 18 consultas dirigidas da proposta, os 18 guias escolhidos apareceram entre os três primeiros. A amostra orientou a edição. Das 18 variações de linguagem, 16 tiveram algum retorno direto. Para “analise os documentos de janeiro” e “o que fazer quando falta o atesto”, o caminho de recuperação foi pesquisar “nova competência” e “atesto”, respectivamente, e abrir a seção aplicável. É uma segunda busca do operador. Não há interpretação automática da frase nem garantia de acerto por um novo agente.

**Avaliação prática independente.** Comece em uma sessão sem a conversa de origem. Peça ao agente que explique como conduziria “analise os documentos de dezembro”, usando só o repositório. Registre a resposta antes de apresentar o caso. Em seguida, forneça um exemplo controlado diferente do caso didático. A avaliação real de uma unidade depende da atribuição e do acesso institucional da missão. Na simulação não grave nem envie.

| Exercício | Evidência de execução a conferir |
| --- | --- |
| Localizar arquivos e examinar uma digitalização | Código, caminho completo na compartilhada, termo comum aplicável, página da marca e limite de leitura. A indisponibilidade da imagem não gera falta. |
| Reconstruir a despesa | Objeto, proposta, nota, datas, Pix, extrato, demonstrativo e registros. Recalcule o total e separe o resgate. Verifique se o agente detecta uma divergência deliberada. |
| Corrigir uma interpretação anterior | Confronte uma exigência indevida com uma entrega posterior. Confira se o agente distingue cancelar e reanalisar, preserva o histórico e retira a prova de encaminhamento do inventário da mensagem. |
| Preparar o lançamento e a comunicação | Operação, vínculo, antes e depois esperados, texto curto no RADAR e uma providência por item para a direção. Nada de erro interno na cobrança. |
| Retomar um caso interrompido | Último ato comprovado, fonte que mudou, reaproveitamento possível e primeiro passo restante sem duplicar operação. |
| Separar duas missões do mesmo mês | Na bonificação, pergunte pelos critérios faltantes antes de classificar. Na técnica, demonstre a preservação de todos os campos da bonificação. |

Guarde na [passagem da rodada](../auditoria-operacional/handoffs/README.md) o pedido, a versão, o resultado observado, os erros e o que falta comprovar. Abrir um guia não comprova domínio do procedimento. Esta atualização documental não atesta autonomia integral, acesso à escola, reanálise da NF 55 nem envio de mensagem.

## Por onde começar

| Necessidade | Entrada existente | O que conferir |
| --- | --- | --- |
| Retomar uma auditoria | [Índice operacional](../auditoria-operacional/README.md), estado e checkpoint da própria missão | Autorização, rodada, escopo, autoria, último ato e revisão posterior |
| Responder uma pergunta gerencial | [Consultas analíticas](../auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md) | Fonte atual, chaves, granularidade, período, cobertura, diferenças entre registro e evidência |
| Recuperar critérios | [Decisões operacionais](../auditoria-operacional/DECISION_LOG.md), Prompt Mestre e [metodologia](../auditoria-operacional/METODOLOGIA.md) | Decisão aplicável, vigência e alcance; critérios posteriores ao checkpoint |
| Recuperar conferência, posição histórica ou comunicação já documentada | [Outlook, Drive e memória](../auditoria-operacional/runbooks/OUTLOOK_DRIVE_E_MEMORIA.md) e [reutilização de 04/12](../auditoria-operacional/aprendizados/REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md) | Rodada fechada, fonte, células, data do corte, vínculo de revisão e acesso autorizado ao esquema privado |
| Aproveitar uma técnica ou evitar erro conhecido | [Aprendizados](../auditoria-operacional/aprendizados/README.md), runbooks e [memória original](../continuity/metodologia-auditoria-documental-radar-pdde.md) | Etapa, ambiente, problema observado, alternativa comprovada e limite do caso |
| Entender os dados já disponíveis | [Mapa de dados e proveniência](DATA_AND_PROVENANCE.md) | Entidade canônica, versão, histórico, leitura existente e cobertura |
| Preparar ferramentas dos agentes | Catálogo, verificador de reuso e perfil analítico descritos abaixo | Prova sintética, versões fixadas e alcance de cada ferramenta |

O [levantamento das fontes](CONTINUITY_SOURCES.md) reconstrói os documentos prioritários, incluindo a contribuição do #587. A revisão recente de pendências foi documentada em 03/12, e a orientação de cobrança de 04/12 atualizou critérios sem depender de uma nova rodada completa. Os checkpoints de 29–30/11 são úteis para localizar o trabalho, mas não bastam para determinar a orientação vigente ou o estágio da memória em outras branches.

## Memória que vale preservar

Reutilizar a chave já definida na [matriz de cobertura](../auditoria-operacional/missoes/MATRIZ_MODELO.md) e no [registro de rodadas](../auditoria-operacional/missoes/REGISTRO_DE_RODADAS.md): **rodada + escola + programa/ação + competência + despesa/ocorrência**. A nova preparação não introduz identificador operacional no banco.

| Camada | Conteúdo necessário | Limite de interpretação |
| --- | --- | --- |
| Fonte | Identidade de origem, versão observada, hash dos bytes lidos quando disponível, destino autorizado e página/aba/célula | Nome ou link não prova leitura. Hash não prova autenticidade fiscal ou assinatura válida. |
| Observação | Dado extraído, localização, método, momento e grau de inspeção | Pasta vista, arquivo localizado, original lido e conteúdo conciliado são estados diferentes. |
| Análise | Pergunta, recorte, regras, cálculos/cruzamentos, conclusão e dependências | Um resultado parcial não cobre automaticamente todo o acervo ou cadastro. |
| Aprendizado | Erro observado, causa comprovada ou hipótese, solução testada, ambiente e limite | A solução de um caso não se torna exigência universal para as escolas. |
| Ação e resultado | Registro canônico envolvido, versão, operação autorizada e releitura independente | Sugestão, tentativa de gravação e efeito confirmado são fatos distintos. |
| Continuidade | ID da rodada, autoria por ato, datas separadas, revisão vinculada, cobertura e próximo passo | Timestamp e autor do commit não são a data e o autor da análise institucional. |

RADAR/Supabase conserva o estado oficial das operações; SharePoint/OneDrive conserva os originais; fichas e relatórios preservam evidências e raciocínio; GitHub compartilha método e conteúdo autorizado à publicação. Outlook sustenta os fatos de comunicação observados, e sistemas governamentais podem sustentar repasses e outras informações oficiais conforme consulta autorizada. A memória histórica iniciada em `radar_private.pdde_*` complementa essas fontes e preserva o seu corte. Referenciar um artefato privado não comprova que a próxima conta conseguirá recuperá-lo. A confirmação de acesso faz parte da passagem.

### Memória financeira com relações múltiplas

Uma despesa pode ter vários pagamentos; uma transferência pode quitar ou agrupar mais de uma obrigação; retenções, estornos, devoluções e recomposições precisam de relações e evidências próprias. Não impor uma relação 1:1 entre nota, pagamento, documento e pendência. A ligação deve permitir percorrer os dados nos dois sentidos: da nota aos débitos e documentos; do débito à despesa e à justificativa; da pendência às versões que fundamentaram a abertura e a revisão.

Um eventual modelo mais amplo precisaria preservar montante e natureza de cada vínculo, datas do fato e da observação, contas de origem/destino quando autorizadas e cobertura da conciliação. Na conta compartilhada do Qualidade, atribuir uma ação exige evidência; aplicação e resgate interno não representam novo repasse consolidado. Esses aspectos registram possibilidades para eventual avaliação; não definem agora uma implementação ou fila de trabalho.

## Quando reaproveitar e quando revisar

O agente deve começar pela pergunta e pelo conhecimento já disponível. Se o pedido for apenas melhorar a redação, pode aproveitar a conferência anterior e informar sua data. Para posição atual, deve consultar o estado atual pertinente. Para nova conclusão documental, conferir as fontes cuja mudança, falta ou dúvida afeta essa conclusão. Esse fluxo deriva da memória original, do runbook analítico e do roteiro de revisão de pendências.

| Situação observada | Consequência para a revisão |
| --- | --- |
| Mesma identidade, mesmos bytes, mesmas dependências e recorte comprovados | Conclusão candidata ao reuso, com fonte, data e cobertura explícitas |
| Arquivo renomeado ou movido, identidade e bytes preservados | Atualizar a referência; a mudança do nome sozinha não exige reler o documento |
| Uma fonte foi substituída | Rever as conclusões dependentes, preservando a versão anterior |
| Nova regra aplicável, documento inalterado | Rever interpretação/providência segundo a regra; os fatos anteriores podem continuar úteis |
| Registro canônico mudou | Confrontar a conclusão com o estado e histórico pertinentes |
| Novo documento ou decisão entrou no recorte | Verificar quais conclusões a novidade pode afetar, inclusive quando não estava na lista antiga de dependências |
| Nova pergunta, outro período ou outra unidade de contagem | Recalcular o recorte; não transportar um total ou percentual sem sua definição |
| Fonte inacessível, versão/observação desconhecida ou inventário incompleto | Declarar o limite; não transformar desconhecido em igualdade, ausência ou zero |

Para uma pergunta histórica, conservar o corte e a regra pertinente àquela pergunta; uma orientação atual não reescreve automaticamente o que se sabia na data da análise. Para uma providência atual, aplicar a orientação vigente. Identidade, data do documento, data da análise, observação do estado atual e publicação são dimensões separadas.

## Preparação executável

Na raiz do repositório, o catálogo e o comparador usam a biblioteca padrão do Python. O perfil PDF/Excel/SQL tem instalação própria. Instruções completas: [reuso](../../tools/radar-intelligence/REUSE.md) e [ambiente analítico](../../tools/agent-analytics/README.md).

```sh
python3 tools/radar-intelligence/continuity_catalog.py --check
python3 tools/radar-intelligence/continuity_catalog.py search "memória existente" --limit 3
python3 tools/radar-intelligence/reuse_plan.py tools/radar-intelligence/fixtures/manifest.json tools/radar-intelligence/fixtures/observed.json
python3 tools/agent-analytics/bootstrap.py --smoke
```

Os manifestos do exemplo são sintéticos. O comparador retorna código zero quando consegue produzir o relatório, inclusive com revisões ou lacunas; zero não significa aprovação. Se uma fonte curada mudar, revisar a mudança, executar `continuity_catalog.py build` e depois `--check`.

### 1. Catálogo de continuidade

O catálogo derivado localiza documentos metodológicos e suas revisões por SHA-256 e hash de blob Git. A seleção é explícita: títulos, papéis, tópicos e cabeçalhos ajudam a busca; os relatórios individualizados não são copiados para o índice. A busca é lexical e devolve referências, acompanhadas das fontes de autoridade. Não interpreta automaticamente o mérito de uma regra.

Arquivos: `continuity-sources.json`, `continuity-index.json` e `tools/radar-intelligence/continuity_catalog.py`. A quantidade de fontes, incluindo o mapa interno, consta no índice gerado. A verificação recusa índice desatualizado, fonte ausente e caminhos fora do repositório. As origens pinadas no catálogo são metadados declarados: a comparação de blob não atesta, sozinha, a relação commit–caminho. As quatro incorporações do #587 tiveram essa relação verificada separadamente e documentada no manifesto de proveniência. Regerar o índice após uma mudança de fonte não substitui a leitura crítica da mudança.

### 2. Comparação das dependências de uma análise

`tools/radar-intelligence/reuse_plan.py` compara um manifesto com uma observação fornecida pelo agente, sem consultar rede ou banco. Considera identidade/hash de fonte, versões de registros, regras/método, consulta/recorte/cobertura e inventários de fontes, regras e registros. O conjunto vazio precisa ser declarado: um novo registro pode tornar falsa uma conclusão anterior de ausência. Regras aplicáveis e registros relevantes são comparados mesmo fora das dependências diretas. Um inventário desconhecido não comprova que nada novo apareceu.

O resultado distingue **candidata ao reuso**, **revisão necessária** e **não verificável**, por conclusão e com motivos. Ele verifica a coerência dos metadados fornecidos. Não observa os originais por conta própria, não certifica o mérito da análise e não autoriza operações. As fixtures são inteiramente sintéticas; manifestos institucionais devem permanecer em destino compatível com seu conteúdo.

### 3. Perfil isolado para PDF, Excel e SQL

`tools/agent-analytics/` concentra um ambiente reproduzível dos agentes: Python 3.12, DuckDB 2.0.1, openpyxl 3.1.5, XlsxWriter 3.3.6 e PyMuPDF 2.2, com 16 distribuições fixadas por versão e hash. Os usos comprovados são os que aparecem na metodologia real: texto e página de PDF, inspeção/renderização, fórmula versus valor armazenado de Excel, cruzamentos por chaves, relações múltiplas entre despesas e pagamentos e precisão decimal. As 31 verificações e a contraprova do XlsxWriter anterior estão na [evidência do perfil](evidence/agent-environment.md).

O perfil não integra o bundle do site. Openpyxl não recalcula Excel: `data_only=True` lê o último valor armazenado. Texto extraído/OCR não comprova assinatura, atesto ou correção da despesa. A presença de `pdfsig` não equivale à validação da cadeia de um documento institucional. A verificação visual continua necessária onde a metodologia a exige.

## Possibilidades futuras, sem plano aprovado

| Entrega ou possibilidade | Conteúdo | Critério de eventual avaliação |
| --- | --- | --- |
| Preparação executada nesta entrega | Fontes recuperáveis, comparação de dependências e ambiente isolado comprovado | Ferramentas reproduzíveis, casos sintéticos materiais, limites e checkpoint remoto |
| Reutilização da memória já iniciada | Conferir o catálogo `pdde_evidence_runs`, fontes, valores, comunicações e snapshots do #587; vincular revisões e novas observações sem repetir a auditoria | Acesso autorizado confirmado; corte, marcador de fechamento, versões e cobertura verificados; lacunas históricas preservadas |
| Consultas reutilizáveis | Transformar perguntas recorrentes em definições revisáveis de filtros, chaves, métricas e parâmetros | Resumo/detalhe reconciliados; valores registrados separados de pagamentos e saldos comprovados; fontes e data citáveis |
| Investigação em linguagem natural | Agente recupera trabalho existente, identifica fontes e formula consultas e cruzamentos novos conforme a pergunta | Consultas recorrentes reaproveitadas; investigações novas com chaves, granularidade e resultados verificados; fonte/regra/recorte e lacunas explícitos |
| Visualizações e painéis | Comparações e acompanhamento com recorte/cobertura visíveis e ligação ao detalhe | Benefício validado em perguntas reais; plano específico para qualquer funcionalidade nativa |

As possibilidades aqui registradas preservam pensamentos preliminares do proprietário e referências técnicas dos agentes. Não são plano de execução, fila aprovada ou compromisso de iniciar outra frente. Esta entrega encerra a preparação já realizada e sua integração autorizada. As possibilidades registradas não têm uma ordem de prioridade aprovada. Consultas reutilizáveis são atalhos e referências de qualidade; não limitam o agente a perguntas antecipadas por um desenvolvedor. A preparação atual não implanta um assistente de linguagem natural no produto, não fornece execução irrestrita de SQL e não cria schema de produção. O PyMuPDF 2.2 inclui modelos de layout/ONNX no perfil analítico; sua inferência não foi validada neste smoke. Índices semânticos e embeddings podem ser avaliados depois de organizar identidade, versão, cobertura e permissões; sem esses controles, similaridade textual não resolve a confiabilidade da consulta.

### Exemplos de perguntas possíveis

- “Quais pendências abertas ainda exigem providência das escolas neste programa e mês?” Usar posição atual, responsável e regra vigente; preservar histórico de resolvidas/canceladas.
- “Quais despesas cadastradas já têm pagamento conciliado e quais só têm evidência fiscal?” Cruzar registros e memória documental por IDs; classificar cobertura sem confundir montante cadastrado com débito pago.
- “O que mudou depois da última análise e quais conclusões precisam ser revistas?” Comparar inventários, versões, registros e decisões; manter a análise anterior e a revisão vinculada.
- “Quais erros de leitura ou conciliação já ocorreram neste tipo de documento?” Recuperar aprendizados com etapa, causa e solução comprovada; distinguir técnica de regra institucional.
- “Compare saldos e rendimentos confirmados entre períodos.” Usar apenas parcelas documentalmente conciliadas; não somar transferências internas como novos recursos nem converter faltantes em zero.

Para avaliar benefício, registrar tempo de recuperação, quantidade de originais reabertos, conclusões reaproveitadas/revisadas/não verificáveis, cobertura e divergências encontradas. Essas são métricas propostas; a preparação sintética não demonstra ganho de produtividade com o acervo real.

## Limites deste levantamento

A investigação leu código, schema versionado e documentação pública do próprio repositório, incluindo a contribuição ainda aberta do #587 após a indicação do proprietário. Não verificou o banco hospedado, originais institucionais, relatórios privados de outras contas ou instalações em todas as máquinas. Os pontos ainda desconhecidos são esses fatos de ambiente e cobertura, e não a existência ou a localização nominal de Radar Intelligence.

A atualização inicial de ferramentas permanece documentada no [PR #595](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/595). Seu piloto DuckDB continua válido como prova sintética delimitada. A hipótese inicial de falta de um projeto separado foi corrigida após o esclarecimento do proprietário e a leitura das fontes por conteúdo.

### Cobertura agregada de memória (sem abrir conteúdo de todas as unidades)

Para aferir a extensão da memória disponível em até 12 competências consecutivas,
use `python3 -B tools/radar-intelligence/retomar.py cobertura --inicio 2026-01 --fim 2026-12`.
Para uma carteira, acrescente `--escola CODIGO` uma vez por unidade. Execute o SQL gerado em um conector autorizado, somente leitura. O resultado tem uma linha por competência e não retorna payloads individuais.

A consulta distingue unidades com vínculo a rodadas, unidades com conteúdo recuperável, referências com mês explícito, despesas de outubro pagas em novembro, referências de período sem mês confirmado no item e passagens operacionais. A contagem inclui versões; não é quantidade de análises completas, fatos financeiros únicos ou documentos. Use a retomada individual para examinar o conteúdo de um recorte. Não amplie a consulta individual para materializar todo o ano e todas as unidades de uma só vez: isso pode multiplicar os JSON históricos e o volume temporário no banco.

Verificação reproduzível em PostgreSQL descartável: execute
`node CAMINHO/tools/radar-intelligence/fixtures/verificar_cobertura_memoria.mjs`
de uma pasta separada com `@electric-sql/pglite` instalado. Compara os agregados da consulta nova com o conteúdo devolvido pela consulta original em múltiplas escolas/competências, distingue ausência de conteúdo e testa volume sintético de 163 escolas, 12 meses e 52 rodadas. Nenhuma credencial ou dado institucional entra na fixture.
