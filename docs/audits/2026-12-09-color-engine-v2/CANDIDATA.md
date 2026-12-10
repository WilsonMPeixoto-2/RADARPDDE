# Candidata experimental do motor de cores V2 — 09/12/2026

A árvore de referência é Production restaurada (7941e9da), via #602 e #605. O proprietário rejeitou distinção A/B imperceptível e amarelamento de Acolhedor. As âncoras atuais são propostas de Preview, não escolha estética final: Original, Lavanda, Ametista, Roxo profundo, Índigo e Orquídea. Original + Neutro não escreve declarações CSS; a camada preserva o valor original, prioridade, gradientes e alfa, sem importar human-ux-product-revision.css. Temperatura opera em superfícies inventariadas; o aquecimento aponta para subtom rosado/violáceo (h=338), não amarelo. Cores desconhecidas permanecem. Ajustes semânticos limitados à família e aos pares de referência; não constituem certificação WCAG do site inteiro.

Núcleo e camada: commit 7b54748c, 9 testes focais Node executados localmente (8 matemáticos + 1 CSSOM simulado). RED demonstrou falhas de distinção entre temperaturas, fidelidade da amostra e hierarquia das superfícies; GREEN aprovado. Conteúdo transferido e conferido por comprimento/checksum. Execução Chromium local bloqueada por ERR_BLOCKED_BY_ADMINISTRATOR; clone remoto indisponível no contêiner (DNS). Não alegar validação visual local ou suíte integral.

Este commit prepara a integração de Preview: reutiliza painel do #600, adiciona apenas o acesso de aparência ao lado do tema existente, sem mover seus comandos, e preferências opcionais de leitura/densidade. A transformação atua sobre declarações nas folhas CSS originais permitidas, não sobre geometria ou regras de negócio. Estilos inline e cores fora do inventário não são totalmente cobertos nesta fase. O build da branch é fail-closed para Preview local: retira escolas, controladores e inventário legados do app.js publicado, anonimiza perfis locais, usa fixture fictícia existente do #600 e injeta somente no artefato de Preview. Fonte app.js, index.html, CSS de base, banco, permissões, configurações Production e workflows existentes preservados. Nenhuma ativação em Production; remover/reavaliar scaffolding de Preview antes de eventual integração futura.

Gate real: novo teste Playwright usa o artefato público construído, captura variantes, checa gradientes/ícones, geometria e restauração, navegação e isolamento. Ainda não executado neste checkpoint. Requer inspeção do Preview, cobertura das demais telas/perfis/modo escuro/mobile, confirmação humana da direção e revalidação do SHA antes de qualquer liberação. PR #605 continua sendo autoridade da governança; não fundir #600/#601.

## Retomada após primeira CI — 09/12/2026

SHA `6a50ce256ec39fdd8573b8a42e1872697a3a23b3`: seis workflows concluídos com falhas. Readiness (48429020518, job 148750267586) e build Vercel dpl_9fWKGftfKW2QU6fJgjc2PjEtjAnf: dois testes de contrato exigem deploy automático exclusivamente de main; a exceção introduzida em vercel.json contrariava a regra existente. Restaurado integralmente o vercel.json de 7941e9da. Não modificar os testes de contrato nem os gates de segurança. Usar solicitação explícita de deploy manual de Preview com o SHA candidato, sem alterar configurações do projeto. E2E (48429020441, job 148750266963): geometria inicial de itens do menu com 42px e posterior com 44px; no retry, timeout total de 30s na ação de restauração. A leitura prematura de RadarProductExtensionsReady podia obter undefined e os CSS legados contêm regras concorrentes de 42/44px. Hipótese de corrida de inicialização, ainda não confirmada em GREEN. Ajustar fixture para aguardar promessa, folhas dinâmicas, fontes e modo expressivo; manter igualdade geométrica estrita e ampliar orçamento total da jornada composta para 90s (mesmo orçamento da suíte visual), com 10s por ação. Reforçar verificação do fechamento e restauração do overflow, geometria em ambas as variantes e identificação das escolas fictícias. Não mudar o layout para fazer o teste passar. Validar novo SHA em CI/navegador antes de declarar correção.

