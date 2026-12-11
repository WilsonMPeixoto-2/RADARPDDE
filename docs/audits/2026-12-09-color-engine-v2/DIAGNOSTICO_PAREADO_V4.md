# Diagnóstico de desempenho do RADAR PDDE V4

**11 de dezembro de 2026.** Aplicação `551fdef903e5e0617cc1b81987d6b9fe92771227`. O diff desde a candidata aprovada `223d871` compreende o teste de aparência e dois documentos. A autorização desta rodada cobre a branch temporária de diagnóstico e a execução no GitHub Actions.

## Inicialização da aplicação

O mesmo runner realizou oito navegações frias, quatro com a V4 e quatro com a funcionalidade desligada. A ordem alternou a cada par. O teste criou uma única distribuição otimizada do Preview. Em uma cópia local, removeu cinco scripts, uma folha de estilos e a chamada que instala a aparência. Conservou o carregador da demonstração, o restante da aplicação, a configuração de Preview e o repositório de dados local. O teste verificou o estado do motor no navegador e conferiu pelo relatório de rede quais recursos entraram em cada navegação. As oito escolas fictícias e o restante do estado operacional produziram o mesmo SHA-256 nos dois lados.

Node 24.23.0, Chromium 159.0.8154.6 e Lighthouse 13.7.0. Perfil desktop do projeto, fontes externas bloqueadas, aceleração de GPU desabilitada. Cada comparação mede a funcionalidade cromática completa entregue pelo Preview, incluindo transferência, compilação, instalação e trabalho subsequente do navegador.

| Métrica | Controle, mediana | V4, mediana | V4 menos controle, mediana das diferenças dentro dos pares |
| --- | ---: | ---: | ---: |
| Desempenho | 67/100 | 63,5/100 | −4,5 pontos |
| Primeiro conteúdo visível | 477 ms | 493 ms | +17 ms |
| Maior elemento visível | 3,478 s | 3,531 s | +55 ms |
| Speed Index | 2,104 s | 2,111 s | +0,5 ms |
| Bloqueio total | 249 ms | 308 ms | +74 ms |
| Deslocamento de layout (CLS) | 0,0524 | 0,0516 | −0,0010 |

| Par | Ordem | Nota controle / V4 | Bloqueio controle / V4 | Diferença de bloqueio |
| --- | --- | ---: | ---: | ---: |
| 1 | Controle → V4 | 68 / 53 | 236 / 504 ms | +268 ms |
| 2 | V4 → controle | 66 / 65 | 262 / 294 ms | +32 ms |
| 3 | Controle → V4 | 63 / 63 | 313 / 311 ms | −3 ms |
| 4 | V4 → controle | 72 / 64 | 190 / 306 ms | +116 ms |

O piso de desempenho é 75, e os limites de bloqueio e de maior elemento visível são 250 ms e 3,5 s. A V4 ultrapassou 250 ms nos quatro pares. O controle também reprovou em desempenho nos quatro. O índice de velocidade de CPU que o Lighthouse registra variou de 970 a 1.759 e foi inferior nas quatro navegações com a V4. A amplitude observada e os quatro pares limitam a precisão da estimativa. As auditorias históricas de 80 e 66 executaram o build convencional com o motor desligado.

## O que os relatórios associaram a tarefas longas

No carregamento com V4, `src/integration/radar-color-v3-stable.js` apareceu entre as quatro tarefas mais longas em **4 de 4** navegações. A maior tarefa atribuída a esse arquivo em cada navegação durou **239, 130, 176 e 91 ms**. O nome V3 identifica a camada de estilos que a V4 reutiliza. A atribuição do Lighthouse identifica o arquivo associado ao trabalho da thread principal.

No controle, `src/integration/task-10-11-pendency-actions.js` esteve entre as quatro tarefas mais longas nas quatro navegações, com máximas de 159, 148, 214 e 122 ms. Em ambos os cenários, o Lighthouse estimou **342 KiB** de JavaScript de `app.js` sem uso na abertura e **52 KiB** de `task-9-pendencias-page.js`. São candidatos para investigar carregamento por tela. Essas estimativas de bytes não quantificam milissegundos nem demonstram que um recurso seja dispensável.

## Resposta das paletas e da temperatura

O Playwright selecionou Orquídea, Roxo profundo e Original RADAR, em duas sequências por composição. Em seguida, arrastou o controle de temperatura três vezes por composição. O teste verificou a atualização ainda durante o arrasto. O tempo do clique até o próximo quadro apresentado vem da API Event Timing do Chromium. O tempo até o evento da aplicação mede quando o RADAR informou ter aplicado as preferências. Para o arrasto, os intervalos entre callbacks de animação indicam a cadência observada.

