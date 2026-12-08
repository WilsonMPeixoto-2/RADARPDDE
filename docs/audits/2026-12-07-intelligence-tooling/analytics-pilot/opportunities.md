# Oportunidades atuais para análises e rastreabilidade documental

**Data da consulta:** 07/12/2026.
**Classe:** pesquisa técnica com fontes públicas primárias e piloto isolado de tooling, sem integração ou desenvolvimento de produto.
**Origem:** pedido do proprietário para examinar atualizações e novas ferramentas orientadas a análises cruzadas, consultas complexas e versionamento de documentos nas atividades recentes do Radar Intelligence.

## Decisão recomendada

O piloto mínimo de **DuckDB 2.0.1** foi executado em um ambiente virtual isolado com **Python 3.12.16** e passou em **17 verificações sintéticas**, incluindo joins/CTE/janela, precisão decimal, CSV/Parquet e manifesto SHA-256. O próximo passo é confrontá-lo com o ambiente analítico efetivamente utilizado pelo Radar Intelligence. Reaproveitar pandas/openpyxl caso já façam parte desse ambiente e atendam à leitura de planilhas. A distribuição básica de DuckDB permite consultar arquivos CSV/JSON/Parquet e oferece integração com dataframes; pandas, PyArrow e outros componentes aparecem como extras na distribuição Python, não como dependências obrigatórias do núcleo. [Documentação de ingestão](https://duckdb.org/docs/current/clients/python/data_ingestion); [SQL sobre pandas](https://duckdb.org/docs/current/guides/python/sql_on_pandas); [metadados atuais do pacote](https://pypi.org/pypi/duckdb/json).

Para documentos, a prioridade é registrar **identidade estável da origem, versão efetivamente analisada e hash dos bytes**. Microsoft Graph já expõe identidade, histórico de versões e marcadores de mudança para OneDrive/SharePoint. Esse caminho pode aproveitar o conector ou integração existente, conforme suas capacidades reais. Um SDK novo só se justifica quando a integração atual não expuser a operação necessária. [Modelo driveItem](https://learn.microsoft.com/en-us/graph/api/resources/driveitem?view=graph-rest-1.0); [versões de arquivos](https://learn.microsoft.com/en-us/graph/api/driveitem-list-versions?view=graph-rest-1.0).

**Contexto da pesquisa original, depois esclarecido:** este inventário precedeu a identificação por conteúdo da frente agêntica no próprio RADAR PDDE. O proprietário explicou que o nome não exige outro repositório. A [continuação fundamentada na memória operacional](../../2026-12-07-radar-intelligence-foundation.md) registra os métodos reais e a preparação correspondente. Os volumes, o acesso privado e as instalações de outras contas continuam não medidos. As oportunidades abaixo são hipóteses técnicas; não demonstram que ferramentas estejam ausentes ou adequadas a todos os fluxos.

## Versões estáveis verificadas agora

As quatro versões foram consultadas diretamente no JSON público do PyPI; nenhuma das distribuições da versão indicada estava marcada como retirada (`yanked`). As três primeiras também foram confrontadas com a release estável do repositório oficial.

| Pacote | Versão atual verificada | Publicação no PyPI, UTC | Python exigido | Fonte primária |
|---|---:|---|---|---|
| DuckDB | **2.0.1** | 20/11/2026 | `>=3.11.0` | [PyPI](https://pypi.org/pypi/duckdb/json), [release oficial](https://github.com/duckdb/duckdb/releases/tag/v2.0.1) |
| Polars | **2.2.0** | 24/11/2026 | `>=3.11` | [PyPI](https://pypi.org/pypi/polars/json), [release Python oficial](https://github.com/pola-rs/polars/releases/tag/py-2.2.0) |
| PyArrow | **26.0.1** | 03/11/2026 | `>=3.11` | [PyPI](https://pypi.org/pypi/pyarrow/json), [release Apache Arrow](https://github.com/apache/arrow/releases/tag/apache-arrow-26.0.1) |
| SQLGlot | **30.38.0** | 04/12/2026 | `>=3.9` | [PyPI](https://pypi.org/pypi/sqlglot/json), [documentação do projeto](https://sqlglot.com/sqlglot.html) |

O endpoint GitHub `releases/latest` do SQLGlot retornou 404; a versão foi obtida do registro de distribuição PyPI. O 404 não foi interpretado como ausência de manutenção. A compatibilidade de Python é uma condição concreta: um ambiente Python 3.10 não atende às versões atuais de DuckDB, Polars e PyArrow listadas acima.

## Lista priorizada por lacuna concreta

| Prioridade | Ferramenta | Benefício a verificar no trabalho real | Quando acrescentar | Custo ou limite a medir |
|---|---|---|---|---|
| 1 | **DuckDB 2.0.1** | SQL reproduzível para cruzar arquivos e extratos autorizados, agregar por escola/competência/programa e comparar snapshots | Consultas que hoje exigem múltiplos passos manuais entre arquivos, ou joins/agrupamentos repetidos | Binário nativo; o wheel Linux x86-64 CPython 3.11 consultado tem 24.925.733 bytes. Definir tipos, granularidade dos joins, memória e diretório temporário. Não presumir ganho antes de medir |
| 1 | **Metadados de versão Microsoft Graph v1.0** | Vincular cada análise ao documento e à versão que a sustentou; distinguir renomeação, nova revisão e conteúdo duplicado | Fluxos de OneDrive/SharePoint que ainda se baseiem somente em nome, caminho ou data do arquivo | Histórico depende da configuração e retenção do serviço; verificar quais metadados o conector atual realmente retorna |
| 2 | **PyArrow 26.0.1** | Intercâmbio tipado, lotes e datasets Parquet com esquemas explícitos, quando vários consumidores precisarem dos mesmos extratos | Necessidade comprovada de Arrow/Parquet entre ferramentas, preservação de tipos ou datasets particionados | Wheel Linux x86-64 CPython 3.11 consultado: 55.016.622 bytes. DuckDB já lê/escreve Parquet; acrescentar PyArrow deve atender a uma necessidade de interoperabilidade |
| 3 | **Polars 2.2.0** | Transformações colunares e pipelines lazy com execução em lotes para ETL mais pesado | Gargalo medido de transformação, memória ou execução repetida que o conjunto mínimo não resolva | Acrescenta o runtime nativo `polars-runtime-32==2.2.0` por padrão; introduz outra API de dataframe e sobreposição com pandas/DuckDB. Algumas operações podem retornar ao mecanismo em memória |
| 3 | **SQLGlot 30.38.0** | Inspeção de AST, inventário de tabelas/colunas e tradução explícita entre dialetos SQL | Consultas geradas, comparação estrutural de SQL ou portabilidade entre PostgreSQL e DuckDB | A base é Python sem dependências obrigatórias. O parser é permissivo; parse bem-sucedido não certifica execução nem segurança. O projeto permite mudanças incompatíveis em versões MINOR |

Fontes dos comportamentos: [DuckDB: ingestão](https://duckdb.org/docs/current/clients/python/data_ingestion), [Arrow: datasets](https://arrow.apache.org/docs/python/dataset.html), [Polars: streaming](https://docs.pola.rs/user-guide/concepts/streaming/), [Polars: SQL sobre múltiplas fontes](https://docs.pola.rs/user-guide/sql/intro/), [SQLGlot: capacidades e política de versões](https://sqlglot.com/sqlglot.html). Tamanhos e dependências são metadados do PyPI, não medições de memória ou tempo de execução.

### Combinação mínima proposta

O primeiro experimento pode conter **DuckDB + biblioteca padrão Python**, usando CSV/JSON/Parquet sintéticos. Se o ambiente de trabalho já usa pandas/openpyxl para Excel, manter esse caminho de entrada e apresentação reduz mudanças. DuckDB pode consultar um dataframe existente; a adoção não exige reescrever imediatamente o fluxo de planilhas. Essa é uma proposta de composição, sujeita ao inventário do ambiente real.

Adicionar **PyArrow** quando um consumidor exigir Arrow ou quando a troca de datasets tipados tiver benefício demonstrado. Comparar **Polars** com o fluxo existente apenas em uma tarefa representativa que mostre gargalo. Acrescentar **SQLGlot** quando houver necessidade de analisar ou traduzir a estrutura de consultas. Instalar os quatro de uma vez impediria atribuir o benefício e os custos a cada componente.

O piloto analítico pode trabalhar sobre extratos autorizados e identificados por versão. As consultas e resultados devem indicar a fonte, a data de extração e a cobertura. Essa organização mantém clara a relação entre o resultado derivado e os sistemas de origem; o experimento não modifica a autoridade de persistência do RADAR.

## Versionamento documental: o que registrar e verificar

O par **`driveId` + `itemId`** identifica o item dentro da origem. Microsoft documenta a persistência do ID durante renomeações ou movimentações do item; caminhos podem mudar. O `itemId` é único dentro de um Drive, portanto deve ser acompanhado do `driveId`. [Endereçamento por ID](https://learn.microsoft.com/en-us/graph/onedrive-addressing-driveitems); [driveItem](https://learn.microsoft.com/en-us/graph/api/resources/driveitem?view=graph-rest-1.0).

Um registro de proveniência proposto para a análise conteria `driveId`, `itemId`, ID da versão quando disponível, `eTag`, `cTag` quando fornecido, tamanho, data de modificação, instante da leitura, hash SHA-256 calculado dos bytes e versão do procedimento de análise. Esses campos são uma recomendação técnica de rastreabilidade; este documento não cria um esquema ou módulo no produto.

Pontos concretos da documentação Microsoft que afetam a implementação futura:

- **`eTag`** acompanha o item completo, incluindo metadados e conteúdo; **`cTag`** acompanha o conteúdo. Eles devem conservar seus significados distintos. [driveItem](https://learn.microsoft.com/en-us/graph/api/resources/driveitem?view=graph-rest-1.0).
- **`file.hashes.sha256Hash` não é suportado pela API documentada.** Não basear a comprovação de conteúdo nesse campo. Calcular SHA-256 dos bytes efetivamente lidos é uma proposta local; `quickXorHash`, quando disponibilizado, pode auxiliar a detectar mudança. [Hashes no Graph](https://learn.microsoft.com/en-us/graph/api/resources/hashes?view=graph-rest-1.0).
- O histórico é obtido por `GET /drives/{drive-id}/items/{item-id}/versions`; sua existência e duração dependem da configuração e retenção do OneDrive/SharePoint. [Listagem de versões](https://learn.microsoft.com/en-us/graph/api/driveitem-list-versions?view=graph-rest-1.0).
- O download por `versions/{version-id}/content` serve a uma versão histórica. A documentação informa que **a versão corrente usa o endpoint de conteúdo corrente**, exigindo tratamento próprio. [Conteúdo de versão](https://learn.microsoft.com/en-us/graph/api/driveitemversion-get-contents?view=graph-rest-1.0).

Para leitura da versão corrente, o futuro piloto deve verificar consistência entre os metadados observados e os bytes capturados, incluindo um caso em que o arquivo muda durante a leitura. Para versão histórica disponível, deve preservar o ID da versão e calcular o hash dos bytes dessa versão. Esses testes são propostas; nenhuma chamada a documentos reais ou permissão nova foi feita nesta investigação.

## Prova sintética proposta antes de instalar no fluxo real

Uma amostra pequena de referência pode usar 6 escolas fictícias, 2 competências, 2 programas, 60 despesas e documentos com revisões intencionais. Uma segunda amostra, com 100 mil despesas e chave aleatória reproduzível, permite medir escala. Ambos os tamanhos são propostas de ensaio, não estimativas do volume institucional.

| Caso | Resultado que o piloto deve comprovar |
|---|---|
| Join de despesas, Pendências e documentos | Valores e contagens correspondem ao cálculo de referência; múltiplas Pendências ou versões de documento não multiplicam o valor da mesma despesa |
| IDs com zeros iniciais e datas brasileiras | Identidades preservadas como texto; datas e competências interpretadas com regra explícita |
| Valores monetários | Soma exata usando centavos inteiros ou decimal definido; arredondamento documentado |
| Nulos, chaves órfãs e duplicatas | Quantidade afetada visível no resultado; nenhuma linha é descartada silenciosamente |
| Documento renomeado | Mesmos IDs, caminho alterado, conteúdo reconhecido conforme os bytes |
| Duas cópias com conteúdo igual | IDs diferentes e mesmo SHA-256; identidade documental e igualdade de conteúdo continuam distinguíveis |
| Nova revisão e consulta histórica | A análise anterior permanece vinculada à versão anterior; reexecução escolhe a revisão explicitamente |
| Mudança durante a leitura | Inconsistência detectada e resultado marcado como incompleto, sem afirmar proveniência estável |
| Reexecução | Mesmas fontes sintéticas, versões de bibliotecas e consulta produzem os mesmos totais e cobertura |
| Custo | Registrar tempo e pico de memória no fluxo atual e no candidato, mesmo conjunto e mesma máquina; ganho percentual só depois da medição |

Na fase sintética, os casos Graph podem ser simulados com metadados e bytes artificiais. Isso valida a lógica proposta, mas não comprova acesso, retenção ou comportamento de um tenant real. As operações reais precisam aproveitar as fontes já autorizadas e confirmar as capacidades do conector existente.

## Estado desta investigação

Foram realizadas consultas públicas a PyPI, releases oficiais e documentação dos mantenedores. **Somente DuckDB 2.0.1 foi instalado**, em ambiente virtual temporário separado do runtime gerenciado e do projeto da aplicação. O wheel foi fixado por hash; `pip check` passou. O piloto executou 17 verificações com seis despesas, quatro Pendências e cinco versões documentais artificiais, incluindo comparação com resultados explícitos e preservação do tipo decimal. A amostra concreta é menor do que o ensaio de escala proposto acima; nenhum benchmark de volume foi executado. A evidência inclui script, dados sintéticos, consulta, resultado, manifesto e logs.

**Polars, PyArrow e SQLGlot permanecem pesquisados, sem instalação.** Nenhum módulo documental ou analítico de produto foi desenvolvido e nenhuma integração Microsoft Graph foi exercitada. O próximo passo é relacionar esta lista às consultas e documentos recentes do Radar Intelligence e escolher a menor combinação que resolva a necessidade comprovada. O piloto não demonstra que o ambiente real dessa frente foi atualizado.

O arquivo complementar `radar-analytics-package-metadata.json` preserva versões, requisitos Python, horários de upload, dependências declaradas e digests de wheels consultados. Este material é público e adequado ao registro técnico no GitHub; não contém documentos institucionais ou dados de pessoas.
