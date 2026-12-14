# Ambiente dos agentes de análise documental

Perfil isolado para os agentes da frente Radar Intelligence: leitura de PDF e Excel,
conferência de valores armazenados e cruzamentos locais com valores decimais.
O fluxo de trabalho vem de [Outlook, Drive e memória](../../docs/auditoria-operacional/runbooks/OUTLOOK_DRIVE_E_MEMORIA.md)
e das [lições da reconferência de 04/12](../../docs/auditoria-operacional/aprendizados/REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md).

## Preparar e usar

Pré-requisitos verificados: Python 3.12 e `uv` 0.13.15. A instalação de referência
usou Python 3.12.16, Linux x86_64 e rodas binárias do PyPI. Outras plataformas
precisam executar o mesmo smoke antes do uso. O bootstrap exige um Python 3.12
existente e não instala ferramentas globais.

Na raiz do repositório:

```sh
python3 tools/agent-analytics/bootstrap.py --smoke
```

O interpretador é escolhido por `--python`, pela variável
`CODEX_PRIMARY_RUNTIME_PYTHON` ou pelo Python que executa o bootstrap, nessa ordem.
O comando cria somente `tools/agent-analytics/.venv`, sincroniza o lock com
`--require-hashes --only-binary :all:`, verifica as dependências e executa as
fixtures sintéticas. Uma segunda execução conserva o mesmo conjunto instalado.
Não é necessário ativar a venv:

```sh
tools/agent-analytics/.venv/bin/python tools/agent-analytics/smoke.py
tools/agent-analytics/.venv/bin/python /caminho/privado/script-da-rodada.py
```

O relatório do smoke fica em `.artifacts/smoke/smoke-report.json`, acompanhado
das duas fontes sintéticas e da imagem de uma página. Esses arquivos e a venv
são ignorados pelo Git. O registro de referência de 07/12 está em
[agent-environment.json](../../docs/radar-intelligence/evidence/agent-environment.json).

## OCR em português

Para páginas digitalizadas, use a opção abaixo em um ambiente com o executável
Tesseract. Ela mantém o idioma no diretório isolado e não modifica a instalação
do sistema. Sem essa opção, o preparo habitual continua igual.

```sh
python3 tools/agent-analytics/bootstrap.py --smoke --ocr-por
tesseract pagina.png stdout --tessdata-dir tools/agent-analytics/.venv/tessdata -l por
```

