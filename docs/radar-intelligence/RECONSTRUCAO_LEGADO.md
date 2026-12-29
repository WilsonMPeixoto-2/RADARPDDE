# Reconstrução retroativa da memória existente

Não confundir reconstrução de conteúdo com nova análise dos originais. A iniciativa original de novembro e dezembro exige dados, análise crítica, decisões, aprendizados e continuidade entre agentes. Nesta etapa, recuperar primeiro o que já foi documentado e gravado, preservar as datas de origem da análise e distinguir o momento da reconstrução. Não reabrir SharePoint para informações que permanecem recuperáveis no sistema, nem preencher lacunas por inferência. Não armazenar cópias dos documentos originais.

## Ferramentas e prova da primeira etapa, 28/12/2026

1. [Mapa das rodadas legadas](../../tools/radar-intelligence/consultas/mapa_rodadas_legado.sql): consulta o catálogo em leitura e conta vínculos explícitos de pendências, comunicações, fontes de demonstrativo, fichas por escola e itens identificados. Não supõe cobertura a partir do período. Encontrou 52 rodadas, oito sem vínculo individual nos campos examinados; sete destas eram rodadas documentais antigas. Sua existência está comprovada, mas o vínculo por escola precisa ser recuperado dos documentos.
2. [Reconstruir relatório histórico](../../tools/radar-intelligence/consultas/reconstruir_relatorio.sql): recebe o ID do relatório, escola(s), competência e um corte independente do banco. Usar somente relatórios com a estrutura `relatorio_por_escola_v1`. Aquele relatório de 17/12 foi registrado no catálogo em 20/12; o corte independente usado foi o fim de 17/12/2026, e não a hora exata de produção do relatório. Consulta as seis tabelas auditadas no corte e situação atual (incluindo provisórios apenas atualmente), compara pendências pelo ID, recupera tentativas, revisões financeiras, comunicações e retratos. Não associa uma análise narrativa à ocorrência apenas pelo valor ou texto.
3. [Segmentar e preparar memória de origem conhecida](../../tools/radar-intelligence/reconstruir_legado.py): em arquivos JSON separados por escola, registra seções históricas com página, rodada, hash e conteúdo original. Conserva a referência para registros e eventos, sem duplicar a base operacional. O script rejeita mistura de rodada/competência, escola incompatível ou duplicidade. Exemplo: `python3 -B tools/radar-intelligence/reconstruir_legado.py PASTA_PRIVADA saida_privada.json`. Os JSON de resultados devem ter nome por código escolar. Use apenas conexão institucional autorizada para a extração.
4. [Recuperar relatórios Git históricos](../../tools/radar-intelligence/indexar_legado_git.py): entrada JSON de fontes com caminho, commit, blob, período, ID da rodada e conteúdo integral lido do GitHub; segunda entrada cadastro oficial com id e denominação. Confere o blob Git dos bytes recebidos e recupera seções, linhas de tabela e parágrafos com código explícito ou nome exatamente identificável e único. Se houver códigos concorrentes ou exclusões, o trecho precisa de revisão. A data da observação e o período da fonte continuam distintos. Não converte menção textual em conclusão. O resultado inclui seções de aprendizagem e a ressalva de vigência.

A reconstrução ao vivo retornou 25 fichas e 75 blocos de raciocínio e decisão, com texto e hash preservados. Foram confrontados 458 registros no corte independente e 483 atuais (83 fichas, 67 despesas, 22 bens, 204 pendências, 106 tentativas e um movimento provisório). Das 204 pendências comparadas por ID, 67 eram iguais, 113 tinham revisão sem mudança de situação, 22 mudaram de situação e duas eram novas desde o corte. Foram vinculadas 56 revisões financeiras mensais, 153 registros de comunicações (48 com data/evidência de envio, não necessariamente mensagens únicas) e 228 posições escola/retrato. Não somar versões de memória como pagamentos nem atribuir origem de um crédito só por coincidência de valor.

Das sete rodadas documentais antigas, 18 fontes GitHub foram lidas diretamente no commit registrado, e todos os blobs conferiram byte a byte. O extrator recuperou 148 trechos ligados a 27 códigos escolares (132 por código explícito, 14 por nome exato único no cadastro atual e dois por designação exclusiva registrada) e dez seções históricas de aprendizado. Dois trechos exigem revisão de escopo. Há documentos sem vínculo de escola explícito; não preencher essa lacuna mediante aproximação.

