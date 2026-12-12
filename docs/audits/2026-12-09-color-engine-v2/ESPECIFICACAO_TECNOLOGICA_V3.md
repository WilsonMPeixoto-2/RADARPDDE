# RADAR Color Engine V3 — especificação tecnológica complementar
**10/12/2026 | PR #607 | Requisitos de engenharia para implementação em Preview pelo Codex**

Complementa o [handoff ilustrado V3](HANDOFF_V3_CODEX.md) após confirmação expressa do proprietário: "Ok faça isso", em resposta à proposta de incorporar tecnologias cromáticas modernas. Não substitui a governança do #605, não altera as decisões artísticas do handoff, não autoriza release nem instala dependências. V2 avaliada: `8a89db45b5ad75a936300bdd12287aa0fcef0d3e`. As técnicas a seguir são requisitos de avaliação/engenharia e propostas de arquitetura; nenhuma foi executada ou homologada nesta atualização documental.

## 1. Diagnóstico verificável da V2

No SHA da V2, `src/domain/radar-color-v2.js` usa matrizes OKLab/OKLCH próprias, distância euclidiana no OKLab (Delta E OK), luminância relativa sRGB e contraste WCAG, 24 iterações de busca binária de cromaticidade para reduzir cores fora do gamut sRGB mantendo L/h, e serialização hexadecimal de oito bits. Há cache por acento, inventários explícitos de cores e proteção de alguns pares semânticos. A temperatura é categórica, não contínua. O algoritmo preserva a cor original quando a mudança não é solicitada; não é um mapeamento Local MINDE (não mede a diferença perceptual da solução recortada dentro da busca). A cobertura atual de contraste não é certificação WCAG do site.

A camada `src/integration/radar-color-v2-layer.js` inventaria e modifica declarações CSSOM de folhas permitidas, guardando valor e prioridade; usa requestAnimationFrame para refresh agendado e observa carregamento de folhas. Porém setPreferences aplica a camada sincronicamente, ponto que precisa de medição com slider. A transformação reconhece hex e RGB/RGBA legado, não todos os formatos CSS modernos. O painel possui amostra com composição de fundos, mas não análise geral de gradientes. `src/styles/radar-color-v2-panel.css` usa color-mix em sRGB, variáveis CSS, unidades dinâmicas de viewport, forced-colors. Nenhum Color.js está declarado no package.json de referência. Não há saída wide-gamut explícita.

| Recurso | V2 | Direção para V3 |
| --- | --- | --- |
| OKLab/OKLCH, Delta E OK | Cálculo próprio | Manter coordenadas float durante o cálculo; validação diferencial |
| Gamut | Busca binária sRGB | Comparar Local MINDE, EdgeSeeker e Ray Trace contra baseline |
| Saída | Hex/RGB(A) sRGB | Fallback determinístico e caminho CSS nativo OKLCH progressivo |
| Mistura | Algumas expressões em sRGB | Avaliar OKLab e OKLCH por papel, não substituição global |
| Relative Color Syntax | Não explorado pelo motor | Derivações locais de tokens cromáticos |
| CSS @property | Não usado pelo motor | Tipagem e interpolação de propriedades novas |
| Display P3 | Ausente | Experimento opcional, condicionado a gamut, suporte e aceite |
| WCAG | Pares de referência e amostra | AA aplicável, incluindo fundos e estados reais |
| APCA | Ausente | Diagnóstico complementar, não gate normativo |
| Atualização | Presets/tone categórico | Slider contínuo, coalescência por frame, custo medido |

## 2. Arquitetura alvo — um modelo, saídas progressivas

