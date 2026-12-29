# Memória financeira normalizada — fundação P0

## Objetivo e limite

Guardar fatos financeiros versionados e consultáveis entre agentes sem replicar documentos originais ou reanalisar o que já foi conferido. A migração aplicada em 29/12/2026 (`20261229050002`) é exclusivamente aditiva: não modifica despesas, bonificação, análises técnicas, saldos ou a memória mensal já existente. Nenhum movimento é criado por inferência. Uma base vazia NÃO significa saldo, despesa, rendimento ou repasse zero.

O registro mensal legado `pdde_financial_memory` continua válido para seus propósitos; sua granularidade não equivale a um extrato. Não o somar ao novo livro de movimentos. O cadastro de despesas e o histórico `audit_events` continuam sendo a autoridade operacional sobre as notas.

## Modelo e consulta

- **Fonte:** identidade estável do documento, versão, localização, tipo, data de observação, hash quando disponível e referência à rodada de evidência existente. A localização referencia o documento arquivado, não guarda cópia.
- **Conta:** chave opaca estável por escola, tipo (corrente/investimento/outra) e fonte identificadora. Não inferir conta a partir apenas de programa, escola ou mês. Uma conta pode conter múltiplas ações.
- **Extrato:** intervalo efetivo exato, saldos inicial/final em centavos, número de movimentos declarado e cobertura integral/parcial/não apurada. Revisões sequenciais preservam a evidência anterior.
- **Movimento:** chave estável de fato bancário dentro da conta, data efetiva, data de observação, competência/programa quando demonstrados, valor em centavos com sinal, fonte/linha e revisão. Créditos positivos, débitos negativos; repasse, depósito, rendimento, juros, ressarcimento, pagamento, tarifa, devolução, transferência interna, aplicação, resgate, estorno e não identificado têm classificação explícita. Não confundir depósito, repasse e ressarcimento. Transferências internas, aplicação e resgate não contam como receitas/consumo: a consulta expõe os valores separadamente, por conta.
- **Pagamento/documento:** ponte de muitos para muitos entre movimentos e versões exatas das despesas já auditadas. Uma nota pode ter parcelas, um débito pode pagar várias notas, e um ressarcimento/estorno pode corrigir a atribuição. Valor da nota é exibido separadamente do total atribuído; não recalcular despesa pelo valor de um débito. O valor alocado não pode exceder o valor absoluto do movimento; alocações pertencem atomicamente à revisão e não podem ser inseridas retrospectivamente.

O instante de gravação é imposto pelo banco. Para consulta histórica, escolher primeiro a última revisão conhecida até o corte de conhecimento e só depois filtrar a data efetiva bancária. Isso evita que uma linha corrigida para outro mês seja contabilizada em dois. Correções ou retiradas são novas revisões, nunca edição ou exclusão. Uma revisão de extrato não multiplica seu saldo.

Acesso por operador autorizado no banco privado, sem concessão de API a anon/authenticated/service_role. Antes de disponibilizar para agentes, integrar a camada de autorização institucional existente; não abrir o schema para o navegador nem expor contas brutas.

Para recuperação histórica pelos agentes, a CLI aceita `--corte` (instante de conhecimento com fuso) tanto na consulta mensal por contas quanto na busca inversa por nota. Sem corte, usa a posição atual. Uma conta criada após o corte não aparece; uma revisão posterior não altera a resposta histórica. Corte futuro é explicitamente inválido e não devolve dados. O mês delimita a consulta de conta; a consulta por nota vincula pagamentos em todos os períodos até o corte.

```bash
python3 -B tools/radar-intelligence/retomar.py financeiro --mes 2026-11 --escola 04.00.000 --corte 2026-12-05T12:00:00-03:00
python3 -B tools/radar-intelligence/retomar.py financeiro --mes 2026-11 --escola 04.00.000 --nota id-nota-ficticia --corte 2026-12-05T12:00:00-03:00
```

Exemplos sintéticos:

```sql
select radar_private.pdde_financial_period(
 '04.99.947','cc-ficticia','2039-04-01','2039-04-30','2039-05-02T12:00:00-03:00'
);
select radar_private.pdde_financial_invoice_links(
 '04.99.947','id-nota-ficticia','2039-05-02T12:00:00-03:00'
);
```

