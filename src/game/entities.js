import * as THREE from 'three';
import { COL, PLAYER_R } from './config.js';
import { roomCenter } from '../data/rooms.js';

const STATS = {
  ghost:   { hp: 30,  speed: 4.6, dmg: 6,  aggro: 17, range: 2.3, float: true,  label: 'Spectre' },
  monster: { hp: 70,  speed: 4.0, dmg: 14, aggro: 15, range: 2.7, float: false, label: 'Monstre' },
  wraith:  { hp: 150, speed: 5.0, dmg: 20, aggro: 24, range: 3.0, float: true,  label: 'Revenant' },
  entity:  { hp: 45,  speed: 6.2, dmg: 10, aggro: 19, range: 2.4, float: true,  label: 'Entité du Vide' },
};

function wire(geo, color, opacity, bodyMats) {
  const ls = new THREE.LineSegments(
    new THREE.WireframeGeometry(geo),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
  if (bodyMats) bodyMats.push(ls.material);
  return ls;
}

// Returns { group, bodyMats } so the body wireframe can flash/dim independently
// of accent pieces (eyes, crown).
function buildMesh(type) {
  const g = new THREE.Group();
  const c = COL.blood;
  const bodyMats = [];
  if (type === 'ghost') {
    g.add(wire(new THREE.SphereGeometry(0.8, 8, 6), c, 0.7, bodyMats));
    const skirt = wire(new THREE.ConeGeometry(0.85, 1.1, 8), c, 0.5, bodyMats);
    skirt.position.y = -0.9; skirt.rotation.x = Math.PI;
    g.add(skirt);
  } else if (type === 'monster') {
    g.add(wire(new THREE.BoxGeometry(1.4, 1.8, 1.2), c, 0.9, bodyMats));
    for (const sx of [-0.45, 0.45]) {
      const horn = wire(new THREE.ConeGeometry(0.18, 0.7, 5), c, 0.9, bodyMats);
      horn.position.set(sx, 1.1, 0);
      g.add(horn);
    }
  } else if (type === 'wraith') {
    g.add(wire(new THREE.ConeGeometry(1.0, 3.0, 7), c, 0.55, bodyMats));
    const crown = wire(new THREE.TorusGeometry(0.55, 0.12, 5, 9), COL.gold, 0.9);
    crown.position.y = 1.5; crown.rotation.x = Math.PI / 2;
    g.add(crown);
  } else { // entity
    g.add(wire(new THREE.IcosahedronGeometry(0.95, 0), c, 0.85, bodyMats));
    g.add(wire(new THREE.IcosahedronGeometry(0.5, 0), COL.nft, 0.9));
  }
  // menacing eyes
  for (const sx of [-0.22, 0.22]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 6, 6),
      new THREE.MeshBasicMaterial({ color: COL.gold })
    );
    eye.position.set(sx, type === 'monster' ? 0.5 : 0.25, type === 'wraith' ? -0.7 : 0.6);
    g.add(eye);
  }
  return { group: g, bodyMats };
}

export class Enemy {
  constructor(type, pos) {
    const s = STATS[type];
    this.type = type;
    this.stats = s;
    this.maxHp = s.hp;
    this.hp = s.hp;
    const built = buildMesh(type);
    this.mesh = built.group;
    this.bodyMats = built.bodyMats;
    this.mesh.position.copy(pos);
    this.baseY = s.float ? 1.6 : 1.1;
    this.mesh.position.y = this.baseY;
    this.phase = Math.random() * Math.PI * 2;
    this.cooldown = 0;
    this.hitFlash = 0;
    this.dead = false;
  }

  hit(dmg) {
    this.hp -= dmg;
    this.hitFlash = 0.12;
    const o = Math.max(0.2, this.hp / this.maxHp) * 0.9;
    for (const m of this.bodyMats) m.opacity = o;
    if (this.hp <= 0) { this.dead = true; return true; }
    return false;
  }

  update(dt, playerPos, colliders) {
    this.phase += dt;
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);

