import './styles/main.css';
import * as THREE from 'three';
import { COL } from './game/config.js';

// Ambient rotating wireframe castle behind the menu.
const canvas = document.getElementById('bg');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(COL.ink, 0.03);
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 6, 26);
camera.lookAt(0, 4, 0);

const group = new THREE.Group();
scene.add(group);

function wire(geo, color, opacity = 0.6) {
  return new THREE.LineSegments(
    new THREE.WireframeGeometry(geo),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
}

// keep / wall block
const keep = wire(new THREE.BoxGeometry(10, 12, 10), COL.bone, 0.5);
keep.position.y = 6;
group.add(keep);

// flanking towers
for (const sx of [-9, 9]) {
  const t = wire(new THREE.CylinderGeometry(2.4, 2.8, 16, 8), COL.bone, 0.5);
  t.position.set(sx, 8, 2);
  group.add(t);
  const cap = wire(new THREE.ConeGeometry(2.8, 4, 8), COL.bone, 0.5);
  cap.position.set(sx, 18, 2);
  group.add(cap);
}

// floating relic (violet, the colour the world lost)
const relic = wire(new THREE.IcosahedronGeometry(2.2, 1), COL.nft, 0.9);
relic.position.set(0, 12.5, 1);
group.add(relic);

// ground grid
const grid = new THREE.GridHelper(120, 60, COL.ash, COL.ash);
grid.material.transparent = true; grid.material.opacity = 0.15;
scene.add(grid);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const t = clock.getElapsedTime();
  group.rotation.y = Math.sin(t * 0.15) * 0.5;
  relic.rotation.x += 0.01; relic.rotation.y += 0.013;
  relic.position.y = 12.5 + Math.sin(t) * 0.4;
  renderer.render(scene, camera);
}
loop();
