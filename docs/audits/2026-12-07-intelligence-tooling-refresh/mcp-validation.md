# Atualização dos MCPs e guias de diagnóstico — 07/12/2026

**Classe:** evidência datada da manutenção de tooling; não altera regra funcional.
**Base:** `main@272ffbbd3db302ac608dad960bb6b63b5c8191ab`.
**Escopo:** configuração portátil dos quatro servidores, guias oficiais e
adaptação de compatibilidade. Nenhuma dependência do bundle da aplicação mudou
neste lote.

## Versões verificadas no registro e no upstream

| Pacote | Antes | Candidato | Fonte primária |
|---|---|---|---|
| Playwright MCP | 0.0.82 | 0.0.86 | [Release](https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.86) |
| Chrome DevTools MCP | 1.12.0 | 1.15.0 | [Release](https://github.com/ChromeDevTools/chrome-devtools-mcp/releases/tag/chrome-devtools-mcp-v1.15.0) |

O Playwright MCP corrige sobrescrita de downloads homônimos, preserva nomes de
tabelas nos snapshots e permite retomar grupos de abas. Essas capacidades ajudam
na coleta e inspeção documental; não substituem um registro de origem, versão e
hash. O pacote estável 0.0.86 declara Playwright interno
`1.66.0-alpha-2026-11-18`, versão que o servidor identifica no protocolo. O
`@playwright/test` do projeto permanece independente.

O Chrome DevTools 1.15.0 corrige erros de conexão, tratamento de alvos e
diagnóstico de console/rede; a CLI passa a sinalizar erro quando uma ferramenta
responde `isError`. Os argumentos do RADAR foram preservados, incluindo
isolamento, ausência de envio de estatísticas/CrUX, mascaramento de headers e
diretório permitido.

## Provas executadas

Ambiente: Node **24.22.3**, npm **11.19.1**, executor Linux. Os comandos `npx -y
@playwright/mcp@0.0.86 --help` e `npx -y chrome-devtools-mcp@1.15.0 --help`
terminaram com código zero. O aviso npm sobre a variável de ambiente
`http-proxy` não impediu esses comandos; não foi tratado como falha do produto.

O [smoke de protocolo](catalogue_smoke.mjs) iniciou exatamente as quatro entradas
de `.mcp.json`, negociou MCP por STDIO e consultou `tools/list`:

| Servidor | Inicialização | Ferramentas | Escopo confirmado |
|---|---|---:|---|
| `playwright` | aprovada | 25 | catálogo básico |
| `playwright-session` | aprovada | 25 | catálogo do modo extensão |
| `chrome-devtools` | aprovada | 50 | memória e PWA expostos |
| `chrome-devtools-session` | aprovada | 46 | memória exposta; PWA ausente |

`set_logpoints` está disponível em ambos os modos Chrome; as ferramentas de
mock de rede permanecem ausentes porque `categoryNetworkMocks` não foi ativada.
O enum `list_network_requests.resourceTypes` confirma `image` e `font` em
minúsculas. As configurações JSON/TOML foram comparadas: comandos e argumentos
coincidem, e somente os pins dos pacotes mudaram em relação à base.

- Contratos existentes `tests/unit/agent-mcp-config.test.js`: **2/2 aprovados**.
- Validação estrutural das sete skills oficiais e do adaptador: **8/8 aprovadas**.
- Comparação dos sete diretórios com o tarball npm: **17 arquivos idênticos byte
  a byte**, além da licença idêntica.
- SHA-512 do tarball conferido contra `dist.integrity`; tag oficial resolvida
  para `73a2583e5c78860e73e3ec23f30a75463643a307`.

O [registro estruturado](mcp-catalogue-smoke.json) conserva os catálogos completos,
metadados de inicialização, hashes dos arquivos oficiais e resultados.
O guia novo `inspect-in-devtools` do pacote não foi adotado; os sete guias já
roteados foram sincronizados, incluindo três referências novas da CLI.

Para repetir apenas a prova de protocolo, a partir da raiz:

```bash
node docs/audits/2026-12-07-intelligence-tooling-refresh/catalogue_smoke.mjs
```

O resultado da repetição vai para `artifacts/tooling/mcp-catalogue-smoke.json`,
fora do versionamento. O script não chama ferramentas de navegação.

## Alcance e próximo ato

Esta prova confirma instalação/execução dos pacotes, aceitação da configuração,
negociação do protocolo e exposição de ferramentas. **Não abriu navegador,
não conectou sessão autenticada e não acessou Production, documentos ou
credenciais institucionais.** Não certifica download real, extensão atualizada
na máquina do proprietário, execução de cada ferramenta nem jornada humana.

A configuração pode ser integrada ao lote de manutenção após revisão. O uso
da sessão pessoal exige a extensão correspondente e a conexão no computador
do navegador, conforme o [runbook](../../runbooks/AGENT_BROWSER_MCP.md).
