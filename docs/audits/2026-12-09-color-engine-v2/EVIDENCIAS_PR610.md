# Evidências do PR #610 · Aparência V4

**Referência histórica de 11/12/2026, horário de Brasília.** Publicação concluída. Homologação integral da candidata reprovada. Use o [método de seleção por impacto](../../reference/TEST_GOVERNANCE.md#51-reaproveitamento-por-impacto) para decidir o que continua válido. Uma entrega posterior pode ter substituído esta versão.

| Marco | Referência verificável |
| --- | --- |
| Produção anterior, após reversão | [`7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c`](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c) |
| Candidata do [#610](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/610) | [`89f231ab1b2a0788ba90ae7a7a47f4a727298636`](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/89f231ab1b2a0788ba90ae7a7a47f4a727298636) |
| Integração por squash na main às 22h54 | [`2e8ba29086fa6478f05ea559dcefbfc362991c80`](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/2e8ba29086fa6478f05ea559dcefbfc362991c80) |
| Promoção às 22h56 | `dpl_CBNUJWDcysPpNcn1paxFKuuCVuku` · [confirmação](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/610#issuecomment-7641813809) |
| Domínio | [Manifesto ao vivo](https://radarpdde-fix.vercel.app/radar-build-manifest.json) · compare o SHA antes de atribuir a versão ao site atual |

## O que aproveitar primeiro

| Pergunta | Prova disponível | Limite |
| --- | --- | --- |
| O que foi publicado? | Manifesto com o SHA da main, cinco flags preservadas, 12 arquivos idênticos ao build comparado, demonstração ausente (404). O [monitor de produção](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827411/job/150442432311) identificou o mesmo SHA e 60 recursos. A consulta anônima protegida retornou 401. | Nova publicação exige conferir o destino de novo. Um deployment pronto pode ainda não servir o domínio após uma reversão. |
| O botão aparece? | Em produção, sessão já autenticada do Controlador, painel aberto pelo botão Aparência. Seis tons principais, controle de temperatura, Orquídea + Integrada. | Sem novo login, edição de dados ou alteração deliberada de preferências nessa sessão. |
| A preferência funciona? | [Candidata em Chromium](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/610#issuecomment-7641332904), 21 testes unitários focais. Preview local com 12 aprovações e duas exclusões móveis previstas para geometria e arraste de desktop. Cinco percursos com sessão/API simuladas, troca, recarga, restauração, Escape e zero erros de página. | Controlador 1440×900, Gestão SME 390×844, Assistente 360×800, Inventário 768×1024 e Administração técnica 1366×768. Simulação não certifica Auth/RLS. |
| As verificações gerais já rodaram? | [Prontidão do PR](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460417/job/150431843630) e [prontidão da main](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827498/job/150442433060) confirmaram, cada uma, 1.669 unitários e 8 integrações. [Validação na main](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827404/job/150442432585) registrou 149 testes de domínio e 8 integrações. | As 8 integrações se repetem. Não somar totais de conjuntos sobrepostos. O passo de auditoria pulado no validate foi coberto pela prontidão completa. |
| O navegador e o banco foram exercitados? | [Desktop](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460364/job/150431132229) e [desktop de pré-produção](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460417/job/150431843663) tiveram, cada um, 304 aprovações e 101 pulos. [Perfis e larguras](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460278/job/150431037190) com 15 + 15 + 4. [Pilha descartável](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460417/job/150431843350) com 1.162 asserções SQL e 19 + 5 jornadas. [Restauração](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460417/job/150431843591) aprovada. | As 101 exclusões não passaram. O ensaio de restauração usou banco descartável. Não extrapolar para dados institucionais. |
| O que rodou depois da integração? | [18 regressões visuais](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827528/job/150442433130), [6 testes do contrato público](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827445/job/150442432992) e [1.162 asserções SQL em 51 arquivos](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827498/job/150442432835). | O job do contrato público terminou antes da promoção. Para o SHA servido, use a confirmação do monitor e o manifesto observado após a promoção. |

## Diagnósticos que já foram resolvidos

- **Inicialização.** A instalação após autorização é inserida por `scripts/build-vercel.mjs`. Olhar apenas o `app.js` de origem pode sugerir que o botão inexiste. Inspecione o artefato correto. O modo local comum não carrega a mesma composição do build de produção. O painel usa `radar_pdde_appearance_v4` em produção, `radar_pdde_appearance_v2_preview` na prévia e `radar_pdde_theme` para o tema. Não são registros institucionais.
- **Persistência.** A variável técnica `config` colidia com o nome inspecionado pelo auditor. A [correção](https://github.com/WilsonMPeixoto-2/RADARPDDE/commit/1648079c446c9a5b78054777e0218ad08f781c76) usa `runtimeConfig`. A [regressão](../../../tests/unit/audit-functional-persistence-contract.test.js) preserva o controle positivo institucional. Não ignorar novos apontamentos por analogia.
- **Legibilidade e medição.** O fundo da janela passou de alfa 204/255 e 240/255 nos dois casos medidos para 255/255 nos modos claro e escuro. Para comparar composições, aguarde as transições e confira a camada efetivamente pintada, inclusive gradientes no desktop e a área de conteúdo no compacto. [Histórico do instrumento](COMPOSICAO_V4.md).

## Referência de dependências e testes focais

O [job de dependências](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827460/job/150442432711) registrou 385 pacotes adicionados e 386 auditados pelo npm. As etapas de política de alertas, assinaturas, proveniência, inventário e geração do SBOM concluíram. O upload falhou. Isso não informa quantos pacotes estavam desatualizados nem garante ausência de vulnerabilidades atuais.

- Contrato do repositório na data de corte, Node 24.x e npm 11.x. O [validate](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/2e8ba29086fa6478f05ea559dcefbfc362991c80/.github/workflows/validate.yml) fixava Node 24.23.0 com cache npm ligado ao lockfile. O ambiente focal separado usou Node 24.24.0, npm 11.21.3 e Chromium do pacote auxiliar `@sparticuz/chromium` 141.0.0. Esse pacote auxiliar não é uma dependência do RADAR.
- Versões do [lockfile](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/2e8ba29086fa6478f05ea559dcefbfc362991c80/package-lock.json) nessa revisão, Playwright Test 1.65.2, esbuild 0.28.2, Lighthouse 13.7.0, Supabase JS 2.120.0, CLI Supabase 3.5.0, TypeScript 7.0.2 e ExcelJS 4.4.0. SHA-256 de `package-lock.json` igual a `27d019be58d6eed4f5bc23221e68c3523c1eb32806c7467864fd7d3623febf20`.
- Para leitura e comparação Git, dispense instalação. Para testes, confira a versão do runtime e os pacotes necessários já instalados. Quando precisar reconstruir o ambiente, use o lockfile vigente com `npm ci --prefer-offline` e o cache local disponível. Preserve a instalação limpa exigida pela CI. O cache npm não inclui navegadores ou imagens Docker. Revalide alertas sujeitos ao tempo ao atualizar dependências.

Escolha **só a linha pertinente** ao risco. Os comandos abaixo usam os projetos oficiais do checkout. A execução focal histórica de Preview usou configuração local de Chromium em dois tamanhos, sem WebKit.

```sh
# Cálculo de paleta e temperatura
node --test tests/unit/radar-color-v2.test.js
# Camadas e estabilidade da composição
node --test tests/unit/radar-color-v2-layer.test.js tests/unit/radar-color-stable-layer.test.js
# Build, permissão de instalação e isolamento da prévia
node --test tests/unit/radar-appearance-production.test.js tests/unit/radar-color-v2-preview-policy.test.js
# Detecção da configuração institucional, se a fronteira mudar
node --test tests/unit/audit-functional-persistence-contract.test.js
# Painel pelo frontend. Acrescente mobile-webkit quando pertinente
npm run test:e2e -- tests/e2e/radar-color-v2-preview.spec.js --project=desktop-chromium --project=mobile-chromium
# Somente para verificar uma publicação, com o SHA de destino previamente identificado
node scripts/check-production-system.mjs --base-url https://radarpdde-fix.vercel.app --expected-commit "${SHA_PUBLICADO:?informe o SHA completo esperado}"
```

## Execuções do GitHub Actions

[Fechamento da candidata](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/610#issuecomment-7641676959). No PR, 5 de 22 fluxos passaram. No push da main, 3 de 11 passaram. As colunas separam os eventos associados aos SHAs acima. O checkout de um PR pode usar o merge sintético. Os links apontam para os runs originais e a tabela preserva a classificação observada antes de eventual reexecução ou expiração dos logs.

- **Cota** indica que só o armazenamento de artefatos registrou falha naquele fluxo, em 13 casos do PR e 7 do push. Em Validar RADAR e Supabase readiness houve etapas puladas depois da falha, inclusive auditoria ou cenários de concorrência. Procurar primeiro cobertura em outro job equivalente. Se um relatório ou cenário necessário faltar, o resultado permanece parcial.
- **Lighthouse** mediu 74, 67 e 63 no PR, abaixo do piso de 75. No [push](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827526/job/150442432723), atingiu 77 e passou no piso. O upload falhou. Esse resultado posterior não elimina o anterior e não mede a experiência autenticada em produção.
- **CodeQL** não obteve conclusão válida. O [job JavaScript da main](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827551/job/150442432984) registrou falta de acesso da integração. Verificar permissões do workflow e disponibilidade do serviço antes de repetir. Não substituir análise de segurança por sucesso de outros testes.
- **Carga** com seis sessões atingiu 900 s em `setDelivery` na referência histórica `d9bf67f7` e na candidata. Faltou relatório para comparar. Não atribuir causalidade ou declarar desempenho homologado. A homologação agregada também reprovou por Lighthouse e armazenamento.

| Fluxo | PR em `89f231ab` | Push de `2e8ba290` |
| --- | --- | --- |
| Ciclos funcionais reais com Supabase | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460332) | — |
| CodeQL | [Falhou · permissão](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460381) | [Falhou · análise CodeQL](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827551) |
| Compatibilidade controlada Ubuntu 24.04 x 26.04 | [Passou](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460369) | — |
| Confiabilidade funcional com Supabase real | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460480) | — |
| Contratos-fonte do Excel SME | [Passou](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460353) | — |
| Estabilidade de posição do Prontuário | [Passou](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460343) | — |
| Gate remoto de perfis e viewports | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460278) | — |
| Hardening específico de sincronização operacional | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460458) | — |
| Homologação do Excel SME | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460498) | — |
| Homologação integral pré-production | [Falhou · piso, cota e gate](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460417) | — |
| Homologar Production Supabase | — | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827445) |
| Identificação de Despesa a identificar | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460336) | — |
| Lighthouse CI | [Falhou · piso e cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460341) | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827526) |
| Monitoramento contínuo de Production | — | [Passou](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827411) |
| Nomenclatura Painel | [Passou](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460363) | — |
| Regressão visual desktop | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460275) | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827528) |
| Regressões específicas do help desk | [Passou](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460290) | [Passou](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827568) |
| Retificação auditável direcionada | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460399) | — |
| Saúde das dependências | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460379) | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827460) |
| Smoke de Production do Excel SME | — | [Passou](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827455) |
| Supabase readiness | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460322) | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827498) |
| Testes E2E Playwright | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460364) | — |
| Uso real operacional com volume semelhante a Production | [Falhou · tempo e comparação](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460378) | — |
| Validar RADAR PDDE | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460372) | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827404) |
| Validar snapshot canônico do RADAR | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48912460366) | [Falhou · cota](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48915827479) |

