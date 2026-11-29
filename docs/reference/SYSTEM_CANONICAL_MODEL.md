> **Continuidade transversal:** [política de impactos de decisões](DECISION_IMPACT_POLICY.md). Regras aprovadas podem ter partes já implementadas e obrigações de UI, dados, testes ou exportações ainda futuras. Consultar a decisão superveniente e sua propagação antes de reaproveitar modelo/protótipo anterior.

# Modelo canônico integrado do RADAR PDDE

**Correções T0–T5 e continuidade:** o [contrato de correção](PRONTUARIO_CORRECAO_CONTRATO.md) distingue correção operacional de regularização documental. As seções abaixo incorporam a autoridade de prévia/confirmação transacional para correção, limpeza e exclusão causal; justificativa obrigatória ou bloqueio genérico por histórico não deve ser restaurado a partir de rotas legadas. O estado de publicação e a disponibilidade por perfil/ambiente estão no [checkpoint](../continuity/prontuario-t0-t6/CHECKPOINT.md).

**Classe documental:** Canônico — modelo funcional e arquitetural integrado  
**Atualizado em:** 25 de novembro de 2026 (reconciliação T5 e diretriz permanente D023)
**Finalidade:** leitura obrigatória antes de qualquer análise funcional, correção, implementação, refatoração ou auditoria do produto  
**Estado mutável do projeto:** `docs/CURRENT_STAGE.md`

## 0. Regra de uso

Este documento existe para responder uma pergunta simples que não deveria exigir arqueologia toda vez que um chat novo começa: **o que é o RADAR PDDE, quais regras o governam e onde cada regra realmente vive?**

Ele não substitui o código, o Supabase ou as ADRs. Ele integra essas autoridades em um mapa único para impedir que uma análise local de um arquivo, teste ou documento histórico produza uma falsa conclusão sobre o sistema inteiro.

Antes de propor qualquer mudança funcional, o executor deve:

1. identificar neste mapa a superfície, entidade, fluxo e invariantes afetados;
2. confirmar no código atual a autoridade indicada;
3. conferir Supabase/Auth/RLS/RPC/Edge Function quando a regra atravessar backend;
4. verificar se existe decisão superveniente;
5. somente então classificar o comportamento como defeito, dívida, diferença deliberada ou regra correta.

**Proibido:** criar nova regra funcional apenas porque ela parece ausente no primeiro módulo encontrado.

## 1. Baseline e estado mutável

Este arquivo descreve o **modelo estável** do produto. SHA de branch, head de PR, deployment, resultado de CI e fila corrente são deliberadamente excluídos daqui porque envelhecem mais rápido que o contrato funcional.

Para estado temporal usar exclusivamente:

- `docs/CURRENT_STAGE.md` — baseline de `main`/Production, PRs correntes, candidato auditado, gates e Preview;
- o handoff corrente apontado por `CURRENT_STAGE.md` — detalhes da frente ativa;
- evidências históricas — prova do SHA/deployment específico em que foram produzidas.

Uma referência histórica a PR ou SHA só deve aparecer neste modelo quando for necessária para explicar uma **decisão durável**, nunca para afirmar o estado corrente.

### Supabase Production

A persistência canônica continua sendo o Supabase. A reconstrução source-first confirmou as entidades, RPCs, RLS, triggers e contratos descritos nas seções seguintes.

SHA, deployment, contagens e estado remoto são voláteis e devem ser revalidados ao vivo antes de depender deles. O que este documento torna estável é o **modelo de produto e suas autoridades**, não um snapshot eterno do ambiente.

## 2. O que é o RADAR PDDE

O RADAR PDDE é um sistema institucional de gestão, controle, acompanhamento e apoio à decisão do PDDE no âmbito da 4ª CRE/SME-Rio.

Ele organiza um mesmo universo de fatos em superfícies diferentes para que o usuário consiga saber:

- qual é o estado da escola, competência e programa;
- o que foi entregue;
- o que foi analisado;
- o que está incorreto ou pendente;
- quem deve agir;
- qual é a próxima ação;
- quais despesas e notas existem;
- quais efeitos patrimoniais foram gerados;
- como a regularização evoluiu;
- como a decisão foi auditada;
- como a informação chega a relatórios e exportações.

