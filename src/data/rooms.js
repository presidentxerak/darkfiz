// The castle of Darkfiz as a hand-authored grid of rooms.
// North = -Z = up on the minimap. Player enters from the south (high row).
// Each room is a "wallet". Galleries hold NFTs; many rooms are empty by
// design and exist purely for atmosphere and intrigue.

import { ROOM } from '../game/config.js';

// Plausible-looking (fictional) XRP wallet addresses, one per room/coffer.
const W = (s) => 'r' + s;

export const ROOMS = [
  // --- spine (col 0), south -> north ---
  { id: 'gatehouse',  col: 0, row: 5, name: 'La Herse',          type: 'entrance', wallet: W('DK7haCgH9zFiZpGateWardenXRPq21a'), spawn: true },
  { id: 'courtyard',  col: 0, row: 4, name: 'La Cour',           type: 'empty',    wallet: W('DK4cOurtYardVoidBannersXRPm88z'), enemies: [{ type: 'ghost', n: 1 }] },
  { id: 'great_hall', col: 0, row: 3, name: 'La Grande Salle',   type: 'combat',   wallet: W('DKgRe4tHa11FeastOfValidatorsP0'), enemies: [{ type: 'ghost', n: 2 }] },
  { id: 'dungeon',    col: 0, row: 2, name: 'Le Donjon',         type: 'combat',   wallet: W('DKdUnG30nChainsNoWindXRPzzq4mn'), enemies: [{ type: 'monster', n: 1 }, { type: 'ghost', n: 1 }], weapon: 'axe' },
  { id: 'crypt',      col: 0, row: 1, name: 'La Crypte',         type: 'gallery',  wallet: W('DKcRypT0fSleeplessValidators99'), gallery: 4, enemies: [{ type: 'wraith', n: 1 }] },
  { id: 'throne',     col: 0, row: 0, name: 'La Salle du Trône', type: 'throne',   wallet: W('DKtHr0n3FirstValidatorSeatXRP1'), gallery: 3, treasure: 5000 },

  // --- east wing (col 1) ---
  { id: 'guard_room', col: 1, row: 4, name: 'Le Corps de Garde', type: 'empty',   wallet: W('DKgU4rdR00mEmptyRacksXRPp0lm2'), key: 'iron_key' },
  { id: 'chapel',     col: 1, row: 3, name: 'La Chapelle',       type: 'oracle',  wallet: W('DKch4P3lOfTheLedgerAltarXRPv7'), gallery: 3, oracle: 'chapel' },
  { id: 'library',    col: 1, row: 2, name: 'La Bibliothèque',   type: 'oracle',  wallet: W('DKl1Br4ryGenesisRiddleXRPb33t'), gallery: 2, oracle: 'library', enemies: [{ type: 'entity', n: 1 }] },
  { id: 'observatory',col: 1, row: 1, name: 'L\'Observatoire',   type: 'oracle',  wallet: W('DK0bs3rv4t0ryVoidLensXRPm12kp'), gallery: 3, oracle: 'observatory', treasure: 800 },
  { id: 'gallery',    col: 1, row: 0, name: 'La Galerie',        type: 'gallery', wallet: W('DKg4LL3ryMainVaultDarkfizXRPo'), gallery: 8, treasure: 1200, lockedFrom: { neighbor: 'observatory', key: 'silver_key' } },

  // --- west wing (col -1) ---
  { id: 'kitchen',    col: -1, row: 4, name: 'Les Cuisines',     type: 'empty',   wallet: W('DKk1tCh3nMutedBellsXRPq9wz0a'), weapon: 'knife' },
  { id: 'armory',     col: -1, row: 3, name: 'L\'Armurerie',     type: 'empty',   wallet: W('DK4rm0rySteelWireRackXRPt5nb'), weapon: 'sword', key: 'silver_key' },
  { id: 'treasury',   col: -1, row: 2, name: 'Le Trésor',        type: 'treasure',wallet: W('DKtR34suryFallenCoinsXRPx8qp2'), treasure: 2500, gallery: 2, lockedFrom: { neighbor: 'dungeon', key: 'iron_key' } },
  { id: 'oubliette',  col: -1, row: 1, name: 'L\'Oubliette',     type: 'combat',  wallet: W('DK0ubL13tteErasedSoulsXRPnn4'), enemies: [{ type: 'entity', n: 2 }] },
  { id: 'wine_cellar',col: -1, row: 0, name: 'La Cave',          type: 'empty',   wallet: W('DKw1n3C3llarInkVintageXRPb6h'), enemies: [{ type: 'ghost', n: 1 }] },
];

// Doorways between rooms. Derived sides keep both rooms consistent.
export const CONNECTIONS = [
  // spine
  ['gatehouse', 'courtyard'], ['courtyard', 'great_hall'], ['great_hall', 'dungeon'],
  ['dungeon', 'crypt'], ['crypt', 'throne'],
  // east wing verticals
  ['guard_room', 'chapel'], ['chapel', 'library'], ['library', 'observatory'], ['observatory', 'gallery'],
  // west wing verticals
  ['kitchen', 'armory'], ['armory', 'treasury'], ['treasury', 'oubliette'], ['oubliette', 'wine_cellar'],
  // laterals tying spine to wings
  ['courtyard', 'guard_room'], ['courtyard', 'kitchen'],
  ['great_hall', 'chapel'], ['great_hall', 'armory'],
  ['dungeon', 'library'], ['dungeon', 'treasury'],
  ['crypt', 'observatory'], ['crypt', 'oubliette'],
  ['throne', 'gallery'], ['throne', 'wine_cellar'],
];

export const roomById = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

export function roomCenter(room) {
  return { x: room.col * ROOM, z: room.row * ROOM };
}

// Which side ('N'|'S'|'E'|'W') of room `a` faces room `b`.
export function sideBetween(a, b) {
  if (b.row < a.row) return 'N';
  if (b.row > a.row) return 'S';
  if (b.col > a.col) return 'E';
  return 'W';
}

const OPPOSITE = { N: 'S', S: 'N', E: 'W', W: 'E' };

// Build, for every room, the set of sides that have a doorway, plus any lock.
export function computeDoors() {
  const doors = {};
  for (const r of ROOMS) doors[r.id] = {};
  for (const [aId, bId] of CONNECTIONS) {
    const a = roomById[aId], b = roomById[bId];
    const sa = sideBetween(a, b);
    const sb = OPPOSITE[sa];
    let lock = null;
    if (b.lockedFrom && b.lockedFrom.neighbor === aId) lock = b.lockedFrom.key;
    if (a.lockedFrom && a.lockedFrom.neighbor === bId) lock = a.lockedFrom.key;
    doors[aId][sa] = { to: bId, lock };
    doors[bId][sb] = { to: aId, lock };
  }
  // gatehouse south opens to the exterior (no room, but a doorway exists)
  doors['gatehouse']['S'] = { to: 'exterior', lock: null };
  return doors;
}
