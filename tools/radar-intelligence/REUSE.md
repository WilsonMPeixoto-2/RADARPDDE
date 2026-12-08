# Preparar o reuso de conclusões do Radar Intelligence

Este CLI compara um manifesto anterior com observações fornecidas em JSON e
aponta quais conclusões são candidatas ao reuso, precisam de revisão ou ainda
não são verificáveis. Usa somente a biblioteca padrão do Python. Não acessa
rede, banco, Microsoft, modelos de IA ou documentos originais; não executa SQL,
comandos externos, migrações ou operações institucionais. Lê os dois JSONs e
escreve o relatório na saída padrão.

O resultado prepara o trabalho do agente. **Não certifica a conclusão, não
atesta autenticidade documental e nunca autoriza escrita.** Os hashes,
identidades, completude dos inventários e observações são declarações de quem
preparou os arquivos. O CLI não consegue comprovar que um inventário marcado
como completo realmente incluiu todo o acervo nem que um hash declarado foi
medido nos bytes corretos.

## Executar a prova sintética

Na raiz do repositório, com Python 3.12:

```bash
python3 -B tools/radar-intelligence/reuse_plan.py \
  tools/radar-intelligence/fixtures/manifest.json \
  tools/radar-intelligence/fixtures/observed.json

python3 -B tools/radar-intelligence/test_reuse_plan.py
```

As duas fixtures são inteiramente sintéticas. As alterações relevantes são
produzidas em memória pelos testes, sem duplicar arquivos para cada cenário.
O comando de comparação retorna `0` quando conseguiu produzir o relatório,
inclusive quando há revisões ou lacunas; `0` não significa aprovação. JSON
malformado, chaves duplicadas, números não finitos ou estrutura básica inválida
produzem erro e código `2`. Uma dependência desconhecida ou inválida aparece
como `not_verifiable` na conclusão afetada.

## Contrato dos arquivos, versão 1

Ambos contêm `schema_version: 1`, `observed_at` e quatro catálogos de objetos:
`sources`, `rules`, `records`, `contexts`. O manifesto acrescenta `conclusions`.
Cada conclusão informa `id`, `context_id`, `source_ids`, `rule_ids`, `record_ids`.
As listas de dependências são explícitas, sem IDs vazios ou duplicados. A
conclusão deve possuir ao menos uma dependência. Os IDs dos catálogos são
referências estáveis, não nomes de apresentação.

| Objeto | Campos usados na decisão |
| --- | --- |
| Fonte | `status: "observed"`, `observed_at`, `identity` com `provider`, `container_id`, `item_id`; `sha256` hexadecimal minúsculo com 64 caracteres; `hash_verified: true` |
| Regra | `status: "observed"`, `observed_at`, `sha256`; a chave no catálogo identifica a regra |
| Registro canônico | `status: "observed"`, `observed_at`, `table`, `id`, `row_version` inteiro estritamente positivo |
| Contexto | `status: "observed"`, `observed_at`, `definition_complete: true`, `scope`, `parameters`, `query_sha256`, `methodology`, `coverage`, `source_inventory`, `rule_inventory`, `record_inventory` |
| Metodologia | `id` estável e `sha256` da definição aplicável |
| Cobertura | `complete: true` e `details` explícito, não vazio, com universo, limites e/ou contagens do recorte |
| Inventário de fontes, regras ou registros | `complete: true`, `ids` da lista completa relevante no escopo; a observação é datada pelo contexto; conjunto vazio exige `ids: []` explícito |

`status: "unavailable"` ou `"unknown"`, ausência de observação ou campo
obrigatório inválido impedem candidatura. Não trocar uma fonte inacessível por
outra de igual valor, nome ou hash. Para fontes, a igualdade exige identidade de
origem **e** bytes iguais. Para registros, qualquer mudança de `row_version`
exige revisão conservadora, mesmo que pareça meramente cadastral.

`scope` precisa ser objeto não vazio. `parameters` precisa ser objeto explícito:
`{}` significa que a consulta não possui parâmetros; campo omitido/null é
desconhecido. A declaração `definition_complete` cobre escopo, parâmetros,
consulta e metodologia. Não usar null ou string vazia para preencher um valor
desconhecido e chamá-lo de completo. Zero e `false` podem ser valores legítimos
de parâmetro ou contagem; são preservados e comparados por tipo. Eles **não** são
versões, hashes, identidades ou substitutos de `complete: true`.

Escopo, parâmetros, hash de consulta, metodologia e detalhes da cobertura são
comparados exatamente, independentemente da ordem das chaves. A ordem em listas
faz parte da definição; normalize-a conscientemente ao preparar o manifesto.
Nos inventários a ordem não importa, mas IDs duplicados são inválidos.

### Conteúdo e metadados

`provider_version` é proveniência opcional: string não vazia ou `null` quando o
provedor não oferece versão. O SHA-256 observado e verificado pode demonstrar
igualdade dos bytes sem versão do provedor. Versões `0`, `false` e `""` não são
tratadas como ausência válida.

