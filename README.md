# SID YPAREO – ELAP

Système d'information décisionnel qui croise les données de **YPAREO** (formation, contrats, financement OPCO, heures) et d'**ELAP** (comptabilité, dépenses, recettes).
Le site est statique : un simple `index.html`, sans serveur ni bibliothèque externe. Il fonctionne hors ligne et sur GitHub Pages.

## Pages

| Onglet | Contenu |
|---|---|
| Financement OPCO | Total contrats, échéancé, facturé, reste à facturer, graphique par financeur, anomalies |
| Contrats et ruptures | Contrats en cours, ruptures, ruptures précoces, NPEC moyen, répartition par niveau et par IDCC |
| Fiche contrat | Toutes les informations YPAREO d'un contrat et ses points d'attention |
| Échéances et certificats | Échéances facturées, à venir, en retard, certificats de solde éligibles |
| Effectifs et heures | Présence et heures de vacation (**données d'exemple** pour l'instant) |
| ELAP dépenses | Demandes de paiement par statut |
| Dictionnaire YPAREO | 30 champs : où les trouver, définition, contrôle, pages alimentées |

## Arborescence

```
sid-ypareo-elap/
├── index.html              Page du tableau de bord
├── css/style.css           Mise en forme
├── js/
│   ├── data.js             Données (généré, ne pas modifier à la main)
│   ├── calculs.js          Règles de calcul des indicateurs et des anomalies
│   ├── graphiques.js       Graphiques SVG
│   └── app.js              Affichage : onglets, tableaux, filtres
├── data/                   Données sources en CSV (à remplacer par les exports)
│   ├── contrats.csv        Écran Contrats de YPAREO (1 ligne = 1 contrat)
│   ├── totaux.csv          Ligne de totaux de l'écran Contrats
│   ├── elap_dp.csv         Demandes de paiement ELAP par statut
│   ├── sample_presence.csv     Exemple : taux de présence mensuel
│   ├── sample_vacations.csv    Exemple : heures de vacation par niveau
│   └── dictionnaire.csv    Dictionnaire des champs YPAREO
└── outils/generer_data_js.py   Convertit les CSV en js/data.js
```

## Ouvrir le tableau de bord

Double-cliquer sur `index.html` : il s'ouvre dans le navigateur, sans installation.

## Mettre à jour les données

1. Remplacer les fichiers du dossier `data/` par les nouveaux exports, **en gardant les mêmes noms de colonnes**.
   - Dates au format `AAAA-MM-JJ` (ex. `2026-09-01`).
   - Montants avec un point comme séparateur décimal (ex. `2873.10`).
   - `contrats.csv` : une colonne `id` unique par contrat (idéalement le n° de contrat YPAREO).
2. Régénérer les données :
   ```
   python outils/generer_data_js.py
   ```
3. Recharger `index.html`. La date de mise à jour affichée est celle de la génération.

## Publier sur GitHub Pages

1. Créer un dépôt GitHub, par exemple `sid-ypareo-elap`.
2. Envoyer tout le contenu de ce dossier à la racine du dépôt (**Add file → Upload files**, ou `git push`).
3. **Settings → Pages** → Source : **Deploy from a branch**, branche `main`, dossier `/ (root)` → **Save**.
4. Le lien apparaît après une ou deux minutes : `https://<utilisateur>.github.io/sid-ypareo-elap/`.

> **Confidentialité** : un site GitHub Pages est public, même si le dépôt est privé (sauf GitHub Enterprise avec accès restreint). Toute personne qui a le lien voit les noms d'entreprises et les montants. Pour un usage strictement interne, héberger le dossier sur un espace interne (SharePoint, serveur web interne) ou anonymiser `data/contrats.csv` avant publication. Ne jamais mettre les noms des apprentis dans les données.

## Règles de calcul

- **Taux facturé** = total facturé / total échéancé.
- **Reste à facturer** = total échéancé − total facturé.
- **Trop facturé** : facturé > total contrat.
- **Échéancier différent du contrat** : écart de plus d'1 € entre total échéancé et total contrat (souvent une rupture non recalée).
- **Échéance en retard** : prochaine échéance dont la date est passée et non facturée.
- **Certificat de solde éligible** : toutes les échéances facturées, contrat terminé ou rompu.
- **Rupture précoce** : rupture moins de 3 mois après le début du contrat.

Ces règles sont dans `js/calculs.js`.

## Prochaines sources à brancher

- Extraction **Échéances** détaillée (1 ligne = 1 échéance, avec n° de facture).
- Extractions **Heures apprenants**, **Heures formateurs**, **Effectif en date du** (remplacent les fichiers `sample_*`).
- Export **ELAP Recettes** pour rapprocher les factures OPCO des titres encaissés.
