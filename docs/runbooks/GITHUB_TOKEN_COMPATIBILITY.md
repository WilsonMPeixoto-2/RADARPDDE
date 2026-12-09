# Compatibilidade dos tokens de instalação GitHub — 09/12/2026

## Escopo e fonte

O [anúncio oficial de 15/05/2026](https://github.blog/changelog/2026-05-15-github-app-installation-tokens-per-request-override-header/)
descreve a implantação gradual de tokens de instalação GitHub App em formato
stateless. A forma clássica é curta e opaca; a nova começa com `ghs_`, contém um
JWT com dois pontos e tem cerca de 520 caracteres. Ambos devem ser tratados
como credenciais opacas. O padrão de identificação publicado pelo GitHub
(`ghs_[A-Za-z0-9\.\-_]{36,}`) não prova autenticidade e não deve validar o
acesso do RADAR. O anúncio inclui o `GITHUB_TOKEN` das GitHub Actions no escopo.

O cabeçalho temporário `X-GitHub-Stateless-S2S-Token: enabled` ou `disabled`
vale **somente** para a emissão via
`POST /app/installations/:installation_id/access_tokens`. Ele não muda o token
injetado pelo GitHub em um job Actions. Não adicioná-lo aos workflows de
Production nem usá-lo como solução permanente. A ausência do cabeçalho deixa
o formato a cargo do rollout do GitHub.

## Auditoria do repositório

No SHA de base `cdb664b46dbcd96dd920ace3ed77c4db496cae70`, foram inspecionados
os 40 workflows, scripts, código, testes, arquivos MCP e configuração Vercel.

| Superfície | Evidência | Decisão |
| --- | --- | --- |
| Monitor de Production | `.github/workflows/production-system-smoke.yml` injeta `github.token` no passo de incidentes; `scripts/manage-production-incident.mjs` o usa como Bearer. | Testar ambos os formatos, falhas 401/403, erros e ausência de credencial em mensagens. |
| Revisão de dependências | `.github/workflows/dependency-review.yml` usa `github.token` no `curl` do Dependency Graph. | O token não é analisado nem impresso; revisar persistência do checkout em manutenção de workflow separada. |
| Validações de 40 caracteres | O monitor valida `commitSha` com 40 hexadecimais. | É o SHA do Git, não o token; manter. |
| Emissão própria de GitHub App / Octokit | Nenhum emissor ou SDK Octokit encontrado no código ou no `package.json`. | Não acrescentar renovação ou dependência sem consumidor real. |
| Banco | Nenhuma coluna para armazenar token GitHub. | Não alterar Supabase. |
| MCP e Vercel | `.mcp.json` e `.codex/config.toml` contêm servidores de navegador, sem token GitHub; `vercel.json` contém configuração de deploy. | Credenciais dos conectores externos ficam fora do repositório e exigem verificação no serviço responsável. |

## Procedimento de verificação

1. Rodar `node --test tests/unit/production-incident-manager.test.js tests/unit/production-system-workflow.test.js`.
   As fixtures são sintéticas e não fazem chamadas reais. Os casos cobrem token
   clássico de 40 caracteres, token longo com dois pontos, falha 401 por
   expiração/invalidez, 403 por permissão, erros de rede e resposta sem exposição.
2. Conferir no SHA final os jobs `Monitoramento contínuo de Production` e
   `Dependency Review`, com permissões explícitas e sem credenciais em logs ou
   artefatos. Não copiar tokens de execução para relatórios.
3. Para um GitHub App **próprio**, se vier a existir, testar a emissão real com
   `enabled` e `disabled` em ambiente controlado, validar a operação com as
   permissões mínimas e remover o cabeçalho. Instalações expiram após uma hora;
   a nova emissão deve ser feita pelo SDK/fluxo do App. O `GITHUB_TOKEN` é
   gerido pelo GitHub durante o job; em 401/403 o monitor falha sem tentar
   ampliar permissões ou inventar renovação.

Esta verificação de código e fixtures não comprova qual formato um job real
recebeu. O formato não deve ser inferido de logs nem registrado no artefato.
