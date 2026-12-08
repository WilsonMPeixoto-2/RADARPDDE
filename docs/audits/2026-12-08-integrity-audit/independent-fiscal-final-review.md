# Revisão independente final da autoridade fiscal

**Data:** 08/12/2026. **Classe:** evidência subordinada ao checkpoint da missão.
Revisão feita por agente distinto do autor, com worktree e PostgreSQL
descartáveis próprios. Nenhuma consulta ou alteração institucional foi executada
por este revisor. Não substitui os gates de integração, Auth/frontend ou release.

## Objeto e conclusão

Revisada a migration
`20261208030446_permanent_invoice_rpc_link_integrity.sql` do commit de origem
`e76bd4b56a29b33a272e8d60b8313238368d397b`, conferida na composição local
`7dc5c19a`. Seu SHA-256 é
`6611a554a39c230fbf2e6e69b8bf27f9e0bd38980617fc8a6c6cf9dd29dbfd83`.
A definição resultante tem MD5 `38e175c0ddb411014ceee520c868bb74` em
`pg_get_functiondef`.

**Os dois bloqueadores encontrados nesta revisão foram corrigidos e suas
contraprovas passaram no SQL `6611`. Não permanece bloqueador concreto no
delta examinado.** Esta conclusão não promove a cobertura a uma proteção
universal de escritas administrativas diretas, importações ou restaurações.

## Bloqueadores que impediram a aprovação anterior

| Achado no SQL `3357b270…` | Prova independente | Correção conferida no SQL `6611a554…` |
|---|---|---|
| Alterar conjuntamente o número de uma NF e de seu bem compartilhado deixava a NF de outro programa vinculada ao número anterior | Os 22 casos então existentes passaram; quatro novas asserções reprovaram. A RPC persistiu a mudança e produziu um vínculo fiscal incoerente | Quando muda o contexto de um bem existente, conferir todos os vínculos atuais. A exceção reverte nota, bem, versões e efeitos da operação |
| O novo bloqueio da avaliação e `FOR SHARE` final do bem formavam ciclo com encaminhamento patrimonial | Duas sessões reais com barreira: baseline anterior concluiu as duas RPCs; `3357` abortou o encaminhamento com `40P01` | `FOR KEY SHARE` na avaliação sem patch e no vínculo somente lido, mantendo os bloqueios de escrita anteriores |

O primeiro era uma lacuna remanescente na autoridade; o segundo era regressão
introduzida pela candidata intermediária. Os resultados de `3357` e sua prova
de recuperação são históricos, não homologação do SQL final. Os TAP e scripts
correspondentes permanecem na [evidência fiscal](fiscal-asset-integrity.md).

## Regras legítimas e atomicidade

A revisão confirmou que o delta não impõe relação um-para-um, igualdade entre o
valor do bem e o valor de cada despesa, programa único por bem, ou soma fiscal
inventada. Um mesmo bem continua vinculável a notas de programas diferentes
quando a identidade fiscal coincide. Despesas com valores distintos e a parcela
patrimonial de uma documentação mista não recebem nova regra monetária.

A guarda compartilhada atua quando o contexto do `p_asset` existente realmente
muda: escola, competência ou número fiscal. Ela não transforma edições de
observação, valor ou estado em reconciliação obrigatória de todo legado.
Correção conjunta de número/competência de nota e bem exclusivo continua
permitida. Atualizar isoladamente uma das notas compartilhadas não pode deixar
as outras com identidade fiscal incompatível.

Uma permanente que já estava sem vínculo permanece editável e visível no
monitor. Uma nova permanente, uma conversão para permanente ou a desvinculação
de uma permanente anteriormente vinculada continuam sendo rejeitadas se não
concluírem o efeito patrimonial. A exceção reverte a transação, incluindo
auditoria, efeitos de triggers e recibo v2. Não há cadastro automático de bens
históricos, mudança de classificação para silenciar alerta ou novo estado de
inventário fabricado.

## Locks: fundamento e limite exatos

No PostgreSQL 17 reconstruído foi conferido o índice
`verifications_school_id_competence_id_program_id_key`: **UNIQUE, válido,
imediato, btree simples, sem predicado**, sobre
`(school_id, competence_id, program_id)`. Essas colunas são chaves na relação;
a leitura sem patch por `FOR KEY SHARE` protege sua alteração concorrente,
permitindo atualização dos campos não-chave de análise/bonificação. A leitura
com patch mantém `FOR UPDATE` anterior. A prova de mudança concorrente de
programa continua exercitando a rejeição do contexto antigo após o bloqueio.

No bem, `FOR KEY SHARE` protege a composição com os escritores ordinários de
contexto identificados, que já adquirem bloqueio forte:

| Escritor examinado | Comportamento relevante |
|---|---|
| `save_invoice_with_effects_impl`, quando recebe `p_asset` existente | `FOR UPDATE` antes de alterar a identidade do bem |
| `save_asset_with_log` | `FOR UPDATE` antes da edição do bem |
| `delete_invoice_with_effects_impl` | NF e bem bloqueados para exclusão; o bloqueio do bem é `FOR UPDATE` |
| Correções T5 | Bloqueios por entidade/contexto e `FOR UPDATE NOWAIT` no plano, com conflito explícito |
| `save_asset_with_verification_and_log` | Atualiza somente estado e processo do bem; sua atualização não-chave pode coexistir com a leitura do vínculo |

