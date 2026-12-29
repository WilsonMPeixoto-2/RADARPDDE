# Publicação verificável da memória financeira — candidata V2

**Estado:** código candidato executado apenas em PostgreSQL descartável. O SQL não está em `supabase/migrations/`, não é parte da cadeia aplicada e não deve ser executado em produção até revisão, homologação e autorização específicas. Nenhuma linha institucional é alterada.

## Problema reproduzido e resultado esperado

O corte por carimbo de gravação de cada linha não representa o estado observável durante uma transação atômica. A proteção transitória do PR #682 bloqueia a janela conhecida de uma rodada de normalização antiga; não é suficiente para reutilização de fontes entre lotes futuros, porque a fonte não é a identidade do lote.

A V2 separa data bancária, data observada, carimbo de gravação por linha e **instante de disponibilidade observada após a confirmação do lote**. Este último não é o instante exato de commit e não pretende ser uma fotografia exata de toda a base de dados. A consulta financeira só considera uma nova revisão depois que seu lote inteiro foi relido em outra transação. As revisões existentes, sem lote V2, continuam sob a regra e ressalva anteriores.

## Protocolo proposto

1. Preparar manifesto privado com as cinco chaves `sources`, `accounts`, `statements`, `movements` e `allocations`. Cada array contém as linhas com as colunas de negócio esperadas; não inclui `recorded_at` ou `batch_id`. Revalidar os hashes e a identidade das fontes, os eventos fiscais e a autorização. Os PDFs continuam nas respectivas fontes institucionais.
2. A função privada `pdde_financial_manifest_preview(jsonb)` tipa as linhas no PostgreSQL, rejeita chaves desconhecidas e carimbos gerenciados pelo banco, devolve contagens e hash do manifesto canônico (ordem determinística independente da ordem dos arrays). Não grava. Campos não fornecidos são representados como nulos; as restrições reais são verificadas na gravação, e a prévia não certifica o mérito documental.
3. Abrir **uma transação**: inserir `pdde_financial_batches(batch_id,expected_sha256)`, depois as cinco estruturas na ordem fonte → conta → posição → movimento → alocação com o mesmo `batch_id`. O banco impõe o identificador da transação de abertura e proíbe inserção posterior no mesmo lote; fontes devem apontar para rodadas de evidência já existentes e anteriores à transação, não a um índice criado durante a carga. Dependências de outro lote precisam estar publicadas, revisões não ultrapassam predecessoras pendentes e as alocações pertencem ao lote do movimento.
4. Fechar dentro da mesma transação com `insert into radar_private.pdde_financial_batch_seals(batch_id) values (...)`. O banco calcula hash e contagens sobre as linhas persistidas, confere o manifesto esperado e impede adições após o fechamento. A constraint diferida recusa o commit sem fechamento; o teste inclui tentativa de antecipar as constraints. Uma falha no manifesto ou de integridade das alocações reverte o lote inteiro, não deixa chaves reservadas. Todos os registros permanecem imutáveis.
5. Depois do commit, realizar uma **leitura independente** em uma segunda transação. Inserir `pdde_financial_publications(batch_id)` apenas depois de confirmar a autorização e o manifesto. O banco relê e recalcula o conteúdo, verifica o hash e o fechamento, recusa publicação na transação de abertura e impõe `available_by` (hora da observação posterior). Até a confirmação, todas as suas contas/revisões ficam invisíveis nas consultas oficiais. Uma interrupção depois da primeira transação permite retomar a publicação pelo mesmo ID e hash; não reinserir dados.
6. Reconsultar pelo ID. Os resultados por conta/mês e por nota expõem a publicação da versão, além do carimbo de linha; as contas ocultas não são mostradas como saldos zero. A CLI proposta filtra os resultados indisponíveis e não amplia janelas antigas por reutilização de fontes. Não alterar os eventos operacionais, os originais, a versão anterior ou os valores financeiros legados.

As novas tabelas são privadas, com RLS e sem novos privilégios para `anon`, `authenticated` ou `service_role`. Não há concessão de acesso via API nem alteração nas tabelas operacionais. O mecanismo pressupõe acesso já autorizado ao schema; não transforma um operador com privilégios administrativos em um ator tecnicamente incapaz de contornar controles administrativos.

A visibilidade da origem é diferente da publicação da normalização: usar os identificadores de rodadas de relatórios preexistentes em cada fonte. O novo lote possui seu próprio índice privado de manifesto e publicação, sem recriar a rodada de análise. Não inserir novo índice operacional antes da publicação.

## Teste e convergência

Executar no mesmo gate PostgreSQL descartável já usado pelo projeto:

```bash
node tools/radar-intelligence/fixtures/testar_publicacao_financeira_v2.mjs
```

O teste aplica as migrations existentes de evidências e finanças, inclui registros sintéticos legados, aplica **explicitamente** o candidato V2 no banco descartável e executa transações separadas de abertura, fechamento, confirmação, rollback, e consulta. Testa manifesto inválido/incompleto, ausência de fechamento, adição após fechamento ou commit, publicação prematura, dependências não publicadas, reutilização de fonte legada/publicada, consulta antes e depois em duas unidades, reversão de invalidade, vínculo inverso, restrições e permissões. Não usa dados reais.

O teste adicional `testar_publicacao_financeira_postgres.py` prepara um PostgreSQL 17 **descartável** em serviço loopback do GitHub e executa duas sessões escritoras e uma leitora independentes. Valida espera pelo lock de revisão, rollback da sessão perdedora, isolamento antes do commit e antes da publicação, duas confirmações concorrentes idempotentes e corte antes/depois. A execução remota deve ser conferida no workflow próprio; não declarar aprovado antes do resultado.

Antes de promoção: (a) revisão crítica e aprovação desse teste concorrente em PostgreSQL integral; (b) teste pgTAP dedicado e adaptação explícita da fixture anterior para simular dados legados em banco descartável sem desabilitar controles na produção; (c) reconciliar a contagem e os identificadores da cadeia de migrations **somente quando a migração for efetivamente integrada/aplicada**, (d) validar o importador privado com manifesto prévio, guards e recibo por lote, (e) testar preflight/snapshot dos dados existentes, manter as 13 tabelas institucionais e os conteúdos financeiros anteriores exatamente preservados, (f) demonstrar leitura em agente independente. A aplicação remota e a inserção de dados exigem autorizações próprias. Não declarar a publicação V2 implementada na instituição só porque o SQL passou em PGlite.
