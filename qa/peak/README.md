# Ensaio de pico de dezembro

Pedido de Wilson em 19/12/2026 para verificar o incidente de 16/12 antes da próxima jornada. Somente branch de QA e runners descartáveis, sem credenciais institucionais. O produto publicado fica inalterado. A execução compara os arquivos de aplicação e as migrações em 11f7797e e d921845e com ferramentas idênticas. Testes não alteram regras T0–T6.

A janela de 17h a 18h não retornou a série minuto a minuto. As larguras das rajadas são hipóteses e 26 conexões observadas no relatório não representam 26 usuários simultâneos confirmados. O papel autenticado usa 8 s. Orçamentos de 1 e 0,5 CPU para o PostgreSQL são cenários controlados, sem inferir o hardware institucional. As chamadas usam PostgREST local com RLS, sem erros injetados. Há controle individual, mistura aproximada de leituras gerais e por escola, abertura simultânea de contextos gerais e verificação de recuperação.

A base usa apenas contagens agregadas de 19/12, entradas sintéticas, a distribuição mensal e os totais das seis coleções para novembro. Há três escolas adicionais de teste para operações isoladas. Textos, relacionamentos individuais, distribuição por escola e clientes de rede são aproximações. O cenário de navegador mede gravação de avaliação, observação em outra janela, recarga, cadastro, edição e exclusão de nota em banco descartável. Uma resposta HTTP de sucesso é avaliada separadamente da persistência e da atualização visual.

Examinar os arquivos agregados e os logs PEAK. O término do medidor não implica que as rajadas ficaram sem erros. Conferir 57014, outros HTTP, p50 e p95 das respostas com sucesso, tempo acima de oito segundos, blocos temporários, recuperação e convergência. Não publicar alterações de produção a partir desta branch.

## Contraprova na mesma máquina

Complemento ao [ensaio inicial](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/50443512546) e à [extensão até 50 requisições](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/50445873114). Com meia CPU apareceram 3 falhas 57014 e 19 PGRST003 em 150 leituras da versão publicada em lotes mistos de 50. Com uma CPU, 150/150 passaram. Os hosts eram distintos. A conclusão da automação comprova que o instrumento concluiu as medições, inclusive as que tiveram falhas.

Para isolar o efeito da rotina, o ensaio pareado executa a versão publicada, a anterior, a anterior novamente e a publicada na mesma instância descartável, por orçamento de CPU. Apenas a definição de read_operational_context alterna. São comparados o conteúdo integral em três recortes locais e os totais sob RLS. O índice e os arquivos do restante do produto permanecem atuais. A seguir, o mesmo conjunto de leituras é distribuído em grupos de no máximo cinco requisições ativas, com a espera contabilizada à parte. O último teste usa a versão publicada em três navegadores com carga de 26, 40 e 50 requisições. Sem alterar limites de tempo, dados institucionais, configurações de produção ou o produto.

## Verificação do PR #639

O [ensaio pareado com meia CPU](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/50527732823/job/155907055098) reprovou a expectativa de fechamento da janela no cadastro de nota, com resposta HTTP 200 e uma única nota na verificação final do banco. A contraprova temporal preserva a reprovação do limite original até o fim, mede o estado do botão e o intervalo até a resposta e observa o fechamento posterior sem novo envio. Separadamente, a simulação controlada de PGRST003 no navegador testa uma falha persistente e a recuperação. Nessas duas atividades o código selecionado no runner é 6d35b56a, sem publicar a branch e sem usar dados institucionais.
