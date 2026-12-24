# Course des Lutins — conception (validée le 2026-12-24)

## Le but
Un jeu de course de karts façon Mario Kart, sur le thème de Noël, facile à prendre en main pour un enfant de 8 à 10 ans.
Il se joue seul, dans le navigateur, sur Mac et sur une tablette Lenovo Tab M11 (Android, Chrome), **sans le Mac et sans internet** une fois installé.

## Contenu
- 1 circuit enneigé (village du Père Noël), 3 tours.
- Le joueur + 3 lutins pilotés par l'ordinateur ; le joueur choisit son lutin (bonnet de couleur).
- 2 tubes de téléportation : on entre dans l'un, on ressort plus loin (un des deux traverse la ligne d'arrivée).
- Trampolines : font sauter le kart vers des étoiles et des cadeaux en l'air.
  - Étoile : +1 point et petit coup de vitesse.
  - Cadeau : un bonus, turbo ou boule de neige (fait déraper un adversaire touché).
- Fin : podium avec la place, les étoiles et le temps.

## Commandes
- Tablette : accélération automatique, gros boutons ◀ ▶ sous les pouces, bouton 🎁 pour le bonus (multi-touch).
- Mac : flèches (ou A/D), espace pour le bonus.
- Rien de punitif : barrières tout autour de la piste, un choc ralentit seulement.

## Hors périmètre (pour l'instant)
Jeu à deux, plusieurs circuits, musique sous licence, comptes ou classement en ligne.

## À éviter
Un jeu qui rame sur la tablette, des commandes difficiles, des menus où l'on se perd (un seul écran avant de rouler).

## Approches envisagées
- **A. Vraie 3D avec Three.js (choisie)** : sauts et récompenses en l'air bien visibles, effet Mario Kart.
- B. 2D vue de dessus : la plus simple, mais les sauts se voient mal.
- C. Fausse 3D rétro (mode 7) : pas plus simple que A, sauts difficiles à montrer.

## Choix techniques
- Fichiers web statiques, sans outil de build ; Three.js copié dans `lib/`.
- Logique pure (piste, kart, course, IA, objets) séparée de l'affichage, testée avec `node --test`.
- Formes simples « style jouet » construites dans le code, sans modèles 3D.
- Sons fabriqués avec Web Audio.
- Installable (PWA) et hors ligne grâce à un service worker ; hébergement statique (GitHub Pages ou équivalent).
- Tab M11 (GPU modeste) : pas d'ombres, brouillard, rendu à résolution ≤ 1 avec baisse automatique si < 40 images/s, paysage obligatoire.

## Choix faits pour l'utilisateur (à vérifier)
3 tours, 3 adversaires, accélération automatique, effets étoile/cadeau ci-dessus, 2 tubes.
