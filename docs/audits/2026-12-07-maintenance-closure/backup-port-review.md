# Revisão da colisão de porta no gate de restauração

**Data:** 2026-12-07T23:05:32.201177-03:00. **Escopo:** leitura do código e contratos de `dae1d38dcfea3deb8874513a03a0f4c199fa4014`; nenhum teste, edição, comando Docker/Supabase/sysctl ou rerun executado pelo revisor.

## Fato observado e limite

O coordenador informou falha no [run 47966457468](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47966457468), job `147141398046`, step 9: bind de `0.0.0.0:55322/tcp` já ocupado ao iniciar `supabase_db_radar-pdde-restore`, chamado em `scripts/verify-supabase-backup-restore.mjs:344`. A frente de CI inspeciona os logs separadamente. Esta revisão não identificou o processo/socket ocupante e não declara causa efêmera comprovada.

## Defeito concreto do harness

1. `verify-supabase-backup-restore.mjs:17–18` fixa projeto restaurado e portas **55320, 55321, 55322**. `createRestoreConfig` troca as portas da origem 54320/54321/54322 por essas três portas; a falha ocorre antes de executar a restauração lógica e sua comparação.
2. O job **backup-restore** de `preproduction-full-validation.yml`, a partir da linha 403, inicia a origem pelo helper, produz os dumps e inicia a segunda pilha **sem etapa de reserva das portas do host**.
3. O workflow independente `backup-restore-disposable.yml:41–51` já possui a reserva Linux, mas inclui **somente 54320–54323**, deixando as três portas da restauração fora do conjunto.
4. `start-disposable-supabase-ci.sh` não reserva portas. Seus retries/cleanup atendem à origem; o diagnóstico existente verifica apenas 54322 e listeners. A segunda pilha é iniciada diretamente por outro comando.
5. O contrato atual `backup-restore-gate-contract.test.js` verifica duas pilhas, comandos, fingerprints e isolamento, mas não verifica reserva das portas nem cobertura do job pré-production.

A política já documentada em `docs/runbooks/CI_TOOLCHAIN_REGISTRY.md` explica a proteção de portas locais contra alocação efêmera no runner, preservando reservas existentes. O conjunto da restauração não está coberto por essa proteção. Trata-se de uma **lacuna determinística de cobertura do harness**, cuja manifestação depende do ambiente. Ela não demonstra regressão de MSW, Node, setup-node ou SQL. Os scripts de backup/start, o contrato e `supabase/config.toml` não mudaram no delta c146 → dae.

## Correção mínima recomendada e aceita pelo coordenador

- Nos **dois jobs de backup**, reservar **`54320-54323,55320-55322`** cedo, antes de npm/apt/start e, obrigatoriamente, antes de qualquer inicialização/fingerprint/dump que possa abrir conexões.
- Preservar `net.ipv4.ip_local_reserved_ports` existente ao acrescentar as faixas; atuar somente no runner descartável.
- Não trocar portas aleatoriamente, matar serviços alheios, limpar Docker globalmente, aumentar timeout, repetir indefinidamente ou mudar SQL/dependências para compensar a disputa.
- Na falha, registrar portas/conexões e nomes/portas de containers. Incluir estados TCP além de LISTEN; `ss -ltn` sozinho pode ocultar conexão de saída/TIME_WAIT. Não imprimir env de containers, credenciais ou dumps SQL.

A reserva impede novas escolhas automáticas das portas pelo host; não remove um listener previamente existente nem comprova que esse era o ocupante do run. Se a falha persistir com a reserva aplicada cedo, o diagnóstico deve distinguir listener/container explícito de conexão efêmera ou estado residual antes de outra alteração.

## Teste focal recomendado

Executar os próprios blocos Bash dos dois workflows com stubs locais de `sysctl`/`sudo`, sem modificar o host. Usar estado inicial vazio e reserva preexistente não relacionada, conferindo:

- todas as portas da origem e da restauração ficam cobertas;
- a reserva preexistente é preservada;
- o bloco ocorre antes do primeiro start e das etapas que usam rede;
- o fluxo continua restrito aos dois jobs descartáveis.

O estado anterior deve falhar por reserva ausente no pré-production e incompleta no standalone. Após a correção, os mesmos controles devem passar. O coordenador informou que fará essa contraprova e o teste funcional; **eles ainda não foram executados por este revisor**.

## Observação secundária

`targetStarted` só se torna verdadeiro após `supabase start` retornar sucesso; portanto o `finally` não tenta encerrar uma segunda pilha que falhou parcialmente no startup. Isso não explica por si só a primeira colisão de 55322 e não integra a correção mínima recomendada. Uma limpeza extra só deve ser considerada com evidência de resíduo, preservando o isolamento por projeto/workdir.

**Parecer:** corrigir a reserva incompleta nos dois consumidores do gate é fundamentado no código. Registrar a ocupação efêmera como hipótese até existir evidência do socket/PID. Conservar a falha original e aguardar os resultados do candidato corrigido, sem atribuir a ele o CI anterior.
