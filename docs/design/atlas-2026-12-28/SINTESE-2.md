# Atlas • Síntese 2 • 28/12/2026

[Protótipo interativo](Atlas-Sintese-2.html) · [Avaliação anterior](AVALIACAO.md)

## Escopo e decisão

Wilson pediu a continuidade do estudo, mantendo lilás e marfim e aproveitando as três organizações da informação. Experimento isolado com dados sintéticos, sem aceite de layout definitivo. Mantidas as versões anteriores. A edição de avaliação entregue separadamente acrescenta quatro atalhos no Roteiro.

- **Matriz** permite localizar em qual das duas verificações existe uma pendência. Na Síntese, os filtros têm contagem de documentos do mês. Uma NF pode aparecer em vários filtros. O rodapé calcula apenas a soma das despesas exibidas. Não some os contadores.
- **Mesa** facilita saltar para outra nota sem fechar a ficha. A lista lateral mostra situações simultâneas. Em telas estreitas o seletor substitui a coluna.
- **Foco** favorece a leitura de uma nota extensa. A Síntese mostra três itens e o subtotal dos restantes. O total do cabeçalho inclui todos. A revisão sequencial segue os filtros.
- **Contexto**. A consulta de origem pela bonificação permite retornar ao mesmo critério e recuperar a busca, o filtro e a nota anteriores na análise técnica.

## Verificações

HTML d0bdb34693f857db08de94a5482c983a7ff042e8 conferido após gravação. Chromium e Playwright locais. Entradas dos quatro layouts verificadas em 320, 390, 768, 1024 e 1440 px. Na Síntese, o roteiro abaixo passou também em 360, 820, 941 e 1280 px. Sem transbordamento horizontal da página e do formulário nas etapas conferidas.

1. A analisar → buscar etiquetas → abrir NF-e 3108. Oito itens, R$ 1.539,90. Expandir, consultar a 1842 via bonificação, retornar ao critério e à análise. Conferir filtro, busca e nota expandida.
2. Incluir serviço com três unidades de R$ 4,05 e uma de R$ 13,32. Adicionar e remover um terceiro item. Conferir R$ 25,47 e vínculo da pendência do extrato.
3. Abrir pendência fiscal e de assessoria na mesma NF. Registrar novo envio só na assessoria. Conferir presença nos filtros de aberta e de reanálise.
4. Marcar a Declaração BB Ágil como não aplicável, conferir o efeito exibido e o estado Correto. Voltar para Sim e conferir Não analisado. Consolidar a simulação.
5. Resolver somente a assessoria. Conferir permanência da pendência fiscal e do resultado consolidado.

Referências da main 0801d15d em docs/reference, SYSTEM_CANONICAL_MODEL, PRONTUARIO_CORRECAO_CONTRATO e PRODUCT_SURFACE_CATALOG. Boleto de internet continua nas despesas da Conectada. Sem integração institucional. Resultado de bonificação ilustrativo. A experiência não certifica cálculos de produção, todas as retificações, acessibilidade integral ou ganho de tempo. Próxima avaliação sugerida com operadores, comparando esforço para localizar pendência e voltar ao critério após consultar uma nota extensa.

## Conferência independente de dependências

Base 0801d15d. Node 26.15.0, npm 12.2.3, instalação isolada com scripts de instalação desativados. npm outdated apontou Ajv 8.20.0 → 8.21.0 e Knip 6.58.0 → 6.59.0. Auditoria sem vulnerabilidades conhecidas antes e depois. Na candidata, fast-deep-equal passou de 3.1.3 a 3.1.5. Instalação limpa, npm ls --all, npm outdated vazio, duas gerações idênticas do bundle Ajv e 22/22 testes de dependency-security-regressions. Patch separado de seis arquivos conferido com git apply --check na base e no sentido inverso na candidata. Sem aplicação no repositório remoto, sem execução integral de test:readiness ou CI. Para integração, validar em checkout completo e manter a manutenção separada do estudo.

## Preservação das duas versões e validação posterior (28/12)

- [Síntese 2 original](Atlas-Sintese-2.html): Git blob `8ce4ddac29fc14a519f58f054f801be33a6dd29a`, SHA256 `d8f468eaaf69c50076e1c86a56c5d1cb7940cc9f498c09465ed0e81abbe95e6a`.
- [Comparador 2 com roteiro](Atlas-Comparador-2.html): arquivo entregue ao Wilson na Library, preservado byte a byte; blob `75b770d094fa07eb07bfdcceac92a62b8ef64ab5`, SHA256 `eb673ee3faaf7f0253f8048b6e875c02cf6fc4382e7609371d23bb6758841881`.
- A comparação textual confirma que a edição Comparador altera apenas a ação de ajuda e acrescenta quatro atalhos de demonstração; o restante do protótipo é idêntico.
  A referência de hash anterior no relatório não corresponde ao blob remoto atual; os dois hashes acima foram verificados nesta conferência.
- As atualizações Ajv/Knip foram validadas independentemente sobre a main em checkout completo (1.718 testes unitários e 8 de integração, sem falhas), e ficam **separadas** no [PR #665](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/665), aguardando CI; nenhuma alteração em produção.
- Próxima avaliação visual: comparar o tempo e número de ações necessárias nas quatro propostas com usuários, sem confundir confirmação de protótipo com homologação institucional.
