> **Coerência entre chats e releases:** consultar [D020 e protocolo transversal](continuity/prontuario-t0-t6/DECISION_IMPACT_PROTOCOL.md) e [obrigações por decisão/fase](continuity/prontuario-t0-t6/decision-impact.json) antes de propor código, UX, teste ou alteração de contrato; pendências futuras sobrevivem às entregas parciais. O atlas não garante a recuperação de todas as conversas históricas.

# RADAR PDDE — estado atual e continuidade verificável

## Node 26, verificação documental e Pendências · 15/12/2026

Em 15/12, após a apresentação da [prévia de Pendências](https://radarpdde-fmxlrcftc-wilson-m-peixotos-projects.vercel.app/pendencias) (`67d9cd6f8a56fa02d9f02d13598f3806ef4246a5`), o proprietário autorizou publicar o conjunto em produção. A decisão substitui a orientação anterior de manter em prévia. A versão de produto reúne os [PRs de integração #626](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/626) (#623, #624 e #625) e [legibilidade #627](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/627). A demonstração e suas exceções de implantação ficam de fora. O código integrado da página de Pendências, os estilos responsivos e os testes da tela coincidem com os da prévia avaliada. A Vercel confirmou 26.x como padrão do projeto.

A versão registra Node e npm na instalação e compilação, elimina o aviso de cache-dir, processa o SHA-256 de documentos em blocos, renderiza os registros da aba selecionada e corrige a sobreposição de colunas e a visibilidade da aba no celular. Mantém a autenticação, o Supabase institucional, os perfis e a identidade visual. Sem migrações ou edição de registros institucionais. Os ganhos medidos são específicos das cargas sintéticas descritas nos PRs. A demonstração não valida uma sessão institucional.

Consultar o #626 para os testes do conjunto, o SHA integrado e a verificação da [implantação ativa](https://radarpdde-fix.vercel.app/radar-build-manifest.json). A referência anterior de reversão é `27d589cf1e45cd23fdb55e739cf550558fe70122`, implantação `dpl_8Hk8oK9JQkYNgyEoe8cNo73245cb`. Acompanhar separadamente o custo de leituras concorrentes e o fechamento rápido do detalhe registrado no #627.

## Node 26 e manutenção complementar · 14/12/2026

O [PR #622](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/622) implementa a solicitação do proprietário de migrar para Node 26, após a manutenção do #621. Atualiza o npm de desenvolvimento, os tipos de Node, o MSW, a verificação dos testes de navegador, dependências indiretas, o CodeQL e o PyYAML dos agentes. A [ADR-035 revisada](decisions/ADR-035-node24-e-gate-remoto.md) preserva as validações de acesso. Consulte o PR para o resultado das verificações e o manifesto da Vercel para identificar a versão publicada.

## Manutenção do RADAR PDDE e do Radar Intelligence · 14/12/2026

O proprietário solicitou aplicar as atualizações reunidas em [manutenção de 14/12](audits/2026-12-14-manutencao-radar.md). O lote consolida #614 a #620, ferramentas dos agentes e a ordem de validação e envio de relatórios. Sem mudanças no código da aplicação, banco, aparência ou permissões. A base de produção antes do lote era `d8a71be1`. Consultar o [PR de manutenção](https://github.com/WilsonMPeixoto-2/RADARPDDE/pulls?q=is%3Apr+head%3Amaintenance%2Fradar-deps-20261214) para a conferência do SHA, dos testes remotos e do domínio. A pendência de integridade de 13/12 e a cota de armazenamento são independentes.

## V4 Integrada — publicação autorizada em 11/12/2026

O proprietário autorizou publicar em produção a edição Integrada + Orquídea da [Preview a519464d](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/a519464dd8b53e941e751788165ed68ecfc88137). Essa edição reproduz a publicação do Sites identificada no manifesto por `8178b455`. A referência institucional verificada antes da publicação é `7941e9da`. A linhagem da Preview já incorpora a conciliação do rollback do #600 pelo #602. Não repor o redesign anterior.

A produção deve manter a inicialização autenticada do RADAR. Os módulos de aparência são carregados sem a demonstração e a instalação do painel ocorre depois da autorização. As escolhas ficam no navegador. A rota de Preview continua isolada e sem vínculo institucional. Não há migrations, alteração de perfis ou comandos de gravação de dados nesta entrega.

A referência de homologação é a árvore final da PR de publicação. Conferir o SHA resultante na `main`, o destino e o manifesto de `radarpdde-fix.vercel.app` e os testes da implantação antes de considerar concluído o deploy. A reversão de contingência é o deployment `dpl_3hhMqazNhAKm3X1t7DWRxjGFTT49`. As restrições de publicação nos registros históricos abaixo descrevem as etapas anteriores à autorização.

### Legibilidade do painel e verificação da release · 11/12/2026

A [prontidão de 1648079c](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48911199793/job/150426726131) confirmou a correção da auditoria, 1.669/1.669 unitários e 8/8 integrações. O ensaio com a pilha local passou em 1.162 asserções SQL e nos grupos de 19 e 5 jornadas. Houve falhas de armazenamento de relatórios, revisão automatizada incompleta e duas leituras divergentes do Lighthouse. Não usar o resultado de um job como aprovação do workflow inteiro.

Na inspeção visual da candidata, o fundo translúcido da janela Aparência sobrepunha o texto do painel principal aos controles. Medição do canal alfa em Chromium com respostas sintéticas de sessão e dados, sem tráfego institucional, retornou 204/255 em Gestão SME (390 × 844) e 240/255 no Controlador (1440 × 900). A correção mantém a cor da superfície e torna opaco apenas o fundo da janela. Resultado de 255/255 no claro e no escuro em ambos, com troca, recarga e restauração das preferências pelo frontend. A regressão de opacidade integra a prova de contraste em três temperaturas. A suíte local de aparência em Preview teve 12 aprovações e 2 exclusões móveis previstas. Sem alteração da paleta, das permissões ou de dados operacionais.

Conferir CI da nova árvore, manifesto do domínio, ativos, leitura anônima bloqueada e comportamento do painel. Consultar o [registro da publicação no PR #610](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/610) para a evidência final por SHA. A sessão sintética não equivale a login institucional.

### Retomada de homologação independente — 11/12/2026

O proprietário determinou assumir as revisões indisponíveis por cota. O [PR #610](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/610) permanece a única candidata à publicação. O SHA anterior `94d7e524` apresentou 1.668/1.668 unitários, 8/8 integrações e 304 E2E desktop aprovados (101 skips explícitos), mas 17/22 workflows vermelhos. Logs: [readiness](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48883622778), [E2E](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48883617480), [CodeQL](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48883617874). A causa da reprovação de `audit:functional` é a colisão do identificador local `config` (configuração técnica de runtime) com a inspeção de configuração institucional; o scanner coleta MemberExpression cujo objeto se chama `config`. A correção renomeia apenas oito ocorrências para `runtimeConfig`, sem alteração de valores, controle de fluxo, guarda Auth ou do auditor. Reproduzido independentemente em Node 22 com Acorn/Acorn-walk embarcados, no trecho exato da guarda e no visitante correspondente: RED com os seis campos; GREEN sem esses campos, controle positivo institucional preservado e seis cenários de autorização equivalentes. Acrescentado teste de regressão usando o auditor real sobre o arquivo completo e uma fixture institucional; aguarda CI do novo SHA (clone privado inacessível no container desta sessão). Não se atribui a prova focal à suíte integral.

Cota de artefatos continua esgotada; não excluir evidências sem autorização nem declarar verde upload falho. A revisão automática Codex não iniciou por cota. CodeQL no #610 falhou por permissão Actions; a correção de `actions: read` do #604 revelou segundo bloqueio de serviço, code scanning não habilitado ([run 48391631228](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48391631228)). Não importar a manutenção inteira ou afrouxar gates. Revisar o diff delimitado, classificar impedimentos restantes, conferir CI e artefato autenticado do SHA final antes de produção. Production ainda `7941e9da`; nenhum dado institucional escrito.

## Continuidade V4 — feedback e candidatos independentes — 10/12/2026 (histórico)

O proprietário aprovou a barra de temperatura da V3, rejeitou a evolução estética pouco perceptível e relatou piscadas/lentidão na troca de opções. Solicitou que o ChatGPT assuma a implementação. Base Codex preservada em f4474814; a correção técnica isolada está no PR #608 (5a51556d). Nesta branch V4, Fiel à V3 conserva a referência, Integrada e Expressiva são propostas reversíveis que coordenam superfícies estruturais e textos em OKLCH; o slider, botão Aparência, âncoras e layout permanecem. [Registro V4](audits/2026-12-09-color-engine-v2/COMPOSICAO_V4.md). Em 11/12/2026 o proprietário aprovou a direção visual do Preview V4 ("Ok agora gostei"), SHA `223d8712abdb276488cadc977c45f9d05f88074f`, e pediu continuidade técnica. Readiness: 1.666 unitários e 8 integrações aprovados; E2E: 303 aprovados, 1 falha no novo teste estrutural, 101 pulos. Diagnóstico: medição de backgroundColor transparente em um fundo com gradientes; corrigido exclusivamente o instrumento de teste para medir a camada de fundo usada em desktop e mobile, com reprodução local em Chromium. A correção não altera o runtime aprovado. CI do novo SHA, homologação integral e autorização de Production continuam pendentes; cota de artefatos esgotada. Consultar o [aceite visual e diagnóstico](audits/2026-12-09-color-engine-v2/COMPOSICAO_V4.md#aceite-visual-do-proprietário--11122026).

## Handoff cromático V3 — 10/12/2026 (histórico)

A candidata V3 está na branch `feat/color-engine-v3-preview-20261210`, com a barra de temperatura e o botão Aparência no Preview local fictício. A seção **Tons em avaliação** permite comparar Lilás azulado, Violeta imperial e Roxo malva junto às seis referências. O Violeta imperial foi ajustado para se distinguir melhor de Roxo profundo no modo escuro. As escolhas do painel, incluindo o modo claro ou escuro, ficam nas preferências do navegador. As três propostas aguardam avaliação do proprietário no artefato renderizado. [Registro e comparações](audits/2026-12-09-color-engine-v2/CANDIDATA.md#tons-em-avaliação-no-preview)

No handoff, o proprietário aprovou preservar as seis cores e as transições da V2 (PR #606, SHA `8a89db45b5ad75a936300bdd12287aa0fcef0d3e`), pediu explorar nuances de roxo/lilás, trocar os botões fria/acolhedora por controle contínuo e tornar o botão Aparência explícito. O [plano ilustrado para Codex](audits/2026-12-09-color-engine-v2/HANDOFF_V3_CODEX.md) registra decisões, amostras, critérios e limites. A CI histórica da V2 aprovou 1.657 unitários e 8 integrações. O E2E teve 297 aprovados, 1 instável (igualdade de geometria) e 101 pulos. O upload de artefatos atingiu a cota. Na candidata V3, a espera pelas animações finitas corrigiu a leitura prematura e o teste manteve a igualdade exata.

**Complementação tecnológica de 10/12/2026 (PR #607):** [especificação tecnológica V3](audits/2026-12-09-color-engine-v2/ESPECIFICACAO_TECNOLOGICA_V3.md) integra o mesmo handoff: CSS nativo moderno, OKLCH/OKLab, gamut comparativo, Color.js como referência, Display P3 experimental, WCAG 2.2 e APCA diagnóstico. Exige fallback, prova renderizada, benchmarks e preservação das seis opções. Apenas documentação; nenhuma nova tecnologia instalada/implementada nesta passagem.

## Frente visual delimitada — motor de cores após #600 (09/12/2026) — registro histórico

O proprietário rejeitou a direção cromática do #600, não o painel de aparência. A próxima candidata partirá do código restaurado em Production; escopo exclusivo de cor, contraste e preferências de aparência aprovadas. Nenhum redesign/reorganização, alteração de regras, dados ou permissões. A [decisão permanente de autoridade de design](DECISION_LOG.md#diretriz-do-proprietário--preservação-visual-e-autoridade-de-design-09122026) exige alternativas e aceite humano para decisões estéticas materiais. [Checkpoint desta frente](audits/2026-12-09-color-engine-v2/README.md): investigação e amostras de escolha, sem implementação de runtime ou nova publicação. A integração desta frente depende da conciliação #602 e da confirmação das diferenças por SHA; #601 e #600 são fontes históricas, não candidatas implicitamente aprovadas.

## Conciliação do rollback visual — 09/12/2026

O domínio oficial `radarpdde-fix.vercel.app` aponta para o deployment Vercel
`dpl_3hhMqazNhAKm3X1t7DWRxjGFTT49`, construído de
`7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c` (estado anterior ao PR #600).
Na conferência, `main` estava em `fdfcd4ce7da2e8787360ccf716142c0528bb430b`,
merge do PR #600, e o alias automático de `main` ainda apontava para a revisão
rejeitada. A reversão proposta nesta branch restaura a árvore de código de
`7941e9da`, preservando os documentos exploratórios independentes do Radar
Intelligence. Não há autorização de merge ou nova publicação neste registro.
Verificar novamente os aliases e o SHA de `main` antes de qualquer integração.

## Missão vigente — auditoria e reconciliação de integridade (08/12/2026)

O proprietário autorizou uma nova missão delimitada de investigação, correção,
reconciliação de migrations, homologação e integração. O [checkpoint da missão](audits/2026-12-08-integrity-audit/README.md)
concentra estado confirmado, autorização, evidências, testes e impedimentos.
O Supabase foi consultado diretamente: 72 migrations e duas ocorrências no
controle de notas permanentes sem patrimônio; os três SQL originais ausentes
da main foram recuperados. A missão está em execução e ainda não está
integralmente homologada. A manutenção encerrada abaixo é preservada; esta
autorização não inicia novas funcionalidades do RADAR Intelligence. A composição fiscal local passou a conter 73 arquivos reais, com SQL corrigido `6611a554` e provas compostas registradas no checkpoint; o histórico institucional observado continua com 72 e a nova migration não foi aplicada por esta frente.

O conjunto técnico foi publicado no [PR #597](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/597),
HEAD `394518b5`; a main ainda está em `5340cc06`. A primeira homologação da
árvore anterior `e4b292d7` aprovou 1.097 asserções SQL e jornadas autenticadas descartáveis, mas
encontrou um erro no consumidor JSON da CLI e uma diferença real de privilégios
na restauração. Ambos foram corrigidos, revisados e enviados; a nova CI está em execução. Os recibos,
limites e estados posteriores pertencem ao checkpoint único acima. A hipótese
prioritária para as duas ocorrências institucionais é de lançamentos históricos
incompletos; não se atribui sua autoria ou canal apenas à ausência de usuário
na auditoria, nem se reabre o fluxo fiscal além dos defeitos reproduzidos.

A correção fiscal é versionada separadamente na branch
`fix/invoice-asset-integrity-20261208`, baseada na árvore do #597. Seu único
efeito estrutural é substituir a função fiscal existente, com recuperação da
definição anterior comprovada em ambiente descartável. Essa capacidade de
recuperação não comprova backup institucional de dados. A publicação dessa
candidata e sua CI não constituem aplicação institucional; conferir o checkpoint
antes de qualquer integração que possa disparar a implantação automática.

## Fechamento das atualizações e da preparação analítica — 07/12/2026

**Atualizações e preparação concluídas nesta entrega.** O proprietário
orientou concluir as atualizações do RADAR PDDE e a preparação já realizada para
as tarefas analíticas. Suas ideias sobre próximas etapas são preliminares, sem
plano formal ou fila de desenvolvimento aprovados. [Origem e alcance na
ADR-057](DECISION_LOG.md#esclarecimento-da-adr-057--radar-intelligence-e-memória-compartilhada).
O [checkpoint de fechamento](audits/2026-12-07-maintenance-closure/README.md)
concentra composição, versões, provas por SHA e situação de integração.

- #593 já integrado em `272ffbbd`: correção Glob/ExcelJS preservada.
- #594 integrado em `f0688f16`: setup-node 7.2.0 e contratos reconciliados;
  manifesto público e smoke de Production confirmados nesse SHA.
- #595 integrado em `0b7c2e766defe3a9773fc51a0e1d2ef36faa7eba`, árvore
  idêntica ao HEAD `c4619b69`, após **30/30 workflows com success**.
  Manifesto público e smoke Excel confirmados em `0b7c2e76`.
  Node 24.23.0/npm 11.21.3, Knip 6.53.0, Lighthouse 13.7.0, Puppeteer Core
  26.0.0, MSW 3.0.10 e MCPs Playwright 0.0.86/Chrome DevTools 1.15.0.
  A colisão de porta detectada em `dae1d38d` foi tratada nos dois jobs de
  backup; restauração real e equivalência passaram. **1.621 testes unitários**,
  audit zero, assinaturas inválidas/ausentes zero e referências de workflow
  válidas. O checkpoint conserva tanto a falha quanto as provas finais.
- #596 preserva fontes e documentação de continuidade, catálogo de 18 fontes
  (12/12 testes), comparação offline de dependências (27/27) e perfil isolado
  PDF/Excel/SQL (31 controles): Python 3.12.16, DuckDB 2.0.1, openpyxl 3.1.5,
  XlsxWriter 3.3.5 e PyMuPDF 2.2. O [PR de integração do fechamento](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/596)
  registra o SHA de merge e a confirmação de publicação; [preparação e seus limites](audits/2026-12-07-radar-intelligence-foundation.md).

A identificação de Radar Intelligence pelo conteúdo das análises e pastas está
resolvida. Quatro documentos do #587 foram incorporados com proveniência por
SHA, conservando seus bytes. O PR integral contém migrations e permanece fora
desta integração de manutenção; sua documentação descreve operações anteriores,
sem nova inspeção do Supabase nesta sessão. [Revisão do alcance do #587](audits/2026-12-07-maintenance-closure/pr587-scope-review.md).

**Pendência externa preexistente:** a integração Supabase volta a reportar
`Remote migration versions not found in local migrations directory`, mesma
mensagem no #593 e nos merges do #594 e #595. O fechamento histórico do #593 registrou
72 versões remotas e 69 na main; este ciclo não fez nova leitura do banco.
A falha é distinta dos workflows Actions e dos smokes de publicação aprovados.
Sua correção exige reconciliar o histórico institucional completo; ela não foi
mascarada nem tratada como defeito dos pacotes atualizados.

A comparação de custos anterior conserva o resultado `not-established` /
`report-only`, sem ganho global comprovado. A preparação sintética não certifica
desempenho com o acervo real, OCR/inferência ONNX, instalação em outras máquinas
ou uma nova interface. Esta entrega se encerra com a manutenção, a preparação
já executada e a integração verificada; conferência incremental, expansão
financeira, organização em massa e funcionalidades futuras não são próximo ato
implícito.

## Direção de evolução — gestão analítica e inteligência operacional (29/11/2026)

O proprietário definiu expressamente o uso dos dados após o lançamento como foco estratégico: consultas cruzadas, gestão em escala de pendências, comunicação, prazos, relatórios e análise de execução financeira. [ADR-057](DECISION_LOG.md#adr-057--gestão-analítica-e-inteligência-operacional-do-radar) registra origem, evidência atual e obrigações G01–G08 planejadas. A possibilidade de elaborar um plano específico de aproveitamento do que já existe permanece registrada; a orientação de encerramento de 07/12 não inicia essa frente nem estabelece prioridade para futuras tarefas. A direção está aprovada; funcionalidades, modelo financeiro, layout, implementação e publicação ainda dependem de planejamento e aprovação específicos. Preservar D024/D025, ADR-054/055/056 e as operações institucionais independentes. Nenhum novo desenvolvimento ou mudança no banco foi realizado nesta etapa.

### Frente analítica imediata — 29/11/2026

O proprietário explicitou que os agentes devem produzir consultas inteligentes, análises financeiras, relatórios e visualizações **já no ChatGPT**, reaproveitando banco e resultados das auditorias, sem aguardar implementação nativa. [Complemento da ADR-057](DECISION_LOG.md#complementação-da-adr-057--inteligência-analítica-imediata-por-agentes) e [procedimento de consultas](auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md). Prova inicial de consultas de leitura a pendências e despesas registradas executada com sucesso. Próximo ato sob demanda: executar a pergunta analítica recebida; consultar evidências já existentes e buscar originais somente para lacunas relevantes. Entregar resultado na conversa, arquivo ou visualização solicitada, declarar recorte e limites; sem escrita institucional, envio externo ou publicação de dados restritos. A frente permanente continua em planejamento, sem bloqueio da imediata.

## Manutenção de segurança e Supabase — 07/12/2026

**Minimatch/SDK/CLI encerrados e publicados.** [PR #589](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/589): 21/21 workflows no HEAD `d796f5a`, merge `119d325d33c88670e798de3406551c9d2d273b4a` e 8/8 pós-integração. [Fechamento com provas](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/589#issuecomment-7483445325): Vercel Production READY e manifesto oficial conferido nesse SHA. Minimatch 11.0.10, SDK 2.120.0 e CLI 3.5.0. A Edge Function hospedada não foi republicada. Não repetir o lote.

**Glob/ExcelJS encerrado e publicado.** [PR #593](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/593) integrado em `272ffbbd3db302ac608dad960bb6b63b5c8191ab`; 20/20 workflows pré-merge aprovados, auditoria npm integral zero, 28/28 testes focais e 1.617/1.617 testes unitários no build publicado. [Registro de fechamento](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/593#issuecomment-7493428030): Vercel Production READY e manifesto conferido nesse SHA; Codex indisponível por limite de uso. Pós-merge: [Saúde das dependências](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47900065772), [Lighthouse](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47900052823) e [Monitoramento contínuo](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47900049899) reportaram `startup_failure`, sem jobs iniciados; causa não comprovada. Preview Supabase falhou por divergência de três migrations remotas; tratar separadamente, sem repair/reset/merge de #587 ou alteração institucional. Não repetir Glob/ExcelJS.

**Retomada de tooling reconciliada nesta entrega.** O #594 superou a condição
histórica de candidata sem CI: 30/30 workflows no HEAD `35d9f66b`, merge
`f0688f16` e publicação/smoke confirmados. O #595 reúne as versões de runtime,
pacotes e MCPs; o #596 reúne a preparação analítica. O estado e as provas por
SHA estão no checkpoint de fechamento acima. As limitações do executor antigo
(Node 22/npm 10 e falta de DNS) não descrevem o ambiente utilizado nesta revisão.


## Manutenção independente de dependências — 06/12/2026

**Encerrada e publicada.** PR #588: 20/20 workflows aprovados no HEAD `8672755f`, merge `91186f1c3524f632d8ab9ad57ad71c1d13d89ae6`, 7/7 pós-integração aprovados. Vercel Production READY e monitoramento confirmou o SHA no alias oficial. [Evidências](audits/2026-12-06-security-low-risk-dependency-refresh.md). Naquele corte havia exceção estrita de Glob até 18/12/2026; a correção posterior foi integrada pelo #593. Não repetir esta homologação.

## Manutenção independente de dependências — 29/11/2026

**Encerrada e publicada.** O [PR #582](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/582) integra seis dependências de desenvolvimento de baixo risco e duas Actions, autorizado expressamente pelo proprietário. HEAD homologado `84f15365`: 20/20 workflows aprovados; merge `1a66c7b9`: 7/7 workflows pós-integração aprovados, inclusive monitoramento de Production. npm audit da candidata: zero vulnerabilidades, assinaturas e Knip aprovados. Status Vercel success para o merge e para a main `82a4a3b1`; manifesto público conferido no segundo SHA (somente documentação operacional adicional), Production / supabase-production e cinco flags preservadas. [Registro e provas](audits/2026-11-29-low-risk-dependency-refresh.md). Não repetir o lote, não reabrir T0–T6 nem alterar operações institucionais ou Supabase; outras candidatas não foram autorizadas.

## Etapa vigente — ciclo T0–T6 encerrado

**Encerramento vigente — 26/11/2026 (D025):** ciclo T0–T6 encerrado no escopo entregue e publicado, com aceite visual expresso do proprietário. Marco funcional `8e9033b2`, 17/17 workflows finais do #577, 28/28 jornadas autenticadas e manifesto Production confirmado. A consolidação não certifica todas as jornadas históricas, pranchas ausentes ou combinações de perfil/viewport. Não reabrir T0–T6 automaticamente. #570 é regularização institucional separada; D024 exige planejamento específico e aprovação antes de evolução agêntica. Nenhuma nova autorização de escrita ou desenvolvimento. [Decisão e termo de encerramento](continuity/prontuario-t0-t6/D025_ENCERRAMENTO_T0_T6.md). Próximo ato: aguardar definição expressa da nova etapa; não iniciar a lista histórica abaixo.


**Ponto único de continuidade entre chats:** [Protocolo e registro de decisões/contribuições](continuity/prontuario-t0-t6/README.md) e [CHECKPOINT vigente](continuity/prontuario-t0-t6/CHECKPOINT.md), mantidos na branch principal. Consultar ID de decisão e contribuição antes de repetir análise ou criar nova hipótese. A branch da release não inclui lançamentos reais de prestação de contas do PDDE. O HEAD, checks e ambientes registrados são fotografias por SHA, a revalidar ao vivo.


**Governança confirmada em 20/11:** o ChatGPT é executor e integrador principal da Release 1; Antigravity e outros agentes contribuem de forma paralela em branches próprias, com análises, código, capturas e testes para triagem e aproveitamento seletivo. Não é fragmentação do desenvolvimento. São frentes independentes: (1) upgrades de dependências/tooling/CI; (2) auditoria de documentos PDDE recebidos no Drive e registros reais de prestação de contas no RADAR e Supabase institucional. Esta release não autoriza interromper tais rotinas nem escrever no banco institucional. Ver [governança completa no plano da Release 1](releases/2026-11-20-prontuario-t0-t3-release-1.md#modelo-de-colaboração-e-fronteiras-de-escopo).

**Genealogia de decisões e requisitos desde 13/11:** [atlas de continuidade T0–T6](continuity/prontuario-t0-t6/LINEAGE.md) e [fonte estruturada](continuity/prontuario-t0-t6/lineage.json). Não basta reler plano original nem tratar 22 contribuições catalogadas como conhecimento exaustivo; seguir requisitos com origem por blob SHA e pendências históricas explícitas. O atlas não autoriza escrever no Supabase institucional.

## Etapa anterior — consolidação técnica T6 (26/11/2026)

[Provas T6, lacunas e gate de compatibilidade histórica](evidence/2026-11-26-t6-consolidacao.md). #573 e #575 integrados e status Vercel success; manifesto atual não recuperado nesta sessão. A nova candidata é teste e documentação, não alteração de produto: cliente R2 real fixado no SHA publicado, rodando sobre schema atualizado descartável com o cliente novo. O teste G3 anterior sem flag foi recuperado nos logs e permanece. Verificar novo CI, aceite humano e evidências em vez de repetir T5. #574 encerrado sem merge e D024 vigente. T6 integral não declarada concluída antes da prova.

## Fotografia anterior — consolidação T6 e esclarecimento D024 (25/11/2026)

**Direção vigente:** D024 esclarece exclusivamente o alcance documental de D022: profissionalizar o fluxo agêntico existente SharePoint/OneDrive → análise cruzada → Pendências e registros autorizados no RADAR → conferência de cobertura e resultados. Não desenvolver extrator local, importador JSON, página independente ou módulo documental neste ciclo; experimentos são referências exploratórias. Evolução para usuários exige plano e aprovação prévios; planejamento agêntico posterior à consolidação T6. Sem novas permissões. [D024](continuity/prontuario-t0-t6/D024_ESCOPO_AUDITORIA_AGENTICA.md).

**#573 integrado:** GitHub confirmou merge `a5c506bf602ce65d68c2b74419f670061500677b`, após 17/17 workflows no HEAD `1eb4c4d3`. Publicação em Production ainda não conferida neste corte. #574 encerrado sem merge; branch e commit exploratório `8f74027f` preservados. Próximo ato: confirmar manifesto e gates pós-merge, depois reconciliar obrigações T6 por SHA, priorizando compatibilidade/fallback, estabilidade, desempenho e usabilidade. Não iniciar nova interface documental ou reabrir T5. Ver [checkpoint](continuity/prontuario-t0-t6/CHECKPOINT.md).

## Fotografia histórica — fechamento de desempenho e usabilidade móvel (25/11/2026)

**Retomada autorizada:** «Continue de onde o outro agente parou». O [PR #572](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/572) foi integrado em `105bde995a3816fa9f1d10d5cc1bbed5fe6966a9`, árvore idêntica à candidata `de66e7a3`, após 13/13 workflows aprovados. A referência histórica passou na repetição isolada após expirar na preparação das sessões; o comparador também passou. A falha inicial permanece registrada, sem causa interna isolada. A branch #573 incorpora esse merge e preserva o ajuste visual para verificação conjunta. Publicação conferida no manifesto oficial (HTTP 200): `105bde99`, Production/Supabase Production, cinco flags T0–T5 ativas. O A/B controlado anterior mantém a redução P95 de 381 para 32 versões e o aumento de 13,3 para 27,8 MB; não é SLA nem redução global de custos.

**Refinamento focal validado:** [PR #573](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/573), produto `c1efcea4`, 17/17 workflows aprovados e três jornadas de orientação sem retry. Registro de Capital com identidade e Inventariar dentro dos 320 px disponíveis no celular; tema claro/escuro, desktop e janela do bem correto inspecionados. Cancelamento sem alteração dos bens. As [capturas e geometrias](evidence/2026-11-25-capital-mobile/README.md) ficam versionadas; inspeção do agente não equivale a aceite humano, T6 integral ou publicação. Documentação posterior conserva o código validado.

**Próximo ato:** conferir os checks do #573 já compatibilizado com #572, fechar o ajuste visual e registrar integração/publicação separadamente. Em seguida, integração documental assistida e consolidação T6, sem importação automática nem ampliação da amostra real autorizada. O [checkpoint](continuity/prontuario-t0-t6/CHECKPOINT.md) concentra resultados, inclusive desfavoráveis, e limitações. #570 permanece uma questão institucional separada; T5, #569 e #571 não devem ser repetidos.

## Etapa anterior em 25/11/2026 — reparo focal da orientação do Inventário

**Escopo confirmado pelo proprietário:** continuar objetivamente, sem ampliar os escopos definidos. O [PR #569](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/569) limita-se à orientação do Dashboard do Inventário, ao filtro patrimonial já existente e à abertura do bem correto. O reparo anterior foi recuperado da branch local `fix/t6-orientacao-inventario-20261125`, base `31c27155`, e reaproveitado seletivamente sobre `ac57c4a0`. Passaram 29 testes focais, os 1.604 unitários e as três jornadas autenticadas de orientação no descartável; as quatro capturas foram inspecionadas e preservadas no GitHub. O código funcional validado é `d31b3f9c`; o SHA de integração e a publicação são conferidos no fechamento do PR. Proveniência, limites e próximo ato estão no [checkpoint](continuity/prontuario-t0-t6/CHECKPOINT.md). O nome da branch de origem não inicia nem encerra T6 integralmente.

**Baseline funcional conferida em 25/11, cerca de 13h50 de Brasília:** [PR #565 integrado](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/565), merge `31c27155eb2169032a36cb050082ae080965053d` às 11h21. O [manifesto oficial](https://radarpdde-fix.vercel.app/radar-build-manifest.json) respondeu HTTP 200 no mesmo SHA, `production` / `supabase-production`, com as cinco liberações T0–T5 ativas. A Vercel registra o [deployment concluído às 11h35](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/9bzP49Kxyn5yYq6gAK8csEEanhjY). Consulta direta ao Supabase confirmou `ACTIVE_HEALTHY` e 69 migrations, incluindo `20261125064516_t5_granular_history_inventory`. O bloqueio de ativação T5 foi superado. Esta fotografia não substitui nova leitura do ambiente quando o SHA atual for necessário.

**Provas e limites:** a candidata `85e482b05227bd2268fe1007e44bade853eddc61` encerrou 25 workflows aprovados; no bloco T2–T5, 26 casos passaram diretamente e um T3 na repetição. O [monitor produtivo de 13h30](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/45654478619) passou no merge. Escritas foram homologadas no Supabase descartável; a conferência institucional desta análise foi somente leitura. O [checkpoint único](continuity/prontuario-t0-t6/CHECKPOINT.md) mantém os links, estados e próximo ato; não reaplicar a migration nem repetir a liberação para reconciliar documentos.

**Diretriz atual do proprietário:** [D023 — continuidade remota sistemática e usabilidade humana permanente](continuity/prontuario-t0-t6/D023_CONTINUIDADE_REMOTA_E_USABILIDADE.md). Decisões, regras, prioridades, autorizações, mudanças, testes e resultados, limites e planos de retomada devem acompanhar cada avanço material no GitHub remoto. A experiência humana evolui junto com a engenharia em todas as fases, observando linguagem natural, botão/efeito, confirmações proporcionais, cores, tipografia, respiro, carga visual e acessibilidade. A origem foi incorporada à política, catálogo, método e gate existentes; registrar uma diretriz não certifica retroativamente todas as telas.

**Pendências posteriores à publicação, com alcance separado:**

| Frente | Situação e próximo passo verificável |
|---|---|
| Orientação do Inventário | Reparo #569 implementado e validado em `d31b3f9c`: 29 focais, 1.604 unitários, 3/3 jornadas de orientação sem repetição e quatro capturas inspecionadas. As [evidências permanentes](evidence/2026-11-25-inventario-orientacao/README.md) preservam o alcance; consultar o fechamento do PR para integração/publicação e resolução do achado P2. |
| Documentos D022 | Experiência com três PDFs reais concluída no alcance autorizado, sem importação ou escrita institucional. A incorporação à interface continua uma evolução distinta, não entrega já publicada. |
| Desempenho D022 | Redução de CPU das projeções comprovada; ensaios completos mistos. Investigar render fiscal e atualização durante atividade com comparação controlada; não anunciar ganho global de Production. |
| T6 e evidências | Reconciliar obrigações com as provas finais por SHA, preservando lacunas de perfil, compatibilidade e aceite que ainda não estejam demonstradas. Checkboxes históricos não são fila automática de repetição. |
| Continuidade | D023 integrada pelo [PR #567](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/567), em `ac57c4a0`; cinco workflows da candidata concluídos com sucesso. O ciclo corrente registra apenas o reparo focal e suas provas no mesmo checkpoint. |

**Próximo ato:** conferir o fechamento do PR #569; integrado e publicado, não repetir o reparo do Inventário. Retomar somente o próximo escopo definido pelo proprietário entre as frentes registradas, sem iniciar T6 integral automaticamente. A aprovação de D023 mantém as fronteiras de dados, capacidades e publicação já definidas; não concede autorização adicional para escrita institucional.

## Arquivo histórico — preparação e homologação do PR #565 antes da publicação de 25/11

Os parágrafos a seguir conservam o estado anterior ao merge e à ativação registrados acima. Expressões como candidata, flag OFF e migration somente descartável pertencem àquele momento e não descrevem a produção atual.

**Produção publicada:** o [PR #564](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/564) foi integrado após a autorização expressa do proprietário, “Pode fazer merge em produção”. A versão publicada é `7523782bdc572a631783deeae2ea59be048dd725`, com a mesma árvore da candidata `4a14d63389da7f85e2594c1a3f3156238566a78a`. Foram aprovados 20/20 workflows da candidata e 10/10 do push em main. [Smoke de produção no SHA exato](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/45560905562), [jornada pública](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/45560905653) e [deployment Vercel](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/32j4myukPALqLX5iCnZZ5sF5bDTH). A publicação não mudou o banco: continuam 68 migrations institucionais, conforme a última validação do #562. Não repetir backup ou migration 68 para registrar a conclusão do #564.

**Frente ativa:** a instrução seguinte do proprietário, “Siga para próxima etapa”, inicia T5 na branch `feat/t5-historico-granular-20261125`, sobre o merge publicado. O escopo aprovado é correção/exclusão granular de envios, reanálises, contatos e patrimônio, além de observação opcional na retificação manual. Implementação pelo mesmo contrato de prévia/confirmação, migration candidata `20261125064516_t5_granular_history_inventory.sql`, Auth/RLS e dados sintéticos no banco descartável. A nova flag `granularHistoryRelease` permanece OFF por padrão até publicação própria. A autorização anterior de merge do #564 não autoriza aplicar a migration 69 ou publicar T5 automaticamente.

**Prioridade adicional do proprietário:** [D022](continuity/prontuario-t0-t6/D022_INTELIGENCIA_DOCUMENTOS_DESEMPENHO.md) exige inteligência gerencial na interface, sugestões contextualizadas por escola, experiência com pequena amostra documental real e otimização medida. O trabalho continua no [PR #565](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/565). A experiência documental mantém fontes identificáveis em entrega privada e o banco em modo somente leitura; dados reais nunca entram nas fixtures do CI.

**Estado de comprovação:** primeira candidata `1e9991b2` com 1.550 unitários e 8 integrações aprovados localmente. O CI aplicou as 69 migrations no banco descartável e aprovou o smoke de migrations; o contrato pós-aplicação ainda enumerava 68 versões. A correção `47af1474` sincroniza esse contrato e acrescenta uma contraprova de origem, além de preservar reaberturas independentes e erros legados em correções de texto. No corte `411efd87`, o Supabase descartável aprovou 1.007 testes pgTAP e concorrência. O incremento D022 passou localmente 1.590 unitários e 8 integrações; os gates de navegador e capturas das novas superfícies devem ser lidos no HEAD corrente do PR. As obrigações de UI são rastreadas em [D020/D022](continuity/prontuario-t0-t6/decision-impact.json), sem confundir código candidato, teste aprovado, aceite humano e publicação. O [checkpoint](continuity/prontuario-t0-t6/CHECKPOINT.md) concentra a evidência corrente; [plano T0–T6](superpowers/plans/2026-11-14-prontuario-visual-correcao-integrada.md) e [contrato](reference/PRONTUARIO_CORRECAO_CONTRATO.md) conservam a autoridade funcional.

**Retorno de `b9bd42b4`:** 27/27 jornadas T2–T5 aprovadas no [readiness](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/45573070961), além de 1.007 pgTAP, concorrência e 17 + 4 jornadas Auth/histórico protegido. D022 aprovou navegação, foco e ausência de escrita; a captura autenticada identificou excesso de altura do Qualidade vazio na composição mensal. O lote seguinte compacta apenas carregamento/ausência, conserva ações e detalhes completos e passou localmente **1.599 unitários e 8 integrações**. Duas referências visuais foram atualizadas após inspeção nativa. Três operações autenticadas mediram 0 px de deslocamento; outro cenário de erro ao salvar ainda recebe diagnóstico da instabilidade de 47 px na primeira tentativa. O novo ensaio de 1.107 escritas passou nas duas variantes, com sete avisos e resultados mistos que não demonstram ganho global. O relatório da amostra documental real foi entregue privadamente. Detalhes e próximo ato ficam no checkpoint vigente; esta fotografia não declara homologação integral.

**Corte posterior `7d894557`:** D022 2/2, seis T5, visual desktop 18/18 e ciclos autenticados 21/21 aprovados. A composição inicial comporta Qualidade e todos os controles fiscais em 1440 × 900. Uma colisão de ID no texto novo do Qualidade foi detectada por T3 e pré-production e recebeu reparo mínimo, com duas contraprovas RED/GREEN e **1.601 unitários + 8 integrações** no readiness local integral. As jornadas de identificação/edição/releitura e as capturas do Dashboard/celular exigem resultado próprio do novo SHA. Consultar HEAD e homologação no PR #565, conforme o checkpoint; não reutilizar o sucesso parcial como aprovação de toda a execução anterior.

**Produto validado no corte `bd90e642`:** 27/27 T2–T5, 17 + 4 Auth/histórico e pré-production completa aprovados, inclusive os dois fluxos Qualidade e o contrato de IDs únicos; visual 18/18. D022 expirou no guard de assets do próprio teste porque uma folha relativa usa pathname prefixado na rota de escola. O reparo seguinte é restrito ao E2E e ao registro de evidências, sem mudança de produto ou schema. O resultado do HEAD e as capturas finais ficam no PR #565; detalhes e proveniência estão no checkpoint.

## Arquivo histórico — fotografia anterior ao PR #535 (16–20/11, superada pelo CHECKPOINT acima)

> **Não usar como fila corrente:** a seção abaixo preserva evidências anteriores ao fatiamento da Release 1 em [PR #535](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/535). Para retomar a execução atual, siga exclusivamente [CHECKPOINT.md](continuity/prontuario-t0-t6/CHECKPOINT.md), [registry.json](continuity/prontuario-t0-t6/registry.json) e [Plano da Release 1](releases/2026-11-20-prontuario-t0-t3-release-1.md).

**Fotografia preservada (pré-PR #535):** 20/11/2026 (sobre a reconciliação de 16/11 em `20409c12`, revisão independente `009e9101`, `main@69954645` e Draft PR #534). **Frente ativa:** Prontuário integrado, correções e exclusões T0–T6.
**Branch oficial de integração (origem histórica):** `fix/prontuario-integrado-validado-20261115@20409c12`. A candidata colaboradora do Antigravity é `audit/antigravity-argon-prontuario-20261115`, [PR #534](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/534) (adotada como base do PR #535). A revisão independente [#532](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/532) em `2235821c` já está integralmente absorvida.
**Baseline publicada da frente:** `main@69954645b597e39623ef2f24fe5f336ed37989f2` (verificação de 19/11, avançada exclusivamente pelos PRs de manutenção de ferramentas #524, #526, #531 `fe582fab` — Supabase CLI `3.2.0` + exceção dev-only `picomatch` até 18/12/2026 — e #533 `69954645` — Lighthouse `13.6.0`). Nenhum merge, migration institucional ou deploy de T1–T6 foi autorizado/feito por esta frente.

### Rota histórica (pré-PR #535 — preservada para consulta)

1. [Contrato aprovado](reference/PRONTUARIO_CORRECAO_CONTRATO.md): resultado funcional pretendido, permissões e desbloqueio orientado ao objetivo.
2. [Plano T0–T6](superpowers/plans/2026-11-14-prontuario-visual-correcao-integrada.md): objetivos, decisões e critérios de aceite; checkboxes originais são tarefas do plano e não certificação da execução.
3. [Checkpoint único de execução](handoff/2026-11-15-prontuario-integracao-verificada.md): **ler primeiro a seção "Estado vigente — reconciliação de 16–17/11/2026"**; os marcos abaixo dela registram fotografias datadas anteriores.
4. [Matriz de transição](reference/PRONTUARIO_PLANO_TRANSICAO_INTEGRAL_T0_T6.md): autoridades antigas/novas, superfícies afetadas e gates de validação.
5. [Validade dos documentos](reference/STATUS_DOCUMENTOS.md), [modelo canônico](reference/SYSTEM_CANONICAL_MODEL.md) e demais documentos exigidos pelo `AGENTS.md`.
6. [Auditoria de branches, código e documentos de 16/11](audits/2026-11-16-reconciliacao-branches-codigo-documentacao-t0-t6.md) e [relatório consolidado de 17/11](audits/2026-11-15-antigravity-argon-prontuario/RELATORIO.md): evidência da atualização e lista do que não foi validado.

**Não reutilizar trechos antigos sem conferir sua data, branch e SHA.** Os relatórios de Argon, Antigravity, Gemini e Manus são evidências comparativas; nenhum deles substitui o checkpoint único. Não fazer merge/cherry-pick integral de branch auxiliar.

## Estado das etapas — classificação por prova

| Etapa | Código já presente na branch | O que impede declarar encerrada |
|---|---|---|
| **T0 — contratos, cenários e fixtures** | Estrutura de referência e massas sintéticas preservadas | Reconciliar casos conforme os lotes efetivamente testados |
| **T1 — Prontuário visual** | Estrutura horizontal e projeções de identificação atual de NF em consumidores | Homologação visual integral e operacional em navegador local |
| **T2 — análise e Pendências** | RPCs `correct_analysis`/`clear_analysis`/`delete_pendency` (com `DISTINCT` em `selectedPendencyIds` e 77/77 pgTAP), cliente, janelas, entradas de NF e Assessoria (interceptação `<select>`, reconciliação A-01 expandida, `aria-describedby`, `inert`), prova determinística de concorrência e E2E autenticado com F5 e segunda sessão no Docker (`#44669524893`); flag local OFF por padrão | Homologação visual humana navegada pelo proprietário, auditoria final do corte de rotas legadas e cenários complementares de múltiplos consumidores |
| **T3 — exclusão causal de NF** | Exclusão autenticada com F5 e segunda sessão, NF vizinha e bonificação preservadas. Reabertura da saída Qualidade aprovada no SQL. A candidata explica a consequência antes de excluir e exercita uma nova identificação pela Assistente. | Conferir a execução da jornada Qualidade no job `supabase-local` do #534, as projeções relacionadas e o aceite navegado do proprietário. |
| **T4 — bonificação, histórico completo, contexto errado** | Contrato aprovado, sem implementação integral | Implementar RPC/UI, reconsolidação orientada, testes e exportação |
| **T5 — tentativas, reanálises, contatos, inventário granular** | Helper puro preservado | Implementar persistência transacional, interface, autorização e testes |
| **T6 — homologação global e publicação** | Plano/gates definidos | Conclusão dos lotes, aceite do proprietário e autorização explícita de release |

**Ensaios existentes:** em 20/11/2026 (Draft PR [#534](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/534), commit `9c66e8e3`), o workflow completo **`Supabase readiness` em Docker (`actions/runs/44669524893`)** PASSOU integralmente nos 3 jobs (`readiness`, `migration-smoke`, `supabase-local`): **63 migrations**, **77/77 asserções pgTAP** de `operational-correction.test.sql` (incluindo deduplicação `DISTINCT` de `selectedPendencyIds`) + `schema.test.sql` + demais 41 suítes pgTAP (`All tests successful. Result: PASS`), **3/3 provas determinísticas de concorrência/idempotência** (`scripts/test-operational-correction-concurrency-local.mjs`: mesma `operationKey` sob barreira com exclusão de bem `Inventariada`, duas `operationKey` distintas disputando o mesmo `planDigest`, e rejeição `IDEMPOTENCY_CONFLICT`), **`check:generated`** (SHA-256 exato `e9ebed11...` de `src/types/database.types.ts`) + `typecheck:database`, login das 7 identidades Auth + Edge Function, **17/17 + 4/4 suítes locais com flag OFF**, e **4/4 testes Playwright autenticados T2/T3 com `RADAR_OPERATIONAL_CORRECTION_PREVIEW=true`** (`tests/e2e/supabase-operational-correction-local.spec.js`: `correct_analysis`/`clear_analysis`, `consAssessoria` + A-01 real + `Corrigir análise` pela gaveta, `delete_invoice` com preservação de NF vizinha e `bonus_result = 'apta'` — todos com `F5` real e segunda sessão autenticada — e contraprova `sme` bloqueada por RLS com `AUTHORIZATION_DENIED`), além de `npm run test:readiness` (`1.436/1.436` unitários, `8/8` integrações, 0 vulnerabilidades) e `46/46` casos Playwright locais (`20/20` em `operational-correction-dialog.spec.js`). Logs em `docs/audits/2026-11-15-antigravity-argon-prontuario/evidencias/`. Continuam pendentes o **aceite visual e operacional humano pelo proprietário** para T1–T3, a atualização do snapshot visual pré-T1 (`prontuario.png`) após esse aceite, a integração seletiva na branch oficial `fix/prontuario-integrado-validado-20261115` e o início de T4–T6.

**Ativação do piloto:** `RADAR_OPERATIONAL_CORRECTION_PREVIEW` está OFF por padrão; o gerador e a configuração só autorizam o piloto com frontend e Supabase de **teste em localhost**, sem ligação ao Supabase institucional. O contrato do serviço legado permanece até substituição/homologação deliberada.

## Branches e PRs paralelos inspecionados em 16–17/11

- `fix/prontuario-integrado-validado-20261115@20409c12`: incorporou os seis refinamentos de `1cb118fd` (`25ed80ea`..`8361c5ee`, 74 asserções pgTAP) e a reconciliação documental de 16/11; **não repetir integração dos 6 reparos**.
- `audit/antigravity-argon-prontuario-20261115`: sincronizada em 17/11 com `20409c12` e `main@58ca0c0a`, acrescentando o **7º reparo** (interceptação de retificação no `<select>` da Assessoria em `service-advisory-pendency.js`, reconciliação do botão `Editar análise` em `prontuario-conditional-reconciler.js`, botão `Editar análise` e `aria-describedby` em `app.js`, e `modern-web-guidance` `dialog` focus/overscroll).
- `audit/gemini-revisao-critica-e-sugestoes-20261115@d55747b9`: recriada sobre `20409c12` (`7d6629a0` → `d55747b9`), detalhando contratos de versão em `tooling-contract.test.js`; `audit/manus-auditoria-frente-integrada-20261114@a87e9e0e` e `feat/prontuario-correcao-integrada-20261114@182b7949` permanecem fontes datadas.
- `main@58ca0c0a`: recebeu em 17/11 os **PRs #524 (`74f92c08`)** e **#526 (`58ca0c0a`)** (Playwright `1.65.1`, MSW `3.0.6`, Knip `6.45.1`, Prettier `3.10.1`, Puppeteer `25.17.0`, ESLint `10.15.0`, dependency-cruiser `18.8.0`, 0 vulnerabilidades `npm audit`, mantendo `supabase@2.122.0`).
- `chore/supabase-cli3-2-remote-safety-20261117@7414b21e` (Draft CLI `3.2.0`, issue #530) e `chore/deps-browser-validation-blocked-20261117@baf158ab` (Draft bloqueada por `picomatch@4.0.7`, issue #528): mantidas separadas desta frente.
- **PR #515** `fix/preview-pendencias-column-spacing-20261111`: frente visual distinta de Pendências; não misturar sem teste de colisão CSS.
- **PR #522 (Draft)** `fix/pendencias-paragrafos-legiveis-20261116@37de3033`: duas alterações, exclusivamente em `src/styles/task-9-pendencias.css` e teste unitário; não integrado a esta frente, avaliar colisão visual antes de eventual aproveitamento.
- **PR #523 (Draft)** `hotfix/production-auth-timeout-recovery-20261116@ed2054a3`: tratamento da autenticação; frente de incidente independente. Não inserir na candidata de T2/T3 sem decisão e verificação de compatibilidade.

### Próxima execução histórica (pré-PR #535 — superada por `CHECKPOINT.md`)

1. Conferir o SHA e o job `supabase-local` no [PR #534](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/534). As quatro jornadas da revisão `5a41653b`, os três casos de concorrência e os 77 testes SQL da correção já passaram. Registrar separadamente o resultado da jornada adicional do Qualidade.
2. Homologar T1–T3 na cópia local com o proprietário. Em T1, comparar a faixa horizontal e a altura disponível para Notas Fiscais. Em T2/T3, conferir as consequências no diálogo, os consumidores e o estado reencontrado após navegar. Registrar a decisão sobre a imagem de referência do Prontuário no mesmo lote.
3. Reconciliar a candidata na branch oficial com as diferenças funcionais aprovadas. A seguir, T4 cobre bonificação, histórico de item e contexto. T5 cobre tentativas, reanálises, contatos e patrimônio. T6 reúne as verificações globais, exportações e a decisão de encerramento. Publicação exige decisão própria.

---

## Histórico anterior — fotografia de 24/10/2026 e outras datas

Tudo abaixo preserva fatos e decisões de seus próprios cortes históricos. **Não interpretar a palavra "corrente", SHAs, testes ou próximos passos desses blocos como estado atual de 16/11.** A seção anterior é a fonte vigente de retomada.

## PDDE Qualidade — publicação e limpeza de contexto fiscal — 24/10/2026

- #494 integrado em `96f49554`; **migration 62 aplicada** no projeto institucional,
  RLS/grants/RPC verificados e integridade saudável. Backup recuperável cifrado:
  [run 40122540213](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/40122540213).
- A conferência final detectou retenção do ID/versão do provisório ao reabrir NF
  comum sem reload. O frontend foi revertido a F06/`22faf548`; naquele instante
  o banco continha **zero provisórios/identificados**. Migration e dados preservados.
- Esta correção limpa os dois campos na abertura canônica e protege cancelamento,
  identificação concluída e cadastro de NF comum na mesma sessão. É fechamento
  da própria entrega Qualidade; sem novo escopo fiscal, schema ou modernização.
  [Causa, RED/GREEN e liberação](evidence/2026-10-24-quality-invoice-context-cleanup.md).
- Após o rollback, conferir **promoção explícita** do deployment corrigido. O PR
  de limpeza de contexto registra a conclusão/SHA/deployment reais; revalidar
  esses dados antes de retomar. F12 continua suspensa por prioridade.

## Histórico — homologação e primeira publicação do #494

## Entrega operacional corrente — PDDE Qualidade / #494 — 24/10/2026

- **F06 integrada e publicada:** `main@22faf548`, Vercel
  `dpl_HJaPgzTG4Z27cib7BYSe12u1vM5b` READY. Pós-deploy confirmou SHA, 52 assets
  e bloqueio anônimo de RLS; a jornada autenticada/zoom foi no banco descartável.
- **Prioridade única de implementação: #494.** Permitir registrar saída da conta
  PDDE Qualidade antes de saber a Ação Integrada e identificá-la posteriormente.
  [Jornada, invariantes e publicação](evidence/2026-10-24-pr494-quality-journey.md).
  A branch incorporou a F06; consultar CI do HEAD consolidado antes de integrar.
- A migration 62 está versionada e foi ensaiada localmente. **Isso não significa
  que tenha sido aplicada em Production.** Publicação exige banco antes do frontend.
- **F12 suspensa por prioridade.** Os casos de busca/nome foram registrados,
  não publicados e não são a próxima entrega automática. Não retomar scanner,
  benchmarks, atualização de pacotes ou investigações periféricas nesta frente.

## Histórico — consolidação F06 antes da integração

## Continuidade do programa e consolidação F06 — 24/10/2026

- Cobertura **26/26** e roteiro de duas trilhas já integrados nos #484/#485/#489.
  Isso não significa 26 melhorias implementadas nem encerramento do programa.
- **Candidato único F06: #493.** Reconcilia #490/#493: uma regra CSS contra
  obstrução de campos/rótulos a 200% e proteção no callback do gerenciador para
  manter foco já escolhido pelo operador. Mantém a preferência inicial da main,
  sem segundo agendador em app.js ou override de animação do benchmark.
- A contraprova complementar falhou no #493@9b86b19d antes do guard e passou
  depois. 11 E2E relacionados, 22 testes de serviço e nova passagem autenticada
  em zoom nativo 100%/200% passaram localmente. Homologação do **novo HEAD** deve
  ser conferida no [#493](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/493);
  os 11 workflows verdes do SHA anterior não substituem essa verificação.
- Production foi conferida READY em `e700fba8`. O Preview do consolidado foi
  intencionalmente dispensado por `vercel.json` (só main publica); Skip não é
  Preview homologado nem bloqueio automático de merge. Quota de candidatos
  anteriores é histórica: conferir o deployment real de main após integração.
- Suporte de CI necessário: a baseline passou numa repetição, mas o agregador
  leu o artefato antigo homônimo. Uma propriedade overwrite no upload de métricas
  remove a ambiguidade futura, preservando os artefatos brutos. Teste, comparador,
  timeout e runtime de Auth não mudam. [Diagnóstico e limites](audits/2026-10-24-f06-invoice-accessibility.md).
  Fila externa de publicação não bloqueia tarefas independentes do programa.
- **Próxima execução após homologar o candidato único: F12.** Inventário real
  42 avisos/0 erros e uma interpretação de nome como HTML reproduzida, sem
  alteração de produto, salvos em
  [a0c220b2](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/a0c220b2309ee5532efb3fc48f23e97960ab28b9/docs/audits/2026-10-24-f12-checkpoint.md).
  Retomar produtores/escapes a partir desse checkpoint; não declarar 42 defeitos.
- [Matriz e fila executável](TECHNOLOGY_CAPABILITIES_TRACKER.md) registram destino,
  retomada e saída de cada F. #491 continua como prova de filtros separada; não
  ampliar a NF. [Evidência da consolidação](audits/2026-10-24-f06-invoice-accessibility.md).

## Histórico — retomada após #485/#487/#488 — 23/10/2026 (Brasília)

- Main conferida: `e913df2a4b114810f1fda0dfd67fd9d7f75a6a3d`, merge #488.
- **Cobertura horizontal 26/26 integrada** pelo #485 (`2b46df7e`), complementando
  #484 (`1cd0543d`). Não repetir A0–A9 ou B1–B4 sem mudança material.
- #487 integrou fast-uri 3.1.9 e bundle Ajv reconstruído (`77388ad5`). Consulta
  Vercel nesta retomada confirmou esse SHA em Production READY,
  `dpl_EFRnrhgrNbBr27TDJ9oTcyMdcThY`; não antecipar publicação do merge seguinte.
- #488 é somente instrumento de teste + relatório. Seis workflows verdes no HEAD
  `f544a65a`; log original do ciclo `40043664844` / job `120720294826`: **20 pass,
  1 flaky** (timeout de login/prontidão no spec de reanálise, antes dos cenários
  alterados). Os dois perfis da caracterização passaram sem retry. Não afirmar
  causa do timeout ou correção da divergência histórica por esses resultados.
- F03 (#460 Caso A) passa a **aguardar recorrência capturada**. Sem polling novo,
  modificação funcional ou repetição de testes até produzir falha.
- [Matriz única](TECHNOLOGY_CAPABILITIES_TRACKER.md): F13/F15 reconciliadas com os
  merges; próxima rodada escolhida **F06**, uma jornada com estados, teclado e
  zoom. Ainda não executada. F01/F02 continuam condicionadas; não concentrar
  novamente todo o programa no A9.

As seções abaixo são checkpoints datados: frases sobre candidatos, 17/26 ou
aprovação pendente não substituem o estado acima e o remoto atual.

## Histórico — checkpoint de cobertura pós-upgrade e integração documental — 23/10/2026

A [auditoria e a matriz de governança A0–A9 do PR #484](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/484)
foram **integradas** na `main` pelo commit
`1cd0543db00585fe7d0e979fa685c6415480c629`, com cinco workflows de
GitHub aprovados no HEAD final do candidato (homologação pré-Production,
ciclos financeiros reais, confiabilidade, CodeQL e validação principal).
**O erro de Preview Vercel foi quota de deployments gratuitos (>100/dia)**,
não comprovação de falha de código; não afirmar READY do novo SHA sem
consultar Vercel/alias novamente.

**Nova rodada B1–B4 (nesta branch candidata; não presumir merge):**
[matriz viva](TECHNOLOGY_CAPABILITIES_TRACKER.md) foi reconciliada para
**26/26 dependências com decisão final de triagem de capacidades**, divididas
entre [9 verificações novas](audits/2026-10-23-capability-triage-b1-b3.md) e
[17 decisões reconciliadas com A0/código](audits/2026-10-23-capability-triage-b4.md).
Essa conclusão é de **cobertura horizontal de oportunidades**, não das
investigações aprofundadas F01–F15, nem prova de ganho de performance no
produto. As frentes permanecem com próximos passos/condições de retomada
na matriz. Não criar 26 PRs nem habilitar funcionalidades por novidade.

**Mudança executável isolada do candidato:** adicionar `artifacts/tooling/`
ao `.gitignore` e testar a exclusão dirigida em
`tests/unit/tooling-contract.test.js`. Isso resolve o apontamento conhecido
do [review #475](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/475#discussion_r4356581142);
não modifica runtime, Supabase, Auth/RLS, financeiro, CSS ou workflows.
**Homologação/merge próprios desta rodada devem ser aferidos pelo SHA final.**
A próxima intervenção de produto deve ser escolhida pela evidência humana,
conforme [issue #481](https://github.com/WilsonMPeixoto-2/RADARPDDE/issues/481),
sem reabrir B1–B4 ou A9 automaticamente.

---

## Estado consolidado após a pesquisa de capacidades — 23/10/2026

> **Leitura de retomada após os merges #482/#483.** A baseline remota conferida antes
> desta reconciliação documental foi `main@fef3e7834edefbe178e241c4957c52fa781bf877`
> (merge #483). Este SHA **não** é declaração do HEAD futuro após o próprio
> merge documental: revalidar `main` e Production ao iniciar nova intervenção.
> As seções abaixo intituladas **Histórico** preservam momentos anteriores.

**Roteiro operacional de cobertura e aprofundamentos (adotado em 23/10):**
[registro vivo das 26 dependências, lotes B1–B4 e carteira F01–F15](TECHNOLOGY_CAPABILITIES_TRACKER.md).
O inventário formal parte de **26/26 dependências identificadas**, das quais
**17/26 têm triagem A0 específica ou compartilhada e 9/26 exigem triagem
individual adicional**; **nenhuma linha é contada como formalmente encerrada
até receber decisão final e fonte neste novo registro**. T0/T1/T2 denotam
**maturidade da evidência**, não progresso de implementação. Evitar aprofundar
indefinidamente uma biblioteca enquanto outra deixa de ser avaliada; manter
uma frente principal ativa e uma condição verificável de retomada para as
demais. [Issue estratégica #481](https://github.com/WilsonMPeixoto-2/RADARPDDE/issues/481).
Não criar 26 PRs nem alterar produto por consequência automática dessa matriz.

**Auditoria aprofundada da continuidade:**
[decisões, mudanças de direção, contraprovas e testes de 22–23/10](audits/2026-10-23-modernization-decision-trace.md).
**Leia esse documento antes de reabrir pesquisa ou planejar qualquer nova
implementação do programa [#481](https://github.com/WilsonMPeixoto-2/RADARPDDE/issues/481).**
Ele é uma auditoria datada, **não** altera o modelo funcional, as ADRs ou as
regras dos usuários. A matriz A0–A9 não substitui a ordem das quatro prioridades
registradas na issue #481.

- **#478 integrado** por `ea00ca5409e24158a904d2a754803f953eeed2a0`,
  com quatro arquivos Markdown no **diff efetivo da main**, depois de #479/#480.
  A frase histórica abaixo “#478 em validação” está superada.
- **#482 integrado** por `c5f6e5afd66a82516461344a92d06cc6ad4c2c4e`:
  A9 fechado **como pesquisa instrumental**, com três amostras iniciais, seis
  cliques Event Timing e trace adicional. Nenhuma correção de sincronização,
  performance, CSS, SQL, Auth/RLS ou lógica fiscal foi implementada.
- **#483 integrado** por `fef3e7834edefbe178e241c4957c52fa781bf877`:
  hotfix isolado de Puppeteer/Chromium BiDi/Zod após detecção de advisory
  de segurança no push posterior ao #482. **19/19 workflows** do candidato
  aprovados, inclusive saúde de dependências com auditoria fresca e 0
  vulnerabilidades; sem alteração de produto.
- **Vercel Production:** consulta de 23/10 confirmou deployment
  `dpl_5z5FpyX9J2zePoTQAMLAwVSUQx56` **READY**, domínio
  `radarpdde-fix.vercel.app` ligado ao SHA de #483 naquele momento.
  Um novo commit meramente documental poderá originar outro deployment.
  READY não equivale a teste de pessoa autenticada nem a SLO de desempenho.
- **Pendências autônomas:** [#460 Caso A](https://github.com/WilsonMPeixoto-2/RADARPDDE/issues/460)
  (prontidão/projeção após reload), [#446](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/446)
  e [#447](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/447)
  (diagnósticos Draft). O A9 separou custo de apresentação de clique no
  SwiftShader da releitura global posterior por `MISSING_BASELINE_COVERAGE`;
  **não** comprovou correção para nenhum desses temas.
- **Issue #481 permanece aberta** como roteiro estratégico original. Nenhum
  handoff funcional novo está designado por esta atualização documental.
  Limites/suspeitas adicionais, incluindo `artifacts/tooling/` não ignorado
  pelo Git e incerteza sobre required checks, estão no relatório aprofundado;
  não os promover a implementação automaticamente.

---

## Histórico da modernização antes dos merges #478/#482/#483 — 23/10/2026

Este checkpoint sucede o encerramento da CLI abaixo. A baseline verificada desta
retomada avançou até `main@3949c7b89c23901ac84ced2b681a3c3322efb96a`
(merge do #480). Confirmar o remoto antes de reutilizar SHAs, checks ou deployments.

- **#474 integrado:** nome acessível de “Mais filtros” corrigido, merge
  `78227c8744519d1357dc97d39207fe0b3b27b79c`. Não repetir a correção Axe.
- **#476 integrado:** classificação observacional de impacto da CI,
  `8795f1e384b858e52b3ba4ca56ae54c58508161c`; não dispensava testes.
- **#477 integrado:** redução de um job somente para relatórios Markdown diretos
  em `docs/audits/*.md`, merge `fdb522de8840e860845eb6596bc577a9aee77a2d`.
  Nove workflows aprovados; o próprio candidato executou os **21 ciclos reais**.
  O PR documental #478 provou o check original bem-sucedido com passos pesados
  pulados: **342 s → 11 s**, uma amostra por caminho, somente nesse job.
- **#475 integrado:** `npm run analyze:unused:deep` é opt-in, sem exclusão de
  código ou gate obrigatório. **18/18 workflows** aprovados após uma única
  repetição dos dois jobs inicialmente falhos. As ocorrências e limites de
  causalidade permanecem no [relatório de continuidade](audits/2026-10-23-modernization-continuity-review.md).
- **#479 integrado:** contrato JavaScript tipado de identidade no consumidor
  fiscal, merge `3a6860a5a3b86172b4746c6c3275cac1c4d0ced4`. Uma nova etapa
  curta do gate `Validar RADAR PDDE` compila a fronteira TypeScript delimitada;
  **29 checks aprovados/2 skips** no PR e **11 aprovados/2 skips** no push.
  Contraprova TS2551 com erro de método inexistente e 7 testes de identidade.
  Não confundir com o **TypeScript A4 amplo**, que continua experimental,
  sem tipagem obrigatória de todo o InvoiceService.
- **#480 integrado:** captura E2E de notas fiscais passa a exigir que os botões
  `Adicionar Nota` e `Registrar despesa a identificar` caibam integralmente
  na viewport, em vez de exigir a borda inteira do painel. Merge
  `3949c7b89c23901ac84ced2b681a3c3322efb96a`, **17 checks aprovados/2 skips**
  no PR e **21/21 ciclos financeiros com Supabase real**. Não alterou produto,
  banco, Auth, RLS, CSS ou regras de despesa. A falha anterior do retry serial
  não foi corrigida por alteração de fixture; só não reapareceu no teste verde.
- **#478 ainda documental em validação:** a falha do HEAD anterior no teste
  visual foi reproduzida e tratada exclusivamente pelo #480. O relatório
  histórico [de continuidade](audits/2026-10-23-modernization-continuity-review.md)
  preserva o estado dos experimentos A0–A6 antes desses merges.

A documentação e os pilotos A0–A4 do outro agente permanecem na branch
`docs/audit-capacidades-pacotes-out2026@82ae7162` e em
`experiment/capabilities-a4-ts-knip-20261023`. São fontes de evidência; não fazer
merge integral dessas branches. #446/#447 e Caso A da #460 continuam separados.
Nenhum handoff de implementação novo foi designado por este checkpoint.

A Vercel confirmou Production `READY` após #479 no deployment
`dpl_J9twqyxfwcdxp7nQfqKuTdvSzs6d`, domínio oficial ligado ao SHA
`3a6860a5a3b86172b4746c6c3275cac1c4d0ced4`. O merge #480 iniciou outro
build para `3949c7b...`; verificar a conclusão e o alias no remoto antes de
atribuir `READY` a esse commit. READY não equivale a uma sessão humana
Production autenticada. Nenhuma mudança de schema, RLS, Auth, dados
institucionais ou regra de negócio foi necessária nesta retomada. A CLI #472
e a limitação de senhas vazadas premium permanecem encerradas.

## Histórico: encerramento do #472 — 22/10/2026

> **PORTA DE ENTRADA PARA AGENTES.** Este checkpoint é posterior aos registros
> históricos abaixo e prevalece sobre mensagens "Draft", "aguardando CI" ou
> versões anteriores citadas nesses registros. Em caso de nova alteração na
> `main`, conferir GitHub, Vercel e Supabase antes de reutilizar SHAs.
> A documentação é uma fotografia verificável, não uma autorização de escrita.

| Fronteira | Estado conferido no encerramento da CLI |
|---|---|
| `main` após [PR #472](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/472) | **`caf2de3e583a75f61ac3bbdaecc4f9827f15bddc`**; 2.121.0 em `package.json` e lockfile |
| Vercel Production | **`dpl_3yrGPc9tfMyyFsXrMzvRhxJP7dJs`**, `READY`, alias `radarpdde-fix.vercel.app` conferido no mesmo SHA |
| Supabase institucional | Projeto `scnryinorqeucbfkioxo` **ACTIVE_HEALTHY**, PostgreSQL **17.11.0.003**; **nenhuma migration nem alteração de permissões** nesta manutenção |
| SDK/runtime | `@supabase/supabase-js` **2.118.0**, Node **24.x**; aplicação permanece HTML/JavaScript vanilla |
| Runner oficial | Ubuntu **26.04**; a comparação 24/26 é diagnóstica, não o ambiente canônico |
| CLI local/testes | **2.121.0** com `[api] auto_expose_new_tables = false`; **674/674 pgTAP** na célula homologada, migrations/SQL/Auth/RLS preservados |
| Próximo trabalho | **Nenhum handoff de execução novo**; as frentes de desempenho e UX são separadas desta manutenção |

**Homologação encerrada:** o commit candidato `e44dd96fbde86c8914838d031a7b7dc853adc33f`
concluiu **19/19 workflows aprovados, zero falhas**, incluindo Auth/RLS,
Edge, tipos, 21 ciclos funcionais, backup/restauração, duas sessões/Realtime,
visual, E2E desktop e benchmark operacional. [Experimento causal 2×2](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39830514391):
CLI 2.114.0 com chave ausente/false e CLI 2.121.0 com `false` passaram
**674/674**; 2.121.0 com chave ausente reproduziu **somente as falhas 32/33**.
A diferença nasce **antes das migrations do RADAR**. Essas provas não devem
ser refeitas como nova investigação de regressão.
[Detalhes e limitações](evidence/2026-10-22-supabase-cli-grants/README.md).

**Pós-merge:** os **8/8 workflows de `push`** do SHA `caf2de3e583a75f61ac3bbdaecc4f9827f15bddc`
aprovaram, incluindo [monitoramento de Production](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39864970805),
[homologação pública Supabase](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39864970790),
[Supabase readiness](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39864970808),
[regressão visual](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39864970756),
[validação principal](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39864970776), Lighthouse,
CodeQL e dependências. Vercel confirmou alias/commit `READY` e Supabase
`ACTIVE_HEALTHY`. **Este é o deployment do merge funcional/tooling**:
uma atualização documental posterior pode criar outro deployment no mesmo
código; registrar seu SHA separadamente sem recriar provas de negócio.

**Retomadas indevidas a evitar:** o MSW 3 (#443) já estava integrado, com
19/19 workflows do candidato e 7/7 checks de push; seu
[encerramento documental imutável](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/678d83692ed526bf01bfedf18eca0b5e227ce96c/docs/evidence/2026-10-21-msw3-release.md)
vive em **commit separado**, não na `main`. O #379 e as investigações antigas
de grants foram superados pela prova causal do #472.
Os PRs [#446](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/446)/[#447](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/447)
continuam diagnósticos Draft sem otimização integrada; na
[issue #460](https://github.com/WilsonMPeixoto-2/RADARPDDE/issues/460), o Caso B foi corrigido pelo #463,
mas a hipótese de prontidão/hidratação do Caso A não foi encerrada.
Indicadores mensais e análise ampla de experiência do usuário não foram
homologados por esta atualização de tooling.

**Critério operacional:** não inferir que atualização da CLI gerou ganho de
fluidez, nem concluir UX apenas com CI verde. Preservar a comparação
semântica do typegen (tipos/colunas/assinaturas/obrigatoriedade) e
testes pgTAP originais; diferenças cosméticas de geração de tipos não
justificam mudanças de regras ou permissões de Production.

---

## Histórico do candidato CLI #472 — 22/10/2026 (superado pelo merge acima)

**Candidata desta árvore: CLI 2.121.0, PR #472, sobre main `84e793ed`.** A causa das falhas pgTAP 32/33 foi isolada: a chave `api.auto_expose_new_tables` ausente mudou de comportamento entre 2.114 e 2.121. A matriz nativa de quatro stacks do [run 39830514391](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39830514391) reproduziu 672/674 apenas em 2.121 sem chave; as outras três combinações passaram 674/674.

A candidata explicita `false`, preservando as ACLs locais da baseline e todas as asserções SQL. Não altera migrations, permissões hospedadas nem produto. O teste de versão e a reserva de portas do readiness acompanham a dependência. [Causa, fontes, resultados e limites](evidence/2026-10-22-supabase-cli-grants/README.md). Localmente, 1.369 unitários/8 integrações e readiness passaram; homologação remota final, merge e publicação devem ser confirmados no SHA do #472.

O MSW #443 já foi integrado em `84e793ed`; seu bloco abaixo preserva a homologação da árvore anterior. Production foi verificada saudável após o upgrade PostgreSQL 17.11 feito pelo proprietário, com [evidência remota](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/7e2e8812c53e1c8d172dcfb1ee2ebf081b40e7b2/docs/evidence/2026-10-22-supabase-postgres-17-11/README.md). Esta rodada não retoma desempenho, #460 ou indicadores mensais.

## Histórico da avaliação MSW — 21/10/2026 (superado pelo merge #443)

**Contrato desta árvore:** MSW **3.0.3** no [PR #443](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/443), sobre `main@c480e244`, após o encerramento de #464/#468/#469/#470/#471. O único consumidor é a suíte Node de falhas remotas; nenhuma fonte de produto, worker de navegador, regra, migration, Auth/RLS ou workflow foi alterado.

- A versão 3 renomeou `onUnhandledRequest` para `onUnhandledFrame`. A chave antiga é silenciosamente ignorada. Uma sonda HTTP local com controle de transporte passou em MSW 2, falhou em MSW 3 sem adaptação e voltou a passar com a nova chave: os quatro cenários originais não detectavam essa perda de proteção.
- Instalação limpa, **1.369 unitários e 8 integrações** sem falhas/ignorados, lint, tipos, gerados e arquitetura (191 módulos/276 dependências) aprovados localmente. Não transportar esses resultados para outra árvore nem considerar a CI antiga do Dependabot suficiente.
- [Evidência e limites](evidence/2026-10-21-msw3-network-harness.md). CI final, merge e publicação devem ser conferidos pelo SHA no próprio #443; este bloco não afirma uma publicação ainda não observada.
- As demais dependências diretas já estão atuais para Node 24, conforme consulta datada. `@types/node` 26 não acompanha o runtime canônico; CLI Supabase/paridade de grants continua separada. Os diagnósticos de desempenho, a #460 e os indicadores mensais não foram retomados.

## Manutenção anterior de tooling — concluída em 21/10/2026

O checkpoint a seguir descreve a rodada integrada em `c480e2445e1ddbdbe91369dfb7f1182a7d73a944`: Production READY, smoke público aprovado e 7/7 workflows de push pós-merge. [Encerramento versionado](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/00680913ddb0e5e4483c72a4f50be3a0c30c5d4b/docs/evidence/2026-10-21-analysis-tooling-release.md), incluindo os resultados iniciais dos jobs repetidos. As referências abaixo a MSW como frente separada pertencem àquela rodada e não são veto a esta avaliação isolada.

## Histórico da continuação de tooling — 21/10/2026 (merges concluídos)

**Versões desta árvore:** dependency-cruiser **18.7.0** (#469), ESLint **10.13.0** (#470) e Knip **6.42.1** (#471), mantendo Prettier 3.9.10, Playwright 1.64.1, Axe 4.14.0, SDK Supabase 2.118.0, CLI 2.114.0 e Node 24. São atualizações de análise, sem alteração nas regras, configurações, scripts, ignores ou runtime do site. Não representam correção nem ganho medido de fluidez.

- **Entregas anteriores concluídas:** #469 integrado em `8f8e5f996c117bbb2925d5b0cfbcdaafbb1e8b7c`; #470 em `6a6dab30e92eb9ae12d9d84b153b68618192fb74`. Ambos concluíram 19/19 workflows. O #469 teve timeout inicial de prontidão após login (20 cenários passaram); a única repetição do job concluiu 21/21, sem mudanças de produto, teste ou timeout. Isso não encerra a causa da intermitência.
- **Composição do #471:** a primeira versão isolada `e9f72342` concluiu 19/19 workflows. A reconciliação com a main acima preservou as versões de ESLint e Knip no mesmo contrato, sem retirar asserções. Os resultados finais de CI e publicação da composição são identificados por SHA no [PR #471](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/471), não pelo verde da versão inicial.
- **Prova local integrada:** instalação limpa, `test:readiness` (1.368 unitários e 8 integrações sem falhas/ignorados), Knip real, lint, tipos, artefatos e arquitetura aprovados. Arquitetura permaneceu em 191 módulos/276 dependências; diagnósticos de ESLint e saída do Knip foram preservados. Configurações não foram relaxadas para homologar ferramentas.
- **Evidências datadas:** [dependency-cruiser](evidence/2026-10-21-dependency-cruiser-18-7.md), [ESLint](evidence/2026-10-21-eslint-10-13.md) e [Knip/composição](evidence/2026-10-21-knip-6-42.md). Resultados de candidatos não substituem a conferência do deployment efetivamente publicado. O último checkpoint de Production anterior a esta continuação está preservado abaixo; revalidar o manifesto ao vivo.
- **Fronteiras:** MSW 3, CLI Supabase/paridade de grants, manutenção PostgreSQL e novos recursos de plataforma continuam separados. #446/#447 são diagnósticos, Caso A da #460 continua aberto e indicadores mensais permanecem suspensos. Nenhuma dessas frentes foi retomada por esta manutenção.

## Publicação anterior e reconciliação — 21/10/2026 (checkpoint datado)

**Checkpoint de publicação às 20:41 UTC:** `main@855fa0d71322dd133dd9f41ddbf36daba10d513c`, após integração do Axe #464. Prettier #462, Actions #444, SDK #457, medição E2E #463, Playwright #461, reserva de portas #467 e acessibilidade do Dashboard #466 também foram integrados. Não retomar esses PRs como candidatos pendentes.

- **Versões na main:** Prettier 3.9.10, Supabase JS 2.118.0, Playwright 1.64.1 e Axe 4.14.0. Node 24 e CLI Supabase 2.114.0 preservados. As Actions continuam fixadas em SHA.
- **Publicação verificada em 21/10, após #464:** Vercel `dpl_FGfg4ffwqBXJqN4RW9bVwKMy91bV`, READY às 20:41:41.654 UTC, domínio e manifesto públicos HTTP 200 no SHA `855fa0d71322dd133dd9f41ddbf36daba10d513c`. Bundle público 2.118.0 com hash homologado; Edge Function `team-account-management` ACTIVE v341, SDK 2.118.0 e `verify_jwt=true`, fonte `index.ts` idêntica à main. São leituras de versão/publicação, não jornada autenticada humana nem CRUD institucional. Revalidar esses identificadores antes de depender deles em outra entrega.
- **CI do Axe:** HEAD `daccec00f795d83f68fd8f57c1e7aeeb84529706`, 19/19 workflows aprovados. [E2E 39666305743](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39666305743): 226 aprovados, 68 pulados, nenhuma falha, incluindo scan Axe 4.14.0 e contrato dos cinco cartões. [Uso real 39666305795](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39666305795): ambas as variantes e comparador concluídos; 10 advertências diagnósticas de custo, sem budgets estabelecidos e com baseline histórica #408. Não atribuir ganho de fluidez ao upgrade do scanner.
- **Instrumento e produto foram separados:** #463 corrigiu a medição da primeira linha textual do modal, sem CSS/tolerância artificial; #466 corrigiu o nome acessível dos cartões preservando filtros e estilo; #467 reservou portas no runner descartável, sem alteração de banco ou runtime. O Caso B da #460 está resolvido; o Caso A de prontidão/hidratação após reload continua aberto.
- **Fila daquele momento:** dependency-cruiser, ESLint e Knip ainda estavam em avaliação; esse estado foi sucedido pela continuação acima. MSW 3, CLI Supabase, PostgreSQL hospedado, credenciais e recursos pagos permanecem frentes separadas.
- **Frentes preservadas:** #446/#447 continuam diagnósticos Draft, não correções aprovadas de desempenho; indicadores mensais permanecem suspensos. Esta manutenção não reabre auditoria funcional nem encerra as hipóteses sistêmicas.

[Evidência e proveniência da reconciliação](evidence/2026-10-21-tooling-mobile-reconciliation.md). Não há handoff de execução corrente designado; os checkpoints de candidatos abaixo são históricos, superados pelo código e pelos merges relacionados acima.

## Histórico do candidato SDK — 21/10/2026 (superado pelo merge #457)

O [checkpoint original](evidence/2026-10-21-supabase-sdk-update.md) preserva os RED/GREEN locais e os limites anteriores à publicação. O #457 foi integrado em `3ca37a5d23481f9f2893dade07bb1d415bd15821` após 20/20 workflows do HEAD reconciliado `6e649fc4dae015a49b5691236a2eddf8db4e7065`; a Edge Function hospedada foi conferida explicitamente. Menções a candidato/Draft/aguardar CI nesse arquivo descrevem sua data, não a fila atual.

## Histórico da manutenção inicial — 20–21/10/2026 (superado pelos merges)

A baseline inicial era `d1f1dad60778c1b8f67bb660e8ad06736b9ab219`. [Evidência local original](evidence/2026-10-21-tooling-refresh.md) e [checkpoint remoto imutável `91cc1783`](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/91cc1783640f5551df34d07b9e74ca563d45aa66/docs/evidence/2026-10-21-tooling-refresh-final.md) preservam os resultados, falhas iniciais e repetições daquela rodada. O Playwright inicialmente permaneceu Draft por #460; após #463, o HEAD reconciliado passou 19/19 workflows e foi integrado em #461. Não repetir as correções nem reutilizar o estado pendente desse momento como descrição da main.

## Encerramento da ordenação do Prontuário e CI — 19/10/2026

**Checkpoint histórico de encerramento em 19/10.** A entrega continua encerrada; versões, PRs e publicações posteriores são descritos no checkpoint de 21/10 acima. Não há handoff de execução corrente designado; o handoff da Etapa 5 preserva evidências históricas do #438.

- **Ordenação do Prontuário:** [PR #448](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/448) integrado em `55a3bf8df8e9ff130102bbca681c21d6247c9596`, candidato `d7bcc2f0bf5aec00024a8e8d23fcdf96da08745d`. Básico → Qualidade → Equidade; Conectada antes de Adolescências quando ambas presentes. Critérios de avaliação, persistência, Auth/RLS, SQL e carregamento operacional preservados.
- **Prova funcional:** 12/12 workflows do candidato concluídos com sucesso; [E2E final](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39231461006), job `118042343723`, com 225 aprovados e 68 ignorados; [ciclo funcional](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39231460958), job `117993810462`, com 21/21 aprovados após repetição isolada. O E2E dirigido usa oito programas sintéticos, opera bonificação/análise, troca competências, verifica foco/rolagem e ausência de novas movimentações em grade já ordenada. Capturas reais dos quatro blocos foram abertas e inspecionadas. Não houve Preview interativo READY; não confundir a inspeção das jornadas Playwright com sessão interativa independente em Preview.
- **Publicação da entrega visual:** deployment `dpl_8Gstvi8Z669ocy4v7gYcvn6jVyty`, READY no merge acima. Commits documentais posteriores podem avançar main/manifesto sem mudar o runtime; revalidar o ambiente ao vivo.
- **CI:** #449, #451, #454, #450 e #455 integrados; #455 em `fcf4eda47196b4e5fd9730d433abe21fa8099edb`, 29/29 workflows concluídos com sucesso, com repetições isoladas documentadas. Runners Ubuntu 26.04; CLI Supabase 2.114.0 preservada. O #455 também reserva 54320–54323 fora das portas efêmeras dos runners descartáveis, preservando reservas existentes.
- **Residuais dos testes:** prontidão após reload, captura geométrica durante reposicionamento e retry de suíte serial que reencontra fixtures já usadas continuam pontos específicos de fragilidade; não afrouxar asserções nem alterar produto para fazer CI passar. No #448, o primeiro ciclo falhou numa captura com painel parcialmente fora do viewport e o retry serial reencontrou dados anteriores; a repetição do job em ambiente novo passou. O primeiro E2E completo falhou na geometria de um modal de Despesa a identificar e seu retry interno falhou no fechamento do modal; o job final passou sem modificar código, CSS, tolerâncias ou timeouts. Os três testes específicos da ordenação passaram também na execução inicial. Esses resultados não encerram a causa completa das intermitências. O comparativo de volume do #455 registrou nove advertências diagnósticas e orçamentos de custo não estabelecidos; sucesso de workflow não certifica performance global.
- **Desempenho sistêmico:** os Drafts #446/#447 preservam evidências de clonagem, debounce, fallback por cobertura e renders. São diagnósticos e testes de caracterização, não correções aprovadas. Antes de escolher a primeira otimização, reconciliar os testes úteis com esta base e medir a massa efetivamente residente e o caminho crítico em jornadas equivalentes; não transplantar os workflows antigos nem declarar regressão apenas com ensaios sintéticos.
- **Paridade service_role:** permanece a decisão pendente descrita na [auditoria](audits/2026-10-18-supabase-cli-rls-parity.md). Não atualizar CLI, alterar grants/RLS ou relaxar pgTAP antes de reconciliar o contrato desejado com o banco efetivo.
- **Indicadores mensais:** a correção das bolinhas históricas e o novo aviso de Pendências permanecem suspensos e separados. O merge do #448 não autoriza essa implementação.

**Recuperação:** a custódia externa permanente do backup cifrado e a disponibilidade da senha histórica permanecem pendentes de confirmação operacional; não expor credenciais nem presumir posse a partir de um ensaio de restauração aprovado.

Nenhuma escrita de teste em Production, migration ou alteração de privilégios foi feita nesta entrega. A frente visual #448 está encerrada; os handoffs anteriores não constituem autorização para reabrir auditoria ampla ou modificar sincronização.

---

## Histórico de infraestrutura CI — 18/10/2026 (superado pelo encerramento acima)

**Correção já integrada à main:** [PR #449](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/449), commit de merge `aac142453d3fad112e3b3c8caba177aad87d9697`. O erro externo `toomanyrequests` em `postgres-meta:v0.97.0` foi corrigido com `SUPABASE_INTERNAL_IMAGE_REGISTRY: ghcr.io` **somente** nos steps de `gen types --local` dos dois workflows. CLI Supabase 2.114.0, SDK 2.117.3, Node 24, RLS e migrations preservados. Evidências: [readiness completo](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39166595283), [homologação pré-Production](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39166595305), [E2E](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/39166595236), todos aprovados (E2E após retry por falha geométrica antiga independente). Ver [runbook canônico de CI](runbooks/CI_TOOLCHAIN_REGISTRY.md).

**Frente visual em andamento e separada:** [PR #448](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/448), reordenação visual dos programas no Prontuário, permanece Draft em 18/10; agente Work está preparando provas de controles/foco/rolagem, algumas ainda não publicadas na branch. **Não tocar nessa branch nem inferir homologação de testes locais não publicados.** A integração do #449 não homologa automaticamente o #448. Nenhum deploy de Production decorre deste checkpoint.

**Atualização Ubuntu/GitHub Actions, 18/10:** conforme [migração oficial do GitHub para Ubuntu 26.04](https://github.blog/changelog/2026-09-17-ubuntu-26-generally-available-and-latest-migration/), o [PR #451](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/451) foi integrado (`aa7e14c96ed375227bf4622ef6411c4b86c31f07`, 15/15 workflows verdes), seguido do [PR #454](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/454) (`384a8d80bd34b663153a5b5aeb985bbb93f51c8d`, 16/16 workflows verdes), que homologou em Ubuntu **26.04** os 17 jobs críticos, incluindo pgTAP, Auth/RLS, Playwright e homologação integral. O [PR #455](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/455) finaliza a migração dos 32 workflows restantes, sujeito aos próprios gates antes de integrar. Teste comparativo 24/26 preservado. Não regredir automaticamente para runner antigo ou ampliar versões de CLI sem contraprova.

**Contraprova de paridade RLS de 18/10:** [experimento #452](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/452) comparou 2.114.0 (674/674 pgTAP PASS) e 2.121.0 (672/674, testes 32/33 de service_role). **Nova leitura em Supabase Production confirmou que service_role possui DELETE nas duas tabelas**, enquanto os testes exigem ausência do grant. A migration de bootstrap concede SELECT/INSERT/UPDATE, sem REVOKE explícito de DELETE anterior. Logo, o vermelho da 2.121.0 **não comprova regressão da CLI**; há divergência entre teste e grants reais a reconciliar, sem alteração em Production. A CLI 2.114.0 permanece fixa preventivamente; [PR #453](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/453) de bloqueio exato foi **encerrado sem merge**. Ler obrigatoriamente [auditoria de paridade](audits/2026-10-18-supabase-cli-rls-parity.md) antes de tentar upgrade, corrigir teste ou modificar RLS. [PR #451](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/451) de runners teve 15/15 workflows aprovados e foi integrado, assim como o #454, que passou 16/16, sem afetar a frente Work #448.

---

## Histórico após o PR #438 — publicado em 13/10/2026

**Etapa 5 encerrada no escopo delimitado das sete correções do Controlador.** Este bloco registra a entrega do #438 e não substitui o checkpoint de encerramento mais recente no topo. Não confundir a auditoria ampla A–N ou desempenho global com as sete entregas certificadas.

- **GitHub:** [PR #438](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/438) integrado. `main` em `05b27fcdd523dd42d33935d96a1a68314a2513ac`; árvore Git idêntica ao candidato homologado `61e93b7fda69a51d592e5e5c9056f0d16d82c4d5`.
- **CI:** 22/22 workflows de homologação aprovados no candidato; **11/11 pós-merge aprovados**. O fluxo Auth/CRUD completo foi testado em Supabase descartável, não com escrita institucional em Production.
- **Supabase Production (`scnryinorqeucbfkioxo`):** 61ª migration `20261011193500_inventory_terminal_delete_protection` aplicada previamente ao merge, [run `38472434475`](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/38472434475). Dois triggers novos mais o trigger anterior ativos; RLS e políticas preservadas; 163 escolas, zero vínculos NF–patrimônio órfãos; `production_integrity_check()` = `healthy`, zero inconsistências em 19 controles.
- **Vercel Production:** [deployment `dpl_8hczsN9GeFyq3PBL5fo526gQi3VG`](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/8hczsN9GeFyq3PBL5fo526gQi3VG), estado `READY`. Alias [radarpdde-fix.vercel.app](https://radarpdde-fix.vercel.app) e manifesto público confirmaram `05b27fcd...` e `supabase-production`.
- **Recuperação:** [backup lógico cifrado, restauração e descriptografia verificados no run `38471486995`](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/38471486995). Artefato `11852510513`, expira em **11/01/2027 às 21:33 UTC**; exige a **senha de banco vigente na data do backup**, também após eventual rotação. Custódia externa e posse da senha histórica ainda requerem confirmação operacional; detalhes no [runbook](runbooks/SUPABASE_MIGRATION_AND_ROLLBACK.md#10-a-backup-cifrado-da-production-no-release-do-pr-438).

**Importante:** as frases “Draft”, “sem merge”, “migration pendente”, “Production intacta” e “CI em andamento” nos checkpoints datados a seguir são **históricas e não descrevem o estado atual**. Nenhum teste adicional de performance/Realtime nem alteração funcional está autorizado por este encerramento.

---

## Histórico anterior ao merge do PR #438 (não vigente)

> Fechamento delimitado: requisitos e evidências no RELEASE_SCOPE_2026-10-13.md
> da pasta do handoff único. Frescor herdado não constitui regressão demonstrada
> do #438. Preservar sincronização vigente; próxima decisão é publicação das
> correções verificadas, com migration 61 controlada e CI final, sem nova bateria
> exploratória. Ajuste adicional apenas na saída temporária do script de auditoria.

> Checkpoint superveniente 13/10: comparação curta main/candidato concluída.
> Ambas convergem após 44 gravações; atualização remota chega a 23,67/24,85 s
> durante atividade contínua. Não demonstra regressão do #438. CI 99fa: 22 verdes;
> gate longo concluído com advertências, sem homologação geral de performance.
> Ver conclusão e limites no handoff único. PR permanece Draft, sem deploy.

> Checkpoint superveniente13/10: catálogo escolar permanece selecionável após
> limpar. Auth3/3,13E2E navegação (1skip mobile) e1.361 unitários aprovados.
> Três testes de retry tornados determinísticos após contraprova do relógio real;
> runtime Realtime intacto. CI/ comparação sustentada ainda pendentes; falha Docker
> separada de produto. Ler handoff único e classificação. PR438 Draft, sem merge.

## Histórico da Etapa 5 — auditoria operacional iniciada em 11/10/2026

**Checkpoint histórico de 12/10:** revisão do PR independente441 pelo agente principal,
sem subagentes. Correções de navegação, página tardia e seletor sem Pendências
consolidadas:1.359 unitários,24 E2E dirigidos (1skip mobile),3 jornadas Auth reais
aprovados. Retorno ao Prontuário corrigido causalmente. CI final pendente,438 Draft,
sem merge/deploy. Lentidão sistêmica e jornadas A–N não estão encerradas. Ler o
checkpoint datado do handoff histórico abaixo; detalhes históricos não certificam HEAD.

**Frente descrita naquele checkpoint:** jornadas A–N do Controlador, orientadas pela UI e experiência
real, após a modernização #433–#437. Não repetir certificação histórica nem
reimplementar #408/#410/#427/#429. **Handoff histórico daquela frente:**
[controller-journey/HANDOFF.md](audits/2026-10-11-controller-journey/HANDOFF.md).

Baseline revalidada: main `113841bda52ce3bbda228524daf9a7464f12b462`;
Production `dpl_Az4q8VTqmWdT8e5tMxYTGyKv7SHo`, READY no mesmo SHA;
Supabase Production com última migration `20261004210000`. Smoke público aprovado,
52 assets, leitura anônima bloqueada (401). Isso **não prova jornada autenticada**.

Preparação e limites: [ENVIRONMENT.md](audits/2026-10-11-controller-journey/ENVIRONMENT.md).
Contexto/invariantes dos PRs: [CONTEXT.md](audits/2026-10-11-controller-journey/CONTEXT.md).
Navegador real headed/ARIA/screenshot/CDP/MCP preparados em executor cloud;
Chrome pessoal depende de conexão no Desktop. Supabase descartável preparado,
com login local real, para históricos e patrimônio terminal. Após pausa para o
Chrome pessoal (extensão confirmada instalada), o usuário autorizou **continuar
neste ambiente cloud**: jornadas locais retomadas sem certificação de Production.
Configuração Codex portátil adicionada; transporte do navegador pessoal continua
não confirmado. No PR #438 há correções candidatas de identificação do documento
nos modais corretivos e instalação de ações após login tardio. RED causal,
GREEN Auth/RLS/RPC e revisão independente registrados em
[CAUSAL_FINDINGS.md](audits/2026-10-11-controller-journey/CAUSAL_FINDINGS.md).
**Naquele checkpoint, main e Production ainda estavam intactas.** A auditoria A–N e a certificação
visual/CI final continuam em andamento. Branch `audit/controller-journey-2026-10-11`.

Checkpoint de 11/10, 19:40 UTC: proteção de submit concorrente de contato e ajuste
dos três rodapés corretivos foram verificados em testes focados e UI Auth do
descartável. CI `6139fe79`: 18/19 verdes, um timeout legado não reproduzido em
main/candidato isolados. A auditoria confirmou exclusão de NF e bem Inventariada
pela ação ordinária; falha herdada da main e bloqueio para conclusão desta frente.
RED, logs sanitizados, novas jornadas e próximos passos constam do handoff único.
O PR #438 permanece Draft; nenhum merge/deploy desta auditoria foi realizado.

Checkpoint posterior, 11/10 às 22:45 Brasília: proteção terminal implementada no
serviço e na migration candidata 61, com 58 unitários dirigidos, 18 pgTAP causais,
41 arquivos pgTAP isolados, concorrência SQL e duas sessões Auth/UI aprovados.
CI do checkpoint 52efc260 terminou verde; a CI do novo candidato com migration
ainda precisa concluir. Handoff acima contém caminhos, limites e publicação pendente.

Os blocos seguintes são checkpoints datados anteriores. Prioridade “somente leitura”
do saneamento de 08/10 é contextualizada pela autorização superveniente da Etapa 5:
CRUD sintético reversível apenas com conta legitimamente autorizada; efeitos
irreversíveis permanecem no ambiente descartável. Não alterar registros reais.

---

## Atualização de dependências — 10/10/2026 (checkpoint atual)

**Etapas 0–4 encerradas e integradas à `main`, em PRs independentes:**
[#433](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/433) Knip `6.41.0`;
[#434](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/434) `@types/node` `24.19.2`;
[#435](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/435) `@supabase/supabase-js` `2.117.3` (bundle do navegador e import da Edge Function alinhados);
[#436](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/436) Playwright `1.64.0` (`@playwright/test`, `playwright` e `playwright-core`).
Todas as alterações foram integradas em **10/10/2026**; não houve mudança oportunista em regras de negócio, CSS, SQL ou permissões.

**Baseline técnica após o PR #436:** `main` `7fa7089e139bc6c96600d27642802aea0943d349`. **Production verificada:** deployment Vercel `dpl_CwjyM6xsLZhJeAikcWwG3wTsTvAW` (SHA `7fa7089e139bc6c96600d27642802aea0943d349`), `READY` no domínio `radarpdde-fix.vercel.app`. Node `24.x`, Supabase CLI `2.114.0` e MSW `2.15.0` mantidos.

**Ativações:** Knip já roda no workflow de dependências; TypeScript continua limitado ao escopo configurado; SDK do navegador usa o bundle regenerado; Playwright já instala o Chromium correspondente e produz traces/screenshots/vídeos. Novidades experimentais/opt-in não foram habilitadas sem necessidade comprovada. **Edge Function confirmada diretamente no Supabase Production**: `team-account-management` ACTIVE v323, import SDK `2.117.3` e `index.ts` idêntico ao da `main` (leitura em 10/10/2026).

**Documento de evidência e decisões:** [modernização de dependências 10/10/2026](audits/2026-10-10-modernizacao-dependencias-etapas-0-4.md), incluindo inventário integral das 25 dependências diretas, contagem da CI, diferenças entre benefícios automáticos e recursos opcionais, ressalvas e próximos passos.

**Próxima frente independente:** homologação das jornadas reais (Etapa 5), especialmente NF, Pendência, novo envio, reanálise, perfis simultâneos e persistência. A avaliação da eventual migração para **Node 26** ficará para depois, com experimento isolado. Não reabrir os PRs antigos de dependências para essa modernização.

---

## Estado vigente após saneamento documental — 08/10/2026

**Reconciliação formalmente encerrada:** o [PR #431](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/431) foi integrado na `main` em
`6e3b611698a024c6799aa377544961e5c2d1b0e3`, após seis workflows verdes.
O deployment Vercel Production `dpl_BLJAtPbhEoMDnxfnS3t4Q7zGggSY` está `READY` no mesmo SHA. O PR alterou apenas documentos e fontes da matriz funcional; **não modificou runtime, SQL, Auth/RLS, CSS ou regras de negócio**.

**Saneamento administrativo efetuado sem merge de código:** [#430](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/430) (duplicado documental), [#292](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/292) (diagnóstico visual histórico), [#395](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/395) (plano superado), [#407](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/407) e [#409](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/409) (candidatos experimentais substituídos pela arquitetura posterior). Os respectivos comentários preservam justificativas e evidências. **Fechar um PR não equivale a homologar hipóteses ou executar seu conteúdo.**

**PRs abertos que não devem ser encerrados por antiguidade:** #264 (manutenção ampla a reavaliar), #284 (readiness antigo pausado, com risco residual a examinar), #394 (indicadores históricos a reproduzir), #324 (Skill opcional a avaliar), #379/#414/#423/#424 (dependências a testar individualmente). A [classificação de 08/10](audits/2026-10-08-governanca-prs-pos431.md) é um checkpoint datado.

**Próxima prioridade de produto:** observação autenticada *somente de leitura*, em desktop, do drawer `PROD-UX-08` e dos indicadores históricos #394; documentar evidências e distinguir falha atual, já resolvida ou ainda não reproduzida. Depois qualificar risco efetivo de IDs gerados por horário/readiness e avaliar jornadas antes de propor melhorias. Não usar login incompleto, tela de acesso ou testes antigos como prova visual.

## Histórico da retomada documental anterior à integração do #431

**Base conferida em 08/10/2026:** main `a5a67d34b6dcab04903b6657fb9fa01f0aba9d11`,
merge do [PR #429](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/429).
Production `dpl_BW2hefHBNgc7Aq1R4j7wEBsfYE9K`, `READY`, no mesmo SHA.
São fatos datados, não constantes para futuras entregas.

**#410/#427/#428 e #429 estão encerrados.** O candidato final do #429,
`761560c056845f8b9dcaa017853d52f6dbfba76f`, concluiu nove workflows verdes,
incluindo o gate sustentado `37691286270`. O RED original e a contraprova
`37665993736` provaram a força causal do novo teste. A integração ocorreu em
07/10/2026 às 22:00:57 UTC. O deployment posterior publicou o merge normalmente;
o PR não mudou runtime, schema, Auth/RLS ou dependências.
O [handoff #429](handoff/2026-10-07-pr429-reconnect-proof.md) é histórico concluído.

**Prioridade daquele checkpoint (já concluída pelo #431):** reconciliar planos, demandas e documentação,
preservando regras posteriores e entregas já concluídas. O
[relatório de reconciliação](audits/2026-10-08-reconciliacao-planos-demandas.md)
registra evidências, limites e classificação dos PRs; não cria autoridade de negócio.

| Item | Situação e próximo passo |
|---|---|
| NAV-01/UX-04 do antigo #375 | Escopo original incorporado integralmente pelo #376, integrado em 26/09. Uma rodada de revalidação posterior não equivale a implementação pendente. |
| PROD-UX-08 — drawer desktop | Achado histórico a reproduzir na versão atual antes de corrigir. Não foi novamente homologado nesta reconciliação. |
| #394 — indicadores mensais históricos | Draft não integrado; verificar a leitura dos meses fora do contexto operacional atual antes de reaproveitar o candidato. |
| IDs persistentes e readiness sistêmico | Existem geradores por horário em DirectoryService e polling de instalação. Qualificar alcance e risco; não há incidente atual demonstrado nesta análise. A idempotência de NF já foi entregue. |
| Smoke autenticado #426 | Infraestrutura integrada; execução manual específica com conta real permanece adiada. Success de workflow não prova sozinho a identidade usada. |
| Fase D / planos antigos / #395 encerrado como histórico | Requalificar objetivos por entrega e residual. Não iniciar refatoração ou repetir performance por checklist histórico. |
| Evolução visual | Após a triagem, recuperar DESIGN_TOOLING.md e avaliar jornadas reais antes de escolher um piloto de superfície completa. |

Sequência posterior ao encerramento documental: observar drawer e indicadores
históricos → qualificar residuais técnicos → avaliar jornadas do produto e
selecionar a próxima entrega pelo impacto atual. Nenhuma alteração funcional
decorre apenas da existência de um documento antigo. Proteção patrimonial
adicional e anulação/transferência auditável continuam decisões separadas.
Naquele checkpoint não havia handoff corrente; a Etapa 5 foi designada posteriormente
e suas sete correções foram encerradas pelo #438. Esse encadeamento é histórico.

## Atualização canônica — sincronização agregada integrada e publicada

**Integração funcional verificada em 07/10:** [PR #427](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/427),
merge `09083d91227e3f136496e34a5eef3a0c1158fa78`. A árvore integrada é idêntica à do
candidato certificado `90414a8056bb5ac706a925376ead48681e014ec6`.
**Production de encerramento:** `dpl_5L41YQCcnLHnbE5kT4s5UtG6cvvg`, `READY`;
manifesto no merge acima, em `supabase-production`. O módulo publicado coincide
com a saída do build canônico. Commits exclusivamente documentais posteriores
podem avançar a main/deployment sem reabrir a entrega; revalidar esses fatos ao vivo.

**Frente de sincronização agregada encerrada.** Dashboard, Carteira e Competências
usam a fatia escolar existente para eventos conhecidos com cobertura segura.
O candidato final concluiu **14/14 workflows**, seis E2E nativos e a prova sustentada
de seis sessões/400 rodadas. Na jornada pareada de oito gestos, cada observador
passou de oito RPCs globais/133.356 bytes para oito escolares, zero globais e
53.362 bytes (aproximadamente 60% menos bytes). DOM/mutações não diminuíram;
não atribuir ganho de CPU ou percentual de Production a essa medição sintética.
O smoke público pós-merge confirmou 52 assets, RLS anônima `blocked-401` e preflight
das Edge Functions. Os **8/8 workflows pós-merge** concluíram com sucesso,
incluindo o contrato público de login/RLS/responsividade. [Evidências, certificação e limites](evidence/2026-10-07-aggregate-school-sync/README.md).

**Não há handoff corrente desta frente.** O [registro de 07/10](handoff/2026-10-07-aggregate-school-sync.md)
passa a histórico concluído; #407/#409 e checkpoints pré-merge do #410 não formam
fila de correções. #415, #422 e #426 permanecem integrados. O fallback global
continua necessário para contexto incerto, contatos, cobertura invalidada,
reconexão/eventos perdidos e união conservadora de várias escolas.

- **PR #410** permanece integrado no merge `33ebbf7310898e025a3ec2edc198d6ecd4ea40ac`. A simplificação de sincronização operacional por escola está publicada; validações pós-merge com perfil Controlador não detectaram regressão funcional conhecida.
- **PR #415** permanece a implementação canônica de observabilidade. O build Production injeta Vercel Web Analytics e Speed Insights sem framework adicional nem dependência de runtime. Preview/local não recebem a instrumentação.
- `/_vercel/speed-insights/script.js` e `/_vercel/insights/script.js` estão presentes no HTML de Production e responderam HTTP 200.
- **Web Analytics:** **ativo**. Em 07/10/2026, o painel autenticado da Vercel confirmou **1 visitante e 1 visualização de página nos últimos 7 dias**. A coleta já começou.
- **Speed Insights:** configurado e ativo para coleta de dados de campo. Os Core Web Vitals passarão a ganhar representatividade conforme usuários reais utilizem o RADAR; ausência de volume inicial não é pendência de configuração.
- O script oficial de Speed Insights ignora automação/headless (`navigator.webdriver`/Headless); Playwright e sandboxes não devem ser usados para fabricar amostras de campo.
- **Divergência conhecida do conector:** a chamada `count_pageviews` deste ambiente ainda pode responder `404 Web Analytics not found` mesmo com o painel Vercel mostrando Analytics ativo e dados registrados. Não interpretar esse erro isolado como desativação; enquanto persistir a divergência, o painel autenticado é a autoridade para o estado administrativo.
- **PR #416 do Vercel Agent:** permanece fechado sem merge. A dependência `@vercel/speed-insights` era redundante e não deve ser reintroduzida enquanto a integração HTML/vanilla vigente permanecer suficiente.
- **PR #422 — tooling/CI:** integrado em `e78a0e68c3b8d88303209549852d6d705d355421`. Foram atualizados ESLint `10.12.0`, Lighthouse `13.5.0`, Knip `6.40.0`, Acorn `8.19.0`, Stylelint `17.16.0` e eslint-plugin-playwright `2.12.1`. MSW permanece `2.15.0` e `@types/node` permanece na linha 24. O Supabase CLI `2.120.0` foi homologado e **reprovado** por repetir exatamente os testes pgTAP/RLS 32–33 de `service_role`; a versão canônica continua `2.114.0` e `2.120.0` foi adicionada ao bloqueio exato do Dependabot. Todos os 18 workflows do candidato final #422 concluíram verdes após a retirada da CLI reprovada.

**Resultado operacional:** a frente de observabilidade Vercel está concluída em configuração. Web Analytics já registra tráfego real; Speed Insights está apto a registrar métricas reais de performance à medida que houver navegação humana.

Referência operacional durável: [observabilidade Vercel](reference/VERCEL_OBSERVABILITY.md).

**Classe documental:** Canônico — estado mutável  
**Atualizado em:** 8 de outubro de 2026

## Histórico técnico do PR #410 — encerrado

> **Nota de validade:** esta seção preserva checkpoints anteriores ao merge do #410. Menções abaixo a PR em Draft, candidato remoto, handoff corrente ou etapas ainda pendentes pertencem ao histórico de execução e **não representam o estado atual**. O estado vigente está no bloco canônico acima.

**Retomada naquele checkpoint:** candidato remoto `d571a26a`, com aplicação e sincronização
escolar já implementadas. A revisão de 06/10 reproduziu cinco falhas de recuperação
e preservação do escopo global, mesmo com 57 contratos anteriores verdes.
[Evidência/decisão](evidence/2026-10-06-pr410-review/README.md). RED publicado em
`da5174ec`, seguido de GREEN local com política compartilhada de refresh e união
de escopos. GREEN funcional `a6a02120`: 1.294 unitários; 63 contratos + quatro E2E
reais no CI; readiness com 655 pgTAP e 17 Auth/RLS/frontend. Dois advisories de
desenvolvimento continuam bloqueando gates, com correções disponíveis. PR continua
Draft; ainda confrontar demais jobs e custo sustentado/cliente. Os parágrafos seguintes descrevem checkpoints
anteriores e não devem ser usados para reimplementar as etapas já entregues.

O usuário autorizou seguir a simplificação incremental em 04/10/2026. O [#410](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/410) parte da main pós-#408 (`d9bf67f7...`), também confirmada no manifesto Production. Continua Draft; não altera o ambiente publicado nesta etapa.

O handoff corrente é [início do #410](handoff/2026-10-04-pr410-start.md). O [plano executável](superpowers/plans/2026-10-04-operational-sync-simplification-implementation.md) registra caracterização, autoridade de rota, leitura/aplicação por escola, Realtime, fallback e remoção gradual de mecanismos. Primeiro incremento: Próxima unidade deve atualizar rota e escola visível pelo caminho canônico, com RED/GREEN de navegador.

O incremento de rota `d4a37d79...` concluiu 16 workflows verdes. A [caracterização
das seis coleções](evidence/2026-10-04-pr410-school-scope/README.md) avançou com
35 pgTAP locais e na pilha Supabase real (run `37200758428`, 566 pgTAP totais),
metadados/contagens somente de leitura em Production e mapa de
históricos, exclusões e projeções. Há contraprova de FK entre escolas permitida
pelo schema; não truncar esse vínculo na RPC futura. Contatos gerais têm cobertura
própria. O checkpoint de testes `1d13b02c...` concluiu 17 workflows com sucesso.

Incremento escolar candidato: migration `20261004132755`, RPC invoker sem consumo
no frontend, envelope/completude e fallback global para referências não isoláveis
nos dois sentidos. Provas locais: 81 pgTAP e 489 coberturas equivalentes sobre a
fixture de agregados históricos. [Evidências e limites](evidence/2026-10-04-pr410-school-rpc/README.md).
Certificação final no SHA `c29b1d55...`: **18 workflows verdes**, Supabase nativo
647 pgTAP/39 arquivos, 16 E2E Auth/RLS/frontend e 489 equivalências. Na comparação
final pareada, escola densa reduz p50 SQL em 41,0% e JSON em 96,1%. Os limites da
fixture e do custo SQL versus UI estão explícitos no relatório. Próximo incremento:
capacidade Repository e aplicação atômica por escola; novo Realtime ainda pendente.

#407 e #409 permanecem fontes de evidência. O #409 continua Draft: novos E2E de Realtime falharam no candidato `5553f130...`; o checkpoint `2d7706f3...` guarda erros e instruções. Não é base de implementação do #410. A aprovação da direção arquitetural não aprova migrations, cortes de recuperação ou merge antecipado.

As proteções do #408 são regressões obrigatórias. Os detalhes do design precisam provar escopo/históricos, exclusões, retorno autoritativo, origem da escrita e recuperação após suspensão. RPC, aplicação da fatia e sincronização dirigida já existem no candidato atual. Os checkpoints anteriores não certificam automaticamente sua composição final ou a prontidão de publicação.

## 1. Estado funcional corrente

**As Fases A, B e C estão encerradas.** A antiga Fase D não foi iniciada como pacote; seus objetivos devem ser reconciliados com #396/#410/#427 e os residuais descritos na retomada acima.

**A Fase 2 de autonomia dos Controladores e UX da retificação está encerrada, integrada e publicada.** O PR #404 foi mergeado em `de7bebb06b867ebd557ff83cd9194fe3d45f5903` e publicado no deployment Production `dpl_CLYY92KojCXpmQcL8xXQkmc3TdgG`, `READY`, com smoke HTTP 200 na raiz e em `/escolas/04.31.001`. A retificação de classificação permanece limitada ao histórico exclusivamente fiscal encerrado/cancelado e falha fechada diante de Pendência ativa, atividade/histórico de Assessoria, `a_identificar`, bem `Inventariada` ou versionamento desconhecido.

**A sincronização agregada está encerrada; não há handoff corrente operacional desta entrega.** Proteção patrimonial adicional e anulação/transferência auditável não integram essa entrega. As demandas de interface e os planos antigos seguem a classificação da retomada acima.

**O PR #397 — independência entre despesas e bonificação — permanece integrado e publicado.** A ADR-055 e a leitura contextual do #396 são preservadas. A [continuidade após o #397](handoff/2026-09-30-pos-publicacao-pr397-retomada.md) passou a contexto histórico desta entrega.

O encerramento da Fase 2 não homologa novamente PROD-UX-08 nem uma rodada posterior de navegação. O escopo original NAV-01/UX-04 entrou antes, pelo #376. #394, #395 e Fase D não são abertos automaticamente por aquela entrega.

Registro da publicação de 30/09/2026:

| Fronteira | Evidência confirmada |
|---|---|
| Candidato | `0e149e148ecef708db3ab05faf9c1b5e43338fe6`; 45 checks concluídos, 43 aprovados e dois skips condicionais de Preview, sem falhas |
| Integração | [PR #397](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/397), merge `a5e200e5c3d7955cea0a6122bde1904469771ac3`; árvore idêntica à do candidato |
| Supabase Production | As duas migrations `20260929213000_expense_bonification_independence` e `20260930003000_expense_verification_field_ownership` foram aplicadas em ordem; histórico 56 → 58; corpos e metadados das três funções conferidos |
| Vercel Production | `dpl_suHN66eJ41tsHKPmS5SAs6N7iJnu`, `READY`; manifesto no merge acima, em `supabase-production` |
| Interface real | Formulários de NF disponíveis com bonificação vazia, Não, N/A e contexto consolidado; formulário de `a_identificar` e ações após reload conferidos; formulários cancelados, sem novas despesas |

[Evidência da publicação, checks e limites](evidence/2026-09-30-pr397-production-release/README.md). Os 20 ciclos de gravação/edição/exclusão passaram em Supabase descartável real no candidato. Não houve ciclo CRUD em Production nesta publicação: não foi definido um contexto de teste. O smoke observacional não homologa os defeitos visuais preexistentes nem substitui esse ciclo de escrita.

A correção de dependências foi incorporada ao candidato com `npm audit` sem vulnerabilidades e sem troca de ExcelJS/Ajv/esbuild. O backup completo deixou de ser pré-requisito por instrução do usuário; a execução já iniciada também concluiu com `restoreVerified: true`, 57 tabelas conferidas e artefato cifrado preservado localmente. Nenhuma atividade adicional de backup ou repetição dos 45 gates permanece necessária para encerrar o #397.

Os SHAs e deployments acima identificam a entrega funcional comprovada. Conferir o head e o manifesto ao vivo quando forem relevantes para uma nova alteração; commits documentais posteriores não reabrem essa entrega.

Baseline funcional que encerrou a Fase C:

- merge funcional de encerramento: `e6b692a97dd5148877c788da11e0c8ae4c8fcd19`;
- PR de encerramento: [#386](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/386);
- deployment que comprovou a publicação da C3: `dpl_vp8YKMA9pGDMZD7RQRjQDM8qkYC5`, `READY`, target `production`;
- URL oficial: https://radarpdde-fix.vercel.app;
- manifesto dessa publicação: `commitSha=e6b692a97dd5148877c788da11e0c8ae4c8fcd19`, `vercelEnvironment=production`, `runtimeEnvironment=production`, `dataMode=supabase-production`, `supabaseRepositoryEnabled=true` e `productionActivationApproved=true`;
- smoke da publicação: 50 assets válidos e RLS anônima confirmada por `blocked-401`.

Esse SHA e esse deployment são a **evidência de encerramento funcional da Fase C**. Commits posteriores exclusivamente documentais podem avançar a `main` e gerar novo deployment sem constituir nova versão funcional do produto. Por isso, o SHA exato do head corrente e o deployment ativo devem ser conferidos ao vivo no GitHub/Vercel quando forem materialmente relevantes, em vez de serem tratados como constantes dentro deste documento.

Não existe PR, branch ou handoff corrente da Fase D neste momento.

## 2. Histórico de encerramento das fases

| Frente | Resultado | Registro |
|---|---|---|
| A/B | Integradas e publicadas | [PR #378](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/378), merge `5581ee8814dd8361e8be70fe467f832f2ddce20c` |
| C1 | ExcelJS 4.4.0 preservado com `uuid@11.1.1` homologado | [PR #384](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/384), merge `70e3d7e601b9157940dba0d2cbbc8a0d7cf90ad3` |
| C2 | Supabase CLI 2.118.0 reprovada; 2.114.0 preservada | [PR #385](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/385), merge `0af1c5a81536f68b848a7194f72071c1e7e9ad2f` |
| C3 | Servidor Node canônico; `http-server` removido; dois achados CodeQL corrigidos | [PR #386](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/386), head homologado `bbe78d66d6aec0261ddf2f068d2ff5b1ac8f2c67`, merge funcional `e6b692a97dd5148877c788da11e0c8ae4c8fcd19` |

Validação final da C3 no head corrigido:

- 17/17 workflows aplicáveis verdes;
- suíte E2E completa: 237 casos descobertos, 183 aprovados e 54 skips condicionais;
- regressão visual aprovada sem atualização artificial de goldens;
- CodeQL reaprovado e as duas threads resolvidas automaticamente pelo `github-advanced-security[bot]`;
- após o merge funcional, os gates disparados na `main` também ficaram verdes, incluindo monitoramento de Production, smoke do Excel SME, CodeQL, Lighthouse, regressão visual, validação geral, Supabase readiness e saúde das dependências.

## 3. Decisões técnicas preservadas

- Supabase JS 2.117.2 alinhado no navegador e Edge Function;
- Supabase CLI 2.114.0 permanece homologada; não enfraquecer RLS/pgTAP para aceitar uma CLI reprovada;
- ExcelJS 4.4.0 / `uuid@11.1.1`, sem a antiga exceção de vulnerabilidade;
- `scripts/serve-radar.mjs` é o servidor canônico para dev, Playwright, auditoria e Lighthouse; `http-server` foi removido;
- `RADAR_SERVE_ROOT` seleciona a raiz servida; `RADAR_E2E_ROOT` permanece por compatibilidade;
- o servidor abre o arquivo uma vez, verifica e lê pelo mesmo `FileHandle`, fecha em `finally` e não expõe mensagens internas em respostas HTTP;
- a C3 não alterou layout, regras funcionais, banco, schema, migrations, RPCs, RLS ou persistência;
- goldens visuais não são atualizados automaticamente para obter verde;
- um resultado vermelho de CI não autoriza mudança funcional sem diagnóstico causal do SHA, ambiente, fixture, ferramenta e contrato testado.

## 4. Evidência e validade documental

Registro técnico da correção final da C3: [correções CodeQL e validação C3](evidence/2026-09-27-phase-c3-codeql.md).

Os documentos de handoff de A/B e das frentes anteriores permanecem **históricos concluídos**. Não reabrir PRs #375/#376/#377/#378 ou textos pré-merge como fila de implementação.

O handoff da sincronização agregada de 07/10 é histórico concluído, com encerramento indicado no início deste documento. O handoff do #410 e [Retificação de classificação e UX](handoff/2026-10-01-controller-type-retification.md) são históricos concluídos, assim como os handoffs de candidato/publicação do #397. [PROD-UX-08](handoff/2026-09-28-prod-ux-08-drawer-clipping.md) continua uma pendência separada de retomada visual. A investigação de `PROD-FUNC-09` está encerrada.

Para retomada, a ordem de leitura continua sendo:

1. `AGENTS.md`;
2. `docs/reference/SYSTEM_CANONICAL_MODEL.md`;
3. `docs/reference/PRODUCT_SURFACE_CATALOG.md`;
4. este arquivo;
5. handoff corrente indicado acima, quando houver;
6. `docs/reference/ENGINEERING_METHOD.md`;
7. `docs/reference/FRONTEND_USER_VALIDATION_GATE.md`;
8. `docs/reference/STATUS_DOCUMENTOS.md`;
9. matriz funcional e ADRs da área afetada.

## 5. Demandas a verificar e planos a requalificar

A baseline principal da jornada desktop de **Despesa a identificar / Pendências / novo envio / reanálise / navegação** foi homologada por evidências complementares em ambiente local, Supabase descartável no CI e Production autenticada.

A auditoria histórica anterior à publicação do #397 confirmou em Production criação, retificação, identificação como Material de Consumo, transição para `Aguardando reanálise`, reanálise negativa coerente com ausência de arquivo real, retorno para `Aberta`, preservação de invoice/Pendência e persistência após reload no registro sintético autorizado. Essa prova pertence àquela auditoria; não representa um ciclo CRUD executado no deployment do #397.

**`PROD-FUNC-09` está encerrado em Production.** O PR [#392](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/392) corrigiu apenas o formatter de datas civis. Persistência, bridge, domínio e view model já preservavam `2026-09-27`. O merge `8284a02faf3d9381ad42e66b6d93677d396e8515` foi publicado no deployment `dpl_F8BVw5Js5v1HCcykq3NwBXa6SHzK`, `READY`, com manifesto no mesmo SHA e smoke aprovado.

A aba autenticada foi recarregada e o mesmo registro sintético, sem nova escrita, mostrou **Disponibilização 27/09/2026** e **Registro 27/09/2026, 23:12**. O CI do candidato terminou com **28 checks concluídos: 26 aprovados e 2 ignorados, sem falhas ou pendências**. [Evidência de encerramento](evidence/2026-09-28-prod-func-09-date-business/README.md).

A investigação de **`PROD-UX-08` — clipping e sobreposição do drawer global em desktop** aguarda reprodução na versão atual. As publicações de #392 e #397 não homologam a composição inteira do drawer. Esse achado é diferente do escopo original UX-04 de largura mobile, incorporado pelo #376; uma revalidação posterior deve ter motivo e condições atuais explícitos.

O [registro de setembro](handoff/2026-09-28-prod-ux-08-drawer-clipping.md) é histórico da demanda e ponto de reprodução, não handoff corrente nem prova de persistência da falha em outubro.

A **Fase D — hardening e performance** era um pacote de planejamento. Parte importante de sua intenção foi atendida por entregas posteriores; seus residuais precisam de decisão própria. Os Planos A–D do Draft #395 são outra família de planos: A evoluiu por #396/#410/#427; B conserva residuais a qualificar; C é PROD-UX-08; D trata rebaseline/evidência. Nenhuma dessas nomenclaturas constitui fila automática.

A avaliação separada de ferramentas para evolução visual permanece em [DESIGN_TOOLING.md](evidence/2026-09-27-pr378-tooling/DESIGN_TOOLING.md): Figma conectado e provas isoladas de Sharp/SVGO/Lucide/Fontsource. Nenhuma biblioteca nova dessa avaliação foi adicionada ao runtime.

### Sucessão obrigatória após a fila corretiva imediata

A discussão sobre modernização visual **não é memória opcional de conversa**. Depois de encerrar os defeitos e refinamentos imediatos oriundos da auditoria atual — `PROD-FUNC-09` já está encerrado; a fila remanescente começa por `PROD-UX-08` e pelos demais ajustes que forem formalmente mantidos — o próximo agente deve, **antes de abrir uma nova frente ampla de layout/design**, ler e reavaliar:

`docs/evidence/2026-09-27-pr378-tooling/DESIGN_TOOLING.md`

Esse documento é uma avaliação técnica datada, portanto suas versões de pacotes e conclusões de compatibilidade devem ser revalidadas ao vivo antes de adoção. O que não deve se perder é a **frente de produto** que ele registra: explorar direção de arte, design system, tokens, componentização, iconografia, tipografia, Figma/Superdesign, Storybook/galeria de estados, otimização de assets e outras ferramentas capazes de elevar a qualidade visual do RADAR além de correções locais de CSS.

Essa retomada deve combinar o estudo de tooling com o método permanente instituído pelo PR #389: qualquer proposta visual precisa ser avaliada como sistema integrado e passar pela aceitação humana outside-in. Não iniciar migração de framework ou instalar bibliotecas apenas por modernidade; primeiro comparar benefício observável, custo, risco e compatibilidade com a arquitetura vigente.

Ao encerrar a fila corretiva remanescente, `CURRENT_STAGE.md` deve apontar explicitamente para um novo handoff de evolução visual que cite `DESIGN_TOOLING.md`; não saltar diretamente para Fase D ou outra frente sem decidir conscientemente esse próximo passo.

## Resultado histórico da preparação do #589 — 07/12/2026

Autorização permanente naquele chat para GitHub, Supabase e Vercel, limitada ao escopo da manutenção. Execução 47759581693: variante padrão aprovada, 76/76 testes focais, CLI 3.5.0, config validate e Excel normal/streaming aprovados. Audit: 0 críticas, altas ou baixas; 6 moderadas Glob preexistentes. Variante experimental Glob: audit zero, mas falha Archiver.append INPUTSTEAMBUFFERREQUIRED no WorkbookWriter; rejeitada. Preservada exceção vigente até 18/12. Blobs recuperados dos logs com hashes Git conferidos: [{"path":"package.json","mode":"100644","type":"blob","sha":"b5dbe7ae75930129410a62745b7ce434dca82af6"},{"path":"package-lock.json","mode":"100644","type":"blob","sha":"9d21b0ea8cb463aa4d03fdd3711208b284e70f8f"},{"path":"vendor/supabase-client.js","mode":"100644","type":"blob","sha":"c684e07b4e04c968f3668d4b0966ff837420b7e7"}]. Próximo ato: homologar PR completo. Sem alteração do banco hospedado.
