// Offline PS1-Style Stand Action Fighter ("Bizarre Heritage") — Upgraded Articulated Visuals & Cut-Ins
(function () {
  const ROSTER = [
    {
      id: 'jotaro', name: 'JOTARO', stand: 'STAR SPIRIT',
      body: '#1e293b', coat: '#312e81', skin: '#f5cba7', standCol: '#a855f7', accent: '#38bdf8',
      speed: 235, power: 1.08, range: 82, hat: 'cap',
      rushCry: 'ORA ORA ORA!', superName: 'STAR TIME STOP', superType: 'timestop',
      quote: 'Yare yare daze... you stood no chance.',
    },
    {
      id: 'dio', name: 'DIO', stand: 'CHRONOS WORLD',
      body: '#78350f', coat: '#eab308', skin: '#fde68a', standCol: '#f59e0b', accent: '#ef4444',
      speed: 245, power: 1.12, range: 80, hat: 'band',
      rushCry: 'MUDA MUDA MUDA!', superName: 'THE WORLD: ROAD DROP', superType: 'timestop',
      quote: 'Time belongs to me alone!',
    },
    {
      id: 'kakyoin', name: 'KAKYOIN', stand: 'EMERALD WEAVER',
      body: '#065f46', coat: '#10b981', skin: '#f5cba7', standCol: '#22c55e', accent: '#34d399',
      speed: 220, power: 0.96, range: 115, hat: 'hair',
      rushCry: 'EMERALD SPLASH!', superName: '20M EMERALD BARRAGE', superType: 'beam',
      quote: 'No one can just deflect the Emerald Splash!',
    },
    {
      id: 'polnareff', name: 'POLNAREFF', stand: 'SILVER BLADE',
      body: '#334155', coat: '#cbd5e1', skin: '#f5cba7', standCol: '#e2e8f0', accent: '#38bdf8',
      speed: 270, power: 0.98, range: 88, hat: 'tall',
      rushCry: 'HORA HORA HORA!', superName: 'ARMOR-OFF MILLION STAB', superType: 'rush',
      quote: 'My blade pierces faster than sight!',
    },
    {
      id: 'avdol', name: 'AVDOL', stand: 'CRIMSON PHOENIX',
      body: '#7c2d12', coat: '#dc2626', skin: '#b45309', standCol: '#f97316', accent: '#fbbf24',
      speed: 215, power: 1.15, range: 90, hat: 'hood',
      rushCry: 'CROSSFIRE HURRICANE!', superName: 'HELLFIRE ANKH STORM', superType: 'beam',
      quote: 'Yes, I am! Burned to ashes!',
    },
    {
      id: 'joseph', name: 'JOSEPH', stand: 'HERMIT VINE',
      body: '#713f12', coat: '#a16207', skin: '#f5cba7', standCol: '#ec4899', accent: '#fbbf24',
      speed: 240, power: 1.0, range: 96, hat: 'fedora',
      rushCry: 'HAMON OVERDRIVE!', superName: 'SUNLIGHT CLACKER VOLLEY', superType: 'rush',
      quote: 'Your next line is: How did I lose?!',
    },
  ];

  const STORY_CHAPTERS = [
    { title: 'Ch.1: Jail Cell Awakening', player: 'jotaro', enemy: 'avdol', stage: 'Prison Courtyard', bg: ['#0f172a', '#1e293b'], intro: 'Avdol: "Show me the spirit inside you, Jotaro!"' },
    { title: 'Ch.2: Schoolyard Ambush', player: 'jotaro', enemy: 'kakyoin', stage: 'Cherry Courtyard', bg: ['#1e1b4b', '#312e81'], intro: 'Kakyoin: "A flesh bud binds me—defend yourself!"' },
    { title: 'Ch.3: Silver Duel in Hong Kong', player: 'polnareff', enemy: 'avdol', stage: 'Harbor Pier', bg: ['#0c4a6e', '#082f49'], intro: 'Polnareff: "Taste the speed of Silver Blade!"' },
    { title: 'Ch.4: Desert Sun Clash', player: 'joseph', enemy: 'kakyoin', stage: 'Sahara Ruins', bg: ['#78350f', '#451a03'], intro: 'Joseph: "Hamon & Hermit Vine never miss!"' },
    { title: 'Ch.5: Train Car Showdown', player: 'polnareff', enemy: 'dio', stage: 'Midnight Express', bg: ['#18181b', '#09090b'], intro: 'Dio: "Step forward if you wish to defy fate."' },
    { title: 'Ch.6: Cairo Mansion Gate', player: 'avdol', enemy: 'dio', stage: 'Mansion Hall', bg: ['#450a0a', '#1c1917'], intro: 'Avdol: "Crimson Phoenix will illuminate the dark!"' },
    { title: 'Ch.7: Emerald Barrier', player: 'kakyoin', enemy: 'dio', stage: 'Cairo Clocktower', bg: ['#064e3b', '#090e1c'], intro: 'Kakyoin: "I will unravel the secret of The World!"' },
    { title: 'Ch.8: Final Time-Stop Duel', player: 'jotaro', enemy: 'dio', stage: 'Cairo Bridge', bg: ['#3b0764', '#090d16'], intro: 'DIO: "Nine seconds is my current limit!"' },
  ];

  const STAGES = [
    { name: 'Cairo Rooftops', bg: ['#1e1b4b', '#0f172a'] },
    { name: 'Desert Colosseum', bg: ['#78350f', '#1c1917'] },
    { name: 'Midnight Express', bg: ['#090d16', '#1e293b'] },
    { name: 'Mansion Hall', bg: ['#450a0a', '#0f172a'] },
  ];

  class JojoFighterGame {
    constructor(canvas, overlayEl, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.overlay = overlayEl;
      this.cb = callbacks;
      this.mode = 'menu';
      this.selectedChar = 0;
      this.storyIdx = 0;
      this.arcadeStage = 0;
      this.arcadeOrder = [];
      this.savedStory = this.loadProgress();
      this.input = { left: false, right: false, up: false, down: false };
      this.fx = new window.PeakFX.FXSystem();
      this.cutIn = { t: 0, name: '', stand: '', col: '#a855f7' };
      this.showMenu();
    }

    loadProgress() {
      try { return JSON.parse(localStorage.getItem('peakchaos_jojo_story') || '{"cleared":0}'); }
      catch { return { cleared: 0 }; }
    }
    saveProgress(cleared) {
      try { localStorage.setItem('peakchaos_jojo_story', JSON.stringify({ cleared })); } catch {}
    }

    reset() { this.showMenu(); }

    detachInput() {
      if (this._onKeyDown) window.removeEventListener('keydown', this._onKeyDown);
      if (this._onKeyUp) window.removeEventListener('keyup', this._onKeyUp);
    }

    attachInput() {
      this._onKeyDown = (e) => {
        if (this.mode !== 'fight') return;
        if (e.key === 'ArrowLeft' || e.key === 'a') this.input.left = true;
        if (e.key === 'ArrowRight' || e.key === 'd') this.input.right = true;
        if (e.key === 'ArrowUp' || e.key === 'w') this.input.up = true;
        if (e.key === 'ArrowDown' || e.key === 's') this.input.down = true;
        if (e.key === 'j') this.triggerAttack('light');
        if (e.key === 'k') this.triggerAttack('heavy');
        if (e.key === 'l') this.toggleStand();
        if (e.key === 'u') this.triggerSuper();
      };
      this._onKeyUp = (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a') this.input.left = false;
        if (e.key === 'ArrowRight' || e.key === 'd') this.input.right = false;
        if (e.key === 'ArrowUp' || e.key === 'w') this.input.up = false;
        if (e.key === 'ArrowDown' || e.key === 's') this.input.down = false;
      };
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
    }

    showMenu() {
      this.mode = 'menu';
      this.cb.setHud('BIZARRE HERITAGE', 'Offline Stand Action');
      this.overlay.innerHTML = `
        <div class="party-lobby">
          <div class="lobby-box" style="border-radius:28px;border-color:rgba(168,85,247,0.55);">
            <div style="text-align:center;font-size:11px;font-weight:900;letter-spacing:2px;color:#f59e0b;">PS1 STAND ACTION TRIBUTE &bull; OFFLINE</div>
            <h2 style="font-size:28px;background:linear-gradient(135deg,#f59e0b,#ec4899,#a855f7);-webkit-background-clip:text;color:transparent;">BIZARRE HERITAGE</h2>
            <p style="text-align:center;color:#94a3b8;font-size:13px;">Summon your Stand, shatter guard gauges, and unleash Time Stop Supers.</p>

            <button id="jj-story-btn" class="primary-btn" style="background:linear-gradient(135deg,#a855f7,#ec4899);padding:18px;border-radius:20px;">
              &#128214; SUPER STORY MODE
              <div style="font-size:11px;font-weight:600;opacity:0.9;">8 Dramatic Chapters &bull; ${this.savedStory.cleared}/8 Cleared</div>
            </button>

            <button id="jj-arcade-btn" class="primary-btn" style="background:linear-gradient(135deg,#f59e0b,#ef4444);padding:18px;border-radius:20px;">
              &#9876; ARCADE MODE
              <div style="font-size:11px;font-weight:600;opacity:0.9;">6 Stand Fighters &bull; 6-Stage Ladder</div>
            </button>
          </div>
        </div>
      `;
      this.overlay.querySelector('#jj-story-btn').onclick = () => { window.SFX.tick(); this.showStorySelect(); };
      this.overlay.querySelector('#jj-arcade-btn').onclick = () => { window.SFX.tick(); this.showArcadeSelect(); };
    }

    showStorySelect() {
      this.mode = 'storySelect';
      this.cb.setHud('SUPER STORY MODE', `${this.savedStory.cleared}/8 Chapters`);
      this.overlay.innerHTML = `
        <div class="party-lobby">
          <div class="lobby-box" style="max-height:86vh;overflow-y:auto;border-radius:26px;">
            <h2>&#128214; Super Story Chapters</h2>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${STORY_CHAPTERS.map((ch, idx) => `
                <button class="mini-btn ${idx <= this.savedStory.cleared ? 'active' : ''}" data-ch="${idx}" style="border-radius:16px;display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <strong>${ch.title}</strong>
                    <span style="color:#94a3b8">${ch.player.toUpperCase()} vs ${ch.enemy.toUpperCase()} &bull; ${ch.stage}</span>
                  </div>
                  <span>${idx < this.savedStory.cleared ? '&#9989;' : '&#9654;'}</span>
                </button>
              `).join('')}
            </div>
            <button id="jj-back-menu" class="ghost-btn">Back</button>
          </div>
        </div>
      `;
      this.overlay.querySelectorAll('[data-ch]').forEach((b) => {
        b.onclick = () => { this.storyIdx = Number(b.dataset.ch); this.startStoryChapter(this.storyIdx); };
      });
      this.overlay.querySelector('#jj-back-menu').onclick = () => this.showMenu();
    }

    showArcadeSelect() {
      this.mode = 'arcadeSelect';
      this.cb.setHud('ARCADE MODE', 'Select Stand Fighter');
      this.overlay.innerHTML = `
        <div class="party-lobby">
          <div class="lobby-box" style="border-radius:26px;">
            <h2>&#9876; Select Stand User</h2>
            <div class="mini-grid">
              ${ROSTER.map((c, idx) => `
                <button class="mini-btn ${this.selectedChar === idx ? 'active' : ''}" data-pick="${idx}" style="border-radius:18px;border-top:3px solid ${c.standCol}">
                  <strong style="color:${c.accent}">${c.name}</strong>
                  <span style="color:#cbd5e1;font-size:11px;">Stand: ${c.stand}</span>
                </button>
              `).join('')}
            </div>
            <button id="jj-start-arc" class="primary-btn">Enter Arcade Ladder</button>
            <button id="jj-back-menu" class="ghost-btn">Back</button>
          </div>
        </div>
      `;
      this.overlay.querySelectorAll('[data-pick]').forEach((b) => {
        b.onclick = () => { this.selectedChar = Number(b.dataset.pick); window.SFX.tick(); this.showArcadeSelect(); };
      });
      this.overlay.querySelector('#jj-start-arc').onclick = () => {
        const pId = ROSTER[this.selectedChar].id;
        this.arcadeOrder = ROSTER.filter((r) => r.id !== pId).map((r) => r.id);
        this.arcadeOrder.push('dio');
        this.arcadeStage = 0;
        this.startArcadeMatch();
      };
      this.overlay.querySelector('#jj-back-menu').onclick = () => this.showMenu();
    }

    startStoryChapter(idx) {
      const ch = STORY_CHAPTERS[idx];
      this.campaignType = 'story';
      this.launchFight(ch.player, ch.enemy, { stageName: ch.stage, bg: ch.bg, intro: ch.intro, difficulty: 0.72 + idx * 0.05 });
    }

    startArcadeMatch() {
      const pId = ROSTER[this.selectedChar].id;
      const eId = this.arcadeOrder[this.arcadeStage];
      const st = STAGES[this.arcadeStage % STAGES.length];
      this.campaignType = 'arcade';
      this.launchFight(pId, eId, {
        stageName: `Stage ${this.arcadeStage + 1}: ${st.name}`, bg: st.bg,
        intro: `${ROSTER.find((r) => r.id === pId).name} vs ${ROSTER.find((r) => r.id === eId).name}`,
        difficulty: 0.75 + this.arcadeStage * 0.06,
      });
    }

    makeFighter(charId, x, facing) {
      const def = ROSTER.find((r) => r.id === charId) || ROSTER[0];
      return {
        def, x, y: 0, vx: 0, vy: 0, facing,
        hp: 1000, maxHp: 1000, standGuard: 100, standOn: true, meter: 100,
        state: 'idle', stateT: 0, atkKind: null, hitApplied: false, combo: 0, stunT: 0,
      };
    }

    launchFight(pId, eId, opts) {
      this.mode = 'fight';
      this.stage = opts;
      this.p1 = this.makeFighter(pId, -130, 1);
      this.p2 = this.makeFighter(eId, 130, -1);
      this.rounds = { p1: 0, p2: 0 };
      this.roundTime = 99;
      this.hitstop = 0;
      this.shake = 0;
      this.timeStop = { active: false, owner: null, t: 0 };
      this.projs = [];
      this.banner = opts.intro || 'READY... FIGHT!';
      this.bannerT = 2.1;
      this.roundOver = false;
      this.aiThinkT = 0.25;
      this.cb.setHud(opts.stageName, 'BEST OF 3 ROUNDS');
      this.renderFightControls();
      window.SFX.victory();
    }

    renderFightControls() {
      this.overlay.innerHTML = `
        <div style="position:fixed;inset:0;pointer-events:none;">
          <div class="interactive" style="position:fixed;left:14px;bottom:18px;display:grid;grid-template-columns:54px 54px 54px;grid-template-rows:54px 54px;gap:6px;">
            <div></div>
            <button id="jj-up" class="hud-btn" style="width:54px;height:54px;border-radius:18px;">▲</button>
            <div></div>
            <button id="jj-left" class="hud-btn" style="width:54px;height:54px;border-radius:18px;">◀</button>
            <button id="jj-down" class="hud-btn" style="width:54px;height:54px;border-radius:18px;">▼</button>
            <button id="jj-right" class="hud-btn" style="width:54px;height:54px;border-radius:18px;">▶</button>
          </div>
          <div class="interactive" style="position:fixed;right:14px;bottom:18px;display:grid;grid-template-columns:60px 60px;gap:8px;">
            <button id="jj-light" class="hud-btn" style="width:60px;height:54px;border-radius:18px;background:rgba(34,211,238,0.28);border-color:#22d3ee;">L</button>
            <button id="jj-heavy" class="hud-btn" style="width:60px;height:54px;border-radius:18px;background:rgba(245,158,11,0.28);border-color:#f59e0b;">H</button>
            <button id="jj-stand" class="hud-btn" style="width:60px;height:54px;border-radius:18px;background:rgba(168,85,247,0.32);border-color:#a855f7;font-size:12px;">STAND</button>
            <button id="jj-super" class="hud-btn" style="width:60px;height:54px;border-radius:18px;background:rgba(236,72,153,0.35);border-color:#ec4899;font-size:12px;">SUPER</button>
          </div>
        </div>
      `;

      const hold = (id, key) => {
        const el = this.overlay.querySelector(id);
        const on = (e) => { e.preventDefault(); this.input[key] = true; };
        const off = (e) => { e.preventDefault(); this.input[key] = false; };
        el.addEventListener('touchstart', on, { passive: false });
        el.addEventListener('touchend', off, { passive: false });
        el.addEventListener('touchcancel', off);
        el.addEventListener('mousedown', on);
        el.addEventListener('mouseup', off);
        el.addEventListener('mouseleave', off);
      };
      hold('#jj-left', 'left'); hold('#jj-right', 'right'); hold('#jj-up', 'up'); hold('#jj-down', 'down');
      const tap = (id, fn) => {
        const el = this.overlay.querySelector(id);
        el.addEventListener('touchstart', (e) => { e.preventDefault(); fn(); }, { passive: false });
        el.addEventListener('mousedown', (e) => { e.preventDefault(); fn(); });
      };
      tap('#jj-light', () => this.triggerAttack('light'));
      tap('#jj-heavy', () => this.triggerAttack('heavy'));
      tap('#jj-stand', () => this.toggleStand());
      tap('#jj-super', () => this.triggerSuper());
    }

    toggleStand() {
      if (this.roundOver || this.p1.stunT > 0 || this.p1.standGuard <= 0) return;
      this.p1.standOn = !this.p1.standOn;
      window.SFX.whoosh(); window.Haptics.tap();
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      this.fx.ring(w * 0.5 + this.p1.x, h - 195, this.p1.def.standCol, 70);
      this.fx.popText(w * 0.5 + this.p1.x, h - 235, this.p1.standOn ? 'STAND ON!' : 'STAND OFF', this.p1.def.standCol);
    }

    triggerAttack(kind) {
      if (this.roundOver || this.p1.stunT > 0 || this.p1.state === 'attack') return;
      this.startAttack(this.p1, kind);
    }

    triggerSuper() {
      if (this.roundOver || this.p1.stunT > 0) return;
      if (this.p1.meter < 100) { window.SFX.bonk(); return; }
      this.startSuper(this.p1);
    }

    startAttack(f, kind) {
      f.state = 'attack'; f.atkKind = kind; f.hitApplied = false;
      f.stateT = kind === 'light' ? 0.24 : 0.42;
      window.SFX.whoosh();
      if (f.standOn && kind === 'heavy') {
        const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
        this.fx.popText(w * 0.5 + f.x, h - 245, f.def.rushCry, f.def.standCol);
      }
    }

    startSuper(f) {
      f.meter -= 100; f.standOn = true;
      window.SFX.victory(); window.Haptics.success();
      this.shake = 14;
      this.cutIn = { t: 0.85, name: f.def.name, stand: f.def.superName, col: f.def.standCol };
      if (f.def.superType === 'timestop') {
        this.timeStop = { active: true, owner: f, t: 2.6 };
        this.banner = 'TOKI WO TOMARE!'; this.bannerT = 1.6;
      } else if (f.def.superType === 'beam') {
        for (let i = 0; i < 6; i++) {
          setTimeout(() => {
            this.projs.push({ owner: f, x: f.x + f.facing * 35, y: -56 + (i - 2.5) * 14, vx: f.facing * 540, dmg: 38, col: f.def.accent });
          }, i * 65);
        }
      } else {
        f.vx = f.facing * 520; this.startAttack(f, 'superRush'); f.stateT = 0.55;
      }
    }

    resolveHit(att, def, dmg, knockX, standChip) {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      const sx = w * 0.5 + def.x, sy = h - 195 + def.y;
      const blocking = (def === this.p1 && ((def.facing === 1 && this.input.left) || (def.facing === -1 && this.input.right))) ||
                       (def === this.p2 && def.state === 'block');

      if (blocking && !this.timeStop.active) {
        def.hp = Math.max(0, def.hp - Math.floor(dmg * 0.18));
        def.vx = att.facing * knockX * 0.45;
        if (def.standOn) {
          def.standGuard = Math.max(0, def.standGuard - standChip);
          if (def.standGuard <= 0) {
            def.standOn = false; def.stunT = 1.1;
            this.fx.popText(sx, sy - 45, 'STAND CRASH!', '#ef4444'); window.SFX.bonk();
          }
        }
        window.SFX.clank(0.6); this.fx.burst(sx, sy, '#38bdf8', 7, 160);
      } else {
        def.hp = Math.max(0, def.hp - dmg);
        def.vx = att.facing * knockX; def.vy = -120; def.stunT = 0.28;
        att.combo++; att.meter = Math.min(300, att.meter + 28); def.meter = Math.min(300, def.meter + 14);
        this.hitstop = 0.055; this.shake = 8;
        window.SFX.clank(1.25); window.Haptics.heavy();
        this.fx.burst(sx, sy, att.def.standCol, 12, 240);
        this.fx.ring(sx, sy, att.def.accent, 54);
        if (att.combo >= 2) this.fx.popText(sx, sy - 40, `${att.combo} HITS!`, '#fbbf24');
      }
    }

    updateFighter(f, opp, dt, isPlayer) {
      if (this.timeStop.active && this.timeStop.owner !== f) return;
      f.facing = opp.x >= f.x ? 1 : -1;
      if (f.stunT > 0) { f.stunT -= dt; f.state = 'stun'; }
      else if (f.state === 'attack') {
        f.stateT -= dt;
        const reach = f.def.range * (f.standOn ? 1.28 : 0.82);
        if (!f.hitApplied && f.stateT <= (f.atkKind === 'light' ? 0.14 : 0.24)) {
          f.hitApplied = true;
          const dx = (opp.x - f.x) * f.facing;
          if (dx >= -15 && dx <= reach && Math.abs(opp.y - f.y) < 75) {
            const base = f.atkKind === 'light' ? 52 : f.atkKind === 'superRush' ? 175 : 98;
            this.resolveHit(f, opp, Math.floor(base * f.def.power * (f.standOn ? 1.25 : 1)), f.atkKind === 'light' ? 140 : 280, f.standOn ? 24 : 10);
          }
        }
        if (f.stateT <= 0) { f.state = 'idle'; opp.combo = 0; }
      } else if (isPlayer) {
        let move = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
        f.vx = move * f.def.speed;
        if (this.input.up && f.y >= 0) { f.vy = -460; window.SFX.whoosh(); }
        f.state = move !== 0 ? 'walk' : 'idle';
      }
      if (!f.standOn && f.standGuard < 100) f.standGuard = Math.min(100, f.standGuard + 16 * dt);
      f.vy += 1280 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.y >= 0) { f.y = 0; f.vy = 0; }
      f.vx *= 0.85; f.x = Math.max(-270, Math.min(270, f.x));
    }

    updateAI(dt) {
      if (this.timeStop.active && this.timeStop.owner !== this.p2) return;
      if (this.p2.stunT > 0 || this.p2.state === 'attack') return;
      this.aiThinkT -= dt;
      const dist = Math.abs(this.p1.x - this.p2.x), diff = this.stage.difficulty || 0.8;
      if (this.aiThinkT <= 0) {
        this.aiThinkT = 0.22;
        if (this.p2.meter >= 100 && dist < 170 && Math.random() < 0.28 * diff) { this.startSuper(this.p2); return; }
        if (dist <= this.p2.def.range * 1.1 && Math.random() < 0.68 * diff) { this.startAttack(this.p2, Math.random() < 0.6 ? 'light' : 'heavy'); return; }
        if (this.p1.state === 'attack' && dist < 110 && Math.random() < 0.5 * diff) { this.p2.state = 'block'; return; }
      }
      if (dist > 72) { this.p2.vx = this.p2.facing * this.p2.def.speed * 0.86; this.p2.state = 'walk'; }
    }

    update(dt) {
      this.fx.update(dt);
      if (this.cutIn.t > 0) this.cutIn.t -= dt;
      if (this.mode !== 'fight') return;
      dt = Math.min(dt, 0.033);
      if (this.bannerT > 0) this.bannerT -= dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - 28 * dt);
      if (this.hitstop > 0) { this.hitstop -= dt; return; }
      if (this.timeStop.active) {
        this.timeStop.t -= dt;
        if (this.timeStop.t <= 0) this.timeStop.active = false;
      }
      if (!this.roundOver) {
        if (!this.timeStop.active) this.roundTime = Math.max(0, this.roundTime - dt);
        this.updateFighter(this.p1, this.p2, dt, true);
        this.updateAI(dt);
        this.updateFighter(this.p2, this.p1, dt, false);
        const sep = this.p2.x - this.p1.x;
        if (Math.abs(sep) < 40) { const p = (40 - Math.abs(sep)) * 0.5 * (sep >= 0 ? 1 : -1); this.p1.x -= p; this.p2.x += p; }
        for (let i = this.projs.length - 1; i >= 0; i--) {
          const pr = this.projs[i]; pr.x += pr.vx * dt;
          const target = pr.owner === this.p1 ? this.p2 : this.p1;
          if (Math.abs(pr.x - target.x) < 28 && Math.abs(pr.y - (target.y - 52)) < 46) {
            this.resolveHit(pr.owner, target, pr.dmg, 120, 12); this.projs.splice(i, 1); continue;
          }
          if (Math.abs(pr.x) > 360) this.projs.splice(i, 1);
        }
        if (this.p1.hp <= 0 || this.p2.hp <= 0 || this.roundTime <= 0) {
          this.roundOver = true;
          const p1Won = this.p2.hp <= 0 || (this.roundTime <= 0 && this.p1.hp >= this.p2.hp);
          if (p1Won) this.rounds.p1++; else this.rounds.p2++;
          this.banner = p1Won ? 'RETIRED! ROUND WIN!' : 'K.O.! YOU FELL!'; this.bannerT = 2.0;
          window.SFX.victory();
          setTimeout(() => {
            if (this.mode !== 'fight') return;
            if (this.rounds.p1 >= 2 || this.rounds.p2 >= 2) this.finishMatch(this.rounds.p1 >= 2);
            else { this.p1.hp = 1000; this.p2.hp = 1000; this.p1.x = -130; this.p2.x = 130; this.roundTime = 99; this.roundOver = false; }
          }, 1600);
        }
      }
    }

    finishMatch(playerWon) {
      if (playerWon && this.campaignType === 'story' && this.storyIdx + 1 > this.savedStory.cleared) {
        this.savedStory.cleared = this.storyIdx + 1; this.saveProgress(this.savedStory.cleared);
      }
      const nextLabel = playerWon
        ? (this.campaignType === 'story' ? (this.storyIdx + 1 < STORY_CHAPTERS.length ? 'Next Chapter' : 'Story Complete!') : (this.arcadeStage + 1 < this.arcadeOrder.length ? 'Next Opponent' : 'Arcade Champion!'))
        : 'Retry Match';
      const modal = document.createElement('div');
      modal.className = 'victory-banner';
      modal.innerHTML = `
        <div class="lobby-box" style="border-radius:26px;">
          <h2>${playerWon ? '&#127942; RETIRED!' : '&#128128; TO BE CONTINUED...'}</h2>
          <p style="text-align:center;color:#e2e8f0;font-style:italic;">"${playerWon ? this.p1.def.quote : this.p2.def.quote}"</p>
          <button id="jj-next" class="primary-btn">${nextLabel}</button>
          <button id="jj-menu" class="ghost-btn">Story / Arcade Menu</button>
        </div>
      `;
      modal.querySelector('#jj-next').onclick = () => {
        modal.remove();
        if (!playerWon) { if (this.campaignType === 'story') this.startStoryChapter(this.storyIdx); else this.startArcadeMatch(); }
        else if (this.campaignType === 'story') { if (this.storyIdx + 1 < STORY_CHAPTERS.length) this.startStoryChapter(++this.storyIdx); else this.showStorySelect(); }
        else { if (this.arcadeStage + 1 < this.arcadeOrder.length) { this.arcadeStage++; this.startArcadeMatch(); } else this.showArcadeSelect(); }
      };
      modal.querySelector('#jj-menu').onclick = () => { modal.remove(); this.showMenu(); };
      this.overlay.appendChild(modal);
    }

    drawFighter(ctx, f, groundY, w) {
      const sx = w * 0.5 + f.x, sy = groundY + f.y;
      const bob = f.state === 'walk' ? Math.sin(performance.now() * 0.018) * 4 : Math.sin(performance.now() * 0.004) * 2;
      ctx.save(); ctx.translate(sx, sy); ctx.scale(f.facing, 1);

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();

      // Articulated Stand Spirit
      if (f.standOn) {
        const atkExt = f.state === 'attack' ? 42 : 0;
        ctx.save();
        ctx.translate(-22 + atkExt, -64 + Math.sin(performance.now() * 0.008) * 5);
        // Aura glow
        ctx.fillStyle = f.def.standCol; ctx.globalAlpha = 0.22;
        ctx.beginPath(); ctx.ellipse(0, -14, 28, 44, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.88;
        // Muscular Stand Torso + Shoulder Pauldrons
        window.PeakFX.drawGlossyRect(ctx, -16, -42, 32, 48, 10, f.def.standCol, '#1e1b4b', f.def.accent);
        ctx.fillStyle = f.def.accent;
        ctx.beginPath(); ctx.arc(-16, -38, 8, 0, Math.PI * 2); ctx.arc(16, -38, 8, 0, Math.PI * 2); ctx.fill();
        // Stand Head + Glowing Eyes
        ctx.fillStyle = f.def.standCol; ctx.beginPath(); ctx.arc(0, -52, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(3, -55, 6, 3);
        if (f.state === 'attack') {
          ctx.fillStyle = f.def.accent;
          for (let k = 0; k < 4; k++) {
            ctx.beginPath(); ctx.arc(26 + k * 14, -30 + (k % 2 === 0 ? -10 : 10), 8, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }

      // Flowing Coat Tail
      ctx.fillStyle = f.def.coat;
      ctx.beginPath(); ctx.moveTo(-12, -50 + bob); ctx.lineTo(-26 - Math.abs(f.vx) * 0.04, -4); ctx.lineTo(-4, -8); ctx.closePath(); ctx.fill();
      // Legs
      ctx.fillStyle = f.def.body;
      ctx.beginPath(); ctx.roundRect(-12, -28, 10, 28, 4); ctx.roundRect(2, -28, 10, 28, 4); ctx.fill();
      // Torso
      window.PeakFX.drawGlossyRect(ctx, -15, -78 + bob, 30, 52, 9, f.def.coat, f.def.body, 'rgba(255,255,255,0.2)');
      // Scarf / Collar
      ctx.fillStyle = f.def.accent; ctx.beginPath(); ctx.roundRect(-12, -78 + bob, 24, 9, 4); ctx.fill();
      // Head
      ctx.fillStyle = f.def.skin; ctx.beginPath(); ctx.arc(0, -90 + bob, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.fillRect(4, -93 + bob, 5, 3);
      // Iconic Hair/Cap
      ctx.fillStyle = f.def.hat === 'tall' ? '#e2e8f0' : f.def.accent;
      if (f.def.hat === 'tall') ctx.fillRect(-9, -118 + bob, 18, 22);
      else ctx.beginPath(), ctx.roundRect(-13, -104 + bob, 28, 9, 4), ctx.fill();

      if (f.state === 'attack') {
        ctx.fillStyle = f.def.accent; ctx.beginPath(); ctx.roundRect(10, -70 + bob, 32, 11, 5); ctx.fill();
      }
      ctx.restore();
    }

    draw() {
      const ctx = this.ctx, w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      if (this.mode !== 'fight') { ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h); return; }

      const bg = this.stage.bg || ['#1e1b4b', '#0f172a'];
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, this.timeStop.active ? '#020617' : bg[0]);
      grad.addColorStop(1, this.timeStop.active ? '#312e81' : bg[1]);
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);

      // Moon + Skyline Parallax
      ctx.fillStyle = 'rgba(253,230,138,0.16)';
      ctx.beginPath(); ctx.arc(w * 0.78, h * 0.24, 48, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(15,23,42,0.55)';
      for (let i = 0; i < 10; i++) ctx.fillRect(i * (w / 10), h - 135 - (40 + (i % 3) * 32), w / 10 - 4, 140);

      ctx.save();
      if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);

      const groundY = h - 135;
      ctx.fillStyle = '#1e293b'; ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();

      ctx.fillStyle = 'rgba(168,85,247,0.22)'; ctx.font = '900 24px sans-serif';
      ctx.fillText('ゴ ゴ ゴ', 26, groundY - 46); ctx.fillText('ゴ ゴ ゴ', w - 120, groundY - 76);

      this.drawFighter(ctx, this.p1, groundY, w);
      this.drawFighter(ctx, this.p2, groundY, w);
      this.projs.forEach((pr) => { ctx.fillStyle = pr.col; ctx.beginPath(); ctx.arc(w * 0.5 + pr.x, groundY + pr.y, 9, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();

      // Glossy Rounded Health / Guard / Super Bars
      const barW = Math.min(176, w * 0.35);
      const drawBar = (x, f, right) => {
        window.PeakFX.drawGlossyRect(ctx, x, 66, barW, 18, 9, '#0f172a', '#020617', 'rgba(255,255,255,0.25)');
        const fill = Math.max(0, (f.hp / f.maxHp) * (barW - 4));
        if (fill > 0) window.PeakFX.drawGlossyRect(ctx, right ? x + barW - 2 - fill : x + 2, 68, fill, 14, 7, f.hp > 300 ? '#fbbf24' : '#ef4444', '#b45309');
        ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.roundRect(x, 88, (f.standGuard / 100) * barW, 5, 3); ctx.fill();
        ctx.fillStyle = f.meter >= 100 ? '#22d3ee' : '#475569'; ctx.beginPath(); ctx.roundRect(x, 96, (f.meter / 300) * barW, 6, 3); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '800 11px sans-serif'; ctx.textAlign = right ? 'right' : 'left';
        ctx.fillText(`${f.def.name} (${f.def.stand})`, right ? x + barW : x, 114);
      };
      drawBar(14, this.p1, false); drawBar(w - 14 - barW, this.p2, true);

      ctx.fillStyle = '#fbbf24'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(Math.ceil(this.roundTime)), w * 0.5, 84);
      ctx.fillStyle = '#cbd5e1'; ctx.font = '700 11px sans-serif';
      ctx.fillText(`${this.rounds.p1} - ${this.rounds.p2}`, w * 0.5, 100);

      // Dramatic Super Portrait Cut-In
      if (this.cutIn.t > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.cutIn.t * 2);
        window.PeakFX.drawGlossyRect(ctx, 14, h * 0.42, w - 28, 62, 20, this.cutIn.col, '#0f172a', '#fbbf24');
        ctx.fillStyle = '#fff'; ctx.font = '900 20px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${this.cutIn.name}: ${this.cutIn.stand}!`, w * 0.5, h * 0.42 + 38);
        ctx.restore();
      }
      if (this.bannerT > 0) {
        window.PeakFX.drawGlossyRect(ctx, w * 0.5 - 155, h * 0.34, 310, 42, 21, '#1e293b', '#090e1c', '#fbbf24');
        ctx.fillStyle = '#fbbf24'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(this.banner, w * 0.5, h * 0.34 + 26);
      }
      this.fx.draw(ctx);
    }
  }

  window.JojoFighterGame = JojoFighterGame;
})();