```mermaid
flowchart TD
    A[Preferências locais: acento e temperatura] --> B[Modelo de cores por papel]
    B --> C[OKLCH e OKLab em precisão de ponto flutuante]
    C --> D[Harmonia e limites semânticos]
    D --> E[Mapeamento de gamut por destino]
    E --> F[Contraste e validação da cor final]
    F -->|Se necessário: ajuste limitado ou fallback| D
    F --> G[Saída sRGB de referência]
    F --> H[CSS nativo OKLCH com suporte verificado]
    F --> I[Display P3 experimental com suporte e aceite]
    G --> J[Camada cromática localizada]
    H --> J
    I --> J
    J --> K[Interface original e painel existente]
```

Separar conceitualmente preferência, cor de origem, função semântica, cor calculada, estratégia de mapeamento, validação, serialização e aplicação. Esta é uma arquitetura proposta, não obrigação de criar módulos de arquivo adicionais nem um novo framework. Evitar dois motores divergentes em JS e CSS: a regra de negócio cromática e os limites de contraste têm uma fonte de verdade. Delegar ao CSS derivações e interpolação que forem demonstravelmente equivalentes à política do motor. Testar o resultado no navegador, não apenas a string produzida.

Invariante superior: as seis opções V2 no centro de temperatura permanecem como foram elogiadas. Original + neutro continua restaurando as declarações originais sem recalcular a identidade. A via nativa e o gamut experimental não podem alterar silenciosamente essa referência. Qualquer divergência perceptível é proposta a comparar no Preview. Não modificar fluxos, geometria, dados, layout, ícones ou tipografia fora do escopo explícito. Não introduzir filtros globais, efeitos HDR, framework de CSS, redesign ou biblioteca de tema genérica.

## 3. CSS moderno nativo — adoção por capacidade, não por número de versão

CSS evolui por módulos. A fonte técnica verificada é CSS Color 4, Candidate Recommendation Draft de 07/12/2026, e CSS Color 5, Working Draft de 04/12/2026. O fato de uma função constar em rascunho não implica disponibilidade uniforme nos navegadores. As funções básicas de OKLCH e mistura possuem suporte amplo segundo MDN; os recursos específicos e versões reais precisam de teste.

### 3.1 OKLCH e OKLab como valores de saída

Preservar coordenadas e alfa em precisão de ponto flutuante no domínio; arredondar apenas na serialização final. Suportar parse/validação de sintaxe moderna e legado quando necessário, usando uma rotina correta de parsing, não ampliar regex indiscriminadamente. Separar espaço de cálculo de espaço de saída. Preservar a cor original em todos os caminhos de fallback e os limites de contraste. Em particular, oklch() não significa automaticamente que a tela é P3, e manter precisão não recupera cores já perdidas em sRGB.

### 3.2 Relative Color Syntax e color-mix

Testar derivações controladas com `oklch(from var(--base) l c h / alpha)`, e misturas `color-mix(in oklab, ...)` para interpolação de coordenadas retangulares ou `color-mix(in oklch shorter hue, ...)` para um caminho polar deliberado. OKLab tende a ser útil perto do eixo neutro; OKLCH facilita controlar matiz e cromaticidade. Escolher espaço e caminho de matiz por papel e intenção; tratar matizes ausentes/sem significado próximo de C=0, ângulos 359°→0°, alpha premultiplicado e gradientes. Mistura perceptual não garante contraste ou saturação alta em todo caso. Não converter color-mix legado, gradientes existentes, ou toda a folha indiscriminadamente: mudança de interpolação pode modificar a composição aprovada.

### 3.3 CSS Properties and Values API

Avaliar `@property` ou `CSS.registerProperty()` para variáveis novas e prefixadas (por exemplo, temperatura numérica e acentos tipados como color), respeitando inicialização, herança, valores inválidos e namespace. Só animar propriedades cromáticas necessárias; preservar as transições aprovadas. Não aplicar transition: all. Evitar iniciar animação longa a cada evento do slider; durante arraste acompanhar a entrada, estabilizar ao término e preservar prefers-reduced-motion. Registro não garante execução exclusiva em compositor/GPU; medir recalculação, pintura e frames reais.

