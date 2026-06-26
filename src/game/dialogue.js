import * as THREE from 'three';
import { COL } from './config.js';
import { roomCenter } from '../data/rooms.js';
import { ORACLES, COLLECTION_URL } from '../data/lore.js';
import { paintRelic } from '../data/nftData.js';

function wire(geo, color, opacity = 0.9) {
  return new THREE.LineSegments(
    new THREE.WireframeGeometry(geo),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
}

const strip = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9 ]/g, '').trim();

// --- glowing oracle figures ------------------------------------------------
export class OracleManager {
  constructor(scene) {
    this.scene = scene;
    this.oracles = [];
  }

  spawnFromRooms(rooms) {
    for (const room of rooms) {
      if (!room.oracle) continue;
      const def = ORACLES[room.oracle];
      const c = roomCenter(room);
      const g = new THREE.Group();
      const robe = wire(new THREE.ConeGeometry(0.7, 2.0, 8), def.color, 0.7);
      robe.position.y = 1.0; g.add(robe);
      const head = wire(new THREE.IcosahedronGeometry(0.35, 0), def.color, 0.9);
      head.position.y = 2.1; g.add(head);
      const halo = wire(new THREE.TorusGeometry(0.55, 0.04, 6, 18), COL.gold, 0.8);
      halo.position.y = 2.55; halo.rotation.x = Math.PI / 2; g.add(halo);
      g.position.set(c.x, 0, c.z - 3);
      this.scene.add(g);
      this.oracles.push({ id: room.oracle, def, mesh: g, pos: g.position.clone(), solved: false });
    }
  }

  update(dt) {
    for (const o of this.oracles) {
      o.mesh.rotation.y += dt * 0.5;
      o.mesh.children[2].rotation.z += dt * 1.5;
      o.mesh.position.y = Math.sin(performance.now() / 700 + o.pos.x) * 0.12;
    }
  }

  nearest(pos, radius = 3.2) {
    let best = null, bestD = radius;
    for (const o of this.oracles) {
      const d = Math.hypot(o.pos.x - pos.x, o.pos.z - pos.z);
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }
}

// --- conversation + riddle overlay ----------------------------------------
export class Dialogue {
  constructor(el) {
    this.el = el;
    this.active = false;
    this.onClose = null;
  }

  open(oracle, { onSolved, onClose }) {
    this.active = true;
    this.oracle = oracle;
    this.onSolved = onSolved;
    this.onClose = onClose;
    this.lineIdx = 0;
    this.el.style.display = 'flex';
    this._renderLines();
  }

  _frame(inner) {
    this.el.innerHTML = `
      <div class="dlg-panel" style="--glow:#${this.oracle.def.color.toString(16).padStart(6, '0')}">
        <div class="dlg-name">${this.oracle.def.name}</div>
        <div class="dlg-body">${inner}</div>
      </div>`;
  }

  _renderLines() {
    const def = this.oracle.def;
    const line = def.lines[this.lineIdx];
    const last = this.lineIdx >= def.lines.length - 1;
    this._frame(`
      <p class="dlg-text">${line}</p>
      <div class="dlg-actions">
        <button id="dlg-next" class="btn">${last ? (this.oracle.solved ? 'Fermer' : 'Continuer ▸') : 'Suivant ▸'}</button>
        <button id="dlg-close" class="btn ghost">Quitter</button>
      </div>`);
    this.el.querySelector('#dlg-next').onclick = () => {
      if (!last) { this.lineIdx++; this._renderLines(); }
      else if (this.oracle.solved) this.close();
      else this._renderRiddle();
    };
    this.el.querySelector('#dlg-close').onclick = () => this.close();
  }

  _renderRiddle(msg = '', showHint = false) {
    const r = this.oracle.def.riddle;
    this._frame(`
      <p class="dlg-riddle">« ${r.question} »</p>
      ${showHint ? `<p class="dlg-hint">Indice : ${r.hint}</p>` : ''}
      ${msg ? `<p class="dlg-msg">${msg}</p>` : ''}
      <div class="dlg-input-row">
        <input id="dlg-answer" class="dlg-input" placeholder="Ta réponse…" autocomplete="off" />
        <button id="dlg-submit" class="btn">Répondre</button>
      </div>
      <div class="dlg-actions">
        <button id="dlg-hint" class="btn ghost">Indice</button>
        <button id="dlg-close" class="btn ghost">Quitter</button>
      </div>`);
    const input = this.el.querySelector('#dlg-answer');
    input.focus();
    const submit = () => this._checkAnswer(input.value);
    this.el.querySelector('#dlg-submit').onclick = submit;
    input.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
    this.el.querySelector('#dlg-hint').onclick = () => this._renderRiddle('', true);
    this.el.querySelector('#dlg-close').onclick = () => this.close();
  }

  _checkAnswer(value) {
    const r = this.oracle.def.riddle;
    const a = strip(value);
    if (!a) return;
    const ok = r.accepted.some((acc) => strip(acc) === a);
    if (ok) {
      this.oracle.solved = true;
      this._frame(`
        <p class="dlg-text dlg-reward">✦ ${r.reward}</p>
        <div class="dlg-actions"><button id="dlg-close" class="btn">Fermer</button></div>`);
      this.el.querySelector('#dlg-close').onclick = () => this.close();
      if (this.onSolved) this.onSolved(this.oracle, r);
    } else {
      const panel = this.el.querySelector('.dlg-panel');
      panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake');
      this._renderRiddle('Le Registre rejette cette réponse. Essaie encore.', true);
    }
  }

  close() {
    this.active = false;
    this.el.style.display = 'none';
    this.el.innerHTML = '';
    if (this.onClose) this.onClose();
  }
}

// --- NFT detail modal ------------------------------------------------------
export function showNFTModal(el, nft, wallet, onClose) {
  el.style.display = 'flex';
  const traits = (nft.traits || []).map((t) =>
    `<div class="trait"><span class="t-type">${t.type}</span><span class="t-val">${t.value}</span></div>`).join('');
  const price = nft.price ? `${nft.price} ${nft.currency || 'XRP'}` : 'Hors marché';
  el.innerHTML = `
    <div class="nft-modal">
      <button class="nft-close" id="nft-close">✕</button>
      <div class="nft-art"><canvas id="nft-canvas" width="420" height="420"></canvas></div>
      <div class="nft-meta">
        <div class="nft-tag">${nft.live ? 'RELIQUE EN DIRECT' : 'RELIQUE DE DARKFIZ'}</div>
        <h2>${nft.name}</h2>
        <p class="nft-desc">${nft.description || ''}</p>
        <div class="nft-row"><span>Coffre (wallet)</span><code>${wallet}</code></div>
        <div class="nft-row"><span>Prix</span><strong>${price}</strong></div>
        <div class="nft-traits">${traits}</div>
        <div class="nft-links">
          <a class="btn" href="marketplace.html" >Voir la Marketplace</a>
          <a class="btn ghost" href="${COLLECTION_URL}" target="_blank" rel="noopener">xrp.cafe ↗</a>
        </div>
      </div>
    </div>`;
  const canvas = el.querySelector('#nft-canvas');
  paintRelic(canvas, nft.seed, {});
  if (nft.image) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    img.src = nft.image;
  }
  const close = () => { el.style.display = 'none'; el.innerHTML = ''; if (onClose) onClose(); };
  el.querySelector('#nft-close').onclick = close;
}
