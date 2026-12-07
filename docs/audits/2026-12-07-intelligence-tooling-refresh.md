# Atualização atual de ferramentas para RADAR e Radar Intelligence

**Classe:** auditoria e checkpoint de manutenção; não cria regra funcional.
**Data:** 07/12/2026, horário de Brasília.
**Estado deste checkpoint:** implementação e validação em andamento; não integrado nem publicado.
**Base:** `main@272ffbbd3db302ac608dad960bb6b63b5c8191ab`.
**Branch:** `chore/intelligence-tooling-refresh-20261207`.

## Origem e escopo vigente

O proprietário pediu verificar as versões disponíveis agora, sem depender apenas
de PRs antigos, corrigir incompatibilidades proativamente e considerar
principalmente as atividades recentes do Radar Intelligence: análise de dados,
versionamento documental, consultas e cruzamentos complexos. Em seguida pediu:
“salve tudo no remoto do github”.

Esta orientação amplia a investigação de tooling da manutenção anterior. O
trabalho inclui dependências, ferramentas dos agentes e avaliação de capacidades
analíticas úteis. Não equivale a criar uma nova interface documental ou a executar
operações institucionais. Os contratos D024/D025 e ADR-057 continuam relevantes
para distinguir ferramenta do agente, função do produto e escrita no banco.

## Consulta nova às fontes

O [inventário do registro npm](2026-12-07-intelligence-tooling/npm-registry.json)
registra a consulta feita em 07/12, com as versões declaradas antes da alteração,
tags e engines retornados pelo registro. Foram consultados os 26 pacotes diretos,
os dois MCPs, Node e npm. As notas de release foram confrontadas com os
manifestos oficiais. Uma página indexada de Knip estava atrasada; a decisão usa
o registro e a release oficial.

| Componente | Base | Estável atual verificada | Decisão / estado |
|---|---:|---:|---|
| Knip | 6.52.0 | 6.53.0 | Instalado na candidata; diagnóstico executado |
| Lighthouse | 13.6.0 | 13.7.0 | Instalado; validação de navegador pendente |
| Puppeteer Core | 25.17.0 | 26.0.0 | Instalado junto ao Lighthouse; validação de navegador pendente |
| Playwright MCP | 0.0.82 | 0.0.86 | Atualização e guias em frente auxiliar isolada |
| Chrome DevTools MCP | 1.12.0 | 1.15.0 | Atualização e guias em frente auxiliar isolada |
| Node, linha 24 | ambiente 24.22.3 | 24.23.0 | Release e npm embutido em verificação; contrato permanece Node 24 |
| npm, linha 11 | ambiente 11.19.1 | 11.21.3 | Acompanha Node 24.23.0; adoção em avaliação |
| npm, última major | contrato ^11 | 12.2.3 | Piloto isolado; não adotado implicitamente |

Os demais pacotes diretos já correspondem à tag estável atual, com a exceção
deliberada de `@types/node`: a tag global 26.6.11 descreve Node 26; a linha 24
permanece em 24.19.4. Prereleases de TypeScript, Playwright, Fuse.js, Supabase e
fast-check não foram promovidas automaticamente.

### Coerência e correções

O manifesto oficial de Lighthouse 13.7.0 depende de Puppeteer Core `^26.0.0`.
Atualizá-los juntos evita conservar duas majors de driver. Node 24 atende aos
requisitos de ambas as bibliotecas. O consumidor direto do RADAR usa lançamento,
conexão CDP, páginas e `startFlow`; as alterações de clique/teclado da major 26
não aparecem nesse caminho, mas a análise estática não substitui o smoke real.

O lockfile foi gerado pelo npm 11.19.1 real, a partir da base íntegra, sem edição
manual. A instalação removeu dependências transitivas que deixaram de ser
exigidas pelo Lighthouse. Os overrides de segurança limitados ao ExcelJS foram
preservados.

Dois contratos falharam após a atualização inicial: versão exata antiga de Knip
e inventário documental ainda em Lighthouse 13.6.0. As expectativas exatas e o
inventário foram reconciliados com as versões escolhidas; nenhuma asserção foi
removida, nenhum piso de qualidade foi reduzido.

