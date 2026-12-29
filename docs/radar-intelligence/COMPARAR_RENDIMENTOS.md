# Comparar rendimentos sem refazer a análise documental

Primeira função focal de comparação: planilha CSV ou XLSX com colunas Escola, Competência (AAAA-MM), Programa (Básico, Qualidade ou Equidade) e Rendimentos (em reais). Os títulos podem estar deslocados, as colunas em outra ordem e as linhas vazias. Não infere outro tipo de valor nem lê fórmulas como se seus resultados tivessem sido confirmados. Para planilha Excel com mais de uma aba, indique a correta. Não interpreta saldos, débitos, depósitos ou totais anuais como rendimentos.

1. Execute [rendimentos_comparaveis.sql](../../tools/radar-intelligence/consultas/rendimentos_comparaveis.sql) no Supabase institucional autorizado. Salve a resposta integral em JSON local restrito, sem publicar dados. A coluna de valores da memória está em centavos. O corte nulo retorna a revisão vigente; para passado, use um timestamp com fuso antes do instante de consulta.
2. Compare com a planilha recebida, sem modificar nenhum original:

```sh
python3 -B tools/radar-intelligence/comparar_rendimentos.py planilha.xlsx memoria.json --aba Rendimentos --campo banco_centavos
python3 -B tools/radar-intelligence/comparar_rendimentos.py planilha.csv memoria.json --campo lancado_centavos
```

O primeiro comando compara rendimento apurado nos extratos; o segundo, o valor registrado e relido no demonstrativo. Se a memória não documenta o valor, a resposta não supõe zero. O relatório registra o hash dos dois arquivos, a linha da planilha, revisão, diferença em centavos e a situação. Duplicidade, competência inválida, ausência de registro, ambiguidade na memória ou fórmula não validada exigem conferência. Uma divergência não autoriza retificação automática: use os procedimentos de análise e reanálise existentes.

## Evidências da retomada, 28/12/2026 21h27 BRT

A leitura agregada direta da memória vigente confirmou 572 posições de rendimentos (25 escolas, 52 posições por competência de janeiro a novembro); 500 com valores apurados/relidos e 72 sem comprovação. Não há chaves duplicadas escola/competência/programa neste recorte. As 72 lacunas não são erros por si, nem zero. Apenas 14 posições possuem os metadados adicionais de revisão da origem e hash do extrato. A ausência de outras categorias financeiras não é resolvida por esta consulta de rendimentos.

Das 183 linhas no catálogo de comunicação, 48 têm data e evidência de envio (25 destas também contêm texto de minuta); 135 estão com envio não apurado. A minuta não prova o conteúdo efetivamente enviado. A próxima frente de memória deve preservar dados de extratos, saldos, depósitos e comunicações efetivas em revisões com evidências, sem duplicação de originais; reutilizar as análises existentes antes de consultar documentos novos.

Nove testes sintéticos de comparação foram aprovados: correspondência, diferença de um centavo, ausência não confundida com zero, ambiguidade, cabeçalho repetido, valores ambíguos, CSV e XLSX com linhas deslocadas e fórmula não validada. A consulta fonte foi executada diretamente em leitura no banco institucional com agregação dos resultados. Não houve gravação, envio ou alteração de planilhas. Ainda não foi recebida planilha externa real para teste de conciliação; nenhum resultado real de divergência foi alegado.
