import * as THREE from 'three';
import { ROOM, WALL_H, WALL_T, DOOR_W, DOOR_H, COL } from './config.js';
import { ROOMS, roomById, roomCenter, computeDoors } from '../data/rooms.js';

// Builds the static wireframe castle: floors, walls with doorways, the
// exterior fortress approach, plus collider boxes and anchor metadata that the
// Game uses to spawn paintings, items, enemies and oracles.
export class Castle {
  constructor() {
    this.group = new THREE.Group();
    this.colliders = [];          // { minX, maxX, minZ, maxZ }
    this.doors = computeDoors();
    this.paintingAnchors = {};    // roomId -> [{pos, rotY}]
    this.spawnPoint = new THREE.Vector3(0, 0, 5 * ROOM + ROOM * 0.95);

    this.wireMat = new THREE.LineBasicMaterial({ color: COL.bone, transparent: true, opacity: 0.55 });
    this.dimMat = new THREE.LineBasicMaterial({ color: COL.ash, transparent: true, opacity: 0.3 });

    this.gates = [];

    this._buildExterior();
    for (const r of ROOMS) this._buildRoom(r);
    this._buildGates();
  }

  // Portcullis barriers across locked doorways. Their colliders live in the
  // shared `colliders` array so the player is physically blocked until the
  // matching key opens the gate.
  _buildGates() {
    const seen = new Set();
    for (const room of ROOMS) {
      const doorset = this.doors[room.id];
      for (const side of ['N', 'S', 'E', 'W']) {
        const door = doorset[side];
        if (!door || !door.lock || door.to === 'exterior') continue;
        const pairKey = [room.id, door.to].sort().join('|');
        if (seen.has(pairKey)) continue;
        seen.add(pairKey);

        const { x: cx, z: cz } = roomCenter(room);
        const horizontal = side === 'N' || side === 'S';
        const planeZ = side === 'N' ? cz - ROOM / 2 : cz + ROOM / 2;
        const planeX = side === 'W' ? cx - ROOM / 2 : cx + ROOM / 2;
        const gx = horizontal ? cx : planeX;
        const gz = horizontal ? planeZ : cz;

        const grp = new THREE.Group();
        const barMat = new THREE.LineBasicMaterial({ color: COL.gold, transparent: true, opacity: 0.85 });
        const span = DOOR_W * 0.92;
        const nb = 5;
        for (let i = 0; i < nb; i++) {
          const t = (i / (nb - 1) - 0.5) * span;
          const bar = this._edges(new THREE.BoxGeometry(0.12, DOOR_H, 0.12), barMat);
          if (horizontal) bar.position.set(gx + t, DOOR_H / 2, gz);
          else bar.position.set(gx, DOOR_H / 2, gz + t);
          grp.add(bar);
        }
        // crossbars
        for (const yy of [DOOR_H * 0.3, DOOR_H * 0.7]) {
          const cb = this._edges(new THREE.BoxGeometry(horizontal ? span : 0.12, 0.12, horizontal ? 0.12 : span), barMat);
          cb.position.set(gx, yy, gz);
          grp.add(cb);
        }
        this.group.add(grp);

        const collider = horizontal
          ? { minX: gx - span / 2, maxX: gx + span / 2, minZ: gz - WALL_T, maxZ: gz + WALL_T }
          : { minX: gx - WALL_T, maxX: gx + WALL_T, minZ: gz - span / 2, maxZ: gz + span / 2 };
        this.colliders.push(collider);

        this.gates.push({ key: door.lock, mesh: grp, collider, pos: new THREE.Vector3(gx, 0, gz), opened: false });
      }
    }
  }

  openGate(gate) {
    if (gate.opened) return;
    gate.opened = true;
    const i = this.colliders.indexOf(gate.collider);
    if (i >= 0) this.colliders.splice(i, 1);
    gate.mesh.position.y = DOOR_H; // raise the portcullis out of the way
  }

