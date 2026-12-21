# Elec4TSI

Elec4TSI est une application de révision en français pour la première année de prépa TSI. Elle contient 20 cours en 80 sections, 20 manipulations guidées, 300 questions expliquées, 40 exercices guidés, 40 problèmes d’évaluation et 16 expériences interactives. Elle fonctionne dans le navigateur sans serveur applicatif ni compte.

## Démarrage

Avec Node.js 24 ou 26 et pnpm 11, exécuter dans le dossier du projet les commandes suivantes.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Ouvrir l’adresse affichée par Vite. La page **Parcours** présente les deux semestres. Chaque chapitre reste accessible à tout moment. Le bouton de reprise mène à la dernière étape du chapitre en cours.

## Travailler une notion

- **Fiche** regroupe les objectifs, le cours détaillé, une version courte, un sommaire et un laboratoire. Sur mobile, choisir « Laboratoire » dans le sommaire pour accéder directement au montage.
- **QCM** permet de vérifier cinq réponses et de comprendre les autres choix. Le dernier QCM terminé compte pour la moyenne d’entraînement.
- **Exercices 1 et 2** proposent trois étapes chacun, deux indices progressifs et une correction détaillée. Une réussite est conservée. Certaines activités demandent de lire des valeurs sur une courbe. Déplacer le pointeur sur le graphe ou utiliser le curseur sous les axes, y compris au clavier.
- **Évaluation** alterne deux séries indépendantes A et B. Il faut obtenir au moins quatre bonnes réponses sur cinq et réussir les trois étapes du problème lors de la même tentative. Consulter le corrigé avant soumission termine la tentative sans la valider. Un nouvel essai conserve les réussites antérieures.
- **Mes acquis** affiche les compétences évaluées, la progression et le détail des tentatives. Par compétence, les résultats proviennent de la dernière évaluation soumise ou, à défaut, du QCM terminé.

Pour une réponse en ampères, `0,025`, `2.5e-2 A` et `25 mA` sont équivalents. Sans unité, l’application utilise celle du champ. Elle distingue les majuscules des minuscules, accepte µ, μ ou u pour micro et Ω ou ohm pour la résistance. Donner au moins trois chiffres significatifs pour les calculs approchés. La tolérance par défaut est de 0,5 % de la valeur attendue. Un pourcentage est saisi en points de pourcentage. Les expressions symboliques comme `2*pi` doivent être calculées avant saisie.

## Correspondance avec le programme

Le découpage pédagogique suit les deux semestres de l’[arrêté du 9 juillet 2021](https://www.education.gouv.fr/bo/21/Hebdo30/ESRS2111438A.htm). Les références renvoient à l’[annexe 2 de physique-chimie](https://cache.media.education.gouv.fr/file/30/31/7/ensecsup438_annexe_1416317.pdf#page=67) et à l’[annexe 3 de sciences industrielles de l’ingénieur](https://cache.media.education.gouv.fr/file/30/31/7/ensecsup438_annexe_1416317.pdf#page=122). Seules les applications électriques de SII de première année sont abordées.

| Semestre | Chapitres | Repères | Notions |
| --- | --- | --- | --- |
| 1 | 01–05 | Physique 1.3 | ARQS, grandeurs orientées, lois des circuits, associations, diviseurs, Thévenin, puissance et énergie |
| 1 | 06 | Formation expérimentale | Oscilloscope, GBF, multimètre, charge de mesure, incertitudes |
| 1 | 07–09 | Physique 1.4 | Premier ordre RC et RL, Euler, oscillations LC et RLC, bilans et amortissement |
| 1 | 10 | SII A3, D1 | Chaînes de puissance et d’information, commande et retour |
| 2 | 11–13 | Physique 1.5 | Régime sinusoïdal forcé, complexes, impédances et résonance |
| 2 | 14–15 | Physique 1.6 | Spectres, valeurs efficaces, Bode, filtres passifs, réponse à plusieurs harmoniques |
| 2 | 16 | SII A3, C3, D3 | Capteurs, acquisition, échantillonnage, quantification et traitement numérique |
| 2 | 17–18 | Physique 1.7 à 1.9 | Champs, force de Laplace, couple, flux, Faraday et Lenz |
| 2 | 19 | Physique 1.10 | Auto-induction, bobines couplées et transformateur |
| 2 | 20 | Physique 1.11 et 1.12 | Circuits mobiles, freinage et machines à courant continu, synchrones et asynchrones |

## Laboratoire et limites

Les expériences utilisent des modèles prédéfinis calculés localement. Les réglages d’un montage sont partagés entre les fiches et le laboratoire. Les tracés des exercices ont leurs propres valeurs fixes. La réinitialisation d’un montage ne change pas les résultats scolaires.

Le laboratoire propose les associations série et parallèle, la source de Thévenin, les transitoires RC et RL, le régime libre LC/RLC, l’oscilloscope à deux voies, quatre filtres, le filtrage spectral, l’échantillonnage, l’induction, le transformateur et la machine à courant continu. Les axes des diagrammes de Bode sont logarithmiques en fréquence. Les grandeurs de temps affichées en ms et les capacités réglées en µF sont converties dans les modèles.

Les modèles sont idéalisés. Le laboratoire ne simule ni câblage libre ni limites de sécurité d’un composant réel. Il accompagne les TP et les activités de programmation. Les corrigés sont distribués avec le site et l’autoévaluation porte sur les résultats numériques.

## Sauvegarde

La progression, les tentatives, les brouillons et les réglages sont conservés dans IndexedDB sous la clé `elec4tsi:progress`, distincte de Python4TSI. Le stockage dépend du navigateur, du protocole, de l’hôte et du port. Dans **Paramètres**, exporter un fichier JSON avant de changer d’appareil ou d’adresse. L’import vérifie le format et demande confirmation avant remplacement. Les sauvegardes Python4TSI sont incompatibles.

## Contenu et maintenance

Chaque paire de fichiers numérotés de `src/content` associe le cours Markdown à un JSON contenant la fiche courte, les compétences, les activités et l’identifiant du montage. Les titres de niveau 2 alimentent le sommaire. Les équations entre signes dollar sont rendues par KaTeX.

Les questions 1 à 5 constituent l’entraînement, 6 à 10 la série A et 11 à 15 la série B. Les indices de réponse et de compétence partent de zéro. Chaque option a son explication. Les quatre problèmes suivent l’ordre entraînement 1, entraînement 2, série A et série B. Le champ `expected` est exprimé dans `unit`. Une `tolerance` facultative définit un écart absolu. Le champ `trace` associe un montage, ses paramètres et un indice de courbe à un exercice. Les calculs des expériences se trouvent dans `src/physics.ts`. Conserver l’ordre des activités et des réponses pour maintenir la compatibilité des sauvegardes ou prévoir une migration.

## Tests et déploiement

```sh
pnpm test
pnpm build
pnpm e2e
pnpm preview
```

Vitest contrôle le corpus, les unités, les modèles physiques, le barème et la persistance. Playwright utilise Chrome sur macOS s’il est installé. Sinon, installer Chromium avec `pnpm exec playwright install chromium`. Reconstruire le site avant les tests navigateur. Ils couvrent les affichages ordinateur et mobile, les 20 fiches, les activités, les réglages et le transfert des données.

Pour déployer, servir le contenu de `dist/` par HTTP(S), à la racine ou dans un sous-dossier. Vite inclut les polices et les dépendances. Les routes utilisent des fragments, par exemple `#/chapitre/7/0` et `#/laboratoire`.
