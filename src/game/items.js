import * as THREE from 'three';
import { COL } from './config.js';
import { roomCenter } from '../data/rooms.js';
import { paintRelic } from '../data/nftData.js';

export const WEAPONS = {
  fists: { name: 'Poings', damage: 8, range: 2.2, cooldown: 0.45 },
  knife: { name: 'Couteau', damage: 18, range: 2.4, cooldown: 0.32 },
  sword: { name: 'Épée', damage: 34, range: 3.0, cooldown: 0.5 },
  axe:   { name: 'Hache', damage: 55, range: 2.9, cooldown: 0.75 },
};

function wire(geo, color, opacity = 0.95) {
  return new THREE.LineSegments(
    new THREE.WireframeGeometry(geo),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
}

// --- small wireframe icons for weapons (used for pickups and the viewmodel) -
function buildWeaponShape(type, color = COL.bone) {
  const g = new THREE.Group();
  if (type === 'knife') {
    const blade = wire(new THREE.ConeGeometry(0.08, 0.7, 4), color); blade.position.y = 0.45; g.add(blade);
    g.add(wire(new THREE.BoxGeometry(0.06, 0.3, 0.06), color));
  } else if (type === 'sword') {
    const blade = wire(new THREE.BoxGeometry(0.08, 1.2, 0.03), color); blade.position.y = 0.7; g.add(blade);
    g.add(wire(new THREE.BoxGeometry(0.5, 0.08, 0.08), COL.gold));
    const grip = wire(new THREE.BoxGeometry(0.07, 0.3, 0.07), color); grip.position.y = -0.2; g.add(grip);
  } else if (type === 'axe') {
    const handle = wire(new THREE.BoxGeometry(0.06, 1.1, 0.06), color); g.add(handle);
    const head = wire(new THREE.BoxGeometry(0.5, 0.4, 0.06), color); head.position.y = 0.5; head.position.x = 0.15; g.add(head);
  }
  return g;
}

function buildKey(color = COL.gold) {
  const g = new THREE.Group();
  const ring = wire(new THREE.TorusGeometry(0.22, 0.06, 6, 12), color); g.add(ring);
  const shaft = wire(new THREE.BoxGeometry(0.06, 0.5, 0.06), color); shaft.position.y = -0.35; g.add(shaft);
  const bit = wire(new THREE.BoxGeometry(0.18, 0.08, 0.06), color); bit.position.set(0.1, -0.5, 0); g.add(bit);
  return g;
}

function buildChest(color = COL.gold) {
  const g = new THREE.Group();
  g.add(wire(new THREE.BoxGeometry(0.7, 0.45, 0.5), color));
  const lid = wire(new THREE.BoxGeometry(0.72, 0.2, 0.52), color); lid.position.y = 0.32; g.add(lid);
  return g;
}

// A floating, collectible pickup (weapon / key / treasure).
export class Pickup {
  constructor(kind, payload, pos, label) {
    this.kind = kind;          // 'weapon' | 'key' | 'treasure'
    this.payload = payload;    // weapon type | key id | xrp amount
    this.label = label;
    this.collected = false;
    this.phase = Math.random() * Math.PI * 2;

    this.mesh = new THREE.Group();
    let icon;
    if (kind === 'weapon') icon = buildWeaponShape(payload);
    else if (kind === 'key') icon = buildKey();
    else icon = buildChest();
    this.mesh.add(icon);

    // glowing base ring
    const ring = wire(new THREE.TorusGeometry(0.55, 0.03, 6, 20),
      kind === 'weapon' ? COL.bone : COL.gold, 0.5);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.6;
    this.mesh.add(ring);

    this.mesh.position.copy(pos);
    this.mesh.position.y = 1.2;
  }

  update(dt) {
    this.phase += dt;
    this.mesh.rotation.y += dt * 1.2;
    this.mesh.position.y = 1.2 + Math.sin(this.phase * 2) * 0.15;
  }
}

export class ItemManager {
  constructor(scene) {
    this.scene = scene;
    this.pickups = [];
  }

  add(kind, payload, pos, label) {
    const p = new Pickup(kind, payload, pos, label);
    this.pickups.push(p);
    this.scene.add(p.mesh);
    return p;
  }

  spawnFromRooms(rooms) {
    for (const room of rooms) {
      const c = roomCenter(room);
      if (room.weapon) this.add('weapon', room.weapon, new THREE.Vector3(c.x, 0, c.z), WEAPONS[room.weapon].name);
      if (room.key) {
        const label = room.key.replace('_', ' ');
        this.add('key', room.key, new THREE.Vector3(c.x + 2.5, 0, c.z - 2), 'Clé (' + label + ')');
      }
      if (room.treasure) this.add('treasure', room.treasure, new THREE.Vector3(c.x - 2.5, 0, c.z + 2), 'Trésor ' + room.treasure + ' XRP');
    }
  }

  update(dt) { for (const p of this.pickups) if (!p.collected) p.update(dt); }

  nearest(pos, radius = 2.4) {
    let best = null, bestD = radius;
    for (const p of this.pickups) {
      if (p.collected) continue;
      const d = Math.hypot(p.mesh.position.x - pos.x, p.mesh.position.z - pos.z);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  collect(pickup) {
    pickup.collected = true;
    this.scene.remove(pickup.mesh);
  }
}

// --- first-person weapon viewmodel ----------------------------------------
export class WeaponView {
  constructor(camera) {
    this.camera = camera;
    this.group = new THREE.Group();
    camera.add(this.group);
    this.group.position.set(0.45, -0.4, -0.9);
    this.swingT = 0;
    this.current = null;
    this.setWeapon('fists');
  }

  setWeapon(type) {
    this.current = type;
    this.group.clear();
    if (type === 'fists') {
      const fist = wire(new THREE.BoxGeometry(0.28, 0.28, 0.4), COL.bone);
      this.group.add(fist);
    } else {
      const shape = buildWeaponShape(type, COL.bone);
      shape.scale.setScalar(0.9);
      shape.rotation.z = -0.4;
      this.group.add(shape);
    }
  }

  swing() { this.swingT = 1; }

  update(dt) {
    if (this.swingT > 0) this.swingT = Math.max(0, this.swingT - dt * 5);
    const s = Math.sin(this.swingT * Math.PI);
    this.group.rotation.x = -s * 1.1;
    this.group.rotation.z = (this.current === 'fists' ? 0 : -0.4) - s * 0.4;
    this.group.position.z = -0.9 + s * 0.25;
  }
}

// --- NFT paintings ---------------------------------------------------------
function makeRelicTexture(nft) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  paintRelic(canvas, nft.seed, {});
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  // try to upgrade to the live NFT image if one is available
  if (nft.image) {
    new THREE.TextureLoader().setCrossOrigin('anonymous').load(
      nft.image,
      (loaded) => { loaded.colorSpace = THREE.SRGBColorSpace; mat.map = loaded; mat.needsUpdate = true; },
      undefined,
      () => {}
    );
  }
  return mat;
}

export class Painting {
  constructor(nft, anchor, wallet) {
    this.nft = nft;
    this.wallet = wallet;
    this.group = new THREE.Group();
    const W = 3.0, H = 2.2;

    const mat = makeRelicTexture(nft);
    const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
    this.group.add(canvasMesh);

    // ornate wireframe frame
    const frame = wire(new THREE.BoxGeometry(W + 0.4, H + 0.4, 0.12), COL.nft, 0.9);
    frame.position.z = -0.07;
    this.group.add(frame);

    // soft halo backing so the art glows in the monochrome world
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(W + 1.4, H + 1.4),
      new THREE.MeshBasicMaterial({ color: COL.nft, transparent: true, opacity: 0.06, side: THREE.DoubleSide })
    );
    halo.position.z = -0.1;
    this.group.add(halo);

    this.group.position.copy(anchor.pos);
    this.group.rotation.y = anchor.rotY;
    // interaction anchor point pushed slightly into the room
    this.worldPos = anchor.pos.clone();
  }
}

export class PaintingManager {
  constructor(scene) {
    this.scene = scene;
    this.paintings = [];
  }

  // assign NFTs sequentially across all gallery rooms' anchors
  populate(rooms, anchorsByRoom, nfts) {
    let idx = 0;
    for (const room of rooms) {
      const anchors = anchorsByRoom[room.id];
      if (!anchors || !anchors.length) continue;
      for (const anchor of anchors) {
        const nft = nfts[idx % nfts.length];
        idx++;
        const p = new Painting(nft, anchor, room.wallet);
        this.paintings.push(p);
        this.scene.add(p.group);
      }
    }
  }

  nearest(pos, radius = 3.2) {
    let best = null, bestD = radius;
    for (const p of this.paintings) {
      const d = Math.hypot(p.worldPos.x - pos.x, p.worldPos.z - pos.z);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }
}
