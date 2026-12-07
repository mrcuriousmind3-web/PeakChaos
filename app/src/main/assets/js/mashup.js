// 3-in-1 Unified Game: Bus Driving + Screw Unpinning + Water Color Sort
(function () {
  const PALETTE = {
    red: { fill: '#ef4444', light: '#fca5a5', name: 'RED' },
    cyan: { fill: '#22d3ee', light: '#a5f3fc', name: 'CYAN' },
    amber: { fill: '#f59e0b', light: '#fde68a', name: 'GOLD' },
    lime: { fill: '#84cc16', light: '#d9f99d', name: 'LIME' },
    pink: { fill: '#ec4899', light: '#f9a8d4', name: 'PINK' },
    violet: { fill: '#a855f7', light: '#d8b4fe', name: 'VIOLET' },
  };
  const COLOR_KEYS = Object.keys(PALETTE);

  class MashupGame {
    constructor(canvas, overlayEl, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.overlay = overlayEl;
      this.cb = callbacks;
      this.level = this.cb.getSavedLevel ? this.cb.getSavedLevel() : 1;
      this.setupLevel(this.level);
    }

    setupLevel(lvl) {
      this.level = lvl;
      const numColors = Math.min(6, 3 + Math.floor((lvl - 1) / 2));
      this.colors = COLOR_KEYS.slice(0, numColors);
      this.won = false;
      this.time = 0;
      this.hintMsg = 'Unscrew plates, sort water tubes & drive matching buses!';
      this.hintTimer = 4.0;

      // --- 1. BUSES ---
      // Create 1 bus per color; first half open, rest behind gate until 1 plate drops
      this.buses = this.colors.map((col, idx) => ({
        id: idx,
        color: col,
        state: 'waiting', // waiting -> driving -> docked -> launched
        dockSlot: -1,
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        wheelRot: 0,
        gated: idx >= Math.ceil(numColors / 2),
      }));
      this.docks = [null, null, null]; // 3 boarding bays

      // --- 2. SCREW PLATES ---
      // Build 2-3 overlapping acrylic plates with colored screws
      const plateCount = Math.min(4, 2 + Math.floor(lvl / 3));
      this.plates = [];
      this.screws = [];
      this.buffer = []; // up to 5 spare screws
      this.maxBuffer = 5;
      let screwId = 0;
      for (let p = 0; p < plateCount; p++) {
        const wNorm = 0.44 - (p % 2) * 0.04;
        const hNorm = 0.36;
        const cxNorm = 0.28 + (p % 2) * 0.44 + (Math.random() - 0.5) * 0.06;
        const cyNorm = 0.34 + Math.floor(p / 2) * 0.32;
        const plate = {
          id: p,
          cxNorm, cyNorm, wNorm, hNorm,
          color: this.colors[p % numColors],
          dropped: false,
          dropY: 0,
          dropVy: 0,
          rot: 0,
          rotV: (Math.random() - 0.5) * 3,
        };
        this.plates.push(plate);

        const sPerPlate = 2 + (lvl > 2 ? 1 : 0);
        for (let s = 0; s < sPerPlate; s++) {
          const ox = ((s % 2 === 0 ? -1 : 1) * 0.28 + (s === 2 ? 0.28 : 0)) * wNorm;
          const oy = (s < 2 ? -0.22 : 0.24) * hNorm;
          const col = this.colors[(p + s) % numColors];
          this.screws.push({
            id: screwId++,
            plateId: p,
            color: col,
            xNorm: cxNorm + ox,
            yNorm: cyNorm + oy,
            removed: false,
            popAnim: 0,
          });
        }
      }

      // --- 3. WATER TUBES ---
      // Guaranteed solvable: 4 units per color + 2 empty tubes
      const pool = [];
      for (const col of this.colors) {
        for (let k = 0; k < 4; k++) pool.push(col);
      }
      // Fisher-Yates shuffle avoiding already-solved initial tubes
      for (let attempt = 0; attempt < 15; attempt++) {
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        let allMixed = true;
        for (let t = 0; t < numColors; t++) {
          const slice = pool.slice(t * 4, t * 4 + 4);
          if (slice.every((c) => c === slice[0])) {
            allMixed = false;
            break;
          }
        }
        if (allMixed) break;
      }

      this.tubes = [];
      for (let t = 0; t < numColors; t++) {
        this.tubes.push({
          id: t,
          layers: pool.slice(t * 4, t * 4 + 4),
          sealed: false,
          locked: t === numColors - 1 && this.plates.length >= 2, // last tube unlocks on first plate drop
        });
      }
      // 2 empty helper tubes
      this.tubes.push({ id: numColors, layers: [], sealed: false, locked: false });
      this.tubes.push({ id: numColors + 1, layers: [], sealed: false, locked: false });

      this.selectedTube = -1;
      this.waterUndo = [];
      this.pourAnims = [];
      this.fuelReady = {}; // color -> true once water tube sealed
      this.renderBar();
      this.updateHud();
    }

    renderBar() {
      this.overlay.innerHTML = `
        <div class="mashup-bar">
          <button id="m-undo">&#8630; Undo Water</button>
          <button id="m-slot">+1 Screw Slot</button>
          <button id="m-auto">&#128652; Auto-Park</button>
        </div>
      `;
      this.overlay.querySelector('#m-undo').onclick = () => {
        if (this.waterUndo.length === 0) return;
        const snap = this.waterUndo.pop();
        this.tubes = snap.map((t) => ({ ...t, layers: [...t.layers] }));
        this.selectedTube = -1;
        window.SFX.tick();
      };
      this.overlay.querySelector('#m-slot').onclick = () => {
        if (this.maxBuffer < 7) {
          this.maxBuffer++;
          window.SFX.screwPop();
          window.Haptics.tap();
        }
      };
      this.overlay.querySelector('#m-auto').onclick = () => {
        const bus = this.buses.find((b) => b.state === 'waiting' && !b.gated);
        if (bus) this.tryDriveBus(bus);
      };
    }

    updateHud() {
      const done = this.buses.filter((b) => b.state === 'launched').length;
      this.cb.setHud(`MASHUP LVL ${this.level}`, `Buses ${done}/${this.buses.length}`);
    }

    attachInput() {
      this._onTap = (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const t = e.changedTouches ? e.changedTouches[0] : e;
        const x = t.clientX - rect.left;
        const y = t.clientY - rect.top;
        this.handleClick(x, y);
      };
      this.canvas.addEventListener('touchstart', this._onTap, { passive: false });
      this.canvas.addEventListener('mousedown', this._onTap);
    }

    detachInput() {
      this.canvas.removeEventListener('touchstart', this._onTap);
      this.canvas.removeEventListener('mousedown', this._onTap);
    }

    getLayout() {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      const topY = 66;
      const busZone = { x: 10, y: topY, w: w - 20, h: h * 0.23 };
      const screwZone = { x: 10, y: busZone.y + busZone.h + 8, w: w - 20, h: h * 0.30 };
      const waterZone = { x: 10, y: screwZone.y + screwZone.h + 8, w: w - 20, h: h * 0.30 };
      return { w, h, busZone, screwZone, waterZone };
    }

    handleClick(x, y) {
      if (this.won) return;
      const { busZone, screwZone, waterZone } = this.getLayout();

      // 1. Check Buses in Zone 1
      if (y >= busZone.y && y <= busZone.y + busZone.h) {
        const waiting = this.buses.filter((b) => b.state === 'waiting');
        const cols = waiting.length;
        const bw = Math.min(72, (busZone.w - 24) / Math.max(1, cols) - 6);
        waiting.forEach((bus, i) => {
          const bx = busZone.x + 12 + i * (bw + 8);
          const by = busZone.y + 18;
          if (x >= bx && x <= bx + bw && y >= by && y <= by + 44) {
            this.tryDriveBus(bus);
          }
        });
        return;
      }

      // 2. Check Screws in Zone 2
      if (y >= screwZone.y && y <= screwZone.y + screwZone.h) {
        // Reverse order so top screws get hit first
        for (let i = this.screws.length - 1; i >= 0; i--) {
          const sc = this.screws[i];
          if (sc.removed) continue;
          const sx = screwZone.x + sc.xNorm * screwZone.w;
          const sy = screwZone.y + sc.yNorm * (screwZone.h - 36);
          if (Math.hypot(x - sx, y - sy) <= 22) {
            this.tryUnscrew(sc);
            return;
          }
        }
        return;
      }

      // 3. Check Water Tubes in Zone 3
      if (y >= waterZone.y && y <= waterZone.y + waterZone.h) {
        const n = this.tubes.length;
        const tw = Math.min(44, (waterZone.w - 20) / n - 8);
        const totalW = n * tw + (n - 1) * 10;
        const startX = waterZone.x + (waterZone.w - totalW) * 0.5;
        const ty = waterZone.y + 24;
        const th = Math.min(130, waterZone.h - 36);

        for (let i = 0; i < n; i++) {
          const tx = startX + i * (tw + 10);
          if (x >= tx - 4 && x <= tx + tw + 4 && y >= ty - 12 && y <= ty + th + 10) {
            this.tryTapTube(i);
            return;
          }
        }
      }
    }

    tryDriveBus(bus) {
      if (bus.gated) {
        this.hintMsg = 'Drop a Screw Plate first to open the Road Gate!';
        this.hintTimer = 2.4;
        window.SFX.bonk();
        return;
      }
      const freeSlot = this.docks.findIndex((d) => d === null);
      if (freeSlot === -1) {
        this.hintMsg = 'Boarding bays full! Sort a matching water tube to launch a bus!';
        this.hintTimer = 2.4;
        window.SFX.bonk();
        return;
      }
      bus.state = 'driving';
      bus.dockSlot = freeSlot;
      this.docks[freeSlot] = bus;
      window.SFX.busHorn();
      window.Haptics.tap();
      this.absorbMatchingBufferScrews(bus.color);
      this.checkDispatchReady(bus);
    }

    isScrewBlocked(sc) {
      // Check if any higher-id non-dropped plate covers this screw
      for (const p of this.plates) {
        if (p.dropped || p.id <= sc.plateId) continue;
        if (
          Math.abs(sc.xNorm - p.cxNorm) < p.wNorm * 0.52 &&
          Math.abs(sc.yNorm - p.cyNorm) < p.hNorm * 0.52
        ) {
          return true;
        }
      }
      return false;
    }

    tryUnscrew(sc) {
      if (this.isScrewBlocked(sc)) {
        this.hintMsg = 'That screw is under another plate — unscrew the top plate first!';
        this.hintTimer = 2.0;
        window.SFX.bonk();
        return;
      }
      const matchingDockedBus = this.docks.find((b) => b && b.color === sc.color);
      if (!matchingDockedBus && this.buffer.length >= this.maxBuffer) {
        this.hintMsg = 'Buffer full! Park a matching Bus or tap +1 Screw Slot.';
        this.hintTimer = 2.2;
        window.SFX.bonk();
        return;
      }

      sc.removed = true;
      window.SFX.screwPop();
      window.Haptics.tap();

      if (!matchingDockedBus) {
        this.buffer.push(sc.color);
      }

      // Check if plate now has 0 remaining screws
      const plate = this.plates.find((p) => p.id === sc.plateId);
      const rem = this.screws.filter((s) => s.plateId === plate.id && !s.removed).length;
      if (rem === 0 && !plate.dropped) {
        plate.dropped = true;
        window.SFX.clank(1.2);
        window.Haptics.heavy();
        // Unlock gated buses and locked water tubes!
        this.buses.forEach((b) => { b.gated = false; });
        this.tubes.forEach((t) => { t.locked = false; });
        this.hintMsg = 'Plate dropped! Gate & locked tube unlocked!';
        this.hintTimer = 2.2;
      }
    }

    absorbMatchingBufferScrews(color) {
      this.buffer = this.buffer.filter((c) => c !== color);
    }

    tryTapTube(idx) {
      const tube = this.tubes[idx];
      if (tube.locked) {
        this.hintMsg = 'Tube locked! Unscrew a plate in the middle board first.';
        this.hintTimer = 2.2;
        window.SFX.bonk();
        return;
      }
      if (tube.sealed) return;

      if (this.selectedTube === -1) {
        if (tube.layers.length === 0) return;
        this.selectedTube = idx;
        window.SFX.tick();
        return;
      }

      if (this.selectedTube === idx) {
        this.selectedTube = -1;
        return;
      }

      const src = this.tubes[this.selectedTube];
      const dst = tube;
      this.selectedTube = -1;

      if (src.layers.length === 0 || dst.layers.length >= 4) {
        window.SFX.bonk();
        return;
      }
      const topColor = src.layers[src.layers.length - 1];
      const dstTop = dst.layers.length ? dst.layers[dst.layers.length - 1] : null;
      if (dstTop && dstTop !== topColor) {
        window.SFX.bonk();
        return;
      }

      // Save undo snapshot
      this.waterUndo.push(this.tubes.map((t) => ({ ...t, layers: [...t.layers] })));
      if (this.waterUndo.length > 15) this.waterUndo.shift();

      // Pour contiguous matching top layers
      let poured = 0;
      while (
        src.layers.length > 0 &&
        dst.layers.length < 4 &&
        src.layers[src.layers.length - 1] === topColor
      ) {
        dst.layers.push(src.layers.pop());
        poured++;
      }

      if (poured > 0) {
        window.SFX.splash();
        window.Haptics.tap();
        this.pourAnims.push({ from: src.id, to: dst.id, color: topColor, t: 0.28 });

        if (dst.layers.length === 4 && dst.layers.every((c) => c === topColor)) {
          dst.sealed = true;
          this.fuelReady[topColor] = true;
          window.SFX.victory();
          window.Haptics.success();
          this.absorbMatchingBufferScrews(topColor);
          const parked = this.docks.find((b) => b && b.color === topColor);
          if (parked) {
            this.checkDispatchReady(parked);
          } else {
            this.hintMsg = `${PALETTE[topColor].name} fuel ready! Tap the ${PALETTE[topColor].name} bus to drive & launch!`;
            this.hintTimer = 2.6;
          }
        }
      }
    }

    checkDispatchReady(bus) {
      if (this.fuelReady[bus.color] && (bus.state === 'docked' || bus.state === 'driving')) {
        bus.state = 'launching';
        this.docks[bus.dockSlot] = null;
        window.SFX.busHorn();
        window.Haptics.success();
      }
    }

    reset() {
      this.setupLevel(this.level);
    }

    update(dt) {
      dt = Math.min(dt, 0.033);
      this.time += dt;
      if (this.hintTimer > 0) this.hintTimer -= dt;

      // Animate dropped plates
      for (const p of this.plates) {
        if (p.dropped && p.dropY < 320) {
          p.dropVy += 900 * dt;
          p.dropY += p.dropVy * dt;
          p.rot += p.rotV * dt;
        }
      }

      // Animate pour arcs
      for (let i = this.pourAnims.length - 1; i >= 0; i--) {
        this.pourAnims[i].t -= dt;
        if (this.pourAnims[i].t <= 0) this.pourAnims.splice(i, 1);
      }

      // Animate buses
      const { busZone } = this.getLayout();
      for (const bus of this.buses) {
        if (bus.state === 'driving') {
          bus.wheelRot += 12 * dt;
          bus.driveProg = (bus.driveProg || 0) + dt * 2.2;
          if (bus.driveProg >= 1) {
            bus.state = 'docked';
            this.checkDispatchReady(bus);
          }
        } else if (bus.state === 'launching') {
          bus.wheelRot += 18 * dt;
          bus.launchX = (bus.launchX || 0) + (busZone.w * 0.9) * dt;
          if (bus.launchX > busZone.w + 80) {
            bus.state = 'launched';
            this.updateHud();
            if (this.buses.every((b) => b.state === 'launched') && !this.won) {
              this.won = true;
              window.SFX.victory();
              this.cb.onLevelComplete(this.level + 1);
              this.showWinBanner();
            }
          }
        }
      }
    }

    showWinBanner() {
      this.overlay.innerHTML = `
        <div class="victory-banner">
          <div class="lobby-box">
            <h2>&#128652; CONVOY DISPATCHED!</h2>
            <p style="text-align:center;color:#cbd5e1;font-size:14px;">
              Level ${this.level} cleared! All screws, water tubes, and buses synced.
            </p>
            <button id="m-next" class="primary-btn">Next Level (${this.level + 1})</button>
            <button id="m-hub" class="ghost-btn">Back to Hub</button>
          </div>
        </div>
      `;
      this.overlay.querySelector('#m-next').onclick = () => this.setupLevel(this.level + 1);
      this.overlay.querySelector('#m-hub').onclick = () => this.cb.goHub();
    }

    drawBus(ctx, x, y, w, h, color, wheelRot, gated, fueled) {
      const col = PALETTE[color];
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = col.fill;
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, 8);
      ctx.fill();
      ctx.strokeStyle = fueled ? '#ffffff' : 'rgba(15,23,42,0.7)';
      ctx.lineWidth = fueled ? 2.5 : 1.5;
      ctx.stroke();

      // Windows
      ctx.fillStyle = '#0f172a';
      const winCount = 3;
      const ww = (w - 14) / winCount;
      for (let i = 0; i < winCount; i++) {
        ctx.fillRect(5 + i * ww, 5, ww - 3, h * 0.38);
      }

      // Wheels
      ctx.fillStyle = '#020617';
      [w * 0.25, w * 0.75].forEach((wx) => {
        ctx.beginPath();
        ctx.arc(wx, h, 6, 0, Math.PI * 2);
        ctx.fill();
      });

      if (gated) {
        ctx.fillStyle = 'rgba(2,6,23,0.72)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GATE', w * 0.5, h * 0.65);
      }
      ctx.restore();
    }

    draw() {
      const ctx = this.ctx;
      const { w, h, busZone, screwZone, waterZone } = this.getLayout();

      ctx.fillStyle = '#090e1c';
      ctx.fillRect(0, 0, w, h);

      // Helper to draw zone card
      const drawCard = (z, title, accent) => {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(z.x, z.y, z.w, z.h, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.font = '800 10px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(title, z.x + 12, z.y + 14);
      };

      // === ZONE 1: BUS HIGHWAY & DOCKS ===
      drawCard(busZone, '1. BUS TRAFFIC & BOARDING DOCKS', '#f59e0b');
      const waiting = this.buses.filter((b) => b.state === 'waiting');
      const bw = Math.min(72, (busZone.w - 24) / Math.max(1, this.buses.length) - 6);
      waiting.forEach((bus, i) => {
        this.drawBus(
          ctx,
          busZone.x + 12 + i * (bw + 8),
          busZone.y + 22,
          bw,
          34,
          bus.color,
          bus.wheelRot,
          bus.gated,
          !!this.fuelReady[bus.color]
        );
      });

      // 3 Boarding Bays
      const bayW = Math.min(86, (busZone.w - 40) / 3);
      const bayY = busZone.y + busZone.h - 46;
      for (let s = 0; s < 3; s++) {
        const bx = busZone.x + 14 + s * (bayW + 10);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(bx, bayY, bayW, 36);
        ctx.setLineDash([]);
        const b = this.docks[s];
        if (b && (b.state === 'docked' || b.state === 'driving')) {
          this.drawBus(ctx, bx + 6, bayY + 2, bayW - 12, 32, b.color, b.wheelRot, false, !!this.fuelReady[b.color]);
        }
      }
      // Launching buses
      for (const b of this.buses) {
        if (b.state === 'launching') {
          const bx = busZone.x + 14 + b.dockSlot * (bayW + 10) + (b.launchX || 0);
          this.drawBus(ctx, bx + 6, bayY + 2, bayW - 12, 32, b.color, b.wheelRot, false, true);
        }
      }

      // === ZONE 2: SCREW PLATES ===
      drawCard(screwZone, '2. SCREW UNPINNING BOARD', '#ec4899');
      const boardH = screwZone.h - 36;
      for (const p of this.plates) {
        if (p.dropY > 300) continue;
        ctx.save();
        ctx.translate(
          screwZone.x + p.cxNorm * screwZone.w,
          screwZone.y + p.cyNorm * boardH + p.dropY
        );
        ctx.rotate(p.rot);
        const pw = p.wNorm * screwZone.w;
        const ph = p.hNorm * boardH;
        ctx.fillStyle = PALETTE[p.color].fill;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, 10);
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = PALETTE[p.color].light;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      for (const sc of this.screws) {
        if (sc.removed) continue;
        const sx = screwZone.x + sc.xNorm * screwZone.w;
        const sy = screwZone.y + sc.yNorm * boardH;
        const blocked = this.isScrewBlocked(sc);
        ctx.fillStyle = PALETTE[sc.color].fill;
        ctx.globalAlpha = blocked ? 0.4 : 1;
        ctx.beginPath();
        ctx.arc(sx, sy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - 5, sy);
        ctx.lineTo(sx + 5, sy);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Screw Buffer Slots at bottom of Zone 2
      const slotY = screwZone.y + screwZone.h - 20;
      for (let i = 0; i < this.maxBuffer; i++) {
        const sx = screwZone.x + 28 + i * 34;
        ctx.fillStyle = '#020617';
        ctx.strokeStyle = 'rgba(148,163,184,0.4)';
        ctx.beginPath();
        ctx.arc(sx, slotY, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (this.buffer[i]) {
          ctx.fillStyle = PALETTE[this.buffer[i]].fill;
          ctx.beginPath();
          ctx.arc(sx, slotY, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // === ZONE 3: WATER COLOR SORT TUBES ===
      drawCard(waterZone, '3. WATER COLOR SORT TUBES (FILL 4 SAME COLOR TO FUEL BUS)', '#22d3ee');
      const n = this.tubes.length;
      const tw = Math.min(44, (waterZone.w - 20) / n - 8);
      const totalW = n * tw + (n - 1) * 10;
      const startX = waterZone.x + (waterZone.w - totalW) * 0.5;
      const ty = waterZone.y + 28;
      const th = Math.min(126, waterZone.h - 40);
      const layerH = (th - 10) / 4;

      const tubeCenters = [];
      for (let i = 0; i < n; i++) {
        const tube = this.tubes[i];
        const lift = this.selectedTube === i ? -10 : 0;
        const tx = startX + i * (tw + 10);
        const curY = ty + lift;
        tubeCenters.push({ x: tx + tw * 0.5, y: curY });

        // Draw liquid layers from bottom up
        for (let l = 0; l < tube.layers.length; l++) {
          const col = PALETTE[tube.layers[l]];
          const ly = curY + th - 6 - (l + 1) * layerH;
          ctx.fillStyle = col.fill;
          ctx.fillRect(tx + 3, ly, tw - 6, layerH + 0.5);
          // Meniscus highlight on top layer
          if (l === tube.layers.length - 1) {
            ctx.fillStyle = col.light;
            ctx.fillRect(tx + 3, ly, tw - 6, 3);
          }
        }

        // Glass outline
        ctx.strokeStyle = tube.sealed
          ? '#fbbf24'
          : this.selectedTube === i
          ? '#22d3ee'
          : 'rgba(226,232,240,0.55)';
        ctx.lineWidth = this.selectedTube === i || tube.sealed ? 3 : 2;
        ctx.beginPath();
        ctx.roundRect(tx, curY, tw, th, [4, 4, tw * 0.4, tw * 0.4]);
        ctx.stroke();

        if (tube.locked) {
          ctx.fillStyle = 'rgba(2,6,23,0.78)';
          ctx.beginPath();
          ctx.roundRect(tx, curY, tw, th, 8);
          ctx.fill();
          ctx.fillStyle = '#fca5a5';
          ctx.font = '800 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('LOCK', tx + tw * 0.5, curY + th * 0.54);
        } else if (tube.sealed) {
          ctx.fillStyle = '#fbbf24';
          ctx.font = '800 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('FUEL!', tx + tw * 0.5, curY - 4);
        }
      }

      // Pour arcs
      for (const pa of this.pourAnims) {
        const a = tubeCenters[pa.from];
        const b = tubeCenters[pa.to];
        if (a && b) {
          ctx.strokeStyle = PALETTE[pa.color].fill;
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo((a.x + b.x) * 0.5, Math.min(a.y, b.y) - 34, b.x, b.y + 10);
          ctx.stroke();
        }
      }

      // Helper Hint Banner
      if (this.hintTimer > 0) {
        ctx.fillStyle = 'rgba(15,23,42,0.92)';
        ctx.beginPath();
        ctx.roundRect(14, h - 78, w - 28, 26, 13);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.hintMsg, w * 0.5, h - 61);
      }
    }
  }

  window.MashupGame = MashupGame;
})();
