# Preservação da primeira tela fiscal — 09/12/2026

O proprietário autorizou expressamente nesta conversa: “Faça as correções e
publicação”. A release continua no escopo visual e de navegação, sem alteração
institucional. Última candidata `9ff2487e10d73dc1f07da25042ad18b5291bb578`, Preview READY às 10h14 BRT,
Production e main em `7941e9da`. No corte consultado, 19/22 workflows
aprovados, dois em execução e Supabase readiness reprovado.

**Evidência:** [job 148323907950](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48309880138/job/148323907950)
aprovou 19 jornadas Auth, quatro jornadas complementares e todas as 28
jornadas T2–T5, incluindo Inventário. Na orientação autenticada sem piloto,
a primeira tela 1440 × 900 mostrou o título fiscal com limite inferior
928,28125 px e os três controles com 957,484375 px. Falha repetida no retry.
A fila já passou pela verificação de visibilidade integral. Não houve
indício de alteração de domínio ou perda de dados nesse resultado.

**Correção candidata:** somente no Prontuário autenticado em desktop a
partir de 1100 px, recompor margens e padding redundantes: topo da página,
cabeçalho escolar, faixa de orientação, navegação, cabeçalho mensal,
competências e localizador. O rótulo editorial adicional da Preview não é
injetado no cabeçalho escolar institucional, que já possui identidade e
navegação de contexto. Preservar escala tipográfica escolhida, tokens,
dimensões de controles, quebras naturais e todos os estados/ações. A
remoção desse rótulo também vale no Prontuário móvel autenticado; o
restante da composição mobile e a demonstração são preservados. A geometria
do cabeçalho aderente permanece medida; as correções de sessão e fila não
são revertidas.

Os testes existentes de primeira tela, rolagem inicial zero e visibilidade
integral de título e bonificação continuam obrigatórios, sem tolerância
adicional. A evidência JSON da mesma jornada passa a registrar também os
retângulos do cabeçalho global, cabeçalho da escola, navegação, régua de
competências e localizador, para diagnóstico objetivo em vez de ajustes
cegos. Não confundir proposta de redução de espaços com resultado medido:
a homologação do novo HEAD deve comprová-la. O executor voltou a testar
o acesso direto ao GitHub por Git e confirmou falha DNS; a alteração é
versionada pelo conector. Sem afirmação de inspeção autenticada local ou
aprovação visual do novo commit antes da evidência. Nenhuma migration,
dependência, política, regra fiscal ou dado alterado. Ferramentas de
comparação, recortes e comunicação continuam exclusivamente demonstrativas.

---

# Ajuste de camadas e rolagem após CI — 09/12/2026

O HEAD anterior `a394114bbf3655ab18c66f77302e5a7ebb704e08` obteve 21/22 workflows aprovados
(inclusive homologação integral, regressão visual, E2E e comparativo de volume).
O job [Supabase local](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48302003808/job/148296481377)
demonstrou duas falhas de interface, não uma violação de regra patrimonial:

- O cenário T5 expirou no clique de `#theme-toggle-btn`: o cabeçalho
  aderente do Prontuário (z-index 30) interceptava o cabeçalho global
  (z-index 9). O teste sequer concluiu a jornada patrimonial.
- O cartão da fila de orientação autenticada alcançou razão de interseção
  0,9983373880386353, aquém do contrato de visibilidade integral.

Correção candidata restrita à composição autenticada: impedir encolhimento
do cabeçalho global, organizar suas camadas no desktop e medir sua altura
real com ResizeObserver para posicionar o contexto aderente abaixo dele.
A fila de largura integral não herda mais o sticky da antiga coluna lateral;
adiciona respiro de rolagem aos cartões e à área de conteúdo do Painel.
O teste T5 conserva as verificações de domínio e acrescenta a checagem
geométrica do cabeçalho antes do clique; o contrato de 100% de visibilidade
da fila permanece intacto.

As duas falhas já são reproduzidas pelos testes existentes. Em Chromium,
um ensaio reduzido dos seletores e da sobreposição demonstrou que a
camada escolar interceptava o ponto de clique e que a composição corrigida
devolvia o clique ao botão. Esse ensaio não substitui a homologação real
com Supabase descartável. A clonagem direta no executor falhou por DNS;
alterações feitas por meio do conector GitHub. CI do novo HEAD necessária.

