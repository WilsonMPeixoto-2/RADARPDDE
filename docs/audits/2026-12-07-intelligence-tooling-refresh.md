# Atualização atual de ferramentas para RADAR e Radar Intelligence

> **Fechamento autorizado em 07/12/2026:** a [revisão final da manutenção](2026-12-07-maintenance-closure/README.md) registra a composição com o #594 já integrado e o último patch MSW 3.0.10, publicado após a preparação inicial. As provas abaixo conservam seus SHAs originais. O proprietário determinou encerrar as atualizações e a preparação já realizada; possibilidades futuras de Intelligence não constituem uma fila de desenvolvimento aprovada.

**Classe:** auditoria e checkpoint de manutenção; não cria regra funcional.
**Data:** 07/12/2026, horário de Brasília.
**Estado deste checkpoint:** implementação e provas locais concluídas; 30/30 workflows remotos aprovados no HEAD final `c146b807`; ainda não integrado em `main` nem publicado em Production. A [preparação agêntica posterior](2026-12-07-radar-intelligence-foundation.md) é uma continuação separada.
**Base:** `main@272ffbbd3db302ac608dad960bb6b63b5c8191ab`.
**Branch:** `chore/intelligence-tooling-refresh-20261207`.
**PR:** [#595](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/595), draft.
**Código consolidado deste corte:** `3e5273fb8189b3f60a3fa23828ab8fb1ba3391b8`.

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
| Lighthouse | 13.6.0 | 13.7.0 | Instalado; smoke conjunto e piso Lighthouse aprovados no CI |
| Puppeteer Core | 25.17.0 | 26.0.0 | Instalado junto ao Lighthouse; mesma página CDP comprovada no CI |
| Playwright MCP | 0.0.82 | 0.0.86 | Incorporado; configuração, protocolo e contratos aprovados |
| Chrome DevTools MCP | 1.12.0 | 1.15.0 | Incorporado; sete guias oficiais sincronizados e protocolo aprovado |
| Node, linha 24 | ambiente 24.22.3 | 24.23.0 | 55 pins em 37 workflows, `.nvmrc` e `.node-version` alinhados |
| npm, linha 11 | ambiente 11.19.1 | 11.21.3 | Incluído no Node 24.23.0; instalação limpa e readiness aprovados |
| npm, última major | contrato ^11 | 12.2.3 | Piloto isolado; não adotado implicitamente |

Os demais pacotes diretos já correspondem à tag estável atual, com a exceção
deliberada de `@types/node`: a tag global 26.6.11 descreve Node 26; a linha 24
permanece em 24.19.4. Prereleases de TypeScript, Playwright, Fuse.js, Supabase e
fast-check não foram promovidas automaticamente.

As seis Actions externas em uso também foram consultadas novamente em releases
e refs oficiais, com resolução de tags anotadas para o commit real. Checkout
7.0.1, dependency-review 5.0.1, download-artifact 8.0.2, upload-artifact 7.0.2 e
CodeQL Action 4.39.5 já estão atuais. Setup-node 7.2.0 é tratado no PR #594
independente; esta candidata ainda parte do pin 7.1.0 de `main`. O inventário
[preserva versões, SHAs e fontes](2026-12-07-intelligence-tooling/github-actions.json).
Para CodeQL, a última release de bundle foi distinguida da última Action;
`releases/latest` sozinho retornava o artefato diferente.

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
| Runtime local inicial → final | Node 24.22.3/npm 11.19.1 → Node 24.23.0/npm 11.21.3 |
| Instalação limpa da base | `npm ci` aprovado, 417 pacotes |
| Atualização das três dependências | npm aprovado; manifesto e lockfile atualizados |
| Contratos de tooling após reconciliação | 15/15 aprovados |
| Knip 6.53.0 | aprovado; três dicas de padrões redundantes, sem dependência ausente |
| `npm audit --json` | zero vulnerabilidades; [relatório](2026-12-07-intelligence-tooling/npm-audit.json) |
| `npm run build:vercel` | aprovado localmente |
| `npm run test:readiness` | aprovado integralmente nos dois runtimes; 1.617/1.617 unitários e 8/8 integrações |
| Assinaturas/proveniência na candidata | 116 entradas verificadas; zero inválidas e zero ausentes |
| MCPs, quatro perfis | inicialização + `tools/list` aprovados; 25/25 ferramentas Playwright, 50/46 Chrome |
| Guias MCP | 17 arquivos e licença idênticos ao pacote oficial 1.15.0; oito skills estruturalmente válidas |
| Contratos Node/MCP/extrator de insights | aprovados; expectativas estritas preservadas |
| Chromium local do Playwright | download recebeu HTTP 403 do ambiente; navegador não instalado |
| Navegador no CI | smoke conjunto 1/1 e piso Lighthouse desktop aprovados no SHA `3e5273fb` |
| Piloto DuckDB 2.0.1 | 17/17 verificações sintéticas; 17/17 também em caminho e diretório temporário com apóstrofo |
| Gates remotos desta candidata | resultados por SHA no [snapshot de CI](2026-12-07-intelligence-tooling/remote-ci.json); acompanhar os workflows restantes |

**Ocorrência posterior no HEAD documental `a1bf4778`:** o smoke conjunto e o
piso Lighthouse passaram novamente, mas o comparativo de volume encontrou
falha de opacidade no login do baseline, antes de qualquer gesto medido.
[Investigação, evidência desfavorável e correção delimitada do harness](2026-12-07-intelligence-tooling/baseline-startup-investigation.md).
A preparação das sessões passa a ser sequencial e diagnosticável, conservando
as seis sessões, toda a carga concorrente e a asserção de opacidade. Não usar os
sucessos parciais para declarar esse HEAD integralmente aprovado. O novo
comparativo precisa executar ambas as variantes com o mesmo harness.

A revisão automática interrompeu a primeira execução de `test:readiness`
citando `https://radar.test` e possível transmissão de credenciais/dados. A
inspeção comprovou que a chamada é interceptada pelo MSW, sem cabeçalhos de
autorização ou corpo privado; os checks Supabase citados são inspeções locais de
arquivos. O teste focal passou **5/5**, incluindo contraprova em transporte de
loopback de que requisições sem handler são bloqueadas. Só após essa prova o
readiness foi retomado, com sucesso, sem modificar ou desabilitar o isolamento.

O HTTP 403 do download local de Chromium é limitação deste ambiente. A prova
foi executada no GitHub Actions com o navegador oficial, sem reduzir o gate.

Foi acrescentado ao workflow Lighthouse um smoke sintético que reproduz as
interfaces do coletor A9: Puppeteer abre o Chromium do Playwright, Playwright
conecta por CDP e atua numa página de loopback, Puppeteer observa a mesma ação,
e Lighthouse produz timespan, snapshot e HTML. A prova não usa banco, sessão ou
dado institucional. O [run Lighthouse 47933063457](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47933063457)
passou no SHA `3e5273fb`, com Node 24.23.0, npm 11.21.3, Chromium 159.0.8154.6,
Playwright 1.65.2, Puppeteer 26.0.0 e Lighthouse 13.7.0. O smoke confirmou
`sharedPage=true`, ação observada pelos dois drivers e modos `timespan` e
`snapshot`. O baseline e o piso Lighthouse desktop também passaram. Os limites
de pontuação e métricas existentes não foram alterados.

[Resultados locais estruturados](2026-12-07-intelligence-tooling/local-validation.json),
[assinaturas resumidas e digests](2026-12-07-intelligence-tooling/npm-signatures-summary.json),
[MCPs e guias](2026-12-07-intelligence-tooling-refresh/mcp-validation.md) e
[piloto npm 12/Node 24](../evidence/2026-12-07-npm12-pilot/README.md) preservam o
alcance de cada prova. O resumo das assinaturas não contém os payloads extensos
das atestações; conserva as 116 identidades verificadas e seus digests.

## Atividades analíticas e identificação da fonte

A [nota de contexto](2026-12-07-intelligence-tooling/intelligence-context.md)
foi reconciliada após o esclarecimento do proprietário: Radar Intelligence é
a frente agêntica já documentada no próprio RADAR PDDE. A busca inicial por um
nome separado era estreita e não constitui mais uma pendência. A leitura das
pastas de continuidade encontrou métodos de PDF/Excel/SQL, rodadas, cobertura,
aprendizados e decisões de 03–04/12 posteriores aos checkpoints de novembro.
O [levantamento e a preparação seguinte](2026-12-07-radar-intelligence-foundation.md)
partem dessas atividades reais. As instalações e os arquivos privados de outras
contas continuam sujeitos à verificação de ambiente; não se presume acesso.

O novo Playwright MCP evita sobrescrever downloads homônimos; isso ajuda a
coleta, mas não equivale a versionamento documental. Identidade da origem,
versão, data de corte e hash de conteúdo continuam necessários. Ferramentas
analíticas novas são avaliadas isoladamente, com dados sintéticos, antes de
serem propostas para o ambiente efetivo.

### Piloto novo para consultas cruzadas e versões documentais

[Pacote reproduzível DuckDB](2026-12-07-intelligence-tooling/analytics-pilot/README.md),
[pesquisa de oportunidades](2026-12-07-intelligence-tooling/analytics-pilot/opportunities.md)
e [prova estruturada](2026-12-07-intelligence-tooling/analytics-pilot/results/proof.json).

DuckDB **2.0.1** foi instalado em venv isolado com Python 3.12.16, wheel do PyPI
fixado por SHA-256 e `pip check` aprovado. A amostra artificial cruza escolas,
despesas, Pendências e revisões documentais com CTEs, joins e `ROW_NUMBER`.
Agrega as relações por despesa antes do cruzamento, evitando multiplicar o
valor monetário por quantidade de Pendências ou versões. O total decimal exato
é `100000159.53`, conferido contra referência explícita.

A prova preserva IDs como `0001`, sinaliza escola órfã, mantém tipos e resultados
entre CSV e Parquet, escolhe a última versão por identidade e distingue nova
revisão de cópia com os mesmos bytes. O manifesto registra origem, identidade,
versão e SHA-256 calculado sobre o conteúdo. Os dados e documentos são
inteiramente sintéticos, adequados ao registro público.

A revisão independente identificou e motivou duas correções de
reprodutibilidade: calcular o hash da consulta sobre o SQL efetivamente salvo,
e escapar apóstrofos nos caminhos usados nos literais SQL de arquivos. Os
resultados finais e a verificação do caminho especial ficam junto ao piloto.
Isso não certifica uma integração Graph nem o ambiente real de Intelligence.

| Ferramenta pesquisada agora | Versão estável | Decisão |
|---|---:|---|
| DuckDB | 2.0.1 | Instalado e provado no piloto mínimo isolado |
| PyArrow | 26.0.1 | Candidato quando houver necessidade concreta de intercâmbio Arrow ou esquemas entre ferramentas |
| Polars | 2.2.0 | Candidato para gargalo medido de transformação ou memória |
| SQLGlot | 30.38.0 | Candidato para inspeção de AST ou tradução explícita de dialetos |

Somente DuckDB foi acrescentado ao venv. Os três motores/complementos restantes
não foram instalados. Python 3.10 não atende aos requisitos atuais de DuckDB,
Polars e PyArrow; a identificação do runtime real continua necessária.

A documentação primária do Microsoft Graph confirmou dois cuidados concretos:
`file.hashes.sha256Hash` não é suportado, portanto o hash proposto deve vir dos
bytes lidos; a versão corrente usa a rota de conteúdo corrente, enquanto a
rota de versão serve ao histórico. IDs, versão, `eTag`/`cTag` e retenção têm
papéis distintos. As fontes e os casos ainda não executados estão no relatório
do piloto. Não houve benchmark grande, extração PDF nem acesso institucional.

### Atualizações da camada Python de planilhas e documentos

Além das instalações novas propostas, foram consultados os metadados locais de
sete bibliotecas do runtime disponível e as releases estáveis atuais do PyPI.
Esse ambiente é o do assistente; não foi identificado como a stack real do
Radar Intelligence. O [inventário com fontes, datas e requisitos](2026-12-07-intelligence-tooling/python-document-inventory.json)
preserva essa distinção e informa que não houve instalação nem teste de
resolução desses upgrades.

| Biblioteca | Disponível localmente | Estável atual verificada | Decisão desta investigação |
|---|---:|---:|---|
| pandas | 2.2.3 | 3.1.2 | Migração major a homologar sobre consultas representativas |
| openpyxl | 3.1.5 | 3.1.5 | Já atual |
| python-docx | 1.2.0 | 1.2.0 | Já atual |
| pypdf | 6.21.4 | 7.3.0 | Candidato para fluxo ativo de leitura/reescrita PDF |
| PyMuPDF | 1.26.6 | 2.2 | Migração major com alteração da cadeia de layout |
| pdfplumber | 0.11.9 | 0.11.11 | Atualizar junto à cadeia de versões exigida, após prova documental |
| XlsxWriter | 3.2.9 | 3.3.5 | Candidato para geração XLSX e validação no leitor efetivo |

Há incompatibilidades concretas a considerar: pandas 3 muda Copy-on-Write,
inferência de strings e resolução temporal; pdfplumber 0.11.11 fixa
`pdfminer.six==20260107` e exige `pypdfium2>=5.15.2`, ambos acima das versões
locais. Seu requisito `Pillow>=13` implica piso efetivo Python 3.11 na cadeia
consultada, apesar de o wrapper declarar 3.8. PyMuPDF 2 acrescenta layout e ONNX
por padrão. Pypdf 7 altera APIs e geração de identificadores; hashes de
proveniência devem identificar os bytes originais, sem pressupor que duas
reescritas produzam o mesmo PDF binário. Essas condições foram registradas para
evitar upgrades isolados incoerentes; nenhuma foi tratada como migração já
concluída. As notas oficiais e os mínimos declarados estão no inventário.

## Relação com os lotes anteriores

O #593 já integra a correção Glob/ExcelJS em `272ffbbd`. Não repetir essa
remediação. O #594 é a candidata independente de setup-node 7.2.0 e contratos
de SHA. Foram confirmados **30/30 workflows aprovados** no HEAD
`35d9f66bafa5978c2a1eabdc655ffcaf5cb556ba`, incluindo pré-production. Esse
resultado pertence ao #594; não é reutilizado como homologação do #595.

As três falhas históricas de startup de Actions no merge #593 mostraram na UI
do GitHub erro interno inesperado, antes da criação de jobs. Não foi encontrada
mensagem de YAML, pacote, cobrança ou quota. A divergência de migrations do
Preview Supabase é ocorrência separada e não foi alterada por esta manutenção.

## Próximos atos e limites

1. Identificar a localização do ambiente e dos artefatos recentes de Radar
   Intelligence para confrontar o piloto com uma consulta representativa real.
2. Acompanhar os gates restantes do SHA consolidado, sem repetir checks
   favoráveis por ritual; preservar o SHA associado a cada resultado.
3. Conservar npm 12 como piloto; a atualização adotada usa Node 24.23.0 e npm
   11.21.3. A troca de major exige reconciliação própria, sem `--force`.
4. Persistir relatório, código, dados sintéticos e provas no mesmo PR; os commits
   documentais posteriores não alteram retrospectivamente o SHA homologado.
5. Manter explícito o estado de integração. Não declarar instalação na máquina
   pessoal, publicação em Production ou acesso a sessão autenticada sem prova.

## Fontes primárias

- [Knip 6.53.0](https://github.com/webpro-nl/knip/releases/tag/knip%406.53.0).
- [Lighthouse 13.7.0](https://github.com/GoogleChrome/lighthouse/releases/tag/v13.7.0) e [manifesto](https://github.com/GoogleChrome/lighthouse/blob/v13.7.0/package.json).
- [Puppeteer Core 26.0.0](https://github.com/puppeteer/puppeteer/releases/tag/puppeteer-core-v26.0.0).
- [Playwright MCP 0.0.86](https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.86).
- [Chrome DevTools MCP 1.15.0](https://github.com/ChromeDevTools/chrome-devtools-mcp/releases/tag/chrome-devtools-mcp-v1.15.0).
- [Node 24.23.0](https://github.com/nodejs/node/releases/tag/v24.23.0).
- [npm 12.2.3](https://github.com/npm/cli/releases/tag/v12.2.3) e [mudanças da major 12](https://github.com/npm/cli/releases/tag/v12.0.0).
