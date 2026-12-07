// 2, 3, and 4 Player Multi-Touch Party Arena (6 Mini-Games + Bots)
(function () {
  const P_COLORS = ['#22d3ee', '#ec4899', '#84cc16', '#f59e0b'];
  const P_NAMES = ['P1', 'P2', 'P3', 'P4'];
  const MINI_GAMES = [
    { id: 'climbSprint', title: 'Climb Sprint', desc: 'Swing your hammer up the vertical rungs!' },
    { id: 'busDash', title: 'Bus Traffic Dash', desc: 'Steer left/right, dodge cones, grab fuel!' },
    { id: 'waterBlitz', title: 'Water Sort Blitz', desc: 'Sort 2 pure color tubes in your zone first!' },
    { id: 'screwPanic', title: 'Screw Panic', desc: 'Tap screws matching the center target color!' },
    { id: 'sumoPot', title: 'Cauldron Sumo', desc: 'Shared ring! Knock rival pots off the edge!' },
    { id: 'quickdraw', title: 'Chaos Quickdraw', desc: 'React fastest to Bus, Water, Screw, or Hammer!' },
  ];

  class PartyGame {
    constructor(canvas, overlayEl, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.overlay = overlayEl;
      this.cb = callbacks;
      this.playerCount = 2;
      this.bots = [false, true, true, true];
      this.selectedMini = 'climbSprint';
      this.state = 'lobby'; // lobby | playing | roundEnd
      this.players = [];
      this.activeTouches = new Map();
      this.showLobby();
    }

    reset() {
      this.showLobby();
    }

    showLobby() {
      this.state = 'lobby';
      this.cb.setHud('PARTY ARENA', `${this.playerCount} Players`);
      const seatHtml = [0, 1, 2, 3]
        .slice(0, this.playerCount)
        .map(
          (i) => `
          <button class="seat-btn" data-seat="${i}" style="border-color:${P_COLORS[i]}">
            <span style="color:${P_COLORS[i]}">${P_NAMES[i]}</span>
            <span>${this.bots[i] ? '&#129302; AI Bot' : '&#128070; Human'}</span>
          </button>`
        )
        .join('');

      const miniHtml = MINI_GAMES.map(
        (m) => `
        <button class="mini-btn ${this.selectedMini === m.id ? 'active' : ''}" data-mini="${m.id}">
          <strong>${m.title}</strong>
          <span style="color:#94a3b8">${m.desc}</span>
        </button>`
      ).join('');

      this.overlay.innerHTML = `
        <div class="party-lobby">
          <div class="lobby-box">
            <h2>&#127918; 2–4 Player Chaos Arena</h2>
            <div class="pill-group">
              ${[2, 3, 4]
                .map(
                  (n) =>
                    `<button class="pill-opt ${this.playerCount === n ? 'active' : ''}" data-pcount="${n}">${n} Players</button>`
                )
                .join('')}
            </div>
            <div class="seat-grid">${seatHtml}</div>
            <div class="mini-grid">${miniHtml}</div>
            <button id="party-start" class="primary-btn">Start Match!</button>
          </div>
        </div>
      `;

      this.overlay.querySelectorAll('[data-pcount]').forEach((btn) => {
        btn.onclick = () => {
          this.playerCount = Number(btn.dataset.pcount);
          window.SFX.tick();
          this.showLobby();
        };
      });
      this.overlay.querySelectorAll('[data-seat]').forEach((btn) => {
        btn.onclick = () => {
          const i = Number(btn.dataset.seat);
          this.bots[i] = !this.bots[i];
          window.SFX.tick();
          this.showLobby();
        };
      });
      this.overlay.querySelectorAll('[data-mini]').forEach((btn) => {
        btn.onclick = () => {
          this.selectedMini = btn.dataset.mini;
          window.SFX.tick();
          this.showLobby();
        };
      });
      this.overlay.querySelector('#party-start').onclick = () => this.startMatch();
    }

    getZones() {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      const top = 62;
      const ah = h - top - 8;
      const zones = [];
      if (this.playerCount === 2) {
        if (w > h) {
          zones.push({ x: 8, y: top, w: w * 0.5 - 12, h: ah });
          zones.push({ x: w * 0.5 + 4, y: top, w: w * 0.5 - 12, h: ah });
        } else {
          zones.push({ x: 8, y: top, w: w - 16, h: ah * 0.5 - 4 });
          zones.push({ x: 8, y: top + ah * 0.5 + 4, w: w - 16, h: ah * 0.5 - 4 });
        }
      } else if (this.playerCount === 3) {
        zones.push({ x: 8, y: top, w: w * 0.5 - 12, h: ah * 0.5 - 4 });
        zones.push({ x: w * 0.5 + 4, y: top, w: w * 0.5 - 12, h: ah * 0.5 - 4 });
        zones.push({ x: 8, y: top + ah * 0.5 + 4, w: w - 16, h: ah * 0.5 - 4 });
      } else {
        const hw = w * 0.5 - 12;
        const hh = ah * 0.5 - 4;
        zones.push({ x: 8, y: top, w: hw, h: hh });
        zones.push({ x: w * 0.5 + 4, y: top, w: hw, h: hh });
        zones.push({ x: 8, y: top + hh + 8, w: hw, h: hh });
        zones.push({ x: w * 0.5 + 4, y: top + hh + 8, w: hw, h: hh });
      }
      return zones;
    }

    startMatch() {
      this.overlay.innerHTML = '';
      this.state = 'playing';
      this.timer = 0;
      this.winner = -1;
      const mini = MINI_GAMES.find((m) => m.id === this.selectedMini);
      this.cb.setHud(mini.title.toUpperCase(), `${this.playerCount}P LIVE`);

      this.players = [];
      for (let i = 0; i < this.playerCount; i++) {
        this.players.push({
          id: i,
          name: P_NAMES[i],
          color: P_COLORS[i],
          isBot: this.bots[i],
          score: 0,
          progress: 0,
          botTimer: 0.35 + Math.random() * 0.3,
          // Mode-specific state
          climbY: 0,
          climbVel: 0,
          hammerPhase: 0,
          busLane: 1,
          obstacles: [],
          spawnT: 0.6,
          tubes: this.makeMiniTubes(),
          selTube: -1,
          bolts: this.makeBolts(),
          sumoX: Math.cos((i * Math.PI * 2) / this.playerCount) * 65,
          sumoY: Math.sin((i * Math.PI * 2) / this.playerCount) * 65,
          sumoVx: 0,
          sumoVy: 0,
          sumoAlive: true,
          joyDx: 0,
          joyDy: 0,
        });
      }

      // Shared mode globals
      this.targetBoltColor = '#22d3ee';
      this.boltCycleT = 3.2;
      this.qdRule = 0; // 0: Bus, 1: Water, 2: Screw, 3: Hammer
      this.qdTimer = 4.2;
      this.qdLocked = false;
      window.SFX.victory();
    }

    makeMiniTubes() {
      const cols = ['#22d3ee', '#ec4899'];
      const pool = [cols[0], cols[1], cols[0], cols[1], cols[0], cols[1]];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return [
        { layers: pool.slice(0, 3), sealed: false },
        { layers: pool.slice(3, 6), sealed: false },
        { layers: [], sealed: false },
        { layers: [], sealed: false },
      ];
    }

    makeBolts() {
      const palette = ['#22d3ee', '#ec4899', '#84cc16', '#f59e0b', '#ef4444'];
      const arr = [];
      for (let i = 0; i < 6; i++) {
        arr.push({
          rx: 0.2 + (i % 3) * 0.3,
          ry: 0.36 + Math.floor(i / 3) * 0.36,
          color: palette[Math.floor(Math.random() * palette.length)],
        });
      }
      return arr;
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
          const pid = zones.findIndex(
            (z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h
          );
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
          const id = t.identifier ?? 'mouse';
          const info = this.activeTouches.get(id);
          if (!info) continue;
          const p = toLocal(t);
          const pl = this.players[info.pid];
          if (this.selectedMini === 'sumoPot' && pl) {
            const dx = p.x - info.x;
            const dy = p.y - info.y;
            const d = Math.hypot(dx, dy) || 1;
            const mag = Math.min(1, d / 40);
            pl.joyDx = (dx / d) * mag;
            pl.joyDy = (dy / d) * mag;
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
        pl.climbVel = Math.min(28, pl.climbVel + 14);
        pl.hammerPhase += 1.4;
        window.SFX.clank(0.7);
        window.Haptics.tap();
      } else if (this.selectedMini === 'busDash') {
        const relX = (x - z.x) / z.w;
        if (relX < 0.5) pl.busLane = Math.max(0, pl.busLane - 1);
        else pl.busLane = Math.min(2, pl.busLane + 1);
        window.SFX.tick();
      } else if (this.selectedMini === 'waterBlitz') {
        const tw = Math.min(34, (z.w - 30) / 4 - 6);
        const startX = z.x + (z.w - (4 * tw + 24)) * 0.5;
        for (let i = 0; i < 4; i++) {
          const tx = startX + i * (tw + 8);
          if (x >= tx - 4 && x <= tx + tw + 4) {
            this.tapMiniTube(pl, i);
            break;
          }
        }
      } else if (this.selectedMini === 'screwPanic') {
        for (const b of pl.bolts) {
          const bx = z.x + b.rx * z.w;
          const by = z.y + b.ry * z.h;
          if (Math.hypot(x - bx, y - by) <= 24) {
            if (b.color === '#ef4444') {
              pl.score = Math.max(0, pl.score - 2);
              window.SFX.bonk();
            } else if (b.color === this.targetBoltColor) {
              pl.score++;
              window.SFX.screwPop();
              window.Haptics.tap();
            } else {
              window.SFX.tick();
            }
            pl.bolts = this.makeBolts();
            if (pl.score >= 10) this.declareWinner(pid);
            break;
          }
        }
      } else if (this.selectedMini === 'sumoPot') {
        // Quick dash pulse toward tap or current direction
        if (pl.sumoAlive) {
          const rx = (x - (z.x + z.w * 0.5)) / (z.w * 0.5);
          const ry = (y - (z.y + z.h * 0.5)) / (z.h * 0.5);
          const d = Math.hypot(rx, ry) || 1;
          pl.sumoVx += (rx / d) * 190;
          pl.sumoVy += (ry / d) * 190;
          window.SFX.whoosh();
        }
      } else if (this.selectedMini === 'quickdraw') {
        if (this.qdLocked) return;
        const idx = Math.floor(((x - z.x) / z.w) * 4);
        if (idx === this.qdRule) {
          pl.score += 2;
          this.qdLocked = true;
          this.qdTimer = 1.0;
          window.SFX.victory();
          window.Haptics.success();
          if (pl.score >= 8) this.declareWinner(pid);
        } else {
          pl.score = Math.max(0, pl.score - 1);
          window.SFX.bonk();
        }
      }
    }

    tapMiniTube(pl, i) {
      const t = pl.tubes[i];
      if (t.sealed) return;
      if (pl.selTube === -1) {
        if (t.layers.length > 0) pl.selTube = i;
        return;
      }
      if (pl.selTube === i) { pl.selTube = -1; return; }
      const src = pl.tubes[pl.selTube];
      pl.selTube = -1;
      if (t.layers.length >= 3 || src.layers.length === 0) return;
      const col = src.layers[src.layers.length - 1];
      if (t.layers.length > 0 && t.layers[t.layers.length - 1] !== col) return;
      while (src.layers.length > 0 && t.layers.length < 3 && src.layers[src.layers.length - 1] === col) {
        t.layers.push(src.layers.pop());
      }
      window.SFX.splash();
      if (t.layers.length === 3 && t.layers.every((c) => c === col)) {
        t.sealed = true;
        pl.score++;
        if (pl.score >= 2) this.declareWinner(pl.id);
      }
    }

    declareWinner(pid) {
      if (this.state !== 'playing') return;
      this.state = 'roundEnd';
      this.winner = pid;
      window.SFX.victory();
      window.Haptics.success();
      this.cb.onPartyWin();
      const pl = this.players[pid];
      this.overlay.innerHTML = `
        <div class="victory-banner">
          <div class="lobby-box">
            <h2 style="color:${pl.color}">&#127942; ${pl.name} WINS!</h2>
            <p style="text-align:center;color:#cbd5e1;font-size:14px;">
              ${pl.isBot ? 'AI Bot' : 'Human'} took the crown in ${this.timer.toFixed(1)}s!
            </p>
            <button id="p-rematch" class="primary-btn">Rematch</button>
            <button id="p-lobby" class="ghost-btn">Change Game / Players</button>
          </div>
        </div>
      `;
      this.overlay.querySelector('#p-rematch').onclick = () => this.startMatch();
      this.overlay.querySelector('#p-lobby').onclick = () => this.showLobby();
    }

    update(dt) {
      if (this.state !== 'playing') return;
      dt = Math.min(dt, 0.033);
      this.timer += dt;

      // Mode timers
      if (this.selectedMini === 'screwPanic') {
        this.boltCycleT -= dt;
        if (this.boltCycleT <= 0) {
          this.boltCycleT = 3.0;
          const cols = ['#22d3ee', '#ec4899', '#84cc16', '#f59e0b'];
          this.targetBoltColor = cols[Math.floor(Math.random() * cols.length)];
          window.SFX.tick();
        }
      } else if (this.selectedMini === 'quickdraw') {
        this.qdTimer -= dt;
        if (this.qdTimer <= 0) {
          this.qdLocked = false;
          this.qdRule = Math.floor(Math.random() * 4);
          this.qdTimer = 4.0;
          window.SFX.busHorn();
        }
      }

      // Per-player updates + AI bots
      for (const pl of this.players) {
        if (pl.isBot) {
          pl.botTimer -= dt;
          if (pl.botTimer <= 0) {
            pl.botTimer = 0.38 + Math.random() * 0.45;
            this.runBotStep(pl);
          }
        }

        if (this.selectedMini === 'climbSprint') {
          pl.climbVel = Math.max(-14, pl.climbVel - 22 * dt);
          pl.climbY = Math.max(0, pl.climbY + pl.climbVel * dt);
          if (pl.climbY >= 100) this.declareWinner(pl.id);
        } else if (this.selectedMini === 'busDash') {
          pl.progress += 14 * dt;
          pl.spawnT -= dt;
          if (pl.spawnT <= 0) {
            pl.spawnT = 0.75;
            pl.obstacles.push({
              lane: Math.floor(Math.random() * 3),
              y: 0,
              good: Math.random() < 0.42,
            });
          }
          for (let i = pl.obstacles.length - 1; i >= 0; i--) {
            const ob = pl.obstacles[i];
            ob.y += 1.05 * dt;
            if (ob.y > 0.72 && ob.y < 0.88 && ob.lane === pl.busLane) {
              if (ob.good) {
                pl.progress += 12;
                window.SFX.splash();
              } else {
                pl.progress = Math.max(0, pl.progress - 10);
                window.SFX.bonk();
              }
              pl.obstacles.splice(i, 1);
            } else if (ob.y > 1.05) {
              pl.obstacles.splice(i, 1);
            }
          }
          if (pl.progress >= 100) this.declareWinner(pl.id);
        } else if (this.selectedMini === 'sumoPot' && pl.sumoAlive) {
          pl.sumoVx += pl.joyDx * 360 * dt;
          pl.sumoVy += pl.joyDy * 360 * dt;
          pl.sumoVx *= 0.94;
          pl.sumoVy *= 0.94;
          pl.sumoX += pl.sumoVx * dt;
          pl.sumoY += pl.sumoVy * dt;
          if (Math.hypot(pl.sumoX, pl.sumoY) > 106) {
            pl.sumoAlive = false;
            window.SFX.fall();
            const alive = this.players.filter((p) => p.sumoAlive);
            if (alive.length === 1) this.declareWinner(alive[0].id);
          }
        }
      }

      // Sumo Pot collisions
      if (this.selectedMini === 'sumoPot') {
        for (let i = 0; i < this.players.length; i++) {
          for (let j = i + 1; j < this.players.length; j++) {
            const a = this.players[i];
            const b = this.players[j];
            if (!a.sumoAlive || !b.sumoAlive) continue;
            const dx = b.sumoX - a.sumoX;
            const dy = b.sumoY - a.sumoY;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 36) {
              const nx = dx / d;
              const ny = dy / d;
              const ov = 36 - d;
              a.sumoX -= nx * ov * 0.5;
              a.sumoY -= ny * ov * 0.5;
              b.sumoX += nx * ov * 0.5;
              b.sumoY += ny * ov * 0.5;
              a.sumoVx -= nx * 160;
              a.sumoVy -= ny * 160;
              b.sumoVx += nx * 160;
              b.sumoVy += ny * 160;
              window.SFX.clank(1.0);
            }
          }
        }
      }
    }

    runBotStep(pl) {
      if (this.selectedMini === 'climbSprint') {
        pl.climbVel = Math.min(25, pl.climbVel + 12);
        pl.hammerPhase += 1.4;
      } else if (this.selectedMini === 'busDash') {
        const threat = pl.obstacles.find((o) => !o.good && o.lane === pl.busLane && o.y > 0.35);
        if (threat) pl.busLane = (pl.busLane + 1) % 3;
      } else if (this.selectedMini === 'waterBlitz') {
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 4; j++) {
            if (i === j || pl.tubes[i].sealed || pl.tubes[j].sealed) continue;
            if (pl.tubes[i].layers.length > 0 && pl.tubes[j].layers.length < 3) {
              const col = pl.tubes[i].layers[pl.tubes[i].layers.length - 1];
              if (pl.tubes[j].layers.length === 0 || pl.tubes[j].layers[pl.tubes[j].layers.length - 1] === col) {
                pl.selTube = i;
                this.tapMiniTube(pl, j);
                return;
              }
            }
          }
        }
      } else if (this.selectedMini === 'screwPanic') {
        const match = pl.bolts.find((b) => b.color === this.targetBoltColor);
        if (match) {
          pl.score++;
          pl.bolts = this.makeBolts();
          if (pl.score >= 10) this.declareWinner(pl.id);
        }
      } else if (this.selectedMini === 'sumoPot' && pl.sumoAlive) {
        const target = this.players.find((o) => o.id !== pl.id && o.sumoAlive);
        if (target) {
          const dx = target.sumoX - pl.sumoX;
          const dy = target.sumoY - pl.sumoY;
          const d = Math.hypot(dx, dy) || 1;
          pl.sumoVx += (dx / d) * 140;
          pl.sumoVy += (dy / d) * 140;
        }
      } else if (this.selectedMini === 'quickdraw' && !this.qdLocked) {
        if (Math.random() < 0.72) {
          pl.score += 2;
          this.qdLocked = true;
          this.qdTimer = 1.0;
          if (pl.score >= 8) this.declareWinner(pl.id);
        }
      }
    }

    draw() {
      const ctx = this.ctx;
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      ctx.fillStyle = '#080c17';
      ctx.fillRect(0, 0, w, h);

      if (this.state === 'lobby') return;

      const zones = this.getZones();

      // Draw each player's zone
      zones.forEach((z, idx) => {
        const pl = this.players[idx];
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = pl.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(z.x, z.y, z.w, z.h, 14);
        ctx.fill();
        ctx.stroke();

        // Player Tag
        ctx.fillStyle = pl.color;
        ctx.font = '800 12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${pl.name}${pl.isBot ? ' (BOT)' : ''}`, z.x + 10, z.y + 18);

        if (this.selectedMini === 'climbSprint') {
          const barX = z.x + z.w * 0.5;
          const topY = z.y + 32;
          const botY = z.y + z.h - 24;
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(barX, topY);
          ctx.lineTo(barX, botY);
          ctx.stroke();
          const py = botY - (pl.climbY / 100) * (botY - topY);
          ctx.fillStyle = pl.color;
          ctx.beginPath();
          ctx.arc(barX, py, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(barX, py);
          ctx.lineTo(barX + Math.cos(pl.hammerPhase) * 26, py + Math.sin(pl.hammerPhase) * 26);
          ctx.stroke();
          ctx.fillStyle = '#fbbf24';
          ctx.textAlign = 'right';
          ctx.fillText(`${Math.floor(pl.climbY)}%`, z.x + z.w - 10, z.y + 18);
        } else if (this.selectedMini === 'busDash') {
          const laneW = (z.w - 24) / 3;
          for (let l = 0; l < 3; l++) {
            ctx.strokeStyle = 'rgba(148,163,184,0.18)';
            ctx.strokeRect(z.x + 12 + l * laneW, z.y + 28, laneW, z.h - 40);
          }
          for (const ob of pl.obstacles) {
            const ox = z.x + 12 + ob.lane * laneW + laneW * 0.5;
            const oy = z.y + 28 + ob.y * (z.h - 44);
            ctx.fillStyle = ob.good ? '#fbbf24' : '#ef4444';
            ctx.beginPath();
            ctx.arc(ox, oy, 10, 0, Math.PI * 2);
            ctx.fill();
          }
          const bx = z.x + 12 + pl.busLane * laneW + laneW * 0.5 - 16;
          const by = z.y + z.h - 46;
          ctx.fillStyle = pl.color;
          ctx.beginPath();
          ctx.roundRect(bx, by, 32, 26, 6);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'right';
          ctx.fillText(`${Math.floor(pl.progress)}%`, z.x + z.w - 10, z.y + 18);
        } else if (this.selectedMini === 'waterBlitz') {
          const tw = Math.min(34, (z.w - 30) / 4 - 6);
          const startX = z.x + (z.w - (4 * tw + 24)) * 0.5;
          const ty = z.y + 34;
          const th = Math.min(110, z.h - 48);
          const lh = (th - 8) / 3;
          pl.tubes.forEach((t, ti) => {
            const tx = startX + ti * (tw + 8);
            const lift = pl.selTube === ti ? -8 : 0;
            t.layers.forEach((c, li) => {
              ctx.fillStyle = c;
              ctx.fillRect(tx + 2, ty + lift + th - 4 - (li + 1) * lh, tw - 4, lh);
            });
            ctx.strokeStyle = t.sealed ? '#fbbf24' : pl.selTube === ti ? '#fff' : '#64748b';
            ctx.lineWidth = 2;
            ctx.strokeRect(tx, ty + lift, tw, th);
          });
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'right';
          ctx.fillText(`${pl.score}/2`, z.x + z.w - 10, z.y + 18);
        } else if (this.selectedMini === 'screwPanic') {
          for (const b of pl.bolts) {
            const bx = z.x + b.rx * z.w;
            const by = z.y + b.ry * z.h;
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(bx, by, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = b.color === '#ef4444' ? '#000' : '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'right';
          ctx.fillText(`${pl.score}/10`, z.x + z.w - 10, z.y + 18);
        } else if (this.selectedMini === 'quickdraw') {
          const labels = ['BUS', 'WATER', 'SCREW', 'BONK'];
          const bw = (z.w - 28) / 4;
          for (let i = 0; i < 4; i++) {
            const bx = z.x + 8 + i * (bw + 4);
            const by = z.y + z.h * 0.4;
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            ctx.beginPath();
            ctx.roundRect(bx, by, bw, z.h * 0.45, 10);
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.font = '800 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(labels[i], bx + bw * 0.5, by + z.h * 0.25);
          }
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'right';
          ctx.fillText(`${pl.score}/8`, z.x + z.w - 10, z.y + 18);
        }
      });

      // Center banners for shared/target modes
      if (this.selectedMini === 'screwPanic') {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(w * 0.5 - 70, 56, 140, 32, 16);
        ctx.fill();
        ctx.fillStyle = this.targetBoltColor;
        ctx.beginPath();
        ctx.arc(w * 0.5 - 42, 72, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '800 12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('TAP THIS!', w * 0.5 - 24, 76);
      } else if (this.selectedMini === 'quickdraw') {
        const prompts = ['TAP BUS!', 'TAP WATER!', 'TAP SCREW!', 'TAP BONK!'];
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(w * 0.5 - 80, 56, 160, 32, 16);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.font = '900 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.qdLocked ? 'NICE!' : prompts[this.qdRule], w * 0.5, 76);
      } else if (this.selectedMini === 'sumoPot') {
        // Draw shared central ring on top!
        const cx = w * 0.5;
        const cy = h * 0.52;
        ctx.fillStyle = 'rgba(15,23,42,0.92)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 114, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (const pl of this.players) {
          if (!pl.sumoAlive) continue;
          ctx.fillStyle = pl.color;
          ctx.beginPath();
          ctx.arc(cx + pl.sumoX, cy + pl.sumoY, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.font = '800 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(pl.name, cx + pl.sumoX, cy + pl.sumoY + 4);
        }
      }
    }
  }

  window.PartyGame = PartyGame;
})();