## Comparação sem reinstalar dependências

As consultas Git abaixo separam o conteúdo versionado do resultado compilado. Revise o diff completo, inclusive consumidores e arquivos novos. A lista de 26 entradas é um recorte útil, sem garantia de cobertura transitiva. O mesmo blob foi confirmado no GitHub para os dois SHAs em cada arquivo listado. Para um checkout futuro, use `git rev-parse HEAD:caminho` ou a comparação integral abaixo. Para arquivos locais ainda não commitados, consulte também `git status --short`.

```sh
git diff --name-status --no-renames 2e8ba29086fa6478f05ea559dcefbfc362991c80 HEAD
```

Para verificar de uma vez as 26 entradas contra o commit atual, execute na raiz do checkout com o arquivo deste registro disponível. A saída lista apenas diferenças ou ausências e informa quantas entradas foram lidas. Isso ajuda a localizar mudanças mesmo sem o histórico completo.

```sh
node --input-type=module - <<'JS'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const doc = readFileSync('docs/audits/2026-12-09-color-engine-v2/EVIDENCIAS_PR610.md', 'utf8')
const entradas = [...doc.matchAll(/^([a-f0-9]{40})  (\S+)$/gm)]
if (entradas.length !== 26) throw Error('Verifique o formato da referência do PR 610')
const arvore = execFileSync('git', ['ls-tree', '-r', 'HEAD', '--', ...entradas.map(e => e[2])], { encoding: 'utf8' })
const atual = new Map([...arvore.matchAll(/^\d+ blob ([a-f0-9]{40})\t(.+)$/gm)].map(m => [m[2], m[1]]))
const diferencas = entradas.filter(([, id, caminho]) => atual.get(caminho) !== id)
for (const [, , caminho] of diferencas) console.log(atual.has(caminho) ? 'Alterado' : 'Ausente', caminho)
console.log(entradas.length, 'entradas verificadas,', diferencas.length, 'diferenças')
JS
```