## Evidências já obtidas

| Verificação | Resultado deste checkpoint |
|---|---|
| Runtime local | Node 24.22.3 / npm 11.19.1 |
| Instalação limpa da base | `npm ci` aprovado, 417 pacotes |
| Atualização das três dependências | npm aprovado; manifesto e lockfile atualizados |
| Contratos de tooling após reconciliação | 15/15 aprovados |
| Knip 6.53.0 | aprovado; três dicas de padrões redundantes, sem dependência ausente |
| `npm audit --json` | zero vulnerabilidades; [relatório](2026-12-07-intelligence-tooling/npm-audit.json) |
| `npm run build:vercel` | aprovado localmente |
| `npm run test:readiness` | iniciado; não aprovado neste checkpoint, execução interrompida pela revisão automática |
| Chromium local do Playwright | download recebeu HTTP 403 do ambiente; navegador não instalado |
| Gates remotos desta candidata | ainda não executados |

A revisão automática interrompeu `test:readiness` citando o destino de teste
`https://radar.test` e possível transmissão de credenciais/dados. Próximo ato:
inspecionar os mocks e destinos dos testes, demonstrar o isolamento ou corrigir
um acesso externo real antes de repetir. O bloqueio não foi contornado.

O HTTP 403 do download de Chromium é limitação deste ambiente. Não é evidência
de incompatibilidade entre Puppeteer e Lighthouse. A prova pendente deve usar
um ambiente que consiga instalar o navegador oficial; não reduzir o gate.

## Relação com os lotes anteriores

O #593 já integra a correção Glob/ExcelJS em `272ffbbd`. Não repetir essa
remediação. O #594 é a candidata independente de setup-node 7.2.0 e contratos
de SHA; seu estado deve ser consultado no GitHub. Nesta rodada foram confirmados
checks principais favoráveis, mas o acompanhamento integral ainda estava em
curso. Não reutilizar sucesso de outro HEAD como homologação desta candidata.

As três falhas históricas de startup de Actions no merge #593 mostraram na UI
do GitHub erro interno inesperado, antes da criação de jobs. Não foi encontrada
mensagem de YAML, pacote, cobrança ou quota. A divergência de migrations do
Preview Supabase é ocorrência separada e não foi alterada por esta manutenção.

## Próximos atos e limites

1. Concluir o levantamento das atividades recentes de Radar Intelligence e
   registrar as fontes concretas antes de escolher novos pacotes analíticos.
2. Incorporar a atualização dos MCPs com guias oficiais, configuração equivalente
   nos dois clientes e validação do protocolo.
3. Decidir Node 24.23.0/npm 11.21.3 com provas; conservar npm 12 como piloto até
   reconciliar conscientemente contrato e CI.
4. Resolver ou demonstrar o isolamento dos testes sinalizados pela revisão
   automática; executar os gates proporcionais, incluindo Chromium/Lighthouse.
5. Registrar no mesmo documento o SHA final, resultados favoráveis e
   desfavoráveis, PR e estado de integração. Não declarar instalação na máquina
   pessoal, publicação em Production ou acesso a sessão autenticada sem prova.

## Fontes primárias

- [Knip 6.53.0](https://github.com/webpro-nl/knip/releases/tag/knip%406.53.0).
- [Lighthouse 13.7.0](https://github.com/GoogleChrome/lighthouse/releases/tag/v13.7.0) e [manifesto](https://github.com/GoogleChrome/lighthouse/blob/v13.7.0/package.json).
- [Puppeteer Core 26.0.0](https://github.com/puppeteer/puppeteer/releases/tag/puppeteer-core-v26.0.0).
- [Playwright MCP 0.0.86](https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.86).
- [Chrome DevTools MCP 1.15.0](https://github.com/ChromeDevTools/chrome-devtools-mcp/releases/tag/chrome-devtools-mcp-v1.15.0).
- [Node 24.23.0](https://github.com/nodejs/node/releases/tag/v24.23.0).
- [npm 12.2.3](https://github.com/npm/cli/releases/tag/v12.2.3) e [mudanças da major 12](https://github.com/npm/cli/releases/tag/v12.0.0).
