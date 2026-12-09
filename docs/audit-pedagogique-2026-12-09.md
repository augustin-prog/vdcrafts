# Audit de rigueur pédagogique — VDCrafts (2026-12-09)

## Portée et statut
Relecture du code des 25 cours et des 25 scènes du lecteur, des 150 items du jeu de révision (125 vrai/faux + 25 défis), et des simulations scientifiques dispersion, chute, lentille mince, mouvement rectiligne et circuit continu. Vérification des relations physiques et de plusieurs données documentaires, contrôle de structure et tests numériques. Les autres fonctions de création et les outils non présents dans ce périmètre ne sont pas certifiés par cet audit. Les textes anglais ont été conservés et les corrections traduites ; une relecture linguistique indépendante reste nécessaire. La compilation, la lecture de toutes les scènes à l'écran, les interactions tactiles, exports et sauvegardes n'ont pas été exécutés. Aucun cours n'est marqué « validé par un enseignant ».

## Optique — scénario et hypothèses
- Prisme triangulaire isocèle, homogène, air d'indice 1, rayon dans le plan de section, incidence mesurée à la normale. L'ouverture A détermine effectivement la largeur du triangle (demi-largeur = hauteur × tan(A/2)).
- Indice de Cauchy illustratif n(λ) = 1,5 + B/λ² (λ en µm, B en µm²). Ce n'est pas une fiche de verre commercial. Les sept longueurs d'onde sont des échantillons, les couleurs à l'écran sont approximatives.
- Chaque rayon est intersecté avec les segments du triangle. Snell-Descartes à chaque interface, réflexion interne totale lorsque l'incidence dépasse asin(1/n). Les réflexions partielles de Fresnel, l'absorption, la polarisation et la diffraction ne sont pas calculées.
- Si le rayon atteint exactement un sommet, arrêt explicite ; limite de 12 rencontres de faces pour prévenir une boucle indéfinie. Une réflexion totale ne signifie pas que le rayon ne peut jamais ressortir : la prochaine face est calculée. Les angles affichés sont des grandeurs non signées. Pour le trajet classique à travers les deux faces obliques, A = r1 + r2 et δ = i + e − A avec les conventions de signes appropriées.
- Animation : apparition du trajet incident, dispersion croissante, ouverture du prisme, changement de l'incidence jusqu'à la réflexion totale. Le tracé se recalcule à chaque image ; la lecture ne représente pas la vitesse réelle de la lumière.
- Expérience distincte de la lecture guidée : B = 0, A = 45°, i = 45° pour la superposition ; B = 0,004, A = 45°, i = 45° pour la dispersion ; A = 60°, i = 28° pour la réflexion totale sur la face droite puis sortie par la base. Source monochromatique ou blanche, normales activables.
- Références : OpenStax University Physics vol. 3, §§ 1.3–1.5 (voir learningSources.js).

Exemple à A = 45°, i = 45°, B = 0,004 µm² : rouge 650 nm, n ≈ 1,50947, déviation ≈ 26,295° ; violet 400 nm, n = 1,525, déviation ≈ 27,091°. Écart ≈ 0,796°. Ne pas amplifier artificiellement les angles sans légende.