O pacote de reconstrução contém somente dados derivados, não os PDFs ou planilhas originais. O conteúdo individual e as cargas candidatas permanecem em destino privado autorizado. Não publicar dados, planilhas, cargas SQL ou credenciais neste GitHub.

**Persistência prevista**: oito registros candidatos no catálogo privado, um derivado do relatório de novembro e sete ligados às respectivas rodadas documentais antigas, com `role=memoria_reconstruida_v1` e `fichas` por escola. A nova entrada `retomada.sql` lê esses campos por identidade, sem reconstruir o documento inteiro. O índice público conserva a referência da reconstrução, não os dados individuais. Registrar o instante real da reconstrução e conservar no conteúdo o corte histórico, período, versão e proveniência. A aplicação exige referência na main e autorização; manter IDs da origem e nunca sobregravar rodadas existentes. O pacote é candidato, nenhuma carga institucional realizada.

**Lacunas remanescentes**: conferir a associação de cada trecho a documento/ocorrência e à regra que efetivamente vigorava; recuperar as análises que não têm seção individualizada ou código no documento, histórico completo de movimentações bancárias, corpo e respostas efetivas das comunicações, fontes novas/alteradas. Para outros recortes, aplicar o mapa de rodadas e expandir progressivamente, sem refazer o que foi recuperado. Seis testes sintéticos confirmaram a segmentação preservando a origem, rejeição de blob divergente, identidade inequívoca e exclusão de nomes ambíguos. O resultado real foi validado em agregados e por 25 consultas individuais com as mesmas contagens.

## Segunda etapa: acesso efetivo à memória já gravada (28/12, 22h25 BRT)

A consulta original recuperava apenas itens de algumas chaves JSON. Havia dados históricos já guardados no próprio catálogo que o agente não recebia: `dados` das posições de fichas, despesas, bens e textos operacionais, `posicoes` de rendimentos, provas e achados de conferência, versões de minutas e decisões editoriais. A consulta agora utiliza identificação explícita da escola e da competência, inclui campos `school_id`, `competence_id` e `competence_origin` e vincula textos sem código somente por ID de pendência e retrato daquela mesma rodada. A origem outubro/pagamento novembro continua explicitamente marcada. Quando não há mês no próprio item, declara esse limite. Não duplica registros históricos: recupera as versões que já existem.

A comparação real no Supabase, **somente leitura**, para novembro nas 38 unidades já analisadas (25 carteira Wilson, 13 carteira Alzira) recuperou:

| Conteúdo histórico selecionado | Antes | Candidata |
| --- | ---: | ---: |
| Registros de memória por unidade, incluindo versões distintas | 448 | 1.610 |
| Bens | 0 | 57 |
| Despesas | 0 | 186 |
| Posições de fichas técnicas e de bonificação | 0 | 254 |
| Textos operacionais | 0 | 615 |
| Inventário parcial / posições de fontes e rendimentos | 189 | 214 |
| Triagem de comunicações | 234 | 234 |
| Fichas do relatório | 25 | 25 |
| Revisões de minutas, achados, provas, despesas de origem outubro pagas em novembro | 0 | 25 |

São **1.162 referências adicionais a registros já existentes**, não 1.162 documentos, despesas ou novos lançamentos. Não somar versões anteriores e posteriores como fatos financeiros independentes. Resultados por unidade preservam a proveniência; nenhuma nota, análise, bonificação ou pendência institucional foi alterada.

A retomada operacional também foi separada do histórico amplo. A chave de cadeia é escola + competência + modalidade + programa; uma versão importada por último não toma o lugar de uma passagem operacional. O registro rejeita predecessor de outro recorte e novo ramo sobre passagem superada; a consulta sinaliza cabeças concorrentes/inconsistentes. Repetição idêntica permanece idempotente. Se o programa não for indicado, as cadeias são exibidas separadamente. Evidência ampla nunca se transforma em instrução vigente por ordenação de data.

**Verificação reproduzível:** 114 testes Python aprovados. A fixture [retomada_recortes.py](../../tools/radar-intelligence/fixtures/retomada_recortes.py) gera um conjunto sintético sem credenciais, para PostgreSQL descartável. Com `@electric-sql/pglite` instalado numa pasta temporária fora do repositório, execute `python3 -B CAMINHO/retomada_recortes.py > steps.json`, depois `node CAMINHO/executar_retomada_recortes.mjs steps.json` naquela pasta. Foram aprovados 13 cenários no PostgreSQL WASM, incluindo passagem técnica e bonificação no mesmo mês, relatório reconstruído registrado por último, predecessor de outra escola/programa/modalidade, raiz duplicada, sucessor já superado, idempotência e concorrência de cabeças. O cenário de seleção histórica também exclui escola e competência diferentes.