Cota de armazenamento de artefatos esgotada (mensagem explícita de upload-artifact) afetou os seis workflows, inclusive Lighthouse, Excel e retificação. Não desabilitar uploads, reduzir testes ou apagar evidências históricas nesta frente. Limite externo continua pendente. A produção foi conferida em 7941e9da, READY, sem alterações. Ainda não há aceite humano nem certificação de cobertura cromática integral; o Preview é experimental.

### Deploy manual experimental

A solicitação explícita de Preview dpl_Gonig6xVucx2xwsrtSeKPTq9ehRp, SHA `64f65148333916e58694d9bba29162e6daaa9a32`, foi cancelada pelo Ignored Build Step, conforme log da Vercel. A exceção temporária fica apenas em ignoreCommand: exige ref exato `feat/color-engine-v2-preview-20261209` e ambiente preview. O mapa git.deploymentEnabled segue literalmente {"*":false,"main":true}; nenhum deploy automático adicional. Teste local POSIX sh: RED da regra anterior (Preview autorizado retornava 0); GREEN 7/7 combinações, incluindo branch experimental em production/development/ambiente ausente (retorna 0, bloqueia), dependabot e branch estranha (bloqueia), main (comportamento anterior). O build ainda exige isolamento local e o gate de testes unitários continua integral. Não promover esse Preview. A exceção temporária deve ser removida quando encerrar a avaliação. Sem configuração do projeto alterada.

## Feedback do proprietário e continuidade — 10/12/2026

A V2 `8a89db45b5ad75a936300bdd12287aa0fcef0d3e` foi avaliada pelo proprietário: preservar as seis tonalidades e as transições; revisar a temperatura e o acesso ao painel. [Handoff ilustrado V3 para Codex](HANDOFF_V3_CODEX.md) é a proposta corrente desta frente visual. O Preview V2 é a referência imutável. Em CI, 1.657 unitários e 8 integração passaram; E2E: 297 passaram, 1 flaky (geometria), 101 skipped; cota de artefatos esgotada. Não confundir aceite parcial visual, êxito no retry, build READY ou salvamento de plano com aprovação final. Nenhuma alteração de runtime nesta passagem.

## Primeira implementação V3 — 10/12/2026

A solicitação de iniciar a implementação neste chat usa o [handoff ilustrado](HANDOFF_V3_CODEX.md) e a [especificação tecnológica](ESPECIFICACAO_TECNOLOGICA_V3.md). A candidata `feat/color-engine-v3-preview-20261210` deriva de `bdbe1e97`, cujo código de aplicação coincide com a V2 avaliada em `8a89db45`. O build aceita a branch experimental exata no alvo Preview local, com o Supabase desabilitado e a fixture fictícia. A validação desta etapa ocorreu na nuvem, com o artefato local.

- **Temperatura.** A barra nativa vai de −100 a +100. Preferências V2 Frio, Neutro e Acolhedor são lidas como −100, 0 e +100 no mesmo armazenamento do navegador. O centro reproduz as seis famílias. Os extremos reutilizam o cálculo V2 e os estados intermediários usam o menor caminho de matiz em OKLCH, com mistura dos eixos de OKLab perto dos neutros. A restauração da temperatura preserva a tonalidade e o tema. A restauração geral mantém a escolha de modo claro ou escuro.
- **Aplicação.** O arraste agrupa alterações por quadro e grava no fim da interação. Variáveis CSS de canais sRGB evitam reescrever cada declaração durante o arraste. O caminho de compatibilidade usa o mesmo cálculo com valores literais. Voltando ao centro, as declarações voltam aos valores V2. Gradientes, alfa, prioridade CSS e papéis semânticos são preservados nos casos verificados.
- **Cabeçalho.** O texto Aparência acompanha o ícone na posição do acionador V2, junto ao tema. A 640 px os controles podem ocupar outra linha, mantendo a ordem. A 1.280 px o ícone fica acima do rótulo para abrir espaço para os vizinhos. A restrição de espaço da V2 nas larguras de 901 e 1.024 px continua observável. Na Carteira, o painel acompanha o modo escuro. O Painel do Controlador conserva as superfícies claras da camada expressiva da V2.

