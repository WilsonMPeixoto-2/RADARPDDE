# RADAR PDDE | Evidências da correção P1 de releituras após contatos

**Data:** 22/12/2026 (Brasília). **Correção:** [PR #661](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/661), [commit publicado](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/df67b9de0fde61169216a4ccafd3fb2d7213b300).

Este registro preserva resultados agregados de **dois testes com dados sintéticos**. Não contém documentos escolares, nomes de operadores ou logs de produção. O [JSON ao lado](resultados.json) permite reutilizar as medições mesmo após a expiração dos artefatos de CI.

## 1. Comparação antes e depois da correção

[Execução no GitHub Actions](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/51198981154/job/158136887055) · [Artefato original](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/51198981154/artifacts/17606484889).

Chrome, Supabase descartável com uma CPU, três sessões (duas alternando as gravações, uma observando), 25 contatos por versão. A candidata agrupa por até 15 segundos somente as releituras acionadas por eventos de contatos.

| Métrica | Versão anterior | Candidata |
| --- | ---: | ---: |
| POSTs de leitura do contexto geral | 39 | 13 |
| HTTP 5xx | 0 | 0 |
| Contatos confirmados no banco e visíveis nas três sessões | 25/25 | 25/25 |
| Tempo da última gravação até todas as sessões convergirem | 3,536 s | 15,620 s |

Foram **66,7% menos leituras gerais** nesse cenário. A contrapartida observada foi maior tempo para a última atualização se refletir em todas as sessões. Esse tempo não é o tempo de confirmação da gravação pelo operador.

## 2. Efeito da cadência e do número de sessões

[Execução no GitHub Actions](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/51200634615/job/158142527471) · [Artefato original](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/51200634615/artifacts/17607068582).

Versão anterior à correção, mesma infraestrutura de teste, um escritor, 12 contatos sintéticos por rodada. Todos os 48 contatos foram conferidos no banco e nas sessões da rodada. Nenhum HTTP 5xx.

| Sessões | Intervalo entre gravações | POSTs gerais | P95 da confirmação da gravação | Convergência após a última gravação |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 3 s | 11 | 63 ms | 5 ms |
| 1 | 10 s | 11 | 56 ms | 8 ms |
| 3 | 3 s | 35 | 332 ms | 3.550 ms |
| 3 | 10 s | 36 | 55 ms | 3.537 ms |

A passagem de uma para três sessões aumentou as leituras nos dois intervalos. A amostra não permite concluir que a cadência nunca é relevante, nem atribuir as falhas de produção a um agente específico.

## Validação e limites

- Os [13 workflows do PR](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/7981196ae6f677999f03efbe78b1d2251e80b1d8/checks) passaram, incluindo sincronização em duas sessões, testes integrados e homologação.
- Os ensaios demonstram menos releituras sem perda dos registros sintéticos. Como nenhuma das rodadas produziu HTTP 5xx, eles **não comprovam a eliminação dos timeouts em produção**.
- O acompanhamento é feito sem gerar carga artificial em produção: contabilizar somente POSTs operacionais efetivos e não somar erros HTTP com registros PostgreSQL/PostgREST possivelmente referentes à mesma falha.
