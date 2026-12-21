# Revisão de pendências de novembro de 2026

**Passagem de 17/12/2026 · 4ª CRE · ChatGPT Business**

**Rodada** `2026-12-17-radar-pendencias-nov-revisao-01` · PDDE Básico e PDDE Qualidade, ação Educação Conectada.

[Estado atual](../CURRENT_STAGE.md) · [Registro de rodadas](../missoes/REGISTRO_DE_RODADAS.md) · [Decisão de redação](../DECISION_LOG.md#refinamento-de-17-de-dezembro-de-2026) · [Como escrever a providência](../aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md#como-escrever-a-providência)

## Primeiro ato na retomada

Localize a rodada no catálogo privado do Supabase pelo identificador acima. Leia as referências de fonte, a delimitação e a orientação de continuidade. Compare cada pendência com o RADAR atual pelo identificador, versão, data e responsável. Consulte também as inclusões posteriores. Confira os originais da pasta compartilhada quando houver mudança, dúvida ou lacuna. A conta que assume a tarefa pode ter acesso diferente ao Word.

Os registros das unidades seguintes já mostram trabalho anterior. Para prosseguir na carteira, recupere a atribuição vigente e verifique primeiro o que já foi feito. A posição seguinte da lista, sozinha, não indica qual escola falta analisar.

## Alcance e evidência

| Recorte conferido | Resultado |
| --- | --- |
| Cinco creches, dois programas por unidade | Dez fichas técnicas consultadas. As fichas de bonificação estavam consolidadas. |
| Pendências abertas com origem em novembro | 25 para as direções e 5 para a equipe de Verbas Federais. |
| Origem em outubro | Duas pendências ligadas a compras pagas em novembro, contadas à parte. O recorte de outubro é parcial. |
| Competência financeira | Seis despesas constam em outubro com pagamento indicado em novembro. Preservar a identidade de cada despesa. |
| Relatório revisado | Word editável de sete páginas, na pasta privada do projeto. A última página concentra as providências internas. |

A análise inicial e as alterações anteriores pertencem às sessões que as executaram. A retomada encontrou revisões de texto já registradas. Reconstruiu o relatório a partir das fichas, das pendências e do histórico do RADAR. O primeiro arquivo da outra conta não foi localizado. A conferência dos originais foi pontual, nos extratos, inventário, documento fiscal e comprovantes relacionados às dúvidas. A leitura do inventário no Excel pela sessão institucional permitiu conferir os campos mesmo sem concluir o download.

A autorização de 17/12 abrangeu a preservação desta memória no projeto, no GitHub e no Supabase. Nesta etapa, foram preservados os lançamentos. A revisão não alterou ficha, nota, competência, bonificação, histórico operacional ou arquivo escolar. Não houve envio às direções. A autorização de registro da memória não resolve a solicitação separada de correção cadastral.

## Decisões a aplicar

1. **Revisar o conjunto.** O exemplo do inventário revelou um problema de linguagem em várias orientações. Aplicar o mesmo teste de clareza a todas as providências e às próximas rodadas.
2. **Distinguir campos.** Tipo do documento, número fiscal e forma de pagamento respondem a perguntas diferentes. Uma palavra equivocada pode exigir duas substituições distintas. Indicar onde, o que substituir e o que manter. Omitir explicações de fórmulas e referências a protocolo dispensado.
3. **Separar os responsáveis.** Falhas de cadastro, classificação ou competência ficam com a CRE. Uma pendência avulsa pode existir mesmo quando a ficha técnica indica “Correto”. Examinar as duas fontes.
4. **Evitar dupla contagem.** Verificar data fiscal e pagamento separadamente. Cruzar comprovante, favorecido, identificador bancário e período do serviço. Duas saídas de mesmo valor podem corresponder a documentos diferentes.
5. **Preservar o que foi comprovado.** Ao revisar o texto, manter o histórico e a situação. Uma correção editorial não comprova solução pela escola. A bonificação consolidada permanece separada. Só pedir o que falta.

## Onde estão os detalhes

O catálogo `radar_private.pdde_evidence_runs` guarda em `source_refs` a referência do Word, as decisões, o recorte por unidade e o próximo ato. A tabela `radar_private.pdde_pendency_snapshots` permite comparar a posição histórica com o cadastro atual. Consulte o [procedimento de memória](../runbooks/OUTLOOK_DRIVE_E_MEMORIA.md). Os originais continuam no SharePoint institucional. Os dados individualizados estão reservados às fontes privadas.

**Verificação documental.** A revisão comparou contagens, competências e responsáveis com os registros do sistema. As verificações de continuidade e impacto passaram com execução direta dos scripts em Node 24. O comando npm exige Node 26. O registro é documental, sem alteração de código da aplicação, migrações ou publicação do site.

## Consolidação superveniente — 17/12/2026

Por autorização do proprietário, a cobertura foi ampliada para as 13 unidades da carteira Alzira, Básico e Educação Conectada, novembro de 2026. Rodada privada `2026-12-17-radar-pendencias-nov-alzira-13-02`, vinculada à rodada anterior, preservada integralmente. Releitura independente do Supabase confirmou 26 fichas, 69 snapshots e 69 textos completos de pendências abertas (55 Escola e 14 Verbas Federais), 13 unidades. SHA-256 do snapshot: `bb76427a41dac7b2c57a7eca9ddc56a8dddeae2ffbd00880e041250891496c78`. Os detalhes e versões estão em `radar_private.pdde_evidence_runs.source_refs` e `radar_private.pdde_pendency_snapshots`. O Word consolidado foi entregue no chat; cópia remota do binário não comprovada. Outubro parcial permanece na rodada anterior.

Manter as decisões de redação acima, separar providências escolares e internas, preservar bonificação e histórico. Não repetir a análise por perda de contexto: consultar a rodada consolidada e comparar IDs, versões e documentos novos antes de agir. Não houve alteração de registros operacionais nesta consolidação, nem nova conferência dos originais ou da interface autenticada. Validação desta etapa: releitura SQL das contagens; gates locais de documentação e catálogo ainda não executados.
