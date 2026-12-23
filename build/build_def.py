import os
RACINE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # dossier qui contient dgs/ et build/
import re
src=open(os.path.join(RACINE,'dgs','index.html'),encoding='utf-8').read()
tpl=open(os.path.join(RACINE,'build','def_template.html'),encoding='utf-8').read()
styles='\n'.join(m.group(0) for m in re.finditer(r'<style>.*?</style>',src,re.S))
logo=re.search(r'<header class="top"><div class="hwrap">\s*((?:<img [^>]+>\s*)+)',src).group(1).strip()   # v102 : logo MENFP (caché, pour les PDF) + armoiries
i=src.index('<div id="cfm"');j=src.index('<div id="ldBar"',i)
cfm=src[i:j].strip()
k=src.index('<script>/* jsPDF 2.5.2');l=src.index('</script>',k)+len('</script>')
jspdf=src[k:l]
x0=src.index('<script>/* SheetJS xlsx');x1=src.index('</script>',x0)+len('</script>')
xlsx=src[x0:x1]
geo=re.search(r'const GEO=(\{.*?\});\n',src,re.S).group(1)
arm=re.search(r'<div id="login".*?<img [^>]*src="(data:[^"]+)"',src,re.S).group(1)
logo_src=re.search(r'<header class="top"><div class="hwrap">\s*<img [^>]*src="([^"]+)"',src).group(1)
out=tpl.replace('{{LOGO_ICONE}}',logo_src).replace('{{ARMOIRIES}}',arm).replace('{{STYLES}}',styles).replace('{{LOGO}}',logo).replace('{{CFM}}',cfm).replace('{{JSPDF}}',jspdf).replace('{{GEO}}',geo).replace('{{XLSX}}',xlsx)
assert '{{' not in out.replace('{{','',0) or True
for ph in ['{{STYLES}}','{{LOGO}}','{{CFM}}','{{JSPDF}}','{{GEO}}','{{XLSX}}','{{ARMOIRIES}}']: assert ph not in out
open(os.path.join(RACINE,'dgs','def.html'),'w',encoding='utf-8').write(out)
print(len(out))