  nearestGate(pos, radius = 3.4) {
    let best = null, bestD = radius;
    for (const g of this.gates) {
      if (g.opened) continue;
      const d = Math.hypot(g.pos.x - pos.x, g.pos.z - pos.z);
      if (d < bestD) { bestD = d; best = g; }
    }
    return best;
  }

  _edges(geo, mat) {
    return new THREE.LineSegments(new THREE.EdgesGeometry(geo), mat || this.wireMat);
  }

  _addCollider(minX, maxX, minZ, maxZ) {
    this.colliders.push({ minX, maxX, minZ, maxZ });
  }

  // A solid wall box (visual + collider).
  _wallBox(cx, cy, cz, sx, sy, sz, collide = true) {
    const mesh = this._edges(new THREE.BoxGeometry(sx, sy, sz));
    mesh.position.set(cx, cy, cz);
    this.group.add(mesh);
    if (collide) this._addCollider(cx - sx / 2, cx + sx / 2, cz - sz / 2, cz + sz / 2);
  }

  // Build one of the four walls of a room, carving a doorway if present.
  _buildWall(room, side) {
    const { x: cx, z: cz } = roomCenter(room);
    const door = this.doors[room.id][side];
    const horizontal = side === 'N' || side === 'S';
    const planeZ = side === 'N' ? cz - ROOM / 2 : cz + ROOM / 2;
    const planeX = side === 'W' ? cx - ROOM / 2 : cx + ROOM / 2;

    // Dedupe interior shared walls: only the lower-ordered room draws it.
    if (door && door.to !== 'exterior') {
      const neighbor = roomById[door.to];
      if (neighbor) {
        const order = ROOMS.indexOf(room);
        const nOrder = ROOMS.indexOf(neighbor);
        if (order > nOrder) return; // neighbor already drew this wall
      }
    }

    if (!door) {
      // solid exterior boundary wall
      if (horizontal) this._wallBox(cx, WALL_H / 2, planeZ, ROOM, WALL_H, WALL_T);
      else this._wallBox(planeX, WALL_H / 2, cz, WALL_T, WALL_H, ROOM);
      return;
    }

    // doorway: two side segments + a lintel above
    const segLen = (ROOM - DOOR_W) / 2;
    if (horizontal) {
      this._wallBox(cx - (DOOR_W / 2 + segLen / 2), WALL_H / 2, planeZ, segLen, WALL_H, WALL_T);
      this._wallBox(cx + (DOOR_W / 2 + segLen / 2), WALL_H / 2, planeZ, segLen, WALL_H, WALL_T);
      this._wallBox(cx, (DOOR_H + WALL_H) / 2, planeZ, DOOR_W, WALL_H - DOOR_H, WALL_T, false);
    } else {
      this._wallBox(planeX, WALL_H / 2, cz - (DOOR_W / 2 + segLen / 2), WALL_T, WALL_H, segLen);
      this._wallBox(planeX, WALL_H / 2, cz + (DOOR_W / 2 + segLen / 2), WALL_T, WALL_H, segLen);
      this._wallBox(planeX, (DOOR_H + WALL_H) / 2, cz, WALL_T, WALL_H - DOOR_H, DOOR_W, false);
    }
  }

  _buildRoom(room) {
    const { x: cx, z: cz } = roomCenter(room);

    // floor as a wireframe grid plane
    const floor = new THREE.GridHelper(ROOM, 6, COL.ash, COL.ash);
    floor.material.transparent = true;
    floor.material.opacity = 0.22;
    floor.position.set(cx, 0.01, cz);
    this.group.add(floor);

    // faint floor border
    const border = this._edges(new THREE.BoxGeometry(ROOM, 0.04, ROOM), this.dimMat);
    border.position.set(cx, 0.02, cz);
    this.group.add(border);

    for (const side of ['N', 'S', 'E', 'W']) this._buildWall(room, side);

    if (room.gallery) this._makePaintingAnchors(room);
  }

