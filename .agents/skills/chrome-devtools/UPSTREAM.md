# Origem dos guias oficiais

Os sete diretórios oficiais em `.agents/skills/` foram copiados, sem alterações,
do pacote npm `chrome-devtools-mcp@1.15.0`, publicado por Google LLC sob
Apache License 2.0. A [licença](LICENSE) acompanha esta cópia.

- Repositório: https://github.com/ChromeDevTools/chrome-devtools-mcp
- Tag: `chrome-devtools-mcp-v1.15.0`
- Commit da tag: `73a2583e5c78860e73e3ec23f30a75463643a307`
- Pacote: https://www.npmjs.com/package/chrome-devtools-mcp/v/1.15.0
- Integridade do tarball npm: `sha512-aTzn91oqq4e/uHE8NJvXF21yGS4svisILdBisKJ1jx1BZEuxRbuZTokCAYe2cD7KimB3MY/PTJH4gkIPMu67Pw==`

Diretórios: `chrome-devtools`, `chrome-devtools-cli`, `a11y-debugging`,
`debug-optimize-lcp`, `cookie-debugging`, `memory-leak-debugging` e `troubleshooting`.
Os arquivos `SKILL.md` e `references/*.md` preservam o conteúdo do pacote.

`radar-browser-diagnostics` é a adaptação local, não uma oitava skill oficial.
Suas ressalvas e roteamento não modificam os arquivos upstream. Atualizar as
cópias junto com a versão MCP e manter esta proveniência consistente.

Sincronização em 07/12/2026: tarball obtido com `npm pack --ignore-scripts`,
SHA-512 conferido contra `dist.integrity` do registro npm e cópias comparadas
byte a byte. Foram mantidos os sete guias já adotados pelo RADAR; o guia novo
`inspect-in-devtools` do pacote não integra este conjunto.
