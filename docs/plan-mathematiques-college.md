# Mathématiques du collège — audit statique et plan de développement

## Périmètre
Lecture ciblée du dépôt main le 10 décembre 2026. Ce document est une proposition technique, pas une certification pédagogique ni un résultat de tests navigateur. Les programmes de référence sont le cycle 3 (BO du 17 avril 2025, https://www.education.gouv.fr/bo/2025/Hebdo16/MENE2504620A) et le cycle 4 (BO du 5 mars 2026, https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A). Transition : 5e en 2026, 4e en 2027, 3e en 2028 ; conserver les notions utiles des anciens programmes pendant la transition. Les familles ci-dessous sont un découpage produit, pas des intitulés officiels ni une matrice exhaustive d'attendus par classe.

## Inventaire vérifié dans le code
- `src/lib/editor/geometry.js`, `figures/GeometryFigure.jsx`, `properties/GeometryProps.jsx` : points libres et dépendants, milieux, intersections, segments, droites, demi-droites, vecteurs, cercles, arcs, parallèles, perpendiculaires, polygones, angles, rapporteur, symétrie axiale, rotation, translation, distance imposée, coordonnées et courbes. Réutiliser le solveur ; vérifier les cas dégénérés et transformations de figures entières. Les mesures de longueurs, rayons et angles sont présentes ; pas de calcul généralisé d'aires/périmètres confirmé.
- `src/lib/editor/expression.js` : analyse et évaluation locale des expressions en x, puissances, fonctions usuelles et échantillonnage des courbes. Ce n'est pas un solveur algébrique symbolique ni un calculateur de fractions exactes.
- `src/lib/editor/formula.js` : affichage de fractions, racines, puissances et symboles. Distinguer affichage et manipulation/calcul.
- `src/lib/editor/dataModel.js`, `figures/ChartFigure.jsx` : liaison tableau → graphique par sourceTableId, import matriciel, plusieurs types de graphiques, calcul de somme/moyenne/min/max/effectif et répartition de pourcentages. Extension de Connect possible ; liaison inter-pages non certifiée.
- `src/components/editor/quiz/QuizPlayer.jsx` : QCM, réponses multiples, vrai/faux et réponse courte. Vérifier la validation de valeurs mathématiquement équivalentes.
- `src/lib/editor/runtime.js` : actions d'affichage, déplacements, rotations, changements de taille, navigation, zoom et animation. Base à réutiliser pour Rules, Story, Zoom et Replay ; pas un moteur générique de conditions confirmé.
- `src/lib/editor/exporters.js` : export raster, PDF, SVG, projet et import CSV.
- `src/lib/guides.js` et `docs/audit-pedagogique-2026-12-09.md` : bibliothèque existante ; l'audit précédent couvre 25 cours, pas l'intégralité des mathématiques du collège.
- `package.json` : React/TanStack, Three.js disponible comme dépendance ; présence d'une bibliothèque ≠ éditeur 3D opérationnel.

## Lots de développement (ordre recommandé, sans échéance)
| Lot | Couverture pédagogique | À ajouter ou compléter | Difficulté relative |
|---|---|---|---|
| 0 | Socle commun | Vérifier les modules existants ; registre notions/niveaux/sources/statut ; tests unitaires des calculs ; formats de données indépendants du backend | Moyenne |
| 1 | Nombres, opérations, fractions, ratios | Numération décimale, droite graduée signée, calcul posé, divisibilité/Euclide/facteurs premiers, rationnels exacts, fractions >1 et négatives, équivalences et quatre opérations, pourcentages, tableaux de proportionnalité, puissances et notation scientifique | Moyenne |
| 2 | Géométrie plane, mesures, transformations | Règle et compas, bissectrice, médiatrice, constructions contraintes, triangles et quadrilatères, hauteurs et médianes, symétrie centrale, homothétie, transformations de figures entières, échelles et conversions, aires/périmètres, Pythagore/Thalès/réciproques, similitude, trigonométrie | Élevée |
| 3 | Algèbre et fonctions | Balance d'équations, calcul littéral, développement/factorisation, identités, inéquations, racines, équations produit nul, tableaux de valeurs reliés aux courbes, coefficients, intersections, domaines, fonctions linéaires/affines/carré selon niveau | Élevée |
| 4 | Statistiques et probabilités | Effectifs/fréquences, moyenne pondérée, médiane, étendue et quartiles selon programme, histogrammes à classes, simulations de pièces/dés/urnes, arbres et fréquences expérimentales, comparaison théorie/expérience | Moyenne |
| 5 | Espace | Cubes/pavés/prismes/cylindres/pyramides/cônes/sphères, patrons et pliage, volumes, sections, repérage spatial ; caméra et projections | Élevée |
| 6 | Algorithmique | Blocs instructions/variables/conditions/boucles, déplacement sur grille, exécution pas à pas, limites de répétition et arrêt ; préparer Rules | Élevée |
| 7 | Couverture pédagogique | Créer des modèles de cours et exercices par niveau réutilisant les outils, intégrer Quiz, Check, Scale et Replay progressivement ; Learn importe des cours plus tard via un service dédié sécurisé | Élevée |

Le lot 1 est le premier lot fonctionnel recommandé : indépendant du backend et réutilisable en primaire limité, collège et lycée. Développer les outils avant de multiplier les cours.

## Contrat commun pour chaque outil
- Aucune création imposée à l'ouverture d'un projet ; insertion à la demande dans le catalogue.
- Paramètres modifiables, valeurs et unités explicites, affichage/masquage des corrections, remise à zéro, sauvegarde/relecture, duplication, export et accessibilité clavier/tactile. Français et anglais.
- Séparer calcul pur, état sérialisable, rendu et panneau de propriétés ; ne pas appeler une API IA pour un calcul déterministe. Pas de nouvelle dépendance propriétaire non vérifiée.
- Expliquer les hypothèses, arrondis, limites, échelles et erreurs. Ne pas présenter un test numérique comme une preuve mathématique.
- Test de cohérence : 1/3+1/6=1/2 exactement ; dénominateur nul refusé ; signes normalisés ; distinction fraction/décimal approché ; cas de zéro et grands entiers bornés.
- Géométrie : triangle 3-4-5, invariants sous isométrie, aire multipliée par k² sous homothétie, intersections tangentes/parallèles, points confondus, unité cohérente et figure à échelle égale en x/y.
- Fonctions : discontinuités non reliées artificiellement, valeurs hors domaine signalées, division par zéro, parenthèses et priorités, repère à échelle indiquée.
- Statistiques : médiane paire/impaire, pondération, séries vides, valeurs manquantes, fréquences et histogrammes de classes inégales ; probabilités théoriques distinctes des fréquences simulées.
- Espace : unités cubiques, formules, sections valides ; algorithmique : limite de pas et boucles non terminantes.
- Avant publication : tests automatisés, lint/build, insertion/édition/drag, annulation, sauvegarde et réouverture, exports, FR/EN, mobile, régression sur les anciens projets. Relecture pédagogique indépendante avant toute certification.

## Priorités transversales
Réutiliser les outils communs pour Scale, Check, Quiz, Connect et Transform ; préparer Replay dès la définition des opérations. Le niveau scolaire doit être un filtre de modèles et de cours, pas une duplication des moteurs. Les outils de base et vérifications déterministes devraient rester accessibles gratuitement ; options avancées et quotas à définir après mesures. Aucun nouveau coût d'API requis pour les premiers modules locaux.

## Statut
Audit statique initial et plan proposés. Aucun nouveau moteur implémenté par ce document. Aucun changement de production. Vérification détaillée des attendus officiels par classe, audit des autres composants, tests d'exécution et validation des lots restent à effectuer.
