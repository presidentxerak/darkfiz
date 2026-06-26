import { ROOM } from './config.js';
import { ROOMS, CONNECTIONS, roomById, roomCenter } from '../data/rooms.js';

const cssHex = (n) => '#' + n.toString(16).padStart(6, '0');

const TYPE_COL = {
  entrance: '#e9eef7',
  empty: '#5a6678',
  combat: '#ff6b80',
  gallery: '#b98bff',
  oracle: '#6bf0ff',
  treasure: '#ffd86b',
  throne: '#ffd86b',
};

const BOUNDS = { minX: -32, maxX: 32, minZ: -14, maxZ: 108 };

export class Minimap {
  constructor(smallCanvas, fullCanvas) {
    this.small = smallCanvas;
    this.full = fullCanvas;
    this.discovered = new Set();
    this.data = { pos: { x: 0, z: 0 }, yaw: 0, enemies: [], items: [], oracles: [], current: null };
    this.fullOpen = false;
  }

  discover(id) { if (id) this.discovered.add(id); }
  setData(d) { Object.assign(this.data, d); }
  toggleFull() { this.fullOpen = !this.fullOpen; return this.fullOpen; }

  _proj(x, z, W, H, pad) {
    const sx = (x - BOUNDS.minX) / (BOUNDS.maxX - BOUNDS.minX);
    const sy = (z - BOUNDS.minZ) / (BOUNDS.maxZ - BOUNDS.minZ);
    return { mx: pad + sx * (W - 2 * pad), my: pad + sy * (H - 2 * pad) };
  }

  _draw(canvas, opts) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const pad = opts.labels ? 26 : 8;
    const scale = (W - 2 * pad) / (BOUNDS.maxX - BOUNDS.minX);
    const rw = ROOM * scale;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(5,6,10,0.82)';
    ctx.fillRect(0, 0, W, H);

    // doorway connectors
    ctx.strokeStyle = 'rgba(125,138,160,0.35)';
    ctx.lineWidth = opts.labels ? 3 : 1.5;
    for (const [a, b] of CONNECTIONS) {
      const ca = roomCenter(roomById[a]), cb = roomCenter(roomById[b]);
      if (!opts.all && !(this.discovered.has(a) && this.discovered.has(b))) continue;
      const pa = this._proj(ca.x, ca.z, W, H, pad), pb = this._proj(cb.x, cb.z, W, H, pad);
      ctx.beginPath(); ctx.moveTo(pa.mx, pa.my); ctx.lineTo(pb.mx, pb.my); ctx.stroke();
    }

    // rooms
    for (const r of ROOMS) {
      const known = this.discovered.has(r.id);
      if (!opts.all && !known) continue;
      const c = roomCenter(r);
      const p = this._proj(c.x, c.z, W, H, pad);
      const col = TYPE_COL[r.type] || '#5a6678';
      ctx.globalAlpha = known ? 1 : 0.28;
      ctx.fillStyle = col + (known ? '22' : '11');
      ctx.strokeStyle = col;
      ctx.lineWidth = r.id === this.data.current ? 2.5 : 1.2;
      ctx.fillRect(p.mx - rw / 2, p.my - rw / 2, rw, rw);
      ctx.strokeRect(p.mx - rw / 2, p.my - rw / 2, rw, rw);
      if (r.gallery && known) {
        ctx.fillStyle = '#b98bff';
        ctx.beginPath(); ctx.arc(p.mx, p.my, opts.labels ? 4 : 2.2, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (opts.labels && known) {
        ctx.fillStyle = 'rgba(233,238,247,0.85)';
        ctx.font = '11px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(r.name, p.mx, p.my - rw / 2 - 4);
      }
    }

    // items
    for (const it of this.data.items) {
      const p = this._proj(it.x, it.z, W, H, pad);
      ctx.fillStyle = it.kind === 'weapon' ? '#e9eef7' : '#ffd86b';
      const s = opts.labels ? 4 : 2.5;
      if (it.kind === 'treasure') { ctx.save(); ctx.translate(p.mx, p.my); ctx.rotate(Math.PI / 4); ctx.fillRect(-s, -s, s * 2, s * 2); ctx.restore(); }
      else ctx.fillRect(p.mx - s, p.my - s, s * 2, s * 2);
    }

    // oracles
    for (const o of this.data.oracles) {
      const p = this._proj(o.x, o.z, W, H, pad);
      ctx.strokeStyle = '#6bf0ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.mx, p.my, opts.labels ? 5 : 3, 0, 7); ctx.stroke();
    }

    // enemies
    for (const e of this.data.enemies) {
      const p = this._proj(e.x, e.z, W, H, pad);
      ctx.fillStyle = '#ff3b57';
      ctx.beginPath(); ctx.arc(p.mx, p.my, opts.labels ? 4 : 2.5, 0, 7); ctx.fill();
    }

    // player arrow
    const pp = this._proj(this.data.pos.x, this.data.pos.z, W, H, pad);
    ctx.save();
    ctx.translate(pp.mx, pp.my);
    ctx.rotate(this.data.yaw);
    ctx.fillStyle = '#7CFFB2';
    const a = opts.labels ? 9 : 6;
    ctx.beginPath();
    ctx.moveTo(0, -a); ctx.lineTo(a * 0.6, a * 0.7); ctx.lineTo(0, a * 0.3); ctx.lineTo(-a * 0.6, a * 0.7);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    if (opts.labels) {
      // legend
      ctx.font = '12px "Courier New", monospace';
      ctx.textAlign = 'left';
      const legend = [['#7CFFB2', 'Toi'], ['#ff3b57', 'Ennemi'], ['#6bf0ff', 'Oracle'],
        ['#e9eef7', 'Arme'], ['#ffd86b', 'Trésor / Clé'], ['#b98bff', 'Salle NFT']];
      legend.forEach(([c, t], i) => {
        const y = H - 14 - (legend.length - 1 - i) * 18;
        ctx.fillStyle = c; ctx.fillRect(14, y - 9, 11, 11);
        ctx.fillStyle = 'rgba(233,238,247,0.85)'; ctx.fillText(t, 32, y);
      });
      ctx.fillStyle = 'rgba(233,238,247,0.5)';
      ctx.textAlign = 'right';
      ctx.fillText('N ↑', W - 16, 22);
    }
  }

  render() {
    this._draw(this.small, { labels: false, all: false });
    if (this.fullOpen) this._draw(this.full, { labels: true, all: true });
  }
}