<details>
<summary>26 entradas do repositório com identificador Git de conteúdo</summary>

```text
d7ded85f3c40a92eea3356400ae4e7bbdd9ff172  package.json
f7267ee7f3c7858e985eed94d14a2f0a4cb7ed11  package-lock.json
13c5b2c075a3b8bdba3eb89930b92a0dacc8aec1  playwright.config.js
8853988c43be214467f8f0e1e9245165d62cde6a  vercel.json
46a624f99386c5c2b6656c50b8f7e2bcbd97f045  .github/workflows/validate.yml
bf14ae7e7edf117138e63e8efc67e8089a488019  .github/workflows/preproduction-full-validation.yml
3f89dfc6dd86a20b861e56556f9ec5339d6c6bff  scripts/ci/classify-pr-impact.mjs
6fe7c3bee9ee22d96da418d8c55f8ba1c159cca5  scripts/build-vercel.mjs
e1acaa0849d7d289de5454a4088fe65924adbad0  scripts/audit-functional-persistence.js
0ce5cf64b54bea58fa42f2c3e59dab01a0cdd8fd  app.js
2881d6df60c5f54a8d9125aa721e598e6cb655e6  index.html
a0db882a48d56e8586be8b8a9aa08981bd8ecd75  src/integration/auth-gate.js
d643ac6ad50a1665e68e0e88cc784397c60554a3  src/domain/radar-color-v2.js
accb5d995cbd15c0948583e12c944e651460317f  src/domain/radar-color-v4-composition.js
1626bb6cb58b265d4a3593bb33a9d0c6cf810965  src/integration/radar-color-v2-layer.js
f295762d2eda963e1ee4a327d7b7679767c83b3f  src/integration/radar-color-v2-panel.js
07a7f2e72f1308c563ca5c189c03061989c9f8ac  src/integration/radar-color-v3-stable.js
560ffbfa593d98b45df5289c6cd866492ee3406a  src/styles/radar-color-v2-panel.css
aac3ed57eaca539aeb19dd4aa5562ab8bd94d42c  tests/unit/radar-appearance-production.test.js
1edc5bc04484ab7157fd7c31e65925f37893d5cf  tests/unit/radar-color-v2.test.js
35fc75f9feec5d446dcb6a6798042f1df6127641  tests/unit/radar-color-v2-layer.test.js
c9bc4ccae2874ab266080579b6581ff5d1f299e0  tests/unit/radar-color-v2-preview-policy.test.js
424b82503b88691222ce204894f29f7cf97eea98  tests/unit/radar-color-stable-layer.test.js
25a1bc8cf39d0f85a4756254210e6b7ed0d54fc7  tests/unit/audit-functional-persistence-contract.test.js
56019bccec84e161bae14aaad0462bc0f1dd2d43  tests/e2e/radar-color-v2-preview.spec.js
68bcfeb72d0b3288c731230e616c9aadc2443abf  tests/support/color-v2-built-preview.js
```