Na primeira rodada, com gravação de imagens, foram 18 cliques e nove arrastos. O evento da aplicação chegou em mediana de 8,9 ms. O prazo do clique até a apresentação foi de 680 ms em mediana, entre 424 e 928 ms. A mediana das nove medianas de intervalo de animação durante os arrastos foi de 217 ms, com pico de 400 ms. O rastreamento contou 353 imagens. A cota do GitHub impediu a publicação e a inspeção visual dessa sequência.

### Repetição com e sem rastreamento

Um segundo runner executou 18 cliques e nove arrastos com o rastreamento detalhado desligado e repetiu a sequência com rastreamento sem imagens. Em ambos os modos, os observadores de eventos e de animação e os contadores de desempenho estavam ativos. Os dois modos desta repetição usaram o mesmo navegador e páginas com armazenamento novo. A mediana em repouso foi de 16,7 ms nos dois modos.

| Medição | Primeiro runner, com imagens | Segundo runner, sem trace | Segundo runner, trace sem imagens |
| --- | ---: | ---: | ---: |
| Clique até o evento da aplicação, mediana | 8,9 ms | 4,9 ms | 5,3 ms |
| Clique até o próximo quadro apresentado, mediana | 680 ms | 544 ms | 576 ms |
| Menor e maior tempo de apresentação dos 18 cliques | 424–928 ms | 304–1.120 ms | 328–808 ms |
| Mediana dos intervalos típicos dos nove arrastos¹ | 217 ms | 183 ms | 183 ms |
| Maior intervalo de animação registrado em um arrasto | 400 ms | 633 ms | 333 ms |

¹ Para cada arrasto, calculou-se a mediana dos intervalos entre callbacks de animação que intersectaram o gesto. A tabela apresenta a mediana dessas nove medianas. Os intervalos são indicadores da cadência do navegador. O primeiro e o segundo runner são máquinas distintas, o que impede atribuir toda a diferença entre eles à gravação das imagens.

### Tempo acumulado nos contadores do Chromium

Valores em segundos, somados nas três composições, com o rastreamento detalhado desligado. As janelas de medição incluem a interação e a automação do navegador. As categorias de tempo podem se sobrepor.

| Janela | Recálculo de estilos | Scripts | Layout |
| --- | ---: | ---: | ---: |
| 18 trocas de paleta | 1,209 s | 0,066 s | 0,009 s |
| Nove arrastos de temperatura | 10,329 s | 0,481 s | 0,135 s |

O Chromium registrou 501 recálculos de estilos ao longo dos nove arrastos sem trace. A repetição com trace sem imagens registrou 8,929 s de recálculo nesses gestos. No código, a camada cromática publica variáveis de cor em uma regra em `:root` por meio de `paletteStyle.cssText`. Isso torna o alcance dessa atualização uma hipótese específica para a próxima otimização. Os contadores não identificam quanto do recálculo pertence a cada seletor, nem explicam toda a latência entre clique e apresentação.

## Decisão técnica

A queda histórica para 66 continua sendo do RADAR convencional. A medição controlada encontrou um custo adicional de inicialização com o motor ativo e reproduziu a demora dos controles de aparência, inclusive sem gravar imagens. A homologação de fluidez no desktop continua pendente. A direção visual aprovada permanece a referência para uma futura correção.

Prioridade técnica: reduzir o trabalho de recálculo durante os gestos e medir separadamente a preparação inicial das folhas pela camada cromática. Repetir o teste com as mesmas cores, composições, geometria e dados após uma correção. Uma comparação no aparelho do usuário é necessária para quantificar a experiência no celular. A sequência visual das possíveis piscadas também segue sem verificação.

A aplicação, o Preview aprovado, os limites oficiais de desempenho e a produção não foram modificados por este trabalho. A branch temporária contém a instrumentação e o registro das medições. As etapas de diagnóstico foram concluídas nas duas execuções. O envio dos arquivos brutos falhou nas duas por cota de armazenamento do GitHub. Os números, a atribuição por recurso e as amostras por gesto registradas nos logs foram preservados no arquivo estruturado ao lado deste relatório.

[Execução com Lighthouse e gestos](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48801393698/job/150040072759) · [Repetição dos gestos](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48802606925/job/150044365183) · [Medições extraídas dos logs](MEDICOES_PAREADAS_V4.json) · [Auditoria convencional de 80](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48683786897) · [Auditoria convencional de 66](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48776713869)


## Retomada e resultados da correção — 11/12/2026

