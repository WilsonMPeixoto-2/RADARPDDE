# Auditoria de integridade do RADAR PDDE — 08/12/2026

**Estado: execução autorizada em andamento; não homologada integralmente.**

Este é o checkpoint único da missão posterior ao [fechamento da manutenção](../2026-12-07-maintenance-closure/README.md). Relatórios especializados e evidências desta pasta subordinam-se a este registro. Os resultados históricos da manutenção permanecem válidos nos respectivos SHAs; não são atribuídos às candidatas desta missão.

## Autorização e limites

O proprietário autorizou investigação de código e fontes oficiais, consultas administrativas de leitura, recuperação dos SQL originais, reconciliação seletiva do #587, reprodução descartável, correções comprovadas, integração à main e publicação após homologação. A missão inclui investigar individualmente as duas ocorrências fiscais indicadas pelo proprietário e preservar a memória operacional existente.

Operações institucionais corretivas exigem fundamentação documental, auditoria, proteção contra concorrência e backup apropriado. Não há autorização para reset institucional, histórico artificial, migrations vazias, permissões ampliadas, registros fictícios, remoção de dados ou desenvolvimento de novas funcionalidades do RADAR Intelligence. Reparos excepcionais do histórico e operações destrutivas continuam exigindo justificativa e autorização específica. Nenhuma comunicação externa às escolas foi autorizada.

## Estado inicial reconfirmado

- Main: `5340cc061165e4726ddaa982c920b1173e6949dc`, preservando #593–#596.
- Supabase `scnryinorqeucbfkioxo`: `ACTIVE_HEALTHY`, PostgreSQL 17.12; consultas desta investigação executadas em transações `READ ONLY`.
- Histórico administrativo: **72 migrations**, frente a **69 arquivos** na main inicial. As três versões ausentes foram recuperadas do campo `statements`, não recriadas por inferência.
- `production_integrity_check()`: `issues_detected`, `totalIssues=2`; 20 controles, apenas `permanent_invoices_without_linked_asset` com ocorrências. Identificadores e evidências institucionais detalhadas permanecem em fontes privadas autorizadas.
- Inventário estrutural remoto coletado: 30 relações, 334 colunas, 184 constraints, 93 índices, 59 triggers, 137 funções e 80 políticas nos schemas `public` e `radar_private`. A contagem é inventário, não prova isolada de equivalência.
- A geração de tipos foi solicitada apenas para o schema público. O SQL financeiro recuperado já contém três RPCs públicas existentes em produção; isso não autoriza expor tabelas privadas.

## SQL originais recuperados

| Versão | Nome | SHA-256 do SQL original |
| --- | --- | --- |
| `20261203193122` | `pdde_operational_evidence` | `d82e45e670e4a532ebd33624dec60e045fafdeaf692fddda7600da92c629d3f6` |
| `20261203194118` | `pdde_evidence_nullable_program` | `7bb48b926cce91c5c0d34fa555e0d915e7e1361300beab68d36e64874978ff06` |
| `20261205013707` | `pdde_financial_memory` | `3bfd01ab058f42481464081653ae271a69751e98650c16a973bfe0a416142b6c` |

As duas primeiras correspondem byte a byte aos arquivos do #587. Os originais não devem ser reaplicados à produção. A comparação de catálogo, permissões, reconstrução e dados existentes ainda está em andamento neste checkpoint.

## Resultados técnicos em apuração

Reproduções em PostgreSQL descartável identificaram aceitação de comandos fiscais incompletos capazes de persistir nota permanente sem vínculo, além de relações de contexto incoerentes. A investigação da causa de cada registro institucional é independente: reproduzir um defeito não prova que ele originou determinada ocorrência histórica.

Foram também preparadas correções para uma corrida de restauração de sessão, validação insuficiente do resultado do monitor SQL e cobertura incompleta de schemas privados no comparador de backup/restauração. Os testes especializados conservam resultados antes/depois e limites do ambiente. A homologação conjunta, incluindo Auth e navegador reais, ainda não está concluída.

## Critérios de saída e próximas verificações

1. Confrontar originais, catálogo efetivo e reconstrução completa descartável; atualizar contratos estritos e Preview.
2. Preservar e reconciliar seletivamente o #587, sem sobrescrever decisões posteriores.
3. Revisar e testar as correções estruturais e os caminhos legítimos relacionados.
4. Investigar auditoria e documentação original das duas ocorrências; corrigir dados apenas com evidência suficiente.
5. Confirmar backup institucional atual e recuperável antes de alterações institucionais relevantes.
6. Executar gates no SHA efetivo, integrar, confirmar publicação e repetir verificações não destrutivas.
7. Registrar impedimentos reais, caso algum critério não possa ser concluído; não declarar `healthy` por omissão ou flexibilização.

Este checkpoint não declara correção dos dados, aplicação de nova migration, merge ou publicação desta missão. Essas ações serão registradas somente após confirmação direta.
