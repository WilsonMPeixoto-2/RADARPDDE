# RADAR Intelligence — reflexão de produto apresentada ao proprietário

**Data:** 08/12/2026. **Natureza:** proposta pesquisada para discussão. Transposição da resposta ao esboço `PLANEJAMENTO RADAR.docx`, preservando seu conteúdo substantivo e convertendo referências do chat em links recuperáveis. O [documento completo](PROPOSTA_DE_PRODUTO.md) desenvolve os mesmos fundamentos.

Minha recomendação é transformar o RADAR Intelligence em um ambiente de investigação com memória: cada pergunta importante produz um resultado que pode ser conferido, retomado, atualizado e aproveitado por outras pessoas e agentes. Essa direção reúne as ideias documentais, financeiras e gerenciais em um produto com identidade própria.

O esboço foi confrontado com o código e a documentação atuais do RADAR e com recursos oficiais da Microsoft, Supabase, FNDE e ferramentas de processamento documental. Algumas ideias merecem ser preservadas; outras ganham força com ajustes de organização, sequência e significado.

## 1. O produto que vejo nas intenções

O esboço combina três necessidades:

- **Compreender:** descobrir o que aconteceu, relacionando documentos, registros, movimentações e justificativas.
- **Preservar:** guardar o conhecimento produzido, suas evidências e os métodos utilizados.
- **Continuar:** permitir que uma nova pergunta ou uma nova versão documental aproveite o trabalho anterior.

Eu organizaria o produto em torno dessa continuidade. Imagine o pedido:

> Retome a análise financeira desta escola, confira o que mudou desde a última rodada e prepare a posição atual com as evidências.

O RADAR Intelligence deveria recuperar a investigação anterior, identificar quais partes continuam válidas, buscar o que mudou, executar os cruzamentos pertinentes e produzir uma nova versão do resultado.

Essa investigação continuaria disponível depois da conversa. Outro agente poderia compreender a pergunta, escolas/programas/contas/períodos considerados, fontes efetivamente consultadas, relações e cálculos, informações desconhecidas e fatos novos que exigem revisão.

**A investigação preservada seria uma das principais unidades do produto.** Ela pode ser tão pequena quanto explicar um débito ou tão ampla quanto comparar a execução financeira de várias escolas.

## 2. O que manter e o que mudar no esboço

A divisão entre documentos, dados extraídos e inteligência analítica é uma boa base. Eu a manteria, acrescentando critérios claros para saber quando uma informação pode ser reutilizada.

| Ideia inicial | Aperfeiçoamento |
| --- | --- |
| Versionar integralmente o acervo | Distinguir catálogo de arquivos, histórico de versões, cópias preservadas e conhecimento extraído. |
| Inventariar as 27 escolas primeiro | Ampliar metadados conforme a viabilidade enquanto um recorte pequeno demonstra análise e reaproveitamento completos. |
| Organizar seis eixos de inteligência | Tratá-los como capacidades de uma experiência integrada, acessadas conforme a tarefa. |
| Reconstruir a movimentação financeira | Preservar vínculos candidatos, parcelas sem atribuição e divergências entre fontes. |
| Fazer fechamentos mensais | Permitir posições por data, períodos parciais e revisões posteriores, conservando o entendimento anterior. |
| Reutilizar análises de arquivos inalterados | Conferir novas evidências, registros modificados e mudanças de critérios aplicáveis. |
| Criar aprendizado compartilhado | Organizar métodos revisados, exemplos e erros conhecidos, verificando se outro agente consegue utilizá-los. |

O primeiro benefício completo não precisa esperar a organização profunda de todo o acervo. Podemos saber quais arquivos existem nas 27 escolas e aprofundar conteúdo conforme as necessidades reais, validando o produto enquanto a memória cresce.

## 3. Como essa experiência poderia aparecer

Eu partiria de quatro entradas principais, aproveitando o prontuário e o contexto escolar existentes.

| Entrada | Uso pretendido |
| --- | --- |
| Visão de trabalho | Identificar mudanças relevantes, situações que precisam de atenção e investigações a retomar. |
| Investigações | Fazer perguntas, acompanhar análises, conferir resultados e recuperar trabalhos anteriores. |
| Escola | Explorar posição financeira apurada, histórico, conclusões e cobertura documental. |
| Acervo e evidências | Localizar documentos, comparar versões e abrir trechos que fundamentam conclusões. |

A posição definitiva dessas entradas deveria ser validada com o uso, preservando a centralidade da escola e a continuidade das tarefas descritas no [catálogo atual de superfícies](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/docs/reference/PRODUCT_SURFACE_CATALOG.md).

### Uma resposta que permita investigar

Exemplo inteiramente hipotético:

> Saldo apurado em 31 de outubro: R$ 8.000,00. Os extratos de conta corrente e aplicação cobrem o período analisado. A conciliação bancária fecha. Um crédito de R$ 200,00 continua sem origem confirmada.

