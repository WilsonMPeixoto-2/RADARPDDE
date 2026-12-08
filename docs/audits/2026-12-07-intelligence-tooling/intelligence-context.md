## Radar Intelligence — contexto corrigido e limite de cobertura (07/12/2026)

**Esclarecimento superveniente do proprietário, após a revisão inicial:** Radar Intelligence é a frente de análise, memória e aprendizado compartilhado dos agentes do próprio RADAR PDDE, já documentada nas pastas de auditoria e continuidade. O nome não pressupõe outro repositório ou ambiente autônomo. A busca nominal inicial foi insuficiente; a identificação está resolvida. [Levantamento das fontes reais](../../radar-intelligence/CONTINUITY_SOURCES.md), [mapa de dados](../../radar-intelligence/DATA_AND_PROVENANCE.md) e [preparação em continuidade](../2026-12-07-radar-intelligence-foundation.md).

A revisão recebeu orientação expressa para considerar análises de dados, versionamento documental e consultas cruzadas e complexas. A manutenção deve, portanto, avaliar o ambiente analítico dos agentes além das dependências do site.

### Evidência disponível

- [D024 — inteligência documental agêntica](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/main/docs/continuity/prontuario-t0-t6/D024_ESCOPO_AUDITORIA_AGENTICA.md): define o fluxo SharePoint/OneDrive → leitura de PDF/Excel e cruzamento de evidências → operações autorizadas no RADAR → conferência de cobertura. Os experimentos locais permanecem exploratórios; não há autorização automática para reabrir extrator, importador JSON, POC ou módulo documental.
- [Runbook de consultas analíticas](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/main/docs/auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md): estabelece consultas de leitura com agregação PostgreSQL quando útil, cruzamentos por identificadores canônicos, verificação de unicidade, campos ausentes, datas, totais, cobertura e diferenças entre fotografia documental e estado atual. Recomenda Python/JavaScript/SQL e ferramentas existentes para análise e relatórios, sem tornar uma consulta isolada motivo para instalar uma biblioteca na aplicação.
- [Estado da auditoria operacional](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/main/docs/auditoria-operacional/CURRENT_STAGE.md): contém checkpoints de 29–30/11/2026. Roteia as missões de análise documental, reconciliação, cobertura e relatórios versionados que integram essa frente. A leitura posterior encontrou decisões e aprendizados de 03–04/12, mais recentes que esses checkpoints.
- [Memória original de auditoria](../../continuity/metodologia-auditoria-documental-radar-pdde.md), [registro de rodadas](../../auditoria-operacional/missoes/REGISTRO_DE_RODADAS.md) e [revisão de pendências](../../auditoria-operacional/aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md): documentam ferramentas realmente usadas, reuso de conferências, identidade da rodada, revisões ligadas, datas separadas e critérios posteriores. Fundamentam a preparação do ambiente além do piloto genérico.

### Investigação inicial e correção

Na primeira verificação, a pesquisa nominal não localizou uma fonte separada chamada Radar Intelligence. A tentativa de pesquisa em arquivos e SharePoint não produziu resultado conclusivo. Esse limite descreve aquela busca; não demonstrava ausência da frente. O esclarecimento do proprietário e a leitura por conteúdo corrigiram a interpretação. Não é necessário pedir novamente uma localização com esse nome.

### Decisão de manutenção proporcional

Prosseguir com atualizações comprovadas do tooling existente e suas correções de compatibilidade. Para novas ferramentas analíticas, avaliar em ambiente isolado dos agentes, com conjunto sintético representativo, antes de incorporar dependências ao projeto. O critério é utilidade demonstrável para consultas e cruzamentos, leitura e versionamento de documentos, rastreabilidade e qualidade de resultados; o nome de uma biblioteca ou sua versão recente, isoladamente, não demonstra necessidade.

As necessidades de ferramentas podem ser avaliadas pelos fluxos e aprendizados já documentados: PDF digital e visual, fórmulas e valores armazenados de Excel, conciliação por identidade e granularidade, precisão monetária, versão da evidência e reaproveitamento condicionado às dependências. Instalações efetivas de outras contas/máquinas, acesso a relatórios privados e cobertura real permanecem por verificar quando pertinentes. A identificação nominal deixou de ser uma pendência.

Nenhum documento institucional, dado pessoal, dado bancário ou resultado individualizado foi copiado para esta nota. Esta busca de contexto não executou alteração institucional, instalação, envio, migration ou implementação de módulo. O piloto sintético separado de DuckDB está documentado no [checkpoint geral](../2026-12-07-intelligence-tooling-refresh.md).
