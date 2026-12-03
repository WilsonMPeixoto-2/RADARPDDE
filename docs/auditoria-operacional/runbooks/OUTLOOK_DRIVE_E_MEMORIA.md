# Outlook, Drive e memória de trabalho do PDDE

**Registro de 03/12/2026.** Procedimento de operação e consulta, com evidências das rodadas concluídas. Ler em conjunto com [SharePoint](SHAREPOINT.md), [RADAR](RADAR.md), [consultas analíticas](CONSULTAS_ANALITICAS.md) e [decisões da auditoria](../DECISION_LOG.md).

## Qual fonte responde à pergunta

| Pedido | Onde consultar primeiro | Como apresentar |
| --- | --- | --- |
| Pendências cadastradas hoje, providências abertas e reanálises | RADAR ou `public.pendencies`, ligado a `public.schools` e `public.programs` | Identificar escola, competência de origem, ação, documento, situação, responsável pela próxima ação e data da consulta. Incluir resolvidas e canceladas quando o pedido for histórico. |
| O que constava no RADAR em uma data anterior e o que mudou | `radar_private.pdde_pendency_snapshots` e RADAR atual | Cruzar pelo ID da pendência e comparar versão e situação. Indicar inclusões, alterações e registros não encontrados na posição atual. |
| Qual mensagem foi preparada, para quem e quando o envio foi confirmado | `radar_private.pdde_mail_dispatches` e Itens Enviados do Outlook institucional | Distinguir minuta, envio na rodada, envio anterior e envio não apurado. A confirmação em Itens Enviados registra o envio; entrega, leitura e regularização exigem evidência própria. |
| O que estava registrado nos campos 08 e 09 do Qualidade | `radar_private.pdde_quality_amounts` e `radar_private.pdde_quality_sources` | Mostrar data da conferência, ação, categoria, valores das duas fontes e células. A diferença é demonstrativo menos planilha de referência. |
| O que mudou no Drive desde a última conferência | SharePoint, versão anterior em `radar_private.pdde_quality_sources` e planilha de referência da nova rodada | Conferir versão e SHA-256. Refazer os cruzamentos afetados por nova versão da planilha de referência, alteração do demonstrativo ou mudança de cobertura. Registrar a nova rodada com data própria. |

Busque por código escolar completo. Para pedidos por nome, resolva o código no cadastro antes de combinar fontes. Uma resposta baseada em fotografia histórica informa a data e a cobertura. Se uma escola cadastrada não tiver registro no recorte, informe a ausência de cadastro de pendência nessa consulta. O envio de uma cobrança e uma divergência entre planilhas têm seu próprio histórico. O estado da pendência vem do RADAR.

## Outlook institucional e comunicações por lote

