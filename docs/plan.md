# Course des Lutins — plan de construction

**Conception :** `docs/conception.md`
**Tests :** `npm test` (= `node --test`), aucune dépendance.

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html`, `style.css` | page, écrans (menu, HUD, podium), boutons tactiles |
| `src/level.js` | données du circuit : points, trampolines, cadeaux, tubes, lutins |
| `src/track.js` | piste en boucle : `buildTrack`, `nearest`, `pointAt`, `placeOnTrack` |
| `src/kart.js` | déplacement : `createKart`, `updateKart`, `respawnOnTrack` |
| `src/race.js` | tours et classement : `createRacer`, `advance`, `teleport`, `lapOf`, `ranking` |
| `src/ai.js` | pilotage : `aiSteer`, `createStuckWatch`, `isStuck` |
| `src/items.js` | `hitTrampoline`, `collect`, `tubeEntered`, `arcHeight`, `stepSnowballs`, `randomItem` |
| `src/input.js` | clavier + boutons tactiles |
| `src/audio.js` | sons Web Audio |
| `src/game.js` | rendu Three.js, caméra, boucle, écrans |
| `manifest.json`, `sw.js`, `icons/` | installation et hors ligne |

## Étapes
1. Dépôt, Three.js, `track.js` + `level.js` (boucle fermée, pas de portions de piste qui se touchent).
2. Kart + commandes + caméra (`kart.js`, `input.js`) — premier test tablette.
3. Course : 3 tours, classement, arrivée, podium (`race.js`).
4. 3 lutins IA, jamais bloqués (`ai.js`).
5. Trampolines, étoiles, cadeaux, turbo, boule de neige (`items.js`).
6. 2 tubes ; le tube qui traverse la ligne compte le tour exactement une fois.
7. Choix du lutin, sons, compte à rebours, réglage automatique de la résolution.
8. PWA hors ligne + mise en ligne ; test en mode avion sur la Tab M11.

## Points délicats (tests ou vérifications)
- Tube traversant la ligne : ni tour en trop ni tour perdu.
- IA coincée contre une barrière : remise sur la piste.
- Maintenir ◀ et appuyer sur 🎁 en même temps.
- Changement d'appli / veille : pause, pas de bond au retour (dt plafonné).
- Tablette en portrait : message « tourne la tablette ».