O instalador confere o SHA-256 do modelo de [português do Tesseract](https://github.com/tesseract-ocr/tessdata_fast/blob/87416418657359cb625c412a48b6e1d6d41c29bd/por.traineddata).
Na primeira execução, pode-se passar uma cópia local após `--ocr-por`.
Ao repetir o comando, o modelo já conferido é reutilizado. O idioma fica
disponível ao selecionar o diretório acima. Antes de aceitar valores ou datas,
confirme a leitura na imagem original. Veja a [verificação de 14/12](../../docs/audits/2026-12-14-manutencao-radar.md).

## Versões escolhidas

| Dependência direta | Versão fixada | Uso comprovado |
| --- | --- | --- |
| DuckDB | 2.0.1 | SQL em memória, `DECIMAL`, chaves e relações despesa–pagamento |
| openpyxl | 3.1.5 | Duas leituras do mesmo Excel: fórmulas e valores armazenados |
| XlsxWriter | 3.3.6 | Geração de fixtures e saídas; preservação de texto semelhante a XML |
| PyMuPDF | 2.2 | Texto por página, localizadores e renderização PNG |

São quatro dependências diretas e 16 distribuições no ambiente. Todas, inclusive
transitivas, estão fixadas com hashes em `requirements.lock`. A atualização de
XlsxWriter corrige um defeito reproduzido na 3.2.9: o literal `<r>abc</r>` não
voltou intacto na releitura. As versões 3.3.5 e 3.3.6 passaram no mesmo controle.

PyMuPDF 2.2 passou no piloto isolado e foi adotado como versão atual. A escolha
tem um custo explícito: Layout, PyMuPDF4LLM, ONNX Runtime e NumPy são dependências
obrigatórias nessa distribuição. O piloto exclusivo de PDF instalou 12 pacotes;
a roda principal tem cerca de 65,8 MiB. A linha 1.x consultada chega à 1.28.2 e
tem uma cadeia menor, mas não foi selecionada: a API necessária funcionou na 2.2
e as notas atuais registram correções de leitura e renderização. Não foi usado
`--no-deps`, nem foi alterado o Python compartilhado.

## O que o smoke verifica

As 31 verificações cobrem seis controles de PDF, 13 de Excel e 12 de SQL:

- Duas páginas, localização de texto e valor decimal, PNG com conteúdo e
  preservação dos bytes do PDF durante a leitura.
- Fórmula e cache separados; total decimal independente; cache deliberadamente
  desatualizado; aba de memória oculta; identificadores longos com zeros iniciais;
  texto literal, caracteres acentuados, células mescladas e OOXML válido.
- Cache de fórmula ausente, elemento de cache vazio e cache numérico zero.
  `data_only=True` retorna `None` nos dois primeiros casos; a leitura OOXML
  conserva a diferença e a fórmula distingue esses casos de uma célula sem conteúdo.
- Transações diferentes com valores iguais, comprovantes repetidos, estornos,
  transferências internas e provisórios identificados sem somá-los novamente.
- Despesa de 1.500 paga por 1.000 + 500 e pagamento de 600 alocado a duas despesas,
  de 250 + 350. A relação usa uma ponte com chave única. Anexos são agregados por
  pagamento antes da junção: o total correto de 2.100 não vira 4.200.

O teste monta os estados de cache na construção da fixture. Depois disso calcula
o hash, lê o original sem salvá-lo e verifica que os bytes permaneceram iguais.
O hash do PDF gerado pode variar entre execuções; a preservação é verificada
dentro de cada execução, com seu próprio hash.

## Usar nas rodadas existentes

Execute os scripts de uma rodada com o interpretador dedicado e mantenha fontes,
extrações e resultados individualizados nos destinos privados autorizados.
Conserve ID, versão/hash, páginas ou células, recorte, cobertura, método e momento
de observação. Reaproveitamento depende também da referência de comparação e da
decisão vigente; hash igual de um arquivo não basta para validar toda a análise.

As cinco tabelas históricas `radar_private.pdde_*` já documentadas continuam sendo
o ponto de retomada das consultas autorizadas. O DuckDB deste smoke é temporário
e usa dados inventados; não cria tabelas institucionais. Na consulta local, a
extensão automática e o acesso externo ficam desativados.

openpyxl não recalcula fórmulas. Cache ausente ou desatualizado exige registrar
a lacuna e verificar a fonte ou um cálculo autorizado; não significa zero.
Texto e imagem de PDF não certificam assinatura, OCR, manuscrito ou tabelas
arbitrárias. O inventário de `pdfsig`, Poppler, Tesseract e OCRmyPDF registra
somente presença e versão. A instalação não comprova acesso às contas
institucionais, completude financeira nem ganho de tempo na rodada de 163 escolas.

## Atualizar o perfil

Confira o PyPI e as notas oficiais, altere os quatro pins em `requirements.in`
e gere um novo lock para o Python 3.12. A resolução é uma etapa de manutenção;
o bootstrap de uso diário apenas instala o lock revisado.

```sh
cd tools/agent-analytics
uv pip compile requirements.in --python .venv/bin/python --generate-hashes \
  --only-binary :all: --default-index https://pypi.org/simple \
  --output-file requirements.lock --no-header
python3 bootstrap.py --smoke
```

Revise a cadeia e registre o resultado sintético antes de usar a versão nova.
Fontes oficiais: [PyMuPDF](https://pymupdf.io/changelog),
[XlsxWriter](https://xlsxwriter.readthedocs.io/changes.html),
[openpyxl](https://openpyxl.readthedocs.io/en/stable/tutorial.html) e
[DuckDB 2.0.1](https://duckdb.org/2026/11/20/announcing-duckdb-201).
