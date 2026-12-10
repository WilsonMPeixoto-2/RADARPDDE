# RADAR PDDE — Evolução do motor cromático V3
**Handoff para Codex | 10/12/2026 | Proposta autorizada para continuidade em Preview**

> **O objeto desta entrega é o plano detalhado, com as ilustrações e a passagem de contexto. Nenhum código da V3 foi implementado.** O proprietário solicitou salvá-lo no repositório remoto para continuar a execução no Codex.

## 0. Ponto de retomada e autoridade

- Candidata que o proprietário avaliou: PR [#606](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/606), commit imutável `8a89db45b5ad75a936300bdd12287aa0fcef0d3e`, branch `feat/color-engine-v2-preview-20261209`.
- [Preview V2 avaliado](https://radarpdde-c844qbrbi-wilson-m-peixotos-projects.vercel.app), deployment `dpl_EnH66E9YvXLHddyrMyR2z24m7NwB`. Não sobrescrever essa referência de comparação. Usa dados fictícios locais, sem Supabase institucional.
- Production restaurada: `7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c` (domínio radarpdde-fix.vercel.app). Na conferência anterior, READY. Revalidar ao vivo antes de qualquer integração.
- PR #606 está empilhado sobre #605 (governança visual) e #602 (conciliação do rollback), ambos ainda abertos. Em 10/12 a `main` estava em `fdfcd4ce7da2e8787360ccf716142c0528bb430b` (merge do #600 rejeitado). **Não partir de main indiscriminadamente; não fundir #600/#601/#602/#605/#606 nem publicar Production por este handoff.**
- Ler [AGENTS.md](../../../AGENTS.md) e sua sequência canônica, [CURRENT_STAGE](../../CURRENT_STAGE.md), [README histórico](README.md), [CANDIDATA](CANDIDATA.md), [decisão de autoridade de design](../../DECISION_LOG.md#diretriz-do-proprietário--preservação-visual-e-autoridade-de-design-09122026), [gate humano de frontend](../../reference/FRONTEND_USER_VALIDATION_GATE.md).
- A branch documental `docs/color-v3-handoff-20261210` deriva do SHA V2 avaliado para preservar o código e o Preview aprovados. A entrega desta documentação não promove ou substitui deployment. O Codex pode partir desta branch, com uma nova branch de trabalho derivada e Preview próprio; não modificar refs de outras frentes. Se mudar o nome da branch experimental, revisar explicitamente o guard de build e a política de deployment descritos na seção 8, mantendo a proteção.

## 1. Feedback literal e interpretação

Em 10/12/2026, o proprietário informou:

> Ok, dessa vez temos muitos pontos positivos. Gostei da transição e da qualidade das 6" opções de cores. Isso devemos manter. Acho inclusive que podemos explorar um pouco mais de tonalidades dentro do roxo /lilás na paleta principal. O que não gostei? Os botões para gerar versões fria ou acolhedoras não me agradaram. Acho que podemos criar uma barra horizontal na qual o usuário pode aumentar ou diminuir a temperatura das cores ou o brilho e intensidade cromática ou algo assim. O botão fica muito escondido. Um outro projeto meu colocou um botão escrito "aparência". Acho que podemos fazer algo assim. As cores utilizadas devem ter o máximo de qualidade e beleza possível

Após a proposta de plano, confirmou: "Sim, faça isso". Em seguida pediu: "Salve a proposta detalhada inclusive as imagens, no repositório remoto para eu continuar a execução com o Codex".

### Decisões e grau de aprovação

| Elemento | Decisão | Limite da autorização |
| --- | --- | --- |
| Seis tonalidades V2 | **Preservar integralmente** | Âncoras, composição, transições percebidas e aspecto já elogiado no centro neutro. Não recalcular com novos parâmetros de modo a perder o resultado. |
| Mais nuances de roxo/lilás | Explorar | Três novas opções são sugestões experimentais, não escolha definitiva de cor nem quantidade fechada. |
| Fria/acolhedora | Substituir os botões discretos por barra horizontal contínua | Suavidade, previsibilidade, temperatura central fiel à V2; não amarelar nem descolorir. |
| Luminosidade e intensidade cromática | Estudar separadamente | Não inserir ambos na interface final por suposição; mostrar opções concretas e obter aprovação se houver alteração material. |
| Acesso ao painel | Botão com ícone + texto **Aparência** | Referência do Pesquisa Consolidada; preservar localização, controles vizinhos, ordem e organização. Só adaptações responsivas necessárias. |
| Qualidade artística | Máxima beleza, contraste, harmonia, profundidade, vibração | Métrica é restrição, não substituto de revisão estética. |
| Resto da interface e regras | Preservar | Não refatorar por oportunidade tipografia, layout, navegação, design da informação, ícones, fluxos, dados, permissões ou negócio. |
| Publicação | Somente novo Preview isolado para avaliação | Nenhuma autorização de produção; revisão humana do resultado composto e autorização específica de publicação exigidas. |

Feedback anterior: rejeitou as opções A/B quase indistinguíveis e o amarelamento de "Acolhedora"; rejeitou neutralização dos botões, ícones e sidebar do #600. Não ressuscitar essas direções. O elogio à V2 não equivale a aceite de toda a implementação nem autorização de deploy final.

## 2. Paleta institucional — preservar as seis e explorar novas nuances

![Paleta original e três sugestões](imagens-v3/01-paleta.svg)

| Estado | ID sugerido/atual | Rótulo | Âncora sRGB |
| --- | --- | --- | --- |
| Preservar V2 | original | Original RADAR | #7c3aed |
| Preservar V2 | lavender | Lavanda luminosa | #7352ad |
| Preservar V2 | amethyst | Ametista | #8e35ac |
| Preservar V2 | deep | Roxo profundo | #4c287e |
| Preservar V2 | indigo | Índigo violáceo | #4f46c9 |
| Preservar V2 | orchid | Orquídea | #a21caf |
| Explorar | blue-lilac | Lilás azulado | #7771cf |
| Explorar | imperial-violet | Violeta imperial | #5727b0 |
| Explorar | mauve | Roxo malva | #955e91 |

As seis primeiras são as âncoras efetivamente implementadas em V2. Os três novos hex são amostras do plano apresentado, não cores finais de botão garantidamente contrastantes. Testar a distância perceptual (Delta E OK) em **papéis comparáveis**, incluindo acentos efetivos, estados e sidebar, e resolver proximidades com Índigo, Lavanda e Roxo profundo sem eliminar cores aprovadas. Não prometer distinção com base só no hex. Se houver necessidade de corrigir a luminosidade do foreground/botão por contraste, mostrar a verdadeira amostra renderizada e documentar diferença entre cor de inspiração e cor aplicável. Não alterar a âncora aprovada para forçar uniformidade.

Motor deve gerar uma família inteira coerente a partir da cor selecionada, respeitando os degraus originais de luminosidade e cromaticidade em gradientes, bordas, texto, controles, fundos, ícones e destaques; proteger famílias de estados e cores de marcas/integrações como Excel. Não converter todos os elementos na mesma cor.

## 3. Controle contínuo de temperatura

![Barra horizontal e três amostras da composição](imagens-v3/02-temperatura.svg)

A ilustração é **conceitual**, reproduz a demonstração simplificada do plano com fundo, cartão, campo, três estados semânticos e CTA. Não é screenshot do RADAR nem saída de cálculo do motor V3. Valores de exemplo:

| Papel | Fria (extremo de amostra) | Original | Acolhedora (extremo de amostra) |
| --- | --- | --- | --- |
| Página | #e8edfb | #f8f7fc | #f7e9f1 |
| Cartão | #f3f6ff | #ffffff | #fff6fa |
| Campo | #e4e9f9 | #f1ecf9 | #f4e1ed |

A demonstração original usou mistura simples de RGB entre os extremos apenas para visualização; **não copiar essa interpolação como implementação**. O motor real deve operar no OKLCH/OKLab, com composição alfa e mapeamento para gamut. Ilustração preserva os exemplos fictícios Aprovadas 42, Pendências 18, Inaptas 5, e não corresponde a números institucionais. O ponto central preserva a cor escolhida na paleta V2 na temperatura neutra. Em Original RADAR + centro, as declarações originais devem continuar intactas. Ao mudar de preset, o valor de temperatura permanece, salvo restauração explícita. Escala proposta de -100 a +100 (0 = Original), controle deslizante real com rótulos Fria / Original / Acolhedora, indicador de valor, teclado, toque, foco e reset de temperatura. O valor +67 visto como estado de interação na demonstração não é aprovação de valor padrão ou de limite técnico.

### Contrato matemático proposto

1. Normalizar uma preferência numérica finita e limitada (sugestão: -100..100), mantendo compatibilidade com o armazenamento local V2 `radar_pdde_appearance_v2_preview`. Migrar `tone=neutral/cool/warm` com regra explícita e reversível (neutral → 0; decidir e testar equivalentes dos extremos V2), sem modificar acento, modo, densidade ou tamanho. A interface não deve ter dois controles conflitantes para temperatura. Preferências inválidas regressam ao centro seguro.
2. Calcular a cor base a partir da família e do papel V2; no centro retornar exatamente a saída V2 (preferencialmente identidade sem escrita quando original). Para valores não nulos, interpolar suavemente no espaço perceptual por magnitude, considerando matiz angular de menor caminho ou OKLab vetorial quando C próximo de zero; mapear gamut reduzindo C só quando necessário. Limites por papel, luminosidade e tema, não deslocamento global. Os parâmetros numéricos devem ser calibrados com evidência renderizada, não considerados aprovados por este plano.
3. Superfícies frias: subtons azulados/violáceos; acolhedoras: rosados/violáceos (não amarelo, bege ou sépia). Preservar a hierarquia cartão/página/campo, sem aproximar artificialmente seus níveis. Textos, estados semânticos, botões, ícones de dashboard e gradientes devem manter papel, contraste, distinção e vida; alterações coordenadas somente se necessárias e justificadas.
4. Contrastes sobre as superfícies reais, incluindo alfa, gradiente e sobreposições; preservar estados hover, active, disabled e focus. WCAG para texto normal 4,5:1, grande 3:1 e componentes/estados informativos 3:1 quando aplicável; preservar contraste original quando possível. Não confundir pares sintéticos com certificação de toda a aplicação.
5. Aplicar em tempo real sem travar a interface ou acumular deriva (sempre partir de declarações originais). Agrupar atualizações rápidas com requestAnimationFrame ou mecanismo equivalente; persistência controlada; respeito a prefers-reduced-motion. Medir frames, tempo de interação e estabilidade de geometria. Evitar reescrita de propriedades de layout, seletor global de neutralização, filtro CSS ou indiscriminada redução de C.
6. Restaurar temperatura central sem mexer em acento ou modo. Restaurar aparência padrão recupera Original + centro, densidade/tamanho padrão, sem redefinir indevidamente o modo claro/escuro selecionado. Não tocar dados operacionais ou credenciais.

## 4. Outros eixos — estudo futuro e independente

![Controles avançados propostos](imagens-v3/03-controles-avancados.svg)

- Temperatura: fria ↔ acolhedora, primeira entrega.
- Luminosidade: profunda ↔ luminosa, altera L de modo coordenado, preservando leitura e hierarquia. Não tratar como brilho global de tela nem aplicar filtro brightness.
- Intensidade cromática: suave ↔ vibrante, controla C por papel e gamut, sem apagar estados.
- Contraste: proteção automática, não ajuste livre que possa violar legibilidade.

Começar pela temperatura. Estudar luminosidade e intensidade em amostras comparáveis separadas (padrão, extremos e combinações) e apresentar ao proprietário antes de torná-las parte do produto. Não vincular automaticamente os eixos nem inventar opção de design não aprovada.

## 5. Acesso ao painel

![Comparação do botão atual com a proposta](imagens-v3/04-botao-aparencia.svg)

Referência visual fornecida pelo proprietário (outro projeto, Pesquisa Consolidada, recorte apenas do controle):

![Botão Aparência da Pesquisa Consolidada](imagens-v3/05-referencia-pesquisa-consolidada.webp)

Usar o mesmo princípio de encontrabilidade: ícone de paleta + texto **Aparência**. Não copiar a cor verde ou o design geral do outro projeto. Reusar o estilo do RADAR e o ícone existente; manter o ponto de entrada atual junto ao alternador claro/escuro, preservar todos os demais controles. No celular, testar espaço real, leitura, toque, quebra/encaixe e ausência de colisão/overflow. Se houver conflito material com o header original, apresentar alternativas ao proprietário em vez de reorganizar unilateralmente. Manter nome acessível, foco e comportamento do diálogo, inclusive ESC e retorno do foco ao acionador. A posição/dimensões de outros elementos não mudam por padrão, salvo o ajuste mínimo e explícito para acomodar o novo rótulo; documentar esse ajuste e compará-lo no Preview. Não esconder o texto em breakpoints estreitos por padrão.

## 6. Engenharia cromática e arquivos de entrada

**Complementação tecnológica aprovada para avaliação/implementação em Preview (10/12/2026):** ler integralmente a [Especificação tecnológica V3](ESPECIFICACAO_TECNOLOGICA_V3.md) antes de iniciar. Ela acrescenta CSS Color 4/5, OKLCH nativo, Relative Color Syntax, color-mix em OKLab/OKLCH, @property, comparação de Local MINDE/EdgeSeeker/Ray Trace, referência independente Color.js, P3 experimental com fallback sRGB, WCAG 2.2 + APCA complementar, benchmarks e gates de adoção. Preservar os valores aprovados no centro da temperatura. Não confundir recurso em rascunho com suporte universal nem impor mudanças estéticas por novidade técnica.

| Técnica | Finalidade |
| --- | --- |
| OKLCH e OKLab | Uniformidade perceptual; interpolação e distância comparáveis |
| Gamut mapping | Evitar clipping/distorção; preservar L/h, reduzir C só quando preciso |
| Delta E OK | Evidência de diferença entre presets e temperaturas; não certifica beleza |
| Harmonia cromática | Relações coerentes entre famílias de cor; proteger semântica |
| Contraste adaptativo | Legibilidade e hierarquia com pares reais e fundos efetivos |
| Interpolação contínua | Suavidade visual e controle fino |
| Composição alfa | Preservar transparência, sombras, camadas e gradientes |

Leitura inicial de código no SHA da referência:

- `src/domain/radar-color-v2.js`: PRESETS, DEFAULTS, normalize, toLch/fromLch, contrast/distance/transform, inventário de cores, superfície, semântica e cache por preset. Temperatura atualmente categórica em colorFor; preservar transformação neutra e anchors.
- `src/integration/radar-color-v2-layer.js`: coleta de declarações CSSOM das folhas permitidas, valores originais e prioridade, rescan de CSS dinâmico, restore. Rever cobertura e estabilidade de CSSOM; não transformar propriedades geométricas, urls ou folhas externas. Limites conhecidos: estilos inline e cores não inventariadas.
- `src/integration/radar-color-v2-panel.js`: preferências, modo, persistência, diálogo, choices, trigger adjacente ao tema, reset e amostra. Criar range com rótulo/valor acessível em vez da escolha categórica. O painel é aprovado quanto à organização; não redesenhá-lo.
- `src/styles/radar-color-v2-panel.css`: CSS do painel. Escopo restrito ao novo controle/entrada; preservar CSS base. Verificar classes específicas e media queries, modo escuro e tamanhos.
- `scripts/build-vercel.mjs`, `vercel.json`, `src/integration/human-ux-preview-demo.js`: guard fail-closed, fixture local fictícia e isolamento do Preview. Não alterar regras de operação nem abrir produção.
- `tests/unit/radar-color-v2.test.js`, `tests/unit/radar-color-v2-layer.test.js`, `tests/unit/radar-color-v2-preview-policy.test.js`, `tests/support/color-v2-built-preview.js`, `tests/e2e/radar-color-v2-preview.spec.js`: expandir regressões, sem relaxar as existentes.
- CSS de referência: `styles.css`, `src/styles/painel-controlador-expressiva.css`, `sidebar-prontuario-polish.css`, `global-visual-polish.css`, `desktop-basic-monitors.css`, `layout-responsive-2026.css`, `mobile-responsive.css`, `prontuario-operational-ux.css`. Conferir cascata real antes de concluir.

## 7. Critérios obrigatórios de aceite

- [ ] Seis tonalidades V2 preservadas **no centro da temperatura**, incluindo transições percebidas; prova por pares CSS computados e screenshots V2/V3 com mesmo estado, viewport, fontes e fixture.
- [ ] Novas tonalidades realmente distintas, com âncoras/amostras coerentes e contraste adequado; comparar as nove propostas nas telas reais, sem trocar as seis aprovadas. As propostas novas precisam de aceite humano.
- [ ] Controle contínuo acessível, com centro exato, extremos sem amarelecimento, perda de cromaticidade ou nivelamento dos fundos. Testar passos e continuidade, teclado/setas/Home/End, foco, toque, label, reset específico e geral, armazenamento e recarga.
- [ ] Gradientes, sombras, transparências, ícones e papéis semânticos preservados; hierarquia e legibilidade em claro e escuro.
- [ ] Layout e componentes existentes conservados. Comparação estrita de posições/dimensões no corpo da UI para alterações exclusivamente cromáticas; comparar acomodação do rótulo no header separadamente e justificar diferenças mínimas.
- [ ] Dashboard, Carteira, Competências, Prontuário, Pendências, Inventário, modais, alertas, estados e perfis relevantes, desktop e mobile, sem clipping/overflow. Medir contraste computado e composição alfa; gradientes/overlays precisam inspeção real.
- [ ] Preferências locais, compatibilidade/migração V2, modo preservado, reset exato e restauração ao reabrir; nenhuma escrita de dados operacionais originada pelo painel, nem conexão institucional na candidata.
- [ ] Sem regressões funcionais, com provas RED/GREEN, suíte focada e integral, evidência por SHA e aprovação visual humana. Não declarar aprovado quando só retry passou ou quando artefatos não foram guardados.
- [ ] Novo Preview isolado, sem alteração Production, com link/commit imutável e resumo transparente de diferenças, riscos e limitações. Nenhum merge automático.

## 8. Sequência de execução pelo Codex

Integrar às etapas abaixo as fases T0–T6 e os critérios de adoção da [especificação tecnológica complementar](ESPECIFICACAO_TECNOLOGICA_V3.md#8-gates-adicionais-e-ordem-de-execução-codex). Os resultados experimentais determinarão a estratégia efetiva de gamut e a adoção dos recursos progressivos; nenhuma biblioteca de runtime é imposta.

| Fase | Ação e evidência |
| --- | --- |
| 1 | Conferir os refs remotos e o deployment; ler governança e estado. Partir de V2 avaliada. Capturar baseline por preset, modo, viewport e componente. Reproduzir instabilidade de geometria descrita abaixo. Não alterar branch oficial. |
| 2 | Escrever testes RED de normalização/migração, identidade no centro, continuidade, gamut, hierarquia, semântica, contraste e reset. Implementar temperatura em OKLCH; garantir performance e preservar transição. GREEN com testes reais. |
| 3 | Experimentar três novas famílias, avaliar distâncias e contraste; preservar as seis. Se necessário apresentar opções comparáveis antes de definir tons materiais. |
| 4 | Substituir controle de temperatura e identificar o acesso Aparência, sem redesign. Revalidar acessibilidade, persistência, modo, responsividade e organização. |
| 5 | Refinar engenharia e cobertura pelas telas reais. Proteger marca/semântica, mapear valores computados e documentar lacunas. Fazer comparação renderizada da baseline e candidata. |
| 6 | Executar regressões focais e integrais, repetir teste geométrico para diagnosticar e eliminar flakiness. Anexar evidências vinculadas a SHA. |
| 7 | Publicar somente Preview isolado, oferecer comparação ao proprietário. Registrar aprovação, rejeição e alterações solicitadas. Eventuais eixos avançados em rodada independente. Não publicar Production. |

Comandos verificados no package.json da V2:

```sh
node --test tests/unit/radar-color-v2.test.js tests/unit/radar-color-v2-layer.test.js tests/unit/radar-color-v2-preview-policy.test.js
npm run check
npm run test:unit
npm run test:integration
npm run test:readiness
npx playwright test tests/e2e/radar-color-v2-preview.spec.js --project=desktop-chromium
npm run test:e2e
npm run test:visual
```

Executar conforme ambiente, Docker e dados fictícios; não presumir disponibilidade de credenciais ou declarar sucesso sem log. Incluir cenários próprios de mobile (config/projetos vigentes a conferir) e escuro. Preservar gates existentes.

**Proteção do Preview:** o build V2 contém uma branch experimental exata e exige alvo Vercel `preview`, ambiente/runtime Preview local, Supabase desabilitado e credenciais ausentes; verifica sanitização do app publicado, dados fictícios e perfis locais. `vercel.json` mantém `git.deploymentEnabled` = `{"*":false,"main":true}`, com exceção temporária do Ignored Build Step apenas para ref experimental e ambiente Preview. Se abrir branch V3 com novo nome, ajustar guard, allowlist estrita e testes de política de forma coerente **somente na candidata**, mantendo recusa de Production e branches não autorizadas, e verificar o artifact construído. Não alterar configuração global de Vercel, não reduzir teste para liberar build, não promover Preview a Production. Remover scaffolding temporário/reconciliar #602/#605 quando autorizado, separadamente. Não usar dados institucionais como fixture.

## 9. Estado técnico e bloqueios conhecidos

- Build V2 em `8a89db45b5ad75a936300bdd12287aa0fcef0d3e`: READY; 1.657 testes unitários aprovados, zero falhas. [Readiness](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48446045194): 1.657 unitários + 8 integração, ambos sem falhas; job readiness e migration-smoke aprovados. Supabase local: verificações executadas passaram, falha de upload de artefato. Excel SME, Lighthouse e retificação também tiveram falha de armazenamento após verificações executadas.
- **Atenção ao teste geométrico instável:** [log do job desktop 148809952890](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48446045242/job/148809952890), SHA V2: 297 passed, 1 flaky, 101 skipped (14,9 min). O teste específico do motor falhou na primeira tentativa com itens do menu de 42px versus 44px e passou em retry. O job reportou a etapa E2E bem-sucedida, mas a igualdade geométrica ainda não é determinística. A hipótese anterior de corrida de CSS dinâmico/fontes não foi confirmada. Verificar matched rules e cascata de 42/44px, viewport, estabilização de estilos e classes, mudanças de scroll e efeito do diálogo. Reproduzir várias vezes no navegador com mesma fixture e não substituir igualdade exata por tolerância para esconder regressão. Não declarar homologação integral.
- GitHub Actions retornou "Artifact storage quota has been hit", inclusive para o relatório do Playwright. Capturas e traces daquele job não ficaram disponíveis para inspeção. Não apagar evidências históricas nem alterar retenção, cobrança ou desativar uploads nesta frente. Tratar infraestrutura em tarefa separada com autorização.
- O usuário avaliou visualmente o Preview V2 e aprovou as seis cores e transição, mas solicitou as mudanças acima. Isso não aprova a V3, outras escolhas estéticas, a integração dos PRs ou produção.
- O recorte WebP vem da captura do usuário, contém apenas o botão de referência. As quatro imagens SVG reconstituem as ilustrações conceituais do plano de 10/12 e não são prints do RADAR renderizado. Não usar a imagem como prova de implementação.
- Este handoff é documental: nenhuma execução nova do motor, teste de V3, publicação ou alteração de código foi feita para salvá-lo.

## 10. Instrução curta para o Codex

> Continue a evolução cromática do RADAR PDDE a partir do commit V2 `8a89db45b5ad75a936300bdd12287aa0fcef0d3e` e deste handoff, leia AGENTS.md, as referências e ESPECIFICACAO_TECNOLOGICA_V3.md antes de editar. Incorpore as técnicas modernas com validação diferencial, fallback e benchmark conforme essa especificação. Preserve as seis cores e transições aprovadas, explore as três novas opções sem impor uma decisão estética, substitua Fria/Neutra/Acolhedora por range contínuo com centro fiel, sem amarelecimento, e torne o botão Aparência explícito. Faça TDD, diagnostique a instabilidade geométrica, compare o resultado no navegador em desktop/mobile e claro/escuro, preserve dados, layout e semântica. Salve em branch própria, publique somente Preview local isolado e apresente evidências e diferenças para avaliação humana. Não faça merge ou deploy Production nem altere as frentes independentes. Se uma decisão estética material não estiver definida, apresente alternativas concretas antes de alteração abrangente.
