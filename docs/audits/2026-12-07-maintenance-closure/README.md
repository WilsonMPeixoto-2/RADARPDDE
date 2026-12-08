# Fechamento das atualizações e da preparação analítica

**Classe:** checkpoint datado de manutenção, subordinado aos contratos do RADAR.
**Origem:** orientação expressa do proprietário em 07/12/2026 para concluir as
atualizações do sistema oficial, preservar a preparação e as provas já feitas
para o Radar Intelligence e integrar o conjunto validado à `main`.

## Escopo autorizado e limite desta entrega

O fechamento cobre dependências, runtime, Actions, ferramentas dos agentes,
compatibilidade, testes e documentação já preparados. O proprietário esclareceu
que as possibilidades de futuras etapas — aprofundamento dos testes, organização
dos dados e análises, esboço de interface e versionamento em massa — são
**pensamentos preliminares, sem plano formal ou fila de execução aprovada**.
Esta manutenção termina com sua integração e verificação; nenhuma dessas
possibilidades deve ser iniciada automaticamente para considerar o fechamento
completo.

## Composição conferida

| PR | Papel e situação neste checkpoint |
| --- | --- |
| [#593](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/593) | Correção Glob/ExcelJS já integrada em `272ffbbd3db302ac608dad960bb6b63b5c8191ab`; preservada |
| [#594](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/594) | Setup-node 7.2.0 e contratos, 30/30 workflows favoráveis no HEAD `35d9f66b`; integrado em `f0688f16e17ac508d451b82012dc9631be5aa4f6` |
| [#595](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/595) | Runtime, pacotes, MCPs e provas; 30/30 workflows favoráveis em `c146b807`; este complemento acrescenta MSW 3.0.10 e incorpora a main com #594 para validar a composição |
| [#596](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/596) | Preparação analítica isolada, catálogo e comparação sintética de reuso, fontes e visão já documentadas; deverá ser reconciliado e direcionado à main após #595 |

Os PRs Dependabot #590 (Puppeteer), #591 (Lighthouse) e #592 (setup-node)
estão cobertos pelo conjunto consolidado; não é necessário integrar novamente
seus lockfiles antigos. O #587 é uma contribuição operacional independente com
duas migrations SQL. Quatro de seus documentos já foram preservados no #596,
com proveniência por blob; isso não equivale a integrar ou aplicar suas migrations.
A referência do proprietário a quatro PRs não autoriza inferir esse novo escopo.

## Reconfirmação das versões e último delta

A [revisão de dependências](dependency-review.md) confrontou os 26 pacotes
diretos, runtimes, dois MCPs, seis Actions e quatro bibliotecas analíticas com
suas fontes oficiais. O [recorte estruturado](registry-review.json) preserva
URLs e o instante das consultas, concluídas em **07/12/2026, 22h48 de Brasília**.
As versões disponíveis podem mudar depois desse corte.

O MSW **3.0.10** foi publicado no npm às **22h17 de Brasília**, depois da
preparação inicial. A [release oficial](msw-official-release.json) corrige
navegação e links `_blank` no worker de navegador. Engines e dependências são
iguais às da 3.0.9; o RADAR o usa nos testes de falha remota via `msw/node`.
Mesmo sem defeito demonstrado nesse caminho, o patch foi incluído para fechar a
atualização corrente. Manifesto e lock foram atualizados por npm real;
nenhuma resolução transitiva adicional mudou.

Node **24.23.0**, npm **11.21.3** e `@types/node` **24.19.4** são as últimas
versões das linhas adotadas. Node 26 e npm 12 não são patches dessas linhas;
o piloto npm 12 permanece uma prova exploratória. O perfil Python do #596
conserva DuckDB **2.0.1**, openpyxl **3.1.5**, XlsxWriter **3.3.5** e PyMuPDF
**2.2**, com lock e ambiente isolados. Não foi necessário acrescentar novas
ferramentas para encerrar o escopo solicitado.

## Validação do complemento

A instalação limpa e os testes usam Node 24.23.0/npm 11.21.3 explícitos.
O primeiro teste focal detectou a versão antiga no inventário canônico
`TECHNOLOGY_CAPABILITIES_TRACKER.md`; manifesto e lock já estavam coerentes.
Foi atualizado somente o registro do MSW, mantendo a asserção estrita.
A [evidência anterior à reconciliação](msw-before-tracker-reconciliation.json)
preserva a instalação e o resultado 37/38; a [verificação final](msw-final-local.json)
conserva os resultados posteriores e os hashes do manifesto/lock.

O conjunto focal passou em **38/38 testes**, cobrindo MSW, contratos de
ferramentas, pins dos workflows de Production e referências de workflows.
A conferência de 40 workflows/367 referências passou; `npm audit` reportou
**zero vulnerabilidades** e `npm audit signatures` retornou listas vazias
de assinaturas inválidas e ausentes. A auditoria npm e a verificação de
assinaturas são registradas no mesmo artefato. Os resultados completos estão
nos logs versionados ao lado dos JSONs. O CI automático do novo HEAD do #595
deve ser concluído antes de integrar: os 30/30 anteriores não são atribuídos
retroativamente ao patch novo.

## Correção necessária no CI antes da integração

A rodada do HEAD `dae1d38d` encontrou uma colisão de porta ao iniciar a segunda
pilha do teste de backup. A [correção delimitada de reserva de portas](backup-port-correction.md)
completa a proteção dos dois jobs, preserva a falha e suas limitações causais,
e acrescenta diagnóstico de ocupação em caso de recorrência. Nenhum gate foi
relaxado. O novo HEAD recebe validação própria antes da integração.

## Encerramento e continuidade

Integrar os PRs em sequência, preservando ancestralidade, e conferir publicação
e smoke correspondentes antes de avançar ao próximo merge de runtime/workflows.
Atualizar o estado mutável e o registro remoto de fechamento com os SHAs e os
resultados efetivamente observados. A conclusão desta manutenção não depende
de desenvolver o Radar Intelligence além da preparação já realizada.