Escopo autorizado: revisão visual e navegação em Production, com os dados
institucionais existentes. Nenhuma alteração de migration, Auth/RLS,
regras de negócio, dados ou guarda de demonstração. Não publicar sem
confirmar os testes pertinentes do novo commit.

---

# Correção após homologação da ativação remota — 09/12/2026

A candidata `4a2e54e11479b72d77d9af347f507a9b2191f837` não foi integrada. Main e Production
confirmadas em `7941e9da`; 16/22 workflows aprovados, inclusive E2E local,
regressão visual e comparativo de volume operacional (48223101846).
A jornada nova de aparência autenticada consta entre as aprovadas, mas
há duas falhas concretas nos seis workflows negativos:

- **Sessão / Gestão SME:** readiness (job 148027980478) reproduziu o botão
  Sair fora do viewport mesmo após tentativa de rolagem; teste de troca
  de perfis (job 148027980363) expirou ao aguardar saída de SME. A revisão
  movia os controles para o rodapé da sidebar, que no desktop claro possui
  overflow clip. Correção: conservar Sair e seletor de perfil na posição
  canônica do cabeçalho institucional, com quebra de linha responsiva e
  tokens de contraste. A relocação fica somente na demonstração.
  Regressões reforçadas: todos os cinco perfis ativos com Sair inteiro
  dentro do viewport desktop e mobile e clique real de encerramento.
- **Auditoria funcional:** job 148027980429 apontou oito campos técnicos
  `config.*` sem tradução SQL. O analisador existente classifica todo
  identificador `config` como estado de configuração institucional.
  O parâmetro da guarda visual é somente a configuração imutável de
  runtime; renomeado para `runtimeConfig`, sem mudar critérios da auditoria
  nem adicionar campos fictícios ao banco.

A autorização de publicação de 09/12 permanece. Nenhuma alteração de banco,
Auth/RLS, dados, dependências ou critérios de aprovação. Correção no PR #600
com CI novo necessária; a prova visual independente e a integração ainda
não foram concluídas. Comparação, recortes e comunicações continuam restritos
à Preview até comprovar cobertura remota, como na preparação anterior.

---

# Autorização de publicação da aparência — 09/12/2026

O proprietário confirmou a preservação das cores semânticas e autorizou:
“Ok, então publique em produção”. Esta autorização supera a restrição anterior
de publicação **para a revisão visual e de navegação aprovada**. Não implica
ativar capacidades analíticas ainda demonstrativas.

Baseline `af65d3b7f01a0a7f6888751f2b160100b1166b00` (main `7941e9da`). A Preview está READY.
21/22 workflows aprovados: regressão visual, E2E e homologação integral verdes.
O workflow de volume operacional 48208356043 falhou por timeout de 900000 ms
no job baseline; a candidata de seis sessões passou. Comparação de custo não
certificada. Não atribuir esse timeout à candidata nem declarar a suíte verde.

**Preparação da release:** separar a autorização de aparência da guarda de
dados demonstrativos. Ativar a composição somente com configuração Production
autorizada, repositório Supabase remoto e workspace autenticado/pronto, ou em
Supabase descartável de teste com endpoint loopback. A guarda original de
demonstração permanece intacta. A nova comparação de escolas, recortes e
comunicações continuam somente em Preview local: o DataService remoto carrega
contextos por competência e não garante que um snapshot genérico represente
toda a cobertura. Não expor falsas ausências ou totais parciais como completos.
Esse recorte conservador preserva a autorização e evita antecipar a integração
do Intelligence. Nenhuma regra fiscal, permissão, migration, configuração
institucional ou dado foi alterado.

**Gates da candidata:** unidade (guarda positiva e negativa, demo sem escrita
remota), jornada de autenticação Supabase descartável (desktop/mobile,
Aparência, persistência local e ausência de demo/novas ferramentas no remoto),
regressões e CI no novo HEAD. Publicar somente após prova pertinente; não
reutilizar os resultados de af65d3b7 como homologação da ativação remota.
Aceite do proprietário para publicação registrado, inspeção visual independente
da candidata remota ainda necessária. A produção continua em 7941e9da até
confirmação pelo Vercel.

---

