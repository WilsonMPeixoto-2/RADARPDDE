> **Radar Intelligence — entrada obrigatória de toda missão operacional.** Antes de abrir originais, gere o pacote da unidade e competência com `python3 -B tools/radar-intelligence/retomar.py preparar --mes AAAA-MM --escola CODIGO --tarefa MODALIDADE --programa CODIGO_PROGRAMA` (ou consulte as [mesmas consultas e fontes](docs/radar-intelligence/README.md#retomar-sem-recomeçar)). Leia as decisões vigentes materializadas, execute a memória anterior, as fontes e a posição atual, recupere o ponto de retomada da modalidade e programa, não o relatório mais recente por data de importação. Se houver cabeças concorrentes, concilie-as antes de prosseguir. Execute também as consultas de memória integral, fila de alterações sem passagem e memória financeira normalizada. A fila não imputa autoria ou irregularidade. Reabra apenas documentos novos, alterados ou insuficientes. Cada escola deve deixar passagem com dados extraídos, evidências, decisões, intervenções relidas, aprendizado e próximo ato em estrutura verificável, não só Word ou conversa. Valide e registre a passagem privada conforme [contrato v2 de fechamento](docs/radar-intelligence/FECHAMENTO_MEMORIA_V2.md); cada operação confirmada exige evento auditado e versões exatas e cada decisão comprovada exige [critério versionado](docs/radar-intelligence/CRITERIOS_VERSIONADOS.md) ou fonte/seção verificada. Sem releitura não declarar conclusão. Não invente memória anterior. As rotas e autorizações existentes para escrita e comunicação permanecem.

> **Política geral de decisões entre chats, branches e componentes:** [propagação transversal](docs/reference/DECISION_IMPACT_POLICY.md). Antes de implementar, testar ou redesenhar qualquer fluxo do RADAR, verificar decisões aprovadas, regras supervenientes e obrigações de fases futuras. A primeira implementação rastreada desta política é T0–T6/D020; outras frentes conservam seus próprios contratos e não podem contradizer as ADRs vigentes.

> **Diretriz permanente do proprietário — D023:** [continuidade remota sistemática e usabilidade humana](docs/continuity/prontuario-t0-t6/D023_CONTINUIDADE_REMOTA_E_USABILIDADE.md). Em cada avanço material, registrar no GitHub decisões, regras, prioridades, autorizações, alterações, testes favoráveis/desfavoráveis, limites e próximo ato; confirmar o registro remoto antes da passagem entre agentes, sem esperar o fim da cota. Projetar a experiência humana em paralelo à engenharia, desde a concepção e em todas as fases, inclusive para pessoas pouco experientes. Aplicar a política transversal, o catálogo de superfícies e o gate de frontend existentes; não criar outra fonte de regras.

# AGENTS.md — RADAR PDDE 2026

**Auditoria operacional das prestações de contas.** Identifique a [tarefa canônica](docs/auditoria-operacional/README.md#tarefas-canônicas), confira a [missão](docs/auditoria-operacional/CURRENT_STAGE.md) e as [decisões vigentes](docs/auditoria-operacional/DECISION_LOG.md#diretrizes-de-13-de-dezembro-de-2026). Sem rodada do mês, abra [nova competência](docs/auditoria-operacional/README.md#nova-competência). A solicitação define o escopo. Pergunte a Wilson sobre lacunas ou dúvidas, sem repetir perguntas já respondidas.

**Antes de agir.** Para os documentos, use a [pasta compartilhada da unidade](docs/auditoria-operacional/runbooks/SHAREPOINT.md#pasta-compartilhada-primeiro), inclusive BB Ágil comum a todos os programas. Outros caminhos só com instrução expressa na tarefa. Separe [bonificação, análise técnica e reanálise](docs/auditoria-operacional/runbooks/RADAR.md#escolha-a-operação). Preserve a bonificação em missão técnica. Os critérios da avaliação inicial ainda aguardam Wilson. Inspecione assinaturas gov.br, à caneta e carimbos. Aplique somente critérios já indicados pelo proprietário. Corrija o erro interno comprovado no ato quando a missão e o fluxo permitirem. Só registre como [pendência da direção](docs/auditoria-operacional/DECISION_LOG.md#quem-deve-resolver-o-achado) o que a escola puder sanar.

**Toda análise de prestação de contas.** Aplique a [decisão de 20/12 sobre entregas posteriores e redação](docs/auditoria-operacional/DECISION_LOG.md#entregas-posteriores-e-redação). No início de cada rodada, confronte diferenças no SharePoint e no Outlook com a [memória por competência](docs/radar-intelligence/CONSULTAR.md#entregas-posteriores). Uma entrega retroativa exige reanálise do pedido original e conferência do rendimento na memória correspondente, sem novo pedido do proprietário. Mantenha fora da cobrança o que foi resolvido, estiver em conferência ou couber à GAD. Identifique o documento, o campo e a ação em linguagem simples no site, na minuta e no relatório.

**Consultas, relatórios e minutas do PDDE.** Comece pelo [roteiro de consulta em outra sessão](docs/radar-intelligence/CONSULTAR.md) na main. Para o estado atual, consulte o Supabase do RADAR pelo mês e pela escola, incluindo ocorrências sem ação específica. Para o passado, distinga o mês de origem do instante de corte e recupere a [rodada](docs/auditoria-operacional/missoes/REGISTRO_DE_RODADAS.md#rodadas-encerradas) ou os eventos. Em cada sessão, obtenha uma ficha atual e use seu comprovante no Supabase para validar `minuta`, `relatorio` ou `preparar_alteracao`. Sem validação, informe a lacuna e suspenda o uso afetado. Para uma [correção retroativa](docs/radar-intelligence/CONSULTAR.md#correção-retroativa-e-novo-envio), mantenha o ID, confira a versão na gravação e releia depois. Antes de entregar ou reutilizar o resultado ou de executar uma alteração autorizada, faça a [conferência final](docs/radar-intelligence/CONSULTAR.md#conferência-final-entre-contas) pelo mês, lote completo, finalidade, ficha, comprovante de uso e revisão. Valide o arquivo final com `entrega.py`. Em minuta, exclua destinos sem pedido. Sem confirmação, suspenda o uso afetado. Não cobre itens internos, resolvidos, cancelados ou em reanálise. Uma diferença entre versões requer explicação antes de ser classificada como erro. Informe fonte, horário, revisão, escopo e lacunas. Após alterações, documente a rodada e confirme os vínculos da main e o marco privado. Se faltar acesso, identifique a parcela sem prova.

**Radar Intelligence.** É a frente de análise documental, consultas, memória e aprendizado compartilhado entre agentes do próprio RADAR PDDE. O nome não identifica necessariamente outro repositório ou módulo. Para preparar ferramentas ou reutilizar trabalho anterior, partir das [fontes e preparação agêntica](docs/radar-intelligence/README.md), da [complementação da ADR-057](docs/DECISION_LOG.md#esclarecimento-da-adr-057--radar-intelligence-e-memória-compartilhada) e das decisões operacionais vigentes. Catálogos e resultados derivados ajudam a localizar evidências; não substituem originais, regras aplicáveis ou estado canônico do RADAR.

### Retomar a memória das auditorias antes de repetir trabalho

1. Localize a [missão e o checkpoint](docs/auditoria-operacional/missoes/README.md) e a [última intervenção da rodada](docs/auditoria-operacional/missoes/REGISTRO_DE_RODADAS.md). Confira autoria, autorização, cobertura, versões e o primeiro ato ainda necessário. Preserve o ID em transferência autorizada. Uma segunda conferência tem ID próprio.
2. Consulte os [aprendizados por problema](docs/auditoria-operacional/README.md#encontrar-uma-solução-pelo-problema), o [mapa interno com casos, pastas e fontes de trabalho](docs/auditoria-operacional/aprendizados/MAPA_DE_RETOMADA.md), os [casos reais](docs/auditoria-operacional/aprendizados/README.md), o [caderno de campo](docs/auditoria-operacional/aprendizados/CADERNO_2026-11-28.md) e o [padrão de execução](docs/auditoria-operacional/aprendizados/PADRAO_QUALIDADE_EXECUCAO_2026-11-29.md). Confira a orientação vigente no [Prompt Mestre](docs/auditoria-operacional/PROMPT_MESTRE.md), no [protocolo integral](docs/auditoria-operacional/PROMPT_MESTRE_INTEGRAL.md) e nas [decisões operacionais](docs/auditoria-operacional/DECISION_LOG.md). Um caso antigo orienta a investigação. A decisão vigente e os documentos da unidade determinam a providência.
3. Na raiz do repositório, use `python3 tools/radar-intelligence/continuity_catalog.py search "atesto" --limit 3`. Troque o termo pelo obstáculo observado. Abra o caminho nas linhas indicadas e leia a seção e as referências de autoridade. Sem Python, sem resultado ou com índice desatualizado, use os links desta seção e a [busca direta nos guias](docs/radar-intelligence/README.md#recuperar-um-aprendizado). Uma busca vazia não comprova ausência. Em pedido por mês, acesse diretamente o roteiro de nova competência. Para perguntas longas, retire datas e use um termo curto do problema, como `atesto`, `pesquisa de preços`, `competência financeira` ou `entrega`. Confira o trecho apontado antes de decidir.
4. Antes de retomar uma dificuldade, [confira a conta e a pasta do Drive](docs/auditoria-operacional/runbooks/SHAREPOINT.md). Em PDFs, confira visualmente atestos, carimbos, assinaturas, verso e anexos. Reaproveite a leitura compatível e reveja as conclusões afetadas por mudanças de documento, referência, regra, cobertura ou cadastro. Antes de repetir uma operação, [releia o RADAR](docs/auditoria-operacional/runbooks/RADAR.md) ou confira [rascunhos e Itens Enviados](docs/auditoria-operacional/runbooks/OUTLOOK_DRIVE_E_MEMORIA.md). A [revisão do texto](docs/auditoria-operacional/aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md) e o envio têm autorizações distintas.
5. Deixe na [passagem da rodada](docs/auditoria-operacional/handoffs/README.md) o que foi reutilizado, a evidência nova, a dificuldade, a solução verificada, os limites e o próximo ato. Incorpore a solução ao guia pertinente com os termos usados pelo operador. O proprietário autorizou incluir os casos identificados e os localizadores restritos deste levantamento no mapa interno do repositório privado. Limite o registro ao necessário para a retomada. Mantenha os originais nas fontes institucionais. Nunca registre senhas, tokens, cookies ou links que concedam acesso. Antes de compartilhar fora da equipe ou tornar público o repositório, revise também o histórico.

**Ao editar este arquivo ou outra fonte catalogada**, regenere o índice com `python3 tools/radar-intelligence/continuity_catalog.py build`, revise o diff e execute `python3 tools/radar-intelligence/continuity_catalog.py --check`. Versione a fonte e o índice juntos. Consulte os [testes de recuperação](docs/radar-intelligence/README.md#recuperar-um-aprendizado).

**DECISÕES COM EFEITO EM FASES FUTURAS (D020):** antes de qualquer alteração no Prontuário, Inventário, Pendências, relatórios, banco, testes ou layout derivado da frente T0–T6, ler [protocolo transversal](docs/continuity/prontuario-t0-t6/DECISION_IMPACT_PROTOCOL.md) e [mapa de obrigações](docs/continuity/prontuario-t0-t6/decision-impact.json). Executar `npm run decisions:impact -- --query --phase=T5 --surface=ui` ou filtros adequados à tarefa. Uma decisão anterior pode estar implementada em backend e **ainda ser obrigatória para uma UI futura**, mesmo se aprovada em outro chat. Toda decisão recebida em chat exige registro no GitHub com origem e desdobramentos; memória do assistente e conversas não sincronizam automaticamente. Não marcar a decisão inteira como concluída só por CI/SQL de uma fase.


**CONTINUIDADE DOCUMENTAL OBRIGATÓRIA — T0–T6:** antes de abrir novo ciclo, registrar decisão ou incorporar contribuição de agente, consultar [registro versionado e protocolo](docs/continuity/prontuario-t0-t6/README.md), [checkpoint único da release](docs/continuity/prontuario-t0-t6/CHECKPOINT.md) e [índice de decisões e contribuições](docs/continuity/prontuario-t0-t6/registry.json). Cada alteração de regra, avaliação de sugestão e encerramento de chat devem deixar trilha remota com ID, SHA, prova, motivo e próximo passo; não conservar a única cópia no sandbox, desktop ou contexto de conversa. **Este registro é rastreabilidade subordinada ao contrato/ADRs, não segunda fonte de regra funcional.**


## Governança e delimitação de frentes paralelas — esclarecimento do proprietário (20/11/2026)

**ChatGPT é o executor principal e integrador de T0–T6.** Antigravity, Gemini, Manus e outros agentes são **colaboradores legítimos**, que inspecionam o avanço, oferecem ideias, realizam testes e preparam alterações em **branches próprias**. A multiplicidade de branches é deliberada e útil, não indício de confusão. O executor compara propostas e provas por SHA, decide o aproveitamento e incorpora seletivamente ao PR principal. “Um escritor por branch” proíbe apenas pushes concorrentes no **mesmo ref**, não a colaboração em branches diferentes. Novos commits do Antigravity após o SHA adotado devem ser reavaliados como possíveis contribuições.

**Antigravity executa no computador local do proprietário:** dispõe do RADAR real em navegador local e das suítes Playwright/unitárias; quando **Docker Desktop / Podman** estiver instalado na máquina (além do job `supabase-local` no GitHub Actions), pode também executar Supabase/PostgreSQL, Auth, RLS e migrations em **Docker local isolado, com dados sintéticos**. Esse banco é real e descartável, **não um mock nem o Supabase institucional**. Preview Vercel não é condição para seus testes locais.

**Fronteiras obrigatórias:** (a) melhorias visuais/flexibilização T0–T6 são esta frente; (b) manutenção de pacotes, dependências e CI é uma frente independente que pode avançar a `main`, exigindo apenas reconciliação da baseline compatível; (c) análise documental de prestação de contas PDDE, leitura do Drive e lançamentos reais de despesas, avaliações e Pendências no RADAR/Supabase são **operações institucionais paralelas sem relação funcional com T0–T6**. Nunca usar registros reais como fixtures, limpar dados institucionais, executar migrations remotas ou interferir na continuidade dessas análises para homologar T0–T3.

**Triagem de cada colaboração:** anotar branch/SHA, proposta, prova/teste, regra aprovada aplicável, se já foi absorvida, eventual conflito e decisão: incorporar com testes; usar como evidência; adiar T4/T5; ou rejeitar motivadamente. Não fazer merge integral automático de branches auxiliares nem descartar sugestões apenas por sua origem.

**REGRA DE CONHECIMENTO HISTÓRICO T0–T6:** consultar [genealogia por requisito](docs/continuity/prontuario-t0-t6/LINEAGE.md) e [fonte por SHA](docs/continuity/prontuario-t0-t6/lineage.json) antes de considerar qualquer ideia inédita, revogada ou implementada. Conferir evolução da mesma ideia entre especificações, novas decisões e código/testes do HEAD. A matriz distingue fontes ainda não examinadas integralmente e não deve ser rotulada de completa enquanto mantiver lacunas.

## Continuidade da frente T0–T6

**Encerramento vigente — 26/11/2026 (D025):** ciclo T0–T6 encerrado no escopo entregue e publicado, com aceite visual expresso do proprietário. Marco funcional `8e9033b2`, 17/17 workflows finais do #577, 28/28 jornadas autenticadas e manifesto Production confirmado. A consolidação não certifica todas as jornadas históricas, pranchas ausentes ou combinações de perfil/viewport. Não reabrir T0–T6 automaticamente. #570 é regularização institucional separada; D024 exige planejamento específico e aprovação antes de evolução agêntica. Nenhuma nova autorização de escrita ou desenvolvimento. Consultar [D025](docs/continuity/prontuario-t0-t6/D025_ENCERRAMENTO_T0_T6.md). As rotas abaixo são históricas quando descrevem entregas pendentes; as diretrizes permanentes continuam vigentes.


T5 cobre correção/exclusão granular de envios, reanálises, contatos e patrimônio, com retificação manual opcional. O estado de implementação, integração, migration e ativação por ambiente fica em `CURRENT_STAGE.md` e no checkpoint, evitando repetir releases concluídas. Obrigações de UI não se encerram apenas com um helper ou teste unitário, nem uma publicação certifica automaticamente todas as jornadas e perfis. Testes de escrita usam dados sintéticos e Supabase descartável; autorizações e provas institucionais preservam seu alcance registrado.

**Esclarecimento superveniente obrigatório (D024):** D024 esclarece exclusivamente o alcance documental de D022: profissionalizar o fluxo agêntico existente SharePoint/OneDrive → análise cruzada → Pendências e registros autorizados no RADAR → conferência de cobertura e resultados. Não desenvolver extrator local, importador JSON, página independente ou módulo documental neste ciclo; experimentos são referências exploratórias. Evolução para usuários exige plano e aprovação prévios; planejamento agêntico posterior à consolidação T6. Sem novas permissões. Consultar [D024](docs/continuity/prontuario-t0-t6/D024_ESCOPO_AUDITORIA_AGENTICA.md). A orientação histórica de amostra abaixo não é fila de implementação documental.

**Prioridade adicional expressa em 25/11 (D022, fotografia histórica):** no PR #565, transformar dados existentes em orientação gerencial na interface, sugerir próximas ações por escola, executar uma pequena experiência documental real autorizada e comprovar otimizações quantitativamente. Ler [D022](docs/continuity/prontuario-t0-t6/D022_INTELIGENCIA_DOCUMENTOS_DESEMPENHO.md). A amostra real é somente leitura e fica fora das fixtures e do repositório público; não autoriza lançamentos institucionais automáticos.

Ler [CHECKPOINT.md](docs/continuity/prontuario-t0-t6/CHECKPOINT.md), [plano aprovado T0–T6](docs/superpowers/plans/2026-11-14-prontuario-visual-correcao-integrada.md) e [contrato funcional](docs/reference/PRONTUARIO_CORRECAO_CONTRATO.md). Um escritor por branch. Nenhuma autorização nova de mutação institucional decorre desta publicação.

## Arquivo histórico — leitura da frente anterior ao fatiamento em releases (14–20/11, superada pela rota de continuidade acima)

As referências abaixo conservam os contratos originais e evidências por SHA. Para a fila corrente de execução, **siga sempre [CHECKPOINT.md](docs/continuity/prontuario-t0-t6/CHECKPOINT.md)**; o plano da Release 1 e o PR #535 são referências históricas:

1. [Contrato aprovado de evolução](docs/reference/PRONTUARIO_CORRECAO_CONTRATO.md): separa regras de destino das regras ainda publicadas;
2. [Plano integrado](docs/superpowers/plans/2026-11-14-prontuario-visual-correcao-integrada.md);
3. [Handoff histórico de integração verificada (15–20/11 — evidências por SHA, não fila corrente)](docs/handoff/2026-11-15-prontuario-integracao-verificada.md);
4. [Matriz de transição integral T0–T6](docs/reference/PRONTUARIO_PLANO_TRANSICAO_INTEGRAL_T0_T6.md) — obrigatória para substituir regras legadas, adaptar expectativas de teste, conectar backend/frontend/consumidores e reconciliar documentos **no mesmo lote**, sem confundir funcionalidades ainda desligadas com falhas de Produção;
5. [Handoff de origem e decisões históricas](docs/handoff/2026-11-14-prontuario-correcao-integrada.md), para conferir o que precedeu a integração.

**Princípio de produto obrigatório — favorecer a intenção do operador:** ler a [diretriz transversal de correção assistida](docs/reference/PRONTUARIO_CORRECAO_CONTRATO.md) e a [matriz de transição, §7.1](docs/reference/PRONTUARIO_PLANO_TRANSICAO_INTEGRAL_T0_T6.md). **Não replicar bloqueios antigos sem examinar por que existem.** Prioridade: correção direta com recomposição segura → alteração permitida com ação posterior contextual → orientação para resolver dependência anterior e retomar → bloqueio somente por risco concreto, impossibilidade ou falta de capacidade. Para bonificação consolidada, o destino é permitir correção do perfil autorizado, mostrar **“Alterações pendentes de consolidação”** e oferecer **“Consolidar bonificação”**, conservando histórico e exportação coerente; não prometer regravar XLSX já baixado. A responsabilidade do usuário pelas informações não elimina validações do banco. Testar a conclusão da jornada, não apenas a mensagem de bloqueio.

**Nomenclatura obrigatória para usuários (T0T6-D021):** cumprir a [decisão de linguagem do Controlador](docs/continuity/prontuario-t0-t6/D021_LINGUAGEM_DO_CONTROLADOR.md) e suas obrigações em `decision-impact.json`. Botão **“Corrigir consolidação”** (não “Corrigir marca”), janela **“Corrigir consolidação da bonificação”**, texto com escopo real da edição e distinção entre **confirmar correção** e **Consolidar bonificação**. Em T4/T5, nomes de banco, códigos de operação e detalhes técnicos não devem vazar para rótulos visíveis; cada ação deve explicar objeto, efeito, preservação e próximo passo. Critério de aceite inclui usabilidade real, não apenas CI verde.

**Fotografia histórica T2/T3, auditada em 16–20/11 (superada pelo checkpoint de 24/11):** os comandos de correção e exclusão de NF/Pendência e a interface candidata **já estão conectados na branch** sob flag OFF por padrão. No Draft PR #534 (`audit/antigravity-argon-prontuario-20261115@9c66e8e3`), foram incorporados os seis reparos de `20409c12`, o 7º reparo revisado em `009e9101` (A-01 + `schema.test.sql`), `main@69954645`, o 8º reparo (A-01 expandida com checkbox/SVG/guarda `sme`, `src/types/database.types.ts` com SHA-256 exato do CI e `inert`/scroll `modern-web-guidance`) e o 9º reparo (`array_agg(distinct ...)` em `selectedPendencyIds` + provas Docker de concorrência e E2E autenticado). No CI Docker real **`Supabase readiness` (`actions/runs/44669524893`)**, passaram integralmente: **77/77 asserções pgTAP** + demais 42 suítes pgTAP, **3/3 casos de concorrência/idempotência com barreira em PostgreSQL 17**, **`check:generated`** + `typecheck:database`, 7 identidades Auth + Edge Function, **17/17 + 4/4 suítes locais (flag OFF)** e **4/4 E2E autenticados T2/T3 com `RADAR_OPERATIONAL_CORRECTION_PREVIEW=true`** (`F5`, segunda sessão, preservação `bonus_result = 'apta'` e bloqueio RLS `sme` com `AUTHORIZATION_DENIED`), além de `1.436/1.436` unitários, `8/8` integrações e `46/46` E2E locais. **Aceite visual/operacional humano pelo proprietário (incluindo atualização posterior do snapshot `prontuario.png`) e integração na branch oficial continuam pendentes antes de encerrar T1–T3 ou iniciar T4–T6.** Consultar o [checkpoint único](docs/handoff/2026-11-15-prontuario-integracao-verificada.md) e o [estado mutável](docs/CURRENT_STAGE.md). Os guards da rota legada permanecem até o corte comprovado; nenhuma publicação autorizada.

**Gate obrigatório de validação local:** antes de encerrar T1–T5, ler a [seção 8 da matriz de transição](docs/reference/PRONTUARIO_PLANO_TRANSICAO_INTEGRAL_T0_T6.md), preparar e testar a cópia real do RADAR em ambiente local com Supabase completo por Docker, executar Playwright com Auth/RLS e dados sintéticos e obter a validação navegada do proprietário nos marcos definidos. Não considerar mock de RPC, CI verde, código isolado ou documentação como substitutos da experiência real. A substituição dos testes e regras legadas ocorre no mesmo lote de integração. Nenhuma publicação está autorizada nesta frente.

Antes de editar, conferir os commits remotos e o lote em andamento. Não executar novamente etapas já comprovadas nem reintroduzir justificativas obrigatórias/bloqueios históricos a partir de documentos antigos. **Aprovação de regra futura não significa que já foi aplicada em Production.** Código/SQL atuais continuam evidência do comportamento efetivo. Alteração em módulo compartilhado deve preservar esta frente, o PR #515 (layout de Pendências) e o PR #522 (quebras de parágrafos, CSS); o PR #523 (auth) é hotfix independente e não pode ser introduzido automaticamente na candidata. Atualizar handoff e evidências no mesmo checkpoint remoto de cada entrega. Remover esta rota temporária apenas quando a frente estiver encerrada e reconciliada com os documentos canônicos.

**Classe documental:** Canônico — roteador obrigatório para agentes e novos chats  
**Roteamento permanente original:** 18/10/2026; **frente temporária reconciliada em:** 17/11/2026

**Diretriz de produto — ADR-057:** o valor da informação começa após o registro. Orientar decisões técnicas pelo uso real do Controlador: investigação, consultas e cruzamentos, gestão de pendências em escala, comunicação, prazos, relatórios e evolução da gestão financeira. Consultar [ADR-057](docs/DECISION_LOG.md#adr-057--gestão-analítica-e-inteligência-operacional-do-radar) e o estado vigente antes de propor melhorias. Preferir reaproveitar dados, serviços e tecnologias existentes, com benefício humano comprovável; não transformar a diretriz em autorização automática para novos módulos, alterações institucionais, envios a terceiros ou deploy.

**Consultas gerenciais imediatas (ADR-057, complemento de 29/11):** quando o proprietário pedir informações, cruzamentos, gráficos, relatórios ou preparação de comunicação, executar a análise solicitada nesta conversa com as fontes autorizadas existentes, sem aguardar desenvolvimento de telas. Aplicar o [runbook de consultas analíticas](docs/auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md), consultar a fonte vigente, conferir cobertura e entregar resultado utilizável. Não transformar pedido analítico em autorização de alterar o banco, registrar contato, enviar mensagens, publicar dados sensíveis ou desenvolver produto.

## 1. Leitura obrigatória

Antes de analisar funcionalmente ou alterar o repositório, leia **nesta ordem**:

1. `docs/reference/SYSTEM_CANONICAL_MODEL.md` — o que é o RADAR, superfícies, perfis, entidades, fluxos, estados, autoridades, diferenças deliberadas e invariantes;
2. `docs/reference/PRODUCT_SURFACE_CATALOG.md` — modelo mental do usuário, finalidade humana de cada superfície, hierarquia visual, encontrabilidade e papel de cada tela na jornada;
3. `docs/CURRENT_STAGE.md` — estado mutável, prioridade corrente, Production e PRs ativos;
4. **handoff corrente explicitamente apontado por `CURRENT_STAGE.md`, quando houver** — contexto detalhado da frente ativa; somente o arquivo apontado recebe esse papel temporário;
5. `docs/reference/ENGINEERING_METHOD.md` — método permanente de investigação, implementação e revisão adversarial;
6. `docs/reference/FRONTEND_USER_VALIDATION_GATE.md` — gate permanente de jornada real pelo frontend;
7. `docs/reference/STATUS_DOCUMENTOS.md` — validade, precedência e classificação da documentação;
8. `docs/reference/FUNCTIONAL_CONTRACT_MATRIX.md` e seu JSON fonte quando a frente tocar operação mapeada;
9. ADRs e referências especializadas da área afetada;
10. planos, auditorias, evidências e demais handoffs históricos apenas depois da leitura canônica e somente como contexto do seu SHA/momento.

**Decisão funcional obrigatória (ADR-056):** o RADAR é ferramenta interna de equipe pequena. A carteira/atribuição escolar organiza o trabalho, não restringe colegas autenticados que executam uma operação já permitida pelo seu perfil: todas as escolas cadastradas no RADAR são colaborativas, independentemente do responsável. Antes de propor bloqueio por escola, CRE ou carteira, ler [docs/DECISION_LOG.md](docs/DECISION_LOG.md), ADR-056, e [matriz de permissões](docs/reference/SUPABASE_PERMISSIONS_MATRIX.md). Nunca confundir privilégios administrativos server-side `service_role` com atribuição de escolas de colegas; preservar integridade documental, autoria, credenciais e regras operacionais sem criar restrições artificiais de acesso.

**Rota obrigatória de infraestrutura:** para CI/GitHub Actions, troca de runner, Docker/registry, Supabase CLI, geração de tipos ou atualização de tooling, ler [docs/runbooks/CI_TOOLCHAIN_REGISTRY.md](docs/runbooks/CI_TOOLCHAIN_REGISTRY.md) antes de propor alterações. Consultar o SHA, a versão e o log atuais; não confundir falha externa com defeito do produto. Este caminho complementa, não substitui, a leitura canônica acima.

**Nenhuma análise funcional pode começar por um plano histórico, PR antigo, memória de conversa ou arquivo isolado.**

O fato de `CURRENT_STAGE.md` apontar um handoff corrente não o transforma em regra funcional canônica: ele detalha o momento operacional. Regras duráveis continuam no modelo canônico/ADRs e fatos de ambiente devem ser revalidados ao vivo.

## 2. Regra de reconstrução de contexto

Antes de propor mudança funcional, preencher mentalmente ou no trabalho da frente:

```text
objetivo humano da superfície
→ o que o usuário vê e entende no layout
→ fato de negócio
→ entidade canônica
→ autoridade de domínio/aplicação
→ persistência/backend
→ projeções relacionadas
→ diferenças deliberadas entre superfícies
→ invariantes
→ decisão vigente
→ jornada real do usuário
```

Se essa cadeia ainda não estiver clara, continue investigando. Não altere o produto para resolver uma suposta ausência encontrada em leitura parcial.

### Regra contra análise apenas técnica

Conhecer a função, serviço, tabela ou RPC não basta para afirmar que se compreendeu a funcionalidade.

Antes de classificar um comportamento como defeito, verificar também:

- para que a tela existe;
- qual pergunta ela responde ao usuário;
- qual contexto precisa estar visível antes da ação;
- qual informação é histórica, gerencial, técnica ou operacional;
- onde o usuário espera executar a ação;
- como o resultado aparece depois do clique;
- o que ele reencontra ao navegar, voltar ou recarregar.

**Diferença entre duas projeções não é bug por si só.** Só existe inconsistência quando superfícies que deveriam responder à mesma pergunta apresentam fatos incompatíveis, ou quando uma projeção viola deliberadamente a finalidade confirmada da tela.

### Regra de julgamento humano e qualidade implícita

Usabilidade e engenharia avançam em paralelo desde a concepção, em todas as fases, considerando também usuários pouco experientes. Aplicar os critérios permanentes de [clareza e facilidade de uso](docs/reference/PRODUCT_SURFACE_CATALOG.md#28-clareza-e-facilidade-de-uso-permanentes): linguagem, relação botão/efeito, confirmações proporcionais, cores semânticas, tipografia, respiro, densidade, acessibilidade e continuidade da tarefa.

O pedido do usuário descreve o objetivo, as regras e as restrições conhecidas. Ele não precisa enumerar condições básicas de qualidade de uma interface. Para qualquer alteração percebida pelo usuário, é responsabilidade do agente preservar e avaliar também legibilidade, espaçamento, alinhamento, contraste, clipping, overflow, hierarquia, densidade, coerência, responsive, affordance, feedback e continuidade visual.

Isso não autoriza inventar regra de negócio, conteúdo institucional, permissão ou fluxo novo. Autoriza e exige julgamento profissional sobre a qualidade integrada do resultado dentro da intenção funcional já definida.

**Limite de autoridade estética — decisão do proprietário de 09/12/2026:** preservar por padrão a identidade, o layout, os ícones, a tipografia, a hierarquia e os componentes não incluídos no escopo. Pedidos vagos de melhoria não autorizam redesign, neutralização cromática ou deslocamento de elementos. Se houver escolha subjetiva ou impacto visual material não explicitamente aprovado, apresentar alternativas concretas e consultar o proprietário antes de implementar de forma abrangente. Separar dimensões de mudança em PRs próprios; registrar escolhas e aprovação humana do SHA visual antes da publicação. O agente pode fazer correções técnicas mínimas e comprovadas dentro do escopo, sem redefinir a direção artística. Ler a [decisão permanente](docs/DECISION_LOG.md#diretriz-do-proprietário--preservação-visual-e-autoridade-de-design-09122026) e o [gate de frontend](docs/reference/FRONTEND_USER_VALIDATION_GATE.md).

**Cumprir literalmente o pedido não basta se o produto renderizado ficar ruim, ambíguo ou difícil de usar.**

Antes de declarar concluída uma alteração de interface, fazer uma passagem deliberadamente de fora para dentro, separada da revisão técnica:

1. abrir o resultado renderizado no SHA candidato;
2. inicialmente não usar código, DOM, seletor, DevTools ou conhecimento da implementação para justificar a tela;
3. observar a superfície como um operador que acabou de chegar nela;
4. responder, apenas pelo que está visível:
   - onde estou e qual contexto estou operando?
   - qual registro ou objeto está em foco?
   - qual é o estado atual?
   - qual informação merece atenção primeiro?
   - qual é a próxima ação principal e como descubro isso?
   - depois da ação, o que aconteceu e o que devo fazer em seguida?
5. inspecionar o conjunto, não apenas o componente alterado: elementos vizinhos, ordem visual, respiro, alinhamento, densidade, cortes, sobreposição, scroll, contraste, títulos, ações concorrentes e feedback;
6. repetir a leitura depois da ação e, quando material, após voltar, trocar de superfície ou recarregar.

Se as respostas dependerem de saber previamente como o código funciona, a interface ainda não se explica suficientemente para o usuário.

O agente pode ajustar problemas diretamente causados pela sua mudança que impeçam leitura, composição ou uso adequado, mesmo que o prompt não tenha nomeado cada detalhe visual. Problemas preexistentes e não relacionados devem ser registrados e roteados, não usados para ampliar silenciosamente o escopo funcional.

## 3. Precedência de autoridade

Para determinar o comportamento atual:

1. código do SHA analisado;
2. Supabase/Auth/RLS/RPCs/Edge Functions e dados efetivos;
3. artefato Vercel do ambiente analisado;
4. decisões funcionais vigentes e ADRs supervenientes;
5. testes atuais que representam o contrato vigente;
6. `SYSTEM_CANONICAL_MODEL.md`, `PRODUCT_SURFACE_CATALOG.md` e demais documentos vigentes;
7. auditorias, evidências, planos, handoffs e memória de conversa históricos.

Teste ou documento antigo não prevalece sobre regra posterior comprovada. Não modificar código correto apenas para satisfazer expectativa histórica.

## 4. Identidade do produto

O RADAR PDDE é sistema institucional de gestão, controle, acompanhamento e apoio à decisão para o PDDE da 4ª CRE/SME-Rio. Não é um CRUD genérico.

O produto deve manter coerência entre:

- escolas, competências e programas;
- bonificação, análise técnica e Pendências;
- Notas Fiscais e seus efeitos;
- Consulta Assessoria;
- Capital e Inventário;
- perfis, escopos e autoria;
- Dashboard, Carteira, Competências, Prontuário, Pendências, Inventário, Timeline, Registros Internos e exportações.

O modelo completo está em `docs/reference/SYSTEM_CANONICAL_MODEL.md`. A finalidade humana e a leitura de cada superfície estão em `docs/reference/PRODUCT_SURFACE_CATALOG.md`. Não duplicar esses mapas aqui.

## 5. Guardrails permanentes

Preservar, entre outros, os invariantes do modelo canônico:

- Supabase é a persistência canônica de Production;
- memória/cache do navegador pode ser usada como projeção operacional descartável para responsividade, mas não pode virar segunda fonte de verdade no modo Supabase;
- no modo remoto, falha de persistência não pode ser mascarada por estado local e reload deve convergir para a autoridade Supabase;
- `RadarCompetenceContext` é a autoridade da competência global;
- Pendências é passivo transversal entre competências;
- página de Pendências usa antiguidade histórica; Dashboard/Carteira podem usar tempo da ação corrente;
- bonificação, análise técnica e Pendência são dimensões independentes;
- NF usa análise/Pendência individual por `registered_invoice_id`, com bonificação agregada;
- `a_identificar` novo nasce `Incorreto + Pendência` atomicamente;
- legados legítimos não recebem backfill inventado;
- `boleto_internet` é tipo de gasto dentro de Notas Fiscais, somente Educação Conectada;
- Consulta Assessoria é individual por NF de serviço;
- Pendência da NF A não bloqueia NF B;
- novo envio não resolve Pendência;
- reanálise exige tentativa/contexto/versionamento válidos;
- `Inventariada` é terminal no fluxo ordinário; correção explícita segue o contrato transacional e as capacidades patrimoniais da T5;
- commit remoto confirmado e sincronização local são fronteiras diferentes;
- coleções operacionais crescentes não devem voltar ao bootstrap global quando o contexto pode ser limitado;
- wrapper de performance não é autoridade de negócio;
- layout aprovado de Prontuário/Pendências não deve regredir por plano histórico;
- comunicação externa não expõe o nome interno `RADAR PDDE`;
- mudança que afeta o usuário só é concluída após o gate real de frontend.

## 6. Autoridade única em fluxos críticos

Para fluxo P0/P1, antes de criar handler, wrapper, extensão, RPC ou nova persistência:

1. localizar a operação na matriz funcional;
2. identificar todos os produtores e consumidores atuais;
3. conferir módulos carregados dinamicamente e ordem de bootstrap;
4. identificar a autoridade vigente de cada etapa;
5. confirmar que a suposta ausência não está implementada em outro módulo;
6. somente então alterar código.

Exemplo canônico de autoridade deliberadamente distribuída, Consulta Assessoria:

```text
edição ordinária
→ InvoiceService.updateServiceAdvisory

Incorreto + abertura / reanálise
→ service-advisory-pendency.js

novo envio corretivo
→ service-advisory-corrective-submission.js

persistência
→ RPC específica correspondente
```

Não fundir responsabilidades apenas para tornar a arquitetura “mais simples” se isso violar o contrato vigente.

## 7. Escrita e convergência

Para operação de escrita relevante, buscar:

```text
estado persistido remoto
=
estado local da aplicação
=
estado apresentado ao usuário
=
estado reencontrado após reload
```

Quando houver efeitos transversais, conferir as projeções relacionadas. Exemplos:

- NF permanente ↔ bem patrimonial;
- análise individual ↔ Pendência;
- reanálise ↔ tentativa mais recente;
- mudança de equipe ↔ carteira;
- retificação ↔ histórico/auditoria.

Uso de cache/memória local é positivo quando reduz trabalho e mantém essa convergência. É regressão quando exige leitura/reconstrução global, sobrevive como verdade concorrente ou deixa a UI afirmar estado que o Supabase não confirmou.

## 8. Método de trabalho

Sequência padrão:

```text
revalidar main/ambiente
→ ler modelo canônico + catálogo de superfícies
→ ler CURRENT_STAGE + handoff corrente apontado
→ reconstruir objetivo humano e jornada
→ localizar autoridade real
→ tentar refutar a hipótese
→ classificar causa atual
→ branch isolada
→ RED quando houver defeito/código
→ menor mudança coerente
→ revisão adversarial proporcional
→ gates do SHA final
→ jornada real pelo frontend quando aplicável
→ inspeção visual da superfície afetada
→ leitura humana outside-in do resultado integrado
→ corrigir composição e clareza diretamente afetadas até o resultado ser utilizável
→ atualizar documentação afetada
```

Performance nunca compra regressão funcional.


### Navegador MCP para agentes

O repositório versiona `.mcp.json` e `.codex/config.toml` com Playwright MCP
fixado em `0.0.87` e Chrome DevTools MCP fixado em `1.16.0`.

- use `playwright` para navegação isolada e reproduzível;
- use `playwright-session` quando a validação depender de sessão já autenticada, SSO, 2FA ou extensões do navegador;
- use `chrome-devtools` para diagnóstico de console/rede, CSS, acessibilidade, LCP, heap e PWA; ele abre Chrome isolado e não reutiliza a sessão do Playwright;
- para o sistema publicado em `https://radarpdde-fix.vercel.app`, use esse navegador na parte pública ou `chrome-devtools-session` para observar a sessão autenticada no Chrome da mesma máquina; confirme URL, manifesto/SHA, runtime e perfil antes do diagnóstico;
- `chrome-devtools-session` usa `--auto-connect`, exige Chrome 144+ com depuração remota habilitada e aceite da conexão; configuração registrada não comprova login;
- diagnóstico de Production é leitura por padrão, incluindo não disparar exportações auditadas ou workflows de CRUD; Preview só permite mutações após confirmar backend separado/descartável e escopo autorizado;
- antes desse diagnóstico, leia `.agents/skills/radar-browser-diagnostics/SKILL.md` e carregue somente os guias oficiais pertinentes entre os sete versionados em `.agents/skills/`;
- a configuração MCP é tooling do agente e não integra o bundle/runtime do RADAR;
- nenhuma sessão autenticada autoriza escrita em Production por inferência: aplicar os mesmos guardrails de ambiente e autorização do restante do projeto;
- para detalhes operacionais, leia `docs/runbooks/AGENT_BROWSER_MCP.md`.

## 9. Documentação: regra de manutenção

A documentação não existe para decorar o repositório.

### Papéis

- `AGENTS.md`: roteador obrigatório e regras de trabalho;
- `docs/reference/SYSTEM_CANONICAL_MODEL.md`: modelo integrado do produto;
- `docs/reference/PRODUCT_SURFACE_CATALOG.md`: modelo mental do usuário e contrato das superfícies;
- `docs/CURRENT_STAGE.md`: estado mutável, Production, frente ativa e ponte para o handoff corrente;
- handoff corrente apontado por `CURRENT_STAGE.md`: contexto detalhado temporário da frente ativa;
- `docs/reference/STATUS_DOCUMENTOS.md`: validade documental;
- `docs/reference/ENGINEERING_METHOD.md`: método;
- `docs/reference/FRONTEND_USER_VALIDATION_GATE.md`: aceitação pela interface real;
- ADR: decisão durável/especializada;
- plano/handoff/auditoria/evidência não apontado como corrente: contexto histórico do seu momento, não baseline automática.

### Obrigação de reconciliação

Todo novo documento classificado como **canônico** deve, na mesma entrega:

1. atualizar a rota em `AGENTS.md` se introduzir leitura obrigatória;
2. atualizar `docs/README.md`;
3. atualizar `docs/reference/STATUS_DOCUMENTOS.md`;
4. atualizar `SYSTEM_CANONICAL_MODEL.md` se mudar regra, autoridade, fluxo ou invariante;
5. atualizar `PRODUCT_SURFACE_CATALOG.md` se mudar finalidade, jornada, ação, encontrabilidade ou semântica visual de uma superfície;
6. atualizar `CURRENT_STAGE.md` quando mudar estado/prioridade;
7. reclassificar explicitamente qualquer documento anterior que deixe de orientar o presente.

Se `CURRENT_STAGE.md` nomear um handoff corrente, esse vínculo deve ser removido/substituído quando a frente encerrar. É proibido deixar dois handoffs concorrentes como “correntes”.

É proibido criar uma nova fonte canônica “solta” e esperar que um agente futuro a descubra.

## 10. Estado mutável

Não registrar aqui SHA corrente, deployment atual, fila de PRs ou conclusão temporal de fases, salvo quando indispensável à regra do roteador. Esses dados pertencem a `docs/CURRENT_STAGE.md` e devem ser revalidados ao vivo.

Essa separação é intencional: `AGENTS.md` deve envelhecer devagar; `CURRENT_STAGE.md` pode mudar com frequência.
