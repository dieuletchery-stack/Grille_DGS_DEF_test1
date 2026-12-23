import os
RACINE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # dossier qui contient dgs/ et build/
import re
s=open(os.path.join(RACINE,'dgs','index.html'),encoding='utf-8').read()
logo=re.search(r'<header class="top"><div class="hwrap">\s*<img [^>]*src="([^"]+)"',s).group(1)
arm=re.search(r'<div id="login".*?<img [^>]*src="(data:[^"]+)"',s,re.S).group(1)
t=open(os.path.join(RACINE,'build','accueil_template.html'),encoding='utf-8').read().replace('{{LOGO}}',logo).replace('{{ARMOIRIES}}',arm).replace('{{MENFP_C}}',re.search(r'class="logoMenfp lc" src="([^"]+)"',s).group(1)).replace('{{MENFP_B}}',re.search(r'class="logoMenfp lb" src="([^"]+)"',s).group(1))
open(os.path.join(RACINE,'dgs','accueil.html'),'w',encoding='utf-8').write(t);print(len(t))
