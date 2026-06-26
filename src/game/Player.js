import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { EYE, PLAYER_R } from './config.js';

// First-person controller: pointer-lock mouse look, WASD movement with
// smoothing, sprint, jump/gravity, head-bob and axis-separated wall collision.
export class Player {
  constructor(camera, domElement, colliders) {
    this.camera = camera;
    this.colliders = colliders;
    this.controls = new PointerLockControls(camera, domElement);
    this.obj = this.controls.getObject();

    this.velocity = new THREE.Vector3();
    this.onGround = true;
    this.bob = 0;

    this.maxHealth = 100;
    this.health = 100;
    this.stamina = 100;
    this.keys = new Set();
    this.weapon = null;          // set by Game when a weapon is equipped
    this.score = 0;
    this.inventory = new Set();  // key ids

    this.walkSpeed = 17;
    this.sprintSpeed = 27;

    this._onKey = this._onKey.bind(this);
    window.addEventListener('keydown', (e) => this._onKey(e, true));
    window.addEventListener('keyup', (e) => this._onKey(e, false));
  }

  spawn(v) {
    this.obj.position.set(v.x, EYE, v.z);
    this.camera.rotation.set(0, Math.PI, 0); // face north (into the castle)
  }

  _onKey(e, down) {
    const k = e.code;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Space'].includes(k)) {
      if (down) this.keys.add(k); else this.keys.delete(k);
    }
  }

  get sprinting() {
    return (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && this.stamina > 1;
  }

  hasKey(id) { return this.inventory.has(id); }

  damage(amount) {
    this.health = Math.max(0, this.health - amount);
    return this.health <= 0;
  }

  heal(amount) { this.health = Math.min(this.maxHealth, this.health + amount); }

  // resolve circle (player) vs all axis-aligned wall boxes, one axis at a time
  _collide() {
    const p = this.obj.position;
    for (const c of this.colliders) {
      if (p.x > c.minX - PLAYER_R && p.x < c.maxX + PLAYER_R &&
          p.z > c.minZ - PLAYER_R && p.z < c.maxZ + PLAYER_R) {
        const penL = p.x - (c.minX - PLAYER_R);
        const penR = (c.maxX + PLAYER_R) - p.x;
        const penT = p.z - (c.minZ - PLAYER_R);
        const penB = (c.maxZ + PLAYER_R) - p.z;
        const m = Math.min(penL, penR, penT, penB);
        if (m === penL) p.x = c.minX - PLAYER_R;
        else if (m === penR) p.x = c.maxX + PLAYER_R;
        else if (m === penT) p.z = c.minZ - PLAYER_R;
        else p.z = c.maxZ + PLAYER_R;
      }
    }
  }

  update(dt) {
    if (!this.controls.isLocked) return;
    const speed = this.sprinting ? this.sprintSpeed : this.walkSpeed;

    // stamina drain / regen
    if (this.sprinting && (this.keys.has('KeyW') || this.keys.has('KeyA') || this.keys.has('KeyS') || this.keys.has('KeyD'))) {
      this.stamina = Math.max(0, this.stamina - dt * 22);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 14);
    }

    // desired direction in camera space
    let fwd = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    let str = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const len = Math.hypot(fwd, str) || 1;
    fwd /= len; str /= len;

    // camera basis on the XZ plane
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0; forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const wish = new THREE.Vector3()
      .addScaledVector(forward, fwd)
      .addScaledVector(right, str);
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);

    // smooth horizontal velocity toward wish
    const accel = 12;
    this.velocity.x += (wish.x - this.velocity.x) * Math.min(1, accel * dt);
    this.velocity.z += (wish.z - this.velocity.z) * Math.min(1, accel * dt);

    // jump + gravity
    if (this.keys.has('Space') && this.onGround) {
      this.velocity.y = 7.2;
      this.onGround = false;
    }
    this.velocity.y -= 22 * dt;

    const p = this.obj.position;
    p.x += this.velocity.x * dt; this._collide();
    p.z += this.velocity.z * dt; this._collide();
    p.y += this.velocity.y * dt;

    // head-bob applied on top of the eye/jump height
    const moving = wish.lengthSq() > 0.01 && this.onGround;
    this.bob += moving ? dt * (this.sprinting ? 14 : 10) : 0;
    const bobY = moving ? Math.sin(this.bob) * 0.06 : 0;

    if (p.y <= EYE) {
      p.y = EYE;
      this.velocity.y = 0;
      this.onGround = true;
    }
    if (this.onGround) p.y = EYE + bobY;
  }
}
