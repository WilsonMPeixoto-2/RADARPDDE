# Revisão de fechamento das atualizações — RADARPDDE

**Data da revisão:** 2026-12-07T22:50:02.717206-03:00 (Brasília).
**Escopo:** somente leitura dos SHAs preparados, registros oficiais e evidências existentes. Nenhuma instalação, edição do projeto, alteração de Git/ref, merge, teste adicional ou operação institucional foi realizada nesta revisão. Arquivos auxiliares foram escritos apenas em `/tmp`.

## Parecer

O conjunto **#594 + #595 + #596 contém as atualizações preparadas e sua cobertura pertinente**. Não identifiquei omissão material que exija iniciar novo desenvolvimento. O fechamento precisa conservar a composição dos três PRs: #594 fornece o pin atualizado de setup-node; #595 fornece runtime, dependências e MCPs; #596 preserva esses arquivos e acrescenta o ambiente dos agentes.

Uma diferença nova apareceu na reconfirmação: **MSW 3.0.10 foi publicada depois da preparação**, em 07/12 às 22:17:23 de Brasília. A versão preparada é 3.0.9. As notas da 3.0.10 tratam de navegação e links `_blank` do worker de navegador; o uso localizado no RADAR é `msw/node/setupServer` em teste unitário. Engines e dependências declaradas são iguais. Não há defeito demonstrado no caminho usado. Após receber esse achado, o coordenador decidiu incluir **MSW 3.0.10 como último delta de manutenção**, usando npm 11, o teste MSW e o CI do #595. Essa atualização ainda não está nos três SHAs auditados e não herda seus resultados; o novo SHA precisa conservar suas próprias provas. Nenhuma instalação ou edição foi feita por este revisor. [Registro oficial](https://registry.npmjs.org/msw) · [release 3.0.10](https://github.com/mswjs/msw/releases/tag/v3.0.10).

Esta revisão cobre três PRs solicitados e a sobreposição dos três Dependabot. A identificação do quarto PR referido pelo usuário permanece com o coordenador; este relatório não o deduz nem amplia a autorização para integrar trabalho institucional.

## 1. SHAs e composição a preservar

