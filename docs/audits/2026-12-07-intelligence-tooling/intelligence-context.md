## Radar Intelligence — contexto comprovado e limite de cobertura (07/12/2026)

A revisão recebeu orientação expressa para considerar análises de dados, versionamento documental e consultas cruzadas e complexas. A manutenção deve, portanto, avaliar o ambiente analítico dos agentes além das dependências do site.

### Evidência disponível

- [D024 — inteligência documental agêntica](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/main/docs/continuity/prontuario-t0-t6/D024_ESCOPO_AUDITORIA_AGENTICA.md): define o fluxo SharePoint/OneDrive → leitura de PDF/Excel e cruzamento de evidências → operações autorizadas no RADAR → conferência de cobertura. Os experimentos locais permanecem exploratórios; não há autorização automática para reabrir extrator, importador JSON, POC ou módulo documental.
- [Runbook de consultas analíticas](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/main/docs/auditoria-operacional/runbooks/CONSULTAS_ANALITICAS.md): estabelece consultas de leitura com agregação PostgreSQL quando útil, cruzamentos por identificadores canônicos, verificação de unicidade, campos ausentes, datas, totais, cobertura e diferenças entre fotografia documental e estado atual. Recomenda Python/JavaScript/SQL e ferramentas existentes para análise e relatórios, sem tornar uma consulta isolada motivo para instalar uma biblioteca na aplicação.
- [Estado da auditoria operacional](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/main/docs/auditoria-operacional/CURRENT_STAGE.md): contém checkpoints de 29–30/11/2026. Demonstra atividades de análise documental, reconciliação, cobertura e relatórios versionados, mas não prova o estado corrente de uma iniciativa separada denominada Radar Intelligence.

### Limite de identificação

Não foi localizada, nesta verificação, fonte identificável com o nome Radar Intelligence além dessas referências do RADARPDDE. A recuperação de contexto anterior não forneceu esse vínculo. A tentativa de pesquisa em arquivos e SharePoint foi interrompida sem resultado conclusivo. Não se deve interpretar ausência de resultado como inexistência do projeto, nem chamar a documentação de novembro de inventário completo das atividades recentes.

### Decisão de manutenção proporcional

Prosseguir com atualizações comprovadas do tooling existente e suas correções de compatibilidade. Para novas ferramentas analíticas, avaliar em ambiente isolado dos agentes, com conjunto sintético representativo, antes de incorporar dependências ao projeto. O critério é utilidade demonstrável para consultas e cruzamentos, leitura e versionamento de documentos, rastreabilidade e qualidade de resultados; o nome de uma biblioteca ou sua versão recente, isoladamente, não demonstra necessidade.

Para a escolha definitiva de novas instalações, falta localizar o repositório, pasta, documentação ou ambiente efetivamente chamado Radar Intelligence. A confirmação dessa fonte não impede a manutenção já autorizada do RADARPDDE.

Nenhum documento institucional, dado pessoal, dado bancário ou resultado individualizado foi copiado para esta nota. Esta busca de contexto não executou alteração institucional, instalação, envio, migration ou implementação de módulo. O piloto sintético separado de DuckDB está documentado no [checkpoint geral](../2026-12-07-intelligence-tooling-refresh.md).
