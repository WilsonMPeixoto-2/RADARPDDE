---
name: revisao-multiagente
description: Coordenar subagentes especializados, revisar implementacoes de forma independente e preservar a continuidade de projetos de software. Usar em auditorias tecnicas, alteracoes de alto impacto, investigacoes com frentes independentes e validacao de entregas antes de integrar ou publicar.
---

# Revisao multiagente e conclusao verificavel

1. Ler o AGENTS.md da branch atual e as fontes canonicas indicadas. Confirmar objetivo, autorizacao, SHA, PRs ativos e evidencias anteriores. Nao repetir tarefas comprovadas sem motivo. Este procedimento nao substitui regras de produto nem amplia autorizacoes.
2. Delimitar o trabalho: dividir somente frentes independentes que tragam ganho real. Se os subagentes estiverem disponiveis, selecionar os perfis do projeto em `.codex/agents/`; se nao estiverem, fazer as mesmas passagens em sequencia e informar a limitacao. Nao impor paralelismo a consultas simples. Um escritor por branch ou worktree.
3. Fornecer a cada revisor escopo, SHA, criterios de aceite e fontes aplicaveis. Solicitar achados com caminho/linha, evidencia reproduzivel, impacto, severidade, lacunas e recomendacao minima. Tratar sugestoes dos agentes como hipoteses ate conferi-las.
4. Separar implementacao de revisao: reproduzir defeitos antes de corrigir, usar os testes vigentes, nao enfraquecer gates. Para mudancas visuais, conferir a interface real no ambiente autorizado, preservar identidade e solicitar aceite humano quando a regra do projeto exigir.
5. Conferir resultados no SHA final, incluindo caminhos negativos e regressao proporcional ao risco. Distinguir teste local, CI, persistencia remota, integracao, publicacao e aceite humano. Nunca usar credenciais ou dados institucionais como fixtures. Nao converter leitura em autorizacao de escrita.
6. Reconciliar os achados, preservar contribuicoes concorrentes e registrar no checkpoint, guia ou PR ja adotado pelo projeto: decisao, SHA, testes executados e resultados, evidencias, impedimentos e primeiro ato pendente. Releia o registro remoto. Nao criar uma segunda fonte canonica nem copiar dados restritos para outro repositorio.
7. Encerrar quando os criterios de aceite aplicaveis forem comprovados ou quando houver impedimento concreto, registrado sem declarar conclusao integral. Nao prolongar artificialmente uma tarefa simples nem realizar merge, deploy, mutacao de producao ou envio externo sem autorizacao aplicavel.

## Formato da revisao

- Escopo e SHA analisado.
- Achados confirmados (evidencia, impacto, prioridade); hipoteses nao confirmadas em separado.
- Testes efetivamente executados, falhas e cobertura nao exercitada.
- Decisao sobre integracao/publicacao e limites da autorizacao.
- Registro remoto e proximo passo.
