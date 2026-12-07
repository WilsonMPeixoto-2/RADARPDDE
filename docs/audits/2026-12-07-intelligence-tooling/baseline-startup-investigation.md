# Falha de preparação no comparativo de seis sessões

**Data:** 07/12/2026. **Classe:** evidência e correção do harness; sem alteração do produto.

## Ocorrência preservada

No HEAD `a1bf4778df06624a14aa00963cb397332925953b`, o [run 47934603478](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47934603478)
falhou no [job baseline 147035628309](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/47934603478/job/147035628309),
durante `signIn` de `tests/e2e/operational-sustained-sessions.spec.js`.
O painel `#tab-verificacoes` estava `active`, mas a asserção exigindo
`opacity === '1'` recebeu `0` durante 5.012 ms. O limite era 5.000 ms.

O [relatório original](baseline-startup-failure.json) registra `stage: login`,
`outcome: failed`, seis contadores de gestos zerados, nenhuma amostra e nenhuma
falha de transporte injetada. A carga sustentada ainda não havia começado.
O [snapshot de CI](remote-ci-before-startup-fix.json) conserva o SHA e o resultado
desfavorável; sucesso de outros workflows não substitui esse gate.

O produto baseline é fixo em `d9bf67f7d8a1ce2e468ec3c793ff992d8e10dfd6`.
Seu CSS possui `fadeIn 0.3s ease`, começando em opacidade zero. A candidata já
elimina essa animação no Prontuário e tem uma prova visual própria. O mesmo
baseline havia passado na execução anterior `47933063339`; isso demonstra
intermitência observada, sem estabelecer sozinho a causa.

## Diagnóstico e limite da inferência

Os seis logins eram disparados por `Promise.all`. Capturas posteriores à falha
mostravam painéis visíveis, mas o relatório antigo não identificava a página
que falhou nem registrava estado de visibilidade ou tempo das animações.
Contenção durante a preparação é uma hipótese; não foi provado defeito do
Chromium 159, do Lighthouse ou congelamento por abas em segundo plano.

A [documentação do Playwright](https://playwright.dev/docs/pages) informa que
páginas se comportam como ativas/focadas, dispensando `bringToFront` como regra
geral. O Playwright instalado desativa mecanismos de throttling em background
e emula foco. Portanto, não atribuir causalidade a background sem uma captura
que a sustente. A [definição de visibilidade](https://playwright.dev/docs/actionability#visible)
não exclui elementos com opacidade zero; conservar a asserção de opacidade é
necessário para este contrato visual.

## Correção delimitada

Preparar as seis sessões em sequência, trazendo a página correspondente à
frente antes de seu login e preservando a exigência visual existente. O mesmo
harness é utilizado nas duas variantes. Os seis contextos permanecem abertos;
a instrumentação dos observadores e a carga concorrente começam após todos os
logins. A carga sustentada, rodadas, escritores, falhas injetadas, provas de
reconexão e pisos permanecem iguais.

O relatório passa a identificar o modo de preparação e o resultado por sessão.
Se houver nova falha de login, registra visibilidade/foco, estado CSS do painel
e tempos/estados das animações, sem capturar HTML, credenciais ou conteúdo de
documentos. Falha no diagnóstico não substitui o erro original.

Não se força `animation.finish`, estilo ou opacidade; não se aumenta timeout,
não se acrescenta retry nem se transforma falha em sucesso. A validação real
da correção depende de nova execução do comparativo com as duas variantes.

## Interpretação das métricas

A instrumentação de navegador e os tempos da atividade começam depois da
preparação. O delta SQL do workflow começa **antes** do login e inclui essa
etapa. Comparar baseline e candidata do mesmo run/harness atualizado; não
combinar métricas antigas com as novas. A referência histórica do produto
baseline não foi movida nem modificada para facilitar o resultado.
