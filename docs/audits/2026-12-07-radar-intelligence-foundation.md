# Radar Intelligence — preparação a partir da continuidade real

**Data:** 07/12/2026, horário de Brasília. **Classe:** checkpoint técnico e evidência de preparação, sem novo contrato funcional. **Estado:** preparação concluída e verificada, preservada na entrega de fechamento do PR #596; o proprietário autorizou seu encerramento e integração. O [fechamento da manutenção](2026-12-07-maintenance-closure/README.md) registra os resultados remotos por SHA, sem atribuir às ferramentas analíticas uma implantação no site.

**Base histórica da preparação:** `main@272ffbbd3db302ac608dad960bb6b63b5c8191ab`, com as atualizações do PR #595 no HEAD `c146b80776657c767a59be7258b0da574e5805a7`. **Branch própria:** `chore/radar-intelligence-agent-foundation-20261207`. Esse é o corte das provas originais; a composição final com `c4619b69` e a integração são registradas no fechamento. Provas anteriores não são atribuídas automaticamente ao novo código.

## Origem e identificação corrigida

O proprietário esclareceu nesta conversa que Radar Intelligence designa a evolução das análises e da memória compartilhada dos agentes que já trabalham com os documentos PDDE e o RADAR. O nome ficou em conversas; não implica outro projeto ou diretório. Pediu procurar os documentos de continuidade, considerar o aprendizado e preparar o ambiente analítico enquanto a manutenção do site continua. A instrução anterior de salvar tudo no GitHub remoto permanece aplicável.

O levantamento encontrou as fontes pelo conteúdo: metodologia original de 28/11, decisões, rodadas, cobertura, aprendizados, runbooks de SharePoint e RADAR, consultas imediatas e revisão de pendências. A consulta nova ao histórico remoto de `docs/auditoria-operacional` confirmou como publicação mais recente **no histórico consultado da main** `023aaa458f9a6a091e063a7c597b4d58fc972dcf`, de 04/12, com exigibilidade documental e redação; a revisão de 03/12 foi publicada por `35d0c482378d3427432b46e49ee43208388f48cf`. A contribuição posteriormente recuperada do #587 amplia esse recorte. Não limitar atualidade à data dos checkpoints de novembro nem às contribuições já integradas.

