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
