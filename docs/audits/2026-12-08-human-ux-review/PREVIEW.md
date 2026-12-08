# Preview de usabilidade do RADAR PDDE — 08/12/2026

## Autorização e alcance

Após o estudo e a comparação com o SEIRIO, o proprietário autorizou: **“Vamos implementar todas as suas sugestões de uma vez em uma versão preview.”**

Esta entrega reúne U01–U09 e a aplicação proporcional da linguagem visual: hierarquia de superfícies, pares de cores por função, temas claro/escuro e verificação dos componentes reais. A autorização é para implementar e publicar Preview. Não inclui integração à main, publicação de Production, mudanças de dados institucionais nem desenvolvimento de funcionalidades do RADAR Intelligence.

Fonte das propostas: [estudo funcional e complemento SEIRIO](README.md). Este arquivo concentra o acompanhamento da implementação e as evidências da candidata; não cria uma segunda especificação funcional.

## Base e ambiente

- Main reconfirmada: `7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c`.
- Estudo preservado no PR #599: `d1419aeecd55ad8da64dcee6402506d5d0d115f1`.
- Branch da implementação: `feat/human-ux-preview-20261208`, derivada dessa documentação sobre a mesma base de código.
- [PR #600](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/600), aberto como draft para revisão desta candidata.
- Preview pelo caminho Git/Vercel existente, habilitado somente para esta branch além da main já habilitada.
- Modo demonstrativo local e isolado; nenhum Supabase institucional será usado como fixture.

## Matriz de implementação

| Proposta | Entrega pretendida | Estado |
| --- | --- | --- |
| U01 | Filtros progressivos e cabeçalhos compactos, preservando contexto e acesso | Implementada; validação navegada pendente |
| U02 | Localizador de documento/despesa e programa no mês da escola | Implementada; validação navegada pendente |
| U03 | Sequência das escolas da lista de origem, com posição e retorno | Implementada; validação navegada pendente |
| U04 | Busca global independente do filtro local, com contexto dos resultados | Implementada; validação navegada pendente |
| U05 | Providência atual sem filtros equivalentes duplicados; indicador informativo | Implementada; validação navegada pendente |
| U06 | Tabelas com prioridade operacional e cadastro/contatos acessíveis | Implementada; validação navegada pendente |
| U07 | Linguagem precisa de antiguidade, ausência de registros e exportação | Implementada; validação navegada pendente |
| U08 | Histórico e nota levam ao registro atual exato quando resolvível | Implementada; validação navegada pendente |
| U09 | Indicadores compactos no celular com os mesmos recortes e alvos utilizáveis | Implementada; validação navegada pendente |
| Visual | Superfícies, textos, ações, foco e estados coerentes nos dois modos | Implementada; validação navegada pendente |

## Validação e continuidade

Serão usadas as jornadas e os contratos existentes, com regressões focadas nas mudanças de comportamento e inspeção visual das telas preenchidas em 1440×900, desktop mais restrito e celular. A comparação humana considera orientação, hierarquia, legibilidade, encontrabilidade e continuidade. Escritas demonstrativas permanecem no ambiente local isolado.

Resultados ainda não executados não são aprovação. A inspeção do agente não substitui o aceite do proprietário sobre o Preview. O SHA publicado, a URL, o manifesto, os testes e as limitações serão registrados aqui após verificação efetiva.

## Primeiro candidato composto

U01–U09 estão implementadas na branch, junto aos papéis visuais compartilhados. A identidade roxa permanece; a mistura perceptual usa o recurso nativo CSS OKLCH, sem nova dependência ou cópia do motor do SEIRIO. A paleta escura é compartilhada também em 4K, substituindo o override quase preto específico daquela largura. A versão demonstrativa usa oito escolas inteiramente fictícias, três programas e vínculos documentais/patrimoniais explícitos; a inicialização preserva alterações no reload e não roda em Production/Supabase.

A primeira execução unitária integral aprovou 1.661 de 1.662 testes. A única falha exigia o rótulo antigo “Editar Dados”; o contrato foi reconciliado com “Editar cadastro” e sua suíte focada aprovou 5/5. As regressões de navegação aprovaram 29/29 e as de timeline 12/12. O demo e os contratos Preview aprovaram 26/26. Esses conjuntos podem se sobrepor e não devem ser somados como uma bateria única.

Sintaxe, CSS, lint E2E e continuidade passaram no conjunto local. Um aviso adicional de segurança na montagem das opções foi corrigido com APIs DOM; o teto de 42 avisos foi preservado. A revisão por agentes identificou e corrigiu também a representação de uma pendência ativa sem data de referência.

O Chromium local está ausente; a instalação pela CDN falhou com HTTP 403. Tentativas abortadas antes do lançamento não são resultados do produto. Os workflows existentes executarão os E2E completos, incluindo os novos testes; seus artifacts preservam capturas e traces. O navegador do Preview será usado para inspeção humana. Goldens e limites de contraste/overflow permanecem estritos; as imagens alteradas intencionalmente só serão atualizadas após inspeção.

Nenhuma mudança desta candidata foi publicada em Production.

## Publicação e primeira rodada no GitHub

Candidato **`f9ed669dd2ac7ae996420f87a6e3ffbd7f4331e6`**, publicado remotamente no PR #600. Os blobs dos 41 arquivos de código, testes e configuração foram comparados com a cópia enviada, além dos três documentos do lote. O checkpoint anterior remoto é `9109135dccd7f08a2d8ec1f73cc7ec43a0a0b667`.

- [Preview da branch](https://radarpdde-fix-git-feat-human-01eccc-wilson-m-peixotos-projects.vercel.app).
- [Deployment Vercel](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/AFYqSs86cKievVMuChenkFPLHr8p): status `success` confirmado no commit.
- O navegador recebeu a tela de login da Vercel antes da aplicação. Essa proteção foi preservada. A inspeção do app publicado e a leitura de seu manifesto ainda não estão comprovadas; o sucesso do deployment não as substitui.
- [Readiness da candidata](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48096985618): **1.662/1.662 unitários e 8/8 integrações** aprovados; também passaram CSS, lints de segurança/E2E, configuração pública, geração e TypeScript. Uma etapa posterior encontrou a colisão de nome descrita abaixo. Não se declara o workflow inteiro aprovado.
- [Posição do Prontuário](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48096985499): 11/11 jornadas de avaliação e a jornada de novo envio passaram. A reanálise chegou a Resolvida/Correto, preservando contexto e removendo as linhas, mas reprovou a expectativa literal da mensagem antiga.

### Ajustes decorrentes da primeira rodada

1. A auditoria funcional tratava o parâmetro genérico `config` do módulo de demonstração como configuração institucional. A renomeação para `runtimeConfig` conserva todos os predicados e o auditor estrito. Após o ajuste, `audit:functional` passou com 128 arquivos, 11 raízes e nenhuma lacuna; os quatro testes próprios da demonstração passaram.
2. Duas jornadas tentavam selecionar um filtro complementar sem abrir o novo disclosure “Mais filtros”. Os testes passaram a realizar a mesma abertura disponível ao usuário.
3. A jornada de resolução esperava “Nenhuma pendência ativa nesta escola”, substituído pela proposta aprovada “Nenhuma pendência ativa registrada para esta escola.”. Atualizou-se somente a expectativa de linguagem; as verificações de estado, contexto, foco e posição continuam presentes.

Esses ajustes serão comprovados no próximo SHA. Nenhum limite de contraste, overflow, segurança ou comparação de imagens foi reduzido. A homologação visual e a navegação continuam em execução; resultados não executados e estados pendentes não são aprovação.

### Revisão visual e do cenário demonstrativo

O [workflow visual do primeiro candidato](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48096985607) aprovou **16/19 cenários**. Os três cenários reprovados contêm diferenças de referência visual em Pendências, Prontuário e drawer da despesa; adicionalmente, o título fiscal ultrapassou a primeira tela (959,72 px em altura de 900 px). As imagens reais foram abertas e examinadas. Mantendo o limite de 900 px, o ajuste seguinte retira espaçamentos acumulados de cabeçalho/cartão/localizador. A fila de Pendências também passa a manter título à esquerda e exportação/resumo em grupo próprio, sem o retorno contextual deslocar o título para a direita.

Os sete cenários do Guia e os seis do Histórico passaram nessa execução. Alterações intencionais de aparência não autorizam apagar a falha de densidade; a nova geometria precisa ser medida pelo navegador antes da homologação.

A revisão de composição confirmou `preview/local`, Supabase desconectado, controlador fictício e oito escolas na Minha Carteira. Identificou também que as antigas designações `DEMO-01` não alimentavam as abas regionais do Painel. A nova seed usa `DEMO.10.001` e os demais segmentos sintéticos de região, mantendo identidades e nomes explicitamente fictícios. Experiências locais já editadas não são sobrescritas por essa atualização da seed.

Para comprovar o conjunto sem depender da sessão Vercel, a suíte visual existente recebeu duas jornadas do **build real de Preview**: 1440×900 e 390×844, dois temas, navegação Carteira → escola → localizador, uma edição fictícia pelo formulário e releitura depois do reload. O teste constrói o `dist` com ambiente explícito sem credenciais, usa o servidor canônico em porta descartável e bloqueia qualquer destino remoto inesperado. As capturas do Painel, Carteira e Prontuário e o manifesto são anexos da mesma execução. Build/HTTP e descoberta dos dois testes passaram localmente; execução do navegador e revisão dessas novas capturas permanecem pendentes neste registro.

### Fechamento da primeira suíte desktop e reparos

O [desktop completo do primeiro candidato](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48096985471) terminou em 17 minutos: **291 aprovados, 11 falhos, um aprovado somente na repetição e 101 ignorados**, em 404 casos. Ignorados e flaky não são aprovação limpa. O localizador passou 2/2 e a Carteira 5/5; o contraste escuro também passou.

Além dos rótulos/geometrias antigos já descritos, a execução permitiu identificar:

- **Botão de limpeza:** `hidden` era sobreposto pelo `display` da classe de botão. O comando agora é removido quando não há recorte e recriado quando um cartão volta a selecionar uma condição. O teste verifica os dois ciclos.
- **Retorno seguido de nova abertura rápida:** a trava do retorno permanecia ativa durante os 30 frames de restauração visual, impedindo capturar a nova lista. A trava passa a cobrir somente a navegação programática; a vigilância de foco continua para renderizações tardias e termina quando a pessoa inicia outra interação. Dois testes determinísticos falharam antes e passaram depois; com as regressões relacionadas, 58/58 casos focais passaram, mantendo os testes prévios de foco/rolagem.
- **Ajuda na borda direita:** a dica de 300 px continuava centralizada sobre uma ação agora alinhada à direita. Isso explica os 37 px adicionais de largura observados. A dica passa a abrir para dentro; o teste mantém o limite de overflow e também o verifica com a dica visível. A nova CI deve confirmar a geometria.
- **Formulário do localizador:** o callback de Enter já funcionava, mas o inventário estrutural não reconhecia o listener registrado. O mesmo callback agora usa `form.onsubmit`, com ID descritivo. O auditor foi preservado; a jornada acrescenta Enter diretamente no campo após re-renderização.

As expectativas antigas remanescentes passaram a conferir “Todas as competências”, o recorte do próprio Painel por rótulo/seleção, e a nova organização de título/ações sem sobreposição. As verificações de quantidade de escolas, reanálise, largura, altura e contraste continuam presentes.

A comparação automatizada de volume operacional teve execução favorável da candidata, mas o baseline não inicializou o ambiente descartável por limite do registry e porta Docker ocupada. Não foi aberta uma frente de infraestrutura para esse impedimento do runner, nem atribuído resultado favorável à comparação sem baseline.


## Segunda candidata — 697374d

Commit **`697374d173005d33d53fc5d676d2feb18184439c`**, árvore `1cc390611df593e2a5d6144cc3952376c3fe5d92`. Os 20 blobs alterados desde `f9ed669d` foram conferidos no remoto. O commit intermediário `a2b2143c` foi preparado no mesmo lote e não recebeu homologação independente.

- [Vercel](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/DHvYQZ3ffqb2Kdza4tJFgWUea4xj): `success` para este SHA; o endereço estável da branch continua o mesmo. O acesso direto do agente continua na proteção de login Vercel.
- [Readiness](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48102311848): **três jobs aprovados**, incluindo **1.665/1.665 unitários, 8/8 integrações**, auditoria funcional, verificações canônicas e jornadas aplicáveis no backend descartável.
- Geometria: **3/3 jornadas de orientação operacional aprovadas sem repetição**, incluindo seção fiscal e ações dentro dos limites de 1440×900, tema escuro e celular. A compactação corrigiu a perda de espaço observada na primeira candidata.
- [Visual](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48102311960): **16 aprovados e cinco falhos**. As três comparações de imagem remanescentes são diferenças intencionais de Pendências, Prontuário e drawer; o erro de limite vertical não reapareceu. As duas jornadas novas do build real percorreram Painel, Carteira e localizador em ambos os temas, mas pararam em uma expectativa incorreta de fechamento de modal, descrita abaixo. A persistência após reload ainda não é aprovação desta execução.
- [Posição](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48102312429): houve uma diferença de 47 px na primeira tentativa e um timeout posterior, em outra etapa, na repetição do cenário fiscal. O mesmo fluxo passou na candidata anterior e voltou a passar, sem retry, no desktop independente deste mesmo SHA. A oscilação fica registrada; não há prova de regressão determinística que justifique alterar novamente o fluxo fiscal.
- [Desktop completo](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48102312156): **301 aprovados, quatro falhos, 101 ignorados e nenhum flaky**, em 12,9 minutos. As quatro falhas são dois goldens antigos e as duas expectativas do modal. Passaram as três jornadas novas de navegação, o localizador, a separação de filtros, o ciclo de pendências e a largura do Prontuário, inclusive com a dica aberta. Ignorados não foram contados como aprovados.

### Revisão das imagens e ajustes finais

As imagens reais e os diffs dos três goldens foram examinados antes da atualização. O Prontuário mantém identificação à esquerda e ações separadas; Pendências mantém título/retorno e exportação em grupos legíveis; o drawer conserva conteúdo e estados, com alteração do contexto visual ao fundo. O limite de diferença de 1% não foi ampliado.

As seis imagens desktop da demonstração e as três imagens móveis escuras também foram abertas. A inspeção encontrou dois detalhes concretos: o rótulo de mês do localizador incorporava o contador da aba (`Nov1`) e o seletor de competência da Carteira mantinha branco sobre o destaque claro do modo escuro. O primeiro passa a usar o formatador da competência canônica; o segundo passa a usar o par `--primary`/`--on-primary`, com verificação de contraste no navegador para os dois temas.

A captura móvel clara produziu três imagens uniformes e não foi aceita como homologação visual. O trace comprovou um defeito de layout preexistente na base `7941e9da`: `sidebar-prontuario-polish.css` aplicava `position:relative` e `overflow:clip` à sidebar clara em qualquer largura. O menu fechado ficava invisível, mas ocupava aproximadamente uma tela antes do conteúdo. O navegador rolava 958 px para alcançar os controles, por isso os cliques passavam e as capturas no início ficavam vazias. A regra foi limitada ao desktop a partir de 901 px, preservando `fixed` e a rolagem canônica no móvel. A jornada passa a exigir cabeçalho e título dentro do viewport, além da posição fixa do menu móvel, e anexa as medidas. Nenhum CSS de teste esconde a falha.

O modal de edição **já havia fechado corretamente**: captura, ausência de `show`, `aria-hidden=true` e `inert` confirmam o fechamento. O CSS canônico mantém `display:flex`, com opacidade zero e bloqueio do ponteiro; `toBeHidden()` não representa esse contrato. O teste passa a conferir os cinco sinais de fechamento e mantém a verificação posterior de reload e dos valores salvos. Não houve mudança no formulário, nas regras de cadastro ou na persistência para esse ajuste.

A main foi novamente conferida em `7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c`, sem integração desta frente.


### Próximo lote de validação

O lote seguinte reúne os três goldens revisados, a correção do menu móvel claro, os rótulos da competência, o contraste do seletor e o contrato correto de fechamento do modal. A data do navegador do cenário demonstrativo foi fixada em 08/12/2026, mantendo os timers ativos, para que a preferência inicial pelo mês anterior não torne o teste dependente do calendário de futuras execuções.

Stylelint, lint do novo teste, sintaxe, whitespace, descoberta das duas jornadas e continuidade passaram localmente. A execução do navegador do lote seguinte continua dependente da CI. As aprovações de `697374d` acima não foram atribuídas antecipadamente a outro SHA.
