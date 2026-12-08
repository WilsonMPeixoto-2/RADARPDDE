# Piloto público e sintético de DuckDB para consultas cruzadas

**Data:** 07/12/2026.

**Resultado:** DuckDB **2.0.1** foi instalado em um ambiente virtual isolado com **Python 3.12.16**. A prova passou em **17 verificações**, cobrindo SQL com joins, CTE, seleção da última versão por janela, agregação monetária exata, equivalência de CSV/Parquet tipados e rastreabilidade de bytes por SHA-256.

Este material é um experimento de tooling. Na execução original, a identificação da frente estava incompleta. **Esclarecimento posterior do proprietário:** Radar Intelligence é o trabalho agêntico já documentado no próprio RADAR PDDE, sem exigir outro repositório. A [preparação fundamentada nas fontes de continuidade](../../2026-12-07-radar-intelligence-foundation.md) registra a correção. Os resultados e logs deste piloto preservam o alcance da execução original; não declaram atualização de todas as instalações dos agentes. Nenhum módulo do produto, banco remoto, documento institucional, integração SharePoint ou deployment foi alterado.

## Escopo e ambiente

- Python 3.12.16, Linux x86-64.
- Único pacote acrescentado: `duckdb==2.0.1`.
- Ambiente virtual do ensaio: `/tmp/radar-analytics-duckdb-venv`.
- Instalação com `--require-hashes`, `--only-binary=:all:` e índice oficial PyPI.
- Wheel CPython 3.12/abi3 fixado por SHA-256 em [requirements.lock](requirements.lock).
- O runtime gerenciado e o projeto da aplicação permaneceram fora dessa instalação.
- `pip check`: nenhuma dependência quebrada. [Log](pip-check.log).

Versão, requisito Python, data de publicação e integridade vieram da [API pública do PyPI](https://pypi.org/pypi/duckdb/json), confrontada com a [release oficial DuckDB 2.0.1](https://github.com/duckdb/duckdb/releases/tag/v2.0.1). O wheel instalado corresponde ao digest `39ffeb136abed770a496e5592a464f18a07b1543e7ddb1ff6453215e179f1647`.

## O que foi comprovado

O script cria duas escolas fictícias, seis despesas, quatro Pendências e cinco versões documentais inteiramente sintéticas. Uma despesa tem escola ausente de propósito; um documento possui duas revisões e outro ID possui bytes iguais à revisão mais recente. Nomes, IDs, valores e conteúdos são artificiais.

| Verificação | Resultado |
|---|---|
| SQL com quatro fontes, CTEs e `ROW_NUMBER` | Resultado idêntico à referência explícita da amostra |
| Joins com múltiplas Pendências e versões | Total monetário não é multiplicado pelas relações |
| Soma com `DECIMAL(18,2)` | Total exato da amostra: **100000159.53**, em cinco grupos |
| Identificadores como `0001` | Zeros iniciais preservados |
| Escola ausente | Uma ocorrência mantida e explicitamente sinalizada no resultado |
| Revisão mais recente por identidade | Quatro identidades documentais, com a revisão 2.0 escolhida para o documento que tem duas versões |
| CSV tipado → Parquet → mesma consulta | Mesmos resultados e tipos; valores monetários continuam `DECIMAL(18,2)` e IDs continuam `VARCHAR` |
| Manifesto de origem, identidade, versão e SHA-256 | Todos os cinco conteúdos correspondem aos hashes registrados |
| Nova revisão do mesmo ID | Identidade preservada e alteração de conteúdo detectada |
| IDs diferentes com bytes idênticos | Igualdade de conteúdo reconhecida sem confundir as identidades |
| Conteúdo modificado após o manifesto | Divergência do hash detectada numa cópia temporária |

As 17 verificações incluem a checagem das versões de runtime e cinco conferências individuais de hashes. Elas não representam 17 jornadas do produto. Os resultados completos, esquemas, hashes e limites estão em [results/proof.json](results/proof.json).

## Reparos após revisão independente

A revisão identificou duas falhas concretas na primeira prova, ambas corrigidas antes da incorporação final:

1. **Hash da consulta:** o registro inicial calculava SHA-256 de uma string com uma quebra de linha inicial, enquanto o arquivo SQL era gravado sem ela. O script agora grava a consulta canônica, executa a string lida desse arquivo e calcula o hash dos bytes efetivamente persistidos. A verificação independente confirmou que `query_sha256` corresponde a `results/query.sql`.
2. **Caminhos contendo apóstrofo:** os literais de arquivo em `COPY FROM`, `COPY TO` e `read_parquet` passaram a escapar apóstrofos com a duplicação exigida por literais SQL. O script foi executado em uma cópia cujo diretório contém apóstrofo, usando também esse diretório como `TMPDIR` para exercitar os caminhos de Parquet. As 17 verificações passaram, com resultados e esquemas iguais aos da execução normal.

Nenhum pacote foi acrescentado para esses reparos. A evidência preserva o hash divergente anterior e os resultados posteriores em [results/regression-repairs.json](results/regression-repairs.json), com [log da execução em caminho com apóstrofo](results/apostrophe-path-run.log).

## Reprodução

Executar a partir deste diretório em Python 3.12/Linux x86-64 compatível com o wheel indicado:

```bash
python3.12 -m venv /tmp/radar-duckdb-reproduce
/tmp/radar-duckdb-reproduce/bin/python -m pip install \
  --index-url https://pypi.org/simple \
  --require-hashes --only-binary=:all: -r requirements.lock
/tmp/radar-duckdb-reproduce/bin/python prove_analytics.py
/tmp/radar-duckdb-reproduce/bin/python -m pip check
```

O script regenera apenas seus arquivos sintéticos e resultados neste diretório. O Parquet e a cópia alterada usados na prova são temporários; o relatório preserva o hash do Parquet e o esquema. Não há credenciais, leitura de API institucional ou conteúdo remoto no script.

## Arquivos

- [Script executável da prova](prove_analytics.py).
- [Requisito fixado com hash](requirements.lock), [instalação](install.log) e [inventário instalado](installed.txt).
- [Saída resumida](proof.log), [prova estruturada](results/proof.json), [consulta SQL](results/query.sql) e [resultado da consulta](results/query-results.json).
- [Manifesto documental sintético](synthetic-data/document-manifest.json) e os CSVs/conteúdos sintéticos na mesma pasta.
- [Oportunidades atuais e fontes primárias](opportunities.md), incluindo a posição condicional de Polars, PyArrow, SQLGlot e metadados Microsoft Graph.
- [Metadados públicos dos quatro pacotes pesquisados](radar-analytics-package-metadata.json).

## Limites e próximo passo

O ensaio confirma instalação e correção desse conjunto pequeno. Não mede ganho de desempenho, memória com dados grandes, extração de PDF, conformidade de planilhas complexas ou comportamento do Microsoft Graph. IDs, origens e ordens de versão são simulados; o ensaio não certifica retenção, permissões ou histórico de um tenant real.

Não foram instalados pandas, Polars, PyArrow ou SQLGlot. DuckDB e a biblioteca padrão Python bastaram para esta prova. O fluxo real foi posteriormente recuperado nas pastas de continuidade. A adoção no trabalho diário deve confrontar uma consulta representativa com as fontes, as instalações e o recorte autorizados, preservando identidade de origem, cobertura e precisão dos resultados.