| PR | HEAD revisado | Papel |
| --- | --- | --- |
| [#594](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/594) | `35d9f66bafa5978c2a1eabdc655ffcaf5cb556ba` | Setup-node 7.2.0 em 37 workflows e reconciliação de dois contratos que verificam SHA |
| [#595](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/595) | `c146b80776657c767a59be7258b0da574e5805a7` | Knip/Lighthouse/Puppeteer, Node 24.23.0, MCPs, guias e provas de compatibilidade |
| [#596](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/596) | `38c2906a51e5ba42632c7d70d34b1af54aee1e5f` | Perfil Python dos agentes, catálogo/contrato de reuso e documentação; base direta em #595 |

| Componente | #594 | #595 e #596 | Estado esperado da integração |
| --- | --- | --- | --- |
| setup-node | 7.2.0, `8fccf151…` | Ainda 7.1.0, `949feb24…` | **Conservar 7.2.0 do #594** |
| Inputs Node, `.nvmrc`, `.node-version` | Linha `24` | `24.23.0` | **Conservar 24.23.0 do #595** |
| npm aceito pelo manifesto | `^11.0.0` | `^11.0.0` | npm 11.21.3 incluído no Node 24.23.0 |
| Knip | 6.52.0 | 6.53.0 | 6.53.0 |
| Lighthouse | 13.6.0 | 13.7.0 | 13.7.0 |
| Puppeteer Core | 25.17.0 | 26.0.0 | 26.0.0 |
| Playwright MCP | 0.0.82 | 0.0.86 | 0.0.86 |
| Chrome DevTools MCP | 1.12.0 | 1.15.0 | 1.15.0 |
| Perfil analítico isolado | Ausente | Acrescentado pelo #596 | Quatro dependências diretas e lock completo |

O diff de #595 para #596 é vazio em `package.json`, `package-lock.json`, `.github`, `.mcp.json`, `.codex`, `.nvmrc` e `.node-version`. Assim, #596 não desfaz as atualizações de tooling; tampouco incorpora sozinho o setup-node do #594. As 37 edições de workflow do #594 coincidem com o alcance de #592, mas #594 inclui também os contratos estritos e o registro da reconciliação.

A inspeção dos três manifests/locks encontrou **zero divergência de versão dos 26 pacotes diretos**. O lock de #595 e #596 é idêntico, SHA-256 `08d33b2967d70f63941a7c12a38c1df25c574dacc2d956ba58c9fef43c257c4f`. Existe uma única instalação de `puppeteer-core`, versão 26.0.0; `@puppeteer/browsers` está em 3.3.1. Lighthouse 13.7 exige Puppeteer `^26.0.0`, razão concreta para atualizar o par em conjunto.

## 2. Reconfirmação oficial atual

Consultas diretas concluídas em **2026-12-08T01:48:09.423346+00:00**, por HTTPS aos registros npm/PyPI, ao índice de releases Node e às releases/refs oficiais das Actions. Nenhuma consulta retornou erro. As seis tags de Actions foram resolvidas até o commit, inclusive tags anotadas; releases de bundle do CodeQL não foram confundidas com releases da Action.

### Pacotes diretos do produto/tooling

| Pacote | Preparado | Latest oficial agora | Avaliação |
| --- | --- | --- | --- |
| `@axe-core/playwright` | 4.14.1 | 4.14.1 | Coincide com latest |
| `@eslint/js` | 10.0.1 | 10.0.1 | Coincide com latest |
| `@floating-ui/dom` | 1.8.0 | 1.8.0 | Coincide com latest |
| `@playwright/test` | 1.65.2 | 1.65.2 | Coincide com latest |
| `@supabase/supabase-js` | 2.120.0 | 2.120.0 | Coincide com latest |
| `@types/node` | 24.19.4 | 26.6.11 | Mantido na linha Node 24; 24.19.4 é a última dessa linha |
| `acorn` | 8.19.0 | 8.19.0 | Coincide com latest |
| `acorn-walk` | 8.3.5 | 8.3.5 | Coincide com latest |
| `ajv` | 8.20.0 | 8.20.0 | Coincide com latest |
| `dependency-cruiser` | 18.9.0 | 18.9.0 | Coincide com latest |
| `esbuild` | 0.28.2 | 0.28.2 | Coincide com latest |
| `eslint` | 10.16.0 | 10.16.0 | Coincide com latest |
| `eslint-plugin-no-unsanitized` | 4.1.5 | 4.1.5 | Coincide com latest |
| `eslint-plugin-playwright` | 2.12.2 | 2.12.2 | Coincide com latest |
| `exceljs` | 4.4.0 | 4.4.0 | Coincide com latest |
| `fast-check` | 4.11.0 | 4.11.0 | Coincide com latest |
| `fuse.js` | 7.5.0 | 7.5.0 | Coincide com latest |
| `knip` | 6.53.0 | 6.53.0 | Coincide com latest |
| `lighthouse` | 13.7.0 | 13.7.0 | Coincide com latest |
| `msw` | 3.0.9 | 3.0.10 | 3.0.10 publicada depois da preparação; integrador decidiu incluir como último delta, ainda fora dos SHAs auditados |
| `prettier` | 3.10.2 | 3.10.2 | Coincide com latest |
| `puppeteer-core` | 26.0.0 | 26.0.0 | Coincide com latest |
| `stylelint` | 18.2.0 | 18.2.0 | Coincide com latest |
| `stylelint-config-recommended` | 19.1.0 | 19.1.0 | Coincide com latest |
| `supabase` | 3.5.0 | 3.5.0 | Coincide com latest |
| `typescript` | 7.0.2 | 7.0.2 | Coincide com latest |

Fonte por pacote: `https://registry.npmjs.org/<pacote>/latest`, preservada no inventário [registry-review.json](registry-review.json). Para os dois pacotes com linha suportada distinta da tag global, foi consultado também o conjunto de versões estáveis daquela major.

### Runtime e escolhas intencionais

- **Node 24.23.0** continua sendo a última release da linha 24, com **npm 11.21.3** incluído. A última release estável global é Node 26.14.0. A manutenção do Node 24 respeita `engines.node: 24.x` e `devEngines.runtime.version: ^24.0.0`; não é uma omissão de patch dentro da linha adotada. Foram preparados 55 inputs de versão em 37 workflows. [Índice oficial](https://nodejs.org/dist/index.json) · [release](https://nodejs.org/pt-br/blog/release/v24.23.0).
- **npm 11.21.3** é o último da major 11. O latest global **12.2.3** passou em piloto isolado de instalação/build/auditoria/SBOM, mas o contrato canônico exige npm 11. O piloto preserva a rejeição `EBADDEVENGINES` e um teste de contrato desfavorável (14/15), sem atribuir defeito funcional ao npm 12. Não foi homologada toda a combinação de produto/CI com npm 12. Manter 11 neste fechamento é deliberado e documentado. [Registry](https://registry.npmjs.org/npm) · [notas da major](https://github.com/npm/cli/releases/tag/v12.0.0).
- **@types/node 24.19.4** é o último da linha 24. A tag 26.6.11 descreve outra major do runtime. Não deve ser promovida apenas para igualar a tag global.
- **ExcelJS 4.4.0** é o estável atual; a prerelease 4.4.1 não foi promovida. Permanecem os overrides revisados de `uuid`, `unzipper`, `glob`, brace-expansion, fast-uri, cross-spawn e minimatch. A prova de auditoria do lote registrou zero vulnerabilidades; não executei nova auditoria nesta revisão de fechamento.
- Prereleases de TypeScript/Playwright/Supabase/Fuse.js/fast-check e novas majors do Python compartilhado não fazem parte da integração preparada. O perfil usa Python 3.12, validado em 3.12.16.

### Actions externas

| Action | Última estável reconfirmada | Commit oficial | Fonte |
| --- | --- | --- | --- |
| `actions/checkout` | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` | [Release](https://github.com/actions/checkout/releases/tag/v7.0.1) |
| `actions/dependency-review-action` | v5.0.1 | `bbc44d14a204704ccc493733616cd1e93a0321ec` | [Release](https://github.com/actions/dependency-review-action/releases/tag/v5.0.1) |
| `actions/download-artifact` | v8.0.2 | `9000827ccba6bdab643e8b6fd33ac0654aef8333` | [Release](https://github.com/actions/download-artifact/releases/tag/v8.0.2) |
| `actions/setup-node` | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | [Release](https://github.com/actions/setup-node/releases/tag/v7.2.0) |
| `actions/upload-artifact` | v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | [Release](https://github.com/actions/upload-artifact/releases/tag/v7.0.2) |
| `github/codeql-action` | v4.39.5 | `915412ff23e8b7659517e607487dbeae018f2934` | [Release](https://github.com/github/codeql-action/releases/tag/v4.39.5) |

Todas são cobertas pela composição preparada. Setup-node é a única cujo pin está distribuído em um PR separado dos demais upgrades. Não resolver um conflito mantendo a versão 7.1.0 por ela aparecer em #595/#596.

### MCPs

O registry reconfirmou **@playwright/mcp 0.0.86** e **chrome-devtools-mcp 1.15.0**. `.mcp.json` e `.codex/config.toml` conservam os mesmos comandos/argumentos e os modos de sessão/isolamento. Foram preservados os flags de ausência de estatísticas/CrUX, mascaramento de headers e diretório permitido.

As sete skills oficiais foram sincronizadas do tarball Chrome 1.15.0, com 17 arquivos e licença idênticos aos originais, integridade SHA-512 e upstream `73a2583e5c78860e73e3ec23f30a75463643a307`. O guia adicional `inspect-in-devtools` não foi adotado: a atualização cobre os sete guias já roteados, não uma instalação automática de qualquer capacidade nova.

O pacote estável Playwright MCP possui Playwright interno `1.66.0-alpha-2026-11-18`; isso foi observado no protocolo e documentado. O pacote de testes do projeto continua **@playwright/test 1.65.2**. Não são o mesmo pin nem uma promoção da prerelease do runner do produto.

[Playwright MCP](https://registry.npmjs.org/@playwright%2Fmcp/latest) · [Chrome DevTools MCP](https://registry.npmjs.org/chrome-devtools-mcp/latest).

### Perfil analítico #596

PyPI reconfirmou as quatro versões escolhidas: **DuckDB 2.0.1, openpyxl 3.1.5, XlsxWriter 3.3.5 e PyMuPDF 2.2**. O lock contém 16 distribuições, todas com pins exatos e hashes. O bootstrap instala somente na venv do perfil, exige Python 3.12, `--require-hashes`, `--only-binary :all:` e verifica compatibilidade. Os 15 hashes de artefatos registrados em `local-verification.json` conferem com os bytes do SHA #596.

A cadeia de PyMuPDF 2.2 inclui Layout/PyMuPDF4LLM/ONNX/NumPy; é maior que a linha 1.x, mas foi adotada após piloto real das APIs necessárias. Não há omissão de major atual por temor genérico. Os modelos ONNX estão instalados como dependências; inferência/OCR e extração geral de tabelas não foram homologadas. A correção XlsxWriter é comprovada: 3.2.9 perdia `<r>abc</r>` na releitura, e 3.3.5 o preservou.

Fontes: [DuckDB](https://pypi.org/pypi/duckdb/json), [openpyxl](https://pypi.org/pypi/openpyxl/json), [XlsxWriter](https://pypi.org/pypi/XlsxWriter/json), [PyMuPDF](https://pypi.org/pypi/PyMuPDF/json).

## 3. Sobreposição com Dependabot

| PR automático | Mudança | Cobertura preparada | Consequência para fechamento |
| --- | --- | --- | --- |
| [#590](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/590), `29da5901…` | Puppeteer Core 25.17.0 → 26.0.0 | #595/#596 já contêm 26.0.0, lock conciliado e smoke conjunto com Lighthouse | Redundante após integrar #595; não integrar de novo a atualização isolada |
| [#591](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/591), `9be3af14…` | Lighthouse 13.6.0 → 13.7.0 | #595/#596 já contêm 13.7.0, par Puppeteer 26 e teste consumidor | Redundante após integrar #595 |
| [#592](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/592), `f281da56…` | setup-node 7.1.0 → 7.2.0 em 37 workflows | #594 aplica o mesmo alcance e reconcilia dois contratos de SHA | Usar a versão reconciliada do #594; #592 fica supersedido após essa integração |

Na consulta, os três Dependabot ainda estavam abertos. Este relatório não os fechou. A escolha de fechamento/atualização de estado pertence à integração autorizada conduzida pelo coordenador.

## 4. Cobertura já comprovada e reconfirmada

A consulta atual ao GitHub, por **SHA exato**, retornou:

| PR | SHA | Resultado dos workflows retornados | Evidência |
| --- | --- | --- | --- |
| #594 | `35d9f66b` | 30 workflows, todos `success` | [Execução representativa](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47929403393) |
| #595 | `c146b807` | 30 workflows, todos `success` | [Execução representativa](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47937249292) |
| #596 | `38c2906a` | 1 workflows, todos `success` | [Execução representativa](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47958158400) |

Um workflow verde pode conter jobs ignorados pelas condições de PR; isso não comprova execução institucional de Production. #596 tem apenas um workflow disparado para seu recorte e não herda automaticamente as 30 execuções de #595. O conteúdo adicional possui as provas locais específicas abaixo.

- **#594:** 30 workflows verdes no SHA preparado, abrangendo a troca da Action e contratos reconciliados. Seu runtime ainda era a linha 24 sem pin de patch; a atualização 24.23.0 vem do #595.
- **#595:** instalação limpa, 1.617 testes unitários e oito de integração/readiness, build local, auditoria com zero vulnerabilidades e 116 entradas de assinatura verificadas na evidência. O smoke real de navegador validou Chromium 159.0.8154.6, Playwright 1.65.2, Puppeteer 26 e Lighthouse 13.7 na mesma página, em timespan/snapshot e com o piso desktop preservado. O CI final confirma Lighthouse e demais gates. O comparativo operacional final passou nas duas variantes com seis sessões e 400 rodadas; custos são diagnóstico `report-only`, sem ganho global declarado.
- **MCPs:** `--help`, inicialização STDIO e `tools/list` passaram nas quatro entradas: 25/25/50/46 ferramentas. Contratos 2/2, validação estrutural dos guias 8/8 e comparação dos arquivos oficiais aprovadas. O smoke de protocolo ocorreu em Node 24.22.3/npm 11.19.1; o lote de Node 24.23.0 tem seus próprios contratos/gates. Não houve prova de extensão no computador do proprietário, sessão autenticada ou operação de cada ferramenta.
- **#596:** catálogo 12/12, reuso 27/27, perfil 31 controles (6 PDF, 13 Excel, 12 SQL), bootstrap e `uv pip check` repetidos pelo integrador. Os testes incluem fórmula/cache, memória oculta, cache ausente/vazio/zero, preservação do original, precisão decimal, 1.500 = 1.000 + 500, pagamento compartilhado e prevenção de multiplicação por anexos. São dados sintéticos e métodos publicáveis.

Evidências versionadas reutilizadas: `docs/audits/2026-12-07-intelligence-tooling/local-validation.json`, `remote-ci.json`, `docs/audits/2026-12-07-intelligence-tooling-refresh/mcp-validation.md`, `docs/evidence/2026-12-07-npm12-pilot/README.md` e `docs/radar-intelligence/evidence/{local-verification,agent-environment,root-environment-smoke}.json`.

## 5. Limites e verificações de composição para o integrador

A evidência sustenta a preparação individual e a ausência de divergência nos pins revisados. **Ainda não certifica o futuro commit que combinar os três PRs na main.** Na resolução de sobreposições, conservar simultaneamente o SHA setup-node 7.2.0 e o Node 24.23.0, os contratos correspondentes, os pins npm/lock, os MCPs e a preparação analítica. A validação necessária desse candidato combinado pertence à execução do coordenador; não é motivo para iniciar capacidades futuras.

Além do delta MSW 3.0.10 escolhido pelo coordenador, não há recomendação de ferramentas novas, mudança para npm 12/Node 26, novos schemas, produto documental ou dependências analíticas extras neste fechamento. O runtime compartilhado permanece intocado; ferramentas dos agentes só estão preparadas no perfil dedicado, e a instalação em outras máquinas não é inferida.

## Arquivos de apoio desta revisão

- `/tmp/radar-close-ref-inventory.json`: manifests, locks, runtime, Actions e MCPs por SHA.
- [registry-review.json](registry-review.json): reconfirmação oficial atual, com URLs e horários.
- `/tmp/radar-close-msw-release.json`: publicação e release MSW posterior ao corte.
- `/tmp/radar-close-pr-snapshot.json`: heads, bases, estados e workflows por SHA.