Renomear ou mover um arquivo preservando `provider/container_id/item_id` e
SHA-256 não exige nova análise por si só. Alterações de `name`, `path`, `etag`,
`metadata_version` e `provider_version` aparecem em `provenance_updates`, sem
serem confundidas com mudança de conteúdo. Se a identidade muda — por exemplo,
outro item ou outro contêiner — bytes iguais não tornam as fontes intercambiáveis.

### Inventários, regras e conjuntos de registros

Listar apenas os documentos usados na conclusão antiga não detecta um documento
novo. `source_inventory` registra o acervo relevante conhecido do recorte;
`rule_inventory` registra as regras aplicáveis conhecidas; `record_inventory`
registra o conjunto de registros relevantes para a pergunta. Inclusões e remoções
exigem revisão das conclusões desse contexto. Inventário ausente, parcial ou
desconhecido impede candidatura, mesmo com todas as dependências antigas iguais.
Os três inventários são obrigatórios. Para uma conclusão sem dependência de
banco, declare `record_inventory: {"complete": true, "ids": []}` e `record_ids: []`.
Não omita o inventário para representar um conjunto vazio ou desconhecido.

As regras do inventário precisam ter conteúdo/hash e observação verificáveis,
inclusive quando não constavam das dependências diretas. Mudança de hash de
qualquer regra aplicável ou nova regra exige revisão mesmo com os documentos
antigos intactos. O relatório
usa `reassess_action_using_prior_facts` para mudanças/novidades de regra: a
providência pode precisar mudar enquanto os fatos documentais continuam úteis.
O CLI não decide a aplicabilidade de uma regra; essa classificação pertence a
quem prepara o inventário do contexto.

Cada registro inventariado precisa ter identidade, versão positiva e observação
verificáveis. Registros presentes nos dois inventários são comparados por
tabela/ID e `row_version`, mesmo fora dos `record_ids` diretos. Isso protege
agregações e conclusões negativas: um conjunto vazio que recebe um registro, uma
remoção ou mudança num registro relevante exige revisão. O contexto define a
relevância; registros fora de seu inventário não invalidam suas conclusões.
Quem prepara o contexto precisa preservar filtros e cobertura que sustentam o
conjunto, sem confundir ausência de observação com ausência de registros.

O conteúdo das fontes continua sendo comparado pelas dependências diretas de
cada conclusão. Uma fonte escolar inalterada pode sustentar o mesmo fato enquanto
uma referência alterada exige recalcular apenas a comparação dependente dela.

### Datas e recorte temporal

`observed_at` é a data da observação declarada, em ISO 8601 com hora e fuso
explícitos. Não é data do fato, competência, corte dos dados ou instante da
gravação. As fixtures mantêm essas dimensões separadas em `scope`:

- `competence`: competência da pergunta;
- `fact_period`: intervalo dos fatos;
- `data_cutoff`: corte analítico;
- `recording_period`: intervalo de gravações considerado.

São exemplos de dimensões do recorte, não nova semântica de banco. Use os campos
adequados à pergunta e preserve-os na comparação. O CLI não interpreta datas
civis, não converte competência e não calcula prazos institucionais.

Observações sem data/fuso, posteriores ao corte do próprio JSON ou anteriores à
referência anterior são não verificáveis. Uma observação de dependência anterior
ao corte do manifesto não pode ser apresentada como nova apenas mudando a data
global do snapshot. Não há prazo de validade automático nem consulta ao relógio:
o relatório conserva a data observada e não declara que o dado continua atual
depois dela.

## Relatório e uso

| Resultado por conclusão | Significado |
| --- | --- |
| `candidate_for_reuse` | Comparações requeridas conhecidas e iguais, com definições, cobertura e inventários completos declarados; candidato para avaliação do agente |
| `review_required` | Mudança em dependência, contexto, cobertura ou inventário; motivos mostram o que revisar |
| `not_verifiable` | Há dependência, inventário, data ou definição que não pôde ser comparada com segurança |

`affected_dependencies` contém somente dependências/definições afetadas e seus
motivos. Alteração de uma fonte não invalida automaticamente uma conclusão que
não depende dela. Novidade num inventário afeta as conclusões daquele contexto,
pois o universo relevante mudou. Se houver mudança e lacuna simultâneas, a
conclusão fica `not_verifiable` e ambos os motivos são preservados.

O teste de referência alterada separa um fato extraído da fonte escolar de uma
conclusão que compara esse mesmo fato com uma referência. Mantendo o inventário
e os bytes da fonte escolar, mas alterando a referência, o fato continua candidato
e somente a comparação pede revisão. Os valores são fictícios. O efeito esperado
é recalcular a comparação pertinente, sem exigir releitura do documento escolar
que permaneceu verificavelmente igual.

O relatório sempre declara `authorizes_writes: false`. Reutilizar fatos não
dispensa revisar a conclusão, a regra aplicável, o acesso às evidências ou a
situação atual quando a tarefa exigir. Esta ferramenta não altera as tabelas de
memória existentes/candidatas, não cria adaptadores para elas e não acrescenta
dependência ao runtime do RADAR.