A primeira consulta retorna fontes, versões, movimentos, totais observados e conciliação. Um total reconciliado exige extrato integral para o intervalo exato, quantidade conferida, saldos comprovados e igualdade saldo inicial + movimentos = saldo final. Mesmo assim, `aritmetica_confere` não equivale a certificação documental substantiva; a cobertura declarada deve ter evidência real. Categorias reconciliadas exigem inexistência de movimentos não identificados. Zero só aparece quando o extrato e a conciliação sustentam a ausência; sem prova o agregado é nulo. A segunda consulta retorna vínculos ativos, valores documentais e valores efetivamente atribuídos, sem afirmar quitação automaticamente.

## Cortes históricos e lotes

A consulta por carimbos de linha não garante o instante de visibilidade de uma transação. Em uma gravação atômica, fontes, contas e movimentos recebem carimbos sucessivos, mas nenhum estado intermediário foi publicado. O PostgreSQL institucional não conserva o instante de commit (`track_commit_timestamp=off` na verificação de 29/12). Não retrodatamos registros e não deduzimos o commit do último carimbo.

```bash
python3 -B tools/radar-intelligence/retomar.py preparar --mes 2026-11 --escola 04.00.000 --tarefa consulta --programa BASIC --corte 2026-12-05T12:00:00-03:00
```

O pacote histórico `radar-retomada-historica-v1` recupera retomada (rodadas registradas até o corte), memória integral (eventos e revisões) e memória financeira normalizada em uma única instrução SELECT, sem gerar comprovante, ficha atual, fila atual ou ação de escrita. O catálogo atual de programas serve para classificação; as fontes de regras atuais são rotuladas como referências, não certificação histórica. Despachos mutáveis não são contados na retomada histórica: os envios comprovados e datados são recuperados na memória integral. O resultado distingue escola inexistente, corte futuro, corte por carimbos registrados e corte indeterminado.

**Salvaguarda transitória:** para rodadas explicitamente marcadas `normalizacao_financeira_v1` e ligadas a fontes da unidade, compara-se o primeiro e o último carimbo observado de toda a rodada e de suas contas, posições, movimentos e vínculos, inclusive em outras escolas do lote. Um corte no intervalo semiaberto [primeiro, último) retorna `corte_em_lote_indeterminado` e **nenhum agregado parcial**. A CLI financeira por mês ou nota aplica a mesma guarda. A ausência de dados não é inferida. Após o último carimbo o resultado é uma reconstrução por timestamps registrados, não certificação do instante de commit. A janela pode ser conservadoramente maior quando uma fonte é reutilizada. Rodadas de outras naturezas e as consultas SQL de baixo nível não são uma trilha de commits.

O [candidato V2 isolado](development/publicacao-financeira-v2/README.md) contém o protocolo e SQL em investigação; não foi aplicado. Para a próxima evolução, registrar explicitamente a publicação de cada novo lote atômico, com identidade estável, manifesto de membros e instante observado de disponibilização, separado dos carimbos de linha. Novas revisões terão sua própria referência de lote; é proibido modificar datas antigas para simular conhecimento pretérito. O mecanismo precisa de migração e testes próprios (rollback, concorrência, reutilização de fontes, revisões e invalidação). A informação anterior sem prova exata permanece rotulada como tal.

**Verificação:** no primeiro lote real integrado, a consulta revelou uma janela de vários segundos entre o registro do índice e o último movimento de uma mesma transação; o corte imediatamente anterior não devolveu contas normalizadas, três cortes internos retornaram estado indeterminado e ausência de agregados, e após o último carimbo as duas contas e os movimentos do mês foram recuperados. Nenhuma alteração de dados na verificação. Testes sintéticos cobrem as três consultas, duas escolas em um lote, corte antes/durante/depois, passagens sucessivas, nota inversa, escola ausente, corte futuro e rollback.

## Reconstrução retroativa: começar pelos dados existentes