## Contrôle des 25 cours
| Sujet | Relecture de l'explication et de la scène | À valider en aperçu / limites |
|---|---|---|
| Lentille convergente | Équation, image réelle et virtuelle, trois rayons ; objet réduit à 1 cm pour l'approximation paraxiale. | À 5, 10, 20, 30, 40 cm vérifier les foyers, prolongements, sens, clipping. Modèle mince, pas une lentille épaisse. |
| Dispersion | Moteur vectoriel partagé, prisme et incidence variables, réflexion totale et cas limites. | Observer tous les préréglages, couleurs/contraste, valeurs et export ; pas de mesures d'intensité. |
| Chute | Calcul commun, force quadratique, temps jusqu'à l'impact, paramètres indépendants du cours. | Vérifier départ/impact, chute sans air et masse/traînée variables, hypothèse sans rebond ni poussée d'Archimède. |
| Groenland/Afrique | Rapport approximatif 30/2,17 ≈ 13,82 ; surfaces des carrés proportionnelles en fin de scène. | Comparaison abstraite, pas transformation d'une carte de Mercator ; vérifier lisibilité du petit carré. |
| Logos | Exemple fictif : simplifier et tester à plusieurs tailles. | Tutoriel de design, pas une loi universelle ni une marque réelle. |
| Taille du Soleil | Diamètre approximatif, rapport ≈109, volumes des sphères en cube. | Rapport final uniquement, distances non représentées. |
| Pliage du papier | 0,1 mm × 2^42 = 439804,651 km ; repère Lune 384400 km ; axe logarithmique annoncé. | Ce n'est pas une expérience réalisable avec une feuille ordinaire. |
| Sang rouge | Sang oxygéné et moins oxygéné rouge ; convention de dessin et perception des veines. | Illustration des couleurs, pas une simulation de circulation ou d'oxygénation. |
| Câbles sous-marins | Signal sur un trajet de fibre schématique, redondance ; références UIT. | Aucun itinéraire réel ni temps de transmission mesuré. |
| Shrinkflation | 500 g/3 € puis 400 g/3 € : 6 puis 7,50 €/kg, +25 %. | Prix fictifs et prix unitaire, pas données de marché. |
| Étoiles et passé | Année-lumière = distance, vitesse finie, 100 ans pour 100 al. | Temps accéléré et distances schématiques ; approximation étoile immobile. |
| Effet de leurre | 450 ml à 6 € dominé par 600 ml à 6 €, effet non garanti. | Ne pas présenter le changement de préférence comme automatique. |
| Illusions d'optique | Segments égaux, pointes changent, repères alignés ; correction du mouvement des pointes. | Mesurer à l'écran, vérifier que les deux segments restent égaux. |
| Pangée | Fragmentation autour de 200 Ma et indices géologiques. | Blocs fictifs, aucune reconstitution cartographique validée ; une vraie carte exige des données paléogéographiques. |
| ADN | 46 chromosomes nucléaires typiques, environ 2 m avant réplication, compaction. | Schéma non à l'échelle, ne représente pas l'intégralité des chromosomes ni une mesure physique. |
| Monty Hall | Choix initial indépendant, animateur connaît la réponse, ouvre une autre porte avec chèvre et propose toujours le changement. 1/3 et 2/3. | Animation = exemple d'une partie, pas une expérience statistique. |
| Anniversaires | Produit des probabilités sans coïncidence, modèle indépendant uniforme 365 jours, 50,73 % à 23. | Pas une probabilité empirique sur une population réelle. |
| Cléopâtre et pyramides | Dates approximatives de la grande pyramide, 69–30 av. J.-C., Apollo 11 en 1969. | Frise à échelle approximative ; ne pas assimiler 2560 av. J.-C. à une date exacte. |
| Année sans été | Tambora 1815, aérosols, anomalies régionales en 1816. | Schéma causal, pas modèle climatique quantitatif ; pas une absence d'été mondiale. |
| Rift africain | Extension, failles, scénario possible à très long terme. | Coupe simplifiée, ni prévision certaine ni carte des plaques. |
| Tutoriel carte | Titre, figurés, légende, source. | Carte fictive ; vérifier parcours éditeur. |
| Tutoriel graphique | Comparaison de catégories, unités, échelle, provenance. | Données fictives ; vérifier libellés, axe et parcours éditeur. |
| Découverte VDCrafts | Types de supports et usages illustratifs. | Tester chaque outil en conditions réelles. |
| Quatre représentations | Carte/graphique/frise/schéma répondent à des besoins différents. | Défi libre sans notation automatique. |
| Centraliser créations | Dossiers, titres, sauvegarde/export, confidentialité. | Tester dossier et permissions, sans inférer un accès public. |

Les références complémentaires sont ajoutées dans learningSources.js. Les mathématiques sont contrôlées directement par le calcul. Les conseils de création relèvent de bonnes pratiques plutôt que de lois scientifiques. La revue de structure vérifie la présence des questions et le lien avec les cours, pas leur rendu ni une validation indépendante de tous les énoncés.

## Tests numériques exécutés
246332 assertions sur le code JavaScript des moteurs, 245117 optique, 738 chute, 63 lentille, 27 mouvement, 384 circuit, 3 mathématiques ; aucune erreur finale. 5658 configurations de prisme (46 angles × 41 incidences × 3 B), sept rayons chacune ; 5098 événements de réflexion totale contrôlés, 21 rayons rencontrant un sommet correctement signalés. Ces assertions répétées ne sont pas autant de cours ni autant de tests navigateur. Script reproductible : node tests/science-models.mjs. Le script a été exécuté sous forme de fonctions chargées depuis les sources de la branche, pas via un environnement Base44.

## Conditions avant publication
1. Compilation, lint ciblé, navigation FR/EN.
2. Chaque animation : contrôler début, milieu, fin, pause, vitesse et curseur.
3. Chaque simulation : tester valeurs limites, changement de configuration, sauvegarde/rouverture, export SVG/PDF.
4. Chaque jeu : bonne réponse, mauvaise réponse, correction, répétition des erreurs, cartes mémo ; vérifier les liens de sources.
5. Les contenus schématiques ne doivent jamais être confondus avec une reconstitution réelle.
6. Relecture indépendante par enseignant/discipline ; conserver un état de revue et date pour chaque cours avant d'afficher une certification pédagogique.