</details>

<details>
<summary>12 arquivos públicos do build com SHA-256</summary>

Os bytes dos arquivos do domínio foram comparados integralmente aos do build local. As somas abaixo foram calculadas sobre os arquivos locais correspondentes. Compare apenas com o mesmo tipo de saída, sem compressão de transporte. São evidências daquela implantação, não uma lista obrigatória para futuras versões.

```text
ce17435082f3bf125e4f0570d091e12e7ccd317405262bcc768d798602409e97  app.js
a26e984e70483a5d5eb6a0c6f7fda32c30add1fb347df807fefb39e6eb4f8281  config.js
c8d2f9ddb7bec1dd32ab964108c51e4973ec916136ac87476d6c9ce9e8edfe00  config.runtime.js
2e65e26ba504a65fe351f8b1ea982d08ca9c94f95c5a26044d5e37fe1159e4f2  src/domain/radar-color-v2.js
dbfd9477a07fc25ae4588598c99ad7682f340fb1a60a74764ba5e70682cf1651  src/domain/radar-color-v4-composition.js
582f5618a6ac02140b7f443ff0d7f89d79ad1855f0776bc2facc39ace02a55c7  src/integration/auth-gate.js
987f1583447946de2388ac03ce3786bbe993f6dee4e02fee96b60a786deb091a  src/integration/radar-color-v2-layer.js
3f4a86d4030c3dad8bf1fba9b8e05e9c9db2ed941b49eb68dc8cbefd413476b8  src/integration/radar-color-v2-panel.js
798388226baba916adb8635f3f603be06a63f315c981425597af8e838fd4a2b4  src/integration/radar-color-v3-stable.js
8bf70b3fb80c9453ce0fcffc7f21e6cfff18ad70914443d552e6512477dc046f  src/styles/cycle-b-carteira.css
a39385124e8e5b44c28f10e9fdb75aff9f02394fd64e9b7e4ea0ed2e834eed59  src/styles/radar-color-v2-panel.css
198954debd332d4d4368ac8720d9c357535c275c84248da9413b61d4486dac39  src/styles/sidebar-prontuario-polish.css
```

</details>
