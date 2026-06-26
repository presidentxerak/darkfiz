import './styles/main.css';
import { loadCollection, paintRelic, COLLECTION_URL } from './data/nftData.js';

const grid = document.getElementById('grid');
const statusEl = document.getElementById('mk-status');
const searchEl = document.getElementById('search');
const sortEl = document.getElementById('sort');
const modalEl = document.getElementById('nft-modal');

let all = [];

function drawArt(canvas, nft) {
  paintRelic(canvas, nft.seed, {});
  if (nft.image) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    img.src = nft.image;
  }
}

function card(nft) {
  const el = document.createElement('div');
  el.className = 'card';
  el.innerHTML = `
    <div class="card-art">
      <canvas width="300" height="300"></canvas>
      <span class="card-badge">${nft.live ? 'LIVE' : 'RELIC'}</span>
    </div>
    <div class="card-info">
      <div class="card-name">${nft.name}</div>
      <div class="card-price">${nft.price ? nft.price + ' ' + (nft.currency || 'XRP') : '—'}</div>
      <div class="card-wallet">#${String(nft.id).slice(0, 16)}</div>
    </div>`;
  drawArt(el.querySelector('canvas'), nft);
  el.onclick = () => openModal(nft);
  return el;
}

function render() {
  const q = searchEl.value.trim().toLowerCase();
  let list = all.filter((n) => n.name.toLowerCase().includes(q));
  const s = sortEl.value;
  if (s === 'price-asc') list.sort((a, b) => (a.price || 1e9) - (b.price || 1e9));
  else if (s === 'price-desc') list.sort((a, b) => (b.price || 0) - (a.price || 0));
  else if (s === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
  grid.innerHTML = '';
  if (!list.length) { grid.innerHTML = '<p class="mk-loading">Aucune relique ne correspond.</p>'; return; }
  const frag = document.createDocumentFragment();
  for (const n of list) frag.appendChild(card(n));
  grid.appendChild(frag);
}

function openModal(nft) {
  modalEl.style.display = 'flex';
  const traits = (nft.traits || []).map((t) =>
    `<div class="trait"><span class="t-type">${t.type}</span><span class="t-val">${t.value}</span></div>`).join('');
  modalEl.innerHTML = `
    <div class="nft-modal">
      <button class="nft-close" id="nft-close">✕</button>
      <div class="nft-art"><canvas id="m-canvas" width="420" height="420"></canvas></div>
      <div class="nft-meta">
        <div class="nft-tag">${nft.live ? 'RELIQUE EN DIRECT · xrp.cafe' : 'RELIQUE DE DARKFIZ'}</div>
        <h2>${nft.name}</h2>
        <p class="nft-desc">${nft.description || ''}</p>
        <div class="nft-row"><span>Identifiant</span><code>${nft.id}</code></div>
        <div class="nft-row"><span>Prix</span><strong>${nft.price ? nft.price + ' ' + (nft.currency || 'XRP') : 'Hors marché'}</strong></div>
        <div class="nft-traits">${traits}</div>
        <div class="nft-links">
          <a class="btn" href="${COLLECTION_URL}" target="_blank" rel="noopener">Acheter sur xrp.cafe ↗</a>
          <a class="btn ghost" href="game.html">Trouver dans le château</a>
        </div>
      </div>
    </div>`;
  drawArt(modalEl.querySelector('#m-canvas'), nft);
  modalEl.querySelector('#nft-close').onclick = () => { modalEl.style.display = 'none'; modalEl.innerHTML = ''; };
}

modalEl.addEventListener('click', (e) => {
  if (e.target === modalEl) { modalEl.style.display = 'none'; modalEl.innerHTML = ''; }
});
searchEl.addEventListener('input', render);
sortEl.addEventListener('change', render);

(async function init() {
  grid.innerHTML = '<p class="mk-loading">Invocation de la collection Darkfiz…</p>';
  const { items, source } = await loadCollection();
  all = items;
  statusEl.innerHTML = source === 'live'
    ? `<span class="live">● EN DIRECT</span> — ${items.length} reliques chargées depuis xrp.cafe`
    : `<span class="offline">● MODE RELIQUE</span> — ${items.length} pièces générées · <a href="${COLLECTION_URL}" target="_blank" rel="noopener">voir la vraie collection sur xrp.cafe ↗</a>`;
  render();
})();
