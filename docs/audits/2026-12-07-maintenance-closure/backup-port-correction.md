# Colisão de porta no teste de restauração — correção delimitada

**Corte:** 07/12/2026, horário de Brasília. **Escopo:** preparação dos runners
descartáveis de CI, sem alteração de SQL, aplicação ou dependências.

## Falha observada e limite causal

No HEAD `dae1d38dcfea3deb8874513a03a0f4c199fa4014`, o job
[Backup e restauração descartáveis](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47966457468/job/147141398046)
falhou no bind de `0.0.0.0:55322/tcp` ao iniciar `radar-pdde-restore`.
A restauração lógica e a comparação de integridade não chegaram a executar.
O workflow independente de backup passou no mesmo SHA. A [prova estruturada](backup-ci-failure.json)
e o [diagnóstico](backup-ci-failure.md) preservam os eventos e os links dos jobs.

O código distingue corretamente a origem (54320/54321/54322) e a segunda
pilha (55320/55321/55322). O job de pré-production não reservava portas;
o independente reservava somente 54320–54323. A falta de reserva da segunda
pilha é verificável. O log não identifica o processo ocupante nem a faixa
efêmera efetiva do runner. A hipótese de alocação efêmera é consistente, mas
não está comprovada como causa específica. O erro de pull ECR anterior teve
retry; a falha terminal foi a porta ocupada, sem evidência de regressão do MSW.

## Mudança

Os dois jobs passam a reservar `54320-54323,55320-55322` antes de configurar
Node, baixar dependências ou iniciar as pilhas. O passo mantém as reservas
preexistentes. É a extensão do procedimento já adotado pelo repositório;
não há mudança de portas, remoção de containers alheios ou retry adicional.

Na falha, os dois jobs mostram a faixa efêmera e as reservas do kernel,
conexões TCP de todas as situações nas seis portas pertinentes e nomes/portas
dos containers. Não executam `docker inspect` nem exibem ambientes ou
credenciais. Os dados ficam no log do job para distinguir uma conexão efêmera
de um listener persistente se o problema reaparecer.

A [documentação oficial do kernel](https://docs.kernel.org/networking/ip-sysctl.html#ip-variables)
explica que `ip_local_reserved_ports` exclui as portas da alocação automática,
mas não impede um bind explícito; gravar a lista substitui a anterior.
Por isso preservamos as reservas existentes e não afirmamos que o passo
remove um listener já presente ou elimina toda disputa possível.

## Provas

O teste executa o bloco Bash real de cada workflow com `sysctl`/`sudo`
controlados, nos casos de lista vazia e lista com reservas preexistentes.
Confere as seis portas necessárias, preservação das reservas anteriores e
posição do passo antes dos downloads. Não altera o kernel do executor local.

- [Antes](backup-port-before.log): quatro novos casos falham, distinguindo
  reserva ausente no pré-production e portas 55320–55322 ausentes no independente;
  os dois testes de contrato anteriores passam.
- [Depois](backup-port-after.log): **29/29 casos**, sem skips, nas suítes de
  backup, tooling, referências e runner. Os quatro casos novos passam.
- `check:workflow-references`: 40 workflows e 367 referências aprovados.
- [Revisão independente](backup-port-review.md): confirma a lacuna e conserva
  a incerteza sobre o ocupante original. Cleanup parcial foi uma observação
  secundária, sem nexo demonstrado com a primeira colisão e fora desta mudança.

A [prova real no HEAD `c4619b69`](c461-backup-proof.json) confirmou a reserva
efetiva nos dois jobs, o bind e a inicialização da segunda pilha, o backup,
a restauração e a equivalência. O [snapshot final](pr595-c4619b69-final.json)
registra 30/30 workflows favoráveis. O resultado anterior não foi apagado e
nenhum gate, fingerprint, timeout ou regra de falha foi reduzido para obter
aprovação. Isso comprova o funcionamento corrigido; não identifica
retroativamente o socket que causou a primeira colisão.