Não foi introduzida fase antecipada de locks nem reordenação generalizada dos
wrappers. Isso evita trocar o ciclo descoberto por outra inversão com a exclusão
NF → bem. Wrappers como `save_invoice_document_with_pendency` já chegam à
autoridade interna com a avaliação bloqueada; sua composição foi exercitada
explicitamente, e não presumida a partir da ordem da função interna.

**Limite:** `FOR KEY SHARE` não é uma trava universal de escola, competência ou
número fiscal de `assets`, pois essas colunas não constituem aquela chave
composta da tabela `verifications`. Um `UPDATE` direto de colunas não-chave pode
usar `NO KEY UPDATE` e coexistir com a leitura. A garantia depende das
autoridades ordinárias examinadas. O repositório genérico e SQL administrativo
não se tornam seguros por inferência a partir desta migration. O caminho
`apply_functional_snapshot`, restrito a administrador técnico, substitui o
snapshot por DELETE/INSERT e mantém escopo próprio de importação/recuperação;
não foi executado nem homologado por esta revisão.

## Autorização, idempotência e reaplicação

As verificações de `can_write_school`, versões esperadas, RLS/grants e
capacidade de materializar avaliação permanecem. A migration não altera a
política existente de escopos explícitos ou a colaboração entre escolas. A
comparação da definição confirma proprietário, ACL, assinatura, configuração
e demais propriedades preservados; não é nova auditoria integral de perfis.

A v2 continua registrando a intenção dentro da mesma transação. Falhas das
novas guardas não deixam recibo de sucesso, e replay legítimo conserva o efeito
único. Um recibo histórico já confirmado continua sendo um resultado histórico;
a correção não reprocessa nem apaga os recibos anteriores para mudar o passado.

Reaplicar a definição, exclusivamente no ensaio descartável, manteve os mesmos
metadados e dados. Essa prova de idempotência da DDL **não autoriza reaplicar
migrations hospedadas** nem alterar sua identidade histórica.

## Verificação independente do SQL final

| Prova executada com `6611` | Resultado |
|---|---|
| Vínculo obrigatório, legado e operações legítimas | 25/25 pgTAP |
| Contextos, bem compartilhado e correções legítimas | 40/40 pgTAP |
| Edição fiscal sem patch × encaminhamento | Ambas as operações concluídas, sem deadlock e sem divergência |
| Mudança do bem vence o anexo concorrente | Mudança concluída; anexo antigo rejeitado sem efeito parcial; retomada com contexto atual aprovada |
| Anexo vence a mudança concorrente do bem | Anexo concluído; mudança incompatível rejeitada; edição posterior de observação aprovada |
| Análise fiscal com Pendência × encaminhamento | Análise/Pendência concluídas; conflito otimista legítimo da avaliação no encaminhamento; retomada explícita concluída sem perder análise/Pendência |
| Recuperação da definição original e reaplicação local da candidata | 30 tabelas comparadas, catálogo e dados preservados conforme o alcance descrito abaixo |

Evidências desta repetição independente:

- [Corrida ordinária](evidence/independent-final-review/ordinary-lock-6611.json).
- [Anexo compartilhado nas duas ordens](evidence/independent-final-review/shared-concurrency-6611.json).
- [Wrapper, conflito esperado e retomada](evidence/independent-final-review/wrapper-lock-6611.json) e [reprodução](evidence/independent-final-review/wrapper-lock-proof.py).
- [Recuperação independente](function-recovery/independent-6611/proof.json) e [reprodução](function-recovery/independent-6611/proof.py).

Os scripts ordinário e de compartilhamento reutilizam as provas versionadas do
autor com portas locais distintas para evitar colisão entre clones. Todos os
dados são sintéticos. O caso do wrapper inicialmente não alcançou a barreira
porque a fixture omitira `source_context_key`; o contexto canônico foi
preenchido e a reprodução completou. Não foi alterada validação do produto para
aceitar a fixture.

## Recuperação e limitações restantes

A recuperação independente foi refeita sobre o SQL `6611`, com os três SQL
históricos de memória aplicados no clone antes da candidata. A definição
original/restaurada possui MD5 `501237c356338518652676642a1402f3`; a candidata,
`38e175c0ddb411014ceee520c868bb74`. Foram comparadas 30 tabelas de dados no
bootstrap genérico, sem fabricar a tabela gerenciada de histórico de migrations.
A reaplicação local foi neutra; depois de uma operação legítima sob a candidata,
a restauração preservou todos os registros, inclusive a nova escrita.

Essa prova independente complementa a reconstrução por CLI e a recuperação
composta do autor; não as substitui. Não comprova backup do acervo institucional,
custódia, recuperação de uma escrita incorreta, Auth HTTP, RLS pelo frontend,
Realtime, Supabase Preview ou deployment. Os [limites e a DDL preservada](function-recovery/README.md)
continuam vigentes. A verificação remota dos event triggers pertence ao
integrador e não foi repetida por este revisor.

Continuam fora de uma declaração de encerramento por esta revisão: regularização
documental das duas ocorrências reais, disponibilidade de backup institucional,
gates do SHA composto, integração GitHub e publicação. Esta é uma revisão
técnica independente por agente, não execução do serviço automatizado Codex.
