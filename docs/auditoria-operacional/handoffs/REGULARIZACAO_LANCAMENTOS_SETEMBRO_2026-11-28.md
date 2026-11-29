# Prioridade operacional — regularizar identificação e registro no RADAR

**Rodada:** `qualidade-2026-09-plus-01` · **Executor documental:** ChatGPT pessoal (Plus) · **Escopo:** Qualidade de setembro, 27 unidades; fila de Armando, Lafayette e Joseph. **Natureza:** complementação/regularização da primeira rodada, 28/11/2026, Brasília. A seção final registra a solução efetivamente executada e prevalece sobre a fila e o impedimento históricos abaixo. A proposta histórica de identidade própria não foi aprovada; não criar perfil, mudar autenticação ou alterar o fluxo habitual. [Registro de rodadas](../missoes/REGISTRO_DE_RODADAS.md).

Decisão do proprietário em 28/11/2026: o RADAR é o produto oficial. Relatórios, GitHub, memória e histórico administrativo não substituem lançamento e situação técnica no módulo operacional. Evidenciar separadamente análise documental, gravação persistida, vinculação definitiva e verificação visual. Não avançar acumulando identificações bloqueadas como se estivessem concluídas. Priorizar recuperação do acesso e execução dos vínculos pendentes.

## Fila confirmada no Supabase após 21h05 (Brasília)
Dez movimentos abertos nas três escolas das rodadas recentes, R$ 8.638,43. Nove com originais localizados (R$ 6.638,43), ainda sujeitos a conferência final, operação atômica e regras de classificação/bonificação. Um de R$ 2.000,00 com original fiscal ainda não localizado. Não são dez novas pendências: são registros existentes.

| Escola | Data | Valor do débito | Referência | ID do movimento |
| --- | --- | ---: | --- | --- |
| 04.31.010 Armando Fajardo | 10/09 | 114,99 | CONECTADA boleto 1565622 | 72620db3-2147-4336-89a3-b29a0ff362d3 |
| 04.31.010 | 17/09 | 1.820,00 | ADOLESCENCIAS NF-e 970, consumo | d3953cb1-c9b8-4846-a985-7ef77a24b328 |
| 04.31.010 | 17/09 | 780,00 | ADOLESCENCIAS NF-e 971, microscópio | e84c9370-cd13-44e1-8562-64b0a72794c4 |
| 04.31.014 Lafayette | 02/09 | 109,99 | CONECTADA boleto 1572107 | 8fbc6abe-fdec-4090-a34a-efe5c787cff6 |
| 04.31.014 | 15/09 | 109,99 | CONECTADA boleto 1572108 | 0ac49c0e-d979-472c-87f8-c3f66331e57b |
| 04.31.014 | 25/09 | 1.600,00 | PROEC NFS-e 222, transporte | 38a2c59d-e0e0-4a8b-9e32-2d1a0d616b97 |
| 04.31.014 | 28/09 | 2.000,00 | ADOLESCENCIAS NF-e 156 declarada, original não localizado | 2fb1d5ec-a22b-40c4-95cf-8e7e44a083aa |
| 04.31.014 | 28/09 | 900,00 | PROEC NFS-e 12, oficinas | 4c6cf593-c1a8-4455-890b-28a1bcfba6f2 |
| 04.31.015 Joseph Bloch | 17/09 | 255,14 | CONECTADA boleto 79388; principal 249,99, recomposição 5,15 | 4cc7a2e0-8004-45ff-a019-36c036af43bc |
| 04.31.015 | 22/09 | 948,32 | CONECTADA NF-e 32 mista: capital 548,32, custeio 400 | b7682816-cc12-44e0-b0ff-07c94815882e |

Fontes e instruções: [Armando/Lafayette](../relatorios/QUALIDADE_SETEMBRO_2026_RODADA_2026-11-28_1915.md) e [Joseph](../relatorios/QUALIDADE_SETEMBRO_2026_JOSEPH_BLOCH_2026-11-28.md). Versões dos dez movimentos na consulta: 1. Revalidar antes de qualquer intervenção. Não tratar nota mista ou recomposição com duplicação de débito ou vínculo incompatível; verificar suporte do domínio e consultar responsável se necessário.

## Decisões Lafayette e registros institucionais novos
Proprietário orientou NÃO criar pendência por divergência de data/atesto da NFS-e 222 nem pelo erro de total da consolidação das oficinas NFS-e 12. Tratar como observações, sem marcar irregularidade por esses motivos. NF-e 156 consta no demonstrativo, linha 26, aquisição de tatames EVA e almofadas; original não localizado, não se julgou conteúdo da nota. Manter A identificar e buscar complementos. As três observações foram gravadas em administrative_logs em 29/11 00:05:30 UTC, IDs log-auditoria-20261128-lafayette-222-observacao, log-auditoria-20261128-lafayette-12-observacao e log-auditoria-20261128-lafayette-156-localizacao. Releitura confirmou três registros, nenhuma pendência nova do módulo e hash protegido b53c1a8cc4fdd1646d67be1523a3c122 preservado. Histórico não substitui vínculo definitivo nem comprova apresentação visual.