Retomada autorizada nesta conversa (“VERIFique onde o outro agente parou e continue”). A referência de aparência permanece `551fdef903e5e0617cc1b81987d6b9fe92771227` (runtime aceito de `223d8712`); a correção independente de fluidez é `a7c25600a9fd5ac3e1face42ea003c3a324de5a5` em `fix/v4-fluidez-20261211`. Production permanece restaurada em `7941e9da`; main está em `fdfcd4ce`. Não há autorização nova de merge/Production; não reativar #600. Não alterar composições, tons, geometria, dados ou regras de negócio.

### Resultados recuperados por SHA e job

A execução [48839920422](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48839920422) comparou o mesmo conjunto fictício (SHA-256 idêntico nos dois braços), Chromium 159.0.8154.6. A correção prepara as tabelas de acento no build, adia a primeira vinculação quando a aparência é original, atualiza somente propriedades que mudam e suprime transições enquanto o painel modal recebe os gestos.

| Métrica | V4 de referência | Correção de fluidez |
| --- | ---: | ---: |
| Clique até apresentação, mediana de 18 | 500 ms | 288 ms |
| Clique até evento de aplicação, mediana | 6,2 ms | 3,1 ms |
| Pior latência de clique | 1.000 ms | 392 ms |
| Mediana dos intervalos típicos dos 9 arrastos | 183,2 ms | 158,35 ms |
| Pior intervalo de arrasto | 466,6 ms | 250 ms |
| Recálculo de estilos nos cliques, acumulado | 1.307 ms | 241 ms |
| Recálculo de estilos nos arrastos, acumulado | 9.276 ms | 6.952 ms |
| Recálculos nos arrastos | 543 | 283 |
| Lighthouse, TBT mediano de 4 navegações | 114,45 ms | 55,09 ms |
| Lighthouse, LCP mediano | 3.435,05 ms | 3.473,78 ms |
| Lighthouse, desempenho mediano | 77 | 77 |

Os cliques melhoraram 42,4% nesta execução; o recálculo acumulado nos cliques caiu 81,6%. O arrasto ainda não está fluido; a redução da mediana típica foi 13,6%, e o LCP não melhorou. A comparação de gestos executou os braços em sequência, não em ordem alternada. O runner usa Chromium sem GPU, e a execução não mede o aparelho do proprietário. O job Lighthouse é um coletor de medições, não equivale à aprovação de todos os limites oficiais (uma amostra da correção teve LCP 3.545 ms e nota 71 em outra). [Gestos](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48839920422/job/150176770400) · [Lighthouse pareado](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48839920422/job/150176769898).

[Job funcional](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48839920422/job/150176770434): 1.666/1.666 unitários, 8/8 integrações e 17/17 E2E focais aprovados. O job visual inicial reprovou a igualdade exata de pixels. O [diagnóstico A/A e B/B](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48852458775/job/150221275369) de `88fc4d83b7b0ed3bd12039836bb776ff0e9e6d1b` demonstrou **zero diferenças de estilos computados ou geometria nas 40 comparações** (10 estados/tamanhos × 4 comparações; 850–859 registros visuais por página). Entretanto 9/20 comparações A/B divergiram em pixels, até 49 pixels por comparação (máxima diferença de canal 11/255). Quatro comparações de controle A/A também divergiram; B/B foi estável nas dez. Há discrepâncias A/B mesmo em alguns estados com A/A e B/B estáveis. Portanto, a instabilidade de rasterização da referência é comprovada, mas não explica necessariamente todas as diferenças A/B. Paridade estrita permanece reprovada, sem alteração de critérios.

### Continuidade executada nesta rodada

Mantidos os SHAs da aplicação, correção e ensaio sequencial. Acrescentado apenas um ensaio complementar com quatro contextos de navegador novos por estado (A1/A2, B1/B2), preferências sintéticas previamente persistidas no mesmo formato do painel e confirmação explícita de sua restauração. Isso separa a renderização inicial do histórico de mudanças/transições. Captura de estilos, geometria e raster mantém igualdade exata; quando pixels divergem, registra os elementos e caixas nas coordenadas para orientar a causa. A/As e B/Bs continuam controles obrigatórios. Não há máscara de pixels, tolerância ou reclassificação do teste anterior. O workflow usa checkouts fixos e loopback, com rede externa bloqueada no Chromium e resultados nos logs (a cota de artefatos impede upload). Nenhum novo build ou deploy institucional. A clonagem no executor desta sessão também falhou por DNS; gravação remota pelo conector.

[Instrumento frio](../../../scripts/diagnostico-paridade-v4-fria.mjs) · [workflow dedicado](../../../.github/workflows/diagnostico-paridade-v4-fria.yml). Resultado ainda não disponível no instante deste registro. Próximo passo: comparar a nova prova com o ensaio sequencial, identificar se a divergência está vinculada à rasterização pós-interação, e só então decidir sobre integração em Preview e otimização adicional do arrasto. Não promover a candidata com base apenas nos resultados funcionais.