O extrator também passou a identificar subtítulos/itens nominais de outra escola, não apenas códigos numéricos, em seções mistas. Releitura dos 18 blobs registrados no lote anterior com o cadastro institucional de 163 unidades: os 148 trechos permaneceram com a mesma classificação (dois explicitamente marcados para revisão). Nenhum dado privado individual foi publicado no GitHub.

**Estado:** candidato, sem alteração institucional. A integração e a persistência do lote privado continuam dependentes de validação e autorização. Ainda há papéis históricos sem identificação explícita ou sem ligação inequívoca a uma unidade/competência. Esses pontos não devem ser completados por inferência.

## Registro e releitura do primeiro lote (29/12/2026)

Com autorização expressa do proprietário, as oito reconstruções e uma primeira passagem de consulta foram acrescentadas ao catálogo privado. A leitura posterior confirmou os nove IDs, fingerprints e igualdade integral do JSON proposto com o JSON gravado. Datas de observação e de gravação seguem separadas. Nenhum registro anterior das 13 tabelas examinadas foi modificado; a revisão do controle aponta exclusivamente nove novas entradas no catálogo.

A primeira passagem, de modalidade consulta e estado parcial, preserva cinco fontes, três conclusões e duas lacunas materiais. A consulta de retomada recuperou uma única cabeça operacional no recorte da passagem e as referências reconstruídas pertinentes, sem abrir originais. A recuperação do estado registrado não equivale a reanálise da documentação nem a confirmação de ausência de novas entregas. O índice contém apenas referências e metadados neutros; o conteúdo, códigos individuais do piloto, SQL de carga e comprovantes permanecem privados.

A próxima etapa é empregar a passagem na prática por outro agente autorizado, verificar novidades documentais e preencher as lacunas que não puderem ser recuperadas do histórico. O controle de continuidade precisa corresponder ao novo índice publicado; não declarar fechamento do marco até reler a versão efetivamente publicada e confirmar o registro.

## Do movimento à análise anterior

Use a etapa 4 do pacote de retomada ou gere a mesma consulta. Substitua o código fictício. Execute o SQL gerado no Supabase autorizado. O primeiro exemplo consulta o que está registrado hoje. O segundo mostra o que já era conhecido no instante indicado, em horário de Brasília.

```sh
python3 -B tools/radar-intelligence/consulta.py memoria_integral --escola 04.00.000 --mes 2026-11
python3 -B tools/radar-intelligence/consulta.py memoria_integral --escola 04.00.000 --mes 2026-11 --corte 2026-12-20T12:00:00-03:00
```

1. Leia `versoes_financeiras` em ordem de gravação. Compare escola, chave, revisão, período, datas, motivo e SHA-256. A última revisão conhecida é escolhida antes do filtro mensal. Um intervalo anual por si só não comprova análise de cada mês. Preserve o histórico sem somar as versões.
2. Em `memoria_financeira_legado`, abra `fatos_da_competencia` e procure em `rastreio_por_item` o mesmo grupo e a mesma ordem, contada a partir de 1. O mês do débito pode ser diferente da competência da nota. Casos comparativos continuam separados dos movimentos. Datas impossíveis ficam entre os itens sem competência.
3. Use a referência em `origens_bancarias` na lista de fontes da própria revisão. A consulta exige identificação única, versão por SHA-256 e páginas dentro do documento. Para saldos e transferências, procura os dois lados. Isso localiza a evidência examinada à época. Para afirmar que o original continua igual, confronte a versão no inventário autorizado. Reabra só o que mudou ou ficou insuficiente para a tarefa.
4. Em pagamentos, `despesa` recupera o evento da versão citada na memória. Confira a avaliação fiscal e consulte `ficha_na_gravacao` para a bonificação e análise técnica disponíveis quando a revisão foi salva. A seleção usa o ID da ficha da despesa e o último evento no instante da gravação. Não presume que o agente tenha usado uma regra ou uma ficha específica sem prova. A mesma ficha pode contextualizar vários pagamentos.
5. Compare com `despesa_no_corte`. A versão posterior pode conter outra avaliação. Abra a trajetória pelo ID se precisar dos eventos intermediários. Ausência ou conflito de ID, versão, escola, competência, programa ou valor cadastrado impede a associação automática. A conferência usa o valor cadastrado na memória, preservando o débito bancário separado. Um provisório permanece identificado como tal na memória daquele momento. Consulte a posição atual antes de tirar conclusões.
6. `indices_conferidos` lista apenas referências reconstruídas conhecidas até o corte. O formato `memoria_financeira_legado_v1` exige coincidência de origem, escola, chave, revisão, período, datas de observação e gravação em UTC, rótulo e SHA-256 do conteúdo. Lista vazia indica falta de referência confirmada. A revisão privada continua recuperável. Uma reconstrução posterior não se torna a rodada original.

