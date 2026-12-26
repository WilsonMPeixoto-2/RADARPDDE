# RADAR Atlas · Três estudos do prontuário

Em 26/12/2026, Wilson pediu alternativas para organizar a bonificação e a análise técnica, com atenção à estética, à densidade das notas, à assessoria contábil e às pendências. Esta é uma exploração para avaliação do proprietário. A versão do dia 22 permanece em [Atlas original](../atlas-2026-12-22/README.md). As propostas não foram aprovadas para o produto.

[Prévia privada do proprietário](https://radar-atlas-estudos-2612.wilsonmalafaia.chatgpt.site) · [Arquivo autônomo](Atlas.html). Baixe e abra o HTML em um navegador. Não há dependências externas, login do RADAR, conexão ao banco, envio ou persistência de lançamentos. Recarregar a página restaura o exemplo.

## O que comparar

| Alternativa | Pergunta para o teste | Limite |
| --- | --- | --- |
| Mesa | É fácil manter a nota em vista enquanto se registra uma pendência? | No celular a lista abre em uma janela. |
| Matriz | Quanto tempo leva para distinguir o resultado fiscal da situação da assessoria em várias notas? | Expandir a linha ocupa espaço na lista. |
| Foco | É fácil avançar pelos critérios sem confundir apresentação e análise de conteúdo? | Comparar vários documentos exige trocar de tela. |

A identidade visual, a densidade e a disposição variam juntas neste primeiro estudo. Em uma próxima rodada, testar o arranjo preferido com a mesma identidade visual para isolar as preferências. Sugere-se comparar a Mesa para o detalhe da nota e a Matriz para o resumo mensal. Nenhuma escolha é definitiva.

## Roteiro de avaliação

1. No exemplo fictício de novembro, localizar na NFS-e 1842 os dois itens, o comprovante incompleto e a consulta enviada ainda não analisada. Registrar o resultado da assessoria sem encerrar a pendência fiscal.
2. Comparar com a NFS-e 1845. Seu documento fiscal está correto e a assessoria aguarda reanálise. Abrir a pendência pelo resumo e voltar à nota.
3. Na bonificação, conferir o registro agregado das notas, os dois critérios automáticos e a declaração BB Ágil em aberto. Simular a consolidação, depois corrigir uma resposta e observar a necessidade de consolidar novamente.
4. Voltar à análise e alternar as três propostas. Verificar o contexto selecionado e o resultado anterior da bonificação.

## Evidência e escopo

- Referências de produto consultadas na main em 26/12/2026 incluem ADR-055, modelo canônico, catálogo de superfícies, orientações D020, D021 e D023, serviço de verificações, fluxo operacional, projeção de assessoria e inventário. O escopo é o desenho da interação.
- HTML versionado em c9248bc507ec15e703fe7a0b8dc7b64bc84e2f8e, blob fc9b441ad6b20e8b9cd3bdc8451bb5fe3f05dee2, relido e comparado integralmente. Site privado v1 com fonte d340e6b3bf3da9968b54d7f1f24669c41387b07c e publicação confirmada em 26/12/2026 às 20h02 de Brasília. A resposta local do Worker corresponde ao HTML. Acesso externo sem autenticação recusado. O conteúdo após login remoto não foi testado.
- Chromium local via Playwright. Inspeção de largura dos seis estados principais em 320, 390, 768, 1024, 1280 e 1440 px. Corrigido o botão de escolha de documento oculto na Mesa móvel. A primeira execução do teste de reanálise tentava clicar atrás da janela e foi corrigida para operar dentro dela.
- As três propostas passaram em 390 e 1366 px por cadastro de despesa, validação de texto obrigatório, nova pendência, novo envio, reanálise, preservação de bonificação, correção, nova consolidação e reinício. Em 360, 768, 1024 e 1440 px também passaram busca, filtro, retorno à origem, distinção de boleto, totais e restrição das opções de extrato.
- Recorte de uma escola, um mês e uma ação. Cinco despesas de exemplo totalizam R$ 8.570,00. O lançamento novo está reduzido a um item. Os textos dos critérios e as interações são ilustrativos. O estudo não implementa o conjunto de regras, permissões, anexos, histórico auditável nem integrações. O estado se perde ao recarregar. Preservar a main, a produção e os dados institucionais até decisão expressa.