Ao abrir o saldo, o usuário veria sua composição; ao abrir o crédito, a movimentação, evidências e dúvida; ao abrir a análise anterior, o que mudou. Ao pedir o relatório, receberia aquele recorte e suas referências.

Isso permite conferir e aprofundar a resposta sem reconstruir o trabalho do agente. A conta pode fechar matematicamente enquanto a classificação de uma movimentação continua sem explicação suficiente.

## 4. Base concreta existente

A leitura da main confirmou catálogo de continuidade com 18 fontes metodológicas, comparador de dependências de análises, ambiente reproduzível para PDF/Excel/SQL e estruturas de memória operacional e financeira revisionada. Fontes: [guia](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/docs/radar-intelligence/README.md), [perfil analítico](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/tools/agent-analytics/README.md) e [memória financeira](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/supabase/migrations/20261205013707_pdde_financial_memory.sql).

O comparador já considera que uma conclusão pode precisar de revisão com o arquivo antigo inalterado. Pode evoluir para “O que mudou e quais análises isso afeta?”, conectando sua lógica a observações reais e persistentes. [Contrato de reaproveitamento](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c/tools/radar-intelligence/REUSE.md).

Essas ferramentas ainda não equivalem a um serviço permanente que sincroniza, interpreta e acompanha todo o acervo. Testes sintéticos comprovam capacidades delimitadas; ganhos reais precisam ser medidos nas tarefas escolares.

## 5. Preservar fatos, relações e conclusões

| Elemento | Exemplo |
| --- | --- |
| Documento e versão | O extrato efetivamente utilizado. |
| Observação extraída | Débito com valor, data e página. |
| Relação proposta ou confirmada | Ligação entre débito e despesa. |
| Conclusão da análise | Pagamento conciliado, parcialmente explicado ou inconclusivo. |
| Ação administrativa | Providência registrada no RADAR por operação autorizada. |

Essa separação permite trabalhar com hipóteses sem transformá-las automaticamente em fatos oficiais. Dois documentos com o mesmo valor podem sugerir uma relação; sua confirmação pode exigir data, fornecedor, referência bancária ou comprovante. Conferir a extração é diferente de aprovar uma interpretação técnica. É preciso registrar o que foi verificado e por qual procedimento.

```mermaid
flowchart TD
    A["Documentos e versões"] --> C["Evidências e relações"]
    B["Registros e critérios aplicáveis"] --> C
    C --> D["Investigação preservada"]
    D --> E["Respostas e relatórios"]
    A --> F["Identificação das conclusões afetadas"]
    B --> F
    F --> D
```

O desenho também preserva contradições. Liberação informada pelo FNDE, crédito observado no extrato e recebimento declarado no demonstrativo são observações relacionadas, com significados e datas próprios.

## 6. Modelo para inteligência financeira

### Relações com valores atribuídos

A ligação entre despesas, pagamentos e documentos deve informar quanto de cada movimento corresponde a cada obrigação. Isso permite notas pagas em parcelas, transferências para várias obrigações, pagamentos com tributos, devoluções parciais, despesas mistas e parcelas sem explicação.

Exemplo hipotético: obrigação de R$ 1.500,00 com R$ 1.455,00 pagos ao fornecedor e R$ 45,00 relacionados a tributo. A soma pode ser conferida por cálculo; a comprovação depende dos documentos. A falta de comprovante tributário continua visível.

### Conta e ação

Para uma conta compartilhada, manter verificações distintas de composição do saldo bancário e de atribuição dos recursos/gastos a cada ação. Pode-se concluir a primeira e continuar com dúvidas na segunda. Crédito sem correspondência a repasse conhecido não se torna, por isso, recurso próprio.

### Identidade das movimentações

A mesma movimentação pode aparecer em extratos sobrepostos. Deduplicar arquivos por hash não resolve isso: dois extratos diferentes podem conter o mesmo débito; dois débitos com data e valor iguais podem ser diferentes. Conta, referências bancárias e contexto sustentam a identidade, evitando dupla contagem ou exclusão indevida.

