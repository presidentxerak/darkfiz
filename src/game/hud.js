// Heads-up display: built entirely from DOM on top of the WebGL canvas.
export class HUD {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
      <div class="crosshair"></div>
      <div class="hitmarker" id="hitmarker"></div>
      <div class="dmg-flash" id="dmgflash"></div>

      <div class="hud-bottom-left">
        <div class="bar-row"><span class="bar-label">VIE</span>
          <div class="bar"><div class="bar-fill health" id="hp-fill"></div></div></div>
        <div class="bar-row"><span class="bar-label">END</span>
          <div class="bar"><div class="bar-fill stam" id="st-fill"></div></div></div>
        <div class="weapon-line" id="weapon-line">⚔ Poings</div>
      </div>

      <div class="hud-bottom-right">
        <div id="keys-line" class="chip-line"></div>
        <div id="score-line" class="score-line">✦ 0 XRP</div>
      </div>

      <div class="hud-top-center">
        <div id="room-name" class="room-name"></div>
        <div id="objective" class="objective"></div>
      </div>

      <div id="prompt" class="interact-prompt"></div>
      <div id="toasts" class="toasts"></div>
    `;
    this.hp = root.querySelector('#hp-fill');
    this.st = root.querySelector('#st-fill');
    this.weaponLine = root.querySelector('#weapon-line');
    this.keysLine = root.querySelector('#keys-line');
    this.scoreLine = root.querySelector('#score-line');
    this.roomName = root.querySelector('#room-name');
    this.objective = root.querySelector('#objective');
    this.promptEl = root.querySelector('#prompt');
    this.toastsEl = root.querySelector('#toasts');
    this.hitmarkerEl = root.querySelector('#hitmarker');
    this.dmgFlashEl = root.querySelector('#dmgflash');
    this._hm = 0; this._df = 0;
  }

  setHealth(h, max) {
    const pct = Math.max(0, h / max) * 100;
    this.hp.style.width = pct + '%';
    this.hp.style.background = pct < 30 ? 'var(--blood)' : 'linear-gradient(90deg,#ff6b80,#ff3b57)';
  }
  setStamina(s) { this.st.style.width = Math.max(0, s) + '%'; }
  setWeapon(name) { this.weaponLine.textContent = '⚔ ' + name; }
  setKeys(keys) {
    this.keysLine.innerHTML = keys.length
      ? keys.map((k) => `<span class="chip">🗝 ${k.replace('_', ' ')}</span>`).join('')
      : '';
  }
  setScore(n) { this.scoreLine.textContent = '✦ ' + n.toLocaleString('fr-FR') + ' XRP'; }
  setObjective(t) { this.objective.textContent = t; }

  setRoom(name) {
    if (this.roomName.textContent === name) return;
    this.roomName.textContent = name;
    this.roomName.classList.remove('flash');
    void this.roomName.offsetWidth;
    this.roomName.classList.add('flash');
  }

  prompt(text) {
    if (!text) { this.promptEl.style.display = 'none'; return; }
    this.promptEl.style.display = 'block';
    this.promptEl.innerHTML = text;
  }

  toast(text, ms = 3200) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = text;
    this.toastsEl.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 400);
    }, ms);
  }

  hitmarker() { this._hm = 0.18; this.hitmarkerEl.style.opacity = '1'; }
  damageFlash() { this._df = 0.5; this.dmgFlashEl.style.opacity = '0.5'; }

  update(dt) {
    if (this._hm > 0) { this._hm -= dt; if (this._hm <= 0) this.hitmarkerEl.style.opacity = '0'; }
    if (this._df > 0) { this._df -= dt; this.dmgFlashEl.style.opacity = Math.max(0, this._df).toFixed(2); }
  }
}
