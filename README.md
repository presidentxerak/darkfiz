# DARKFIZ — Jeu & Galerie NFT XRP

> *Le Registre était lumière. Puis vint **Le Vide**, et il but le monde jusqu'à l'encre.*

**Darkfiz** est une web app en deux parties autour de la collection NFT
[`xrp.cafe/collection/darkfiz`](https://xrp.cafe/collection/darkfiz) :

1. **Le Château** — un jeu d'exploration immersif en **3D full wireframe** (three.js),
   noir & blanc, vue FPS. Le joueur arrive devant un château fort, y pénètre,
   ramasse clés / armes / trésors, combat des spectres, monstres et entités du Vide,
   dialogue avec des **Oracles**, résout des **énigmes**, et cherche la **Clé Genèse**
   pour rallumer le Registre. Chaque salle est un *coffre* (wallet XRP) ; les salles-
   galeries exposent les **NFT** comme des tableaux colorés au milieu d'un monde monochrome.
2. **La Marketplace** — une galerie qui affiche la collection Darkfiz, en récupérant les
   données **en direct depuis xrp.cafe** côté navigateur, avec repli procédural hors-ligne.

C'est un univers dans l'esprit de *Hoodlrz City* : lore complet, intrigue, bestiaire et énigmes.

---

## 🎮 Jouer / Lancer

```bash
npm install
npm run dev        # serveur de développement (http://localhost:5173)
# ou
npm run build && npm run preview
```

Pages : `index.html` (menu) · `game.html` (jeu) · `marketplace.html` · `lore.html` (codex).

### Contrôles

| Action | Touche |
|---|---|
| Se déplacer | `ZQSD` / `WASD` |
| Viser | Souris (clic pour verrouiller le curseur) |
| Attaquer | Clic gauche |
| Courir | `Maj` |
| Sauter | `Espace` |
| Interagir (ramasser / parler / examiner / ouvrir une herse) | `E` |
| Carte plein écran | `M` |
| Changer d'arme | `1` Poings · `2` Couteau · `3` Épée · `4` Hache |
| Pause | `Échap` |

---

## 🗺️ Le château

Grille hand-authored de **16 salles** sur 3 ailes (`src/data/rooms.js`) reliées par des
portes ; certaines verrouillées par des **herses** nécessitant une clé (fer / argent / Genèse).
Une **mini-carte** (coin haut-droit) et une **carte plein écran** (`M`) avec brouillard de
découverte aident à se repérer et à localiser ennemis, armes, trésors et oracles.

- **Galeries NFT** : Chapelle, Bibliothèque, Observatoire, Crypte, Trésor, Galerie, Trône —
  les œuvres y sont accrochées comme des tableaux (image live xrp.cafe ou art procédural).
- **Oracles & énigmes** : 3 oracles donnent des énigmes thématiques (wallet, bloc Genèse, XRP) ;
  résoudre celle de la Bibliothèque accorde la **Clé Genèse** qui ouvre le Trône → fin du jeu.
- **Bestiaire** : Spectres, Monstres, Revenant (boss de la Crypte), Entités du Vide.

Tout le lore et l'intrigue sont dans `src/data/lore.js` et sur la page **Codex** (`lore.html`).

---

## 🖼️ Données NFT & xrp.cafe

`src/data/nftData.js` essaie plusieurs endpoints publics de **xrp.cafe** (et d'autres
places de marché XRPL) directement depuis le navigateur du joueur. En cas d'échec
(CORS, hors-ligne, environnement sandboxé), il génère **24 reliques** procédurales et
déterministes (art dessiné au `<canvas>`) afin que l'app reste complète et belle.
La marketplace indique clairement le mode (`● EN DIRECT` vs `● MODE RELIQUE`) et renvoie
toujours vers la vraie collection sur xrp.cafe.

> Note : le rendu en direct dépend de l'API publique de xrp.cafe (non documentée
> formellement). Si la structure de l'API évolue, ajuste `CANDIDATE_ENDPOINTS`
> et la fonction `normalize()` dans `nftData.js`.

---

## 🧱 Architecture

```
index.html / game.html / marketplace.html / lore.html   # pages (Vite multi-page)
src/
  main-landing.js / main-game.js / main-marketplace.js / main-lore.js
  styles/main.css
  data/
    rooms.js      # grille du château, connexions, herses verrouillées
    lore.js       # intrigue, oracles, énigmes, textes de salles
    nftData.js    # chargement collection (live + repli) + art procédural
  game/
    Game.js       # orchestrateur : boucle, états, entrées, combat, victoire
    Castle.js     # géométrie wireframe, colliders, herses, ancrages de tableaux
    Player.js     # contrôleur FPS (pointer-lock, collision, saut, head-bob)
    entities.js   # ennemis (IA, dégâts, mort) + particules
    items.js      # armes, pickups, viewmodel, tableaux NFT
    dialogue.js   # oracles, énigmes, modale NFT
    hud.js        # ATH (vie/endurance, armes, prompts, toasts)
    minimap.js    # mini-carte + carte plein écran
    audio.js      # SFX WebAudio synthétiques
    config.js     # constantes du monde
```

Stack : **Vite** + **three.js**. Tout est en matériaux *unlit* wireframe pour l'esthétique
filaire noir & blanc ; les NFT sont la seule couleur — des soleils captifs dans l'encre.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