    const p = this.mesh.position;
    const dx = playerPos.x - p.x, dz = playerPos.z - p.z;
    const dist = Math.hypot(dx, dz);
    const s = this.stats;

    let dealt = 0;
    if (dist < s.aggro) {
      const dirX = dx / (dist || 1), dirZ = dz / (dist || 1);
      // entities strafe erratically; others home in
      const strafe = this.type === 'entity' ? Math.sin(this.phase * 3) * 0.6 : 0;
      let mvX = (dirX + -dirZ * strafe) * s.speed * dt;
      let mvZ = (dirZ + dirX * strafe) * s.speed * dt;
      if (dist > s.range) { p.x += mvX; p.z += mvZ; }
      this._collide(colliders);

      if (dist < s.range && this.cooldown <= 0) {
        dealt = s.dmg;
        this.cooldown = 1.0;
      }
      // face the player
      this.mesh.rotation.y = Math.atan2(dx, dz);
    } else {
      this.mesh.rotation.y += dt * 0.4; // idle slow spin
    }

    // bob / hover
    const hover = s.float ? Math.sin(this.phase * 2) * 0.25 : Math.abs(Math.sin(this.phase * 6)) * 0.08;
    p.y = this.baseY + hover;

    // flash white on hit, otherwise stay blood-red
    const target = this.hitFlash > 0 ? COL.bone : COL.blood;
    for (const m of this.bodyMats) m.color.set(target);
    return dealt;
  }

  _collide(colliders) {
    const p = this.mesh.position;
    const r = 0.7;
    for (const c of colliders) {
      if (p.x > c.minX - r && p.x < c.maxX + r && p.z > c.minZ - r && p.z < c.maxZ + r) {
        const penL = p.x - (c.minX - r), penR = (c.maxX + r) - p.x;
        const penT = p.z - (c.minZ - r), penB = (c.maxZ + r) - p.z;
        const m = Math.min(penL, penR, penT, penB);
        if (m === penL) p.x = c.minX - r; else if (m === penR) p.x = c.maxX + r;
        else if (m === penT) p.z = c.minZ - r; else p.z = c.maxZ + r;
      }
    }
  }
}

export class EnemyManager {
  constructor(scene, colliders) {
    this.scene = scene;
    this.colliders = colliders;
    this.enemies = [];
    this.particles = [];
  }

  spawnFromRooms(rooms) {
    for (const room of rooms) {
      if (!room.enemies) continue;
      const c = roomCenter(room);
      for (const group of room.enemies) {
        for (let i = 0; i < group.n; i++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 2 + Math.random() * 4;
          const pos = new THREE.Vector3(c.x + Math.cos(ang) * rad, 0, c.z + Math.sin(ang) * rad);
          const e = new Enemy(group.type, pos);
          this.enemies.push(e);
          this.scene.add(e.mesh);
        }
      }
    }
  }

  _death(e) {
    const ring = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1, 0)),
      new THREE.LineBasicMaterial({ color: COL.blood, transparent: true, opacity: 0.9 })
    );
    ring.position.copy(e.mesh.position);
    this.scene.add(ring);
    this.particles.push({ mesh: ring, life: 0.6, max: 0.6 });
    this.scene.remove(e.mesh);
  }

  // returns total damage dealt to player this frame
  update(dt, playerPos) {
    let dmg = 0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      dmg += e.update(dt, playerPos, this.colliders);
    }
    // sweep dead
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (this.enemies[i].dead) {
        this._death(this.enemies[i]);
        this.enemies.splice(i, 1);
      }
    }
    // particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      const k = 1 - pt.life / pt.max;
      pt.mesh.scale.setScalar(1 + k * 3);
      pt.mesh.material.opacity = Math.max(0, 1 - k);
      pt.mesh.rotation.y += dt * 4;
      if (pt.life <= 0) { this.scene.remove(pt.mesh); this.particles.splice(i, 1); }
    }
    return dmg;
  }

  get aliveCount() { return this.enemies.length; }
}
