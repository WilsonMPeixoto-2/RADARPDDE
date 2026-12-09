# RADAR PDDE — análise funcional de usabilidade e experiência humana

> **Evolução autorizada após este estudo:** as propostas U01–U09 e a aplicação proporcional dos princípios visuais foram implementadas em Preview no PR #600. Consulte [entrega, evidências e limites](PREVIEW.md). Os trechos abaixo preservam o estado exploratório e as conclusões do estudo original; não descrevem uma aprovação para Production.

**Data:** 08/12/2026.  
**Classe:** estudo de produto, exploratório e não canônico.  
**Base de código:** `7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c`, main consultada nesta rodada.  
**Registro remoto:** [PR #599](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/599).  
**Escopo autorizado:** analisar e propor melhorias; preservar remotamente a reflexão e a proposta anterior de RADAR Intelligence. Este estudo não autoriza a implementação de suas sugestões.

## 1. Resultado da análise

O RADAR já oferece recursos importantes para o trabalho diário: pesquisa global, filtros, próximos passos, retorno à origem, histórico pesquisável, avaliação individual de documentos e gestão contextual de pendências. A oportunidade principal é **diminuir o esforço para encontrar, compreender e continuar o trabalho que essas funções já permitem fazer**.

A recomendação é melhorar primeiro três jornadas: localizar o registro desejado dentro da escola; percorrer uma seleção de escolas sem perder essa seleção; e chegar à lista ou aos documentos com menos deslocamento e menos competição visual. Pequenos ajustes de linguagem e aparência dos controles complementam essas mudanças.

O estudo não propõe reconstruir o sistema, criar outra central de tarefas ou colocar toda a experiência dentro de um chat. A proposta futura do [RADAR Intelligence](../../radar-intelligence/development/2026-12-08-product-proposal/README.md) permanece separada desta avaliação do produto operacional.

## 2. Como as conclusões foram obtidas

Foram lidos o roteador `AGENTS.md`, o estado do projeto, o modelo canônico, o catálogo de superfícies, as decisões aplicáveis e os módulos que efetivamente compõem a interface. A leitura incluiu `app.js`, as extensões carregadas por `config.js` e `product-extensions-bootstrap.js`, os modelos de busca/pendências/histórico e as camadas posteriores de CSS. Isso evita propor como novidade uma função que já foi incorporada por uma extensão. [C01][C02]

Três leituras complementares examinaram navegação, trabalho operacional e composição visual. A integração confrontou os achados com o código e com a interface. A consulta de impacto `node scripts/check-prontuario-impact.mjs --query --phase=T5 --surface=ui` retornou dez obrigações de UI; elas foram usadas como restrições de preservação, sem reabrir o ciclo T0–T6.

O acesso inicial ao site não estava autenticado. Depois de autorização e fornecimento de acesso pelo proprietário, foi possível observar **o ambiente publicado, no perfil Controlador**, em viewport de **1363 × 936 CSS pixels**. Foram percorridos Painel, Carteira, Prontuário, Histórico cronológico e Pendências, incluindo a abertura de um detalhe. As ações se limitaram a acesso, navegação, pesquisa e leitura; não houve cadastro, edição institucional, envio de comunicação ou exportação.

As capturas e árvores da interface foram usadas para inspeção. O repositório recebe somente a descrição técnica sanitizada: nenhuma credencial, captura com dados institucionais, contato pessoal, conteúdo fiscal ou árvore bruta da sessão foi acrescentada a este estudo. Os exemplos de rótulos e jornadas abaixo não são novos fatos administrativos sobre escolas.

### Alcance de cada evidência

| Evidência | O que sustenta | Limite |
| --- | --- | --- |
| Código no SHA indicado | Comportamento implementado, fontes de estado, composição e recursos existentes | Não mede satisfação, frequência de uso ou economia de tempo |
| Navegação autenticada em 08/12 | Presença das funções e composição observada no perfil/viewport descritos | Não certifica todos os perfis, dispositivos ou caminhos de gravação; não houve auditoria do SHA de deployment nesta tarefa |
| Goldens desktop versionados | Referência adicional de composição e evolução visual | O último commit do diretório consultado é de 25/11; não são capturas novas de produção |
| Referências oficiais de design | Critérios para avaliar hierarquia, controles, tabelas e alvos de interação | Não constituem diagnóstico automático de descumprimento do RADAR |

Algumas interações posteriores retornaram timeout da ferramenta de navegação. A abertura do detalhe foi confirmada pela observação seguinte; não se atribui o timeout ao produto nem se propõe correção de desempenho a partir dele. O efeito completo de uma consulta global sobre a retomada da Carteira não foi ensaiado até o fim: o compartilhamento do texto foi observado, e os demais efeitos abaixo estão identificados como leitura do código.

## 3. O que já funciona e deve orientar a evolução

| Capacidade existente | Consequência para as sugestões |
| --- | --- |
| Próximas ações no Painel e no Prontuário, com motivos e acesso aos registros | Dar-lhes melhor posição e legibilidade; não criar outro painel de tarefas [C03] |
| Retorno contextual e preservação de competência/posição | Estender a continuidade para a sequência de escolas, aproveitando os mecanismos existentes [C04] |
| Bonificação, análise técnica e pendência como dimensões distintas | Preservar a separação mesmo em uma lista mais compacta; não criar um semáforo único de “regularidade” [C02] |
| Pendências transversal por padrão, filtros avançados recolhíveis e etiquetas de filtros | Condensar a apresentação sem impor o mês global à fila histórica [C05] |
| Histórico com pesquisa e filtro por tipo | Acrescentar ligações úteis aos registros, sem construir um segundo histórico [C06] |
| Notas individualizadas, ações por item e detalhe contextual de pendência | Melhorar localização e passagem entre registros, mantendo o contexto antes de agir [C07][C08] |
| Identidade visual roxa, tokens, tipografia, modais e drawers já refinados | Evoluir componentes existentes; não instalar outra biblioteca apenas para mudar aparência [C09] |

## 4. Propostas priorizadas

“Benefício alto” é um julgamento de produto para as jornadas descritas, não uma economia quantitativa já medida. Esforço pequeno/médio é relativo ao reaproveitamento esperado do código, não estimativa em dias. A ordem abaixo é uma recomendação para decisão, não cronograma aprovado.

| ID | Proposta | Benefício esperado | Esforço relativo | Sustentação |
| --- | --- | --- | --- | --- |
| U01 | Aproximar listas e documentos do início da tela | Alto, em uso repetido | Médio | Código + observação autenticada |
| U02 | Localizar documento/despesa e saltar ao programa no Prontuário | Alto quando há vários programas/registros | Médio | Código + extensão da página observada |
| U03 | Fazer “Próxima unidade” acompanhar a seleção de origem | Alto para trabalho em sequência | Médio | Código + indicação de destino observada |
| U04 | Separar busca global de filtro local e enriquecer resultados | Alto para encontrabilidade e continuidade | Pequeno a médio | Código + espelhamento de texto observado |
| U05 | Simplificar filtros equivalentes e tornar indicadores reconhecíveis | Alto para compreensão | Pequeno a médio | Código + controles observados |
| U06 | Reorganizar tabelas para comparar e decidir | Alto em notebook | Médio | Código + observação autenticada |
| U07 | Ajustar linguagem de tempo, ausência de registros e exportação | Alto em clareza, mudança pequena | Pequeno | Código; tempo e exportação também vistos na UI |
| U08 | Levar do histórico e da nota ao registro exato | Moderado, recorrente | Médio | Código; histórico também observado |
| U09 | Compactar indicadores no celular se o uso justificar | Condicional ao uso móvel real | Médio | Código; sem homologação móvel nesta rodada |

### U01 — Mostrar o trabalho mais cedo

**Situação observada.** Na Carteira, o bloco com busca e filtros ocupa grande parte da altura disponível; a tabela começa próximo ao fim da primeira tela. Em Pendências, o início da tabela foi medido em aproximadamente **733 px** a partir do topo, no viewport de 936 px de altura. No Prontuário observado, o primeiro bloco de programa começou em torno de 625 px, depois de identidade, cadastro, sugestões, navegação e contexto mensal. Essas são medidas locais da sessão, não um padrão universal de todas as escolas.

O cabeçalho do Prontuário combina “Unidade Escolar”, nome, código e um subtítulo genérico. A edição cadastral recebe forte destaque e uma linha própria. Em Pendências, a abrangência transversal é explicada em vários pontos antes da fila. Os elementos têm propósito legítimo; sua acumulação afasta a tarefa principal. [C05][C10]

**Proposta.** Na Carteira, manter busca e os critérios mais usados à vista, reunindo os adicionais em uma área recolhível com indicação dos filtros ativos. Em Pendências, condensar as explicações sobre abrangência e alinhar busca, escola e competência local quando houver largura. “Mais filtros” já existe nessa tela e deve ser reutilizado. No Prontuário, organizar nome/código/mês com menos altura, reduzir o subtítulo genérico e tratar “Editar cadastro” como ação secundária, mantendo seu acesso fácil.

A compactação deve vir de agrupamento e hierarquia. Diminuir indiscriminadamente fontes, cortar nomes ou esconder contexto apenas transfere o custo para a leitura.

**Como reconhecer o ganho.** Abrir as mesmas telas em notebook e observar se há mais conteúdo útil visível, mantendo reconhecimento imediato de escola, mês, recorte e ação principal. Comparar o caminho até o primeiro registro, sem estabelecer uma meta artificial de pixels para todos os casos.

### U02 — Encontrar uma nota sem percorrer todos os programas

**Situação.** O Prontuário renderiza os programas e suas despesas em sequência. O contexto de mês/programa acompanha a rolagem, mas não equivale a um comando para ir diretamente ao bloco desejado. Cada nota já tem identidade, descrição, valor e ações. A busca global usa notas para enriquecer pendências vinculadas; não cria resultados independentes para todas as notas cadastradas. [C07][C11]

**Proposta.** Um localizador compacto **“Localizar documento ou despesa neste mês”** por número/referência ou descrição. O resultado informa programa e valor; a seleção leva à linha verdadeira e a destaca brevemente. Um comando **“Ir para programa”** pode compartilhar essa pequena área de navegação local.

Exemplo ilustrativo: a pessoa recebeu uma pergunta sobre a “NF 155”. Ela digita a referência, vê em qual programa está e abre a linha correspondente. Não precisa recordar o caminho nem ler todas as despesas anteriores.

O primeiro alcance deve ser a escola e a competência abertas, usando os registros já carregados. Uma busca em todo o acervo de documentos originais pertence a outra capacidade. O localizador não deve retirar silenciosamente itens da consolidação nem trocar o mês global sem tornar isso perceptível.

**Como reconhecer o ganho.** Localizar um registro conhecido e um programa distante usando um caminho direto. Ao sair da busca, o restante da grade e os resumos continuam compreensíveis. Não criar uma tela adicional ou um novo cadastro.

### U03 — Continuar a lista que o usuário escolheu

**Situação confirmada.** “Próxima unidade” já existe. No código, sua sequência é construída ordenando todas as escolas carregadas por designação. Ela não recebe a seleção filtrada de origem. Na interface, ao abrir o único resultado de uma busca escolar, o botão indicava outra escola da sequência geral. Não houve necessidade de modificar qualquer registro para observar isso. [C12]

**Proposta.** Quando a abertura veio de uma lista, usar **“Próxima desta lista”**, com indicação discreta como “3 de 12”. Na abertura direta, manter a sequência geral com um rótulo que a explique. Aproveitar o retorno contextual existente para transportar o recorte e sua ordem. [C04]

**Por que ajuda.** Uma pessoa seleciona escolas para uma determinada providência e trabalha nelas em sequência. O produto pode preservar essa intenção, poupando retornos e nova procura na lista.

**Cuidado de produto.** Se a própria atividade alterar a elegibilidade da escola, a sequência não deve reorganizar-se de forma surpreendente. Uma primeira solução pode manter a seleção da sessão e oferecer atualização explícita. Isso precisa ser escolhido na concepção; não requer uma nova fila institucional persistente.

**Como reconhecer o ganho.** Abrir uma lista filtrada, percorrer seus itens e voltar com os critérios preservados. Para uma lista com um único item, não anunciar outra escola como se ainda pertencesse à seleção.

### U04 — Distinguir “buscar no RADAR” de “filtrar esta lista”

**Situação.** A busca global escreve em `escolaSearchQuery`, variável usada na Carteira. Selecionar um resultado limpa essa variável; fechar a busca não faz a mesma limpeza. A busca local também sincroniza o campo global. Esse espelhamento de texto foi observado na sessão autenticada. A consequência completa de todas as combinações de navegação é evidência de código, não um defeito de produção reproduzido exaustivamente. [C13]

**Proposta.** Usar dois significados estáveis: **“Buscar no RADAR”** encontra destinos; **“Filtrar escolas desta lista”** define o resultado local. Uma consulta passageira no cabeçalho preserva a seleção anterior da Carteira.

Além disso, o resultado de uma pendência pode mostrar **escola · competência · programa · situação** antes da abertura. Hoje a competência participa dos dados e da pesquisa, mas o subtítulo é essencialmente a escola; ao abrir o resultado, a navegação pode atualizar a competência global. Mostrar o contexto facilita escolher entre documentos semelhantes. [C11][C13]

Não é necessário substituir a pesquisa existente. O ajuste deve preservar teclado, foco, destinos e limites de acesso atuais. Resultados de uma busca local de documentos devem continuar identificados como locais.

**Como reconhecer o ganho.** Filtrar uma Carteira, consultar outro assunto no cabeçalho e retomar a mesma seleção. Antes de abrir um resultado semelhante a outros, conseguir identificar seu mês e programa.

### U05 — Eliminar escolhas duplicadas e aparência enganosa de controle

**Situação.** A Carteira apresenta “Pendências” e “Situação documental”. Três alternativas dos dois campos usam os mesmos predicados: aberta/providência da escola; aguardando reanálise/aguardando conferência; sem pendência ativa. Os dois campos combinam seus critérios. Há também uma opção específica útil, “Incorreto sem pendência ativa”. [C14]

**Proposta.** Reunir as condições equivalentes em um bloco de **“Providência atual”**, com vocabulário consistente. Conservar a condição técnica específica e os recortes úteis. Se for importante combinar escolas que têm mais de uma providência ao mesmo tempo, tornar a combinação explícita; não substituí-la acidentalmente por uma escolha exclusiva.

No Painel, “Situação do recorte” tem aparência de caixa de seleção, mas é um indicador: o CSS impede interação por ponteiro e o handler repõe o valor quando há mudança. A melhor representação é um texto como **“Filtro ativo: Aguardando reanálise”**, com uma ação separada para limpar, se necessária. Os cartões existentes continuam selecionando o recorte. Não se afirma que um clique de produção falhou; a questão é a aparência não corresponder ao papel implementado. [C15]

**Como reconhecer o ganho.** A pessoa escolhe “depende da minha reanálise” sem comparar dois filtros quase equivalentes. Na tela, consegue distinguir o que informa um estado do que aceita uma escolha. Essa distinção também é recomendada na orientação oficial de componentes de status. [R02]

### U06 — Tornar as listas melhores para comparar trabalho

**Situação.** A Carteira traz oito colunas, com identificação cadastral, direção/contatos e responsável antes dos campos operacionais. Pendências apresenta nove colunas. Na largura observada, alguns cabeçalhos e textos quebraram em várias linhas estreitas. A questão é leitura e prioridade da informação, não ausência de dados ou de responsividade. [C16][C08]

**Proposta.** Priorizar, na linha de trabalho: escola; competência quando necessária; dimensões operacionais claramente distintas; providência/responsável; ação de abertura. Identificadores cadastrais e informações complementares continuam disponíveis em detalhes acessíveis. Contatos devem permanecer fáceis de obter para a tarefa de cobrança, mesmo que deixem de ocupar uma coluna inteira em toda consulta.

Na fila de Pendências, preservar programa e documento juntos, melhorar sua largura útil, agrupar informações secundárias e preservar espaço para a próxima ação e as datas. A pessoa deve conseguir comparar vários casos sem ler cada linha como um formulário completo. Os detalhes já existentes são um lugar natural para aprofundar a consulta.

Uma tabela é adequada quando a tarefa exige comparação. Transformar tudo em cartões altos pode piorar o trabalho desktop. A orientação oficial de tabelas reforça seu uso para comparação e varredura de linhas/colunas. [R03]

**Como reconhecer o ganho.** Identificar entre algumas escolas qual depende da escola, qual depende de reanálise e qual não tem ação registrada. Conferir nomes longos e dados preenchidos; não aceitar um desenho que só pareça bom com poucas palavras.

### U07 — Fazer os textos responderem à dúvida real

São ajustes pequenos, sem mudança das regras.

| Ponto | Apresentação atual identificada | Ajuste proposto |
| --- | --- | --- |
| Tempo da pendência | “X dias aguardando” sob “Última movimentação” | “Aberta há X dias” ou “Aguardando reanálise há X dias”; a última movimentação fica identificada separadamente |
| Escola sem pendências ativas | “Nenhuma pendência ativa nesta escola! Tudo regularizado.” | “Nenhuma pendência ativa registrada para esta escola.” |
| Exportação de Pendências | Botão “Baixar planilha”; abrangência de todas as situações explicada no `title` | Exibir perto do botão: “Inclui todas as situações e respeita os filtros aplicados” |

O relógio já é diferenciado corretamente no modelo: abertas usam a abertura; aguardando reanálise usa o envio aguardando. A sugestão é explicar os números, sem unificar os cálculos nem convertê-los em prazo vencido. [C17]

A ausência de pendência ativa é uma informação positiva suficiente. Ela não exige declarar toda a prestação de contas regularizada. [C18]

A exportação atual respeita os filtros e inclui os estados completos. Tornar isso visível dispensa o usuário de descobrir o recorte ao abrir o arquivo. Uma alternativa “Exportar esta situação” só merece implementação se houver necessidade recorrente; não é pré-requisito para esclarecer o botão atual. Nenhuma exportação institucional foi disparada nesta revisão. [C19]

**Como reconhecer o ganho.** A pessoa explica a que período os dias se referem e prevê corretamente o conteúdo da planilha antes de baixá-la. Não precisa de uma confirmação adicional para uma ação de consulta simples.

### U08 — Fazer as ligações existentes chegarem ao objeto exato

**Histórico → registro.** O histórico já tem pesquisa, categorias e contexto. Seus eventos preservam identidades de origem, mas a apresentação é textual. A sessão confirmou controles de consulta e itens sem ações de abertura. Oferecer “Abrir pendência” ou “Ver bem” quando houver vínculo resolvível transforma o histórico em caminho para continuar o trabalho. A ligação deve avisar que abre o estado atual; registros removidos permanecem descritos historicamente, sem associação presumida. [C06]

**Nota → patrimônio.** O atalho fiscal já mostra o vínculo e oferece “Abrir Registro de Capital”. Seu handler abre a aba; a tabela de destino já identifica os bens. Fazer esse atalho levar ao bem vinculado e destacá-lo evita procurar novamente o mesmo objeto. Preservar o caminho de volta e o comportamento informativo quando não houver vínculo disponível. [C20]

**Como reconhecer o ganho.** A partir de um evento ou nota, chegar ao registro correspondente sem uma segunda busca. A primeira entrega pode cobrir os vínculos que já possuem destinos claros, sem criar um grafo novo de entidades.

### U09 — Tratar o celular conforme o uso real

O CSS do Painel organiza cinco indicadores em coluna única abaixo de 700 px, com altura mínima de 174 px por cartão. A soma dessas alturas é 870 px, antes de espaçamentos e conteúdo seguinte. Esse é um cálculo sobre o código; não foi medida uma sessão móvel nesta rodada. [C21]

Se o celular for uma superfície recorrente de consulta, representar os mesmos cinco recortes em resumos mais baixos pode aproximar a lista e as ações. Quantidade, rótulo e estado de seleção permanecem visíveis. A economia de espaço deve vir dos adornos e da composição, preservando alvos confortáveis de toque.

A prioridade depende da prática da equipe. Não se propõe reabrir toda a frente mobile somente porque há um breakpoint. Uma alteração futura precisa ser conferida em dispositivo/largura de uso, sem presumir que o resultado desktop se transfere automaticamente.

## 5. Direção estética recomendada

O acabamento visual deve reforçar a distinção entre **contexto, conteúdo, estado e ação**. A identidade roxa pode permanecer. A revisão dos goldens e das telas atuais sugere que o ganho vem sobretudo de organizar o peso dos elementos, com menos caixas competindo pela atenção e mais espaço útil para comparar informações.

| Elemento | Direção proposta | Resultado pretendido |
| --- | --- | --- |
| Títulos e contexto | Nome da tela/escola com destaque; código, competência e explicações em níveis claros | Entender onde se está sem ocupar várias faixas altas |
| Ação principal | Destaque preenchido seletivo no grupo de trabalho | Reconhecer a ação mais provável; edição cadastral não compete com a tarefa mensal |
| Ações secundárias | Botões discretos e rótulos específicos; manter a ação frequente visível | Diminuir competição sem esconder o comando necessário |
| Estados | Texto curto, cor consistente e distinção de botões | Reconhecer situação sem depender exclusivamente da cor |
| Tabelas | Alinhamento, largura útil, boa leitura de nomes/datas/valores | Comparar casos sem fonte excessivamente pequena ou palavras partidas |
| Bordas, sombras e fundos | Reservar maior ênfase para seleção, foco e ação | Dar ritmo visual e reduzir ornamento repetido em áreas densas |
| Espaçamento | Mais separação entre grupos de significado; menos altura em faixas repetitivas | Aproximar a tarefa sem transformar a tela em um bloco apertado |

A referência de botões do GOV.UK recomenda hierarquia clara entre ações primárias e secundárias. A WCAG 2.2 oferece critérios para tamanho/espaçamento dos alvos; o mínimo de 24 × 24 CSS pixels tem exceções e não deve ser interpretado como o tamanho ideal de todo controle. Essas referências orientam uma eventual revisão, sem constituir certificação ou reprovação de acessibilidade nesta análise. [R01][R04]

Não é necessária uma nova família de componentes para experimentar essas melhorias. O trabalho pode aproveitar os tokens, fontes, ícones e controles existentes. A avaliação de ferramentas visuais de setembro é referência histórica, não uma lista atual de pacotes a instalar. [C09]

## 6. Uma primeira entrega proporcional, se o proprietário decidir avançar

A melhor candidata é a jornada **Carteira → escola → registro → próxima escola**. Ela reúne os maiores ganhos de encontrabilidade e continuidade sem alterar o modelo de negócio.

Um conjunto pequeno para comparação poderia reunir: filtros mais compactos e claros; busca local independente da busca global; “Próxima desta lista”; cabeçalho do Prontuário com hierarquia melhor; e localização de documento/programa. Ajustes de rótulos podem acompanhar a superfície tocada. Tabelas, histórico e celular entram conforme o resultado e a frequência de uso.

Isso não obriga a executar todas as propostas juntas. Uma decisão útil pode ser aprovar somente o refinamento visual da Carteira ou somente a localização de documentos. O critério é a dor cotidiana que o usuário reconhece, não a quantidade de itens deste relatório.

### Verificação humana proporcional

| Jornada | Sinal de que a proposta ajudou |
| --- | --- |
| “Preciso abrir uma escola específica” | Busca e resultado aparecem cedo, sem reconstruir filtros |
| “Preciso tratar estas escolas em sequência” | A próxima unidade pertence ao recorte e o retorno o preserva |
| “Onde está esta nota?” | A referência leva à linha e mostra seu contexto |
| “Quem precisa agir aqui?” | Próxima ação, estado e responsável são compreendidos na própria tela |
| “Há quanto tempo isso aguarda?” | A pessoa distingue abertura, envio aguardando e última movimentação |
| “O que esta planilha vai trazer?” | O recorte é conhecido antes da exportação |

Uma futura implementação deve comparar a experiência anterior e a candidata com tarefas reais autorizadas, incluindo nomes longos, listas preenchidas e larguras usadas pela equipe. Contar cliques/rolagens pode ajudar; atribuir percentuais de ganho antes da observação não ajuda. O [gate humano existente](../../reference/FRONTEND_USER_VALIDATION_GATE.md) continua sendo a referência de aceitação.

## 7. Delimitação e continuidade

Esta entrega contém documentação e propostas. Não altera código de aplicação, esquema, dados, dependências ou regras institucionais. Não há nova homologação de gravações, auditoria de infraestrutura ou desenvolvimento do RADAR Intelligence a inferir destes resultados. A hipótese de diferença de tema escuro, levantada na leitura de CSS, foi excluída das recomendações prioritárias por falta de confirmação e de necessidade prática demonstrada.

A reflexão anterior e o Word original do Intelligence estão preservados em [desenvolvimento do produto](../../radar-intelligence/development/2026-12-08-product-proposal/README.md), acompanhados do texto integral e de manifesto de integridade. Este estudo de UX fica no diretório de auditorias do RADAR PDDE porque avalia o sistema operacional atual.

Para continuar, recuperar este estudo, o catálogo de superfícies e as decisões transversais; escolher uma jornada reconhecida pelo proprietário; conferir a situação então vigente da main e da interface; somente depois especificar uma mudança. As sugestões não devem ser convertidas automaticamente em ordens, bugs comprovados ou uma fila aprovada de desenvolvimento.

## 8. Complemento — referência SEIRIO para a linguagem visual do RADAR

**Data:** 08/12/2026. **Natureza:** estudo comparativo e proposta, sem implementação. O proprietário forneceu uma análise de outro agente e o repositório do SEIRIO como referência. As ideias foram confrontadas com o código publicado e com a base já existente do RADAR; não foram tratadas como ordens de portabilidade.

### 8.1. Referência examinada e fatos confirmados

O `AGENTS.md` da `master` do SEIRIO informa que essa branch é referência pública/documental. A comparação utiliza a edição **Plus 1.5.5**, tag `v3.9.5-rio.essencial-1.5.5`, commit **`fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444`**, confirmada no catálogo e na release publicada em 07/12/2026. Isso evita atribuir ao produto publicado apenas o conteúdo mais antigo da branch padrão. [S01][S02]

| Capacidade confirmada | Aplicação possível no RADAR |
| --- | --- |
| Conversão sRGB/OKLCH e redução de croma para trazer cores ao gamut sRGB | Derivar famílias coerentes de superfícies e realces, preservando a identidade roxa |
| Geração por função: superfície, texto, borda, destaque e estado | Tornar previsível a aparência da mesma ação em telas diferentes |
| Pares de texto/fundo e cores semânticas próprias por modo | Manter legibilidade de ações, avisos e situações em claro e escuro |
| Contraste avaliado sobre camadas e misturas de seleção/realce | Verificar o componente em seu contexto, não somente duas cores isoladas |
| Separação entre funções de cor e aplicação aos componentes | Aproveitar partes pequenas sem importar a infraestrutura inteira da extensão |

O código confirma 18 paletas de identidade, fundos independentes e geração de tokens. No fundo personalizado, o modo escuro limita a luminosidade OKLCH a 0,27 e o croma a 0,05; o claro estabelece luminosidade mínima de 0,88. Há metas internas de contraste de 10,5:1, 5,5:1 e 4,5:1 para níveis de texto em cenários delimitados. São escolhas desse produto, não requisitos universais nem promessa de acessibilidade de todas as suas telas. [S03][S04]

A tabela de cores compartilhada pelo proprietário corresponde aos tokens básicos inspecionados em `base.css`. A geração dinâmica pode produzir valores distintos: por isso, copiar somente os hexadecimais não reproduz o resultado do motor e da cascata. [S04][S05]

### 8.2. O que os números dos testes demonstram

A matriz principal contém **351 combinações**: 18 paletas mais nove cores livres extremas, cruzadas com 13 configurações de fundo/modo. O teste usa Chromium, estilos calculados e composição das cores de fundo dos ancestrais. Seus limites são **4,5:1 para os textos selecionados e 3:1 para borda/foco**. Os mínimos divulgados de aproximadamente 5,01:1 e 4,51:1 são resultados históricos observados, não os limites configurados de aprovação. [S06][S09]

As **650 combinações** referem-se a matrizes unitárias de famílias específicas, como Grade, diálogos e Projetos, com verificações de renderização complementares. Não representam 650 jornadas completas adicionais no navegador. [S07]

A matriz de 351 usa uma página representativa, seletores definidos e transições desativadas. Ela não certifica todos os elementos, gradientes, imagens ou intervalos de animação do produto. Nenhuma dessas baterias foi executada novamente nesta comparação. O resultado reutilizável é a metodologia, não a importação automática dessas quantidades.

### 8.3. O RADAR já tem parte dessa base

O RADAR já centraliza cores de superfícies, textos, bordas e estados em variáveis CSS, com valores próprios para claro/escuro. O polimento visual também utiliza `color-mix`, espaçamentos e foco compartilhados. [C22][C23]

O teste de regressão do Prontuário escuro **já calcula contraste com cores efetivas e composição de transparências dos ancestrais**, em um conjunto delimitado de elementos, exigindo 4,5:1. A oportunidade é estender essa disciplina quando os componentes forem trabalhados. Não seria correto apresentar a ideia como ausência total de tokens ou de testes no RADAR. [C24]

A melhoria pode começar com as duas apresentações oficiais existentes. Não há necessidade demonstrada de um seletor com dezenas de paletas, novas dependências ou um motor executado a cada interação do usuário.

### 8.4. Aplicação proporcional recomendada

1. **Completar pares por função visual.** Definir em conjunto fundo e texto das ações, dos estados e das superfícies. Um valor chamado “roxo principal” não descreve sozinho como deve ser usado.
2. **Calibrar o peso das superfícies.** Página discreta, área de trabalho clara, filtros reconhecíveis, seleção evidente e ação principal destacada. Branco em cartões continua sendo uma opção legítima; o próprio SEIRIO o utiliza. A proposta é organizar a hierarquia, não proibir uma cor.
3. **Preservar significado entre telas.** Bonificação, avaliação técnica e pendência continuam dimensões distintas. Texto, posição e forma devem acompanhar a cor. [C02]
4. **Aplicar à jornada já recomendada.** Carteira → escola → registro → próxima escola permite julgar o acabamento junto à localização dos dados, à clareza dos filtros e à continuidade do trabalho. A melhoria cromática não substitui as propostas U01–U04.
5. **Verificar os estados efetivamente usados.** Reaproveitar os testes existentes para as superfícies modificadas, nos dois modos: ação principal/secundária, campo, aviso, linha selecionada e foco. Acrescentar cobertura conforme as mudanças reais, sem multiplicar combinações sem utilidade.
6. **Usar OKLCH onde simplificar a manutenção.** Uma adoção inicial pode gerar tokens durante o desenvolvimento, mantendo valores estáveis no produto. Personalização livre em runtime só se justifica se trouxer benefício reconhecido pelo usuário.

As sete camadas sugeridas na reflexão original são responsabilidades úteis, mas não precisam virar sete pacotes ou serviços. Poucas funções de cor, tokens documentados e testes existentes podem atender ao primeiro recorte.

Sincronização de extensões, iframes e Shadow DOM, assim como recoloração reversível de documentos, atendem a contextos específicos do SEIRIO. Não há justificativa para transplantá-las integralmente ao RADAR nesta etapa. Uma futura visualização documental do Intelligence deverá ser avaliada quando existir uma necessidade definida.

### 8.5. Qualificações e decisão sugerida

OKLCH ajuda a controlar relações perceptuais; sua luminosidade não é a mesma grandeza da luminância relativa usada na fórmula WCAG. O contraste deve continuar sendo calculado separadamente. WCAG AA estabelece 4,5:1 para texto normal e 3:1 para texto grande, com exceções definidas; informações visuais necessárias à identificação de controles e estados têm critério próprio de 3:1 contra cores adjacentes. [R05][R06][R07]

A matemática permite medir e proteger parte da legibilidade. **Beleza, clareza e facilidade de uso ainda exigem julgamento de composição, tipografia, densidade, espaçamento, conteúdo e jornada.** Uma tela pode passar no contraste e continuar confusa. A aceitação deve combinar testes proporcionais e uso humano da tela.

A recomendação é incorporar os princípios de superfície, função visual e validação ao próximo refinamento de usabilidade escolhido pelo proprietário. O motor completo de personalização permanece uma possibilidade, sem prioridade automática. Antes de qualquer reutilização literal, deve-se conferir a licença AGPL-3.0 declarada pelo projeto e preservar os créditos e obrigações aplicáveis. [S08]

**Estado desta entrega:** comparação documental, referências fixadas e recomendações anexadas ao estudo existente. Nenhum código do SEIRIO foi copiado para a aplicação; nenhum tema, dependência ou comportamento do RADAR foi alterado. Este complemento não aprova uma nova frente de implementação.

### Fontes do complemento

- [S01 — Catálogo de releases do SEIRIO][S01].
- [S02 — Release Plus 1.5.5][S02].
- [S03 — Motor de cores: paleta.ts][S03].
- [S04 — Geração de tokens: tokens.ts][S04].
- [S05 — Base visual compartilhada: base.css][S05].
- [S06 — Matriz principal de contraste no Chromium][S06].
- [S07 — Matrizes complementares e alcance de validação][S07].
- [S08 — Licença declarada do SEIRIO][S08].
- [S09 — Resultados históricos de validação publicados][S09].

[S01]: https://github.com/WilsonMPeixoto-2/SEIRIO/blob/fcad2287b8ab5a787c2f5e29e89d86d6206fa7f5/docs/RELEASES.json
[S02]: https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.5
[S03]: https://github.com/WilsonMPeixoto-2/SEIRIO/blob/fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444/sei-comum/src/tema/paleta.ts
[S04]: https://github.com/WilsonMPeixoto-2/SEIRIO/blob/fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444/sei-comum/src/tema/tokens.ts
[S05]: https://github.com/WilsonMPeixoto-2/SEIRIO/blob/fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444/sei-comum/src/ui/base.css
[S06]: https://github.com/WilsonMPeixoto-2/SEIRIO/blob/fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444/essencial/test_essencial.py#L1040-L1217
[S07]: https://github.com/WilsonMPeixoto-2/SEIRIO/blob/fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444/docs/continuity/SEI_RIO_ESSENCIAL_1_4_2_REVISAO_COMPLEMENTAR.md#L43-L70
[S08]: https://github.com/WilsonMPeixoto-2/SEIRIO/blob/fcad2287b8ab5a787c2f5e29e89d86d6206fa7f5/LICENSE.txt
[S09]: https://github.com/WilsonMPeixoto-2/SEIRIO/blob/fcad2287b8ab5a787c2f5e29e89d86d6206fa7f5/README.md#validação-automatizada
[C22]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/styles.css#L6-L108
[C23]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/styles/global-visual-polish.css#L7-L47
[C24]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/tests/e2e/prontuario-dark-contrast-regression.spec.js#L27-L76
[R05]: https://www.w3.org/TR/2026/CRD-css-color-4-20261029/
[R06]: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
[R07]: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html


## Fontes do código e dos contratos

Os links abaixo fixam a base examinada e permitem recuperar o raciocínio mesmo que a main evolua.

[C01]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/config.js#L102-L129
[C02]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/docs/reference/PRODUCT_SURFACE_CATALOG.md
[C03]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/integration/operational-guidance.js#L79-L248
[C04]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/integration/navigation-context.js#L274-L418
[C05]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/integration/pendency-passive-queue-ux.js#L85-L150
[C06]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/integration/school-timeline.js#L129-L235
[C07]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/app.js#L10555-L10988
[C08]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/integration/task-9-pendencias-page.js#L279-L432
[C09]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/docs/evidence/2026-09-27-pr378-tooling/DESIGN_TOOLING.md
[C10]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/styles/sidebar-prontuario-polish.css#L147-L195
[C11]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/domain/global-search-index.js#L118-L225
[C12]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/app.js#L9695-L9780
[C13]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/integration/global-search.js#L310-L435
[C14]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/integration/cycle-b-carteira.js#L78-L118
[C15]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/integration/cycle-b-dashboard-result.js#L43-L62
[C16]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/app.js#L7753-L7832
[C17]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/domain/pendencias-view-model.js#L314-L353
[C18]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/app.js#L10094-L10114
[C19]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/integration/task-9-pendencias-page.js#L964-L977
[C20]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/integration/prontuario-operational-ux.js#L120-L181
[C21]: https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/src/styles/painel-controlador-expressiva.css#L930-L949

## Referências externas de design consultadas

Referências primárias consultadas em 08/12/2026; sua aplicação ao RADAR é uma recomendação deste estudo, não adoção de uma nova identidade visual.

- [R01 — GOV.UK Design System: hierarquia de botões][R01].
- [R02 — GOV.UK Design System: indicadores de estado][R02].
- [R03 — GOV.UK Design System: tabelas para comparação][R03].
- [R04 — W3C: tamanho mínimo dos alvos e exceções][R04].

[R01]: https://design-system.service.gov.uk/components/button/
[R02]: https://design-system.service.gov.uk/components/tag/
[R03]: https://design-system.service.gov.uk/components/table/
[R04]: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
