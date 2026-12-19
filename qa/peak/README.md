# Ensaio de pico de dezembro

Pedido de Wilson em 19/12/2026 para verificar o incidente de 16/12 antes da próxima jornada. Somente branch de QA e runners descartáveis, sem credenciais institucionais. O produto publicado fica inalterado. A execução compara os arquivos de aplicação e as migrações em 11f7797e e d921845e com ferramentas idênticas. Testes não alteram regras T0–T6.

A janela de 17h a 18h não retornou a série minuto a minuto. As larguras das rajadas são hipóteses e 26 conexões observadas no relatório não representam 26 usuários simultâneos confirmados. O papel autenticado usa 8 s. Orçamentos de 1 e 0,5 CPU para o PostgreSQL são cenários controlados, sem inferir o hardware institucional. As chamadas usam PostgREST local com RLS, sem erros injetados. Há controle individual, mistura aproximada de leituras gerais e por escola, abertura simultânea de contextos gerais e verificação de recuperação.

A base usa apenas contagens agregadas de 19/12, entradas sintéticas, a distribuição mensal e os totais das seis coleções para novembro. Há três escolas adicionais de teste para operações isoladas. Textos, relacionamentos individuais, distribuição por escola e clientes de rede são aproximações. O cenário de navegador mede gravação de avaliação, observação em outra janela, recarga, cadastro, edição e exclusão de nota em banco descartável. Uma resposta HTTP de sucesso é avaliada separadamente da persistência e da atualização visual.

Examinar os arquivos agregados e os logs PEAK. O término do medidor não implica que as rajadas ficaram sem erros. Conferir 57014, outros HTTP, p50 e p95 das respostas com sucesso, tempo acima de oito segundos, blocos temporários, recuperação e convergência. Não publicar alterações de produção a partir desta branch.
