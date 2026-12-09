# RADAR Intelligence

## Proposta de produto e evolução

8 de dezembro de 2026. Versão para discussão, elaborada a partir de PLANEJAMENTO RADAR.docx, da base atual do repositório e de documentação técnica oficial. As recomendações são propostas de desenho e de validação; não representam decisões aprovadas nem funcionalidades já implantadas.

### 1. Direção recomendada

O RADAR Intelligence pode tornar-se um ambiente de investigação institucional no qual pessoas e agentes consultam documentos, relacionam informações, conferem cálculos e preservam resultados que possam ser retomados e atualizados. O principal compromisso do produto seria: toda análise relevante deixa uma memória verificável; toda resposta importante permite chegar às evidências que a sustentam.

O esboço reúne duas intenções fortes: construir uma memória documental e reconstruir a vida financeira das escolas. Recomendo ligá-las por uma unidade de trabalho comum: a investigação persistente. Ela começa com uma pergunta e conserva o recorte, as fontes, os cálculos, as conclusões, as dúvidas e as revisões. Uma investigação pode ser pequena, como explicar um pagamento, ou ampla, como comparar a execução de um programa em várias escolas.

O usuário continuaria podendo trabalhar com agentes no ChatGPT. Uma futura interface do RADAR abriria as mesmas investigações, evidências e resultados. Para alcançar essa continuidade, a memória e as ferramentas precisam ficar acessíveis fora de uma conversa específica, com formatos e operações bem definidos.

A primeira entrega deveria demonstrar uma investigação completa, útil e reaproveitável em um recorte pequeno. O inventário das 27 escolas é uma ambição pertinente; a extração e a interpretação de todo o acervo podem avançar conforme as perguntas e o valor produzido.

### 2. Como eu aperfeiçoaria o esboço

| Ideia do esboço | Aperfeiçoamento proposto |
| --- | --- |
| Versionar todo o acervo | Distinguir catálogo, histórico de metadados, versões recuperáveis e cópias preservadas. Informar a cobertura de cada uma dessas capacidades. |
| Três camadas: arquivos, dados e inteligência | Preservar a divisão e explicitar os vínculos entre uma observação, uma hipótese, uma conclusão validada e uma decisão administrativa. |
| Catálogo integral como primeira etapa | Catalogar metadados de forma ampla quando viável, enquanto uma investigação pequena valida o ciclo completo de valor. |
| Seis eixos de inteligência | Usá-los como capacidades de um produto comum. Organizar a navegação pelas tarefas da pessoa e pelo contexto da escola. |
| Fechamento financeiro mensal | Oferecer posições por data e períodos parciais, além dos meses conciliados. Uma revisão posterior deve preservar o fechamento anterior. |
| Reutilização de análises | Verificar também mudanças em regras, registros e fontes novas. Um arquivo inalterado pode participar de uma conclusão que precisa ser revista. |
| Aprendizado compartilhado | Transformar experiências em métodos revisados, com condições de aplicação e exemplos; medir se o próximo agente consegue utilizá-los corretamente. |

Eu ampliaria, portanto, a definição da lacuna principal. Além do catálogo, o produto precisa de significados financeiros compartilhados, identidade das relações, critérios de validade das conclusões, execução retomável e uma experiência que permita conferir o resultado sem reconstruir toda a investigação.

### 3. Base que já pode ser aproveitada

A consulta ao GitHub confirmou a main em 7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c. A preparação existente inclui um catálogo lexical com 18 fontes metodológicas, um comparador de dependências e um perfil isolado para PDF, Excel e SQL. Os 31 controles documentados desse perfil são provas sintéticas delimitadas. O comparador recebe manifestos fornecidos pelo agente; não observa sozinho o SharePoint ou o banco. Fontes: [guia de preparação](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/docs/radar-intelligence/README.md) e [perfil analítico](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/tools/agent-analytics/README.md).

O SQL versionado também preserva memória operacional e uma memória financeira com revisões por escola, período, data de observação, autoria e conteúdo JSONB. Essa estrutura permite conservar análises anteriores, mas ainda não constitui um modelo completo de contas, movimentações e parcelas conciliadas. Fontes: [mapa de dados](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/docs/radar-intelligence/DATA_AND_PROVENANCE.md) e [migration da memória financeira](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/supabase/migrations/20261205013707_pdde_financial_memory.sql).