  // Anchor points for hanging NFT paintings on this room's interior walls.
  _makePaintingAnchors(room) {
    const { x: cx, z: cz } = roomCenter(room);
    const inset = WALL_T / 2 + 0.08;
    const y = 2.7;
    const anchors = [];
    const sides = ['N', 'E', 'S', 'W'];
    for (const side of sides) {
      const door = this.doors[room.id][side];
      // fractions along the wall to place art; avoid the doorway centre
      const fracs = door ? [0.17, 0.83] : [0.32, 0.68];
      for (const f of fracs) {
        let pos, rotY;
        if (side === 'N') { pos = new THREE.Vector3(cx - ROOM / 2 + f * ROOM, y, cz - ROOM / 2 + inset); rotY = 0; }
        else if (side === 'S') { pos = new THREE.Vector3(cx - ROOM / 2 + f * ROOM, y, cz + ROOM / 2 - inset); rotY = Math.PI; }
        else if (side === 'W') { pos = new THREE.Vector3(cx - ROOM / 2 + inset, y, cz - ROOM / 2 + f * ROOM); rotY = Math.PI / 2; }
        else { pos = new THREE.Vector3(cx + ROOM / 2 - inset, y, cz - ROOM / 2 + f * ROOM); rotY = -Math.PI / 2; }
        anchors.push({ pos, rotY });
      }
    }
    this.paintingAnchors[room.id] = anchors.slice(0, room.gallery);
  }

  // The fortress approach: ground, outer towers, the gate facade, torches.
  _buildExterior() {
    // huge wireframe ground
    const ground = new THREE.GridHelper(420, 84, COL.ash, COL.ash);
    ground.material.transparent = true;
    ground.material.opacity = 0.12;
    ground.position.set(0, 0, 55);
    this.group.add(ground);

    const gate = roomById['gatehouse'];
    const { x: gx, z: gz } = roomCenter(gate);
    const outerZ = gz + ROOM / 2;

    // approach path markers (a causeway across the ink moat)
    for (let i = 1; i <= 8; i++) {
      const z = outerZ + i * 6;
      for (const sx of [-DOOR_W, DOOR_W]) {
        const post = this._edges(new THREE.BoxGeometry(0.5, 2.4, 0.5));
        post.position.set(gx + sx, 1.2, z);
        this.group.add(post);
      }
    }

    // two flanking corner towers of the fortress
    for (const sx of [-1, 1]) {
      const tx = gx + sx * (ROOM * 1.7);
      const tz = outerZ - ROOM * 0.2;
      const towerGeo = new THREE.CylinderGeometry(ROOM * 0.45, ROOM * 0.55, WALL_H * 2.2, 8, 4);
      const tower = this._edges(towerGeo);
      tower.position.set(tx, WALL_H * 1.1, tz);
      this.group.add(tower);
      // crenellated cap
      const cap = this._edges(new THREE.ConeGeometry(ROOM * 0.5, WALL_H * 0.9, 8, 1, true));
      cap.position.set(tx, WALL_H * 2.2 + WALL_H * 0.45, tz);
      this.group.add(cap);
      this._addCollider(tx - ROOM * 0.5, tx + ROOM * 0.5, tz - ROOM * 0.5, tz + ROOM * 0.5);
    }

    // big sign arch over the causeway
    const archMat = new THREE.LineBasicMaterial({ color: COL.bone, transparent: true, opacity: 0.7 });
    const arch = this._edges(new THREE.TorusGeometry(DOOR_W * 1.6, 0.25, 6, 24, Math.PI), archMat);
    arch.position.set(gx, WALL_H * 0.9, outerZ + 10);
    this.group.add(arch);
  }

  // Which room contains world point (x,z), or null if outside.
  roomAt(x, z) {
    const col = Math.round(x / ROOM);
    const row = Math.round(z / ROOM);
    const r = ROOMS.find((rm) => rm.col === col && rm.row === row);
    if (!r) return null;
    // ensure within the cell footprint
    const c = roomCenter(r);
    if (Math.abs(x - c.x) > ROOM / 2 || Math.abs(z - c.z) > ROOM / 2) return null;
    return r;
  }
}
