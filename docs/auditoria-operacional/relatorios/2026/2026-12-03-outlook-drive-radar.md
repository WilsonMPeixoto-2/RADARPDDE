# 2026-12-03 — Rodadas encerradas de Outlook, Qualidade e RADAR

**Unidade administrativa** 4ª CRE  
**Data de referência** 2026-12-03, horário de Brasília.  
**Continuidade** [Registro de rodadas](../../missoes/REGISTRO_DE_RODADAS.md#rodadas-encerradas) · [Procedimento de consulta e atualização](../../runbooks/OUTLOOK_DRIVE_E_MEMORIA.md)

## Cobertura verificada

| Consulta | Período analisado | Corte ou evento observado | Rodada no Supabase |
| --- | --- | --- | --- |
| Comunicações Outlook | Setembro a novembro de 2026 | Conferência em 03/12. Envios entre 01 e 03/12/2026 | `2026-12-03-outlook-pendencias-set-nov` |
| Conferência do Bloco 2 do PDDE Qualidade | Exercício de 2026 | 03/12/2026. A versão de cada arquivo tem seu registro próprio | `2026-12-03-qualidade-bloco-2` |
| Posição das pendências do RADAR | Competências de 2026 no cadastro da 4ª CRE | 03/12/2026 às 16h38 | `2026-12-03-radar-pendencias` |

## Resultados registrados

| Rodada | Cobertura relida no Supabase |
| --- | --- |
| `2026-12-03-outlook-pendencias-set-nov` | 23 envios confirmados nos Itens Enviados. A rodada fez 18, aproveitou cinco anteriores e arquivou uma minuta revisada à parte, com envio não apurado. |
| `2026-12-03-qualidade-bloco-2` | 163 unidades em 17 lotes. 2.608 campos por ação e 652 totais da escola. O campo 08 coincidiu, e o campo 09 apresentou 38 divergências monetárias em 35 unidades. |
| `2026-12-03-radar-pendencias` | Posição datada de 1.536 pendências cadastradas de 2026, distribuídas em 124 unidades no cadastro de 163. Preserva situações históricas e ativas e o estado do programa na origem. |

As impressões digitais dos registros persistidos coincidiram com os conjuntos de referência. A carga foi conferida por lote e a posição das pendências foi verificada antes e depois da leitura. O arquivo de consulta das planilhas e os pacotes de minutas permanecem nas referências privadas do catálogo. Os testes do esquema usaram PostgreSQL descartável e dados sintéticos. A verificação de acesso no banco institucional confirmou as tabelas novas protegidas, sem concessão aos papéis da aplicação.

## Como localizar os arquivos e os registros

- Acesse a pasta do projeto `RADAR PDDE 2026/Memória operacional` e abra o ramo datado `2026-12-03`. As subpastas Outlook e PDDE Qualidade reúnem as entregas daquela data de corte. O índice privado liga a planilha enviada pelo usuário às entregas da conferência.
- No Supabase, resolva a rodada pelo ID acima e leia em `source_refs` o fechamento e as referências de fonte. A posição das pendências está no banco e pode ser cruzada com seu estado atual pelo ID da pendência.
- Para uma continuação, confronte a data de observação, o período e a versão na origem. Registre a nova posição com vínculo para a rodada anterior e preserve a trilha desta conferência.
