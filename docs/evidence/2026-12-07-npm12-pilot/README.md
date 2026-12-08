# Piloto isolado de npm 12 e atualização compatível de Node 24

**Classe:** evidência histórica de manutenção; não altera o contrato canônico.
**Data:** 07/12/2026.
**Baseline testada:** `main@272ffbbd3db302ac608dad960bb6b63b5c8191ab`.
**Autorização:** o proprietário pediu verificar as versões mais atuais, corrigir incompatibilidades de forma proativa e salvar o trabalho no GitHub. Este piloto examina tooling; não autoriza operações institucionais, alterações de banco ou publicação do produto.

## Resultado e decisão da candidata

O npm **12.2.3** conseguiu instalar a árvore canônica, executar o postinstall permitido do esbuild, usar a CLI Supabase, gerar o artefato Vercel e produzir auditoria, assinaturas e SBOM. O lockfile permaneceu idêntico. O contrato vigente do repositório aceita **npm 11** e rejeitou corretamente npm 12 antes da instalação.

O integrador decidiu preparar a atualização do runtime dentro da linha homologada para **Node 24.23.0**, cuja distribuição oficial inclui **npm 11.21.3**. Isso preserva `engines.node: 24.x` e `devEngines.packageManager.version: ^11.0.0`. Os pins foram aplicados nesta candidata e os dois arquivos de contrato passaram com **5/5 testes no Node 24.23.0 real**. A incorporação e os demais gates do SHA final pertencem ao executor integrador; este registro não declara merge, homologação integral em CI ou alteração de Production.

O npm 12 fica como **candidato tecnicamente viável em piloto**, com adoção integral dependente de reconciliação explícita dos contratos e da validação do SHA final. Não foi identificado defeito funcional do npm 12 neste conjunto de verificações. A existência de uma versão major mais recente, sozinha, não certifica o conjunto de ambientes do RADAR.

## Fontes atuais consultadas