### 3.4 Exemplo conceitual de fallback

Fragmento abaixo é apenas ilustração de técnica, não paleta final, não substituição do CSS do RADAR. Valores da variável de exemplo não constituem aprovação estética. Na integração efetiva, tokens e caminhos devem ser limitados ao painel/camada nova e receber valores validados pelo motor:

```css
@property --radar-demo-temperature {
    syntax: "<number>";
    inherits: true;
    initial-value: 0;
}
.radar-demo-color {
    --radar-demo-accent: #7c3aed;
    --radar-demo-mix-weight: 10%;
    background-color: var(--radar-demo-accent);
}
@supports (color: oklch(0.54 0.24 293)) {
    .radar-demo-color {
        --radar-demo-accent: oklch(0.54 0.24 293);
    }
}
@supports (color: oklch(from red l c h)) {
    .radar-demo-color {
        --radar-demo-related: oklch(from var(--radar-demo-accent) l c h / 0.12);
    }
}
@supports (color: color-mix(in oklab, red, blue)) {
    .radar-demo-color {
        --radar-demo-tint: color-mix(in oklab,
            var(--radar-demo-accent) var(--radar-demo-mix-weight), white);
    }
}
```

Usar CSS.supports() e @supports para a sintaxe efetivamente emitida; para custom properties, não presumir que teste de uma variável comprova suporte ao valor de cor consumido. Evitar declaração válida na análise sintática porém inválida no valor computado por var(). Testar cada fallback com o aprimoramento desligado, e casos reais nos navegadores. Manter caminho sRGB mesmo sem suporte a relative colors, @property ou P3. Não exigir contrast-color(), light-dark(), custom ICC profiles, device-cmyk(), HDR ou funções de rascunho só porque são modernas: a adoção depende de utilidade e preservação do comportamento. contrast-color() não substitui otimização de contraste multi-papel.

## 4. Gamut mapping — estudo comparativo obrigatório

A seção 14.2 de CSS Color 4 descreve três estratégias de mapeamento SDR para gamuts RGB, visando limitar a perda cromática na região de L/h. Implementações de navegador podem selecionar algoritmos diferentes. CSSOM/computed style não necessariamente expõe a cor fisicamente apresentada após mapeamento. Por isso, usar referência matemática independente e evidência renderizada; não alegar conformidade só por comparar strings CSS.

| Método | Papel na V3 | Verificação |
| --- | --- | --- |
| V2: busca binária de C | Baseline e fallback preservado | Reproduzir exatamente as seis famílias no centro |
| Binary Search com Local MINDE | Primeira referência de qualidade para candidatos fora do gamut | Comparar Delta E OK, mudança de L/h e perda de C |
| EdgeSeeker | Alternativa geométrica com tabela de consulta (LUT) | Medir custo de inicialização, memória e latência |
| Ray Trace | Alternativa geométrica iterativa | Medir erro perceptual, consistência temporal e custo |
| Clipping RGB isolado | Controle negativo para comparação | Não escolher como estratégia geral só por ser rápido |

Local MINDE usa uma comparação perceptual local entre a cor candidata e a versão recortada, podendo evitar redução excessiva de C perto da fronteira. EdgeSeeker e Ray Trace são alternativas modernas de cálculo mais geométrico. Não presumir que uma delas é superior em todas as situações. Não implementar três algoritmos no runtime sem necessidade: fazer um pequeno benchmark controlado primeiro, escolher a estratégia pelo resultado, documentar versão, parâmetros, corpus, tempo e tradeoffs. Uma cor já dentro do gamut de destino não deve ser alterada pelo mapeador. Valores inválidos devem ser tratados antes da conversão. L/h, proximidade ao gamut, gradientes e limites de contraste devem ser reavaliados depois de mapear e serializar.

### 4.1 Referência externa: Color.js

