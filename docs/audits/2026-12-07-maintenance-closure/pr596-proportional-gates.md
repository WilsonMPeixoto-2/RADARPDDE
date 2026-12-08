# Validação proporcional do fechamento #596

Observação somente leitura em 2026-12-08, entre 02:20 e 02:23 UTC. Referência de código e regras: c4619b696770278397e5c31eaddfb1611b8f89c4. Nenhum workflow foi disparado, cancelado ou alterado nesta avaliação.

## Conclusão

Não foi encontrada exigência de iniciar manualmente outra homologação pré-production integral apenas para reconciliar documentos e publicar ferramentas isoladas já comprovadas e preservadas byte a byte. A conclusão é condicionada à comparação do diff e da árvore final: código do aplicativo, runtime, lockfile, workflows e testes devem continuar idênticos ao candidato aprovado; ferramentas do #596 precisam conservar a prova específica pertinente.

O [TEST_GOVERNANCE, seção 5](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/c4619b696770278397e5c31eaddfb1611b8f89c4/docs/reference/TEST_GOVERNANCE.md) manda não repetir suítes cujo código coberto não mudou e, para reconciliação somente documental, reaproveitar evidências por SHA/run e os checks automáticos da branch. Suítes completas, navegadores, backup e Lighthouse são proporcionais ao impacto, não um checklist para toda mudança.

O [ENGINEERING_METHOD](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/c4619b696770278397e5c31eaddfb1611b8f89c4/docs/reference/ENGINEERING_METHOD.md) exige gates proporcionais no SHA final; o [template do PR](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/c4619b696770278397e5c31eaddfb1611b8f89c4/.github/pull_request_template.md) diz que o registro de continuidade não cria outra aprovação ou suíte por rotina. ADRs de gates completos para uma nova dependência/runtime não transformam alteração de documentação em nova liberação funcional geral.

## Condições concretas do aproveitamento

- Registrar a comparação do conteúdo final com c4619b69; não transferir a conclusão de um SHA para outro sem explicar o conteúdo preservado.
- Separar 30/30 workflows do #595 em c4619b69 dos checks efetivamente observados no SHA final do #596.
- Preservar provas próprias das ferramentas sintéticas. Se documentos catalogados mudarem, conferir frescor do índice mesmo com o script de catálogo idêntico.
- Confirmar base main, diff próprio e árvore integrada no retarget. O status verde da base empilhada não confirma sozinho uma composição diferente.
- Registrar os smokes automáticos pós-merge, o SHA efetivamente publicado e o check externo Supabase com seu alcance real.

## Configuração automática

[validate.yml](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/c4619b696770278397e5c31eaddfb1611b8f89c4/.github/workflows/validate.yml) aceita pull_request em qualquer base. Seu classificador é observacional e não pula gates.

[preproduction-full-validation.yml](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/c4619b696770278397e5c31eaddfb1611b8f89c4/.github/workflows/preproduction-full-validation.yml) seleciona pull_request com base main, sem filtro de paths. Esta avaliação não propõe modificar esses filtros nem o evento. Se o GitHub iniciar novos runs no retarget ou push, observar o resultado e classificar qualquer falha; não cancelar para ocultar evidência nem chamar skip de sucesso.

A existência de 1/1 workflow na base empilhada não é prova de 30/30 no novo SHA. A prova completa do runtime permanece explicitamente vinculada ao c4619b69 e à identidade do conteúdo conservado.
