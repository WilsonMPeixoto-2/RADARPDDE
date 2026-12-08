# Ambiente analítico dos agentes — verificação de 07/12/2026

**Resultado:** perfil dedicado instalado e utilizável, com 31 verificações
sintéticas aprovadas. A consulta final ao PyPI ocorreu em 07/12/2026 às 21:46:27
de Brasília (08/12, 00:46:27 UTC). O registro estruturado, a cadeia instalada e os
hashes estão em [agent-environment.json](agent-environment.json).

## Decisão e escopo

O ambiente em [tools/agent-analytics](../../../tools/agent-analytics/README.md)
atende ao trabalho dos agentes já documentado em
[Outlook, Drive e memória](../../auditoria-operacional/runbooks/OUTLOOK_DRIVE_E_MEMORIA.md)
e nas [lições de reutilização de 04/12](../../auditoria-operacional/aprendizados/REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md).
Esses documentos vieram seletivamente do PR #587, HEAD
`4f1b778e182b2d6077740cb5ca0622b589344557`, conforme a
[proveniência preservada](pr587-document-provenance.json). Seus resultados
institucionais são registros históricos; não foram repetidos nesta verificação.

As prioridades concretas foram a leitura de planilhas com memória oculta, a
distinção entre fórmula e cache, a preservação dos originais e a conciliação com
relações múltiplas entre despesas e pagamentos. O perfil instala somente quatro
dependências diretas em uma venv Python 3.12. A cadeia completa de 16 distribuições
é fixada por versão e SHA-256, com instalação exclusivamente por rodas binárias.

| Dependência | Versão atual consultada e instalada | Decisão |
| --- | --- | --- |
| DuckDB | 2.0.1 | SQL local em memória, chaves e dinheiro em `DECIMAL(18,2)` |
| openpyxl | 3.1.5 | Já era a versão atual; conservar leitura de fórmulas e cache |
| XlsxWriter | 3.3.5 | Corrigir perda de texto literal reproduzida na 3.2.9 |
| PyMuPDF | 2.2 | Piloto real confirmou as APIs necessárias de páginas, texto e PNG |

