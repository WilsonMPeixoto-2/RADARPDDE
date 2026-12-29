from pathlib import Path
import re
d=Path('../atlas-2026-12-28/Atlas-Comparador-2.html').read_text()
fonts=''.join(re.findall(r'@font-face\s*\{.*?\}',d,flags=re.S)[:2])
license=d[d.index('<!--\nCopyright 2014 The DM Sans'):] if '<!--\nCopyright 2014 The DM Sans' in d else ''
t=Path('template.html').read_text()
for variant,title in [('mesa','Mesa de análise'),('matriz','Matriz mensal'),('foco','Foco de revisão'),('sintese','Síntese + Intelligence')]:
 Path('RADAR-Atlas-3-'+variant.title()+'.html').write_text(t.replace('%%FONTS%%',fonts).replace('%%TITLE%%',title).replace('%%VARIANT%%',variant)+license)