Fontes e conclusões foram reunidas em [levantamento de continuidade](../radar-intelligence/CONTINUITY_SOURCES.md) e [mapa de dados/proveniência](../radar-intelligence/DATA_AND_PROVENANCE.md). A [ADR-057](../DECISION_LOG.md#esclarecimento-da-adr-057--radar-intelligence-e-memória-compartilhada) recebeu a origem e o alcance do esclarecimento. As rotas de agentes e documentos foram reconciliadas. A identificação da frente está resolvida; acesso a fontes privadas e cobertura efetiva permanecem verificações próprias de cada tarefa.

### Contribuição recente #587, indicada na consolidação da visão

O proprietário forneceu depois a [visão consolidada](../radar-intelligence/VISION.md) e os links do #587. A consulta atual confirmou o PR **aberto, não integrado**, no HEAD `4f1b778e182b2d6077740cb5ca0622b589344557`. A leitura do SQL e dos documentos desse SHA encontrou as cinco tabelas `radar_private.pdde_*`, grãos, estados, hashes e datas, além de reconferência e reuso de resultados em 03–04/12. A conclusão inicial limitada à árvore da main foi corrigida nos mapas: não há fundamento para afirmar ausência de memória estruturada no projeto.

Incorporados seletivamente dois métodos, um fechamento agregado e o registro de rodadas que resolve seus vínculos, com **bytes idênticos à origem**. [Manifesto de proveniência](../radar-intelligence/evidence/pr587-document-provenance.json). Isso não é merge integral do #587: suas migrations foram somente lidas e não foram copiadas para a candidata ou executadas. Os documentos descrevem verificações anteriores no banco; esta sessão não as repetiu.

O caso documentado de 136/163 hashes iguais, com mudança na referência SME, orienta uma contraprova específica: observações de uma fonte escolar podem ser reutilizadas enquanto somente a conclusão que depende da referência precisa de novo cruzamento. A memória futura deve permitir relações múltiplas entre despesas e pagamentos, perguntas não antecipadas pelo desenvolvedor e recuperação histórica entre fontes. Nenhum ganho de tempo institucional é inferido da proporção de hashes iguais.

## Decisões de implementação

1. Catalogar referências metodológicas e de continuidade com versão verificável, sem copiar relatórios individualizados.
2. Comparar dependências de conclusões em uma ferramenta offline pequena, conservadora diante de observação/inventário desconhecidos. Uma sugestão de reuso não equivale a certificação da análise.
3. Preparar um perfil Python isolado com ferramentas justificadas pelo fluxo real de PDF/Excel/SQL. Consultar versões estáveis e testar compatibilidade, sem trocar o runtime compartilhado por inferência.
4. Preservar as autoridades e identidades já existentes. Não criar tabela de memória, migration, extrator de produto, novo módulo ou escrita institucional nesta preparação.

O [guia da preparação e das possibilidades preliminares](../radar-intelligence/README.md) explica a aplicação de cada peça e conserva as ideias futuras sem estabelecer uma fila de desenvolvimento.

## Entregas e provas

| Entrega | Prova executada | Resultado |
| --- | --- | --- |
| Catálogo de continuidade | 18 fontes, SHA-256/blob, índice atual, busca lexical com regras de contexto, caminhos e conteúdo literal | 12/12 testes, `--check` aprovado e exemplo de busca recuperando os dois métodos recentes |
| Comparador de reuso | Fontes, regras e conjunto de registros; inventários completos; mudança seletiva; datas/escopo; estados desconhecidos | 27/27 testes e CLI real nas duas fixtures; resultado nunca autoriza escrita |
| Perfil analítico | Python 3.12.16; DuckDB 2.0.1, openpyxl 3.1.5, XlsxWriter 3.3.5, PyMuPDF 2.2 | 31 controles: seis PDF, 13 Excel e 12 SQL; bootstrap reproduzido pelo integrador e 16 distribuições compatíveis |
| Proveniência documental | Relação commit–caminho–blob dos quatro documentos do #587 e SHA-256 dos bytes incorporados | Igualdade comprovada com a origem pinada; nenhuma migration incorporada |
| Integridade da preparação original | Hashes dos artefatos de `38c2906a` e comparação com `c146b807` | O delta próprio original do #596 não altera produto, schema, npm ou workflows; a composição posterior incorpora o fechamento de manutenção do #595 |

[Verificação integral do integrador](../radar-intelligence/evidence/local-verification.json), [resultado do ambiente](../radar-intelligence/evidence/agent-environment.md), [manifesto do ambiente](../radar-intelligence/evidence/agent-environment.json), [smoke independente](../radar-intelligence/evidence/root-environment-smoke.json), [busca de exemplo](../radar-intelligence/evidence/catalog-search-example.json) e [comparação sintética](../radar-intelligence/evidence/reuse-example.json). O corte da verificação local é 21h52 de Brasília. As provas usam documentação publicável ou dados sintéticos.

### Correções concretas e contraprovas preservadas

- **Planilhas:** XlsxWriter 3.2.9 retornou texto vazio ao escrever e reler o literal `<r>abc</r>`; a 3.3.5 preservou o conteúdo. A contraprova negativa e a correção estão no manifesto do ambiente. O smoke também separa cache de fórmula ausente, vazio, zero e desatualizado, incluindo aba oculta. Não houve recálculo ou edição de original institucional.
- **Reuso de regras:** uma regra aplicável listada no inventário, mas fora da dependência direta da conclusão, inicialmente podia mudar sem exigir revisão. A comparação agora abrange todas as regras aplicáveis daquele contexto.
- **Reuso de conjuntos:** uma conclusão negativa inicialmente podia sobreviver à inclusão de um registro novo. Inventário de registros passou a ser explícito, inclusive quando vazio; inclusões, remoções e versões/identidades dos registros relevantes provocam revisão, sem contaminar outros contextos. [RED/GREEN e hashes](../radar-intelligence/evidence/reuse-review.json), com dez falhas/subcasos reproduzidos antes da correção e 27/27 após.
- **Catálogo:** a revisão detectou que fechamento inválido de bloco de código e comentários HTML poderiam expor corpo como cabeçalho. O parser passou a excluir esses casos e blocos literais usuais. [Contraprovas anteriores](../radar-intelligence/evidence/catalog-review-before-fix.json); a suíte final cobre os controles corrigidos. Metadados de origem são declarativos no CLI; não se confundem com a verificação independente das quatro origens reais feita pelo integrador.
- **Documentação:** corrigidos a hipótese nominal inicial, o recorte limitado à main, as datas de inventário e o alcance da memória já iniciada. Atualizados somente os hashes de README/oportunidades no manifesto do piloto anterior; scripts, fixtures, consultas e resultados históricos do piloto permanecem iguais.

### Escolha das versões e limites

O PyPI foi consultado novamente às 21h46 de Brasília para as quatro dependências diretas. PyMuPDF 2.2 foi adotado depois do piloto prático, com sua cadeia obrigatória Layout/PyMuPDF4LLM/ONNX/NumPy. O pacote inclui modelos ONNX; a presença desses arquivos não certifica sua inferência, OCR ou extração geral de tabelas. A versão 1.x foi considerada, mas a 2.2 demonstrou compatibilidade das APIs usadas. Nenhuma dependência foi omitida para forçar instalação.

Os sete pacotes observados no Python compartilhado permaneceram nas mesmas versões. O ambiente dedicado fornece as atualizações; as versões, os hashes e o bootstrap estão no GitHub, e a instalação pode ser reconstruída. Não foram instalados pandas, Polars, PyArrow, SQLGlot ou um serviço de linguagem natural por esta preparação. O perfil não comprova desempenho com as 163 escolas nem acesso a fontes privadas.

O catálogo é busca lexical de referências; o comparador avalia declarações de metadados e não observa os originais por conta própria. Rastreabilidade e inventários completos precisam ser produzidos pelo agente no recorte autorizado. O estado do Supabase hospedado e a carga histórica de 04/12 não foram certificados novamente. Nenhuma conclusão sintética autoriza alteração administrativa.

**Baseline preservada:** o PR #595 teve 30/30 workflows aprovados em `c146b807`, incluindo a correção da preparação de login do comparativo e o smoke de Chromium/Playwright/Puppeteer/Lighthouse. O PR #594 teve 30/30 em `35d9f66b`. O comparativo de custos de #595 é diagnóstico (`not-established`, `report-only`), sem ganho global demonstrado. O corpo do #595 conserva os resultados integrais e o alcance dos jobs ignorados. Nenhuma dessas provas certifica as novas ferramentas deste checkpoint.

## Continuidade

O primeiro checkpoint documental foi confirmado no remoto em `cc28da684fc54678d1a129438fca7cd65769cec0`; as ferramentas, as contraprovas e o fechamento seguem na mesma branch. O corpo do #595 foi atualizado com o esclarecimento e a ligação desta continuação, preservando as provas por SHA. O complemento de fechamento em `dae1d38d` reconcilia a main com #594 e MSW 3.0.10; `c4619b69` completa a reserva de portas dos testes descartáveis após uma falha concreta de CI. Os próprios gates de cada SHA são acompanhados no checkpoint final. Revalidar o HEAD remoto para continuar, sem repetir a auditoria institucional nem reinterpretar os testes desta preparação como publicação do site.

O proprietário orientou encerrar esta manutenção e a preparação já executada, com integração das contribuições autorizadas e registro das provas correspondentes. Conferência incremental, expansão da memória financeira e funcionalidades permanentes permanecem ideias preliminares, sem plano de execução ou fila aprovados. Este checkpoint não transfere a outro agente a tarefa de iniciar essas possibilidades.
