# Falha de backup/restauração — porta 55322

**SHA analisado:** dae1d38dcfea3deb8874513a03a0f4c199fa4014, PR #595. **Observação:** 08/12/2026 02:04:48 UTC (07/12 23:04:48 Brasília). Investigação somente leitura; sem rerun, comandos no runner, alteração de arquivos Git ou acesso ao banco hospedado.

## O que falhou

No [job 147141398046](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47966457468/job/147141398046), da Homologação integral pré-production, o passo 9 **Executar backup, restauração e comparação** terminou com failure. Às 01:56:29 UTC, o Docker informou `failed to bind host port 0.0.0.0:55322/tcp: address already in use` ao iniciar `supabase_db_radar-pdde-restore`. A exceção propagou por verify-supabase-backup-restore.mjs:344, com Node 24.23.0.

A origem já havia iniciado e sido recriada; os cinco dumps lógicos terminaram. O destino falhou antes da restauração e da comparação. Portanto, o log não demonstra divergência de schema/dados, falha de MSW ou falha dos asserts de equivalência. Os avisos anteriores de Rate exceeded no registry ECR tiveram retries; a causa terminal registrada foi o bind da porta.

## Mapeamento verificado no SHA

| Porta/projeto | Origem | Destino |
| --- | --- | --- |
| project_id | radar-pdde | radar-pdde-restore |
| API | 54321 | 55321 |
| PostgreSQL | 54322 | 55322 |
| Shadow | 54320 | 55320 |

[Config da origem](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/dae1d38dcfea3deb8874513a03a0f4c199fa4014/supabase/config.toml) e [harness de restauração](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/dae1d38dcfea3deb8874513a03a0f4c199fa4014/scripts/verify-supabase-backup-restore.mjs) mostram portas e IDs distintos. O nome do container e a porta no erro confirmam que a configuração de destino foi usada. Não encontrei colisão determinística entre os mapeamentos da origem e do destino.

Há, porém, uma lacuna concreta na proteção de portas:

- O job backup-restore de [preproduction-full-validation.yml](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/dae1d38dcfea3deb8874513a03a0f4c199fa4014/.github/workflows/preproduction-full-validation.yml) não faz reserva explícita via ip_local_reserved_ports. Seu [helper de startup](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/dae1d38dcfea3deb8874513a03a0f4c199fa4014/scripts/start-disposable-supabase-ci.sh) também não reserva portas; limpa somente containers de origem com o project_id esperado.
- O [workflow standalone](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/dae1d38dcfea3deb8874513a03a0f4c199fa4014/.github/workflows/backup-restore-disposable.yml) reserva explicitamente apenas 54320–54323, omitindo a faixa de restauração 55320–55322. Seu [job no mesmo SHA](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47966457470/job/147141396907) passou, incluindo reserva, startup e equivalência da restauração.
- O [registro de toolchain](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/dae1d38dcfea3deb8874513a03a0f4c199fa4014/docs/runbooks/CI_TOOLCHAIN_REGISTRY.md) já documenta esse mecanismo de reserva para a origem e exige distinguir falta de reserva de um listener existente.

## Certeza e inferência

**Comprovado:** o Docker não conseguiu vincular 55322; a porta estava em uso naquele instante. O mapeamento de origem/destino é distinto; o job falho não implementa reserva explícita; a faixa do destino não é protegida explicitamente em nenhum dos dois jobs examinados.

**Não comprovado:** qual processo/socket ocupou 55322. O log não contém ss/lsof, tabela de portas Docker ou leitura das faixas efetivas do kernel para esse incidente. Não é possível distinguir retrospectivamente um socket efêmero, um listener ou outro processo do runner com a evidência preservada.

A [documentação oficial do kernel](https://docs.kernel.org/networking/ip-sysctl.html) informa o intervalo padrão de alocação automática 32768–60999, que inclui 55322. Explica também que ip_local_reserved_ports evita a alocação automática das portas reservadas, preservando o comportamento de binds explícitos. Isso torna a hipótese de colisão efêmera plausível, mas **não prova a configuração nem o ocupante do runner específico**. Não afirmar causa efêmera como fato demonstrado.

## Correção delimitada que a evidência sustenta

Completar a reserva explícita de ambas as faixas nos dois jobs de backup, antes de downloads/startup, preservando reservas preexistentes. A faixa de origem pode manter 54320–54323 e a de restauração cobrir 55320–55322. Se o problema voltar, emitir diagnóstico sanitizado da ocupação da porta e dos bindings dos containers; não matar serviços alheios. A reserva não remove um bind já existente nem impede um processo de pedir explicitamente a mesma porta.

Essa correção cobre uma lacuna conhecida do ambiente de prova sem alterar produto, Auth/RLS, dados, migrations ou assertions de equivalência. Uma nova prova deve confirmar startup e restauração completos; a análise presente não autorizou nem executou rerun.

## Outros checks no mesmo instante

Às 02:04:48 UTC, 27 dos 30 workflows do #595 haviam terminado com success. Supabase readiness já passou. Continuavam em andamento Homologação integral, volume operacional e E2E Playwright. **O workflow de Homologação integral ainda aparecer in_progress não apaga a failure já concluída no job de backup; seu gate final exige sucesso de todos os jobs necessários.** Não caracterizar esse candidato como sem falhas.

Evidência estruturada, sem cópia integral de logs ou credenciais: /tmp/radar-close-backup-failure.json.
