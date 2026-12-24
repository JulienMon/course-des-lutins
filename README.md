# 🎄 Course des Lutins

Jeu de course de karts de Noël en 3D, pour enfants de 8 à 10 ans. Se joue dans le navigateur (Mac, tablette Android), et hors ligne une fois installé.

## Jouer sur le Mac
```bash
npm start            # puis ouvrir http://localhost:8080
```
Commandes : ◀ ▶ (ou A / D) pour tourner, Espace pour utiliser le bonus. Le kart accélère tout seul.

## Installer sur la tablette (sans le Mac ensuite)
Le jeu doit être servi en **https** une fois, pour que Chrome puisse l'installer et le garder hors ligne.

1. Le jeu est en ligne sur GitHub Pages : https://julienmon.github.io/course-des-lutins/ (dépôt public `JulienMon/course-des-lutins` ; Pages refuse les dépôts privés avec un compte gratuit).
2. Sur la tablette, ouvrir cette adresse dans **Chrome**.
3. Menu ⋮ → **Installer l'application** (ou « Ajouter à l'écran d'accueil »).
4. Lancer une fois l'icône « Lutins » avec internet ; ensuite le jeu marche en mode avion.

Après une modification du jeu : changer `VERSION` dans `sw.js`, pousser, puis relancer le jeu deux fois sur la tablette avec internet.

## Développement
- `npm test` : tests de la logique (piste, kart, tours, IA, objets), sans dépendance.
- `node tools/make-icons.js` : regénère les icônes.
- Circuit, trampolines, cadeaux, tubes et lutins : `src/level.js`.
- Conception : `docs/conception.md` ; plan : `docs/plan.md`.
