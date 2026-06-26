import './styles/main.css';
import { INTRO, ORACLES, ROOM_LORE } from './data/lore.js';
import { ROOMS } from './data/rooms.js';

const root = document.getElementById('lore-root');

const TYPE_LABEL = {
  entrance: 'Entrée', empty: 'Salle', combat: 'Combat',
  gallery: 'Galerie NFT', oracle: 'Oracle', treasure: 'Trésor', throne: 'Trône',
};

const story = INTRO.filter((l) => l && l !== 'DARKFIZ').map((l) => `<p>${l}</p>`).join('');

const oracles = Object.values(ORACLES).map((o) => `
  <div class="lore-card">
    <h3 style="color:#${o.color.toString(16).padStart(6, '0')}">${o.name}</h3>
    <p>${o.lines[0]}</p>
    <p class="muted">Énigme : « ${o.riddle.question} »</p>
  </div>`).join('');

const rooms = ROOMS.map((r) => `
  <div class="lore-card">
    <h3>${r.name} <span style="color:#7d8aa0;font-size:11px">· ${TYPE_LABEL[r.type] || r.type}</span></h3>
    <p>${ROOM_LORE[r.id] || ''}</p>
    <p class="muted">Coffre : ${r.wallet}</p>
  </div>`).join('');

root.innerHTML = `
  <h1>CODEX DE DARKFIZ</h1>
  <p class="muted" style="text-align:center">Le bestiaire, les Oracles et la carte des coffres du Registre.</p>

  <h2>L'INTRIGUE</h2>
  ${story}

  <h2>LES ORACLES &amp; LEURS ÉNIGMES</h2>
  <div class="lore-grid">${oracles}</div>

  <h2>LE BESTIAIRE</h2>
  <div class="lore-grid">
    <div class="lore-card"><h3 style="color:#ff3b57">Spectre</h3><p>Âme d'un validateur déchu. Rapide, fragile, hante les grandes salles.</p></div>
    <div class="lore-card"><h3 style="color:#ff3b57">Monstre</h3><p>Gardien de chair filaire. Lent mais dévastateur au corps à corps.</p></div>
    <div class="lore-card"><h3 style="color:#ff3b57">Revenant</h3><p>Validateur couronné qui refuse le double-spend de sa mort. Boss de la Crypte.</p></div>
    <div class="lore-card"><h3 style="color:#ff3b57">Entité du Vide</h3><p>Fragment abstrait du Vide. Se déplace de façon erratique, imprévisible.</p></div>
  </div>

  <h2>LES SALLES-COFFRES</h2>
  <div class="lore-grid">${rooms}</div>

  <div style="text-align:center;margin-top:50px">
    <a class="btn big" href="game.html">⛓ Entrer dans le château</a>
  </div>
`;