### Provas nesta etapa

- RED dos testes de migração e valores intermediários na V2. No teste geométrico original, quatro de cinco execuções partiram de itens com 42 px e chegaram a 44 px. O CSS aplicado mantém mínimo de 42 px. O SVG da camada expressiva chega a 30 px, que somam 44 px com padding e borda. A espera agora acompanha as animações finitas dos componentes medidos. A asserção continua exigindo igualdade exata.
- Comparação em Chromium 156, com as mesmas fontes locais de fallback e a mesma fixture. As 24 combinações de seis tonalidades, dois modos e dois viewports (1.440 × 900 e 390 × 844) coincidiram nas cores computadas e caixas verificadas do Dashboard e menu. A geometria do cabeçalho foi medida à parte.
- Seis comparações adicionais entre saída com variáveis CSS e saída literal sRGB no Dashboard claro e na Carteira escura, em −65, 0 e +65. Coincidiram fundos, gradientes, bordas, sombras e texto nos elementos amostrados. A jornada Playwright cobre teclado, toque, Escape, foco, persistência após recarga e restaurações.
- `npm run test:readiness` passou com 1.661 testes unitários e 8 de integração. A suíte focada de aparência no Chromium da máquina passou três vezes em desktop e mobile, com 9 execuções aprovadas e os 3 pulos previstos do teste de geometria exclusivo de desktop. A homologação integral dos navegadores fica para a etapa de publicação do Preview.
- Capturas da candidata com a barra em posições intermediárias e a fixture fictícia. [Dashboard claro, +65](imagens-v3/captura-v3-painel-claro.png) · [Carteira escura, −65](imagens-v3/captura-v3-carteira-escura.png)
- O teste do guard recusou um build da branch com destino Production. Permanece habilitado o deploy automático Git somente de `main`, conforme a política existente.
- A inspeção local mede execução até a leitura de estilo no Chromium de nuvem. Nas trocas de extremo, p50/p95 foram 46/65 ms na V2 e 23/30 ms na V3, 25 amostras por versão. No arraste simulado na V3, com dois eventos por quadro, p50/p95 ficaram em 158/301 ms (40 amostras, incluindo espera por quadro). O último valor aplicado e gravado foi +84. A meta de fluidez fica aberta para medição e refinamento adicionais em dispositivo de referência.

### Experimentos de gamut e de paleta

Color.js 0.7.1 (MIT, auditoria npm sem vulnerabilidades reportadas) foi usado fora das dependências do RADAR. A volta de OKLCH para sRGB preservou os bytes dos 185 hex de referência e a maior divergência de conversão em relação ao oráculo foi 3,8 × 10⁻⁸ em Delta E OK. Para o ensaio de mapeamento, cada amostra gerou três vetores OKLCH: original, C × 1,45 + 0,025, e L × 0,8 com C × 1,3 e h + 36°. Foram acrescentados os 40 cruzamentos de L em 0,01/0,10/0,55/0,95/0,99, C = 0,37 e h em 0/28/84/150/255/293/338/359. Do total de 595 vetores, 178 ficaram fora do gamut sRGB.

| Mapeamento comparado | Delta E OK médio | Mudança média de L | Mudança média de h |
| --- | ---: | ---: | ---: |
| Redução de cromaticidade V2 | 0,1091 | 0,00088 | 0,36° |
| Local MINDE de Color.js | 0,1031 | 0,00854 | 4,87° |
| EdgeSeeker com clipping residual | 0,1091 | 0,00088 | 0,35° |
| Ray Trace de Color.js | 0,1090 | 0,00088 | 0,37° |
| Clipping RGB, como controle | 0,0953 | 0,04999 | 9,04° |

