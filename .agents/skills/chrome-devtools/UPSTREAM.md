# Origem dos guias oficiais

Os sete diretórios oficiais em `.agents/skills/` foram copiados, sem alterações,
do pacote npm `chrome-devtools-mcp@1.16.0`, publicado por Google LLC sob
Apache License 2.0. A [licença](LICENSE) acompanha esta cópia.

- Repositório: https://github.com/ChromeDevTools/chrome-devtools-mcp
- Tag: `chrome-devtools-mcp-v1.16.0`
- Commit da tag: `8c6159ed34145b0010343e89996c508dbfbdabec`
- Pacote: https://www.npmjs.com/package/chrome-devtools-mcp/v/1.16.0
- Integridade do tarball npm: `sha512-0t1cGc7vJ/msIvAqCklLOA7APphfSSkwdzQiO7wYbLXoJD1aswPfiBpR3K271i/5/6Den7seXCnkeXGVO0G1aw==`

Diretórios: `chrome-devtools`, `chrome-devtools-cli`, `a11y-debugging`,
`debug-optimize-lcp`, `cookie-debugging`, `memory-leak-debugging` e `troubleshooting`.
Os arquivos `SKILL.md` e `references/*.md` preservam o conteúdo do pacote.

`radar-browser-diagnostics` é a adaptação local, não uma oitava skill oficial.
Suas ressalvas e roteamento não modificam os arquivos upstream. Atualizar as
cópias junto com a versão MCP e manter esta proveniência consistente.

Sincronização em 14/12/2026: tarball obtido com `npm pack --ignore-scripts`,
SHA-512 conferido contra `dist.integrity` do registro npm e cópias comparadas
byte a byte. Foram mantidos os sete guias já adotados pelo RADAR; o guia novo
`inspect-in-devtools` do pacote não integra este conjunto.