Mantenha a consulta de conta e extrato na etapa 6. A referência a uma página não autoriza criar linhas bancárias, conciliar uma conta ou considerar quitada uma despesa. Antes de uma ação ou comunicação, cumpra a conferência de uso do [roteiro vigente](CONSULTAR.md).

### Verificação de retomada em 29/12/2026

Pedido do proprietário para continuar a partir das entregas existentes. Base de código `22ad01ff`, após as mudanças de consulta das PRs #674 e #675. Trabalho limitado a leitura e testes. Sem gravação de dados institucionais, reabertura de originais ou nova análise escolar. Identificadores individuais, conteúdo, valores e provas privadas ficam fora do repositório.

| Verificação no Supabase institucional, em horário de Brasília | Resultado observado |
| --- | --- |
| Catálogo e posição de controle | 61 rodadas mapeadas e 7 marcos. Versões do banco coincidiram com o marco 07. O guia na revisão do marco foi conferido. As mudanças posteriores no guia descrevem a consulta financeira e as comunicações. |
| Retomada de outra sessão, pela conexão disponível | Uma passagem parcial de consulta recuperada com 5 fontes, 3 conclusões, 2 lacunas e próximo ato. Ainda falta provar a passagem com outra identidade. |
| Novembro, carteira de 25 escolas, 04h15 | 377 registros operacionais confrontados por tabela, escola, ID e todos os campos devolvidos, sem falta ou divergência. Abrange fichas, despesas, pendências, bens e provisórios. As 83 fichas tinham bonificação e análise. As 153 referências de comunicação incluem 48 com envio datado e evidência. Não medem corpos integrais. |
| Dois cortes de 20/12 às 12h e 20h, uma escola em novembro | 19 pendências abertas no primeiro. No segundo, 7 abertas e 12 resolvidas. A revisão financeira passou de 1 a 2. |
| Movimento, fonte e análise, uma escola de setembro a novembro | 12 pagamentos, 2 créditos e 10 transferências com página e versão localizadas. Três posições mensais com dois lados. 11 pagamentos recuperaram despesa e ficha. Um provisório ficou sem associação fiscal. Três versões de despesa posteriores, uma com avaliação fiscal diferente. |
| Limite entre versões | Um microssegundo antes da gravação a revisão não aparece. No instante exato os itens já aparecem e as modificações posteriores ainda não. |
| Memória financeira das 25 escolas, recorte de setembro | 29 revisões distintas, 27 vigentes. A comparação das 29 com a proposta privada conferiu. Zero referências de reconstrução gravadas nesse formato às 04h15. Simulação somente em leitura das duas entradas candidatas encontrou exatamente uma referência por revisão. |

O teste inicial mostrou que a consulta ainda não devolvia os vínculos por item. Um segundo teste aceitou uma data impossível. Após as correções, passaram 106 verificações de memória financeira e comunicação no PostgreSQL descartável, 51 do livro de movimentos e 26 de fechamento. A cobertura sintética também passou. A suíte Python passou nos 145 testes da base desta entrega, incluindo uma matriz reproduzível de 320 combinações de XML, com releitura e repetição. São variações sintéticas. O catálogo de 28 fontes e as 9 revisões de critérios foram conferidos.

**Próximo ato.** Antes de qualquer gravação autorizada, conferir se outra sessão já publicou as duas referências candidatas. Revalidar os 29 conteúdos, usar apenas as referências que ainda faltarem e conferir a leitura posterior. Acompanhar índice, marco e cobertura. A etapa por conta continua sem movimentos normalizados no corte. Uma linha sem conta, versão ou localização adequada fica para verificação dirigida. Esta prova não certifica as demais escolas e competências.
