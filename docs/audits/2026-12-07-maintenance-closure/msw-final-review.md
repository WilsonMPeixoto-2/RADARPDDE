# Parecer final do delta MSW e composição de tooling

**Revisão:** 2026-12-07T22:55:53.612856-03:00, somente leitura.
**Base:** `c146b80776657c767a59be7258b0da574e5805a7`.
**Candidato:** `dae1d38dcfea3deb8874513a03a0f4c199fa4014`.
**Árvore:** `1dfd0df199a6518b03d892eb4ae2e28f3a83b2f5`.
**Segundo pai:** `f0688f16e17ac508d451b82012dc9631be5aa4f6`, main que incorpora o #594.

## Conclusão

**Parecer favorável ao delta revisado.** Nenhuma alteração inesperada de dependência, workflow, aplicação, banco, MCP ou perfil analítico foi encontrada. A integração conserva simultaneamente setup-node 7.2.0 e Node 24.23.0. A validação remota do novo SHA continua sendo a prova pertinente para sua integração; os resultados de c146 não foram transferidos automaticamente.

## Conferências estáticas

| Área | Resultado |
| --- | --- |
| `package.json` | Única diferença estrutural: `devDependencies.msw`, de 3.0.9 para 3.0.10 |
| `package-lock.json` | Somente o pin MSW da raiz e `version`, `resolved`, `integrity` de `node_modules/msw`; nenhuma outra dependência ou resolução alterada |
| Integridade MSW | O SHA-512 do lock coincide com o registro oficial preservado na revisão de fechamento |
| Workflows | 37 arquivos alterados, exclusivamente para trocar SHA/comentário de setup-node 7.1.0 por 7.2.0 |
| Setup-node | 55 referências em `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| Runtime | 55 inputs `node-version` em 24.23.0; `.nvmrc` e `.node-version` preservados em 24.23.0 |
| Tracker | Única mudança: versão de MSW 3.0.9 → 3.0.10; finalidade, estado e critérios mantidos |
| Contratos de workflow | Dois arquivos trocam apenas o SHA esperado; asserções estritas e demais proteções preservadas |
| MCPs e skills | `.mcp.json`, `.codex/config.toml` e arquivos de skills sem alteração |
| Aplicação e banco | Nenhum caminho `src/` ou `supabase/` alterado |

SHA-256 do lock novo: `27d019be58d6eed4f5bc23221e68c3523c1eb32806c7467864fd7d3623febf20`.

## Coerência das provas preservadas

Li os JSONs e logs versionados; não executei os comandos novamente. A contraprova registra **37/38** com falha exata do tracker ainda em 3.0.9. Após a reconciliação documental, o resultado final é **38/38, zero falhas e zero ignorados**. O teste `tooling-contract` não foi relaxado.

Os registros de instalação e do conjunto focal identificam **Node v24.23.0 e npm 11.21.3**. A instalação limpa terminou com código zero. A verificação de referências registrou **40 workflows e 367 referências**, sem inválidas. A auditoria reporta **zero vulnerabilidades**; assinaturas apresentam `invalid: []` e `missing: []`, com saída zero. Não inferi uma contagem de assinaturas verificadas que esse resumo não informa.

As mensagens MSW sobre uma requisição sem handler pertencem à contraprova de bloqueio de transporte do teste, que passou; não indicam falha do produto.

## Preservação do perfil #596

O HEAD #596 revisado é `38c2906a51e5ba42632c7d70d34b1af54aee1e5f`, com base comum `c146b807`. Seus oito arquivos de perfil/evidência são adições próprias daquela frente; **nenhum dos oito caminhos foi tocado pelo delta c146 → dae**. Os hashes registrados para os seis arquivos de `tools/agent-analytics/` conferem com o conteúdo do #596.

O perfil permanece no #596; não foi incorporado implicitamente ao #595 por este delta. A revisão confirma ausência de sobreposição capaz de sobrescrever o perfil, sem alegar nova execução de seus 31 controles. Na integração posterior, conservar as adições do #596 e os novos pins MSW/setup-node/Node da main composta.

## Limites

Não foram executados testes novos, instalação, auditoria npm adicional, conexão institucional, alteração de código, ref ou merge pelo revisor. O parecer cobre a diferença estática e a coerência das evidências locais do SHA indicado. Snapshot auxiliar: `/tmp/radar-close-msw-static-proof.json`.