Color.js v0.7.1 é a versão estável indicada no site oficial e nas releases verificadas em 10/12/2026. Usá-la inicialmente como oráculo de testes/benchmark, não como dependência de runtime obrigatória. Conferir de novo release, documentação, licença, vulnerabilidades e API na execução, instalar somente a versão exata avaliada e atualizar lockfile se o agente decidir incorporá-la. Não presumir nomes de métodos ou disponibilidade de algoritmos a partir do draft CSS; consultar a API e os testes da versão efetivamente usada. A opção de gamut `css` documentada usa a busca perceptual; outras variantes devem ser verificadas na release. Avaliar importação modular e tamanho do bundle se houver motivo real para runtime. Nenhum CDN remoto, upgrade amplo de dependências ou troca automática do motor próprio faz parte deste plano. Se a biblioteca não puder ser utilizada, registrar a limitação e comparar contra vetores de referência W3C/WPT de forma reproduzível.

### 4.2 Corpus e relatório

Cobrir as seis âncoras aprovadas, três propostas, inventário cromático V2, pares semânticos, gradientes com vários stops, alpha, neutros, cores escuras e claras, fronteiras de sRGB e P3, valores com hue circular, C=0, L próximo a 0/1 e entradas inválidas. Acrescentar testes de propriedades com a dependência fast-check já existente, usando seed registrado. Medir ida/volta, Delta E OK entre saídas, perda relativa/absoluta de C, erro de L/h quando significativo, percentual in-gamut, estabilidade de mapeamento e tempo p50/p95/max com warmup e ambiente identificado. Separar erro de conversão float de quantização de saída. Limiar proposto de distinção entre presets deve respeitar o teste V2 existente (0,035 nas âncoras comparáveis), mas distância matemática não basta; JND de um algoritmo não é limite universal de beleza/identidade. Provar visualmente as novas opções. Anexar tabela e metodologia ao PR, não decidir por uma média isolada.

## 5. Display P3 — enriquecimento experimental, não requisito estético

Display P3 é gamut RGB mais amplo que sRGB; ambos são SDR neste plano. A proposta é permitir que uma cor cuidadosamente escolhida e validada seja exibida sem uma redução prematura para sRGB em tela capaz, não adicionar saturação a toda a interface. As âncoras existentes já são definidas em sRGB: a conversão fiel de uma cor sRGB para P3 não a torna mais viva. Qualquer cor realmente fora de sRGB constitui nova proposta cromática a avaliar.

Usar fallback sRGB validado, mais uma variante wide-gamut explícita somente sob `@media (color-gamut: p3)` e `@supports (color: color(display-p3 0.5 0.2 0.7))` (ou testes equivalentes no JS). Detecção é capacidade aproximada, não calibração nem prova de reprodução física. Não simular suporte para forçar uso em tela incompatível. Comparar em dispositivo efetivamente P3 quando possível, além de telas sRGB e emulação de capacidade no browser. Registrar ambiente, perfil/formatos de captura e limites: prints convertidos para sRGB podem perder o efeito wide-gamut; emulação testa código, não qualidade física. Se não houver tela apropriada, manter experimento desligado por padrão e declarar pendência. Preservar as seis opções aprovadas, sem exigir P3 para uso normal. Validar transição, fallback, claro/escuro, semântica, contraste e exportações/canvas quando afetados. Não alterar dados, marca ou estados para explorar gamut.

## 6. Contraste, legibilidade e qualidade artística

A WCAG 2.2 AA continua a referência aplicável ao projeto: SC 1.4.3 para texto normal (4,5:1), grande (3:1), observadas as exceções; SC 1.4.11 para componentes/objetos gráficos informativos (3:1 contra cores adjacentes quando aplicável); SC 1.4.1 para não usar cor como único sinal; foco visível e não oculto quando aplicável. Não arredondar resultados abaixo do mínimo para aprovar; evitar margem apenas no limite numérico. O cálculo V2 usa coeficientes de luminância sRGB. Para uma via P3, usar método colorimétrico coerente com o espaço e a cor efetiva, sem aplicar coeficientes sRGB diretamente a canais P3. Demonstrar separadamente os pares no fallback sRGB e na via P3, registrando conversão, composição e limites do método. A regra cromática deve validar a saída final depois da transformação, gamut, alpha e serialização.