O comparador já considera fontes, registros, regras, recorte e cobertura. Sua lógica é uma boa semente para a capacidade futura de identificar o que mudou e quais conclusões foram afetadas. A evolução seria conectá-lo a observações reais e persistentes. Fonte: [contrato de reaproveitamento](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/tools/radar-intelligence/REUSE.md).

Não foi demonstrada, nesta pesquisa, uma sincronização permanente do acervo, uma extração geral confiável, um catálogo completo das 27 escolas ou um assistente analítico integrado ao site. A disponibilidade de um ambiente reproduzível também não garante que todo chat esteja configurado para usá-lo. A leitura atual foi documental e de código; não incluiu nova auditoria dos documentos escolares ou consulta aos dados de produção.

### 4. Experiência do produto

Eu organizaria a experiência em quatro entradas, reaproveitando a escola e o prontuário como contexto. A localização final na navegação seria validada com tarefas reais, para conservar o modelo mental existente do RADAR. Fonte de contexto: [catálogo de superfícies](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/docs/reference/PRODUCT_SURFACE_CATALOG.md).

| Entrada | Experiência pretendida |
| --- | --- |
| Visão de trabalho | Mostrar situações que merecem atenção, mudanças relevantes e investigações interrompidas, com motivo e contexto. |
| Investigações | Fazer perguntas, acompanhar etapas, conferir resultados, salvar consultas e retomar trabalho anterior. |
| Escola | Reunir posição financeira apurada, períodos cobertos, conclusões, histórico e vínculos com registros do prontuário existente. |
| Acervo e evidências | Encontrar documentos, versões e trechos utilizados; comparar mudanças e identificar cobertura incompleta. |

Uma investigação começaria em linguagem natural: “Explique o saldo desta escola no fim de outubro e mostre o que ainda não foi conciliado”. O sistema recuperaria a análise anterior, exibiria o período e as fontes disponíveis, buscaria as atualizações pertinentes e apresentaria o resultado.

O resultado teria cinco partes constantes: resposta direta, recorte e data, evidências, limitações e próxima providência útil. Um valor abriria a composição do cálculo. Uma conclusão abriria o trecho de origem. Uma divergência permitiria comparar o que foi observado em cada fonte.

Em um exemplo inteiramente hipotético, a tela poderia apresentar: “Saldo apurado de R$ 8.000,00, com extratos de conta corrente e aplicação cobrindo o período. Há um crédito de R$ 200,00 cuja origem permanece sem confirmação. A conciliação bancária fecha; a classificação desse crédito continua pendente”. A incerteza de classificação não desaparece porque o saldo fecha matematicamente.

Para trabalhos longos, a pessoa veria etapas concluídas e uma retomada útil: documentos localizados, extrações conferidas, cruzamentos executados e pontos ainda abertos. Essa informação operacional deve sobreviver à troca de agente. O produto não precisa expor raciocínio interno do modelo; precisa registrar justificativas técnicas, consultas, cálculos, evidências e decisões verificáveis.

### 5. O conhecimento que precisa permanecer

O núcleo deve relacionar cinco objetos: documento e versão; observação extraída; vínculo entre fatos; conclusão da análise; ação administrativa quando efetivamente realizada. A identidade da escola deve reutilizar o cadastro canônico. Conta, unidade executora, programa, ação, exercício e categoria econômica precisam ser dimensões explícitas, sem presumir correspondência de um para um.

Uma observação pode registrar que determinada página contém um débito. Um vínculo candidato pode sugerir que esse débito corresponde a uma nota. A confirmação depende das evidências pertinentes. A decisão administrativa conserva sua própria autoridade no RADAR. Preservar esses estados evita que uma hipótese útil se transforme silenciosamente em fato oficial.

Validar a leitura de um valor, conferir uma soma e aprovar uma conclusão técnica são verificações diferentes. O estado de validação deve informar qual delas ocorreu e por qual procedimento, sem exigir que toda pequena operação passe pela mesma revisão humana.