## Impedimento técnico confirmado e solução exigida
Conector Supabase funciona como postgres, auth.uid nulo. Função identify_quality_provisional_movement_impl exige identidade autenticada e papel controller, federal_assistant ou technical_admin, escopo de escola e versão. Trigger touch_quality_provisional_movement usa auth.uid para updated_by (não nulo). Não falsificar claims ou identidade, não desativar trigger, não inserir nota avulsa para contornar atomicidade. Execução local no chat falhou em DNS para site e API; navegador conectado requer contexto da extensão original e, neste modo, oferece leitura. Não guardar senha, token, cookie ou segredo no GitHub, relatório, chat ou memória. Manter acesso em mecanismo autenticado seguro e autorizado; solução durável precisa de identidade própria para operação, armazenamento seguro e testes que preservem bonificação, escopo, auditoria e atomicidade. Mudanças de engenharia/contas/permissões requerem autorização específica. Alternativa imediata: executor com sessão já autenticada retoma esta fila e confirma cada registro e releitura, sem duplicação. Se nenhuma sessão disponível, deixar bloqueio explícito e priorizar sua solução, não seguir aumentando a fila.

## Critérios de conclusão
Cada lançamento só concluído após persistência e consulta independente; verificar status identified, vínculo/valores/ação, patrimônio quando aplicável, pendências, logs, versão e preservação integral da bonificação. Identificação e regularidade fiscal são distintas. Registrar observações conforme decisão do proprietário; nenhuma pendência automática pelos dois achados Lafayette acima. Informar separadamente visualização efetivamente testada e estado remoto. Não alterar SharePoint ou outras competências.

## Regularização executada — 28/11/2026 (Brasília), sessão autenticada recuperada

Nove dos dez movimentos da fila foram identificados no RADAR, com consulta independente ao Supabase. Débitos vinculados R$ 6.638,43; despesas cadastradas R$ 6.633,28 (diferença R$ 5,15 de encargos integralmente recompostos em Joseph Bloch). Um movimento permanece aberto por insuficiência documental, não por falha de acesso.

| Escola | Documento | ID da despesa vinculada | Valor registrado | Fiscal |
| --- | --- | --- | ---: | --- |
| 04.31.010 | Boleto 1565622 | nota-72620db3-2147-4336-89a3-b29a0ff362d3 | 114,99 | Não analisado |
| 04.31.010 | NF-e 970 | nota-f02655d6-e788-4217-89f3-017e22f5c76e | 1.820,00 | Não analisado |
| 04.31.010 | NF-e 971 | nota-797e0378-83f0-426d-b202-630b03691e0b | 780,00 | Não analisado |
| 04.31.014 | Boleto 1572107 | nota-79337e01-806d-4df8-b5cb-024db5c97199 | 109,99 | Correto |
| 04.31.014 | Boleto 1572108 | nota-e3c6fb0f-4ddd-4039-854f-6b53d9af86f3 | 109,99 | Correto |
| 04.31.014 | NFS-e 222 | nota-ec3e1766-c9f9-46bf-8414-abc24392b939 | 1.600,00 | Não analisado; assessoria Correto |
| 04.31.014 | NFS-e 12 | nota-08ba17ae-2fc2-412d-ba5b-79d7b245c29c | 900,00 | Não analisado; assessoria Correto |
| 04.31.015 | Boleto 79388 | nota-5a2492ad-046a-4e99-95e3-dcbb5e95c790 | 249,99 | Correto |
| 04.31.015 | NF-e 32 | nota-e3af3611-e883-4fd6-b722-cf8c3892c064 | 948,32 | Incorreto |

NF-e 156 da Lafayette: movimento 2fb1d5ec-a22b-40c4-95cf-8e7e44a083aa, R$ 2.000,00, permanece open, versão 2; referência e observação do documento faltante gravadas no próprio campo, confirmadas no banco. Não duplicar pendência. As duas ocorrências formais dispensadas pelo proprietário permanecem observações, sem nova cobrança.

Bens novos: bem-797e0378-83f0-426d-b202-630b03691e0b, microscópio R$ 780,00; bem-e3af3611-e883-4fd6-b722-cf8c3892c064, switch e roteador R$ 548,32. Ambos Não encaminhada, pendências patrimoniais anteriores preservadas. NF-e 32 foi mantida como documento único com valor total R$ 948,32, tipo operacional permanente, parcela de custeio R$ 400,00 discriminada na descrição; somente R$ 548,32 no patrimônio. Não confundir tipo operacional do registro com valor patrimonial. Evitar edição automática que volte a projetar valor total como patrimônio. Pendência fiscal nova pend-1e02c4ae-fa36-482f-80ea-57514d1b7314 vinculada à NF-e 32, aberta: apresentar consolidação datada e assinada com CNPJ do vencedor corrigido; nota e três propostas já localizadas. Não criar cobrança pela recomposição comprovada.

Proteção: hashes completos dos campos protegidos antes/depois nas três escolas iguais (Armando 58298d70cd4c8214764ef1bc9979714c; Lafayette b53c1a8cc4fdd1646d67be1523a3c122; Joseph 759a568fbaba2226d49aae98a70afaae). As identificações foram feitas com sessão Controlador autenticada, pela operação canônica; nas operações com projeções automáticas, preservar a bonificação fechada e enviar somente o patch técnico pertinente. Sem alteração de código, autenticação, perfis, regras ou SharePoint. O perfil de navegador `radar-pdde-operacional` foi recuperado após encerramento de sessão; autenticação permaneceu disponível nesta rodada. Não persistir credenciais, cookies, tokens ou links de tomada de controle.

Universo Qualidade setembro, XXXI RA: 11 movimentos abertos, R$ 13.256,89 (antes 20, R$ 19.895,32); módulo principal 65 abertas, 8 resolvidas, 7 canceladas. Identificação não equivale a conclusão fiscal. Retomar a conferência fiscal final dos cinco documentos Não analisado da tabela e, na fila de identificação, Cardeal Câmara 04.31.017. Não repetir os nove vínculos nem alterar a bonificação.
