# Revisão isolada do motor de cores e contrastes após PR #600

> **Atualização de 10/12/2026:** este estudo A/B é histórico e as alternativas A/B foram rejeitadas. A V2 foi publicada no PR #606 e recebeu feedback positivo sobre seis tonalidades e transições. A continuidade desta frente é o [handoff V3 ilustrado para Codex](HANDOFF_V3_CODEX.md); consultar também [CANDIDATA](CANDIDATA.md). Não executar o antigo plano A/B como tarefa pendente.

**Natureza:** checkpoint de investigação, alternativas exploratórias e critérios de homologação, subordinado à [decisão permanente do proprietário](../../DECISION_LOG.md#diretriz-do-proprietário--preservação-visual-e-autoridade-de-design-09122026). **Data:** 09/12/2026. **Status:** decisões de escopo confirmadas; variantes de harmonia ainda não aprovadas. Nenhum código de runtime alterado por este checkpoint.

## Baseline e genealogia

- Production restaurada: `7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c`; identidade visual de referência.
- #600: HEAD `9384e478435941e5c34c538287a29604bd8cd87f`, merge `fdfcd4ce7da2e8787360ccf716142c0528bb430b`. Preservar histórico/Preview; não reaproveitar a revisão visual integral.
- #601: `a918329a5afb64a3cc0b56019a13de7c16e1aed0`, extração anterior de seis arquivos, não escolhida como base. O proprietário não aprovou a aparência produzida por aquela extração; investigar contribuição por diferença e evidência, não por nome de PR.
- #602: `cdb664b46dbcd96dd920ace3ed77c4db496cae70`, draft de conciliação, comparado à baseline: nove diferenças exclusivamente em documentação. Esta frente parte desse SHA, sem modificar o ref do outro agente. Após a integração do #602, retarget/reconciliar com main real; antes de qualquer merge, conferir a árvore e a publicação.

## Decisões expressas

A versão anterior deve continuar em Production; a versão rejeitada é referência histórica/experimental. O proprietário quer primeiro o motor de cores e contrastes. Preservar posições, ícones, hierarquia, composição, navegação, fluxos e organização da informação. Manter o painel de configuração já elogiado: tonalidades institucionais, temperatura das superfícies, modo de leitura, densidade e tamanho de texto. Ajustes de densidade e tamanho só sob escolha explícita; padrão não modifica geometria anterior. Não assumir que seis tons específicos ou algoritmo de harmonia do #600 foram aceitos como resultado estético final. As outras frentes (incluindo manutenção GitHub e dependências) são independentes.

## Causas comprovadas no código

| Fonte no SHA indicado | Evidência | Consequência |
| --- | --- | --- |
| #600 `src/domain/radar-color-system.js`, createTheme | `--bg-gradient: 'none'`; superfícies quase neutras; nav c limitada a 0,035; semantic foreground c=0,14 e fundo c=0,024/0,038 antes de gamut | Perda de gradientes, profundidade e cromaticidade; tokens gerados podem perder intensidade adicional no gamut |
| #600 `src/styles/radar-appearance.css` | regra global `background-image: none` | Remove composição anterior |
| #600 `src/styles/human-ux-product-revision.css` | sidebar redefinida por nav tokens; stat-icon com surface-muted/text-muted; btn-secondary com fundo de cartão | Neutralização de elementos originalmente distintos |
| Baseline `src/styles/sidebar-prontuario-polish.css` | sidebar escura e viva: radial gradients + linear #2a0f5f → #201044 → #160b35, iluminação e faixas decorativas | Preservar estrutura das camadas, transparências, contrastes e sombras |
| Baseline `src/styles/painel-controlador-expressiva.css` | indicadores open #bd6506/#fff1df, review #2563eb/#eaf2ff, assets #7b2fb2/#f4eafd, bonus #654696/#eee9f5 | Preservar papel e diferenciação dos indicadores |
| Baseline `styles.css` | light primary #7c3aed; dark #9d7dfc; success #047857/#10b981, danger #b91c1c/#f87171, warning #92400e/#f59e0b, info #1d4ed8/#60a5fa | Referência para famílias semânticas, inclusive contrastes reais de fundos translúcidos |

O código antigo possui valores de cor em CSS base, sobrescritas específicas por tela e tema, CSS dinâmico e gradientes. A leitura confirma causas do problema, não uma medição de todos os elementos renderizados.

## Contrato da futura implementação (escopo aprovado, técnica proposta)

1. **Identidade como estado original:** opção original/restaurar reproduz a baseline por construção, removendo a camada opcional, não recalculando uma aproximação. Valores hardcoded, gradientes, alpha, sombras e ícones existentes permanecem. Registrar a referência por modo, perfil, superfície e estado; distinguir papel cromático de seletor genérico.
2. Inventariar as cores efetivamente computadas e os estilos declarados. Mapear papéis de marca, semântica, superfícies, texto, ícones e bordas; preservar as variações de cada componente. Converter valores em tokens específicos ou transformação seletiva, sem reescrever regras de geometria. Não aplicar filtro global, seletor universal de neutralização, saturação indiscriminada ou reclassificação automática só por matiz.
3. Gerar variantes da família roxa por deslocamentos perceptuais no OKLCH em relação à âncora original. Usar papéis e contraste para controlar luminosidade (L), cromaticidade (C) e matiz (h), manter degraus de luminosidade e cromaticidade nos gradientes e fundos. Escolha de tom perceptivelmente distinta, sem esmagar todos os acentos claros num limite único. Definir foreground por contraste sobre o fundo real, incluindo alpha e estados interativos; gamut mapping com perda de C somente quando necessária, com diagnóstico de perda e alternativa.
4. Cores semânticas e categorias mantêm significado, diferenciação e vitalidade. Ajustes coordenados são limitados por família de matiz, contraste, cromaticidade e papel. Não reduzir contraste/vida só para harmonizar; se não houver candidato seguro, conservar cor original ou apresentar alternativa ao proprietário. Distância OKLab e contraste são restrições técnicas, não substitutos para julgamento de composição.
5. Fundo frio/acolhedor altera somente temperatura nas superfícies apropriadas, sem destruir a presença de cor da sidebar nem de indicadores. Padrão usa fundo original. Preferências opcionais, locais ao navegador, reversíveis. Aproveitar os aspectos aprovados do painel; proposta de ponto de entrada sem deslocar controles existentes precisa de amostra/aceite.
6. Manter dados, operações, permissões, ícones, texto, estrutura e posições; nenhuma migration, integração nova ou alteração de negócio. A única diferença geométrica permitida é a escolha explícita de densidade/tamanho pelo usuário, após confirmar o respectivo comportamento no Preview.

## Comparação exploratória — mesma tonalidade Ametista, modo claro

Estudo calculado com as conversões OKLCH/contraste do motor #600, usando referências extraídas da baseline. As cores abaixo **não foram aplicadas à interface**. Fundo de success/warning/danger é composição do RGBA original sobre branco para esta amostra; no site o fundo efetivo precisa ser medido. Info usa o par original do indicador review. Âncora original #7c3aed; amostra de escolha #7946a5, mantida em A/B. Sidebar mostra apenas os extremos do gradiente para leitura, não sua composição completa. Os modos escuros e todas as demais telas ainda necessitam inventário/avaliação.

| Papel | Original | A — harmonia fiel | B — harmonia mais expressiva |
| --- | --- | --- | --- |
| Acento | #7c3aed | #7946a5 | #7946a5 |
| Sidebar (extremos) | #2a0f5f / #160b35 | #330656 / #1b0730 | #330656 / #1b0730 |
| Página | #f8f7fc | #f8f6fb | #f8f6fb |
| Success texto/fundo | #047857 / #ecf9f5 | #00785a / #ecf9f5 | #00785a / #ecf9f5 |
| Warning texto/fundo | #92400e / #fcf4eb | #924002 / #fcf4eb | #904200 / #fcf4ea |
| Danger texto/fundo | #b91c1c / #fef0f0 | #ba1621 / #fef0f0 | #be002b / #fff0f1 |
| Info texto/fundo | #2563eb / #eaf2ff | #1264ed / #eaf2ff | #0063eb / #e9f2ff |

| Par (WCAG sRGB, arredondado) | Original | A | B |
| --- | ---: | ---: | ---: |
| Success | 5,08 | 5,07 | 5,07 |
| Warning | 6,51 | 6,52 | 6,50 |
| Danger | 5,83 | 5,87 | 5,89 |
| Info | 4,59 | 4,58 | 4,67 |

A e B são parâmetros exploratórios, não decisões do produto: aproximação angular à família de harmonia mais próxima da âncora (intervalos de 60 graus), ajuste de até 2/6 graus e tentativa de C +2%/+8% respectivamente, recuando quando gamut/contraste/cromaticidade não permitem. A rotina de estudo aceita tolerância de quantização de 0,002 em C, 0,03 em contraste relativo ao original e mínimo 4,5:1 no par ilustrativo; não converter tolerâncias em metas definitivas sem testes reais. O novo motor deverá validar os pares reais, inclusive componentes sem texto. A amostra não mede contraste do menu, ícones, gradientes ou todos os estados e não certifica acessibilidade. É possível combinar fidelidade e expressividade sem adicionar opções complexas ao painel; escolher o grau de intervenção em consulta ao proprietário.

Para comparação, o gerador anterior #600 em tema claro com acento #7047c8 produz nav #1b1729, page #f6f6f9, success #00603a/#e2f4e8, warning #6c4800/#f8eddd, danger #8d2521/#fee9e6, info #00518f/#e3f0fe e remove bg-gradient. Esses valores são saídas do gerador, não captura de CSS computado.

## Provas necessárias (antes de implementação e antes de liberação)

- RED: confirmar regressões de fidelidade da versão rejeitada, preservando a imagem/DOM baseline; testes que demonstram remoção de gradientes e neutralização dos indicadores. Não tratar o sucesso dos testes anteriores como prova de identidade.
- GREEN: testar conversão/gamut; restauração exata da baseline; preservação de papel, alpha e gradiente; cromaticidade sem redução não justificada; contraste de texto normal 4,5:1, texto grande 3:1, componentes informativos 3:1 quando aplicável; separar níveis de conformidade. Testar distância perceptual entre presets em papéis comparáveis. Definir limiares após avaliar baseline e variações com o proprietário. Não rebaixar testes existentes para aprovar uma estética.
- Browser: CSS computado de dashboard, sidebar, carteira, competências, Prontuário, Pendências, Inventário, modais e alertas. Claro/escuro, desktop/mobile e perfis relevantes. Comparar posições/dimensões, ordem, conteúdo, ícones, gradientes e papéis cromáticos (exceto preferências explícitas). Capturas lado a lado, mesmo viewport/estado/dados sintéticos. Verificar keyboard, foco e restaurar padrão, persistência local, ausência de requisições de escrita causadas pelo painel.
- Comandos do repositório: `node --test tests/unit/<teste-do-motor>.test.js`, `npm run test:unit`, `npm run test:readiness`, `npm run test:e2e`, `npm run test:visual`, gates autenticados com Supabase descartável quando pertinente. Não usar Production como fixture. Evidência por SHA e não apenas por conclusão de workflow.
- Aceite: mostrar a candidata no Preview, comparar lado a lado com referência e obter aprovação expressa da aparência e autorização de publicação para o SHA. Somente depois resolver integração e deploy Production. Rollback da aparência não deve tocar banco.

## Estado da execução

Investigação de fonte e cálculo de amostras concluídos neste checkpoint. Não há motor novo implementado, testes RED/GREEN executados no repositório ou nova revisão visual validada em navegador. O próximo ato é decidir a intensidade de harmonia (A/B ou ajuste solicitado) e realizar inventário de cores computadas para preparar a branch exclusiva do motor. A documentação desta revisão não aprova nenhuma publicação, nem abre outros assuntos de infraestrutura.
