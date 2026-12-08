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
| [#595](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/595) | Runtime, pacotes, MCPs e correção do CI; **30/30 workflows favoráveis em `c4619b69`**; integrado em `0b7c2e766defe3a9773fc51a0e1d2ef36faa7eba`, com árvore idêntica à candidata |
| [#596](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/596) | Entrega de fechamento: preparação analítica, catálogo, reuso, fontes, visão e esta reconciliação; o PR registra seu SHA de integração e os checks próprios |

Os PRs Dependabot #590 (Puppeteer), #591 (Lighthouse) e #592 (setup-node)
estão cobertos pelo conjunto consolidado e foram encerrados sem merge de suas
branches: #592 após #594; #590/#591 após #595. Seus lockfiles antigos não foram
reaplicados. O #587 é uma contribuição operacional independente com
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
nos logs versionados ao lado dos JSONs. O CI do novo HEAD do #595 foi concluído em **30/30 workflows com success**
antes da integração. O [snapshot final do c4619b69](pr595-c4619b69-final.json)
preserva os runs e seus URLs; os 30/30 anteriores continuam associados aos
seus SHAs, sem atribuição retroativa.

## Correção necessária no CI antes da integração

A rodada do HEAD `dae1d38d` encontrou uma colisão de porta ao iniciar a segunda
pilha do teste de backup. A [correção delimitada de reserva de portas](backup-port-correction.md)
completa a proteção dos dois jobs, preserva a falha e suas limitações causais,
e acrescenta diagnóstico de ocupação em caso de recorrência. Nenhum gate foi
relaxado. O novo HEAD `c4619b69` passou na validação própria antes da integração.
O [snapshot final da rodada anterior](pr595-dae1d38d-final.json) preserva
28 workflows aprovados, a homologação reprovada pelo backup e um E2E
cancelado quando o candidato foi substituído. O volume operacional passou
nessa rodada; a falha e o cancelamento não foram apagados.

No candidato corrigido `c4619b69`, os [dois ensaios reais de backup](c461-backup-proof.json)
registraram a reserva efetiva das duas faixas, inicialização da segunda pilha,
restauração e equivalência. O [JUnit do Validate](c461-unit-tests-summary.json)
confirma **1.621 testes unitários, zero falhas, erros ou skips**, com digest do
artefato conferido. Os demais workflows foram posteriormente concluídos: o snapshot final do
mesmo SHA registra 30 success, 53 check runs success e cinco skips previstos
para caminhos de Production/Preview. Skips não são contados como testes
executados. O comparativo de custo conserva seu alcance diagnóstico; não se
declara ganho global de desempenho.

## Provas de integração e composição

O [snapshot pós-merge do #594](post594-final.json), observado em
**07/12/2026 às 23h00 de Brasília**, registra **11/11 workflows Actions com
success**, Vercel com success e o manifesto público em `f0688f16`. O smoke de
Excel confirmou os assets no mesmo commit. A lista de checks externos não é
inteiramente verde: a integração Supabase conserva a divergência de histórico
já existente antes da manutenção.

O [checkpoint de publicação do #595](post595-publication.json) confirma o
manifesto público em **`0b7c2e766defe3a9773fc51a0e1d2ef36faa7eba`**,
Production/Supabase Production, às **23h25 de Brasília**, e todos os passos
do smoke Excel aprovados nesse commit. No corte, 10/11 workflows de push
estavam aprovados, sem falha de Actions; readiness ainda estava em execução.
A integração externa Supabase repetiu o mesmo alerta histórico de migrations.
O resultado terminal dos checks posteriores fica no registro de fechamento
dos PRs, sem atribuir conclusão antecipada a um job em andamento.

A [comparação dos checks Supabase](supabase-check-recurrence.json) confirma a
mesma mensagem em `272ffbbd` (#593) e `f0688f16` (#594):
`Remote migration versions not found in local migrations directory`.
Os checks não expõem as versões ausentes. O fechamento histórico do #593
registrou 72 versões remotas e 69 na main, incluindo as duas migrations do
#587 e `20261205013707_pdde_financial_memory`; esse número e esses nomes são
proveniência histórica, sem nova consulta administrativa ao banco nesta etapa.
A atualização não altera migrations. A pendência não foi corrigida por
adicionar arquivos presumidos, relaxar a verificação ou reparar o histórico.

A [revisão do alcance do #587](pr587-scope-review.md) registra as diferenças
que permanecem fora desta manutenção. Seu CI antigo contém ainda um contrato
local de 69/71 migrations por reconciliar, além de falhas de base que a main
já corrigiu. Isso não transforma a contribuição operacional em requisito para
instalar os pacotes e ferramentas desta entrega.

A [preservação da preparação](foundation-preservation.json) confirma os
**15 hashes de artefatos**, as ferramentas sem alteração frente a `38c2906a`,
o catálogo atual com **18 fontes** e os destinos dos links novos. A
[revisão final do último patch](msw-final-review.md) confirma que MSW é a única
mudança adicional no manifesto/lock e que os 55 pins de Node e setup-node
permanecem coerentes. A [revisão do escopo documental](scope-final-review.md)
confirma a retirada de próximas frentes implícitas, preservando a visão e o
uso analítico sob demanda.

## Encerramento e continuidade

O #594 e o #595 foram integrados em sequência com ancestralidade preservada.
O #596 conclui a entrega da preparação já executada e desta documentação.
O estado remoto do próprio PR registra seu merge e a confirmação posterior
do commit publicado, evitando uma referência circular ao SHA deste documento.

A árvore de runtime, workflows, testes, aplicação, Supabase e lock do #596 é
idêntica à candidata `c4619b69` integrada pelo #595; as ferramentas analíticas
conservam os bytes já testados em `38c2906a`. A verificação do fechamento usa
essas identidades, os checks automáticos de seu SHA e o catálogo atual. Segue
[TEST_GOVERNANCE §5](../../reference/TEST_GOVERNANCE.md#5-quantidade-de-testes):
não solicitar outra rodada funcional/CRUD para uma reconciliação documental
sem mudança do código coberto. Se a mudança de base disparar checks adicionais,
seus resultados devem ser considerados; nenhum filtro é alterado para pular
um gate e nenhum skip é chamado de sucesso executado. A [revisão desse
critério](pr596-proportional-gates.md) cita os contratos e filtros vigentes.

**O escopo de atualização e preparação está encerrado nesta entrega.**
As possibilidades futuras foram preservadas na visão e na ADR, sem plano
formal, fila aprovada ou compromisso de começar novas frentes agora.
