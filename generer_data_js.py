"""Régénère js/data.js à partir des fichiers CSV du dossier data/.
Usage : python outils/generer_data_js.py
"""
import csv, json, pathlib, datetime

racine = pathlib.Path(__file__).resolve().parent.parent
donnees = {}
for f in sorted((racine / "data").glob("*.csv")):
    with open(f, encoding="utf-8") as h:
        donnees[f.stem] = list(csv.DictReader(h))
donnees["genere_le"] = datetime.date.today().isoformat()
sortie = racine / "js" / "data.js"
sortie.write_text("// Fichier généré par outils/generer_data_js.py : ne pas modifier à la main.\nwindow.SID_DATA = "
                  + json.dumps(donnees, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
print("js/data.js régénéré :", ", ".join(f"{k} ({len(v)} lignes)" for k, v in donnees.items() if isinstance(v, list)))