# Complemento de identidade visual — decisão de 08/12/2026

**Autorização:** neste chat do Projeto RADAR PDDE 2.0, o proprietário aprovou a
personalização rápida existente, determinou conservar a identidade roxa/lilás,
oferecer apenas variações dessa família com contrastes adaptados e melhorar o
destaque, formas e tipografia nas superfícies reais. Confirmou: “Exatamente! Faça
as implementações”. Escopo: revisão na mesma Preview do PR #600; sem autorização
de merge, Production ou escrita institucional.

**Baseline:** `2e1fc45af029a1be9e324546822f1e6323e3dcd1` (main `7941e9da`).
Preservar as ferramentas entre escolas, recortes, comunicação, navegação, dados
demonstrativos e guardas de ativação. A revisão anterior abaixo é histórica no
que se refere às cores livres; seus testes não homologam o novo commit.

| Obrigação | Implementação / critério de aceite |
| --- | --- |
| Identidade | Seis tonalidades institucionais: Roxo RADAR padrão, Lavanda, Lilás, Violeta intenso, Ametista e Roxo profundo. Motor valida uma lista fechada, não apenas controles da UI. Preferências antigas fora da lista retornam ao padrão, mantendo tom, densidade e tamanho. |
| Aparência simples | Grade de tonalidades nomeadas, sem seletor livre ou campo hexadecimal; manter claro/escuro, superfícies, espaçamento, texto, prévia, restauração, foco e persistência local. |
| Contraste | Manter OKLCH/gamut e os limites existentes; distinguir tonalidades nos dois modos e preservar a semântica dos estados. |
| Aplicação real | Abas ativas, cabeçalhos de tabelas, cartões, formulários/localizador, programa/documento e texto de comunicação utilizam os tokens centralizados, com hierarquia e contornos mais perceptíveis. Sem alterações de regras ou controles operacionais. |
| Provas | Testes unitários do motor, normalização legada, 36 combinações renderizadas, teclado/foco, persistência, desktop e mobile. A CI no SHA resultante e o aceite humano são obrigatórios; não herdar aprovações da candidata anterior. |

**Estado deste commit:** código e contratos de teste preparados para homologação
remota. O ambiente executor não conseguiu resolver DNS de github.com para clonar
o repositório; leitura e gravação pelo conector GitHub. Não declarar testes locais
ou inspeção visual que não ocorreram. Nenhuma dependência, migration, política
de acesso, dado institucional ou configuração de Production alterada.

---

# Revisão de produto após avaliação do proprietário — 08/12/2026

**Estado: revisão implementada e publicada em Preview; aceite humano pendente.** O proprietário avaliou a
primeira preview como básica e pouco perceptível, sem evolução suficiente de
estética, layout, tipografia, cores/contraste ou novas funcionalidades. O aceite
humano **não ocorreu**. As provas anteriores abaixo preservam seu SHA e não
homologam esta revisão.

O escopo vigente continua no PR #600 e na mesma Preview isolada. Não há merge em
main, publicação Production, migration ou escrita institucional nesta rodada.

