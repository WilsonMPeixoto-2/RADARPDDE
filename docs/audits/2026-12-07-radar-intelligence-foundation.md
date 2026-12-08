# Radar Intelligence — preparação a partir da continuidade real

**Data:** 07/12/2026, horário de Brasília. **Classe:** checkpoint técnico e evidência de preparação, sem novo contrato funcional. **Estado:** em implementação e verificação; ainda sem integração ou publicação.

**Base:** `main@272ffbbd3db302ac608dad960bb6b63b5c8191ab`, com as atualizações do PR #595 no HEAD `c146b80776657c767a59be7258b0da574e5805a7`. **Branch própria:** `chore/radar-intelligence-agent-foundation-20261207`. O HEAD homologado do #595 permanece separado; provas anteriores não são atribuídas automaticamente ao novo código.

## Origem e identificação corrigida

O proprietário esclareceu nesta conversa que Radar Intelligence designa a evolução das análises e da memória compartilhada dos agentes que já trabalham com os documentos PDDE e o RADAR. O nome ficou em conversas; não implica outro projeto ou diretório. Pediu procurar os documentos de continuidade, considerar o aprendizado e preparar o ambiente analítico enquanto a manutenção do site continua. A instrução anterior de salvar tudo no GitHub remoto permanece aplicável.

O levantamento encontrou as fontes pelo conteúdo: metodologia original de 28/11, decisões, rodadas, cobertura, aprendizados, runbooks de SharePoint e RADAR, consultas imediatas e revisão de pendências. A consulta nova ao histórico remoto de `docs/auditoria-operacional` confirmou como publicação mais recente `023aaa458f9a6a091e063a7c597b4d58fc972dcf`, de 04/12, com exigibilidade documental e redação; a revisão de 03/12 foi publicada por `35d0c482378d3427432b46e49ee43208388f48cf`. Não limitar atualidade à data dos checkpoints de novembro.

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

O [roteiro técnico e plano](../radar-intelligence/README.md) explica a aplicação de cada peça, as etapas futuras e seus critérios.

## Provas e próximo ato

As provas do catálogo, do comparador de reuso e do perfil analítico serão registradas nesta entrega após execução. As três frentes usam somente documentação publicável ou dados sintéticos. Neste primeiro checkpoint, a pesquisa e a reconciliação de escopo estão concluídas; implementação e testes ainda estão em andamento.

**Baseline preservada:** o PR #595 teve 30/30 workflows aprovados em `c146b807`, incluindo a correção da preparação de login do comparativo e o smoke de Chromium/Playwright/Puppeteer/Lighthouse. O PR #594 teve 30/30 em `35d9f66b`. O comparativo de custos de #595 é diagnóstico (`not-established`, `report-only`), sem ganho global demonstrado. O corpo do #595 conserva os resultados integrais e o alcance dos jobs ignorados. Nenhuma dessas provas certifica as novas ferramentas deste checkpoint.

Próximo ato: terminar as peças de preparação, exercitar mudanças de fonte/regra/recorte e casos de observação incompleta, revisar o conjunto e confirmar os artefatos no remoto. Integração e deployment não decorrem deste checkpoint.
