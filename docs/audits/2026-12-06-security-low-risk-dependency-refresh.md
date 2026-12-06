# Correção de segurança e manutenção de baixo risco — 06/12/2026

**Estado:** candidata com lockfile gerado na branch `chore/security-low-risk-deps-20261206`; sem integração ou publicação.
**Autorização:** proprietário solicitou em chat, em 06/12/2026, a atualização de cross-spawn e das sete versões de baixo risco listadas abaixo. O proprietário solicitou depois executar os testes e continuar até terminar tudo, compreendendo a integração do lote aprovado após os gates. Não inclui outras atualizações diretas, infraestrutura ou dados.
**Baseline:** `023aaa458f9a6a091e063a7c597b4d58fc972dcf` (main).
**Motivo:** [CI de 04/12](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47396859367) bloqueou a cadeia transitiva cross-spawn 7.0.6 (ESLint), CVE-2026-137199, [aviso crítico](https://github.com/advisories/GHSA-ghv9-86vm-4v8m). Alvo 7.1.2 na mesma major, inclui as correções subsequentes. Override restrito à linha 7; sem flexibilizar a política de segurança.

| Pacote | Anterior | Autorizado |
| --- | --- | --- |
| `eslint` | 10.15.0 | 10.16.0 |
| `@playwright/test` | 1.65.1 | 1.65.2 |
| `msw` | 3.0.8 | 3.0.9 |
| `prettier` | 3.10.1 | 3.10.2 |
| `stylelint` | 18.1.0 | 18.2.0 |
| `fast-check` | 4.10.2 | 4.11.0 |
| `knip` | 6.45.1 | 6.52.0 |
| `cross-spawn` (transitiva dev) | 7.0.6 | 7.1.2 |

**Método:** manifestos exatos, lockfile gerado pelo npm 11 / Node 24 em runner GitHub, atualização das expectativas estritamente de versão e tracker. Sandbox sem resolução DNS para GitHub e registry. Workflow temporário restrito à branch, token somente leitura; retirar antes do PR. Não adicionar dependências diretas. Não editar regras de lint/arquitetura ou exceções de auditoria para passar testes. 
**Próximo ato:** confirmar instalação e auditoria; executar CI vigente (incluindo Knip, regressão, checks e Supabase descartável, sem dados reais); registrar resultados negativos, pendentes e evidências. Não fazer merge/deploy sem autorização aplicável e gates aprovados. A aceitação temporária de picomatch até 18/12 não é ampliada nem criada por este lote.

## Geração e verificação do lockfile

- [Runner 47706984399](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47706984399), preparação `27141f0fbf58015848fea29e264048509dcce36d`, job `146263663380`: sucesso; Node 24.22.3, resolução npm verificada por asserções de todas as versões diretas e Cross-spawn 7.1.2 (dev-only).
- Bytes originais recuperados dos 172 fragmentos ordenados no log; SHA Git `d19588704bdec63d2165336703125aec27444cda` conferido independentemente pela criação do blob no GitHub. 264.018 bytes. 543 entradas no lockfile; 60 entradas de pacote com mudanças de versão, adição ou remoção, todas dev-only. Nenhuma versão de dependência de runtime alterada. Workflow temporário removido na candidata.
- Instalação limpa, testes, auditoria e CI de PR ainda não comprovados nesta etapa. Próximo ato: abrir PR sobre main e verificar os gates do HEAD exato antes de integrar.