1. **Confirme a caixa.** Use a [caixa institucional do Outlook na Web](https://outlook.office.com/mail/inbox) e a pasta [Itens Enviados](https://outlook.cloud.microsoft/mail/sentitems). Confira a conta Rioeduca no perfil e na árvore de pastas. Teste a pesquisa pelo conector autenticado. Se o perfil retornar uma conta pessoal ou a caixa errada, use a sessão institucional autorizada no navegador. Registre o perfil ou a conexão, sem exportar credenciais nem dados de sessão.
2. **Vincule texto e destinatário ao mesmo código.** Tire o código do documento Word, identifique a escola no cadastro e confirme o endereço institucional no diretório do Outlook ou em correspondência institucional já verificada. Considere variantes de nome, acentos e aliases. Havendo conflito entre cadastro, diretório e histórico, registre a diferença e valide o destinatário antes do envio. Uma correspondência apenas pelo nome incompleto merece revisão.
3. **Reconcilie as duas pastas.** Busque primeiro em Itens Enviados pelo código, escola, período, destinatário e assunto. Um envio anterior pode ter assunto diferente ou trazer o código apenas no corpo. Abra o item em dúvida e confronte conteúdo e cabeçalho. Confira Rascunhos separadamente. Use o rascunho existente quando corresponder à mesma unidade e versão. Registre o estado por escola antes de seguir para outra.
4. **Prepare uma mensagem por unidade.** Use o trecho autorizado do Word ou HTML equivalente fornecido pela minuta. Preserve cabeçalhos por mês e programa, listas, caixas de seleção, destaques e instruções específicas. Inclua no campo Cc o Comitê Regional da 4ª CRE, confirmado na rodada. Use a assinatura individual já configurada na caixa. Faça uma releitura do assunto, saudação, código, destinatário, Cc, formato e assinatura no próprio rascunho. Texto, assinatura ou anexo com código de outra unidade interrompe o envio até correção.
5. **Envie somente os itens autorizados e faltantes.** Envios são individuais. Use lotes pequenos, com controle comparável entre escopo, rascunhos prontos, enviados na rodada e já enviados. Após cada envio, confira o item em Itens Enviados e registre data, assunto e escola. Se a resposta do Outlook for ambígua ou a guia recarregar, consulte Itens Enviados antes de repetir. Preserve a diferença entre o assunto da minuta e o assunto observado no envio anterior.
6. **Conserve a evidência adequada.** A planilha de controle e o pacote com mensagens individuais `.eml` ou Word preservam o material preparado. Um `.eml` marcado `X-Unsent` ainda é rascunho. A alternativa preparada para Outlook clássico cria e guarda rascunhos sem transmitir mensagens. A evidência de envio vem da caixa institucional. Para uma cópia sem concessão de acesso, use o destino privado autorizado.

Na rodada de referência, o preparo foi feito em três lotes de oito, incluindo uma minuta revisada em separado. Dos 23 itens da campanha de envio, 18 foram enviados na rodada e cinco foram localizados em Itens Enviados antes de qualquer reenvio. A minuta revisada separadamente tem seu próprio registro e envio não apurado nesse recorte. O histórico privado mantém o texto preparado e a comprovação observada em campos distintos.

## Drive e conferência do Bloco 2

1. **Identifique a referência.** Leia a planilha externa indicada pelo usuário. Na rodada de 2026, foi a aba `2026` do anexo de PDDE Qualidade da 4ª CRE. Identifique o exercício, código, nome, ações e totais. Grave o nome e a impressão digital do arquivo antes de cruzar. Controle a cardinalidade por escola e ação, inclusive linhas de total.
2. **Localize somente os originais do escopo.** A fonte institucional segue `PDDE 2026 → {código e denominação da escola} → 2 - QUALIDADE → demonstrativo do exercício`. O nome real da pasta e a posição do arquivo devem ser confirmados na listagem. Use o conector SharePoint, o drive e o caminho real do acervo autorizado. Confirme o código da pasta, o nome da unidade e a identidade no cabeçalho do Excel, quando disponível com CNPJ/INEP. Confronte o ano de execução. Use a data, a versão e a impressão digital como atributos distintos.
3. **Escolha o documento e a aba pelo conteúdo.** Um sufixo como `(2)`, uma aba oculta, uma planilha copiada ou uma aba de memória podem estar em uso legítimo. Leia o cabeçalho e o intervalo do Bloco 2 antes de associá-los à ação. Verifique arquivos duplicados ou antigos pelo conteúdo, ano e versão. Campos 08 e 09 correspondem ao saldo do exercício anterior e ao valor recebido no exercício, respectivamente. O campo 15 é o saldo para o exercício seguinte. Calcule custeio e capital em colunas separadas.
4. **Preserve o valor gravado e sua origem.** Compare por código, ação, campo e categoria. Leia valores armazenados e fórmulas em passagens próprias. Trace fórmulas para as células de memória quando a passagem depender delas. Confira células mescladas, cabeçalhos repetidos, valores em abas ocultas e ausência de cache de fórmula. Trabalhe em centavos. Mantenha vazio diferente de zero no registro. Uma célula central vazia com demonstrativo igual a zero pode ter diferença monetária nula. Fonte inacessível, cache ausente sem verificação e célula vazia são situações distintas.
5. **Faça duas conferências.** Compare detalhes e totais da planilha central por escola. Reabra os arquivos e valide as células em uma leitura independente dos dados gravados, preferencialmente pela estrutura OOXML quando o arquivo for `.xlsx`. Confira chaves únicas, sinais, totais e casos de controle com valor conhecido. Ao fechar o Excel de saída, compare a versão exportada com os resultados e teste referências, filtros e links.
6. **Divida a execução e recupere o que falhar.** Ordene os códigos, feche lotes de até dez escolas e registre planejadas, lidas, conferidas, divergentes e não verificadas. A rodada de referência fechou 163 escolas em 17 lotes, com 2.608 comparações por ação e 652 totais por escola/campo/categoria. Quando o SharePoint devolver 429, respeite o intervalo indicado e reduza consultas repetidas, usando caminhos reais já validados. Avance a análise dos arquivos disponíveis enquanto as leituras restantes aguardam. Uma consulta limitada, um 403 ou uma prévia em branco descrevem a obtenção da fonte e exigem evidência adicional antes de concluir ausência de documento.

## Como registrar e retomar

No GitHub ficam procedimento, checkpoint e lições aptas à divulgação. O Supabase institucional **RADAR PDDE 2026** contém a evidência detalhada em `radar_private`, com acesso pelo conector já autorizado. O acervo original segue no SharePoint e no Outlook. As entregas originais e minutas ficam em seus destinos privados identificados no catálogo de execuções. Para achar a fonte, consulte `pdde_evidence_runs.source_refs`; para nova conferência documental, use a versão original indicada na execução quando ela ainda estiver acessível.

Cada rodada informa escopo, data, identidade validada, versões, lacunas, método, validação, obstáculos, soluções e autorização específica. Preserve a execução anterior ao registrar uma rodada nova. Use para histórico as rodadas cujo `source_refs` contenha `[{"role":"fechamento"}]` pelo operador JSONB `@>`; esse marcador registra a releitura da carga. Um pedido de consulta usual usa o banco já disponível. Um pedido de atualização confronta as fontes ao vivo. A autoridade sobre contato, situação de pendência, conteúdo da planilha e envio permanece nas respectivas fontes.

| Tabela privada | Grão de consulta |
| --- | --- |
| `pdde_evidence_runs` | Uma rodada, com data, recorte e referências privadas às fontes |
| `pdde_quality_sources` | Uma escola por rodada de conferência, com lote, arquivo e versão |
| `pdde_quality_amounts` | Uma escola, ação, campo e categoria por rodada. `TOTAL` contém o total da escola. Exclua essas linhas ao somar as ações |
| `pdde_mail_dispatches` | Uma escola por rodada de comunicação, com lote, checklist da minuta, endereço preparado e estado do envio |
| `pdde_pendency_snapshots` | Uma pendência cadastrada por posição datada. O estado vigente reside em `public.pendencies`. `program_id` preserva o valor nulo da fonte quando a ação está indefinida |

### Consultas de referência

Para pendências cadastradas hoje, substitua o código e aplique o recorte do pedido. Em solicitações de cobrança, selecione `status = 'Aberta'` e confira o valor atual de `next_actor`. Separe `Aguardando reanálise`.

```sql
select school.designation, school.denomination, p.id, p.competence_origin,
       coalesce(program.name, p.program_id) as program, p.document_key,
       p.status, p.next_actor, p.reason, p.updated_at
from public.pendencies p
join public.schools school on school.id = p.school_id
left join public.programs program on program.id = p.program_id
where school.designation = '<código escolar>'
order by p.competence_origin, p.program_id, p.document_key, p.id;
```

Para uma divergência documentada, selecione a rodada por data e o código exato. O estado `vazio_zero` preserva a diferença de preenchimento. Exclua `TOTAL` na consulta por ação e use a linha `TOTAL` quando o pedido for pelo valor agregado da unidade.

```sql
select r.observed_on, a.action, a.field_no, a.category, a.status,
       a.reference_cents / 100.0 as reference_brl, a.reference_cell,
       a.demonstrative_cents / 100.0 as demonstrative_brl, a.demonstrative_cell,
       a.delta_cents / 100.0 as difference_brl, s.document_name, s.document_version_at
from radar_private.pdde_quality_amounts a
join radar_private.pdde_evidence_runs r using (run_id)
join radar_private.pdde_quality_sources s using (run_id, school_code)
where a.run_id = '<rodada de conferência>' and a.school_code = '<código escolar>'
  and a.action <> 'TOTAL' and a.status = 'diverge'
order by a.field_no, a.action, a.category;
```

Para comparar pendências, filtre a posição de `pdde_pendency_snapshots` pelo `run_id` e código. Faça `FULL JOIN` com a seleção igualmente recortada em `public.pendencies` por `pendency_id = id`. Compare `status`, `next_actor` e `source_version` com `row_version`. Uma ausência na posição atual exige reler a fonte e sua trilha de retificação. A comparação entre duas rodadas do Drive usa escola, ação, campo e categoria, incluindo mudanças de preenchimento e fonte.

## Lições para novas tarefas

| Obstáculo | O que funcionou |
| --- | --- |
| A autenticação do conector reconheceu a pessoa em outra conta | Verificação da caixa e do acervo pelo endereço e pelos dados efetivamente disponíveis. Sessão Rioeduca autorizada quando o conector não cobriu o Outlook institucional. |
| Assunto diferente em mensagem já enviada | Busca também pela unidade e pelo corpo, limitada a Itens Enviados, seguida de conferência do cabeçalho. |
| Nome da escola com grafia diferente na pasta e no diretório | União pelo código escolar e confirmação em cada fonte antes de autorizar a associação. |
| Quantidade de leituras suficiente para limitar o serviço | Lotes, pausa indicada, menos chamadas por caminho já confirmado e controle próprio de cobertura. |
| Arquivo ou aba parecido com o previsto | Identidade no cabeçalho, rótulos do Bloco 2, trilha de células e verificação do arquivo exportado com comparação independente. |
| Confusão entre consulta rápida e atualização | Banco canônico para pendências vigentes, posição arquivada para histórico, Outlook e SharePoint para nova prova direta. |
| Carga ampla recusada e casos legados com programa nulo | Carga em lotes com chave única, releitura por impressão digital, retomada só das partes ausentes e preservação do campo nulo da fonte. |

## Fechamento de 03/12/2026

| Rodada | Cobertura relida no Supabase |
| --- | --- |
| `2026-12-03-outlook-pendencias-set-nov` | 23 envios confirmados nos Itens Enviados. A rodada fez 18, aproveitou cinco anteriores e arquivou uma minuta revisada à parte, com envio não apurado. |
| `2026-12-03-qualidade-bloco-2` | 163 unidades em 17 lotes. 2.608 campos por ação e 652 totais da escola. O campo 08 coincidiu, e o campo 09 apresentou 38 divergências monetárias em 35 unidades. |
| `2026-12-03-radar-pendencias` | Posição datada de 1.536 pendências cadastradas de 2026, distribuídas em 124 unidades no cadastro de 163. Preserva situações históricas e ativas e o estado do programa na origem. |

As impressões digitais dos registros persistidos coincidiram com os conjuntos de referência. A carga foi conferida por lote e a posição das pendências foi verificada antes e depois da leitura. O arquivo de consulta das planilhas e os pacotes de minutas permanecem nas referências privadas do catálogo. Os testes do esquema usaram PostgreSQL descartável e dados sintéticos. A verificação de acesso no banco institucional confirmou as tabelas novas protegidas, sem concessão aos papéis da aplicação.
