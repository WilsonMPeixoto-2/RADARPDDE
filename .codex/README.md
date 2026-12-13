# Perfis do Codex e revisao multiagente

Ferramentas de desenvolvimento, nao regras de produto. Ler primeiro AGENTS.md. Esta camada nao concede permissoes, nao muda modelo padrao, MCP, runtime, release ou ambiente institucional.

## Perfis

- `revisor_arquitetura`: Revisar arquitetura, contratos, autoridades e dependencias.
- `revisor_seguranca`: Investigar vulnerabilidades, privacidade e controle de acesso.
- `revisor_testes`: Projetar reproducao e testes adversariais independentes.
- `revisor_ux`: Avaliar UX, qualidade visual, contraste e acessibilidade.
- `revisor_performance`: Investigar gargalos e eficiencia com medicao reproduzivel.
- `guardiao_continuidade`: Recuperar solucoes existentes e conferir rastreabilidade.
- `homologador_independente`: Verificar criterios de aceite e evidencias no SHA final.
- `revisor_dados_radar`: Revisar integridade de dados, persistencia e evidencias do RADAR.

O agente principal coordena. Use o worker nativo para implementacao. Use apenas as especialidades necessarias (normalmente 2 a 4 em paralelo), em vez de iniciar todas por rotina. Os perfis herdam modelo e nivel de raciocinio disponiveis na sessao; nao exigem um modelo especifico nem alteram o config.toml existente. As instrucoes de somente leitura nao sao uma barreira tecnica de sandbox; as permissoes sao herdadas do agente principal.

## Uso

Em um checkout confiavel da branch que contem estes arquivos, abrir nova sessao do Codex. Em tarefa complexa, solicitar a skill `revisao-multiagente` e os perfis pertinentes. Se a versao do Codex nao oferecer subagentes, aplicar a skill sequencialmente. Exemplo: "Use revisao-multiagente; delegue arquitetura e testes a revisores independentes e consolide a evidencia no SHA final".

Os hooks SessionStart e SubagentStart sao lembretes de contexto. Apenas imprimem texto fixo; nao leem o prompt, transcricao, arquivos ou credenciais, nao fazem rede, nao escrevem e nao bloqueiam a tarefa. O Codex exige confianca no projeto e revisao dos hooks nao gerenciados (CLI: /hooks). Nao contornar essa revisao. Nenhum hook Stop bloqueante foi introduzido: a conclusao deve seguir os gates reais, nao um lembrete que poderia criar loops.

## Verificacao e limites

Conferir sintaxe dos arquivos TOML, descoberta de perfis e skill e carregamento dos hooks em uma sessao nova. Verificar os gates vigentes antes de qualquer integracao. Um commit, PR ou configuracao presente nao prova que o host Windows ja executou os perfis. Nenhum teste com dados reais. Registrar resultado no PR e no checkpoint pertinente; nao criar novo canon.

Referencias oficiais: https://learn.chatgpt.com/docs/agent-configuration/subagents e https://learn.chatgpt.com/docs/hooks.
