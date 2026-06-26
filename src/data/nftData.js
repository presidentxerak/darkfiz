// Darkfiz NFT collection loader.
//
// At runtime (in the player's browser) we try to pull the *live* collection
// from xrp.cafe. Several endpoint shapes are attempted because the public API
// is not formally documented. If every attempt fails (CORS, offline, build
// sandbox), we fall back to a curated, on-theme dataset whose artwork is
// generated procedurally so the app always looks complete.

export const COLLECTION_SLUG = 'darkfiz';
export const COLLECTION_URL = 'https://xrp.cafe/collection/darkfiz';

const CANDIDATE_ENDPOINTS = [
  `https://api.xrp.cafe/api/collection/${COLLECTION_SLUG}/nfts?limit=120`,
  `https://api.xrp.cafe/api/nfts/${COLLECTION_SLUG}?limit=120`,
  `https://api.xrp.cafe/collection/${COLLECTION_SLUG}`,
  `https://marketplace-api.onxrp.com/api/collection/${COLLECTION_SLUG}`,
];

// Deterministic PRNG so the same NFT always renders the same procedural art.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// --- Curated fallback collection -------------------------------------------
const ADJ = ['Spectre', 'Relique', 'Hérétique', 'Sentinelle', 'Augure', 'Vestige',
  'Glyphe', 'Suaire', 'Écho', 'Sceau', 'Fracture', 'Litanie', 'Cendre', 'Mémoire'];
const NOUN = ['du Vide', 'd\'Encre', 'du Registre', 'de Genèse', 'des Validateurs',
  'd\'Orphelin', 'du Hash', 'de la Herse', 'du Trône', 'de l\'Oubliette'];

const TRAIT_POOLS = {
  Aura: ['Nulle', 'Spectrale', 'Genèse', 'Brûlée', 'Validée'],
  Rang: ['Commun', 'Rare', 'Épique', 'Légendaire', 'Mythique'],
  Sceau: ['Fer', 'Argent', 'Or', 'Genèse'],
  Origine: ['Crypte', 'Galerie', 'Observatoire', 'Chapelle', 'Trésor'],
};

function buildFallback(count = 24) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const seed = hashString(`darkfiz-relic-${i}`);
    const rnd = mulberry32(seed);
    const name = `${ADJ[Math.floor(rnd() * ADJ.length)]} ${NOUN[Math.floor(rnd() * NOUN.length)]} #${100 + i}`;
    const traits = Object.entries(TRAIT_POOLS).map(([type, pool]) => ({
      type,
      value: pool[Math.floor(rnd() * pool.length)],
    }));
    const price = +(8 + rnd() * 420).toFixed(0);
    list.push({
      id: `relic-${i}`,
      name,
      description: 'Relique colorée arrachée au Registre avant que Le Vide ne boive le monde. Scellée dans une salle de Darkfiz.',
      image: null,          // null => render procedural art for this seed
      seed,
      price,
      currency: 'XRP',
      traits,
      live: false,
      url: COLLECTION_URL,
    });
  }
  return list;
}

// Normalise whatever shape the live API returns into our internal model.
function normalize(raw) {
  const arr = Array.isArray(raw) ? raw
    : raw?.nfts || raw?.items || raw?.data || raw?.results || [];
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const out = arr.map((n, i) => {
    const name = n.name || n.title || n.Name || `Darkfiz #${i}`;
    let image = n.image || n.imageUrl || n.image_url || n.thumbnail || n.media || null;
    if (image && image.startsWith('ipfs://')) {
      image = 'https://ipfs.io/ipfs/' + image.slice('ipfs://'.length);
    }
    const price = n.price || n.priceXrp || n.amount || null;
    const traits = (n.attributes || n.traits || n.Attributes || []).map((a) => ({
      type: a.trait_type || a.type || a.key || 'Trait',
      value: a.value ?? a.Value ?? '',
    }));
    return {
      id: n.id || n.nftokenId || n.NFTokenID || `live-${i}`,
      name,
      description: n.description || n.Description || 'Relique de la collection Darkfiz.',
      image,
      seed: hashString(name + i),
      price: price ? +price : null,
      currency: 'XRP',
      traits,
      live: true,
      url: COLLECTION_URL,
    };
  });
  return out;
}

let _cache = null;

export async function loadCollection() {
  if (_cache) return _cache;
  for (const url of CANDIDATE_ENDPOINTS) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      clearTimeout(t);
      if (!res.ok) continue;
      const json = await res.json();
      const norm = normalize(json);
      if (norm && norm.length) {
        _cache = { items: norm, source: 'live', endpoint: url };
        return _cache;
      }
    } catch (_) {
      // try next endpoint
    }
  }
  _cache = { items: buildFallback(24), source: 'fallback' };
  return _cache;
}

// Draw deterministic abstract "relic" art onto a canvas — used both as the
// marketplace thumbnail fallback and as the in-game painting texture.
export function paintRelic(canvas, seed, opts = {}) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const rnd = mulberry32(seed >>> 0);
  // hue: mostly violet/cyan/gold accents glowing out of black
  const hueBase = [265, 190, 45, 320][Math.floor(rnd() * 4)];

  const bg = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.75);
  bg.addColorStop(0, `hsl(${hueBase},45%,9%)`);
  bg.addColorStop(1, '#04050a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // wireframe grid (echoes the castle aesthetic)
  ctx.strokeStyle = 'rgba(120,140,180,0.10)';
  ctx.lineWidth = 1;
  const step = W / 12;
  for (let x = 0; x <= W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // glyph rings
  const cx = W / 2, cy = H / 2;
  const rings = 3 + Math.floor(rnd() * 4);
  for (let i = 0; i < rings; i++) {
    const r = (0.12 + 0.34 * (i / rings)) * W + rnd() * 20;
    const hue = hueBase + (rnd() * 40 - 20);
    ctx.strokeStyle = `hsla(${hue},85%,${55 + rnd() * 20}%,${0.5 - i * 0.05})`;
    ctx.lineWidth = 1 + rnd() * 2.5;
    ctx.beginPath();
    const segs = 40;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * (2 + i)) * (0.04 + rnd() * 0.06);
      const px = cx + Math.cos(a) * r * wobble;
      const py = cy + Math.sin(a) * r * wobble;
      s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // scattered sigil nodes
  const nodes = 18 + Math.floor(rnd() * 20);
  for (let i = 0; i < nodes; i++) {
    const a = rnd() * Math.PI * 2;
    const r = rnd() * W * 0.42;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    const hue = hueBase + (rnd() * 60 - 30);
    ctx.fillStyle = `hsla(${hue},90%,70%,${0.5 + rnd() * 0.5})`;
    ctx.beginPath();
    ctx.arc(px, py, 1 + rnd() * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // central glow
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.16);
  core.addColorStop(0, `hsla(${hueBase},95%,80%,0.85)`);
  core.addColorStop(1, 'transparent');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, W, H);

  if (opts.label) {
    ctx.fillStyle = 'rgba(233,238,247,0.85)';
    ctx.font = `${Math.round(W * 0.045)}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(opts.label, cx, H - W * 0.05);
  }
  return canvas;
}