Fontes das versões: [DuckDB no PyPI](https://pypi.org/pypi/duckdb/json),
[openpyxl no PyPI](https://pypi.org/pypi/openpyxl/json),
[XlsxWriter no PyPI](https://pypi.org/pypi/XlsxWriter/json) e
[PyMuPDF no PyPI](https://pypi.org/pypi/PyMuPDF/json).

### PyMuPDF: versão atual após piloto isolado

O piloto de PyMuPDF 2.2 aprovou seis controles de PDF antes da escolha do perfil.
Páginas, localizadores, pontuação decimal e renderização funcionaram com a API
`pymupdf`. O PNG da segunda página foi inspecionado visualmente.

A distribuição 2.2 exige Layout, PyMuPDF4LLM, ONNX Runtime, NumPy e outras
dependências. Foram 12 pacotes no piloto exclusivo de PDF. A roda principal
compatível com este ambiente tem 69.017.977 bytes, aproximadamente 65,8 MiB; o
lock registra os hashes também da cadeia. A linha 1.x consultada chega à 1.28.2
e tem uma cadeia menor. Foi escolhida a 2.2 porque a compatibilidade necessária
foi demonstrada e as [notas oficiais](https://pymupdf.io/changelog) documentam
correções de leitura e renderização. Não houve instalação com dependências
ignoradas. A presença de Layout/ONNX não equivale a validação de inferência,
extração de tabelas ou classificação de documentos.

### XlsxWriter: correção demonstrada

O controle escreve exatamente `<r>abc</r>` como texto e reabre o arquivo com
openpyxl. Na XlsxWriter 3.2.9 do Python compartilhado, a releitura retornou uma
string vazia, falhando em `xlsx_xml_looking_text_round_trip`. A XlsxWriter 3.3.5
do perfil dedicado retornou o literal completo e aprovou o mesmo controle. A
[nota de versão 3.3.5](https://xlsxwriter.readthedocs.io/changes.html) descreve a
correção de strings semelhantes a XML de texto rico. A reprodução anterior é um
controle negativo intencional; nenhum arquivo institucional participou.

## Provas de compatibilidade

| Área | Controles aprovados | Resultado verificável |
| --- | --- | --- |
| PDF | 6 | Duas páginas, localizadores por página, `1.234,56` preservado, PNG com conteúdo e hash original intacto |
| Excel | 13 | Fórmula e cache separados, total independente de 103,83, cache incorreto de 999 detectado, XML literal, identificador com zeros iniciais, texto Unicode, mescla, aba oculta, estados de cache e original intacto |
| SQL | 12 | Decimais exatos, chaves, transações diferentes com valores iguais, múltiplos comprovantes, transferência interna, estorno, provisórios e relações despesa–pagamento |

O Excel sintético contém três fórmulas idênticas com cache estruturalmente
distinto: ausente, elemento vazio e zero. A leitura `data_only` retorna
`None`, `None` e `0`. A leitura OOXML mantém a diferença entre os dois primeiros;
a leitura de fórmulas também os distingue de uma célula sem conteúdo. A aba
`Memoria` permanece oculta e sua fórmula e valor armazenado são lidos. Isso não
é recálculo: openpyxl lê os valores armazenados, conforme a
[documentação oficial](https://openpyxl.readthedocs.io/en/stable/tutorial.html).
Os estados de cache são construídos apenas na fixture; após essa construção,
o hash é capturado e o original não é salvo durante as leituras.

O ledger contém dois controles distintos de multiplicação por junção. No
primeiro, comprovantes repetidos fariam 150,00 virar 200,05; a consulta preserva
150,00 e distingue despesa registrada de valor bancário. No segundo, uma despesa
de 1.500 é vinculada a pagamentos de 1.000 e 500, e um pagamento de 600 é alocado
a despesas de 250 e 350. Os anexos são agregados antes da junção. A soma correta
de 2.100 permanece 2.100, enquanto a junção ingênua produziria 4.200. Chaves
duplicadas de transação e de vínculo são rejeitadas.

## Instalação e limites observados

`python3 tools/agent-analytics/bootstrap.py --smoke` terminou com código zero,
16 distribuições compatíveis em `uv pip check` e 31 controles aprovados. Uma
segunda execução de bootstrap verificou o mesmo conjunto sem reinstalação.
O Python é 3.12.16, `uv` é 0.13.9 e a plataforma observada é Linux x86_64. As
sete versões previamente inventariadas no runtime compartilhado permaneceram
iguais, inclusive PyMuPDF 1.26.6 e XlsxWriter 3.2.9; o agente usa o interpretador
dedicado para receber as atualizações deste perfil.

O inventário encontrou `pdftotext` e `pdfsig` 25.03.0, `pdfinfo` e `pdftoppm`
26.05.0, Tesseract 5.5.0 e OCRmyPDF 16.7.0+dfsg1. Foi consultada somente a versão
de cada comando. Não foram certificados assinatura digital, cadeia de confiança,
OCR, manuscrito ou tabela PDF arbitrária.

Nenhuma conta SharePoint/Outlook, conexão Supabase, sessão do produto ou fonte
privada foi aberta. O DuckDB usa dados sintéticos em memória, acesso externo e
instalação automática de extensões desativados. O perfil não criou esquema
institucional, extrator do produto ou workflow. A memória histórica já existente
continua nos destinos documentados; nenhuma nova tabela é proposta aqui.

A redução de chamadas, downloads e tempo na reconferência de 163 escolas ainda
precisa de uma execução incremental autorizada com controle de cobertura. Os
31 testes demonstram compatibilidade das ferramentas e dos controles sintéticos,
sem estimar ganho de desempenho nem declarar completude de auditoria real.