Inventariar foreground/background de verdade, incluindo pseudo-elementos, fundo translúcido, gradiente, seleção, hover, active, foco, overlay, modal, placeholder e contraste do controle de slider. Considerar fundo real ao longo das regiões de texto; não usar apenas média de imagem nem antialiasing da captura como a única prova. Usar axe-core/Playwright já existentes, complementados por medições e inspeção manual para gradientes, ícones e estados não cobertos. Preservar rótulos, símbolos e relações semânticas sem depender da matiz. Não aprovar desaparecimento de destaques ou descoloração sob justificativa de contraste.

**APCA:** estudar como diagnóstico adicional de legibilidade, anotando polaridade, tamanho/peso de fonte e versão da implementação usada. A WCAG 3 ainda é Working Draft (10/09/2026); não atribuir a APCA condição de norma final ou permitir que um bom resultado APCA compense falha WCAG 2.2. Se a evidência divergir, investigar o par visual e registrar, não arbitrar um threshold APCA como requisito legal. A decisão artística final continua humana.

## 7. Desempenho, transições e compatibilidade

- Manter identidade no centro e transformações idempotentes a partir da origem. Cache por identidade da cor/papel, modo, preset, temperatura e destino quando necessário; controlar cardinalidade/memória. Não encadear transformações sobre resultados já transformados.
- Agrupar eventos de input do range em uma aplicação por frame (último valor), evitar revarrer CSSOM ou armazenar preferências a cada pixel desnecessariamente, separar cálculo de leitura/escrita de DOM, preservar estado final mesmo com cancelamento/recarga. Verificar rAF e MutationObserver para evitar realimentação e corrida com folhas dinâmicas.
- Benchmark com a mesma fixture, hardware, viewport e navegador V2/V3; registrar latência de input, p50/p95, long tasks, frames, custo de style/layout/paint e memória. Alvo experimental de 60 Hz (16,7 ms por frame) em dispositivo compatível, não promessa universal; medir gargalos e não piorar a referência sem justificativa. Não transferir trabalho para Web Worker por suposição: medir se há benefício.
- Matriz de testes: Chromium/Edge, Firefox e WebKit conforme infraestrutura homologada, desktop e mobile (incluindo touch), claro/escuro, forced-colors, prefers-reduced-motion, fallback sem recursos modernos, P3 off/on emulado e prova física quando disponível. Verificar funcionalidades reais nos browsers suportados pela instituição; registrar versões e recursos indisponíveis. Playwright WebKit não certifica Safari físico.
- CSS typed variables/relative colors e CSSOM de V2 podem coexistir apenas se a precedência e o reset forem inequívocos. Comparar posições/dimensões antes/depois, não modificar geometria para mascarar o teste flaky. Identificar matched rules de 42/44 px e a causa da corrida antes de declarar estabilidade. Preservar menu, indicadores, sombras, gradientes, transparências, fontes e layout. Acomodação mínima do novo botão Aparência é a única exceção de geometria previamente descrita no handoff.

## 8. Gates adicionais e ordem de execução (Codex)

