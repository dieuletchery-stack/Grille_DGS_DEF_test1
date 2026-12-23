"""Génère dgs/i18n_kr.js (dictionnaire Français -> Kreyòl) à partir de build/i18n_kr.json et build/i18n_motifs.json.
Pour corriger une traduction : modifiez build/i18n_kr.json (ou dgs/i18n_kr.js directement), puis relancez ce script."""
import os, json
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(RACINE, 'build', 'i18n_kr.json'), encoding='utf-8'))
P = json.load(open(os.path.join(RACINE, 'build', 'i18n_motifs.json'), encoding='utf-8'))
D = {k: v for k, v in D.items() if k.strip() and v.strip() and k != v}
js = ("/* Dictionnaire Français -> Kreyòl ayisyen de la plateforme DGS / DEF (généré par build/build_i18n.py).\n"
      "   Pour corriger une traduction : modifiez la valeur à droite (après les deux-points), puis rechargez la page avec Ctrl+F5. */\n"
      "window.I18N_KR = " + json.dumps(D, ensure_ascii=False, indent=0, sort_keys=True) + ";\n"
      "/* Messages avec des valeurs variables : [expression régulière, traduction] */\n"
      "window.I18N_KR_PAT = " + json.dumps(P, ensure_ascii=False, indent=0) + ";\n")
open(os.path.join(RACINE, 'dgs', 'i18n_kr.js'), 'w', encoding='utf-8').write(js)
print(len(D), 'traductions,', len(P), 'motifs')
