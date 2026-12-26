"""Optional source editing helper. The supplied index.html already runs as-is."""
from pathlib import Path
import base64, re
root=Path(__file__).parent
read=lambda file:(root/file).read_text(encoding='utf8')
html=read('src/template.html')
style='\n'.join(read('src/'+sheet+'.css') for sheet in ['style','dashboards','mitra'])
for name,mime in [('hero.jpg','image/jpeg'),('about.jpg','image/jpeg'),('dm.woff2','font/woff2'),('crops.webp','image/webp'),('field.webp','image/webp')]:
    data=base64.b64encode((root/'assets'/name).read_bytes()).decode()
    style=style.replace('/'+name, f'data:{mime};base64,{data}')
js=re.sub('^export ', '',read('supabase/functions/fasal/domain.js'),flags=re.MULTILINE)
js+='\n'+re.sub('^export ', '',read('src/mitra-knowledge.mjs'),flags=re.MULTILINE)
for module in ['art','common','auth','home','offers','shop','storage','admin','guide','market','mitra-language','mitra-search','mitra-ai','mitra','actions']:
    js+='\n// '+module.upper()+'\n'+read('src/'+module+'.js')+'\n'
assert '</script' not in js.lower()
(root/'index.html').write_text(html.replace('/*STYLES*/',style).replace('/*SCRIPTS*/',js),encoding='utf8')