Os resultados foram calculados após quantização comum de oito bits. A mudança de matiz exclui saídas de C menor que 0,015. A aproximação [EdgeSeeker](https://github.com/color-js/apps/tree/0098c11eaa379b477109cf25ac06ec845e38b41b/gamut-mapping/methods/edge-seeker) usou 400 fatias sobre sRGB, mais clipping residual. A redução V2 permanece na candidata pela preservação de luminosidade e matiz frente aos vetores comparados. APCA, P3 e sintaxe de cor relativa continuam experimentos previstos para outra etapa.

Na triagem numérica dos três hex sugeridos, a saída de Violeta imperial repetiu `#5727b0` e a de Roxo malva repetiu `#955e91` no papel de acento. Lilás azulado, proposto como `#7771cf`, saiu `#755bfb` nesse papel para atingir contraste com texto branco. As três propostas continuam fora do seletor enquanto aguardam amostras renderizadas comparáveis e avaliação estética.

## Continuação V3 — fluidez, legibilidade e comparação das nuances

A continuação solicitada neste chat parte de `8380620a` na mesma branch experimental. A barra agora junta o primeiro grupo de eventos em uma única atualização antes da primeira oportunidade de pintura. Durante o arraste, os eventos seguintes compartilham o quadro agendado. Ao soltar ou fechar o painel, o valor pendente é aplicado e gravado. Ao sair da página, a preferência é gravada sem forçar pintura.

### Medições e prova funcional

- No Chromium 156 da nuvem, o ensaio de 19 amostras úteis em 1.440 × 900 disparou dois eventos por iteração e mediu até a leitura da cor computada. Na primeira comparação, mediana e p95 caíram de 168/274 ms para 32/40 ms. Na repetição com o painel final, caíram de 196/383 ms para 47/68 ms. A espera mediana até iniciar a aplicação passou de 165 ms para menos de 1 ms e o intervalo mediano entre iterações caiu de 367 ms para 167 ms nessa repetição. A leitura forçada de estilos ainda custou aproximadamente 46 ms na mediana. A prova caracteriza o navegador deste ambiente e deixa aberta a confirmação de 60 Hz em hardware de referência.
- RED/GREEN do primeiro grupo de eventos, aplicação e gravação finais e contraste abaixo de 4,5:1 no rótulo Conferido em Roxo profundo claro. O rótulo ativo e os textos Conferido e Pendente da amostra passaram a combinar as cores existentes em OKLab, com a cor de texto do tema como alternativa. As seis famílias da interface mantêm seus valores. A amostra e as opções selecionadas da comparação de nove tonalidades, no centro, atingiram mínimos de 5,02:1 e 5,68:1, respectivamente.
- `npm run test:readiness` passou com 1.661 testes unitários e 8 de integração. A suíte focada no Chromium passou em 8 execuções, com os 2 pulos mobile previstos para casos desktop. Foram verificadas cor, geometria e restauração exata em 24 casos, combinando Dashboard, Carteira, Competências, Pendências, Inventário e Prontuário com dois modos e dois tamanhos de tela. Os casos de arraste real, toque, teclado e gravação usam o artefato Preview com dados fictícios.
- Na comparação da interpolação direta do navegador em OKLab com o motor atual, 31 das 42 amostras intermediárias variaram na quantização final. O Delta E OK máximo foi 0,00625. O caminho de temperatura continua a usar a mesma transformação sRGB na implementação principal e na alternativa de compatibilidade. Chromium aceitou sintaxe de cor relativa, registro de propriedades e Display P3. O monitor virtual reportou gamut sRGB. A avaliação de P3 físico segue aberta.

### Nuances renderizadas

As capturas usam a mesma fixture, o mesmo viewport e temperatura no centro. A última linha apresenta as três propostas em uma cópia local do artefato. O Lilás azulado e o Roxo malva receberam ajustes de âncora para ganhar legibilidade e distinção. [Dashboard claro](imagens-v3/comparacao-nuances-v3-claro.webp) · [Carteira escura](imagens-v3/comparacao-nuances-v3-escuro.webp)

| Proposta | Âncora em avaliação | Acento no Dashboard claro e vizinho mais próximo | Acento na Carteira escura e vizinho mais próximo |
| --- | --- | --- | --- |
| Lilás azulado | `#636fba` | `#4a4ce2` · Índigo violáceo · ΔE OK 0,075 | `#7b8cfe` · Índigo violáceo · 0,047 |
| Violeta imperial | `#5727b0` | `#4e00ab` · Roxo profundo · 0,066 | `#8066d7` · Roxo profundo · 0,021 |
| Roxo malva | `#965a83` | `#a90089` · Orquídea · 0,066 | `#da6bbb` · Orquídea · 0,052 |

A comparação de um ponto da barra lateral, no recorte a 6 × 310 px, também mostra diferenças mais discretas no modo escuro. Lilás azulado e Roxo malva se distinguem nos acentos nos dois modos. Violeta imperial fica próximo de Roxo profundo na Carteira escura. A distância orienta a revisão visual e as três propostas aguardam avaliação do proprietário.

Na verificação complementar APCA, os rótulos selecionados das propostas (13 px, peso 600) ficaram entre +66,6 e +69,7 no claro e entre −41,1 e −53,5 no escuro. O sinal representa a polaridade da leitura. A conformidade das amostras continua avaliada pela WCAG 2.2. A etapa de homologação integral em outros navegadores e a publicação do Preview externo continuam pendentes.

## Tons em avaliação no Preview

Na continuação pedida neste chat, os três tons passaram a ser selecionáveis em **Aparência → Tons em avaliação**, no Preview isolado. O painel exibe primeiro as seis tonalidades de referência. A seção abre ao reentrar no painel quando uma proposta está selecionada. Escolher uma tonalidade mantém a temperatura e o modo. Restaurar a aparência seleciona Original RADAR, mantém o modo e volta a recolher as propostas na próxima abertura.

O Violeta imperial passou de `#5727b0` para `#4b27b4`. No acento da Carteira escura, a distância perceptual em relação ao Roxo profundo subiu de 0,021 para 0,040 em ΔE OK. As capturas mostram as nove opções na aplicação com a mesma fixture, temperatura zero e viewport de 1.440 × 900. [Dashboard claro](imagens-v3/tons-em-avaliacao-claro.webp) · [Carteira escura](imagens-v3/tons-em-avaliacao-escuro.webp) · [Painel no WebKit](imagens-v3/painel-webkit-escuro.webp)

| Proposta | Âncora | Acento e vizinho mais próximo no Dashboard claro | Acento e vizinho mais próximo na Carteira escura |
| --- | --- | --- | --- |
| Lilás azulado | `#636fba` | `#4a4ce2` · Índigo violáceo · 0,075 | `#7b8cfe` · Índigo violáceo · 0,047 |
| Violeta imperial | `#4b27b4` | `#4300b0` · Índigo violáceo · 0,064 | `#7468d9` · Roxo profundo · 0,040 |
| Roxo malva | `#965a83` | `#a90089` · Orquídea · 0,066 | `#da6bbb` · Orquídea · 0,052 |

- O novo teste falhou na referência sem as propostas. Com elas, as nove âncoras e os papéis claro/escuro exercitados cumprem o limiar técnico de 0,035 para as propostas. Nos 18 casos renderizados, os mínimos foram de 5,67:1 na opção ativa, 14,91:1 no título da amostra e 5,02:1 nos três indicadores da amostra. Esses resultados se referem aos pares medidos.
- O readiness passou com 1.662 testes unitários e 8 de integração. A suíte focada no Chromium 156 passou em 10 execuções e teve 2 pulos previstos de casos desktop. Ela verifica toque a 320 px, teclado, estados, restauração, recarga, geometria e isolamento. Uma jornada complementar no WebKitGTK 2.54.3 confirmou as três opções, modo, navegação, teclado, Escape, foco e restaurações. A janela estreita do MiniBrowser entregou um viewport efetivo de 447 px. A validação de toque foi feita no projeto mobile Chromium.
- A avaliação humana das novas opções segue aberta. O serviço com a fixture fictícia está disponível na máquina da nuvem. O registro do deploy da candidata está no resultado abaixo.

### Preferência de modo e isolamento

Na revisão de `2cabaf81`, a troca de modo pelo painel acrescentava o evento local **Tema Alterado** ao histórico da fixture. O ensaio RED encontrou dois eventos após recarregar, a partir de um inicial. Com o ajuste, o painel grava a preferência de tema usada na inicialização e atualiza o ícone do cabeçalho. Após recarregar em modo escuro, o ensaio GREEN encontrou o mesmo evento inicial. O teste Playwright verifica a preferência, o ícone e a igualdade do histórico após a recarga. O guard de build recusou a branch experimental em destino Production e em Preview com modo Supabase.

No artefato corrigido, 16 combinações dos quatro perfis simulados, dois temas e dois tamanhos passaram em Aparência e Alertas. O modal de notas abriu e fechou em desktop e celular, com os dados da fixture idênticos antes e depois. Com falha de armazenamento simulada, o painel aplicou a preferência na sessão e informou que o navegador não a salvou. A inspeção automatizada do painel em claro e escuro aprovou 18 regras em cada modo e deixou o contraste para a medição dos pares renderizados.

### Testes de renderização adicionais

- A rodada de temperatura, geometria e restauração exata passou em 24 casos, com seis telas, dois modos e dois tamanhos. As amostras aprovadas da V2 continuam com suas âncoras e o centro da escala mantém os valores de referência.
- O ensaio APCA das três propostas mediu de +66,6 a +69,3 no claro e de −40,9 a −53,5 no escuro. O ensaio em cores forçadas confirmou seleção, foco e contorno da opção ativa. A conformidade dos pares testados segue medida pela WCAG 2.2.
- O ensaio isolado aplicou CSS P3 a amostras renderizadas somente sob `color-gamut: p3` e `@supports`. O Chromium alternou entre fallback sRGB e a saída P3 emulada e recuperou sRGB ao retirar a folha do ensaio. A candidata usa sRGB. A reprodução física de P3 e a fluidez de 60 Hz em dispositivo de referência aguardam testes em hardware adequado.

### Resultado local e CI da candidata

- **Código `787aaa56`.** `npm run test:readiness` completou com 1.662 unitários e 8 integrações aprovados. Uma tentativa simultânea às suítes de navegador tinha encontrado uma falha de temporização no teste legado de recuperação de Realtime. Esse teste passou isolado e na rodada completa seguinte. A suíte focada da candidata confirmou 10 aprovações e 2 pulos previstos no Chromium 156. As jornadas complementares no Firefox ESR 153.9.0 e no WebKitGTK 2.54.3 também confirmaram a troca de modo sem acrescentar registro ao histórico fictício.
- **Suítes gerais na nuvem.** A rodada E2E local, iniciada sobre `2cabaf81`, teve 313 aprovações, 105 pulos e 7 falhas. Em `2773f4f3`, foram reproduzidas as falhas de geometria inicial do cabeçalho móvel, índice do Guia, três comparações do polimento visual e rolagem do Prontuário. O teste de ações por perfil no Prontuário passou isoladamente na referência e na candidata. A suíte visual teve 12 aprovações e 6 falhas reproduzidas na referência. A repetição com fontes locais recuperou um dos seis casos. As imagens de referência e as tolerâncias foram preservadas.
- **Build e deploy.** O Build Output API local foi gerado para `787aaa56`, com rotas verificadas e manifesto `preview`, dados locais e Supabase desabilitado. O servidor da nuvem atende na porta 3000. A integração do GitHub registrou `Deployment has completed` para o mesmo SHA na Vercel. A rede atual da nuvem retornou HTTP 403 para a página externa do deploy. A leitura do manifesto foi feita no artefato local. [Deploy na Vercel](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/6XPwCRnmkc5cBEnVfUJKe4N5CCNY)
- **CI oficial.** A etapa **Executar suíte E2E desktop** terminou com sucesso em `787aaa56`, com o Chromium homologado. O job ficou vermelho na etapa de publicação do relatório porque a cota de artefatos do GitHub estava esgotada. O host de logs retornou acesso negado nesta máquina, de modo que a contagem e os retries dessa execução ficaram sem conferência. A suíte focada local teve 10 aprovações sem retry. A candidata segue em avaliação visual. [Execução da candidata](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48673994571)