1. Inventariar por escola, conta, competência, programa/ação e rodada as posições da memória mensal, o histórico de despesas, pagamentos já descritos nos relatórios, referências de documentos, e-mails e observações. Produzir manifesto de fontes e mapa de lacunas. Distinguir fatos com linha bancária identificável de totais meramente declarados. Estes últimos permanecem na memória mensal; jamais convertê-los automaticamente em movimentos.
2. Reusar evidência já lida: primeiro registros estruturados e relatórios preservados, versões históricas e saída de análise; recuperar páginas/planilhas específicas no SharePoint original somente para preencher lacunas de conta, linha, data, valor ou versão. Não reabrir todo o acervo quando a análise preservada for suficiente.
3. Para cada linha real, identificar a conta e o documento/versão. Reusar a chave de transação da instituição ou um identificador atribuído depois de confrontar posição/linha/descrição/código de transação e continuidade do extrato. Dois movimentos no mesmo dia e pelo mesmo valor podem ser distintos. O banco bloqueia dupla identidade pela mesma linha da mesma fonte/conta, mas fontes distintas exigem reconciliação explícita; a igualdade apenas de data/valor não autoriza agrupamento. Se ambíguo, guardar como candidato de investigação e ainda não publicar no livro normalizado.
4. Associar pagamentos às versões auditadas das notas quando houver evidência, incluindo pagamentos múltiplos e rateios. Baixar pendências somente com prova própria e fluxo autorizado. Não somar memória mensal/planilha/nota novamente ao movimento. Para transferências entre contas, mapear os dois lados e excluir ambos de receita e despesa de uma consolidação entre contas; não inventar contrapartida se ela estiver ausente.
5. Por conta e período, confrontar quantidade de linhas, saldos e classificação. Preservar intervalos incompletos e valores desconhecidos como nulos; usar os estados de cobertura para orientar recuperação incremental, sem lançar zero na falta de extrato. Contrastar com os agregados legados, sem substituí-los automaticamente. Registrar divergências, comprovação e decisão.
6. Separar data de fato, data de observação original documentada e data da nova reconstrução. Não retrodatá-la artificialmente. Cortes anteriores à reconstrução permanecem recuperáveis no histórico legado; a nova reconstrução é uma versão de conhecimento do presente sobre fatos passados. Acompanhar cobertura por escola/período e listar lacunas até atingir todos os escopos reais.
7. Executar em lote de revisão, comparar um relatório financeiro independentemente com as fontes, testar pagamentos parciais, duplicidades e informação ausente, validar a autorização e só então gravar transacionalmente. Reexecução deve recuperar as identidades originais: compare a revisão corrente e não grave outra quando for a mesma evidência e interpretação. Quando houver mudança, append de revisão; nunca sobrescrever saldo histórico. Registrar lote, método, responsáveis, contagem e divergências na continuidade autorizada.

A entrega de fundação não afirma que os dados institucionais já estejam reconstruídos. A migração não inclui backfill; as funções devolvem apenas fatos comprovados que vierem a ser registrados. A próxima aceitação é provar recuperação real em todas as escolas, comparar períodos com os registros anteriores e medir cobertura de extratos/movimentos/nota, sem extrapolar do piloto. Dados institucionais não devem ser adicionados ao GitHub.

## Evidência de teste e integração

- Teste executado em PostgreSQL descartável via PGlite (schema mínimo de escolas/programas/competências/auditoria, migração real de evidência e nova migração): **60 asserções aprovadas** (incluindo a consulta histórica gerada pela CLI, após retificação, e a proteção contra corte futuro) em dados sintéticos. O gate de continuidade no CI também executa essa fixture descartável. Executar com `node tools/radar-intelligence/fixtures/testar_memoria_financeira_normalizada.mjs` em ambiente que disponibilize `@electric-sql/pglite`.
- Teste pgTAP com 28 verificações preparado em `supabase/tests/database/pdde-normalized-financial-memory.test.sql`; integra o gate descartável da cadeia de migrações. O gate remoto e as 14 verificações do PR #673 foram aprovados antes da aplicação institucional; nenhuma carga financeira foi feita.
- Nenhuma gravação institucional, deploy, mudança de permissões existente ou acesso a produção foi realizada nesta frente.
