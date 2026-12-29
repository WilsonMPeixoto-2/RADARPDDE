# Fechamento verificável e continuidade da memória v2

A concepção original exige que cada análise agêntica produza conhecimento recuperável, e não apenas alterações em tabelas ou documentos de continuidade. Esta entrega não modifica uma escola nem atribui aprendizagem a eventos passados. A memória operacional é privada; o GitHub publica somente o método e referências neutras.

## Entrada de toda análise

Roteiro único: `python3 -B tools/radar-intelligence/retomar.py preparar --mes AAAA-MM --escola CODIGO --tarefa MODALIDADE --programa PROGRAMA`.

O pacote v2 inclui, em ordem, histórico com escopo explícito de programa, fontes, resumo, **memória integral**, fila de alterações sem passagem, memória financeira normalizada e ficha comprovada. As consultas de leitura não escrevem análise, evidência ou documento. A ficha comprovada emite registro de uso e permanece separada de ações de alteração ou envio. Leia decisões vigentes, e veja [critérios versionados](CRITERIOS_VERSIONADOS.md), antes de reabrir qualquer original. Conteúdo em outro programa ou sem programa confirmado permanece contexto, não prova do programa solicitado. A ausência de passagem formal deve ser explícita; nunca importar um relatório antigo como se fosse uma análise nova.

A fila é uma visão derivada automaticamente da auditoria existente, desde o marco de instalação. Não fabrica pendências, autoria de agente ou culpa. Quando evento não traz escola/competência, ele permanece sem recorte; quando programa não está provado, permanece sem programa. Tentativas e contatos usam o histórico do ID da pendência no instante da alteração. Uma fila sem passagem vinculada é sinal para conferir a mudança, e não autorização de cobrar, alterar ou inferir conteúdo. A consulta da fila por escola e mês retorna até 200 linhas decoradas com quantidade restante; pagine por evento antes do último ID para não perder mudanças. A observação inicial é distinta de eventos históricos.

## Critério de encerramento

1. Preserve fonte examinada com identidade/versão/localização e observação; preserve a decisão e a regra aplicável. Use ID e versão de critério quando catalogados; para outro critério atual, indique documento e seção exata com SHA de bytes verificado. A referência de regra não certifica por si a conclusão.
2. Para toda operação institucional efetivamente confirmada, registrar tabela, ID do registro, ID do evento de auditoria, ação, versões anterior/posterior (nulo somente antes de INSERT ou depois de DELETE) e prova de releitura. A rotina não aceita operação de outra escola, competência ou programa. Use SEM_PROGRAMA somente quando evento não possui programa comprovado, não para atribuí-lo a uma ação.
3. Uma nova passagem privada deve usar o contrato 2, manter antecedente do mesmo recorte e não sobrescrever o anterior. Visão privada identifica eventos sem passagem; índice único impede raízes/sucessores concorrentes. A escrita humana nas tabelas operacionais não é bloqueada. O gatilho da passagem nega conclusões sem fonte, fechamento com lacuna material e operação confirmada sem evento/versão correspondentes. Não inventar fato nem vínculo.
4. Valide e prepare proposta de registro. Execute somente com autorização do proprietário, depois de confirmar referência na main. Reexecute o SQL de verificação devolvido pelo gerador. Use `retomar.py confirmar-registro proposta.json releitura.json` para validar ID, fingerprint, payload, datas e período, e produzir o metadado neutro do índice. Confirmação privada não encerra publicação: finalize o índice e o marco conforme CONSULTAR.md, observando mudanças concorrentes.
5. Sem operação nova, uma passagem de consulta pode registrar o conhecimento efetivamente recuperado e as lacunas. Não declarar análise técnica nova nessa situação.

## Evidências da verificação

Em processo independente com a mesma credencial autorizada (não uma nova conta), três recortes de setembro, outubro e novembro recuperaram 19/19 registros operacionais com identidade, versão e payload coincidentes. O histórico reproduziu uma mudança de situação em programa distinto do solicitado; por isso o novo pacote explicita programa de cada item. Dois recortes não tinham conteúdo narrativo individual, nenhum tinha passagem formal. As fontes históricas e os dados financeiros de rendimentos foram recuperados quando existentes. A prova de outro usuário/conta continua pendente.

A migração de fechamento foi aplicada em 29/12/2026 com o ID real `20261229050031`, depois de 14 verificações bem-sucedidas no PR #673. Nenhum registro institucional anterior foi modificado, conforme comparação de contagem e digest de 13 tabelas. A observação da fila inicia na aplicação, não reconstrói eventos antigos. A fixture PostgreSQL descartável testou 26 condições de ausência de histórico fabricado, identificação de recorte, fila, negativa de versão/ID/programa divergente, evidência, imutabilidade, sucessores e ACL. A prova concorrente em sessões PostgreSQL independentes permanece necessária; a proteção estrutural contra duas raízes/sucessores é um índice único. A suíte pgTAP complementa o gate remoto descartável.

A memória financeira normalizada é uma etapa separada, sem backfill presumido. A consulta por nota e conta descreve relações e saldos comprovados, não mistura o valor de nota com pagamentos. Ver [fundação e reconstrução financeira](MEMORIA_FINANCEIRA_NORMALIZADA.md).
