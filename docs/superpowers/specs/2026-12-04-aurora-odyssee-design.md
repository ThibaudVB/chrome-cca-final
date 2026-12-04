# AURORA · L'Odyssée — pièce maîtresse de la cellule CHROME (EVT14-A)

## But
Une expérience web cinématographique et interactive (< 5 min) qui raconte la mission AURORA de l'arrivée en orbite au message final de l'équipage, et met en scène les meilleures productions de la cellule CHROME. Ton : épique et sérieux, humour réservé aux « commentaires de la cellule ».

## Direction artistique
- DA CHROME : noir spatial `#0E1014`/`#030304`, anthracite `#252525`, argent `#C9CFD8`, blanc `#F8F8F8`, bleu glacé `#E8FAFF`. Aucune couleur vive sauf la lumière du cristal (vert-cyan).
- Anthrope Sharp (minuscules) pour les titres, Poppins pour le reste. Dégradé chrome sur un seul mot par titre.
- Retours jury : pas de mise en page diapo, pas de pastilles numérotées, pas de cadres partout, pas de halos, pas de doubles tirets.
- Protocole NOVA : jamais « vie, extraterrestre, alien, organisme, créature ». La vidéo « Preuve de vie » est titrée « Six sur six ». Les rumeurs ne sont pas reprises (stratégie Éclipse).

## Architecture
- Vite, vanilla JS, Three.js, GSAP ScrollTrigger, Lenis. Site statique déployé sur Netlify.
- `src/gl/field.js` : champ raymarché plein écran. Chrome liquide (metaballs réfléchissant la texture chrome de la DA) qui se transforme en formation cristalline. Réagit à la souris et aux impulsions.
- `src/gl/planet.js` : Kepler-452c (textures de la photothèque Blender, mapping triplanaire, atmosphère).
- `src/core/` : défilement, HUD (horloge H+00 → H+32, onde du signal, chapitres), moteur audio WebAudio synthétisé, préchargement.
- `src/acts/` : une interaction par acte.

## Les actes
0. Liaison : chrome liquide, titre, bouton « Établir la liaison » (débloque l'audio).
I. Arrivée : planète 3D manipulable, transmission de Laurent, anneau 3D des six fiches équipage (noms corrigés), message du Dr. Silva.
II. Tempête : mode COM-DEGRAD (bruit, déchirures, 10 % de débit), bouton à maintenir pour rétablir le signal, carrousel tempête, vidéo « Transmission dégradée ».
III. Signal : radar à balayer pour trouver le secteur 07, puis cartographie et visualisation de la cellule, EVA en direct.
IV. Découverte : lampe torche de l'EVA sur la représentation artistique, révélation, filtre NOVA interactif, communiqué.
V. Crise : protocole Éclipse (le site perd son chrome), rumeurs caviardées, vrai ou faux à glisser, démenti, thread, kit, vidéos « Vrai ou faux », « Six sur six », puis accalmie « Nuit au CCA ».
VI. Signal retour : accord de fréquence 47 s → 4,7 s, appel de Ripley, révélation du visuel « Premier contact ».
VII. Message de la Terre (EVT13-A) : message officiel de CHROME, le visiteur encode et émet sa réponse en impulsions lumineuses vers le cristal.
VIII. Message final : transmission de l'équipage, générique « qui a fait quoi », documents.

## Accessibilité et performance
`prefers-reduced-motion` respecté, rendu WebGL à résolution réduite et en pause hors écran, vidéos WebM VP9/Opus en chargement paresseux, images WebP.