Cada conclusão deveria carregar o recorte, as versões de suas fontes, o método utilizado, os cálculos relevantes, a data, a autoria operacional e o estado de revisão. Uma mudança de evidência pode exigir reavaliação, sem apagar a conclusão anterior. O padrão W3C PROV oferece conceitos de entidades, atividades, agentes e derivações úteis para esse desenho; adotá-los como referência não exige um banco de grafos nem uma implementação completa da ontologia. Fonte: [W3C PROV-O](https://www.w3.org/TR/prov-o/).

Dois tempos são essenciais: quando o fato ocorreu e quando se tomou conhecimento dele. Um comprovante recebido em dezembro pode explicar um pagamento de outubro. O produto deveria responder tanto à posição de outubro reconstruída com o conhecimento atual quanto ao que era conhecido naquela ocasião.

Também recomendo preservar o alcance de afirmações negativas. “Nenhum comprovante foi localizado” só é reutilizável quando se conhece o universo efetivamente consultado. Um novo documento pode invalidar essa afirmação mesmo sem alterar qualquer arquivo já analisado.

A memória de métodos teria formato conciso: problema, procedimento útil, condições em que funciona, falhas conhecidas, exemplo revisado e versão. Aprendizado compartilhado significaria recuperar e aplicar esse conhecimento de maneira controlada; não pressuporia treinamento automático do modelo ou aceitação de toda anotação anterior como regra.

### 6. Núcleo financeiro explicável

O modelo financeiro deve preservar o movimento observado, sua interpretação, os vínculos documentais e os valores atribuídos a cada relação. Somar notas cadastradas não responde, por si só, quanto foi pago. Somar créditos não identifica, por si só, novos recursos disponíveis. Essas diferenças também são registradas no mapa de dados existente.

| Conceito | O que o produto deveria distinguir |
| --- | --- |
| Recurso previsto ou liberado | Informação da fonte oficial, com situação e data próprias. |
| Crédito bancário | Entrada efetivamente observada, ainda sujeita à identificação da origem. |
| Despesa e documento fiscal | Obrigação e evidência fiscal, com seus valores e características. |
| Pagamento e tributo | Saídas comprovadas e respectivos vínculos; retenção sugerida não prova recolhimento. |
| Aplicação e resgate | Movimentos entre contas que precisam ser conciliados sem duplicar receitas ou despesas consolidadas. |
| Saldo por ação | Parcela atribuível com fundamento; a parcela não identificada deve continuar visível. |

As relações precisam admitir pagamentos em parcelas, pagamentos agrupados, retenções, estornos e documentos com componentes de custeio e capital. Uma tabela de vínculos com montantes permite verificar quanto de cada movimento foi associado, quanto continua sem atribuição e se houve dupla contagem.

Exemplo hipotético: uma obrigação de R$ 1.500,00 pode ter R$ 1.455,00 pagos ao fornecedor e R$ 45,00 associados a tributo. A igualdade dos valores é uma verificação aritmética; as evidências ainda precisam comprovar os dois componentes. Se faltar o comprovante do tributo, o sistema deve manter essa falta explícita.

Para uma conta compartilhada entre ações, a conciliação bancária e a distribuição por finalidade são verificações distintas. É possível conhecer o saldo total e ainda não saber a qual ação pertence uma parcela. Rendimentos, restituições ou depósitos não devem ser distribuídos ou classificados automaticamente só para fechar o demonstrativo.

O PDDE Info é uma fonte complementar pertinente: o FNDE documenta consultas por escola ou CNPJ, informações de liberação de recursos e geração de relatórios Excel. A primeira integração pode aproveitar exportações datadas, preservando a origem e o recorte. Essa disponibilidade não comprova uma API pública estável para automação. Também é necessário distinguir a data da informação oficial da data do crédito observado no extrato. Fonte: [FNDE, consultas no PDDE Info](https://www.gov.br/fnde/pt-br/acesso-a-informacao/acoes-e-programas/programas/pdde/monitore-o-pdde-1/pddeinfo-como-realizar-consultas).

Extratos sobrepostos exigem cuidado especial: a mesma movimentação pode aparecer em dois arquivos. Deduplicar documentos pelo hash não resolve a identidade de uma transação; valores e datas iguais também podem corresponder a transações diferentes. A origem, a conta, as referências bancárias e o contexto devem sustentar a identificação.

Valores monetários devem ser calculados por código e consultas verificáveis, com representação decimal e regras explícitas de arredondamento. DuckDB oferece aritmética decimal, mas o operador de divisão comum retorna ponto flutuante; a documentação atual distingue a função de divisão decimal. Escolher a biblioteca não substitui definir o cálculo. Fonte: [DuckDB, funções numéricas](https://duckdb.org/docs/2.0/sql/functions/numeric).

### 7. O que a pesquisa tecnológica acrescenta

#### SharePoint e atualização incremental

Microsoft Graph Delta é adequado para atualizar um catálogo após uma enumeração inicial. Ele apresenta o estado mais recente dos itens modificados e não todas as mudanças intermediárias. O processamento precisa concluir a paginação e prever uma nova enumeração quando o token deixa de ser utilizável. No produto, isso significa mostrar a última atualização concluída e a cobertura ainda pendente. Fonte: [Microsoft, driveItem delta](https://learn.microsoft.com/en-us/graph/api/driveitem-delta?view=graph-rest-1.0).

O histórico de versões é uma consulta separada e depende das configurações de criação e retenção da instituição. Nem todas as versões ou metadados históricos estarão necessariamente disponíveis. A proposta deve distinguir versão localizada, versão preservada e histórico indisponível. Fonte: [Microsoft, listagem de versões](https://learn.microsoft.com/en-us/graph/api/driveitem-list-versions?view=graph-rest-1.0).

Metadados ajudam a selecionar o que precisa ser baixado. O SHA-256 da evidência deve ser calculado sobre os bytes efetivamente obtidos: o campo sha256Hash do Graph está documentado como não suportado. Hash registra identidade de conteúdo, mas não prova autenticidade fiscal, nem substitui uma cópia recuperável. Fonte: [Microsoft, hashes](https://learn.microsoft.com/en-us/graph/api/resources/hashes?view=graph-rest-1.0).

Eu começaria com atualização sob demanda e uma rotina periódica proporcional. Notificações podem ser adicionadas quando houver benefício operacional; a orientação da Microsoft combina notificações com Delta. A disponibilidade dessas APIs precisa ser comprovada na conexão institucional utilizada. Um conector do chat não garante acesso a todo endpoint. Fontes: [orientação de sincronização](https://learn.microsoft.com/en-us/onedrive/developer/rest-api/concepts/scan-guidance?view=odsp-graph-online) e [permissões selecionadas](https://learn.microsoft.com/en-us/graph/permissions-selected-overview).

#### Busca e consulta

Recomendo combinar três mecanismos: busca exata para identificadores; busca textual e semântica para localizar conteúdos; SQL para relacionar e calcular. O Supabase documenta busca híbrida no PostgreSQL com pesquisa textual e pgvector. Isso permite avaliar a capacidade sem presumir outro banco como requisito inicial. Fonte: [Supabase, busca híbrida](https://supabase.com/docs/guides/ai/hybrid-search).

A IA poderia formular consultas novas sobre um modelo compreensível e ferramentas de leitura controladas. Definições compartilhadas de recebido, pago, conciliado, disponível e desconhecido ajudariam a evitar respostas contraditórias. Consultas salvas seriam atalhos reutilizáveis; perguntas inéditas continuariam possíveis.

Para totais, a seleção precisa cobrir todos os registros pertinentes. Trechos recuperados por similaridade ajudam a encontrar evidências, mas não estabelecem um censo financeiro. O produto deve conferir a granularidade das junções, as parcelas atribuídas e a reconciliação entre resumo e detalhe.

#### Extração de documentos

Eu preservaria as ferramentas já preparadas e mediria primeiro suas limitações com os documentos relevantes. PDFs digitais, imagens, planilhas e demonstrativos exigem tratamentos diferentes. Uma planilha deve conservar células, fórmulas e valores armazenados; a preparação existente já documenta que openpyxl não recalcula fórmulas.

Docling é um candidato para comparação em documentos de layout complexo: seu modelo representa elementos e localização na página. A documentação também alerta que exportar tabelas com células mescladas somente para Markdown perde estrutura. Portanto, a memória deve preservar a representação estruturada e o vínculo com o original. Fontes: [modelo documental Docling](https://docling-project.github.io/docling/reference/docling_document/) e [serialização](https://docling-project.github.io/docling/concepts/serialization/).

OCR e leitura por modelos visuais entrariam onde houver necessidade demonstrada. A escolha entre execução local e serviço externo dependeria de precisão no acervo, custo, tempo, manutenção e autorização para tratar os documentos. Nenhuma dessas opções foi instalada ou homologada por esta pesquisa.

#### Execução dos agentes

Agentes precisam de ferramentas, memória e acompanhamento das execuções. Essa separação aparece na documentação atual da OpenAI e é útil para desenhar um produto com sessões retomáveis. A escolha concreta de SDK ou serviço seria posterior à validação da jornada. Fonte: [OpenAI, construção de agentes](https://developers.openai.com/tracks/building-agents).

Um serviço de processamento poderia executar extrações longas e salvar etapas concluídas, enquanto o site apresenta progresso e resultados. O perfil dos agentes permaneceria separado do carregamento normal do site. Eu começaria com poucos papéis claros e acrescentaria paralelismo apenas quando reduzisse tempo ou melhorasse a qualidade medida.

### 8. Arquitetura proporcional ao produto

| Responsabilidade | Direção recomendada |
| --- | --- |
| Documentos originais | SharePoint institucional e seu histórico disponível. |
| Evidências históricas selecionadas | Cópias em armazenamento privado autorizado quando a preservação for necessária e compatível com a política institucional. |
| Registros administrativos | RADAR e suas operações canônicas, com identidade e histórico preservados. |
| Catálogo, observações e relações | Extensão progressiva da memória no PostgreSQL/Supabase, aproveitando as estruturas atuais. |
| Cruzamentos de arquivos | Perfil Python e DuckDB; formatos estruturados como Parquet quando houver benefício medido. |
| Métodos e código | Repositório atual, com versões e documentação coerentes; dados restritos em destinos apropriados. |
| Apresentação | Chat e superfícies integradas ao RADAR usando os mesmos fatos e resultados. |

A primeira versão pode ser um módulo coeso com processamento separado para tarefas demoradas. Microserviços, banco de grafos, plataforma de dados extensa e múltiplos frameworks de agentes só se justificariam quando um limite real exigisse essa complexidade.

Permissões precisam acompanhar documentos, trechos, índices e resultados. Uma busca não pode revelar uma evidência que o usuário não pode consultar. Isso deve respeitar as regras colaborativas vigentes do RADAR, sem criar restrições artificiais por carteira. Ações que alteram registros ou enviam comunicações conservariam as capacidades e autorizações próprias da operação.

Mudanças de acesso na origem devem repercutir no acesso aos trechos e resultados derivados, segundo a política institucional. Preservar uma cópia histórica autorizada e permitir sua consulta por qualquer usuário são decisões distintas.

A memória nova também precisa de recuperação: arquivos preservados, dados estruturados, relações e chaves de acesso exigem uma política compatível. Versionamento, sincronização e backup cumprem papéis diferentes. Esta proposta não certifica a existência de um backup institucional completo.

### 9. Diferenciais que ampliam a visão inicial

**Impacto das mudanças.** Mostrar quais conclusões foram afetadas por uma nova evidência e por quê. Uma nova justificativa pode alterar a interpretação de um pagamento sem mudar o extrato. Uma regra nova só deve provocar reanálise conforme sua vigência, alcance e relação com a pergunta; não se presume aplicação retroativa.

**Próxima evidência mais útil.** Quando a análise não puder concluir, indicar a verificação com maior potencial de resolver a dúvida: a página que falta, o comprovante de um movimento ou a identificação de uma ação. A sugestão deve explicar sua utilidade.

**Consultas que continuam vivas.** Guardar pergunta, critérios, fontes e resultado para repetir uma análise com novo período ou novas escolas. Ao gerar uma versão oficial de relatório, congelar o corte e as referências; a consulta em atualização continua separada daquele documento emitido.

**Comparação histórica honesta.** Permitir comparar o entendimento anterior e o atual, distinguindo descoberta tardia, correção de extração, mudança documental e revisão de critério. Essas causas explicam melhor a evolução do trabalho do que um simples antes/depois de totais.

**Prioridades explicáveis.** Ordenar situações por materialidade, prazo aplicável, cobertura e providência possível. Mostrar falta de documentação separadamente de inconsistência comprovada; evitar um índice opaco que transforme lacunas de análise em julgamento sobre uma escola.

**Esforço de análise proporcional.** Usar primeiro dados estruturados e resultados válidos; buscar originais quando necessário; reservar procedimentos mais custosos para dúvidas difíceis. Registrar tempo, volume lido e custo por execução para medir se essa estratégia funciona.

### 10. Primeira versão que eu validaria

Minha recomendação é uma reanálise financeira com memória, em duas ou três escolas escolhidas por representarem situações distintas. A pergunta inicial poderia ser: “Quais pagamentos deste período estão conciliados, quais precisam de esclarecimento e o que mudou desde a análise anterior?”. Trata-se de um recorte proposto, a confirmar conforme a próxima necessidade real.

Essa entrega atravessaria localização das fontes, preservação de identidade, extração, cálculos, relações, resposta e retomada. O catálogo de metadados das demais escolas poderia crescer conforme a viabilidade, sem obrigar uma análise financeira integral antecipada.

| Momento de validação | Resultado esperado |
| --- | --- |
| Primeira investigação | Resposta útil, cálculos conferidos, evidências recuperáveis e lacunas explícitas. |
| Nova rodada | Identificação de uma mudança e revisão das conclusões pertinentes, mantendo a versão anterior. |
| Troca de agente | Recuperação do trabalho e continuidade sem reconstrução desnecessária. |
| Uso humano | Usuário encontra a evidência de um valor, compreende a incerteza e sabe a próxima providência. |
| Expansão | Mais documentos ou escolas entram sem perder identidade, cobertura e rastreabilidade. |

O primeiro ensaio deveria incluir um caso simples, um vínculo entre vários pagamentos ou obrigações, documentos sobrepostos e uma lacuna relevante. O objetivo é escolher situações representativas do trabalho, sem transformar o piloto em nova auditoria abrangente.

O acesso real a Delta e versões, a qualidade dos documentos e a possibilidade de recuperar a memória são as primeiras incertezas técnicas a resolver. Caso a conexão disponível só permita leitura manual, o primeiro ciclo ainda pode validar pergunta, modelo e resultado; a automação do catálogo deve ser dimensionada à capacidade comprovada.

### 11. Como comprovar benefício

Recomendo avaliar o resultado completo com casos reais previamente conferidos, complementados por exemplos sintéticos para situações raras. Testes de infraestrutura continuam úteis, mas a medida de valor é a qualidade de uma resposta institucional e o esforço necessário para obtê-la novamente.

| Critério | Evidência de progresso |
| --- | --- |
| Correção dos valores | Cálculos reproduzíveis e conferência dos montantes atribuídos. |
| Correção das relações | Vínculos confirmados correspondem às evidências, com ambiguidade preservada. |
| Rastreabilidade | Afirmações relevantes chegam à versão e ao trecho apropriados. |
| Cobertura | Períodos, contas e documentos ausentes aparecem corretamente. |
| Reaproveitamento | Nova rodada reduz releitura sem manter conclusões que perderam validade. |
| Continuidade | Outro agente recupera o estado e conclui a tarefa proposta. |
| Usabilidade | A pessoa compreende resultado, limites e próxima ação. |
| Custo | Tempo humano, documentos reabertos e recursos computacionais comparáveis por tarefa. |

As metas numéricas devem nascer da primeira medição, mantendo o mesmo recorte e padrão de correção. Um percentual de arquivos iguais não demonstra, sozinho, economia de tempo ou melhoria de precisão. Uma avaliação do modelo por ele próprio também não substitui verificações aritméticas, evidências e revisão competente dos casos utilizados.

### 12. Decisões que a primeira experiência deve informar

Antes de fixar um plano amplo, a experiência deveria esclarecer qual pergunta gera mais valor recorrente, qual recorte documental está disponível, qual integração institucional é viável, qual estrutura financeira precisa ser normalizada primeiro e quanto custa repetir uma análise com a qualidade desejada.

A prioridade proposta é consolidar uma memória compartilhada, uma investigação retomável e uma atualização demonstravelmente útil. A interface poderá crescer sobre esse núcleo, enquanto métodos, consultas e evidências vão sendo organizados no trabalho real.

O resultado desejado é que o usuário consiga pedir: “Retome a análise desta escola, confira o que mudou e prepare a nova posição com as evidências”. O sistema deveria recuperar o que continua válido, investigar o que precisa de atenção e preservar a nova conclusão para o próximo trabalho. Essa capacidade reúne a visão documental, financeira e gerencial em um produto coerente.