**Direção estratégica (29/11/2026, [ADR-057](../DECISION_LOG.md#adr-057--gestão-analítica-e-inteligência-operacional-do-radar)):** o registro é início do trabalho, não seu fim. Priorizar consultas cruzadas, gestão operacional em escala, pendências, prazos, comunicação preparada para revisão, relatórios e estudo de gestão financeira baseada em evidências. Avaliar tecnologia por benefício concreto ao usuário, consistência e segurança. Capacidades futuras, incluindo agregações e saldos conciliados, dependem de plano, modelo, autorização e prova; não são funcionalidades declaradas implementadas.

Nenhuma tela cria uma fonte de verdade própria. Dashboard, Carteira, Competências, Prontuário, Pendências, Inventário, Timeline, Registros Internos, alertas, busca e exportações são **projeções do mesmo domínio**.

## 3. Precedência de autoridade

Quando houver conflito, usar nesta ordem:

1. código do SHA efetivamente analisado;
2. Supabase/Auth/RLS/RPCs/Edge Functions e dados efetivos;
3. artefato Vercel correspondente ao ambiente analisado;
4. decisões funcionais vigentes e ADRs supervenientes;
5. testes atuais que representam o contrato vigente;
6. este modelo e demais documentos canônicos;
7. auditorias, evidências, planos, handoffs e memória de conversa históricos.

Teste antigo, plano antigo ou documentação antiga não pode obrigar regressão de código correto.

## 4. Perfis e capacidades

### 4.1 Controlador

Responsável principal por uma carteira de escolas, sem que a carteira seja fronteira rígida de segurança entre Controladores da mesma CRE.

Pode, dentro do escopo autorizado:

- consultar Dashboard, Carteira, Competências, Prontuário, Pendências e Inventário;
- lançar bonificação e análise técnica;
- cadastrar/editar despesas e Notas Fiscais;
- abrir, acompanhar, registrar envio, reanalisar, cancelar e reabrir Pendências;
- registrar contatos/cobranças;
- cadastrar/editar bens nos limites permitidos;
- colaborar em escola de colega da mesma CRE sem transferir a responsabilidade principal.

Não pode:

- redistribuir `controller_id` pela edição comum da escola;
- alterar identidade institucional reservada;
- administrar contas/equipe como função cotidiana;
- agir fora da CRE sem escopo explícito.

### 4.2 Assistente de Verbas Federais

Perfil operacional transversal da CRE.

Além das capacidades operacionais, pode:

- cadastrar escola institucionalmente válida;
- redistribuir carteira individualmente e em lote;
- cadastrar, editar e desativar Controladores e integrantes de Inventário;
- administrar as contas Auth correspondentes pelo backend protegido;
- executar retificações autorizadas;
- atuar transversalmente nas escolas da CRE.

### 4.3 Gestão SME

Perfil gerencial.

Pode:

- consultar dados institucionais e gerenciais;
- consultar Pendências sem mutação operacional;
- acessar configurações globais autorizadas;
- criar exercícios/competências e manter calendário quando permitido;
- cadastrar/editar/desativar programas conforme contrato atual.

Não recebe, como regra, mutações operacionais de Pendências nem análise técnica editável nas superfícies restritas.

### 4.4 Equipe de Inventário

Perfil patrimonial da própria CRE.

Pode:

- consultar escolas, programas e bens necessários ao trabalho patrimonial;
- operar as mutações patrimoniais autorizadas;
- concluir inventariação e registrar responsável.

Não ganha por isso capacidade de alterar bonificação, análise documental, cadastro escolar, contatos ou configurações.

### 4.5 Administrador técnico

`technical_admin` é papel autenticado técnico, não um quinto perfil funcional cotidiano.

Pode atuar sobre infraestrutura, perfis, escopos, importação, auditoria e operações técnicas autorizadas. A simulação visual de Controlador, Assistente, SME ou Inventário **não troca o JWT nem reduz a autoridade real**.

### 4.6 Anônimo

Não acessa dados institucionais.

## 5. Superfícies e finalidade

| ID | Superfície | Finalidade principal |
|---|---|---|
| S-01 | Dashboard | sintetizar estado, prioridade, indicadores e próximos passos |
| S-02 | Carteira | localizar, comparar e abrir escolas |
| S-03 | Competências | acompanhar o ciclo mensal de bonificação, análise e regularização |
| S-04 | Pendências | operar e acompanhar o passivo documental transversal |
| S-05 | Prontuário | concentrar o contexto completo da unidade escolar |
| S-06 | Capital e Inventário | controlar bens permanentes, encaminhamento e inventariação |
| S-07 | Registros Internos | consultar trilha administrativa autorizada |
| S-08 | Configurações SME | manter exercício, competências, prazos, programas e configuração global |
| S-09 | Gestão de Equipe | administrar Controladores, Inventário, contas e carteiras |
| S-10 | Exercícios | criar/selecionar contexto anual coerente com as competências |
| S-11 | Programas | manter catálogo global e vigência dos programas |
| S-12 | Alertas | apontar itens que exigem atenção e levar ao contexto correto |
| S-13 | Busca global | localizar recursos autorizados e navegar para a superfície adequada |
| S-14 | Exportações | gerar relatórios institucionais, SME e Pendências com auditoria |
| S-15 | Autenticação | estabelecer sessão, perfil efetivo, escopos e bloqueio anônimo |
| S-16 | Modais/confirmações | editar ou confirmar ação contextual sem perder foco e contexto |
| S-17 | Formulários | editar estado de negócio com validação, persistência e releitura |
| S-18 | Loading/vazio/erro | explicar estado e permitir recuperação segura |
| S-19 | Monitoramento Production | detectar problemas do ambiente publicado sem substituir validação funcional |

### Rotas principais

- Dashboard: `dashboard`;
- Carteira: `escolas`;
- Competências: `competencias`;
- Pendências: `pendencias`;
- Prontuário: `prontuario` + escola;
- Inventário: `inventario`;
- Registros Internos: `auditoria`;
- Configurações SME: `sme-config`;
- Gestão de Equipe: `equipe`.

## 6. Mapa de entidades

```text
app_config
├─ competences
└─ configuração global

programs
└─ school_programs ── schools ── controllers
                         │
                         ├─ verifications  [school + competence + program]
                         │    ├─ bonification
                         │    ├─ analysis
                         │    └─ bonus_result
                         │
                         ├─ registered_invoices
                         │    ├─ verification_id
                         │    ├─ program_id
                         │    ├─ registered_invoice_id = identidade da própria linha
                         │    └─ linked_asset_id ── assets
                         │
                         ├─ pendencies
                         │    ├─ competence_origin
                         │    ├─ program_id
                         │    ├─ document_key
                         │    └─ registered_invoice_id opcional quando a pendência é individual
                         │          ├─ pendency_attempts
                         │          └─ pendency_contacts
                         │
                         └─ administrative_logs

Auth user
└─ user_profiles
   ├─ controller_id
   ├─ inventory_member_id
   ├─ cre_scope
   └─ user_school_scopes
```

`audit_events` é trilha técnica; `administrative_logs` é histórico funcional/administrativo.

## 7. Contextos estruturantes

### 7.1 Avaliação mensal

Identidade lógica:

```text
school + competence + program
```

É representada em `verifications`.

### 7.2 Nota Fiscal / despesa

Cada linha em `registered_invoices` tem identidade própria. Para análise documental individual e Pendência fiscal, a identidade canônica é o `registered_invoice_id`.

**Regra de independência operacional:** o ciclo de despesas é independente do ciclo de bonificação. Para perfis com capacidade de escrita em despesas, cadastrar, editar, excluir, analisar documento fiscal, operar Consulta Assessoria e seguir Pendência/novo envio/reanálise **não depende** do valor de `bonification.notaFiscal` nem de `bonus_result`. Essas operações não reabrem o resultado consolidado da bonificação. Critérios derivados de Assessoria/Inventário acompanham os registros de origem conforme suas regras expressas; não se deve confundir essa projeção com uma nova consolidação.

### 7.3 Pendência documental genérica

Contexto canônico:

```text
school + competence_origin + program + document
```

Quando o documento é uma NF ou dimensão individual de NF, acrescenta-se:

```text
+ registered_invoice_id
```

### 7.4 Competência global

`RadarCompetenceContext` é a autoridade do mês ativo.

A competência é usada por Dashboard, Carteira, Competências, Prontuário, timeline, alertas e exportações conforme a superfície.

**Exceção deliberada:** Pendências é passivo transversal e abre em **Todas as competências**. A competência global continua visível, mas não filtra silenciosamente a fila.

## 8. Fato compartilhado não significa apresentação idêntica

Esta é uma regra central do produto.

Duas telas podem mostrar o mesmo fato sob projeções diferentes, desde que a diferença seja intencional e documentada.

### 8.1 Antiguidade de Pendência

- **Página completa de Pendências:** mede a antiguidade histórica total desde `dataAbertura` e usa esse critério para acompanhamento/filtros/ordenação da Pendência aberta.
- **Dashboard/Carteira:** podem medir o tempo da **ação operacional corrente**, isto é, desde quando a providência atual voltou para a escola ou ficou aguardando reanálise.

Essas métricas não devem ser unificadas.

### 8.1.1 Orientação operacional contextual — D022

O incremento do PR #565 organiza sugestões de próxima ação no Dashboard e no Prontuário a partir dos registros já carregados. A indicação informa objeto, motivo, escola, competência e programa conhecidos e conduz ao fluxo existente; não decide análise nem grava um evento por conta própria. Reutiliza `operational-projection`, `invoice-document-analysis`, `fluxo-operacional`, competência canônica e capacidades reais.

O recorte informa escolas e registros considerados. Contexto mensal ausente não é criado para gerar sugestão; campo de análise ausente não comprova falta de arquivo. Resultado histórico de bonificação com indicação explícita de consolidação pendente exige próximo passo de reconsolidação. Isso conserva a diferença entre resultado anterior e avaliações modificadas. A tela da escola começa compacta para preservar o acesso aos documentos; o operador pode expandir a orientação.

A experiência documental autorizada em D022 é somente leitura, com fonte/página/hash e revisão humana. Fatos extraídos, compatibilidade entre documentos e registros existentes são camadas distintas; sugestão não é conclusão administrativa nem autorização automática para comandos institucionais. A publicação, a cobertura por perfil e as provas por SHA ficam no checkpoint; o piloto local não equivale a importação documental pela interface.

### 8.2 Nota Fiscal

- bonificação de `notaFiscal`: agregada no contexto mensal;
- cadastro e ciclo operacional da despesa: independentes da bonificação e da consolidação;
- análise técnica: individual por NF;
- resumo técnico mensal: derivado das análises individuais;
- `Sim`, `Não`, `Não se aplica`, ausência de preenchimento ou `bonus_result` consolidado não funcionam como autorização para o domínio de despesas.

### 8.3 Consulta Assessoria

Cada NF de serviço possui estado individual. O resumo mensal é derivado do conjunto das NFs de serviço do contexto.

### 8.4 Ordem dos programas

`PDDE Básico` pode aparecer primeiro na interface de avaliação, sem reordenar a persistência de `programasIds`.

### 8.5 Timeline

É projeção de leitura. Não cria tabela nem grava evento derivado.

### 8.6 Gestão SME

A SME observa o mesmo universo de fatos, mas a interface omite detalhe técnico não autorizado. Ocultar não significa possuir uma fonte paralela.

## 9. Fluxos ponta a ponta

## 9.1 Login e abertura do produto

```text
usuário entra
→ Supabase Auth valida sessão
→ user_profiles/profiles/escopos definem autoridade
→ RLS permanece como segunda barreira
→ dados autorizados são carregados
→ competência/contexto são aplicados
→ rota pendente é resolvida
→ interface é renderizada
```

Autoridades principais:

- `RadarSessionService` / bootstrap Auth;
- Supabase Auth;
- `user_profiles`, `profiles`, `user_school_scopes`;
- RLS;
- navegação canônica e contexto global.

## 9.2 Alterar bonificação ou análise mensal

```text
controle visível
→ VerificationService
→ regra de competência/perfil/estado consolidado
→ alteração da verification
→ saveVerificationWithLog
→ RPC save_verification_with_log
→ retorno autoritativo
→ estado local
→ tela
→ refresh/releitura
```

Bonificação, análise e Pendência são dimensões independentes. Uma não deve ser inferida automaticamente da outra fora das regras expressas. O caminho acima descreve o lançamento ordinário; correções operacionais já existentes usam `RadarOperationalCorrectionClient`, `preview_operational_change` e `apply_operational_change`, com alvo, efeitos, versões e confirmação conforme §9.11.

## 9.3 Cadastrar/editar Nota Fiscal ou despesa identificada

```text
formulário NF
→ InvoiceService.save
→ valida perfil, contexto, tipo, valor e programa pelas regras próprias da despesa
→ se o contexto mensal ainda não existir, materializa verification vazia na mesma transação
→ invoice-effects planeja efeitos
→ DataService/Repository
→ saveInvoiceWithEffects
→ RPC canônica (v2 quando a intenção idempotente é usada)
→ registered_invoices
→ assets/verifications/log conforme efeitos
→ retorno autoritativo
→ incorporação/reconciliação local
→ tela
→ refresh/releitura
```

Efeitos por tipo:

- `consumo`: sem patrimônio;
- `permanente`: gera/mantém bem vinculado;
- `servico`: participa da dimensão Consulta Assessoria;
- `boleto_internet`: tipo de gasto de NF, somente Educação Conectada;
- `a_identificar`: não usa o fluxo comum de uma despesa identificada.

A `verification` é necessária como vínculo estrutural do contexto escolar/mês/programa, mas **não significa que a bonificação tenha começado**. A primeira despesa pode materializar essa linha com bonificação ainda vazia. Alterar uma despesa nunca limpa `bonus_result`; corrigir a própria bonificação usa a autoridade específica de correção e pode deixar o programa pendente de nova consolidação (§9.11). A consolidação anterior não é bloqueio genérico para corrigir.

A retificação cadastral do mesmo lançamento permite descrição, número/referência e valor mesmo com Pendência ativa. A correção de tipo é permitida com histórico exclusivamente fiscal (`notaFiscal`), quando todas as Pendências estão Resolvidas/Canceladas e nunca houve `consAssessoria`. Contexto e histórico permanecem; `a_identificar` não muda de tipo pelo editor e um bem já `Inventariada` não pode ser removido por essa conversão. O contrato é compartilhado entre editor e autoridade de salvamento no `InvoiceService`, com antes/depois no log e as versões esperadas no comando atômico existente.

## 9.3.1 Registrar saída da conta PDDE Qualidade sem Ação Integrada

Controlador e Assistente registram a movimentação no Prontuário/competência,
preenchendo somente os dados conhecidos (data do débito, referência, descrição,
valor e observação são opcionais). `quality_provisional_movements` é entidade
separada de `registered_invoices`: não cria NF, Pendência ou avaliação fiscal,
não participa de totais de NF e não preenche bonificação. Pode existir antes
de haver programas vinculados à escola. A leitura/CRUD é dirigida à escola e
competência no Supabase; o painel usa retorno remoto, reload ou Atualizar,
sem bootstrap global nem polling próprio. Modos sem Supabase não expõem esse painel.

Durante a consulta e quando não há registros, a apresentação é compacta, com
Atualizar e Registrar saída acessíveis e descrição completa em Ver detalhes.
Carregamento não antecipa conclusão de ausência de registros. Resultados existentes
e erros permanecem expandidos; trocar escola/competência recolhe os detalhes vazios.
Essa apresentação não altera consultas, capacidades, estados ou a autoridade de gravação.

Ao conhecer a Ação Integrada, o operador escolhe um programa Qualidade vinculado
à escola e utiliza o formulário fiscal existente. `InvoiceService` e Repository
encaminham a identificação para `identify_quality_provisional_movement`:
o wrapper chama a autoridade fiscal idempotente existente e vincula o provisório
na mesma transação. Versão conflitante/falha não baixa o provisório nem deixa NF
parcial; repetir a mesma operação não duplica NF. O identificado deixa de aceitar
edição/exclusão como provisório. Se a NF for excluída legitimamente depois, o
registro permanece identificado, sem inventar outra identificação automática.

Regras de NF, patrimônio, Assessoria, bonificação e autorização colaborativa
permanecem canônicas. As políticas novas reutilizam os conjuntos escolares de
leitura/escrita existentes. Esse registro de conta não altera o contrato fiscal
`a_identificar`, que já tem escola, competência e programa conhecidos.

## 9.4 Criar `a_identificar`

```text
usuário registra uma saída cuja natureza ainda não pode ser identificada
→ interface fixa automaticamente a classificação como Despesa a identificar
→ não expõe Consumo / Serviço / Permanente / Boleto neste estágio
→ usuário informa apenas os dados provisórios já conhecidos
→ InvoiceService
→ operação atômica específica
→ registered_invoice + análise Incorreto + Pendência individual
→ save_unidentified_expense_with_pendency
→ retorno autoritativo
→ Prontuário mostra a despesa e a ação Visualizar pendência
```

Regra inegociável: **novo `a_identificar` nasce `Incorreto + Pendência` na mesma operação**.

No cadastro fiscal `a_identificar`, a natureza final da despesa não é escolha do usuário. Descrição, valor e referência opcional pertencem ao lançamento; a observação provisória é projetada na Pendência. Esse fluxo fiscal não possui campo de negócio para “data da saída/débito”: `registered_at` e `dataAbertura` são datas técnicas/auditáveis e não devem ser reinterpretadas como esse dado. O `debit_date` da movimentação de conta descrita na seção 9.3.1 pertence à entidade separada.

Enquanto a Pendência vinculada está aberta, os dados provisórios editáveis podem ser retificados pela **retificação auditável existente**, preservando ID, tipo `a_identificar`, escola, competência, programa, histórico e vínculo da Pendência. A observação/motivo da Pendência continuam editáveis no próprio drawer.

O editor comum não transforma despesa identificada em `a_identificar`.

## 9.5 Identificar posteriormente um `a_identificar`

A identificação acontece quando chega o **primeiro documento capaz de identificar a despesa provisória**. Há caminhos de acesso diferentes para a mesma operação:

```text
Prontuário
→ linha da Despesa a identificar
→ Visualizar pendência
→ drawer da Pendência
→ Registrar envio / identificação da despesa
```

ou pela superfície geral de Pendências, onde a Pendência aberta vinculada ao `a_identificar` expõe a ação equivalente.

A operação continua sendo a já consolidada de registro de tentativa documental:

```text
Pendência Aberta
→ Registrar envio / identificação da despesa
→ informar o primeiro documento recebido
→ escolher a natureza final permitida
   consumo | permanente | servico | boleto_internet quando Educação Conectada
→ preservar registered_invoice_id e o ID da própria Pendência
→ atualizar a mesma despesa
→ criar efeito de serviço ou patrimônio se necessário
→ criar tentativa
→ Pendência = Aguardando reanálise
→ análise da NF = Não analisado
→ persistir atomicamente
→ reler
```

A identificação **não cria uma segunda despesa** e não cria uma nova Pendência. Ela encerra a condição provisória de “despesa a identificar” no mesmo lançamento; a despesa passa a seguir as regras canônicas do tipo identificado.

Apresentar o documento não resolve a Pendência. Em **Aguardando reanálise**, o Prontuário expõe o próprio estado como ação clicável de reanálise e a página de Pendências mantém **Reanalisar** como segundo caminho para a mesma ação. Reanálise correta resolve a Pendência; reanálise incorreta devolve a mesma Pendência para **Aberta / Escola**, quando um novo envio corretivo volta a ser cabível.

## 9.6 Análise individual de NF e abertura de Pendência

```text
NF sem análise
→ usuário escolhe situação
→ se Correto/Correto (Atrasado), grava análise individual
→ se Incorreto, fluxo atômico abre Pendência vinculada à mesma NF
→ resumo mensal de notaFiscal é recalculado
```

Precedência do resumo técnico:

```text
Incorreto
> Não analisado
> Correto (Atrasado)
> Correto
```

Uma NF com Pendência ativa não pode ser estruturalmente editada pelo fluxo comum.

## 9.7 Consulta Assessoria

Somente NF de `servico` participa.

Autoridades distintas e deliberadas:

- edição ordinária: `InvoiceService.updateServiceAdvisory`;
- abertura `Incorreto + Pendência` e reanálise: `service-advisory-pendency.js`;
- novo envio corretivo: `service-advisory-corrective-submission.js`;
- persistência: RPC específica da operação.

Fluxo:

```text
NF de serviço
→ registrar se consulta foi enviada
→ analisar consulta individualmente
→ Incorreto exige Pendência atômica da mesma NF
→ novo envio ocorre em Pendências
→ reanálise decide se resolve ou volta à escola
→ resumo mensal é derivado das NFs de serviço
```

Resumo mensal:

- `Sim`: ao menos uma consulta exigível foi enviada;
- `Não`: existem NFs de serviço e nenhuma foi enviada;
- `Não se aplica`: não existe NF de serviço.

Pendência da NF A nunca bloqueia a NF B.

## 9.8 Ciclo genérico de Pendência

Estados canônicos:

```text
Aberta
Aguardando reanálise
Resolvida
Cancelada
```

Transições:

```text
abertura
→ Aberta / próximo ator = Escola

novo envio corretivo
→ Aguardando reanálise / próximo ator = Controlador

reanálise correta
→ Resolvida

reanálise incorreta
→ Aberta / próximo ator = Escola

arquivo indisponível
→ Aberta / próximo ator = Escola

cancelamento autorizado
→ Cancelada

reabertura de Resolvida/Cancelada
→ Aberta / próximo ator = Escola
```

Regras:

- Aberta e Aguardando são estados ativos;
- novo envio nunca resolve;
- reanálise exige a tentativa real mais recente ainda não analisada;
- reanálise valida escola, competência, programa, documento e, quando aplicável, `registered_invoice_id`;
- histórico e tentativas são preservados pelo fluxo ordinário; correções explícitas da T5 reconciliam fatos por identidade e registram o antes/depois administrativo;
- `dataAbertura` não é reescrita quando a ação volta à escola.

### 9.8.1 Correção granular de histórico — contrato T5

O mesmo contrato `preview_operational_change` / `apply_operational_change` recebe `correct_attempt`, `delete_attempt`, `correct_review`, `delete_review`, `correct_contact` e `delete_contact`. O ID de uma reanálise é o da linha persistida de `pendency_attempts` que a contém. A interface não usa posição do array, número de exibição ou texto para escolher o alvo. A prévia informa o objeto, os campos Antes/Depois, o estado resultante e as preservações; digest, versões e recibo são calculados no servidor.

Texto/link não altera resultado. Data de disponibilização recalcula o atraso da análise dependente pelo prazo da competência, preservando entrega e resultado da bonificação. Remover a reanálise preserva o envio e sua autoria; remover o envio retira também sua revisão e projeções causais. Não reativar tentativa substituída, apagar cancelamento/reabertura posterior independente nem inventar aprovação, erro ou data. Sem revisão válida, a análise dependente fica Não analisado; com envio válido, a Pendência aguarda reanálise. História ambígua oferece alcances maiores explícitos e uma nova prévia, nunca uma exclusão ampliada automática.

Contatos gerais da escola têm identidade própria e não precisam de competência artificial. Corrigir/excluir um contato não resolve Pendência nem apaga mensagens externas. Desvinculação explícita preserva o contato escolar. A retificação manual mantém a origem manual, item/motivo/responsável necessários e observação opcional, inclusive vazia; editar rótulo não converte a ocorrência em documental.

Disponibilidade efetiva é distinta da regra aprovada: o contrato usa a migration 69 e a flag `granularHistoryRelease`, desligada por padrão na configuração e habilitada mediante release. O valor padrão no código não demonstra o valor servido em Production. Ver estado e provas no checkpoint.

## 9.9 Capital e Inventário

Estados operacionais centrais:

```text
Não encaminhada
→ Encaminhada
→ Inventariada
```

`Inventariada` é terminal no fluxo ordinário.

Proteções atuais:

- `InventoryService.forward()` rejeita reencaminhamento indevido;
- trigger `assets_protect_inventoried_terminal_state` impede rebaixamento de status;
- `assets_protect_inventoried_terminal_delete` preserva o bem terminal contra DELETE ordinário;
- `registered_invoices_protect_inventoried_delete` preserva sua NF no caminho ordinário; a exclusão composta autorizada de T3/T4 é uma exceção transacional planejada, não um DELETE irrestrito. O plano identifica bem exclusivo, preserva bem compartilhado e serializa com alterações concorrentes;
- edição posterior da NF vinculada deve preservar status, processo e metadados da inventariação.

Nota permanente e bem derivado devem permanecer coerentes no mesmo contexto. A T5 acrescenta `correct_inventory` para corrigir status, processo, data, membro e observação, inclusive reverter uma conclusão digitada por engano. A reversão remove metadados de conclusão e recompõe apenas o encaminhamento derivado; não altera entregas fiscais nem o resultado da bonificação. `delete_asset` remove bem manual independente; um bem de NF oferece correção patrimonial ou exclusão causal da própria despesa, conforme capacidade, sem deixar NF órfã. Inventário opera seu domínio autorizado e não ganha exclusão fiscal. Nenhuma ação realiza baixa no SIGMA, SEI ou Processo.Rio. Disponibilidade por ambiente depende da migration e da flag T5 registradas no checkpoint.

`encampInventario` é derivado do conjunto de bens permanentes vinculados:

- nenhum permanente: `Não se aplica`;
- algum ainda não encaminhado: `Não`;
- todos Encaminhada/Inventariada: `Sim`.

## 9.10 Excluir Nota Fiscal

A exclusão causal autorizada identifica a NF por ID, mostra suas dependências e exige confirmação do plano do servidor. Histórico individual ou bem `Inventariada` não constituem recusa genérica nessa operação: as Pendências fiscais/Assessoria da própria NF, suas tentativas e contatos vinculados e o bem exclusivo podem integrar a exclusão prevista. Bem compartilhado, nota vizinha, contatos gerais e resultado consolidado da bonificação são preservados. Resumos e critérios derivados são recalculados conforme os registros restantes; a prévia informa os efeitos concretos antes de gravar.

```text
usuário escolhe a NF
→ preview_operational_change / delete_invoice
→ identifica dependências e preservações por ID
→ confirmação explícita do alcance
→ apply_operational_change com digest, versões e idempotência
→ efeitos causais na mesma transação + registro administrativo
→ retorno autoritativo e releitura das projeções
```

Se a despesa originou uma identificação do PDDE Qualidade, a saída provisória vinculada volta a aguardar identificação. A operação não transfere lançamentos, não executa baixa patrimonial externa e não elimina a auditoria administrativa da correção. As proteções das rotas ordinárias, importações e DELETE direto continuam válidas; não contornar a autoridade composta com `InvoiceService.remove` ou exclusões avulsas.

### 9.10.1 Excluir lançamentos do mês ou programa incorreto

Esta operação tem identidade escola + competência + programa e é distinta da exclusão de uma NF isolada. A prévia de `delete_context` identifica avaliação mensal, despesas e dependentes comprovados; digest e versões impedem confirmação baseada numa lista desatualizada. Programas e competências vizinhos, contatos gerais e bens compartilhados permanecem. Uma saída provisória identificada retorna ao estado de identificação quando sua despesa é removida. O histórico administrativo da correção permanece.

A ação fica em **Ações do programa**. É uma exclusão seguida, se necessário, de novo cadastro no contexto correto; não há transferência automática. Exige capacidade efetiva e backend compatível, com a disponibilidade de release registrada no [checkpoint](../continuity/prontuario-t0-t6/CHECKPOINT.md).

## 9.11 Correção, limpeza e regularização

O operador autorizado confere o objeto, o estado atual, os efeitos e as preservações antes de confirmar. A observação da correção é opcional. Novos documentos recebidos continuam pelo ciclo de **Novo envio → Reanalisar**; corrigir erro de lançamento não exige um envio ou uma reanálise fictícios.

| Intenção | Autoridade e alcance |
|---|---|
| Corrigir uma análise | `correct_analysis`: altera o resultado do item identificado e apenas os efeitos causais apresentados. NF e Assessoria permanecem individuais por nota. |
| Retirar o resultado atual | `clear_analysis`: retorna a análise a **Não analisado** e aplica somente os efeitos da prévia; não equivale a excluir todo o histórico. |
| Excluir uma Pendência específica | `delete_pendency`: atua na identidade selecionada e nos dependentes demonstrados; as restrições materiais, inclusive Pendência obrigatória, continuam explícitas. |
| Excluir análise e Pendências do item | `clear_item_history`: remove as Pendências do item em qualquer estado e seus envios, reanálises e contatos vinculados. Preserva o documento, despesa, patrimônio, outros itens, contatos gerais, bonificação e auditoria administrativa. |
| Corrigir bonificação | `correct_bonification`: corrige ou confere o critério autorizado, preservando dimensões independentes. Se havia resultado consolidado, o programa passa a **Alterações pendentes de consolidação** até **Consolidar bonificação**. |

A correção de bonificação não resolve, cancela ou reabre Pendências automaticamente. Extratos não admitem **Não se aplica**. Assessoria e Encaminhamento ao Inventário são critérios derivados dos registros de origem, sem escolha manual de resultado. A Declaração BB Ágil possui regra expressa ao entrar/sair de **Não se aplica**: sua análise vai a **Correto**/**Não analisado**, e Pendência ativa exige conferência/correção prévia. Essa exceção é apresentada no plano e não autoriza efeitos implícitos sobre outros itens.

Após reconsolidar, novas consultas/exportações usam os dados atuais; um XLSX já baixado não é regravado pelo servidor. Não confundir sucesso da gravação com sucesso da atualização local: recibo confirmado exige reconciliação, sem repetir a mutação apenas para recuperar a tela.

## 9.12 Gestão de Equipe

```text
interface
→ DirectoryService
→ TeamAccountGateway
→ Edge Function team-account-management
→ Auth Admin + RPC transacional
→ banco/Auth
→ compensação ou reconciliação em falha parcial
→ retorno
→ releitura
```

Desativar Controlador exige carteira vazia ou redistribuição conforme fluxo autorizado. Não se bloqueia/desfaz Auth a partir de uma suposição quando a resposta do banco é ambígua.

## 9.13 Navegação contextual

`RadarNavigationHistory` mantém a rota canônica. `RadarNavigationContext` preserva retorno, competência, scroll e foco para superfícies de aprofundamento.

Prontuário e Pendências podem restaurar a origem operacional; uma rota direta sem origem usa fallback seguro.

## 9.14 Exportações

Exportação não é fonte de verdade.

Ela usa dados autorizados em memória, filtros/contexto vigentes e exige auditoria administrativa do download conforme o fluxo correspondente.

Principais produtos:

- relatório institucional;
- Excel SME mensal de 27 colunas A:AA;
- XLSX de Pendências com `RESUMO` e `PENDÊNCIAS`.

## 10. Autoridades atuais por domínio

| Domínio/operação | Autoridade funcional principal | Persistência/backend |
|---|---|---|
| sessão/autorização | Session/Auth bootstrap + Access Policy | Supabase Auth + RLS |
| competência global | `RadarCompetenceContext` | `competences` / `app_config` |
| bonificação/análise/consolidação | `VerificationService` + domínio operacional | `save_verification_with_log` |
| escola/carteira | `SchoolService` | `save_school_with_programs`, `assign_controller_with_log` |
| Pendência genérica | `pendencias.js` + `PendencyService` | `save_pendency_command`, `reanalyze_pendency_with_verification` |
| NF/despesa | `InvoiceService` + `invoice-effects.js` + análise individual | `save_invoice_with_effects_v2`, `delete_invoice_with_effects` |
| NF incorreta/Pendência individual | `InvoiceService` + integração atômica | `save_invoice_document_with_pendency` |
| novo envio NF | `PendencyService`/integração individual | `register_invoice_document_attempt` |
| reanálise NF | `PendencyService`/integração individual | `reanalyze_invoice_document_pendency` |
| Assessoria ordinária | `InvoiceService.updateServiceAdvisory` | `save_invoice_with_effects`/RPC aplicável |
| Assessoria Incorreto/reanálise | `service-advisory-pendency.js` | RPCs de Pendência da Assessoria |
| novo envio Assessoria | `service-advisory-corrective-submission.js` | `register_service_advisory_attempt` |
| patrimônio | `InventoryService` | `save_asset_with_log`, `save_asset_with_verification_and_log` |
| equipe/Auth | `DirectoryService` + TeamAccountGateway | Edge Function + RPCs de equipe |
| configurações | `ConfigurationService` | RPCs de calendário/exercício/programa |
| timeline | `RadarSchoolTimeline` | somente leitura |
| navegação | `RadarNavigationHistory` + `RadarNavigationContext` | sessionStorage para retorno contextual |
| performance | diagnóstico/medição apenas | **não é autoridade de negócio** |

## 11. Bootstrap, composição e sincronização

A aplicação possui módulos carregados em fases diferentes. A ordem é parte do contrato quando uma extensão depende de outra.

No baseline atual:

- `app.js` é o núcleo;
- integrações de navegação/Auth carregam depois;
- `product-extensions-bootstrap.js` instala extensões de produto;
- `atomic-analysis-pendency.js` continua na frente da cadeia crítica;
- `service-advisory-pendency.js` e `service-advisory-corrective-submission.js` mantêm autoridades diferentes;
- `critical-action-guard.js` integra a cadeia crítica;
- `operational-write-performance.js` envolve somente medição/tracing e **não decide consistência funcional**;
- `operational-context-refresh.js` controla releitura contextual, throttle, refresh pendente e proteção durante edição;
- `operational-realtime-invalidation.js` depende do controlador de refresh e apenas transforma Broadcast em invalidação/releitura segura.

Instalações dependentes de autenticação não podem expirar pelo tempo gasto na
tela de login. Ações de contato/cancelamento/reabertura e retificação aguardam
`radar:application-services-ready`; a ponte operacional aguarda também a
competência canônica. Task 9 publica `radar:pendency-page-ready` ao concluir sua
instalação para os dependentes que ainda aguardam a página. Instalação é idempotente;
os sinais de readiness não concedem capacidades nem substituem Auth/RLS.

### 11.1 Fila de leitura e gravação

Escritas remotas são serializadas entre si. Leitura operacional de background não pode permanecer na frente de uma ação explícita de persistência.

Regras:

- leitura iniciada depois de escrita pendente aguarda aquela escrita;
- leitura já em andamento não bloqueia uma nova escrita;
- iniciar uma escrita invalida e aborta leitura contextual obsoleta;
- resposta obsoleta não pode sobrescrever retorno autoritativo mais novo.

### 11.2 Cancelamento de contexto obsoleto

Leituras operacionais usam `AbortController`/`AbortSignal`. Troca de competência ou início de gravação pode cancelar o request anterior.

Cancelamento esperado pelo próprio RADAR é estado de concorrência, não erro funcional para o usuário.

### 11.3 Sincronização entre sessões

Supabase Realtime Broadcast é usado **somente como mecanismo de invalidação**.

Fluxo:

```text
mudança persistida no PostgreSQL
→ trigger emite Broadcast privado mínimo
→ outra sessão recebe a invalidação
→ relê o contexto no Supabase
→ RLS filtra o que a sessão pode acessar
→ DataService/StatePort reconciliam
→ UI converge
```

O Broadcast não transporta registros operacionais. A fonte canônica continua sendo o Supabase.

Para entidade coberta e `schoolId` conhecido, Dashboard, Carteira e Competências
recalculam a projeção sobre a fatia escolar canônica atualizada. A natureza
agregada da tela não exige, por si só, uma leitura global. A cobertura validada
pelo Repository/DataService decide se a fatia pode ser aplicada; bootstrap,
competência, reconexão e invalidade/incerteza do contexto mantêm fallback global.

Se a invalidação chegar durante edição, o refresh fica pendente e só é aplicado quando a superfície volta a ser segura.

O contrato detalhado está em `docs/decisions/ADR-054-sincronizacao-operacional-realtime.md`.

Qualquer auditoria que descreva performance, cache ou Realtime como autoridade de negócio está usando um modelo incorreto.

## 12. Decisões substituídas ou refinadas

### Production em LocalStorage

Superada. Supabase é a persistência canônica de Production.

### `boletoInternet` como documento autônomo

Superada. `boleto_internet` é tipo de gasto dentro de Notas Fiscais, exclusivo de Educação Conectada.

### NF com análise/Pendência agregada única

Superada pelo contrato individual do PR #211 / ADR-050. Bonificação permanece agregada, análise e Pendência são individuais.

### `a_identificar` sem estado técnico automático

Superada para novos registros. Novo `a_identificar` nasce `Incorreto + Pendência`. Registros históricos legítimos continuam preservados sem backfill inventado.

### Somente Controlador reanalisar

Superada. Controlador, Assistente e `technical_admin` podem reanalisar; SME e Inventário não.

### Competência global filtrando Pendências automaticamente

Superada/refinada pela ADR-044. Pendências é transversal.

### Performance como autoridade de consistência

Superada pelo PR #282. Performance é observação/diagnóstico.

### `Inventariada` passível de rebaixamento por resalvamento

Superada pelo PR #265 para resalvamento ordinário. `Inventariada` continua terminal nesse fluxo. Exclusão causal T3/T4 (§9.10) e correção patrimonial explícita T5 (§9.9) são exceções com prévia, capacidades próprias, efeitos transacionais e auditoria. Não transformar a exceção em permissão para resalvar arbitrariamente o estado terminal.

### Repetir escrita remota após resposta perdida para recuperar UI

Superada pelos guardrails posteriores. Commit remoto confirmado e reconciliação local são fronteiras diferentes.

## 13. Invariantes que não podem regredir

1. Supabase é a fonte canônica de persistência em Production.
2. Production e operações críticas são fail-closed quando a segurança/integridade exigir.
3. `RadarCompetenceContext` é a autoridade do mês global.
4. Pendências é transversal entre competências por padrão.
5. Bonificação, análise técnica e Pendência são dimensões independentes.
6. Página de Pendências usa antiguidade histórica; Dashboard/Carteira podem usar tempo da ação corrente.
7. NF possui análise e Pendência individuais por `registered_invoice_id`.
8. Bonificação de NF permanece agregada.
9. Resumo técnico de NF é derivado, não uma segunda análise compartilhada.
10. `a_identificar` novo nasce `Incorreto + Pendência` atomicamente.
11. Legados legítimos não recebem associação, análise ou Pendência fabricadas.
12. `boleto_internet` não volta a ser documento autônomo.
13. Consulta Assessoria é individual por NF de serviço.
14. Pendência da NF A nunca bloqueia a NF B.
15. Novo envio não resolve Pendência.
16. Reanálise exige tentativa/contexto/versionamento válidos.
17. Correções não apagam história independente; limpezas/exclusões explícitas atingem somente o alcance causal mostrado e preservam auditoria administrativa.
18. `Inventariada` é terminal no fluxo ordinário; exceções de correção/exclusão exigem comando autorizado e transacional.
19. NF permanente e bem vinculado mantêm coerência transacional.
20. Controlador não redistribui `controller_id` por edição comum.
21. Identidade institucional da escola não é sintetizada.
22. `technical_admin` não perde autoridade real ao simular perfil visual.
23. Timeline é projeção e não fonte de verdade.
24. Exportação não altera dados de negócio e preserva auditoria exigida.
25. Commit remoto confirmado não deve ser repetido apenas para recuperar estado local.
26. Wrapper de performance não pode decidir regra funcional.
27. Layout aprovado de Prontuário/Pendências não deve ser redesenhado por plano histórico.
28. Comunicação externa gerada não expõe o nome interno `RADAR PDDE`.
29. Nenhuma mudança que afete o usuário é concluída sem o gate de frontend real.
30. Broadcast Realtime sinaliza invalidação; não vira fonte de verdade nem transporta registro operacional canônico.
31. Toda convergência entre sessões relê o Supabase e continua submetida à RLS.
32. Leitura operacional de background não pode bloquear uma gravação explícita do usuário.
33. Request contextual obsoleto pode e deve ser cancelado sem virar erro funcional.
34. Invalidação recebida durante edição não pode atropelar formulário/modal ativo; ela deve permanecer pendente até a superfície ficar segura.

## 14. Jornadas concretas de referência

### J1 — NF de consumo correta

```text
Controlador abre Carteira
→ escola
→ Prontuário
→ competência/programa
→ Notas Fiscais
→ cadastra NF de consumo
→ salva
→ NF persiste
→ análise individual começa em estado aplicável do fluxo
→ nenhum bem é criado
→ refresh mantém a NF
```

### J2 — NF permanente

```text
cadastrar NF permanente
→ salvar
→ registered_invoice persiste
→ asset vinculado é criado/mantido
→ bloco Capital/Inventário reflete o bem
→ encaminhar para inventariação
→ Inventário conclui
→ status = Inventariada
→ editar a NF depois
→ bem continua Inventariada
→ refresh preserva tudo
```

### J3 — NF incorreta

```text
analisar NF específica como Incorreto
→ modal/fluxo de Pendência
→ salvar atomicamente
→ NF = Incorreto
→ Pendência daquela NF = Aberta
→ Prontuário mostra Visualizar pendência
→ drawer contextual pode oferecer Registrar novo envio
→ após o envio, Pendência = Aguardando reanálise
→ Aguardando reanálise pode ser acionado no Prontuário
   OU Reanalisar na página de Pendências
```

A página de Pendências continua sendo a visão transversal completa do passivo; o acesso contextual pelo Prontuário não cria uma segunda operação nem uma segunda fonte de verdade.

### J4 — Regularização da NF já identificada

```text
Pendência de NF comum
→ abrir a Pendência
→ Registrar novo envio
→ tentativa criada
→ Pendência = Aguardando reanálise
→ refresh
→ Reanalisar
→ Correto
→ Pendência = Resolvida
→ NF e resumo mensal convergem
```

### J5 — `a_identificar`

```text
Registrar despesa a identificar
→ classificação automática, sem expor tipos finais
→ criação atômica Incorreto + Pendência
→ Prontuário mostra Visualizar pendência
→ drawer permite consultar/retificar dados provisórios
→ Registrar envio / identificação da despesa
→ primeiro documento recebido informa a natureza final
→ preservar o mesmo ID de despesa e a mesma Pendência
→ gerar efeitos correspondentes ao tipo identificado
→ Pendência = Aguardando reanálise
→ Aguardando reanálise clicável no Prontuário
   OU Reanalisar na página de Pendências
→ reanálise correta resolve; incorreta devolve para Aberta / Escola
```

### J6 — Consulta Assessoria

```text
NF de serviço
→ marcar consulta enviada
→ analisar
→ se Incorreto, criar Pendência da mesma NF
→ Pendências registra novo envio
→ reanálise
→ resultado individual converge
→ resumo mensal é recalculado
```

### J7 — Pendência reaberta

```text
Pendência antiga Resolvida
→ reabrir com justificativa
→ volta a Aberta
→ página de Pendências continua mostrando antiguidade desde a abertura original
→ Dashboard/Carteira podem mostrar tempo desde a reabertura como ação corrente
```

### J8 — Redistribuição de carteira

```text
Assistente abre Gestão de Equipe/Carteira
→ escolhe escola e novo Controlador
→ operação autorizada
→ assign_controller_with_log
→ autoria registrada
→ refresh
→ nova carteira aparece
→ Controlador não consegue produzir a mesma mudança pelo editor comum da escola
```

## 15. Regra obrigatória para qualquer análise funcional futura

Toda análise funcional deve começar por uma tabela mental, nota de trabalho ou comentário equivalente com:

```text
superfície afetada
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

Se não for possível preencher essa cadeia, ainda não há contexto suficiente para alterar o produto.

## 16. Governança documental para não repetir a fragmentação

1. `AGENTS.md` é o roteador obrigatório, não depósito de histórico volátil.
2. Este arquivo é o modelo integrado do produto.
3. `CURRENT_STAGE.md` contém somente estado mutável, prioridade e trabalho em andamento.
4. `STATUS_DOCUMENTOS.md` classifica validade documental.
5. `ENGINEERING_METHOD.md` define método.
6. `FRONTEND_USER_VALIDATION_GATE.md` define o gate de aceitação pela interface real.
7. ADR registra decisão durável/especializada.
8. Handoff, plano, auditoria e evidência não redefinem automaticamente o presente.
9. Todo novo documento classificado como canônico deve atualizar, na mesma entrega, a rota de leitura em `AGENTS.md`, `docs/README.md` e `STATUS_DOCUMENTOS.md`.
10. Documento que muda uma regra deste modelo deve atualizar este modelo na mesma entrega.
11. Documento histórico não deve ser reescrito para parecer atual; deve ser reclassificado ou apontado por uma fonte canônica posterior.
12. A [D023](../continuity/prontuario-t0-t6/D023_CONTINUIDADE_REMOTA_E_USABILIDADE.md) exige registro remoto sistemático dos avanços materiais e usabilidade humana em paralelo à engenharia, em todas as fases. Política, catálogo, método e gate mantêm suas responsabilidades; a decisão de método não cria autoridade de negócio nem certifica todas as telas.

O objetivo é simples: **não criar mais documentação que precise ser descoberta por acaso**.
