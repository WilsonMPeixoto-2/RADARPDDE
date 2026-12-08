# Radar Intelligence — fontes de continuidade, reuso e lacunas verificadas

**Complemento de cobertura após indicação do proprietário:** o levantamento inicial de doze fontes abaixo usou a árvore de manutenção. A contribuição [#587](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/587), aberta no SHA `4f1b778e182b2d6077740cb5ca0622b589344557`, acrescenta duas fontes decisivas e memória estruturada no Supabase documentada pela rodada. A busca limitada à main não cobria esse avanço. Os documentos publicáveis foram incorporados seletivamente com [proveniência de bytes e SHA](evidence/pr587-document-provenance.json), sem importar migrations.

| Fonte acrescentada | Evidência relevante | Implicação para a preparação |
| --- | --- | --- |
| [Outlook, Drive e memória](../auditoria-operacional/runbooks/OUTLOOK_DRIVE_E_MEMORIA.md) | Cinco tabelas privadas; fontes e grãos de consulta; células/fórmulas; referência de rodada fechada; comparação por ID; datas distintas e revisão ligada | Começar pela memória já persistida para perguntas históricas; confirmar a fonte atual para posição vigente; preservar permissões e o recorte |
| [Reutilização e histórico de 04/12](../auditoria-operacional/aprendizados/REUTILIZACAO_E_HISTORICO_PDDE_2026-12-04.md) | Reconferência de 163 arquivos: 136 hashes iguais; mudança da referência SME; evolução documental e correções verificadas; plano de leitura incremental e vínculos financeiros múltiplos | Separar reuso de observações de reuso das conclusões. Bytes escolares iguais não mantêm uma comparação válida quando a referência mudou. Medir economia em vez de presumir |

O relato ainda apontava a carga da reconferência de 04/12 como próxima operação autorizada. Acesso atual, fechamento posterior e completude não foram verificados no banco nesta sessão. As lacunas da pasta e do schema mencionadas no levantamento inicial têm esse alcance histórico; não significam que a estrutura descrita no #587 estivesse ausente do Supabase.

Leitura local somente de documentação em 2026-12-07T21:38:34-03:00. HEAD observado: `c146b80776657c767a59be7258b0da574e5805a7`. As linhas abaixo referem-se aos arquivos lidos nesse checkout; a data de publicação Git não deve ser interpretada como data da análise institucional.

## Identificação corrigida

O proprietário esclareceu que Radar Intelligence é a frente agêntica já praticada e documentada nas pastas de auditoria e continuidade. Não é necessário encontrar outro repositório com esse nome. O conteúdo confirma essa identificação: consulta a originais, interpretação e cruzamento, operações autorizadas no RADAR, releitura, relatórios, aprendizado e retomada por outros agentes.

A busca nominal anterior não era suficiente. A identificação está resolvida; o inventário do ambiente técnico efetivamente usado por cada agente ainda exige verificação própria. Não confundir esse inventário com ausência de metodologia ou de atividade.

## Doze documentos prioritários

As datas de publicação abaixo foram obtidas por `git log -1 -- <caminho>` e convertidas para Brasília. As datas de eventos explicitamente declaradas no conteúdo continuam sendo a referência para execução.

| ID | Documento | Última publicação Git (Brasília) | Linhas úteis | Evidência e papel |
|---|---|---|---|---|
| D01 | `docs/auditoria-operacional/README.md` | 04/12/2026 15:20, `023aaa45` | 3–16, 20–36 | Retomada entre contas/chats na mesma main; rota distinta para consulta gerencial e missão de auditoria. Papéis de RADAR, SharePoint, Word e GitHub estão separados. |
| D02 | `docs/auditoria-operacional/DECISION_LOG.md` | 04/12/2026 15:20, `023aaa45` | 7–15, 25–40, 44–64 | Decisões com origem e precedência; memória individualizada; revisão independente; orientação de 03/12 e cobrança documental superveniente de 04/12. |
| D03 | `docs/auditoria-operacional/METODOLOGIA.md` | 04/12/2026 15:20, `023aaa45` | 5–26, 34–54 | Ciclo por escola: estado atual, originais, conciliação, decisão, registro, releitura e fechamento. Distingue análise encerrada de regularização posterior. |
| D04 | `docs/auditoria-operacional/CURRENT_STAGE.md` | 30/11/2026 00:41, `4d33af70` | 3–15, 19–32 | Roteador de missões com executor, último avanço e checkpoint próprio. O conteúdo retrata avanços de 29–30/11, não incorpora sozinho toda a evolução posterior dos critérios. |
| D05 | `docs/auditoria-operacional/missoes/REGISTRO_DE_RODADAS.md` | 30/11/2026 00:41, `4d33af70` | 58–83 | ID estável, autoria por ato, datas de análise/gravação/verificação/publicação, revisão ligada, classificação da validade do conhecimento e publicação concorrente sem sobrescrever outra rodada. |
| D06 | `docs/auditoria-operacional/missoes/MATRIZ_MODELO.md` | 28/11/2026 22:07, `a28f64cb` | 3–20 | Modelo já aprovado de granularidade, cobertura e estado da evidência. Na revisão cruzada, a chave inclui ID da rodada e preserva ambas as conclusões. |
| D07 | `docs/auditoria-operacional/aprendizados/CADERNO_2026-11-28.md` | 29/11/2026 00:04, `e6e3f16f` | 16–41, 55–83, 85–103 | Lições de acesso/leitura, falsa duplicidade por valor/código, fórmulas incompletas, gravação sem confirmação e recuperação de falhas. Documento histórico subordinado a decisões posteriores. |
| D08 | `docs/auditoria-operacional/aprendizados/PADRAO_QUALIDADE_EXECUCAO_2026-11-29.md` | 30/11/2026 00:04, `c3c8c29f` | 3–23, 35–55 | Experiência consolidada na virada 29–30/11: nove etapas com prova mínima; corrigir causa da tentativa malsucedida; reaproveitar registros corretos; separar fechamento da análise e regularização escolar. |
| D09 | `docs/auditoria-operacional/aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md` | 04/12/2026 15:20, `023aaa45` | 3–20, 24–39 | Revisões reais de 03/12 atualizadas em 04/12. Pedido de redação reaproveita conferência; revisão documental usa evidência pertinente atual. Upload e nome de arquivo não demonstram correção. Reconhecer atendimento parcial e pedir só complemento exigível. |
| D10 | `docs/auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md` | 30/11/2026 00:28, `d3f6db12` | 3–27, 37–70, 74–78 | Procedimento de consulta imediata: recuperar evidência já analisada, consultar estado atual, cruzar por IDs, validar granularidade, preservar cobertura e responder sem repetir auditoria completa. |
| D11 | `docs/auditoria-operacional/runbooks/SHAREPOINT.md` | 28/11/2026 18:21, `603c8fde` | 5–24 | Problemas efetivamente observados de identidade, prévia e download; alternativas confirmadas. PDF textual/visual, assinatura criptográfica e Excel com fórmula/valor. Fonte registra versão/data e página/célula. |
| D12 | `docs/continuity/metodologia-auditoria-documental-radar-pdde.md` | 28/11/2026 17:28, `16ab8df0` | 3–20, 22–28, 42–65 | Memória original de 28/11 e ponte para a metodologia vigente. Documenta PyMuPDF/pdftotext, OCR, pdfsig, openpyxl, SQL com row_version/payload, erros técnicos e reaproveitamento condicionado a mudança de fonte/registro ou dúvida precisa. |

## O que as atividades recentes demonstram

### 1. A memória útil já tem unidade de trabalho e regras de revisão

D05:58–83 exige separar quem analisou, gravou, verificou e publicou, e manter datas distintas. Uma segunda conferência recebe ID próprio, referências à rodada anterior e conclusão independente. D06:20 inclui a rodada na chave de escola × ação × competência × despesa/ocorrência. Não se deve usar o último arquivo modificado como fila global nem sobrescrever o primeiro parecer com o segundo.

Implicação para consultas: recuperar a ocorrência com sua rodada, fontes e decisão, não apenas um trecho textual semelhante. O índice compartilhado deve apontar para a ficha e versão que sustentam a conclusão e mostrar se ela foi confirmada, útil com ressalva, superada, divergente ou não verificável — estados já prescritos em D05:79.

### 2. Há evolução posterior aos checkpoints de novembro

D09 foi motivado por revisões de comunicados em 03/12 e incorpora orientação de 04/12. D02:52–64 distingue revisão de evidência, texto do pedido e exigibilidade da cobrança. A orientação de 04/12 dispensa o comprovante de encaminhamento do inventário nessa etapa e exige fundamento aplicável antes de formular uma solicitação documental.

Portanto, usar apenas D04, cujo estado operacional retrata 29–30/11, pode recuperar uma fila correta com um critério antigo. A data da consulta, o período dos documentos e a vigência da decisão são dimensões diferentes. A recuperação precisa verificar regras supervenientes mesmo quando os bytes da evidência não mudaram.

### 3. O reuso já foi expressamente determinado

D12:10 manda aproveitar evidência já analisada e conferir novamente quando houver novo arquivo, mudança de registro ou dúvida precisa. D10:24 determina recuperar evidência com versão, competência, cobertura e fonte; D10:68 proíbe refazer a auditoria completa a cada pergunta. D09:7 distingue revisão apenas do texto — que aproveita a conferência — de revisão documental, que examina os originais pertinentes atuais.

Uma política operacional de reuso pode, portanto, perguntar: a fonte mudou? o registro canônico mudou? surgiu decisão posterior aplicável? a nova pergunta pede outro recorte ou outra comprovação? há dúvida material identificada? A leitura nova deve atingir a evidência afetada. Essa formulação é uma inferência técnica a partir dos critérios, não uma nova regra de negócio.

### 4. A rastreabilidade deve conservar o grau de inspeção

D06:9–13 e D11:12,24 distinguem não pesquisado, pasta vista, arquivo localizado, original acessado, conteúdo inspecionado, conciliado, falta efetivamente confirmada e não aplicável fundamentado. Um download com falha ou uma pasta inacessível não equivale a documento ausente. O registro de uma fonte deve preservar esse estado, página/célula e momento da leitura, além da identidade/versão.

Isso evita que uma consulta futura transforme um caminho encontrado em prova lida, ou um resumo de terceiro em nova auditoria independente. A manutenção da referência é parte do trabalho; não basta preservar o arquivo sem vínculo com a decisão e com a cobertura.

### 5. Há necessidades técnicas reais de PDF, Excel e SQL

D11:16–20 e D12:42–58 nomeiam ferramentas e usos já praticados: localizar texto com PyMuPDF/pdftotext; renderizar e inspecionar páginas; OCR como apoio; pdfsig para assinatura quando aplicável; openpyxl para fórmulas e valores armazenados; SQL para confirmar vínculos, versões e persistência. O Caderno exige verificar abas ocultas quando pertinentes e distinguir valores calculados armazenados, fórmula e documento assinado (D07:31–37).

Nenhum desses procedimentos sustenta aprovação automática por texto extraído. Aparência da assinatura, integridade criptográfica e validação da cadeia são evidências separadas. O relatório desta leitura não comprova que essas ferramentas estejam instaladas agora em todos os ambientes; apenas demonstra seu uso e necessidade documentados.

### 6. Cruzamentos precisam conservar identidade e granularidade

D10:25,51,64,70 exige chaves canônicas, unicidade, datas, nulos e totais. Despesa cadastrada, débito bancário, pagamento conciliado e parcela de capital têm significados próprios. Não somar o provisório identificado à despesa correspondente; não somar escolas distintas de meses diferentes como se fossem uma contagem única; não atribuir saldo de conta compartilhada a cada ação; valor desconhecido não é zero.

Os casos de D07:41–55 mostram por que número de documento recorrente ou valor igual não basta para deduplicação. A capacidade de joins/CTEs e decimal exato do piloto DuckDB é pertinente a essas necessidades, mas a prova sintética não substitui as regras de reconciliação nem demonstra desempenho com o volume real.

### 7. A memória registra erros e caminhos que funcionaram

D11:5–12 documenta conector com identidade diferente da institucional, prévias em branco e downloads que não chegaram ao ambiente; descreve a alternativa de abrir o PDF original e baixar após o carregamento. D08:43 registra limite de requisições, respeito a Retry-After, sessão expirada e confirmação de persistência antes de reenviar. D07:59–70 registra alias SQL ambíguo, diferença entre conta administrativa e identidade de operador, operação aparentemente bem-sucedida sem releitura e tratamento incorreto de um provisório.

Um catálogo de capacidades e falhas deve guardar etapa, causa observada, alternativa comprovada, data/ambiente e limite. Repetir automaticamente a mesma tentativa ou inferir ausência documental é justamente o comportamento que os aprendizados procuram evitar.

### 8. O encerramento tem mais de uma dimensão

D03:40–54 e D08:45–55 distinguem análise documental, cadastro, operação confirmada, inspeção visual e regularização pela escola. Uma rodada pode encerrar a conferência do acervo disponível mantendo pendências legítimas. Não pode declarar concluída uma etapa ainda executável que não realizou. A pergunta futura deve recuperar qual dimensão foi encerrada, o que aguarda complemento e qual primeiro ato retoma o trabalho.

## Lacunas concretas para memória compartilhada e consulta incremental

Estas lacunas descrevem o recorte inicial `c146b807`, não a totalidade dos ambientes dos agentes. Naquela árvore, `docs/auditoria-operacional` continha 41 arquivos Markdown e seis DOCX, sem JSON/CSV de catálogo nessa pasta; a busca textual inicial não localizou os campos técnicos de manifesto pesquisados. Após a incorporação documental seletiva do #587, são 44 Markdown e seis DOCX, e os novos métodos descrevem explicitamente SHA-256, versões e o catálogo privado existente. O índice derivado desta preparação fica em `docs/radar-intelligence/`. A ausência no primeiro recorte nunca constituiu prova de ausência desses controles no Supabase ou em outra branch.

| Lacuna observável | Consequência | Preparação mínima coerente com os documentos |
|---|---|---|
| Identidade, cobertura e revisão definidas em prosa, com múltiplas fichas e índices | O agente precisa reconstruir a trilha a cada conversa | Índice derivado e validável de fontes/rodadas/ocorrências, com caminho+SHA, natureza, escopo, estado, relações de revisão e referência ao checkpoint; os documentos continuam autoritativos |
| Referência documental usual é nome/pasta e versão ou data | Renomeação, cópia, substituição e nova revisão podem ser confundidas | Na aquisição autorizada, preservar identidade de origem, versão e hash dos bytes efetivamente lidos; não armazenar URLs assinadas ou credenciais |
| Reuso é ordenado, mas não aparece um mecanismo comum de invalidação no acervo | Ou se repete a auditoria inteira, ou se reaproveita conclusão vencida | Registrar dependências da conclusão: fonte/versão, decisão aplicável, versão do registro canônico, recorte e método; invalidar apenas o que mudou ou ficou sem comprovação |
| Datas de análise, gravação, releitura e publicação são exigidas, mas nem sempre conhecidas | Ordenação por commit/upload atribui evento à data errada | Campos separados com fuso e valor desconhecido explícito; nunca inferir autoria/data institucional do autor/timestamp Git |
| Regras supervenientes podem mudar cobrança com documento inalterado | A memória conserva informação factual correta, mas providência antiga | Relação explícita entre decisão vigente e decisão superada, com escopo/etapa e referências às fichas afetadas |
| Consultas reutilizáveis aparecem no runbook como exemplos | Cada cruzamento pode repetir trabalho ou mudar denominador silenciosamente | Catálogo de consultas parametrizadas com granularidade, chaves, filtros, unidade monetária, tratamento de nulos e cobertura; comparação sintética com resultado conhecido |
| Passagem de agentes depende de links relidos manualmente | Arquivo salvo pode ser confundido com arquivo acessível ao próximo executor | Registrar destino e versão confirmados, validar links permitidos e cobertura do handoff; separar conteúdo público de evidência restrita |

## Casos representativos para preparar o ambiente sem refazer análises

1. Mesmo arquivo e mesma decisão/recorte: recuperar conclusão e cobertura existentes, citando a versão; nenhuma nova leitura integral é necessária.
2. Nova revisão de uma única fonte: identificar as conclusões dependentes e reexaminar somente o trecho pertinente, mantendo a versão anterior.
3. Evidência inalterada e decisão posterior aplicável: manter os fatos comprovados e revisar a providência segundo a nova decisão, sem inventar correção documental.
4. Revisão apenas de redação: aproveitar a conferência anterior e sua data; não declarar nova inspeção dos originais.
5. Nome repetido ou valores iguais em identidades distintas: preservar as duas ocorrências até confirmação por chaves/evidências adequadas.
6. Múltiplas versões, pendências e registros ligados à mesma despesa: impedir multiplicação do valor por join; conservar decimal e contagem de identidades.
7. Documento parcial, inacessível ou não examinado: preservar estado e limite; não converter para ausência, irregularidade ou zero.
8. Duas rodadas sobre a mesma ocorrência: conservar autoria, datas, fontes e conclusões de ambas, com vínculo de revisão; não sobrescrever a primeira.

Esses casos são propostas de verificação derivadas da documentação, ainda não testes executados nesta leitura. Podem usar exclusivamente fixtures sintéticas; não há motivo para copiar os originais institucionais para o repositório público.

## Referências complementares lidas

- `AGENTS.md`: entrada da auditoria, propagação de decisões, D023, D024 e ADR-057; documentos históricos não substituem o estado e as decisões atuais.
- `docs/auditoria-operacional/runbooks/RADAR.md:5–13,17–33`: leitura de vínculos/versão, operação canônica, releitura independente e erro histórico de classificação corrigido.
- `docs/auditoria-operacional/handoffs/README.md:3–20`: seis elementos de passagem, acesso confirmado ao Word, checkpoint próprio e preservação do SHA da rodada anterior.
- `docs/auditoria-operacional/aprendizados/README.md:3–24,38–40`: aplicação crítica dos casos e ponte para a memória de novembro/dezembro.
- `docs/continuity/metodo-de-auditoria-por-escola.md:3–26`: origem histórica do ciclo e ponte explícita para a metodologia vigente.
- `docs/continuity/auditoria-agentica-diretrizes-2026-11-28.md:47–69`: Word como apoio, estado anterior/intervenção/releitura/retomada e sequência por grupo; não confundir autorização histórica de uma rodada com novo escopo operacional.

## Limites desta investigação

Leitura local de documentação e metadados Git, sem SharePoint, banco institucional, documentos originais ou buscas por outro repositório. Não foi executada nova auditoria de nenhuma escola. Os exemplos foram resumidos por mecanismo, sem nomes de pessoas/unidades, valores individuais, identificadores bancários ou conteúdo de documentos restritos. Nenhum arquivo do repositório foi alterado por esta investigação. Este levantamento foi preservado como evidência da investigação inicial; o estado de implementação posterior está no checkpoint da preparação.