| Fase | Prova exigida |
| --- | --- |
| T0 — referência | Fixar SHA V2, capturas e CSS computado, reproduzir teste geométrico, guardar corpus e baseline de desempenho |
| T1 — matemática | RED/GREEN da temperatura contínua, centro exato, round trips, alfa e idempotência; validar por referência independente |
| T2 — gamut | Comparar os quatro métodos da seção 4, com vetores e benchmark; registrar escolha e manter fallback |
| T3 — CSS nativo | Implementar progressivamente nas superfícies necessárias; comparar mistura, relative colors, @property, reset e fallback; sem novo redesign |
| T4 — legibilidade | Contraste pós-render por papel e estado; regressões em todas as superfícies afetadas; APCA apenas diagnóstico |
| T5 — expansão cromática | Comparar novas tonalidades e P3 experimental em amostras reais, preservando sRGB; avaliar benefício antes de aceitar alteração estética |
| T6 — homologação | Executar comandos e gates do handoff, evidências por SHA, revisão humana e publicação exclusivamente em Preview isolado |

Critérios impeditivos de promoção: centro V2 alterado sem autorização, diferença de geometria não explicada, significado dos estados perdido, amarelecimento, quebra de fallback, contraste exigido abaixo do mínimo, regressão de interação, instalação de dependência sem revisão, P3 sem comparação apropriada ou teste instável não resolvido. Os recursos avançados devem ser adotados conforme prova de benefício; se um experimento não for vantajoso, manter solução conhecida, documentar resultados e não ampliar escopo. O Codex deve preservar as restrições da seção 8 do handoff para guard de branch, fixture local e Supabase desabilitado, sem tocar Production nem outras frentes. O objeto desta etapa continua exclusivamente documental.

## 9. Referências primárias e documentação técnica (consultadas em 10/12/2026)

1. W3C [CSS Color Module Level 4 — Candidate Recommendation Draft, 07/12/2026](https://www.w3.org/TR/2026/CRD-css-color-4-20261207/), [versão corrente](https://www.w3.org/TR/css-color-4/) e seção [CSS Gamut Mapping](https://www.w3.org/TR/css-color-4/#css-gamut-mapping). Referência de espaços, conversão, interpolação e algoritmos SDR. [Web Platform Tests](https://wpt.fyi/results/css/css-color/).
2. W3C [CSS Color Module Level 5 — Working Draft, 04/12/2026](https://www.w3.org/TR/2026/WD-css-color-5-20261204/), [versão corrente](https://www.w3.org/TR/css-color-5/). Misturas e sintaxe relativa. Não confundir maturidade da especificação com cobertura de browser.
3. MDN [oklch()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch), [color-mix()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/color-mix) e [relative colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Colors/Using_relative_colors).
4. MDN [@property](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40property) e [registro de propriedades](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Properties_and_values_API/Registering_properties).
5. MDN [color-gamut](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/color-gamut). Detecção aproximada de gamut.
6. [Color.js](https://colorjs.io/), [releases](https://github.com/color-js/color.js/releases), [gamut mapping](https://colorjs.io/docs/gamut-mapping). A versão 0.7.1 é uma referência avaliada documentalmente, não fixação permanente de dependência.
7. W3C WCAG 2.2 [Contrast Minimum, 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [Non-text Contrast, 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [WCAG 3.0 Working Draft 10/09/2026](https://www.w3.org/TR/2026/WD-wcag-3.0-20260910/).
8. Referência interna imutável: [motor V2](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/8a89db45b5ad75a936300bdd12287aa0fcef0d3e/src/domain/radar-color-v2.js), [camada V2](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/8a89db45b5ad75a936300bdd12287aa0fcef0d3e/src/integration/radar-color-v2-layer.js), [painel V2](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/8a89db45b5ad75a936300bdd12287aa0fcef0d3e/src/integration/radar-color-v2-panel.js), [CSS do painel](https://github.com/WilsonMPeixoto-2/RADARPDDE/blob/8a89db45b5ad75a936300bdd12287aa0fcef0d3e/src/styles/radar-color-v2-panel.css).

**Status:** especificação tecnológica preparada para implementação e validação pelo Codex; sem alteração de código, instalação, benchmark, teste novo ou deployment neste commit. Não declarar as tecnologias acima implementadas na V3.
