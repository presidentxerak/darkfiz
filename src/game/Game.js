import * as THREE from 'three';
import { COL } from './config.js';
import { ROOMS, roomById } from '../data/rooms.js';
import { ROOM_LORE, INTRO, OUTRO } from '../data/lore.js';
import { loadCollection } from '../data/nftData.js';
import { Castle } from './Castle.js';
import { Player } from './Player.js';
import { EnemyManager } from './entities.js';
import { ItemManager, PaintingManager, WeaponView, WEAPONS } from './items.js';
import { OracleManager, Dialogue, showNFTModal } from './dialogue.js';
import { HUD } from './hud.js';
import { Minimap } from './minimap.js';
import { AudioFX } from './audio.js';

const BOUNTY = { ghost: 50, monster: 120, entity: 90, wraith: 400 };

export class Game {
  constructor(mount) {
    this.mount = mount;
    this.state = 'intro';
    this.clock = new THREE.Clock();
    this.audio = new AudioFX();
    this.attackCD = 0;
    this.ownedWeapons = new Set(['fists']);

    this._initThree();
    this._initWorld();
    this._initUI();
    this._initInput();
    this._loadNFTs();

    this._intro();
    this._animate();
  }

  _initThree() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.mount.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COL.ink);
    this.scene.fog = new THREE.FogExp2(COL.ink, 0.022);

    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 600);
    this.scene.add(this.camera);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _initWorld() {
    this.castle = new Castle();
    this.scene.add(this.castle.group);

    this.player = new Player(this.camera, this.renderer.domElement, this.castle.colliders);
    this.player.spawn(this.castle.spawnPoint);

    this.enemies = new EnemyManager(this.scene, this.castle.colliders);
    this.enemies.spawnFromRooms(ROOMS);
    for (const e of this.enemies.enemies) e.mesh.userData.enemy = e;

    this.items = new ItemManager(this.scene);
    this.items.spawnFromRooms(ROOMS);

    this.oracles = new OracleManager(this.scene);
    this.oracles.spawnFromRooms(ROOMS);

    this.paintings = new PaintingManager(this.scene);
    this.weaponView = new WeaponView(this.camera);

    this._addDust();
    this.raycaster = new THREE.Raycaster();
  }

  _addDust() {
    const N = 600;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 80;
      pos[i * 3 + 1] = Math.random() * 14;
      pos[i * 3 + 2] = Math.random() * 120 - 12;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(geo, new THREE.PointsMaterial({
      color: COL.ash, size: 0.06, transparent: true, opacity: 0.4,
    }));
    this.scene.add(this.dust);
  }

  _initUI() {
    this.hud = new HUD(document.getElementById('hud'));
    this.minimap = new Minimap(
      document.getElementById('minimap'),
      document.getElementById('mapcanvas')
    );
    this.dialogue = new Dialogue(document.getElementById('dialogue'));
    this.nftModalEl = document.getElementById('nft-modal');
    this.mapOverlay = document.getElementById('map-overlay');
    this.introEl = document.getElementById('intro');
    this.pauseEl = document.getElementById('pause');
    this.endEl = document.getElementById('endscreen');

    this.minimap.discover('gatehouse'); // reveal the entrance as a reference
    this.hud.setHealth(this.player.health, this.player.maxHealth);
    this.hud.setWeapon(WEAPONS.fists.name);
    this.hud.setObjective('Entre dans le château et trouve la Clé Genèse.');
  }

  async _loadNFTs() {
    const { items, source } = await loadCollection();
    this.nfts = items;
    const galleryRooms = ROOMS.filter((r) => r.gallery);
    this.paintings.populate(galleryRooms, this.castle.paintingAnchors, items);
    if (source === 'live') this.hud.toast('Collection Darkfiz chargée en direct depuis xrp.cafe ✦');
    else this.hud.toast('Reliques de Darkfiz invoquées (mode hors-ligne)');
  }

  // ---- input --------------------------------------------------------------
  _initInput() {
    const controls = this.player.controls;

    controls.addEventListener('unlock', () => {
      if (this.state === 'playing') this._pause();
    });

    window.addEventListener('keydown', (e) => {
      if (this.state === 'dialogue' || this.state === 'modal') return;
      switch (e.code) {
        case 'KeyE': this._interact(); break;
        case 'KeyM': this._toggleMap(); break;
        case 'Escape': if (this.state === 'playing') controls.unlock(); break;
        case 'Digit1': this._switchWeapon('fists'); break;
        case 'Digit2': this._switchWeapon('knife'); break;
        case 'Digit3': this._switchWeapon('sword'); break;
        case 'Digit4': this._switchWeapon('axe'); break;
      }
    });

    this.renderer.domElement.addEventListener('mousedown', (e) => {
      if (e.button === 0 && this.state === 'playing') this._attack();
    });

    // intro / pause / end buttons
    document.getElementById('intro-start').onclick = () => this._begin();
    document.getElementById('pause-resume').onclick = () => this._resume();
    document.getElementById('end-restart').onclick = () => location.reload();
  }

  _switchWeapon(type) {
    if (!this.ownedWeapons.has(type)) return;
    this.player.weapon = type;
    this.weaponView.setWeapon(type);
    this.hud.setWeapon(WEAPONS[type].name);
  }

  _begin() {
    this.introEl.style.display = 'none';
    this.state = 'playing';
    this.player.controls.lock();
    this.audio._ensure();
  }
  _pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.pauseEl.style.display = 'flex';
  }
  _resume() {
    this.pauseEl.style.display = 'none';
    this.state = 'playing';
    this.player.controls.lock();
  }

  _toggleMap() {
    const open = this.minimap.toggleFull();
    this.mapOverlay.style.display = open ? 'flex' : 'none';
  }

  // ---- interaction --------------------------------------------------------
  _currentTargets() {
    const pos = this.player.obj.position;
    return {
      gate: this.castle.nearestGate(pos),
      pickup: this.items.nearest(pos),
      oracle: this.oracles.nearest(pos),
      painting: this.paintings.nearest(pos),
    };
  }

  _interact() {
    if (this.state !== 'playing') return;
    const t = this._currentTargets();
    if (t.gate) return this._tryGate(t.gate);
    if (t.pickup) return this._collect(t.pickup);
    if (t.oracle) return this._openOracle(t.oracle);
    if (t.painting) return this._openPainting(t.painting);
  }

  _tryGate(gate) {
    if (this.player.hasKey(gate.key)) {
      this.castle.openGate(gate);
      this.audio.key();
      this.hud.toast('🗝 La herse se lève — passage ouvert.');
    } else {
      this.audio.error();
      this.hud.toast('🔒 Verrouillé. Il te faut la ' + gate.key.replace('_', ' ') + '.');
    }
  }

  _collect(p) {
    this.items.collect(p);
    if (p.kind === 'weapon') {
      this.ownedWeapons.add(p.payload);
      this._switchWeapon(p.payload);
      this.audio.pickup();
      this.hud.toast('⚔ ' + WEAPONS[p.payload].name + ' récupéré ! (touche pour changer d\'arme)');
    } else if (p.kind === 'key') {
      this.player.inventory.add(p.payload);
      this.hud.setKeys([...this.player.inventory]);
      this.audio.key();
      this.hud.toast('🗝 Clé obtenue : ' + p.payload.replace('_', ' '));
    } else {
      this.player.score += p.payload;
      this.hud.setScore(this.player.score);
      this.audio.pickup();
      this.hud.toast('✦ Trésor : +' + p.payload + ' XRP');
    }
  }

  _openOracle(oracle) {
    this.state = 'dialogue';
    this.player.controls.unlock();
    this.dialogue.open(oracle, {
      onSolved: (o, riddle) => {
        if (riddle.grantsKey) {
          this.player.inventory.add(riddle.grantsKey);
          this.hud.setKeys([...this.player.inventory]);
          this.hud.toast('🗝 ' + riddle.grantsKey.replace('_', ' ') + ' accordée par l\'Oracle !');
          this.hud.setObjective('Ouvre la porte du Trône et rallume le Registre.');
        }
        this.player.score += 250;
        this.hud.setScore(this.player.score);
        this.audio.win();
      },
      onClose: () => { this.state = 'playing'; this.player.controls.lock(); },
    });
  }

  _openPainting(p) {
    this.state = 'modal';
    this.player.controls.unlock();
    showNFTModal(this.nftModalEl, p.nft, p.wallet, () => {
      this.state = 'playing';
      this.player.controls.lock();
    });
  }

  // ---- combat -------------------------------------------------------------
  _attack() {
    if (this.attackCD > 0) return;
    const type = this.player.weapon || 'fists';
    const w = WEAPONS[type];
    this.attackCD = w.cooldown;
    this.weaponView.swing();
    this.audio.swing();

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0; forward.normalize();
    const pos = this.player.obj.position;
    let hitAny = false;

    for (const e of this.enemies.enemies) {
      const dx = e.mesh.position.x - pos.x, dz = e.mesh.position.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > w.range) continue;
      const dot = (dx / dist) * forward.x + (dz / dist) * forward.z;
      if (dot < 0.6) continue; // must be roughly in front
      hitAny = true;
      const killed = e.hit(w.damage);
      if (killed) {
        const bounty = BOUNTY[e.type] || 50;
        this.player.score += bounty;
        this.hud.setScore(this.player.score);
        this.hud.toast('☠ ' + e.stats.label + ' vaincu ! +' + bounty + ' XRP');
        this.audio.kill();
      } else {
        this.audio.hit();
      }
    }
    if (hitAny) this.hud.hitmarker();
  }

  // ---- loop ---------------------------------------------------------------
  _roomUpdate() {
    const pos = this.player.obj.position;
    const room = this.castle.roomAt(pos.x, pos.z);
    const id = room ? room.id : (pos.z > 95 ? 'exterior' : null);
    if (id && id !== this._lastRoom) {
      this._lastRoom = id;
      this.minimap.discover(id);
      const name = id === 'exterior' ? 'Les Abords de Darkfiz' : (roomById[id]?.name || '');
      this.hud.setRoom(name);
      const lore = ROOM_LORE[id];
      if (lore && !this._seenLore?.has(id)) {
        (this._seenLore ||= new Set()).add(id);
        this.hud.toast(lore, 6000);
      }
      if (id === 'throne' && this.state === 'playing') this._win();
    }
    this.minimap.setData({ current: room ? room.id : null });
  }

  _updatePrompt() {
    const t = this._currentTargets();
    let msg = null;
    if (t.gate) {
      msg = this.player.hasKey(t.gate.key)
        ? '<b>E</b> — Ouvrir la herse 🗝'
        : '🔒 Verrouillé — ' + t.gate.key.replace('_', ' ') + ' requise';
    } else if (t.pickup) msg = '<b>E</b> — Ramasser : ' + t.pickup.label;
    else if (t.oracle) msg = '<b>E</b> — Parler à ' + t.oracle.def.name;
    else if (t.painting) msg = '<b>E</b> — Examiner « ' + t.painting.nft.name + ' »';
    this.hud.prompt(msg);
  }

  _win() {
    this.state = 'won';
    this.player.controls.unlock();
    this.audio.win();
    this._showEnd('LE REGISTRE RENAÎT', OUTRO, true);
  }
  _die() {
    this.state = 'dead';
    this.player.controls.unlock();
    this.audio.hurt();
    this._showEnd('TU AS ÉTÉ EFFACÉ', [
      'Le Vide t\'a repris. Ta transaction est annulée.',
      'Mais rien n\'est jamais vraiment perdu sur la chaîne…',
    ], false);
  }
  _showEnd(title, lines, victory) {
    this.endEl.style.display = 'flex';
    this.endEl.querySelector('#end-title').textContent = title;
    this.endEl.querySelector('#end-title').className = victory ? 'win' : 'lose';
    this.endEl.querySelector('#end-body').innerHTML = lines.map((l) => `<p>${l}</p>`).join('') +
      `<p class="end-score">Butin total : ✦ ${this.player.score.toLocaleString('fr-FR')} XRP</p>`;
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());

    if (this.state === 'playing') {
      this.attackCD = Math.max(0, this.attackCD - dt);
      this.player.update(dt);
      const dmg = this.enemies.update(dt, this.player.obj.position);
      if (dmg > 0) {
        const dead = this.player.damage(dmg);
        this.hud.damageFlash();
        this.audio.hurt();
        if (dead) this._die();
      }
      this.items.update(dt);
      this.oracles.update(dt);
      this.weaponView.update(dt);

      this._roomUpdate();
      this._updatePrompt();

      this.hud.setHealth(this.player.health, this.player.maxHealth);
      this.hud.setStamina(this.player.stamina);
    } else {
      // keep oracles/dust gently animating behind overlays
      this.oracles.update(dt);
    }

    this.hud.update(dt);

    // minimap data
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    this.minimap.setData({
      pos: this.player.obj.position,
      yaw: Math.atan2(forward.x, -forward.z),
      enemies: this.enemies.enemies.map((e) => ({ x: e.mesh.position.x, z: e.mesh.position.z })),
      items: this.items.pickups.filter((p) => !p.collected).map((p) => ({ x: p.mesh.position.x, z: p.mesh.position.z, kind: p.kind })),
      oracles: this.oracles.oracles.map((o) => ({ x: o.pos.x, z: o.pos.z })),
    });
    this.minimap.render();

    if (this.dust) this.dust.rotation.y += dt * 0.01;
    this.renderer.render(this.scene, this.camera);
  }

  _intro() {
    const body = this.introEl.querySelector('#intro-body');
    body.innerHTML = INTRO.map((l) => l === '' ? '<br/>' : `<p>${l}</p>`).join('');
  }
}