**[Abrir a Preview revisada](https://radarpdde-fix-git-feat-human-01eccc-wilson-m-peixotos-projects.vercel.app).**
Código funcional final desta revisão: `435a0ae7186dfb4b4e6fb6c7744cb6fd4ef79378`.
As provas finais e as imagens estão na seção de fechamento desta revisão, antes
do histórico da primeira entrega. O guia Word anterior descreve a primeira versão.

## Mudança de direção e capacidades implementadas

- Composição nova do shell, navegação, cabeçalhos, Painel, Carteira e Prontuário;
  hierarquia tipográfica, superfícies neutras e fila operacional existente
  priorizada visualmente. Não se anuncia outra central de tarefas.
- Motor original OKLCH: conversão sRGB, redução de croma para gamut, ajuste de
  contraste após quantização, tokens de superfícies/textos/ações/estados/foco e
  navegação. Nenhum código do SEIRIO foi copiado. Referências técnicas: [CSS Color
  4](https://www.w3.org/TR/css-color-4/), [contraste de texto WCAG
  2.2](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) e
  [contraste de controles](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
- Painel Aparência: três cores iniciais, cor livre, três tons de superfícies,
  claro/escuro, espaçamento e tamanho de texto. Preferências exclusivamente locais.
- Comparação explícita de duas a quatro escolas, mesma competência e programa,
  documentos, despesas **cadastradas** e providências separadas. Ausência de
  informação não equivale a regularidade ou a pagamento zero.
- Até seis recortes locais nomeados, renomeáveis e removíveis. Guardam critérios
  e competência; a aplicação recalcula resultados atuais, sem guardar dados
  institucionais em um banco paralelo.
- Rodada de comunicações para as escolas selecionadas: reutiliza o gerador
  individual, inclui somente solicitações devidas à escola, permite revisar,
  selecionar, copiar e baixar rascunhos em TXT. Copiar não envia mensagem nem
  registra contato. A releitura antes da cópia/download detecta mudança e exige
  revisão do texto recomposto. Pendências continuam transversais por competência.

## Evidência inicial e limites

Base remota reconfirmada: main `7941e9da`, candidata anterior `e193918c`.
Guarda de ativação: Preview + local + repositório não remoto, reutilizando
`RadarHumanUxPreviewDemo.isAllowed`. Dados demonstrativos existentes preservados.
Consulta de impactos D020: dez obrigações de UI lidas e preservadas.

Primeira bateria local: 33/33 testes (motor, comparação, comunicação e contratos
anteriores), seguida de uma prova adicional de semântica documental na comparação.
Sintaxe, lint dos módulos e Stylelint aprovados no corte inicial. Readiness local
aprovado: 1.690/1.690 unitários, 8/8 integrações, contratos, continuidade, tipos,
artefatos gerados e auditoria estrutural. Foram conferidos também 18/18 contratos
de persistência legada. Essas provas não substituem as jornadas de navegador
em homologação na CI; o SHA publicado será associado aos respectivos resultados.

O executor local não tem o binário Chromium: `/usr/bin/chromium` é apenas o wrapper
sem executável. A instalação padrão Playwright recebeu HTTP 403 do CDN. Portanto,
nenhuma jornada local de navegador foi contada como aprovada. A CI canônica recebeu
as jornadas de build real, capturas, matriz de contraste computado, seleção,
comparação, recortes e comunicações para homologação. Não se confunde a prova
matemática dos tokens com contraste efetivo do CSS legado nem certificação WCAG.

## Candidata publicada e inspeção direta — 9a184e06

Código publicado: `9a184e06b6ca5efafe69d65e6fbd8cc73d57828f`, árvore
`86cc9d5ff8f0de53bdb2338da75a7bcc342157cc`. Vercel confirmou `READY` no deployment
`dpl_FzLg6RohNaoCr6cDozsSSJHsAcw8`, apontando o alias da Preview para esse SHA.
O navegador conectado abriu diretamente a versão publicada, sem remover a proteção
Vercel. Foram conferidos Painel, Carteira, Aparência claro/escuro, escolha Oceano,
seleção de duas escolas, comparação por PDDE Básico e preparação da rodada de
comunicações. A viewport móvel 390 × 844 também foi inspecionada.

- Readiness local e [job remoto](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48150193929):
  **1.692/1.692 unitários**, **8/8 integrações**, zero falhas ou ignorados nessas
  suítes. Os 27 testes novos incluem recuperação de recorte entre exercícios.
- [Visual](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48150194240):
  **28/29 cenários aprovados**. A matriz de 26 combinações renderizadas, aparência
  móvel, preferências/reload, comparação/recortes, comunicação e jornadas antigas
  passaram. A prova de foco recusou corretamente um gradiente legado no fundo do
  Painel, sem supor um contraste plano. A falha também ocorreu no retry e não foi
  contada como aprovação.
- A inspeção direta identificou espaçamento duplicado em painéis, fonte pequena
  nos indicadores e comparação no canto da janela. A revisão seguinte remove o
  gradiente, reduz o espaçamento somente em Painel/Carteira, melhora a hierarquia
  dos indicadores, centraliza os diálogos do Workbench e reorganiza o cabeçalho
  móvel para preservar espaço de leitura dos seletores. Mantém os critérios de
  contraste e acrescenta verificação de centralização.

**Publicação segura:** a revisão automática recusou a tentativa de publicar o
conteúdo integral de `app.js`, pois esse arquivo legado contém cadastros pessoais.
Nenhuma tentativa indireta de publicar o payload recusado foi feita. A alternativa
foi restaurar `app.js` exatamente à base e implementar o adaptador somente no módulo
novo de comunicação, com snapshot e formatadores canônicos. O teste de equivalência
com o gerador existente passou. O commit publicado não altera `app.js`.

O guia Word anterior descreve a primeira preview e não cobre automaticamente estas
capacidades. O próximo ato é conferir a candidata com os ajustes visuais acima,
registrar sua própria CI e apresentar a revisão ao proprietário. Aceite pendente.

### Segunda conferência — 74458a90

O deployment `dpl_4vnuAk8cBmZkyQRdumqYTkQ8qzb4` confirmou `READY` para
`74458a90ad459f1dd984d0f3dd42a32fc4c576e5`. [Readiness](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48151564939)
aprovado. O [visual](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48151564997)
concluiu com 28 cenários aprovados inicialmente e um aprovado no retry. Esse último
lia a restauração de overflow antes do evento nativo assíncrono `close`; a próxima
prova aguardará o estado final observado, mantendo a exigência de restauração.
Não se apresenta esta rodada como 29 aprovações sem instabilidade.

A inspeção direta confirmou a retirada do gradiente, o tamanho dos indicadores e
a fila com cabeçalho horizontal. Também encontrou três correções pontuais adicionais:
preservar o padding próprio do filtro da Carteira; abreviar apenas o rótulo do
exercício no celular (mantendo o valor canônico); e vencer o `display: contents`
legado da barra de abas do Prontuário, que empilhava as abas verticalmente. A régua
mensal passa a usar o destaque e o primeiro plano derivados pelo motor de cores,
inclusive no contador de pendências. Foram acrescentadas provas de geometria das
abas e contraste da competência selecionada. Essas correções não alteram registros,
regras fiscais ou competências ativas. A próxima candidata terá sua própria prova.

## Fechamento da revisão — código 435a0ae

Código funcional: **`435a0ae7186dfb4b4e6fb6c7744cb6fd4ef79378`**, árvore
`22bf5fa4a19d2e3b63f9600ecf0ce16ffb275186`. O Vercel confirmou o deployment
`dpl_DmhV3c9keSfUB8TFCXKEuo8krfkN` como **READY**, com o SHA exato e o alias
da Preview. URL imutável dessa candidata:
[radarpdde-4oxj5odim](https://radarpdde-4oxj5odim-wilson-m-peixotos-projects.vercel.app).
O commit posterior de documentação e capturas não modifica o código funcional.
O PR #600 permanece aberto, draft e sem merge; main foi reconfirmada em `7941e9da`.

### Provas e inspeção direta

| Verificação | Resultado e alcance |
| --- | --- |
| [Visual da candidata 435a0ae](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48153952614) | **29/29 aprovados**, sem falhas, retry, instabilidade ou testes ignorados. Inclui as jornadas de aparência, comparação/recortes e comunicação, além das regressões existentes. |
| Matriz de aparência dentro do visual | **26 combinações renderizadas**; cenários adicionais de foco e competência ativa em quatro condições. Os critérios verificam os componentes medidos, sem afirmar certificação integral WCAG. |
| [Readiness da candidata 435a0ae](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48153952679) | **Três jobs aprovados**: readiness, migration-smoke e supabase-local. O principal registra **1.692/1.692 unitários e 8/8 integrações**, sem ignorados. As verificações da pilha descartável são gates existentes, sem nova intervenção no banco institucional. |
| [E2E desktop amplo de 435a0ae](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48153952695) | **Em execução no corte do fechamento documental**; não contado como aprovado. Usa um worker e timeout total de 35 minutos. A atualização documental pode substituir a execução pelas regras existentes de concorrência do workflow; o estado corrente permanece disponível no run e no PR. |
| Conferência no navegador conectado | Painel, Carteira, aparência clara/escura, seleção de escolas, comparação, comunicação e Prontuário. Publicação 435a0ae conferida também a **390 × 844**, com mês e ano completos e abas reorganizadas. Viewport restaurada ao final. |
| Guarda de ambiente | Fixtures do build real confirmam Preview/local, oito escolas fictícias, repositório remoto e conexão Supabase desativados. |

Os **27 testes unitários novos** exercitam motor de cores, comparação/recortes e
comunicação. O teste de fechamento de diálogo agora aguarda o evento nativo
assíncrono e continua exigindo restauração do scroll. A nova prova de geometria
detecta o empilhamento involuntário das abas no desktop. Nenhum limiar de contraste
foi reduzido para aceitar a revisão.

A candidata anterior `4db2ddf862d8d98b4465fe052e4d897089ffc4cd` também passou
**29/29**, sem instabilidade, no [run das capturas](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48153117907).
A única diferença de código de 4db2ddf para 435a0ae é a largura do seletor de
exercício no celular, de 76 para 90 pixels, para exibir os quatro dígitos no
navegador conectado. As capturas desktop abaixo permanecem atribuídas ao SHA
que efetivamente as gerou, embora essa alteração não mude o desktop.

### Capturas do produto funcionando

As seis imagens usam somente dados fictícios. O [manifesto desta revisão](captures/revision-manifest.json)
registra o SHA-256 de cada PNG, dimensões, run, artifacts, checkout de teste e
equivalência de árvores. O relatório da CI usou o merge de teste `8cb0b752`, cuja
árvore é idêntica à candidata 4db2ddf. O campo `commitSha` vazio no manifest do
builder não foi inventado: a atribuição vem dessas evidências independentes.

| Tela | Imagem |
| --- | --- |
| Painel claro e navegação | [Captura do Painel](captures/revision-painel-claro.png) |
| Prontuário escuro, abas e competência | [Captura do Prontuário](captures/revision-prontuario-escuro.png) |
| Comparação de escolas no modo claro | [Captura da comparação](captures/revision-comparacao-claro.png) |
| Preferências de aparência | [Captura da personalização](captures/revision-aparencia.png) |
| Comunicação para escolas selecionadas | [Captura da comunicação](captures/revision-comunicacao.png) |
| Comparação de escolas no modo escuro | [Captura da comparação escura](captures/revision-comparacao-escuro.png) |

### Roteiro curto para o proprietário

1. Abra **Aparência** no cabeçalho. Compare Roxo RADAR, Oceano e Petróleo; alterne
   claro/escuro, tom das superfícies, tamanho de texto e espaçamento. Experimente
   uma cor livre e recarregue para conferir a preferência salva neste navegador.
2. Em **Carteira de Escolas**, selecione de duas a quatro escolas e use **Comparar
   escolas**. Escolha PDDE Básico e outro programa. Compare documentos, despesas
   cadastradas e providências, inclusive situações sem avaliação ou sem vínculo.
3. Defina filtros, abra **Recortes salvos** e use **Salvar recorte atual**. Dê um
   nome, altere os filtros e reaplique o recorte. Confira também renomear e remover.
4. Com escolas selecionadas, use **Preparar comunicações**. Percorra os rascunhos
   individuais, marque solicitações, edite o texto, copie uma mensagem ou baixe a
   rodada em TXT. Nada é enviado nem registrado como contato por essas ações.
5. Abra um **Prontuário** e avalie a hierarquia visual, as abas, a competência ativa,
   o localizador e a navegação entre escolas. Repita com texto ampliado e no celular.

### Limites preservados e continuidade

- Esta entrega encerra a implementação da revisão em Preview, com **aceite do
  proprietário pendente**. Aprovação de testes não substitui avaliação da utilidade
  e da qualidade visual. Não houve merge, deploy Production ou escrita institucional.
- Preferências e recortes são locais ao navegador; a comparação admite duas a
  quatro escolas e os recortes têm limite de seis. Comunicação prepara rascunhos,
  sem envio ou registro automático de atendimento. Ausência de informação continua
  distinta de zero, regularidade ou comprovação de pagamento.
- A fila de próximas ações já existia e foi reposicionada; não é anunciada como
  funcionalidade nova. A revisão preserva U01–U09 da primeira preview.
- Observação adjacente: na inspeção, um reload direto na rota de escola não exibiu
  a aba adicional Histórico cronológico; entrando pela Carteira ela apareceu.
  O módulo `school-timeline.js` não foi alterado nesta revisão. A observação fica
  registrada sem atribuir causa ou abrir uma nova frente nesta entrega.
- O guia Word anterior corresponde à primeira preview. Para esta revisão, o
  roteiro e as capturas deste checkpoint são a referência atual de avaliação.

---

# Histórico da primeira preview de usabilidade — 08/12/2026

## Estado da entrega

**Implementação e publicação de Preview concluídas; avaliação do proprietário pendente.** As nove propostas U01–U09 e a linguagem visual foram reunidas no [PR #600](https://github.com/WilsonMPeixoto-2/RADARPDDE/pull/600), que permanece em draft, sem merge. Código funcional validado: **`e10218500574c15e6c084ae6b6f3608cafd9cf97`**. Os commits de encerramento documental posteriores preservam esse código; seus resultados não são confundidos com uma nova execução dos testes.

**[Abrir a Preview](https://radarpdde-fix-git-feat-human-01eccc-wilson-m-peixotos-projects.vercel.app).** O acesso mantém a proteção Vercel existente. A demonstração tem oito escolas fictícias e guarda as alterações no navegador. O estado final, as limitações e as capturas estão na seção de fechamento abaixo; as rodadas intermediárias permanecem como histórico por SHA.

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
| U01 | Filtros progressivos e cabeçalhos compactos, preservando contexto e acesso | Implementada e exercitada; avaliação humana pendente |
| U02 | Localizador de documento/despesa e programa no mês da escola | Implementada e exercitada; avaliação humana pendente |
| U03 | Sequência das escolas da lista de origem, com posição e retorno | Implementada e exercitada; avaliação humana pendente |
| U04 | Busca global independente do filtro local, com contexto dos resultados | Implementada e exercitada; avaliação humana pendente |
| U05 | Providência atual sem filtros equivalentes duplicados; indicador informativo | Implementada e exercitada; avaliação humana pendente |
| U06 | Tabelas com prioridade operacional e cadastro/contatos acessíveis | Implementada e exercitada; avaliação humana pendente |
| U07 | Linguagem precisa de antiguidade, ausência de registros e exportação | Implementada e exercitada; avaliação humana pendente |
| U08 | Histórico e nota levam ao registro atual exato quando resolvível | Implementada e exercitada; avaliação humana pendente |
| U09 | Indicadores compactos no celular com os mesmos recortes e alvos utilizáveis | Implementada e exercitada; avaliação humana pendente |
| Visual | Superfícies, textos, ações, foco e estados coerentes nos dois modos | Implementada e exercitada; avaliação humana pendente |

## Validação e continuidade

Foram usadas as jornadas e os contratos existentes, com regressões focadas nas mudanças de comportamento e inspeção visual das telas preenchidas em 1440×900 e celular, além das verificações desktop existentes. A comparação humana considera orientação, hierarquia, legibilidade, encontrabilidade e continuidade. Escritas demonstrativas permanecem no ambiente local isolado.

Resultados ainda não executados não são aprovação. A inspeção do agente não substitui o aceite do proprietário sobre o Preview. O SHA funcional publicado, a URL, a verificação do manifesto no build de CI, os testes e as limitações estão registrados na seção final.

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


## Fechamento da Preview — e102185

A candidata **`e10218500574c15e6c084ae6b6f3608cafd9cf97`**, árvore `c88cb7623c900830fa624705962da8b5dd022b2f`, reúne os reparos e a revisão visual final. Os 11 blobs do lote foram comparados com o remoto, sem divergência.

### Resultados efetivamente executados

| Verificação | Resultado do código e102185 | Evidência |
| --- | --- | --- |
| Unitários | 1.665/1.665, nenhum ignorado | [Readiness](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48106084299) |
| Integração | 8/8 | Mesmo readiness |
| Readiness e auditoria funcional | Aprovados | Mesmo readiness |
| Suíte desktop | 306 aprovados, 101 ignorados pelo escopo, zero falhas e zero flaky | [Desktop](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48106084899) |
| Suíte visual | 21/21, sem falhas nem repetições | [Visual](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48106084012) |
| Build real Preview | Duas jornadas completas em 1440×900 e 390×844, repetidas nos workflows desktop e visual | Mesmas execuções |
| Posição do Prontuário | 11/11 e 2/2 jornadas, sem flexibilização dos limites | [Posição](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48106084413) |
| Contraste essencial | Prontuário escuro e competência da Carteira nos dois temas, mínimo textual 4,5:1 | Desktop |
| Vercel | `success`, associado ao SHA e à branch | [Deployment](https://vercel.com/wilson-m-peixotos-projects/radarpdde-fix/2jYgp4iMPQzYAYXBSAGaQKevEoJo) |

As contagens de suítes se sobrepõem; não devem ser somadas como testes únicos. Ignorados não são aprovação. Essas provas não constituem certificação integral de acessibilidade ou homologação de Production.

O build demonstrativo foi construído sem configuração herdada do runner, servido por HTTP e exercitado pelo próprio bootstrap. Foram conferidos manifesto, Preview/local, oito identidades fictícias, repositório remoto desligado, filtros regionais, Carteira, escola, localizador por teclado, contexto, temas, uma edição fictícia, reload, preservação da edição e ausência de solicitações remotas inesperadas. A correção do menu móvel foi comprovada com o título/cabeçalho dentro do viewport e sidebar fixa, além da inspeção das imagens.

### Inspeção humana das capturas

As **12 capturas finais** de Painel, Carteira e Prontuário, nos dois temas e nos dois tamanhos, foram abertas e examinadas. A área vazia inicial do celular claro desapareceu; o mês do localizador não incorpora o contador; o seletor da Carteira escura usa texto escuro sobre o destaque claro. Quatro imagens representativas, sem edição, foram preservadas no repositório:

| Superfície | Captura |
| --- | --- |
| Carteira, desktop claro | [Abrir imagem](captures/preview-desktop-claro-carteira.png) |
| Prontuário e resultado de busca, desktop escuro | [Abrir imagem](captures/preview-desktop-escuro-prontuario.png) |
| Painel, celular claro | [Abrir imagem](captures/preview-mobile-claro-painel.png) |
| Prontuário, celular escuro | [Abrir imagem](captures/preview-mobile-escuro-prontuario.png) |

[Manifesto das capturas](captures/manifest.json): SHA de código, origem, dimensões e hashes SHA-256. Artifacts de origem: capturas `16189077438`, relatório visual `16190565822`, relatório desktop `16190491226`. Os dados são integralmente fictícios. As imagens foram produzidas pelo build em CI; não são capturas obtidas dentro da sessão protegida da Vercel.

### Limites e impedimentos preservados

- O acesso direto do agente ao domínio Preview permanece na autenticação Vercel. O deployment foi confirmado por status associado ao commit; não se declarou leitura direta de seu manifesto publicado nem navegação autenticada dentro desse deployment. O mesmo build canônico foi exercitado nas jornadas de CI.
- Dois workflows falharam antes de alcançar a aplicação por `Rate exceeded` do registry e porta Docker `54322` ocupada: [perfis e viewports](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48106084252) e [ciclos com Supabase](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/48106084182). Não houve reabertura de infraestrutura nem reexecução para ocultar esses resultados.
- No corte do fechamento, 18 dos 22 workflows estavam aprovados; homologação integral e volume operacional ainda estavam em execução. O estado vivo continua disponível no PR. Não se afirma aprovação integral de todos os gates institucionais.
- O cabeçalho móvel permanece denso: em 390 px, o texto do seletor de exercício pode aparecer abreviado pelo espaço disponível. Isso está visível nas capturas e pode ser avaliado pelo proprietário; não foi transformado em outra frente de redesenho.
- A preferência e o conforto do usuário ainda dependem de sua avaliação. As propostas foram implementadas em conjunto para esse propósito; os testes não substituem essa apreciação.

### Situação final e continuidade

A main permanece na base `7941e9daff28ba58e0fbad22ebe85b1c16b9ac4c`. Não houve merge, publicação de Production, migration, alteração de dependências nem escrita no banco institucional nesta frente. PR #599 continua preservando o estudo e a proposta de Intelligence; PR #600 reúne a implementação de UX sobre esses documentos.

A próxima ação é **o proprietário experimentar a Preview e indicar preferências ou ajustes**, especialmente fluidez da sequência de escolas, encontrabilidade documental, densidade das telas e temas. Uma integração futura exige autorização própria e revalidação dos gates aplicáveis no contexto então vigente. Esta entrega não inicia funcionalidades do RADAR Intelligence nem retoma as missões históricas de integridade.
