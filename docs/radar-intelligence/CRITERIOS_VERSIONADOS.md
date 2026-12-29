# Critérios recuperáveis e versionados

**Escopo:** primeira correção de recuperabilidade de critérios após a auditoria dos objetivos primordiais de 29/12/2026. Não cria regra nova, não escreve no Supabase, não classifica escola por analogia, não autoriza envio nem certifica acervo atualizado.

## Consulta pelo problema real

Além da busca lexical existente, há agora uma trilha de **referências de critérios** com IDs estáveis. Use a linguagem da pergunta:

```sh
python3 -B tools/radar-intelligence/continuity_catalog.py search "devolução de saldo por erro no pagamento" --tarefa analise_tecnica --programa BASIC
python3 -B tools/radar-intelligence/criterios.py buscar "nota fiscal e extrato em meses diferentes"
python3 -B tools/radar-intelligence/criterios.py buscar "pagamento em duas parcelas"
python3 -B tools/radar-intelligence/criterios.py buscar "entrega posterior" --data-analise 2026-12-20
```

A chave `criterios.criteria` da busca existente (ou `criteria` do comando direto) apresenta:

- ID estável, versão SHA-256, autoridade, precedência e identificação textual do escopo.
- Vigência declarada: data inicial e limite final exclusivo; comprovados na fonte quando explícitos. O limite de 20/12 da revisão anterior de entrega posterior representa a promoção do roteiro de recuperação mais recente, não revoga os critérios compatíveis anteriores. Não confundir a **data da análise** com a competência financeira.
- Fonte, marcador, linhas, hash do trecho e hash do documento integral. Os trechos são curados a partir da metodologia, das decisões e dos aprendizados existentes. O algoritmo não inventa conteúdo; o operador precisa abrir a fonte.
- Termos que localizaram o critério. Correspondência por alias ou grupos de intenção é apenas localização; não prova incidência do critério, sequer que há irregularidade.

`unavailable_references` separa versões superadas, posteriores ao corte e fora do recorte. A versão da orientação de 20/12 vem antes da anterior. A decisão expressa prevalece sobre o procedimento metodológico; exemplos são apenas pistas de investigação. A busca lexical original permanece em `matches` para recuperação de casos, guias e detalhes não cobertos. Não encontrar critério exige conferir as fontes, não declarar ausência de documentos ou regularidade.

O catálogo inicial contém oito IDs: estornos/recomposições, competência do pagamento, pagamentos múltiplos, entregas posteriores, rendimento desconhecido, despesa a identificar, exigibilidade/responsabilidade e pesquisa de preços. São nove revisões identificáveis, incluindo a orientação anterior de entregas. Trata-se de cobertura inicial dirigida, não de exaustividade normativa.

## Vincular nova conclusão

```sh
python3 -B tools/radar-intelligence/criterios.py vincular ID SHA256 --tarefa analise_tecnica --programa BASIC
```

Substitua ID e SHA256 pelos valores retornados na busca. Para investigação de vigência em data histórica, acrescente `--data-analise AAAA-MM-DD`. O verificador recusa referência inexistente, versão alterada, escopo incompatível e vigência histórica não demonstrada. Um método cuja seção não possui data individual explícita pode ser localizado na versão atual depois de confirmar o contexto; não é retroatribuído como regra vigente em determinada data antiga.

Na passagem, preserve o ID e a versão do critério, as referências de fonte e a justificativa de aplicabilidade **junto às evidências individualizadas**. Uma versão válida não comprova a conclusão: esta continua condicionada aos documentos e à decisão aplicável. A versão existente no catálogo é calculada por metadados semânticos e pelos hashes dos trechos canônicos (linhas UTF-8 terminadas em LF). Alterar o trecho ou o escopo muda a versão; alterar somente linhas alheias ao trecho não a muda, mas muda o SHA integral do arquivo. Mudança de alias de recuperação não altera a regra. Para verificar uma versão antiga, use a revisão Git em que o trecho e a definição foram registrados; não substitua o hash armazenado por outro, nem reinterprete um relatório antigo como nova conclusão.

A função Python de integração é `resolve_binding(rule_id, version_sha256, *, task, program, as_of=None, repo=ROOT)`, em `tools/radar-intelligence/criterios.py`. Ela retorna a referência completa e valida o vínculo em leitura. O chamador mantém o contrato de passagem, versão Git, evidências e autorizações já existentes. Não é uma verificação de mérito financeiro nem substitui verificação independente.

## Manutenção

Atualize a fonte autorizada antes do catálogo. Ao incluir rota, atribua ID estável, papel de fonte, escopo, marcador único e, somente se comprovada, a data da decisão. Não utilize timestamp do Git como vigência. Caso de escola não vira regra geral. Preserve revisões não sobrepostas e acrescente teste com uma pergunta que realmente motivou a recuperação. Use termos sintéticos sem dados pessoais ou financeiros.

```sh
python3 -B tools/radar-intelligence/criterios.py check
python3 -B -m unittest discover -s tools/radar-intelligence -p test_criterios.py
python3 -B tools/radar-intelligence/continuity_catalog.py --check
```

Uma referência obsoleta, marcador ausente/ambíguo, fonte fora do repositório ou data inicial sem prova textual interrompe a validação. A busca local não lê SharePoint e não demonstra que o banco ou a pasta da escola estão atualizados. Para a questão de recuperação da sessão seguinte, a prova deve incluir a conclusão, critério vinculado, fontes examinadas e próximo ato em outra sessão autorizada; testes de busca não substituem essa homologação.
