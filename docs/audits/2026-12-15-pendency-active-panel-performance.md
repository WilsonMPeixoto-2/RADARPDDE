# Desempenho da renderização de Pendências Operacionais — 15/12/2026

Pedido do proprietário: transformar a migração tecnológica em benefícios operacionais perceptíveis, com continuidade no GitHub. Base `27d589cf1e45cd23fdb55e739cf550558fe70122`, produção após PR #622. Não é nova regra funcional, mudança estética, deploy ou intervenção no banco.

## Gargalo no código efetivo

`src/integration/task-9-pendencias-page.js`, função renderPanel: gera tabelas desktop e cartões mobile para **todas** as quatro situações a cada renderização, mesmo quando três seções estão hidden. Busca, troca de aba e outras interações substituem o conteúdo de main-container. Os dados e contadores globais são computados antes da renderização; a duplicação da estrutura oculta não é necessária para preservá-los.

A candidata conserva as quatro seções, seus IDs, relações aria-controls/aria-labelledby e o estado hidden; somente a seção ativa gera linhas, cartões e mensagens de vazio. Ao selecionar outra aba, o renderizador existente monta seu conteúdo a partir do modelo atual. As duas apresentações responsivas da aba ativa continuam disponíveis; sem alteração de CSS, cor, tipografia, layout visível, filtro, ordem, exportação, permissões, chamadas ao serviço histórico, escrita, RLS, dados ou regras de negócio. Não há cache entre eventos e não se suprime consulta de histórico. A decoração de retificação observa mutações e continua responsável por linhas e drawer quando presentes. Foco/navegação já localizam elementos visíveis.

## Obrigações preservadas

Consultados DECISION_IMPACT_POLICY, DECISION_IMPACT_PROTOCOL, decision-impact.json e FRONTEND_USER_VALIDATION_GATE. Não altera status de obrigações T0–T6 nem cria decisão de negócio. A validação deve preservar busca e contagem nas quatro abas, acesso a registros históricos, ações e contexto do drawer, retorno do Prontuário, teclado, responsividade e autorização existente. O teste novo usa a interface real local, quatro situações com 100 registros fictícios cada, e exige que abas ocultas não montem linhas/cartões. Os testes existentes e a homologação visual aplicável permanecem necessários; não atualizar golden automaticamente.

## Evidência planejada

Workflow `pendency-active-panel-performance.yml`: mesmo código/lockfile/Node 26.15.0/Chromium, mesmo runner, substitui exclusivamente o módulo candidato pelo original do SHA fixo para executar a contraprova. A mesma jornada deve falhar apenas na nova expectativa (600 linhas/cartões nas três abas ocultas); depois restaura o módulo candidato e repete. Três sequências de cliques nas quatro abas, tempos síncronos do handler e contagem de elementos do main-container; capturas sintéticas preservadas. A candidata deve apresentar 200 representações da aba ativa (100 linhas desktop e 100 cartões mobile), zero inativas, mantendo contadores, busca e drawer. Mede custo de renderização síncrona, não latência completa de clique a paint nem Supabase real; não atribuir ganho ao Node 26 isoladamente.

Resultado ainda pendente da execução. Não publicar sem CI e validação frontend proporcional. Não tocar nas alterações de outras branches (#623 e #624).