| Item | Evidência primária/registro consultado | Resultado |
|---|---|---|
| Node 24 mais recente | `npm view node@24 version --json` e [release oficial v24.23.0](https://github.com/nodejs/node/releases/tag/v24.23.0) | 24.23.0, LTS Krypton, publicado em 30/11/2026 |
| npm incluído pelo Node 24.23.0 | [deps/npm/package.json na tag oficial](https://github.com/nodejs/node/blob/v24.23.0/deps/npm/package.json) | 11.21.3 |
| npm 12.2.3 | `npm view npm@12.2.3 version engines dist.integrity dist.tarball --json` | Node suportado: `^22.22.2 || ^24.15.0 || >=26.0.0` |
| Mudanças de npm 12 | [release oficial v12.0.0](https://github.com/npm/cli/releases/tag/v12.0.0) | Política de lifecycle, formato de JSON, flags e SBOM exigem revisão dos consumidores |

Integridade publicada do pacote npm 12.2.3: `sha512-ovmNRRe76Jvcp1E6iOePQ6H9Zr4XMOrqgfaeGNhtRvP3XSl2Lo/a9C1N5/jRlLLrsqCem/omgGdZHpZ5a6yn1Q==`.

O Node 24.23.0 continua na linha do projeto. A release possui mudanças no test runner; passar a usar a versão mais recente continua exigindo rodar os gates relevantes no candidato, em vez de presumir equivalência pelo número major.

## Isolamento do experimento

- Worktree detached criado a partir de `origin/main` em `/tmp/radar-npm12-pilot`.
- Runtime dos testes de npm 12: **Node 24.22.3**; npm original do ambiente: **11.19.1**.
- npm 12.2.3 instalado somente em `/tmp/radar-npm12-cli`, sem instalação global.
- O primeiro `npm ci` usou o `package.json` original e falhou por `EBADDEVENGINES`.
- Apenas no worktree experimental, foi alterado `devEngines.packageManager.version` de `^11.0.0` para `^11.0.0 || ^12.0.0`.
- `allowScripts` foi preservado exatamente: `{ "esbuild@0.28.2": true }`.
- Nenhum pacote, lockfile, workflow ou contrato da branch do integrador foi editado por este piloto.
- O manifesto experimental foi restaurado para o contrato vigente antes de preparar os pins de Node 24.23.0. O commit contém a evidência, os pins de runtime e a reconciliação estrita dos dois contratos existentes; não contém a alteração experimental para npm 12.

Alteração experimental reproduzível, sem remoção do bloqueio de versões não aceitas:

```diff
 "packageManager": {
   "name": "npm",
-  "version": "^11.0.0",
+  "version": "^11.0.0 || ^12.0.0",
   "onFail": "error"
 }
```

## Verificações executadas

| Comando/condição | Exit | Resultado observado |
|---|---:|---|
| npm 12 `ci`, contrato original | 1 | `EBADDEVENGINES`; o requisito `^11.0.0` rejeita 12.2.3 antes da instalação |
| npm 12 `ci --foreground-scripts`, contrato experimental | 0 | 417 pacotes; único lifecycle de dependência observado: `esbuild@0.28.2 postinstall` |
| `./node_modules/.bin/supabase --version` | 0 | 3.5.0 |
| `./node_modules/.bin/esbuild --version` | 0 | 0.28.2 |
| npm 12 `run build:vercel` | 0 | Artefato local gerado; repositório Supabase desabilitado; sem deploy |
| `node --test tests/unit/tooling-contract.test.js` | 1 | **14 aprovados / 1 falha**; a única divergência é a expectativa estrita do range npm 11 |
| npm 12 `audit --json` | 0 | **0 vulnerabilidades** em todas as severidades |
| npm 12 `audit signatures --json --include-attestations` | 0 | **118 entradas verificadas, 0 inválidas e 0 ausentes** no relatório retornado |
| npm 12 `sbom --sbom-format cyclonedx --sbom-type application` | 0 | CycloneDX 1.5; raiz `radar-pdde@1.0.0`, tipo application, 405 componentes |
| npm 12 `install --package-lock-only --ignore-scripts` | 0 | Lockfile sem qualquer alteração |

Os resultados e exit codes estão também em [results.json](results.json). A falha do teste foi preservada em [npm12-tooling-contract-tests.log](npm12-tooling-contract-tests.log); não se alterou a asserção para obter um resultado verde no experimento.

O SHA-256 de `package-lock.json` foi o mesmo antes da instalação, depois de `npm ci` e depois da operação `--package-lock-only`:

```text
f153eb3f771ca2089f29bb0f05d7b4d37ac20e2d88898e97d3cf55268e215185
```

O lockfile mantém `lockfileVersion: 3`. O hash corresponde ao arquivo da baseline testada; não certifica o lockfile da candidata paralela com novas versões de Knip, Lighthouse ou Puppeteer.

## Compatibilidades e diferenças de comportamento

O npm 12 bloqueia scripts de instalação de dependências por padrão e usa a política `allowScripts` do projeto. A política atual permitiu o postinstall necessário do esbuild. A CLI Supabase 3.5.0 e o esbuild ficaram executáveis sem ampliar a lista.

A release também altera `npm view --json` para produzir array, muda a identificação de alguns componentes no SBOM e passa a rejeitar flags desconhecidas. Não foi encontrado consumidor de `npm view`, `npm pack`, `npm publish` ou shrinkwrap nos scripts e workflows ativos examinados. Os comandos exatos de assinaturas e SBOM usados pelo gate de saúde foram executados com npm 12 e passaram. Futuras automações de atualização devem tratar o novo formato de `npm view` explicitamente.

O ambiente tinha `audit=false` tanto em npm 11 quanto em npm 12. Portanto, o sucesso de `npm ci` **não foi usado como prova de auditoria**: o comando explícito `npm audit --json` foi executado e retornou zero. O aviso de configuração `http-proxy` desconhecida aparece nas duas versões, sem impedir os comandos; ele vem do ambiente e não de `.npmrc` do projeto.

## Ajuste de Node 24.23.0 preparado

Na baseline examinada há **55 entradas `node-version` em 37 workflows**, todas na linha 24. Usar apenas `node-version: 24` pode selecionar uma versão já presente no cache do runner; os logs do PR #594 mostraram 24.22.3 embora 24.23.0 já estivesse publicada.

Foram fixados **24.23.0** nos 55 inputs de `actions/setup-node`, em 37 workflows, e alinhados `.nvmrc` e `.node-version`. Os contratos em `tests/unit/release-hardening-contract.test.js` e `tests/unit/ci-runner-version-contract.test.js` continuam estritos, conferindo a versão escolhida. O primeiro verifica cada input de versão de cada workflow, impedindo que apenas um job atualizado esconda outro com versão diferente. Não foi introduzido `check-latest`, migração para Node 26 ou instalação global de npm.

A comparação linha a linha confirmou que as alterações dos workflows se limitam aos inputs de versão do Node; todas as referências de Actions e demais flags foram preservadas. `package.json` e `package-lock.json` estão idênticos à baseline. [node24-pin-proof.json](node24-pin-proof.json) registra as 37 rotinas, os 55 inputs e a verificação real de semver para Node 24.23.0/npm 11.21.3 nos intervalos originais. Os cinco testes passaram sem ignorados: [node24-pin-contract-tests.log](node24-pin-contract-tests.log).

O npm 11.21.3 já acompanha essa release oficial de Node; um passo separado de instalação global de npm não é necessário para alcançar essa combinação. `engines.node: 24.x` continua expressando a compatibilidade da aplicação com a linha Node 24. A versão efetiva em Vercel deve ser conferida no log do deployment quando houver uma publicação autorizada; este piloto não a altera nem a certifica.

### Runtime local preparado para o integrador

Foi provisionado, em prefixo temporário separado, o binário `node-linux-x64@24.23.0` e `npm@11.21.3` a partir do registry npm, com `--ignore-scripts`. Os comandos reais retornaram `v24.23.0` e `11.21.3`. O pacote binário é distribuído por `aredridel/node-bin-gen`; a versão e o npm incluído na release oficial foram conferidos separadamente nas fontes do Node acima.

A primeira tentativa com o pacote wrapper `node@24.23.0` não disponibilizou o binário porque seu preinstall não estava aprovado. Foi usado o pacote nativo diretamente, sem ampliar `allowScripts` do projeto ou do experimento. Caminhos temporários, comando de instalação, integridade do pacote e hash do executável ficam em [runtime-provision.json](runtime-provision.json). Essa preparação não constitui teste do produto com o novo runtime; esses gates ficam com a candidata do integrador.

## Limites da evidência

- Este é um piloto local Linux da baseline indicada; não houve execução completa de Playwright, Docker, pgTAP, Auth/RLS ou banco descartável com npm 12.
- Não houve escrita no Supabase institucional, repair de migrations, lançamento de dados, envio de mensagem ou deploy.
- O build testado foi gerado para runtime local. Ele não certifica a configuração de Production.
- Os novos pacotes da branch paralela de manutenção não fazem parte desta baseline e não herdam automaticamente os resultados do piloto.
- O resultado de 14/15 contratos permanece desfavorável até que uma adoção real reconcilie, de forma deliberada, o contrato do manifesto e o teste correspondente.
- O resumo de assinaturas preserva as 118 entradas verificadas, as listas de erros e o digest da saída bruta. O resumo de SBOM preserva formato, raiz, quantidade e digest. Esses resumos não contêm os payloads extensos de attestations ou a árvore integral do SBOM.

## Arquivos de prova

- [Rejeição original do contrato](npm12-contract-rejection.log)
- [Instalação com política existente de scripts](npm12-ci.log)
- [Build local](npm12-build.log)
- [Teste de contrato, incluindo a falha](npm12-tooling-contract-tests.log)
- [Regeneração do lockfile sem alteração](npm12-lockfile-regeneration.log)
- [Auditoria completa de vulnerabilidades](npm12-audit.json)
- [Resumo verificável de assinaturas/proveniência](npm12-signatures-summary.json)
- [Resumo do SBOM](npm12-sbom-summary.json)
- [Resultados estruturados](results.json)
- [Prova dos pins e dos intervalos de compatibilidade](node24-pin-proof.json)
- [Cinco testes dos contratos com Node 24.23.0](node24-pin-contract-tests.log)
- [Preparação isolada do runtime](runtime-provision.json)

**Próximo ato:** o integrador incorpora os pins e a evidência na candidata, publica o registro remoto, executa os gates do SHA final e mantém npm 12 identificado como piloto até homologação própria. Nenhuma aprovação de merge decorre deste documento.
