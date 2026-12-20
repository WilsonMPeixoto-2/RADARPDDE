# Capacidade do banco e trilha de auditoria do RADAR

20 de dezembro de 2026, horário de Brasília.

O proprietário autorizou testes em ambiente isolado durante a atualização operacional. A implementação e a publicação aguardam o encerramento dessa atualização. Os ensaios usaram dados sintéticos e Supabase local descartável. A branch de QA reúne apenas instrumentos e resultados de homologação.

## Capacidade e experiência na tela

A [execução de CPU e navegação](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/50689979716/job/156414737572) comparou a main `73267c6b` com o SQL do [PR #640](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/640) em `744bbec3` e a sincronização do [PR #641](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/641) em `aca20e52`. A cota do contêiner PostgreSQL alternou no mesmo runner. A paridade de conteúdo foi confirmada em quatro identidades e três contextos, e as 37 asserções pgTAP passaram. Os 64 testes unitários direcionados também passaram.

| Candidatas | 0,5 CPU | 1 CPU |
| --- | ---: | ---: |
| Abertura com leituras em paralelo | 6,51 s | 3,65 s |
| Troca de competência com leituras em paralelo | 4,86 s | 2,31 s |
| p95 das 150 leituras mistas durante a jornada com 50 concorrentes | 7,23 s | 3,60 s |
| Leituras bem-sucedidas em duas rajadas só de leituras gerais | 82/100 | 100/100 |
| Gravações confirmadas nas jornadas com avaliação e nota fiscal | 12/12 | 12/12 |

A versão publicada teve 39/100 sucessos nas rajadas só de leituras gerais com 0,5 CPU e 85/100 com 1 CPU. A candidata apresentou zero erros HTTP ou de página nas jornadas mistas, convergência entre sessões e confirmação após recarregar. A tabela usa resultados de laboratório com requisições concorrentes, sem estimar número de usuários em produção.

## Auditoria

A [execução específica da auditoria](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/50691018581/job/156418063669) repetiu o teste sobre a main com 1 CPU. A amostra recebeu 12 mil registros antigos em `administrative_logs` e 12 mil em `audit_events`. A resposta geral preservou conteúdo e 4.680.430 bytes. A primeira página de auditoria preservou os registros e 27.925 bytes.

| Medida | Referência | Histórico ampliado |
| --- | ---: | ---: |
| Mediana da leitura geral, em 6 chamadas por estado | 258 ms | 186 ms |
| Mediana da primeira página de auditoria | 10 ms | 6 ms |
| Mediana da gravação de avaliação, em 30 operações por estado | 15,61 ms | 15,29 ms |
| Tempo médio para registrar o log administrativo e a trilha técnica por gravação | 4,98 ms | 4,58 ms |

As gravações de teste foram revertidas na transação descartável. A ordem foi referência seguida de histórico ampliado. O aquecimento do banco e das conexões pode influenciar a comparação temporal. A igualdade do conteúdo e o resultado da amostra sustentam preservar a auditoria nessa frente.

A primeira execução parou na preparação. A segunda concluiu CPU, permissões e navegador e parou na validação da contagem original da massa, que a própria jornada de gravação alterou. A rodada específica passou com validação da igualdade do conteúdo antes e depois do acréscimo de auditoria. [Primeira execução](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/50689667012)

## Conferência das revisões atuais dos PRs

O SQL e os testes pgTAP do #640 em `bccf07fc` são idênticos aos arquivos usados na comparação de CPU. O #641 em `afa2d64c` alterou a atualização da cobertura escolar após gravações. A [jornada integrada com essa revisão](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/50691603664/job/156419938448) passou nas duas cotas, com 68 testes unitários, 37 asserções pgTAP, 12 gravações confirmadas por cota e 348/348 respostas no pico misto por cota, além das 26 leituras durante abertura e troca de competência.

| Medida com `afa2d64c` | 0,5 CPU | 1 CPU |
| --- | ---: | ---: |
| Abertura com leituras em paralelo | 5,72 s | 3,00 s |
| Troca de competência com leituras em paralelo | 2,05 s | 1,37 s |
| p95 das 150 leituras mistas durante a jornada com 50 concorrentes | 6,02 s | 3,02 s |

A Vercel servia `73267c6b` na conferência final. O histórico institucional apresentava 75 migrações aplicadas. A evidência e os instrumentos ficaram na branch de QA.

## Retomada

A cota de 1 CPU é uma referência de homologação. O laboratório com 0,5 CPU expõe o risco residual nas rajadas exclusivamente gerais. O provedor documenta CPU compartilhada até Medium e 2 vCPUs no menor tamanho dedicado. A capacidade efetiva em produção deve ser avaliada pelos indicadores de pico do serviço antes de decidir por redimensionamento. [Documentação do Supabase](https://supabase.com/docs/guides/platform/compute-and-disk#dedicated-vs-shared-cpu)

Retomar a integração depois da atualização operacional do proprietário, com nova conferência dos commits e do ambiente publicado. Priorizar as leituras gerais e a confirmação de gravações. A trilha de auditoria tem função de rastreabilidade e deve ser preservada.