O PDDE Info é fonte complementar: o FNDE documenta consultas por escola/CNPJ, liberação e relatórios Excel. Começar considerando exportações datadas e rastreáveis; o portal não comprova API pública estável. [FNDE](https://www.gov.br/fnde/pt-br/acesso-a-informacao/acoes-e-programas/programas/pdde/monitore-o-pdde-1/pddeinfo-como-realizar-consultas).

## 7. Pesquisa tecnológica

### SharePoint

Graph Delta atualiza catálogo após levantamento inicial, mas apresenta o estado mais recente dos itens modificados, não necessariamente cada alteração intermediária. [Microsoft Delta](https://learn.microsoft.com/en-us/graph/api/driveitem-delta?view=graph-rest-1.0).

Histórico de versões é consulta separada, dependente de criação e retenção institucionais. Distinguir versão disponível, preservada e histórico indisponível. [Versões](https://learn.microsoft.com/en-us/graph/api/driveitem-list-versions?view=graph-rest-1.0).

O campo `sha256Hash` do Graph está documentado como não suportado; calcular SHA-256 sobre o conteúdo obtido. [Hashes](https://learn.microsoft.com/en-us/graph/api/resources/hashes?view=graph-rest-1.0).

Começar com atualização sob demanda bem resolvida e acrescentar acompanhamento automático conforme benefício demonstrado.

### Consultas

Combinar identificadores/busca exata; busca textual e semântica; consultas relacionais e cálculos verificáveis. O Supabase documenta busca híbrida com PostgreSQL e pgvector, permitindo avaliar essa capacidade na plataforma existente. [Busca híbrida](https://supabase.com/docs/guides/ai/hybrid-search).

Trechos relevantes ajudam a investigar; um total financeiro exige o conjunto completo de registros pertinentes. Perguntas permanecem abertas: o agente pode formular consultas novas sobre definições compartilhadas de recebido, pago, conciliado, disponível e desconhecido. Consultas salvas são atalhos, não limites às perguntas.

### Documentos

Aproveitar ferramentas preparadas e medir onde precisam de complemento. Planilha, PDF digital e imagem de extrato exigem tratamentos diferentes, preservando localização, estrutura e original.

Docling é candidato para comparação de layouts complexos. Representa elementos e localização; tabelas mescladas exportadas só para Markdown perdem estrutura. [Modelo documental](https://docling-project.github.io/docling/reference/docling_document/) e [serialização](https://docling-project.github.io/docling/concepts/serialization/).

OCR e modelos visuais devem entrar quando agregarem precisão, conforme acervo, custo, tempo e condições de tratamento.

### Agentes

Separar ferramentas, memória e execução, como também faz a [documentação de agentes da OpenAI](https://developers.openai.com/tracks/building-agents). A consequência prática é retomar trabalhos sabendo as etapas concluídas e resultados preservados. Começar com poucos papéis claros; acrescentar agentes e frameworks quando houver benefício medido.

## 8. Ampliação das possibilidades

**Impacto de uma alteração:** explicar quais conclusões mudaram e por quê. Formatação pode não afetar dados; nova evidência pode afetar interpretação de arquivos inalterados. Mudanças de regras consideram vigência e alcance, sem aplicação retroativa presumida.

**Próxima evidência útil:** apontar a verificação específica com potencial de esclarecer a dúvida, como comprovante de transferência ou página com identificação do favorecido.

**Duas perspectivas históricas:** responder à situação de outubro com o conhecimento atual e ao que se sabia sobre outubro em novembro. Documentos recebidos depois não apagam a explicação da conclusão anterior.

**Relatórios atualizáveis:** guardar pergunta, critérios, fontes e cálculos; nova execução apresenta diferenças. O relatório emitido conserva seu corte e referências enquanto a consulta pode continuar evoluindo.

**Prioridades compreensíveis:** reunir impacto, prazo aplicável, documentos e providência possível. Falta de documentação e inconsistência comprovada permanecem distinguíveis, evitando transformar cobertura incompleta em julgamento sobre a escola.

**Aprendizado verificável:** registrar tipo de documento, erro observado, forma de descoberta, procedimento que resolveu, condições em que funciona e exemplo conferido. O ganho vem da qualidade da memória e de seu uso; não de presumir treinamento automático do modelo.

## 9. Primeira versão recomendada

Pergunta recorrente proposta:

> Quais pagamentos deste período estão conciliados, quais precisam de esclarecimento e o que mudou desde a análise anterior?

Recorte inicial possível: duas ou três escolas distintas, conforme a próxima necessidade real. Demonstrar primeira resposta útil, nova rodada com mudança documental, troca de agente, conferência humana simples e expansão sem perda de identidade/cobertura.

O teste decisivo é a segunda execução: quanto foi relido, o que foi aproveitado corretamente e quais conclusões foram revistas.

| Dimensão | Pergunta de avaliação |
| --- | --- |
| Correção | Valores e vínculos correspondem às evidências? |
| Rastreabilidade | Chega-se à versão e ao trecho utilizados? |
| Cobertura | As faltas são informadas corretamente? |
| Reaproveitamento | Há menos releitura sem manter conclusões desatualizadas? |
| Continuidade | Outro agente retoma e conclui? |
| Usabilidade | A pessoa entende o resultado e o próximo passo? |
| Custo | Diminui o esforço humano/computacional para tarefa comparável? |

As metas numéricas nasceriam da medição, sem prometer percentuais ainda não demonstrados.

## Direção recomendada

Concentrar a primeira evolução em memória compartilhada, investigação retomável e atualização das conclusões conforme as evidências. A organização documental, inteligência financeira, relatórios e futura interface crescem apoiados nesse núcleo, sem abrir todas as frentes ao mesmo tempo.

O marco de sucesso é poder voltar dias depois e pedir:

> Continue daqui. Veja o que mudou. Explique a diferença. Prepare a nova posição.

E receber uma resposta fundamentada, que aproveita o conhecimento anterior e deixa o próximo trabalho mais fácil.
