// Modern 2, 3, and 4 Player Party Arena (12 Games + Cup Tournament + Glossy Rounded Graphics)
(function () {
  const P_COLORS = ['#22d3ee', '#f43f5e', '#10b981', '#f59e0b'];
  const P_DARK = ['#0e7490', '#be123c', '#047857', '#b45309'];
  const P_NAMES = ['P1', 'P2', 'P3', 'P4'];

  const MINI_GAMES = [
    { id: 'sumoPot', title: 'Cauldron Sumo', desc: 'Knock rival pots out of the glowing ring!', shared: true },
    { id: 'tankArena', title: 'Tank Battle', desc: 'Steer & blast ricochet shells at rivals!', shared: true },
    { id: 'colorSteal', title: 'Color Tile Steal', desc: 'Paint the most floor tiles in 20s!', shared: true },
    { id: 'crownTag', title: 'Crown Chase', desc: 'Grab & hold the Golden Crown to score!', shared: true },
    { id: 'meteorSurv', title: 'Meteor Dodge', desc: 'Survive falling meteors in the arena!', shared: true },
    { id: 'climbSprint', title: 'Climb Sprint', desc: 'Swing your hammer up the vertical tower!' },
    { id: 'busDash', title: 'Bus Traffic Dash', desc: 'Steer lanes, dodge cones, grab fuel!' },
    { id: 'waterBlitz', title: 'Water Sort Blitz', desc: 'Sort 2 pure color tubes first!' },
    { id: 'screwPanic', title: 'Screw Panic', desc: 'Tap bolts matching the center target!' },
    { id: 'soccerClash', title: 'Striker Clash', desc: 'Bounce the golden ball into rival goals!', shared: true },
    { id: 'reactionTap', title: 'Reflex Duel', desc: 'Tap ONLY when the center light turns GREEN!' },
    { id: 'quickdraw', title: 'Chaos Quickdraw', desc: 'React fastest to Bus, Water, Screw, or Bonk!' },
  ];

  class PartyGame {
    constructor(canvas, overlayEl, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.overlay = overlayEl;
      this.cb = callbacks;
      this.playerCount = 2;
      this.bots = [false, true, true, true];
      this.selectedMini = 'sumoPot';
      this.cupMode = false;
      this.cupRound = 0;
      this.cupTotals = [0, 0, 0, 0];
      this.state = 'lobby';
      this.players = [];
      this.activeTouches = new Map();
      this.fx = new window.PeakFX.FXSystem();
      this.showLobby();
    }

    reset() {
      this.showLobby();
    }

    showLobby() {
      this.state = 'lobby';
      this.cupMode = false;
      this.cb.setHud('2–4P PARTY ARENA', `${this.playerCount} Players Ready`);
      const seatHtml = [0, 1, 2, 3].slice(0, this.playerCount).map((i) => `
        <button class="seat-btn" data-seat="${i}" style="border-color:${P_COLORS[i]};background:rgba(15,23,42,0.9);border-radius:16px;">
          <span style="display:flex;align-items:center;gap:6px;">
            <span style="width:12px;height:12px;border-radius:50%;background:${P_COLORS[i]};display:inline-block;"></span>
            <strong style="color:${P_COLORS[i]}">${P_NAMES[i]}</strong>
          </span>
          <span>${this.bots[i] ? '🤖 Bot' : '👆 Human'}</span>
        </button>`).join('');

      const miniHtml = MINI_GAMES.map((m) => `
        <button class="mini-btn ${this.selectedMini === m.id ? 'active' : ''}" data-mini="${m.id}" style="border-radius:16px;">
          <strong>${m.title}</strong>
          <span style="color:#94a3b8;font-size:11px;">${m.desc}</span>
        </button>`).join('');

      this.overlay.innerHTML = `
        <div class="party-lobby">
          <div class="lobby-box" style="max-height:88vh;overflow-y:auto;border-radius:26px;">
            <h2>&#127918; 2, 3 &amp; 4 Player Party</h2>
            <div class="pill-group">
              ${[2, 3, 4].map((n) => `<button class="pill-opt ${this.playerCount === n ? 'active' : ''}" data-pcount="${n}">${n} Players</button>`).join('')}
            </div>
            <div class="seat-grid">${seatHtml}</div>
            <div class="mini-grid">${miniHtml}</div>
            <div style="display:flex;gap:8px;">
              <button id="party-start" class="primary-btn" style="flex:1;">Play Selected</button>
              <button id="party-cup" class="primary-btn" style="flex:1;background:linear-gradient(135deg,#22d3ee,#6366f1);">🏆 4-Game Cup</button>
            </div>
          </div>
        </div>
      `;

      this.overlay.querySelectorAll('[data-pcount]').forEach((btn) => {
        btn.onclick = () => { this.playerCount = Number(btn.dataset.pcount); window.SFX.tick(); this.showLobby(); };
      });
      this.overlay.querySelectorAll('[data-seat]').forEach((btn) => {
        btn.onclick = () => { const i = Number(btn.dataset.seat); this.bots[i] = !this.bots[i]; window.SFX.tick(); this.showLobby(); };
      });
      this.overlay.querySelectorAll('[data-mini]').forEach((btn) => {
        btn.onclick = () => { this.selectedMini = btn.dataset.mini; window.SFX.tick(); this.showLobby(); };
      });
      this.overlay.querySelector('#party-start').onclick = () => { this.cupMode = false; this.startMatch(); };
      this.overlay.querySelector('#party-cup').onclick = () => {
        this.cupMode = true;
        this.cupRound = 0;
        this.cupTotals = [0, 0, 0, 0];
        this.selectedMini = MINI_GAMES[0].id;
        this.startMatch();
      };
    }

    getZones() {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      const top = 64, ah = h - top - 10;
      const zones = [];
      if (this.playerCount === 2) {
        if (w > h) {
          zones.push({ x: 10, y: top, w: w * 0.5 - 15, h: ah });
          zones.push({ x: w * 0.5 + 5, y: top, w: w * 0.5 - 15, h: ah });
        } else {
          zones.push({ x: 10, y: top, w: w - 20, h: ah * 0.5 - 5 });
          zones.push({ x: 10, y: top + ah * 0.5 + 5, w: w - 20, h: ah * 0.5 - 5 });
        }
      } else if (this.playerCount === 3) {
        zones.push({ x: 10, y: top, w: w * 0.5 - 15, h: ah * 0.5 - 5 });
        zones.push({ x: w * 0.5 + 5, y: top, w: w * 0.5 - 15, h: ah * 0.5 - 5 });
        zones.push({ x: 10, y: top + ah * 0.5 + 5, w: w - 20, h: ah * 0.5 - 5 });
      } else {
        const hw = w * 0.5 - 15, hh = ah * 0.5 - 5;
        zones.push({ x: 10, y: top, w: hw, h: hh });
        zones.push({ x: w * 0.5 + 5, y: top, w: hw, h: hh });
        zones.push({ x: 10, y: top + hh + 10, w: hw, h: hh });
        zones.push({ x: w * 0.5 + 5, y: top + hh + 10, w: hw, h: hh });
      }
      return zones;
    }

    startMatch() {
      this.overlay.innerHTML = '';
      this.state = 'playing';
      this.timer = 0;
      this.winner = -1;
      const mini = MINI_GAMES.find((m) => m.id === this.selectedMini);
      this.cb.setHud(
        this.cupMode ? `CUP R${this.cupRound + 1}/4 • ${mini.title.toUpperCase()}` : mini.title.toUpperCase(),
        `${this.playerCount}P LIVE`
      );

      this.players = [];
      for (let i = 0; i < this.playerCount; i++) {
        const ang = (i * Math.PI * 2) / this.playerCount + Math.PI * 0.25;
        this.players.push({
          id: i, name: P_NAMES[i], color: P_COLORS[i], dark: P_DARK[i], isBot: this.bots[i],
          score: 0, progress: 0, botTimer: 0.3 + Math.random() * 0.3,
          climbY: 0, climbVel: 0, hammerPhase: 0,
          busLane: 1, obstacles: [], spawnT: 0.6,
          tubes: this.makeMiniTubes(), selTube: -1,
          bolts: this.makeBolts(),
          ax: Math.cos(ang) * 72, ay: Math.sin(ang) * 72,
          avx: 0, avy: 0, angle: ang + Math.PI, alive: true,
          joyDx: 0, joyDy: 0, cd: 0,
        });
      }

      this.shells = [];
      this.meteors = [];
      this.meteorT = 0.4;
      this.tiles = Array.from({ length: 6 }, () => Array(6).fill(-1));
      this.crown = { x: 0, y: 0, owner: -1 };
      this.soccerBall = { x: 0, y: 0, vx: 90, vy: 110 };
      this.reflexState = 'wait'; // wait -> go
      this.reflexT = 1.6 + Math.random() * 2.4;
      this.targetBoltColor = '#22d3ee';
      this.boltCycleT = 3.0;
      this.qdRule = 0;
      this.qdTimer = 3.8;
      this.qdLocked = false;
      this.roundTimeLeft = 20;
      window.SFX.victory();
    }

    makeMiniTubes() {
      const pool = ['#22d3ee', '#f43f5e', '#22d3ee', '#f43f5e', '#22d3ee', '#f43f5e'].sort(() => Math.random() - 0.5);
      return [{ layers: pool.slice(0, 3), sealed: false }, { layers: pool.slice(3, 6), sealed: false }, { layers: [], sealed: false }, { layers: [], sealed: false }];
    }

    makeBolts() {
      const palette = ['#22d3ee', '#f43f5e', '#10b981', '#f59e0b', '#ef4444'];
      return Array.from({ length: 6 }, (_, i) => ({
        rx: 0.22 + (i % 3) * 0.28, ry: 0.38 + Math.floor(i / 3) * 0.34,
        color: palette[Math.floor(Math.random() * palette.length)],
      }));
    }

    attachInput() {
      const toLocal = (t) => {
        const rect = this.canvas.getBoundingClientRect();
        return { x: t.clientX - rect.left, y: t.clientY - rect.top };
      };

      this._onStart = (e) => {
        if (this.state !== 'playing') return;
        e.preventDefault();
        const zones = this.getZones();
        const list = e.changedTouches ? Array.from(e.changedTouches) : [e];
        for (const t of list) {
          const p = toLocal(t);
          const pid = zones.findIndex((z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h);
          if (pid !== -1 && !this.players[pid].isBot) {
            this.activeTouches.set(t.identifier ?? 'mouse', { pid, x: p.x, y: p.y, zone: zones[pid] });
            this.onPlayerTap(pid, p.x, p.y, zones[pid]);
          }
        }
      };

      this._onMove = (e) => {
        if (this.state !== 'playing') return;
        const list = e.changedTouches ? Array.from(e.changedTouches) : [e];
        for (const t of list) {
          const info = this.activeTouches.get(t.identifier ?? 'mouse');
          if (!info) continue;
          const p = toLocal(t);
          const pl = this.players[info.pid];
          if (pl) {
            const dx = p.x - info.x, dy = p.y - info.y, d = Math.hypot(dx, dy) || 1;
            const mag = Math.min(1, d / 36);
            pl.joyDx = (dx / d) * mag;
            pl.joyDy = (dy / d) * mag;
            if (d > 6) pl.angle = Math.atan2(dy, dx);
          }
        }
      };

      this._onEnd = (e) => {
        const list = e.changedTouches ? Array.from(e.changedTouches) : [e];
        for (const t of list) {
          const id = t.identifier ?? 'mouse';
          const info = this.activeTouches.get(id);
          if (info && this.players[info.pid]) {
            this.players[info.pid].joyDx = 0;
            this.players[info.pid].joyDy = 0;
          }
          this.activeTouches.delete(id);
        }
      };

      this.canvas.addEventListener('touchstart', this._onStart, { passive: false });
      this.canvas.addEventListener('touchmove', this._onMove, { passive: false });
      this.canvas.addEventListener('touchend', this._onEnd);
      this.canvas.addEventListener('touchcancel', this._onEnd);
      this.canvas.addEventListener('mousedown', this._onStart);
      window.addEventListener('mousemove', this._onMove);
      window.addEventListener('mouseup', this._onEnd);
    }

    detachInput() {
      this.canvas.removeEventListener('touchstart', this._onStart);
      this.canvas.removeEventListener('touchmove', this._onMove);
      this.canvas.removeEventListener('touchend', this._onEnd);
      this.canvas.removeEventListener('touchcancel', this._onEnd);
      this.canvas.removeEventListener('mousedown', this._onStart);
      window.removeEventListener('mousemove', this._onMove);
      window.removeEventListener('mouseup', this._onEnd);
    }

    onPlayerTap(pid, x, y, z) {
      const pl = this.players[pid];
      if (!pl) return;

      if (this.selectedMini === 'climbSprint') {
        pl.climbVel = Math.min(30, pl.climbVel + 15);
        pl.hammerPhase += 1.4;
        window.SFX.clank(0.7);
        this.fx.burst(x, y, pl.color, 5, 140);
      } else if (this.selectedMini === 'busDash') {
        pl.busLane = (x - z.x) / z.w < 0.5 ? Math.max(0, pl.busLane - 1) : Math.min(2, pl.busLane + 1);
        window.SFX.tick();
      } else if (this.selectedMini === 'waterBlitz') {
        const tw = Math.min(34, (z.w - 30) / 4 - 6);
        const startX = z.x + (z.w - (4 * tw + 24)) * 0.5;
        for (let i = 0; i < 4; i++) {
          const tx = startX + i * (tw + 8);
          if (x >= tx - 4 && x <= tx + tw + 4) { this.tapMiniTube(pl, i); break; }
        }
      } else if (this.selectedMini === 'screwPanic') {
        for (const b of pl.bolts) {
          if (Math.hypot(x - (z.x + b.rx * z.w), y - (z.y + b.ry * z.h)) <= 24) {
            if (b.color === '#ef4444') { pl.score = Math.max(0, pl.score - 2); window.SFX.bonk(); }
            else if (b.color === this.targetBoltColor) { pl.score++; window.SFX.screwPop(); this.fx.burst(x, y, pl.color, 6); }
            pl.bolts = this.makeBolts();
            if (pl.score >= 10) this.declareWinner(pid);
            break;
          }
        }
      } else if (this.selectedMini === 'tankArena' && pl.alive && pl.cd <= 0) {
        pl.cd = 0.45;
        this.shells.push({ owner: pid, x: pl.ax + Math.cos(pl.angle) * 20, y: pl.ay + Math.sin(pl.angle) * 20, vx: Math.cos(pl.angle) * 250, vy: Math.sin(pl.angle) * 250, bounces: 1, col: pl.color });
        window.SFX.whoosh();
      } else if (this.selectedMini === 'sumoPot' || this.selectedMini === 'soccerClash') {
        const rx = (x - (z.x + z.w * 0.5)) / (z.w * 0.5), ry = (y - (z.y + z.h * 0.5)) / (z.h * 0.5);
        const d = Math.hypot(rx, ry) || 1;
        pl.avx += (rx / d) * 190; pl.avy += (ry / d) * 190;
        window.SFX.whoosh();
      } else if (this.selectedMini === 'reactionTap') {
        if (this.reflexState === 'go') {
          pl.score += 3; window.SFX.victory(); this.fx.burst(x, y, pl.color, 12);
          if (pl.score >= 9) this.declareWinner(pid);
          else { this.reflexState = 'wait'; this.reflexT = 1.5 + Math.random() * 2; }
        } else {
          pl.score = Math.max(0, pl.score - 1); window.SFX.bonk();
        }
      } else if (this.selectedMini === 'quickdraw' && !this.qdLocked) {
        const idx = Math.floor(((x - z.x) / z.w) * 4);
        if (idx === this.qdRule) {
          pl.score += 2; this.qdLocked = true; this.qdTimer = 1.0; window.SFX.victory();
          if (pl.score >= 8) this.declareWinner(pid);
        } else { pl.score = Math.max(0, pl.score - 1); window.SFX.bonk(); }
      }
    }

    tapMiniTube(pl, i) {
      const t = pl.tubes[i]; if (t.sealed) return;
      if (pl.selTube === -1) { if (t.layers.length > 0) pl.selTube = i; return; }
      if (pl.selTube === i) { pl.selTube = -1; return; }
      const src = pl.tubes[pl.selTube]; pl.selTube = -1;
      if (t.layers.length >= 3 || src.layers.length === 0) return;
      const col = src.layers[src.layers.length - 1];
      if (t.layers.length > 0 && t.layers[t.layers.length - 1] !== col) return;
      while (src.layers.length > 0 && t.layers.length < 3 && src.layers[src.layers.length - 1] === col) t.layers.push(src.layers.pop());
      window.SFX.splash();
      if (t.layers.length === 3 && t.layers.every((c) => c === col)) {
        t.sealed = true; pl.score++; if (pl.score >= 2) this.declareWinner(pl.id);
      }
    }

    declareWinner(pid) {
      if (this.state !== 'playing') return;
      this.state = 'roundEnd';
      this.winner = pid;
      this.cupTotals[pid] += 3;
      this.fx.confetti(this.canvas.clientWidth, 45);
      window.SFX.victory();
      window.Haptics.success();
      this.cb.onPartyWin();
      const pl = this.players[pid];

      const cupBoard = this.cupMode
        ? `<div style="display:grid;grid-template-columns:repeat(${this.playerCount},1fr);gap:6px;">
             ${this.players.map((p, idx) => `<div style="background:rgba(255,255,255,0.06);padding:8px;border-radius:12px;text-align:center;border:1px solid ${p.color};"><strong style="color:${p.color}">${p.name}</strong><div>${this.cupTotals[idx]} pts</div></div>`).join('')}
           </div>` : '';

      const cupDone = this.cupMode && this.cupRound >= 3;
      this.overlay.innerHTML = `
        <div class="victory-banner">
          <div class="lobby-box" style="border-radius:26px;">
            <h2 style="color:${pl.color}">&#127942; ${pl.name} WINS${cupDone ? ' THE CUP' : ''}!</h2>
            ${cupBoard}
            <button id="p-next" class="primary-btn">${this.cupMode && !cupDone ? `Next Cup Game (${this.cupRound + 2}/4)` : 'Rematch'}</button>
            <button id="p-lobby" class="ghost-btn">Party Menu</button>
          </div>
        </div>
      `;
      this.overlay.querySelector('#p-next').onclick = () => {
        if (this.cupMode && !cupDone) {
          this.cupRound++;
          this.selectedMini = MINI_GAMES[this.cupRound % MINI_GAMES.length].id;
        } else if (cupDone) {
          this.cupRound = 0; this.cupTotals = [0,0,0,0];
        }
        this.startMatch();
      };
      this.overlay.querySelector('#p-lobby').onclick = () => this.showLobby();
    }

    update(dt) {
      this.fx.update(dt);
      if (this.state !== 'playing') return;
      dt = Math.min(dt, 0.033);
      this.timer += dt;

      if (this.selectedMini === 'colorSteal' || this.selectedMini === 'crownTag') {
        this.roundTimeLeft -= dt;
        if (this.roundTimeLeft <= 0) {
          const best = [...this.players].sort((a, b) => b.score - a.score)[0];
          this.declareWinner(best.id);
          return;
        }
      }
      if (this.selectedMini === 'reactionTap') {
        this.reflexT -= dt;
        if (this.reflexT <= 0 && this.reflexState === 'wait') { this.reflexState = 'go'; window.SFX.busHorn(); }
      }
      if (this.selectedMini === 'screwPanic') {
        this.boltCycleT -= dt;
        if (this.boltCycleT <= 0) { this.boltCycleT = 3.0; this.targetBoltColor = P_COLORS[Math.floor(Math.random() * 4)]; }
      }
      if (this.selectedMini === 'quickdraw') {
        this.qdTimer -= dt;
        if (this.qdTimer <= 0) { this.qdLocked = false; this.qdRule = Math.floor(Math.random() * 4); this.qdTimer = 3.6; }
      }
      if (this.selectedMini === 'meteorSurv') {
        this.meteorT -= dt;
        if (this.meteorT <= 0) {
          this.meteorT = 0.55;
          this.meteors.push({ x: (Math.random() - 0.5) * 200, y: (Math.random() - 0.5) * 200, t: 1.0 });
        }
        for (let i = this.meteors.length - 1; i >= 0; i--) {
          this.meteors[i].t -= dt;
          if (this.meteors[i].t <= 0) {
            const m = this.meteors.splice(i, 1)[0];
            this.fx.ring(this.canvas.clientWidth * 0.5 + m.x, this.canvas.clientHeight * 0.52 + m.y, '#ef4444', 36);
            window.SFX.bonk();
            this.players.forEach((p) => {
              if (p.alive && Math.hypot(p.ax - m.x, p.ay - m.y) < 34) p.alive = false;
            });
            const al = this.players.filter((p) => p.alive);
            if (al.length <= 1) { this.declareWinner(al[0] ? al[0].id : 0); return; }
          }
        }
      }

      // Shared Arena Movement for shared modes
      const isShared = MINI_GAMES.find((m) => m.id === this.selectedMini)?.shared;
      for (const pl of this.players) {
        if (pl.cd > 0) pl.cd -= dt;
        if (pl.isBot) {
          pl.botTimer -= dt;
          if (pl.botTimer <= 0) { pl.botTimer = 0.32 + Math.random() * 0.35; this.runBot(pl); }
        }

        if (isShared && pl.alive) {
          pl.avx += pl.joyDx * 420 * dt;
          pl.avy += pl.joyDy * 420 * dt;
          pl.avx *= 0.92; pl.avy *= 0.92;
          pl.ax += pl.avx * dt; pl.ay += pl.avy * dt;
          if (this.selectedMini === 'sumoPot') {
            if (Math.hypot(pl.ax, pl.ay) > 112) {
              pl.alive = false; window.SFX.fall();
              const al = this.players.filter((p) => p.alive);
              if (al.length === 1) this.declareWinner(al[0].id);
            }
          } else {
            pl.ax = Math.max(-105, Math.min(105, pl.ax));
            pl.ay = Math.max(-105, Math.min(105, pl.ay));
          }
          if (this.selectedMini === 'colorSteal') {
            const c = Math.max(0, Math.min(5, Math.floor((pl.ax + 108) / 36)));
            const r = Math.max(0, Math.min(5, Math.floor((pl.ay + 108) / 36)));
            if (this.tiles[r][c] !== pl.id) {
              this.tiles[r][c] = pl.id;
              this.players.forEach((p, idx) => (p.score = this.tiles.flat().filter((v) => v === idx).length));
            }
          }
          if (this.selectedMini === 'crownTag') {
            if (this.crown.owner === -1 && Math.hypot(pl.ax - this.crown.x, pl.ay - this.crown.y) < 26) {
              this.crown.owner = pl.id; window.SFX.victory();
            }
            if (this.crown.owner === pl.id) pl.score += dt * 10;
          }
        } else if (this.selectedMini === 'climbSprint') {
          pl.climbVel = Math.max(-14, pl.climbVel - 22 * dt);
          pl.climbY = Math.max(0, pl.climbY + pl.climbVel * dt);
          if (pl.climbY >= 100) this.declareWinner(pl.id);
        } else if (this.selectedMini === 'busDash') {
          pl.progress += 14 * dt; pl.spawnT -= dt;
          if (pl.spawnT <= 0) { pl.spawnT = 0.72; pl.obstacles.push({ lane: Math.floor(Math.random() * 3), y: 0, good: Math.random() < 0.45 }); }
          for (let i = pl.obstacles.length - 1; i >= 0; i--) {
            const ob = pl.obstacles[i]; ob.y += 1.05 * dt;
            if (ob.y > 0.72 && ob.y < 0.88 && ob.lane === pl.busLane) {
              if (ob.good) { pl.progress += 12; window.SFX.splash(); } else { pl.progress = Math.max(0, pl.progress - 10); window.SFX.bonk(); }
              pl.obstacles.splice(i, 1);
            } else if (ob.y > 1.05) pl.obstacles.splice(i, 1);
          }
          if (pl.progress >= 100) this.declareWinner(pl.id);
        }
      }

      // Shared body collisions + Tank shells + Soccer ball
      if (isShared) {
        for (let i = 0; i < this.players.length; i++) for (let j = i + 1; j < this.players.length; j++) {
          const a = this.players[i], b = this.players[j];
          if (!a.alive || !b.alive) continue;
          const dx = b.ax - a.ax, dy = b.ay - a.ay, d = Math.hypot(dx, dy) || 1;
          if (d < 34) {
            const nx = dx / d, ny = dy / d, ov = 34 - d;
            a.ax -= nx * ov * 0.5; a.ay -= ny * ov * 0.5; b.ax += nx * ov * 0.5; b.ay += ny * ov * 0.5;
            a.avx -= nx * 170; a.avy -= ny * 170; b.avx += nx * 170; b.avy += ny * 170;
            window.SFX.clank(0.9);
            if (this.selectedMini === 'crownTag' && (this.crown.owner === a.id || this.crown.owner === b.id)) {
              this.crown.owner = this.crown.owner === a.id ? b.id : a.id;
            }
          }
        }
      }
      if (this.selectedMini === 'tankArena') {
        for (let i = this.shells.length - 1; i >= 0; i--) {
          const s = this.shells[i];
          s.x += s.vx * dt; s.y += s.vy * dt;
          if (Math.abs(s.x) > 110) { if (s.bounces-- > 0) s.vx *= -1; else { this.shells.splice(i, 1); continue; } }
          if (Math.abs(s.y) > 110) { if (s.bounces-- > 0) s.vy *= -1; else { this.shells.splice(i, 1); continue; } }
          for (const p of this.players) {
            if (p.id !== s.owner && p.alive && Math.hypot(p.ax - s.x, p.ay - s.y) < 18) {
              p.alive = false; this.shells.splice(i, 1); window.SFX.bonk();
              const al = this.players.filter((x) => x.alive);
              if (al.length <= 1) this.declareWinner(al[0] ? al[0].id : s.owner);
              break;
            }
          }
        }
      }
      if (this.selectedMini === 'soccerClash') {
        const sb = this.soccerBall;
        sb.x += sb.vx * dt; sb.y += sb.vy * dt;
        if (Math.abs(sb.x) > 108) sb.vx *= -1;
        if (Math.abs(sb.y) > 108) {
          const scorer = sb.y < 0 ? 0 : 1;
          this.players[scorer % this.playerCount].score++;
          window.SFX.victory(); sb.x = 0; sb.y = 0;
          if (this.players[scorer % this.playerCount].score >= 3) this.declareWinner(scorer % this.playerCount);
        }
        this.players.forEach((p) => {
          const dx = sb.x - p.ax, dy = sb.y - p.ay, d = Math.hypot(dx, dy) || 1;
          if (d < 26) { sb.vx = (dx / d) * 260; sb.vy = (dy / d) * 260; window.SFX.clank(0.7); }
        });
      }
    }

    runBot(pl) {
      if (this.selectedMini === 'climbSprint') { pl.climbVel = Math.min(25, pl.climbVel + 12); pl.hammerPhase += 1.4; }
      else if (this.selectedMini === 'busDash') {
        const threat = pl.obstacles.find((o) => !o.good && o.lane === pl.busLane && o.y > 0.35);
        if (threat) pl.busLane = (pl.busLane + 1) % 3;
      } else if (this.selectedMini === 'waterBlitz') {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
          if (i !== j && !pl.tubes[i].sealed && !pl.tubes[j].sealed && pl.tubes[i].layers.length && pl.tubes[j].layers.length < 3) {
            const c = pl.tubes[i].layers[pl.tubes[i].layers.length - 1];
            if (!pl.tubes[j].layers.length || pl.tubes[j].layers[pl.tubes[j].layers.length - 1] === c) {
              pl.selTube = i; this.tapMiniTube(pl, j); return;
            }
          }
        }
      } else if (this.selectedMini === 'screwPanic') {
        const m = pl.bolts.find((b) => b.color === this.targetBoltColor);
        if (m) { pl.score++; pl.bolts = this.makeBolts(); if (pl.score >= 10) this.declareWinner(pl.id); }
      } else if (this.selectedMini === 'reactionTap' && this.reflexState === 'go') {
        pl.score += 3; if (pl.score >= 9) this.declareWinner(pl.id); else { this.reflexState = 'wait'; this.reflexT = 1.6; }
      } else if (this.selectedMini === 'quickdraw' && !this.qdLocked && Math.random() < 0.7) {
        pl.score += 2; this.qdLocked = true; this.qdTimer = 1.0; if (pl.score >= 8) this.declareWinner(pl.id);
      } else if (pl.alive) {
        const tx = this.selectedMini === 'crownTag' ? this.crown.x : this.selectedMini === 'soccerClash' ? this.soccerBall.x : (Math.random() - 0.5) * 120;
        const ty = this.selectedMini === 'crownTag' ? this.crown.y : this.selectedMini === 'soccerClash' ? this.soccerBall.y : (Math.random() - 0.5) * 120;
        const dx = tx - pl.ax, dy = ty - pl.ay, d = Math.hypot(dx, dy) || 1;
        pl.avx += (dx / d) * 140; pl.avy += (dy / d) * 140; pl.angle = Math.atan2(dy, dx);
        if (this.selectedMini === 'tankArena' && Math.random() < 0.45 && pl.cd <= 0) {
          pl.cd = 0.55;
          this.shells.push({ owner: pl.id, x: pl.ax + Math.cos(pl.angle) * 20, y: pl.ay + Math.sin(pl.angle) * 20, vx: Math.cos(pl.angle) * 250, vy: Math.sin(pl.angle) * 250, bounces: 1, col: pl.color });
        }
      }
    }

    draw() {
      const ctx = this.ctx, w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, w, h);
      if (this.state === 'lobby') return;

      const zones = this.getZones();
      zones.forEach((z, idx) => {
        const pl = this.players[idx];
        window.PeakFX.drawGlossyRect(ctx, z.x, z.y, z.w, z.h, 22, '#131d36', '#0b1120', pl.color);
        ctx.fillStyle = pl.color; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`${pl.name}${pl.isBot ? ' 🤖' : ''}`, z.x + 14, z.y + 22);
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.floor(pl.score)}`, z.x + z.w - 14, z.y + 22);

        if (this.selectedMini === 'climbSprint') {
          const barX = z.x + z.w * 0.5, topY = z.y + 36, botY = z.y + z.h - 24;
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 8; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(barX, topY); ctx.lineTo(barX, botY); ctx.stroke();
          const py = botY - (pl.climbY / 100) * (botY - topY);
          ctx.fillStyle = pl.color; ctx.beginPath(); ctx.arc(barX, py, 15, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(barX, py); ctx.lineTo(barX + Math.cos(pl.hammerPhase) * 28, py + Math.sin(pl.hammerPhase) * 28); ctx.stroke();
        } else if (this.selectedMini === 'busDash') {
          const lw = (z.w - 28) / 3;
          for (let l = 0; l < 3; l++) {
            ctx.fillStyle = 'rgba(255,255,255,0.04)';
            ctx.beginPath(); ctx.roundRect(z.x + 14 + l * lw + 2, z.y + 34, lw - 4, z.h - 48, 10); ctx.fill();
          }
          pl.obstacles.forEach((o) => {
            ctx.fillStyle = o.good ? '#fbbf24' : '#ef4444';
            ctx.beginPath(); ctx.arc(z.x + 14 + o.lane * lw + lw * 0.5, z.y + 34 + o.y * (z.h - 48), 10, 0, Math.PI * 2); ctx.fill();
          });
          window.PeakFX.drawGlossyRect(ctx, z.x + 14 + pl.busLane * lw + lw * 0.5 - 16, z.y + z.h - 48, 32, 26, 8, pl.color, pl.dark);
        } else if (this.selectedMini === 'waterBlitz') {
          const tw = Math.min(34, (z.w - 30) / 4 - 6), sx = z.x + (z.w - (4 * tw + 24)) * 0.5, ty = z.y + 38, th = Math.min(108, z.h - 52), lh = (th - 8) / 3;
          pl.tubes.forEach((t, ti) => {
            const tx = sx + ti * (tw + 8), lift = pl.selTube === ti ? -8 : 0;
            t.layers.forEach((c, li) => { ctx.fillStyle = c; ctx.fillRect(tx + 3, ty + lift + th - 4 - (li + 1) * lh, tw - 6, lh); });
            ctx.strokeStyle = t.sealed ? '#fbbf24' : pl.selTube === ti ? '#fff' : '#64748b'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(tx, ty + lift, tw, th, [4, 4, 12, 12]); ctx.stroke();
          });
        } else if (this.selectedMini === 'screwPanic') {
          pl.bolts.forEach((b) => {
            ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(z.x + b.rx * z.w, z.y + b.ry * z.h, 16, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
          });
        } else if (this.selectedMini === 'quickdraw') {
          const labels = ['BUS', 'WATER', 'SCREW', 'BONK'], bw = (z.w - 32) / 4;
          for (let i = 0; i < 4; i++) {
            window.PeakFX.drawGlossyRect(ctx, z.x + 10 + i * (bw + 4), z.y + z.h * 0.4, bw, z.h * 0.44, 12, '#1e293b', '#0f172a', 'rgba(255,255,255,0.12)');
            ctx.fillStyle = '#fff'; ctx.font = '800 11px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(labels[i], z.x + 10 + i * (bw + 4) + bw * 0.5, z.y + z.h * 0.65);
          }
        } else if (MINI_GAMES.find((m) => m.id === this.selectedMini)?.shared) {
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.beginPath(); ctx.arc(z.x + z.w * 0.5, z.y + z.h * 0.55, 24, 0, Math.PI * 2); ctx.fill();
        }
      });

      // Shared Central Arena Overlay
      const isShared = MINI_GAMES.find((m) => m.id === this.selectedMini)?.shared;
      if (isShared) {
        const cx = w * 0.5, cy = h * 0.52;
        window.PeakFX.drawGlossyRect(ctx, cx - 118, cy - 118, 236, 236, this.selectedMini === 'sumoPot' ? 118 : 26, '#131d36', '#090f1d', '#f59e0b');
        if (this.selectedMini === 'colorSteal') {
          for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
            const owner = this.tiles[r][c];
            ctx.fillStyle = owner === -1 ? 'rgba(255,255,255,0.05)' : P_COLORS[owner];
            ctx.beginPath(); ctx.roundRect(cx - 108 + c * 36 + 2, cy - 108 + r * 36 + 2, 32, 32, 6); ctx.fill();
          }
        }
        if (this.selectedMini === 'crownTag' && this.crown.owner === -1) {
          ctx.fillStyle = '#fbbf24'; ctx.font = '24px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('👑', cx + this.crown.x, cy + this.crown.y + 8);
        }
        if (this.selectedMini === 'soccerClash') {
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + this.soccerBall.x, cy + this.soccerBall.y, 12, 0, Math.PI * 2); ctx.fill();
        }
        for (const m of this.meteors) {
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(cx + m.x, cy + m.y, 26 * m.t, 0, Math.PI * 2); ctx.stroke();
        }
        for (const s of this.shells) {
          ctx.fillStyle = s.col; ctx.beginPath(); ctx.arc(cx + s.x, cy + s.y, 5, 0, Math.PI * 2); ctx.fill();
        }
        for (const p of this.players) {
          if (!p.alive) continue;
          ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(cx + p.ax, cy + p.ay, 16, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
          if (this.crown.owner === p.id) { ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👑', cx + p.ax, cy + p.ay - 18); }
        }
      } else if (this.selectedMini === 'reactionTap') {
        ctx.fillStyle = this.reflexState === 'go' ? '#10b981' : '#ef4444';
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.52, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(this.reflexState === 'go' ? 'TAP NOW!' : 'WAIT...', w * 0.5, h * 0.52 + 5);
      } else if (this.selectedMini === 'screwPanic') {
        window.PeakFX.drawGlossyRect(ctx, w * 0.5 - 70, 58, 140, 32, 16, '#1e293b', '#0f172a', this.targetBoltColor);
        ctx.fillStyle = this.targetBoltColor; ctx.beginPath(); ctx.arc(w * 0.5 - 40, 74, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '800 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('TAP THIS', w * 0.5 - 22, 78);
      } else if (this.selectedMini === 'quickdraw') {
        const prompts = ['TAP BUS!', 'TAP WATER!', 'TAP SCREW!', 'TAP BONK!'];
        window.PeakFX.drawGlossyRect(ctx, w * 0.5 - 80, 58, 160, 32, 16, '#1e293b', '#0f172a', '#fbbf24');
        ctx.fillStyle = '#fbbf24'; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(this.qdLocked ? 'NICE!' : prompts[this.qdRule], w * 0.5, 78);
      }

      this.fx.draw(ctx);
    }
  }

  window.PartyGame = PartyGame;
})();
