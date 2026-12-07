// Main Game: The Cauldron Climb (Getting Over It Alternative)
(function () {
  const METER_PX = 40;
  const SUMMIT_Y = -4800; // 120m
  const POT_R = 22;
  const HAMMER_R = 11;
  const HAMMER_MIN = 30;
  const HAMMER_MAX = 104;

  const QUIPS = [
    'Gravity stays undefeated.',
    'Check those screws before swinging!',
    'That bus did not slow your fall.',
    'Slippery neon tube got you!',
    'Patience is a sledgehammer.',
    'One bad hook, 20 meters gone.',
  ];

  // Oriented box / rounded-rect platform helper
  function buildWorld() {
    const plats = [];
    const add = (x, y, w, h, angleDeg = 0, kind = 'metal', extra = {}) => {
      plats.push({
        x, y, w, h,
        angle: (angleDeg * Math.PI) / 180,
        kind,
        friction: kind === 'tube' ? 0.35 : kind === 'ice' ? 0.25 : 0.92,
        baseAngle: (angleDeg * Math.PI) / 180,
        ...extra,
      });
    };

    // Ground & Side Boundary Walls
    add(0, 110, 960, 180, 0, 'rock');
    add(-470, -2500, 60, 5600, 0, 'wall');
    add(470, -2500, 60, 5600, 0, 'wall');

    // === BIOME 1: SCRAPYARD & BUS DEPOT (0m - 25m / y: 0 to -1000) ===
    add(-160, -45, 160, 44, -8, 'bus', { color: '#f59e0b', label: 'BUS 01' });
    add(140, -135, 170, 46, 6, 'bus', { color: '#22d3ee', label: 'BUS 02' });
    add(-240, -245, 150, 36, 0, 'crate');
    add(-40, -340, 145, 44, -12, 'bus', { color: '#ec4899', label: 'BUS 03' });
    add(195, -450, 160, 36, 10, 'crate');
    add(-110, -560, 190, 46, -6, 'bus', { color: '#84cc16', label: 'EXPRESS' });
    add(-310, -680, 130, 34, 14, 'metal');
    add(90, -780, 180, 42, -9, 'bus', { color: '#f59e0b', label: 'CITY' });
    add(-140, -910, 150, 34, 8, 'crate');

    // === BIOME 2: SCREW & PLANK SCAFFOLDING (25m - 52m / y: -1000 to -2080) ===
    add(170, -1040, 175, 24, -5, 'screw', { sway: 0.14, speed: 1.4 });
    add(-120, -1170, 185, 24, 6, 'screw', { sway: 0.16, speed: 1.7 });
    add(200, -1310, 145, 24, -12, 'screw');
    add(-20, -1435, 160, 24, 0, 'screw', { sway: 0.18, speed: 1.9 });
    add(-250, -1570, 155, 26, 11, 'metal');
    add(40, -1700, 175, 24, -14, 'screw', { sway: 0.15, speed: 2.1 });
    add(260, -1830, 135, 26, 7, 'screw');
    add(-70, -1965, 180, 24, -8, 'screw', { sway: 0.12, speed: 1.6 });

    // === BIOME 3: NEON WATER TUBE LAB (52m - 82m / y: -2080 to -3280) ===
    add(-240, -2100, 190, 32, -16, 'tube', { color: '#22d3ee' });
    add(140, -2230, 190, 32, 18, 'tube', { color: '#ec4899' });
    add(-120, -2380, 155, 32, -10, 'tube', { color: '#84cc16' });
    add(220, -2520, 165, 32, -20, 'tube', { color: '#38bdf8' });
    add(-20, -2675, 140, 28, 0, 'metal'); // Safe rest ledge
    add(-250, -2820, 180, 32, 16, 'tube', { color: '#a855f7' });
    add(90, -2965, 185, 32, -15, 'tube', { color: '#22d3ee' });
    add(-140, -3120, 155, 32, 12, 'tube', { color: '#ec4899' });

    // === BIOME 4: DEVIL'S BUS CHIMNEY (82m - 108m / y: -3280 to -4320) ===
    add(180, -3270, 145, 36, 0, 'bus', { color: '#f59e0b', label: 'APEX' });
    add(-180, -3420, 120, 32, -14, 'metal');
    // Chimney walls
    add(-130, -3780, 38, 420, 0, 'wall');
    add(130, -3780, 38, 420, 0, 'wall');
    add(-35, -3560, 85, 22, 10, 'screw');
    add(45, -3720, 85, 22, -10, 'screw');
    add(-40, -3890, 85, 22, 12, 'metal');
    add(45, -4060, 95, 24, -8, 'tube', { color: '#f43f5e' });
    add(-160, -4200, 140, 36, 6, 'bus', { color: '#22d3ee', label: 'SKYBUS' });

    // === BIOME 5: SUMMIT SPIRE (108m - 120m / y: -4320 to -4850) ===
    add(130, -4340, 130, 26, -12, 'screw');
    add(-80, -4490, 125, 26, 10, 'metal');
    add(110, -4640, 120, 24, -14, 'tube', { color: '#fbbf24' });
    add(0, -4785, 250, 34, 0, 'summit');

    return plats;
  }

  function pointToLocal(px, py, box) {
    const dx = px - box.x;
    const dy = py - box.y;
    const c = Math.cos(-box.angle);
    const s = Math.sin(-box.angle);
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  }

  function localToWorld(lx, ly, box) {
    const c = Math.cos(box.angle);
    const s = Math.sin(box.angle);
    return { x: box.x + lx * c - ly * s, y: box.y + lx * s + ly * c };
  }

  function resolveCircleBox(cx, cy, r, box) {
    const loc = pointToLocal(cx, cy, box);
    const hw = box.w * 0.5;
    const hh = box.h * 0.5;
    const clX = Math.max(-hw, Math.min(hw, loc.x));
    const clY = Math.max(-hh, Math.min(hh, loc.y));
    const dx = loc.x - clX;
    const dy = loc.y - clY;
    const dist2 = dx * dx + dy * dy;
    if (dist2 >= r * r) return null;

    let nxL, nyL, pen;
    if (dist2 > 1e-6) {
      const dist = Math.sqrt(dist2);
      nxL = dx / dist;
      nyL = dy / dist;
      pen = r - dist;
    } else {
      const px = hw - Math.abs(loc.x);
      const py = hh - Math.abs(loc.y);
      if (px < py) {
        nxL = loc.x >= 0 ? 1 : -1;
        nyL = 0;
        pen = px + r;
      } else {
        nxL = 0;
        nyL = loc.y >= 0 ? 1 : -1;
        pen = py + r;
      }
    }
    const c = Math.cos(box.angle);
    const s = Math.sin(box.angle);
    return {
      nx: nxL * c - nyL * s,
      ny: nxL * s + nyL * c,
      pen,
    };
  }

  class ClimbGame {
    constructor(canvas, overlayEl, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.overlay = overlayEl;
      this.cb = callbacks;
      this.platforms = buildWorld();
      this.hazards = [];
      this.particles = [];
      this.confetti = [];
      this.pointer = null;
      this.reset();
    }

    reset() {
      this.px = -20;
      this.py = -20;
      this.vx = 0;
      this.vy = 0;
      this.potTilt = 0;
      this.hammerAngle = -Math.PI * 0.35;
      this.hammerLen = 76;
      this.hx = this.px + Math.cos(this.hammerAngle) * this.hammerLen;
      this.hy = this.py - 14 + Math.sin(this.hammerAngle) * this.hammerLen;
      this.desiredDx = Math.cos(this.hammerAngle) * this.hammerLen;
      this.desiredDy = Math.sin(this.hammerAngle) * this.hammerLen;
      this.camX = 0;
      this.camY = -120;
      this.elapsed = 0;
      this.maxHeight = 0;
      this.peakBeforeFall = 0;
      this.falls = 0;
      this.won = false;
      this.toast = '';
      this.toastTimer = 0;
      this.hazardTimer = 2.5;
      this.hazards = [];
      this.particles = [];
      this.confetti = [];
      this.planted = false;
      this.overlay.innerHTML = '';
      this.cb.setHud('THE CAULDRON CLIMB', '0.0m / 120m');
    }

    attachInput() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const t = e.touches ? e.touches[0] : e;
        return { x: t.clientX - rect.left, y: t.clientY - rect.top };
      };

      this._onDown = (e) => {
        e.preventDefault();
        const p = getPos(e);
        this.pointer = { anchorX: p.x, anchorY: p.y, curX: p.x, curY: p.y };
        this.updateDesiredFromPointer();
      };
      this._onMove = (e) => {
        if (!this.pointer) return;
        e.preventDefault();
        const p = getPos(e);
        this.pointer.curX = p.x;
        this.pointer.curY = p.y;
        this.updateDesiredFromPointer();
      };
      this._onUp = () => {
        this.pointer = null;
      };

      this.canvas.addEventListener('touchstart', this._onDown, { passive: false });
      this.canvas.addEventListener('touchmove', this._onMove, { passive: false });
      this.canvas.addEventListener('touchend', this._onUp);
      this.canvas.addEventListener('touchcancel', this._onUp);
      this.canvas.addEventListener('mousedown', this._onDown);
      window.addEventListener('mousemove', this._onMove);
      window.addEventListener('mouseup', this._onUp);
    }

    detachInput() {
      this.canvas.removeEventListener('touchstart', this._onDown);
      this.canvas.removeEventListener('touchmove', this._onMove);
      this.canvas.removeEventListener('touchend', this._onUp);
      this.canvas.removeEventListener('touchcancel', this._onUp);
      this.canvas.removeEventListener('mousedown', this._onDown);
      window.removeEventListener('mousemove', this._onMove);
      window.removeEventListener('mouseup', this._onUp);
    }

    updateDesiredFromPointer() {
      if (!this.pointer) return;
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      if (window.PeakSettings.control === 'direct') {
        const screenPlayerX = w * 0.5 + (this.px - this.camX);
        const screenPlayerY = h * 0.58 + (this.py - 14 - this.camY);
        const dx = this.pointer.curX - screenPlayerX;
        const dy = this.pointer.curY - screenPlayerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const clamped = Math.max(HAMMER_MIN, Math.min(HAMMER_MAX, dist * 0.9));
          this.desiredDx = (dx / dist) * clamped;
          this.desiredDy = (dy / dist) * clamped;
        }
      } else {
        const dx = this.pointer.curX - this.pointer.anchorX;
        const dy = this.pointer.curY - this.pointer.anchorY;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          const scale = Math.min(HAMMER_MAX, Math.max(HAMMER_MIN, dist * 1.15));
          this.desiredDx = (dx / dist) * scale;
          this.desiredDy = (dy / dist) * scale;
        }
      }
    }

    spawnSparks(x, y, color = '#fbbf24', count = 5) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 140;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 40,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          color,
        });
      }
    }

    showToast(msg) {
      this.toast = msg;
      this.toastTimer = 2.6;
    }

    update(dt) {
      dt = Math.min(dt, 0.033);
      if (!this.won) this.elapsed += dt;
      if (this.toastTimer > 0) this.toastTimer -= dt;

      // Update swaying screw platforms
      for (const p of this.platforms) {
        if (p.sway) {
          p.angle = p.baseAngle + Math.sin(this.elapsed * p.speed) * p.sway;
        }
      }

      // Chaos Mutator: falling screws & mini-buses
      if (window.PeakSettings.chaos && !this.won) {
        this.hazardTimer -= dt;
        if (this.hazardTimer <= 0) {
          this.hazardTimer = 3.2;
          this.hazards.push({
            x: this.px + (Math.random() - 0.5) * 240,
            y: this.py - 440,
            vx: (Math.random() - 0.5) * 60,
            vy: 140,
            rot: 0,
            type: Math.random() < 0.5 ? 'screw' : 'cone',
          });
        }
        for (let i = this.hazards.length - 1; i >= 0; i--) {
          const hz = this.hazards[i];
          hz.vy += 420 * dt;
          hz.x += hz.vx * dt;
          hz.y += hz.vy * dt;
          hz.rot += 5 * dt;
          const d = Math.hypot(hz.x - this.px, hz.y - this.py);
          if (d < POT_R + 12) {
            this.vx += (this.px >= hz.x ? 1 : -1) * 180;
            this.vy -= 90;
            window.SFX.bonk();
            window.Haptics.heavy();
            this.spawnSparks(hz.x, hz.y, '#ef4444', 8);
            this.hazards.splice(i, 1);
            continue;
          }
          if (hz.y > this.py + 500) this.hazards.splice(i, 1);
        }
      }

      // Physics substeps
      const steps = 8;
      const subDt = dt / steps;
      const sens = window.PeakSettings.sensitivity || 12;
      let hitThisFrame = false;
      let wasPlanted = this.planted;
      this.planted = false;

      for (let s = 0; s < steps; s++) {
        // Gravity
        this.vy += 960 * subDt;
        this.vx *= 0.997;

        // Player step
        this.px += this.vx * subDt;
        this.py += this.vy * subDt;

        // Shoulder pivot
        const shX = this.px;
        const shY = this.py - 14;

        // Desired world hammer target
        const targetHx = shX + this.desiredDx;
        const targetHy = shY + this.desiredDy;

        // Spring move hammer head toward target
        const pull = Math.min(1, sens * 2.2 * subDt);
        this.hx += (targetHx - this.hx) * pull;
        this.hy += (targetHy - this.hy) * pull;

        // Clamp hammer shaft length from shoulder
        let sdx = this.hx - shX;
        let sdy = this.hy - shY;
        let sdist = Math.hypot(sdx, sdy) || 1;
        if (sdist > HAMMER_MAX) {
          this.hx = shX + (sdx / sdist) * HAMMER_MAX;
          this.hy = shY + (sdy / sdist) * HAMMER_MAX;
        } else if (sdist < HAMMER_MIN) {
          this.hx = shX + (sdx / sdist) * HAMMER_MIN;
          this.hy = shY + (sdy / sdist) * HAMMER_MIN;
        }

        // Resolve hammer head collision against platforms
        for (const box of this.platforms) {
          const hit = resolveCircleBox(this.hx, this.hy, HAMMER_R, box);
          if (hit) {
            this.planted = true;
            // Push hammer head out
            this.hx += hit.nx * hit.pen;
            this.hy += hit.ny * hit.pen;

            // Reaction impulse on cauldron!
            // The player wanted the hammer at (targetHx, targetHy); blocking it pushes the body opposite
            const reactX = -(this.hx - targetHx);
            const reactY = -(this.hy - targetHy);
            // Only apply along normal or frictioned contact
            this.px += hit.nx * hit.pen * 0.92;
            this.py += hit.ny * hit.pen * 0.92;

            // Velocity impulse from hammer push/pull
            const pushGain = 0.62 * box.friction;
            this.vx += (reactX / subDt) * 0.042 * pushGain;
            this.vy += (reactY / subDt) * 0.042 * pushGain;

            // Damping while braced so hooking feels crisp
            this.vx *= 1 - 0.14 * box.friction;
            this.vy *= 1 - 0.1 * box.friction;

            if (!wasPlanted && !hitThisFrame && hit.pen > 0.6) {
              hitThisFrame = true;
            }
          }
        }

        // Re-enforce max reach after hammer collision (pulling pot toward hooked hammer!)
        sdx = this.hx - this.px;
        sdy = this.hy - (this.py - 14);
        sdist = Math.hypot(sdx, sdy) || 1;
        if (sdist > HAMMER_MAX) {
          const excess = sdist - HAMMER_MAX;
          const dirX = sdx / sdist;
          const dirY = sdy / sdist;
          if (this.planted) {
            this.px += dirX * excess * 0.95;
            this.py += dirY * excess * 0.95;
            this.vx += dirX * excess * 18;
            this.vy += dirY * excess * 18;
          } else {
            this.hx -= dirX * excess;
            this.hy -= dirY * excess;
          }
        }

        // Resolve cauldron body vs platforms
        for (const box of this.platforms) {
          const hit = resolveCircleBox(this.px, this.py, POT_R, box);
          if (hit) {
            this.px += hit.nx * hit.pen;
            this.py += hit.ny * hit.pen;
            const vn = this.vx * hit.nx + this.vy * hit.ny;
            if (vn < 0) {
              if (vn < -320 && s === 0) {
                window.SFX.clank(Math.min(2, Math.abs(vn) / 380));
                window.Haptics.tap();
                this.spawnSparks(this.px - hit.nx * POT_R, this.py - hit.ny * POT_R, '#94a3b8', 4);
              }
              this.vx -= (1 + 0.18) * vn * hit.nx;
              this.vy -= (1 + 0.18) * vn * hit.ny;
              // Surface friction
              const tx = -hit.ny;
              const ty = hit.nx;
              const vt = this.vx * tx + this.vy * ty;
              this.vx -= vt * 0.12 * box.friction * tx;
              this.vy -= vt * 0.12 * box.friction * ty;
            }
          }
        }
      }

      // Clamp crazy velocities
      const maxV = 980;
      const spd = Math.hypot(this.vx, this.vy);
      if (spd > maxV) {
        this.vx = (this.vx / spd) * maxV;
        this.vy = (this.vy / spd) * maxV;
      }

      if (hitThisFrame) {
        window.SFX.clank(0.9);
        window.Haptics.tap();
        this.spawnSparks(this.hx, this.hy, '#fbbf24', 5);
      }

      // Update tilt & height tracking
      this.potTilt += (Math.max(-0.35, Math.min(0.35, this.vx * 0.0012)) - this.potTilt) * 8 * dt;
      const curMeters = Math.max(0, -this.py / METER_PX);
      if (curMeters > this.maxHeight) {
        this.maxHeight = curMeters;
        this.cb.onBestHeight(curMeters);
      }
      if (curMeters > this.peakBeforeFall) {
        this.peakBeforeFall = curMeters;
      } else if (this.peakBeforeFall - curMeters > 14 && this.vy > 240) {
        this.falls++;
        this.peakBeforeFall = curMeters;
        window.SFX.fall();
        this.showToast(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
      }

      // Summit check!
      if (!this.won && this.py <= SUMMIT_Y + 60 && Math.abs(this.vx) < 120) {
        this.won = true;
        window.SFX.victory();
        window.Haptics.success();
        this.spawnSummitBanner();
      }

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.vy += 450 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      // Smooth camera
      this.camX += (this.px * 0.55 - this.camX) * 6 * dt;
      this.camY += (this.py - 60 - this.camY) * 7 * dt;

      this.cb.setHud(
        'THE CAULDRON CLIMB',
        `${curMeters.toFixed(1)}m / 120m  •  ${this.elapsed.toFixed(1)}s`
      );
    }

    spawnSummitBanner() {
      this.overlay.innerHTML = `
        <div class="victory-banner">
          <div class="lobby-box">
            <h2>&#127942; SUMMIT CONQUERED!</h2>
            <p style="text-align:center;color:#cbd5e1;font-size:14px;">
              You reached 120m in <strong>${this.elapsed.toFixed(1)}s</strong> with <strong>${this.falls}</strong> big falls!
            </p>
            <button id="climb-again" class="primary-btn">Climb Again</button>
            <button id="climb-hub" class="ghost-btn">Back to Hub</button>
          </div>
        </div>
      `;
      this.overlay.querySelector('#climb-again').onclick = () => this.reset();
      this.overlay.querySelector('#climb-hub').onclick = () => this.cb.goHub();
    }

    draw() {
      const ctx = this.ctx;
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;

      // Sky gradient shifts by altitude!
      const altRatio = Math.min(1, Math.max(0, -this.py / 4800));
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (altRatio < 0.35) {
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#1e293b');
      } else if (altRatio < 0.7) {
        grad.addColorStop(0, '#1e1b4b');
        grad.addColorStop(1, '#0f172a');
      } else {
        grad.addColorStop(0, '#451a03');
        grad.addColorStop(0.5, '#1e1b4b');
        grad.addColorStop(1, '#090d16');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w * 0.5 - this.camX, h * 0.58 - this.camY);

      // Altitude markers every 20m
      ctx.font = '700 13px sans-serif';
      ctx.textAlign = 'left';
      for (let m = 20; m <= 120; m += 20) {
        const my = -m * METER_PX;
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(-420, my);
        ctx.lineTo(420, my);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(148,163,184,0.45)';
        ctx.fillText(`${m}m`, -410, my - 6);
      }

      // Draw platforms
      for (const p of this.platforms) {
        if (Math.abs(p.y - this.camY) > h + 450) continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        const hw = p.w * 0.5;
        const hh = p.h * 0.5;

        if (p.kind === 'bus') {
          ctx.fillStyle = p.color || '#f59e0b';
          ctx.beginPath();
          ctx.roundRect(-hw, -hh, p.w, p.h, 8);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          const wins = Math.max(3, Math.floor(p.w / 34));
          const gap = (p.w - 24) / wins;
          for (let i = 0; i < wins; i++) {
            ctx.fillRect(-hw + 12 + i * gap, -hh + 6, gap - 6, p.h * 0.42);
          }
          // Wheels
          ctx.fillStyle = '#020617';
          ctx.beginPath();
          ctx.arc(-hw + 26, hh, 9, 0, Math.PI * 2);
          ctx.arc(hw - 26, hh, 9, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'tube') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.strokeStyle = p.color || '#22d3ee';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-hw, -hh, p.w, p.h, hh);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = p.color || '#22d3ee';
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.roundRect(-hw + 4, -hh + 5, p.w - 8, p.h - 10, hh - 4);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (p.kind === 'screw') {
          ctx.fillStyle = '#b45309';
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-hw, -hh, p.w, p.h, 5);
          ctx.fill();
          ctx.stroke();
          // Center screw bolt
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.arc(0, 0, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#334155';
          ctx.beginPath();
          ctx.moveTo(-4, 0);
          ctx.lineTo(4, 0);
          ctx.stroke();
        } else if (p.kind === 'summit') {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.roundRect(-hw, -hh, p.w, p.h, 8);
          ctx.fill();
          // Flagpole
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-3, -hh - 84, 6, 84);
          ctx.fillStyle = '#ec4899';
          ctx.beginPath();
          ctx.moveTo(3, -hh - 84);
          ctx.lineTo(54, -hh - 66);
          ctx.lineTo(3, -hh - 48);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'crate') {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(-hw, -hh, p.w, p.h);
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 2;
          ctx.strokeRect(-hw, -hh, p.w, p.h);
        } else {
          ctx.fillStyle = p.kind === 'wall' ? '#1e293b' : '#334155';
          ctx.fillRect(-hw, -hh, p.w, p.h);
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2;
          ctx.strokeRect(-hw, -hh, p.w, p.h);
        }
        ctx.restore();
      }

      // Chaos hazards
      for (const hz of this.hazards) {
        ctx.save();
        ctx.translate(hz.x, hz.y);
        ctx.rotate(hz.rot);
        ctx.fillStyle = hz.type === 'screw' ? '#f43f5e' : '#f97316';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(-5, -2, 10, 4);
        ctx.restore();
      }

      // Draw Hammer Shaft & Head
      const shX = this.px;
      const shY = this.py - 14;
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(this.hx, this.hy);
      ctx.stroke();

      const hAng = Math.atan2(this.hy - shY, this.hx - shX);
      ctx.save();
      ctx.translate(this.hx, this.hy);
      ctx.rotate(hAng);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-8, -16, 16, 32, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Draw Climber inside Cauldron
      ctx.save();
      ctx.translate(this.px, this.py);
      ctx.rotate(this.potTilt);

      // Character torso & head peeking out
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, -18, 12, 0, Math.PI * 2);
      ctx.fill();
      // Eyes looking toward hammer
      const eyeOx = Math.cos(hAng) * 3;
      const eyeOy = Math.sin(hAng) * 2;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-4 + eyeOx, -19 + eyeOy, 2.2, 0, Math.PI * 2);
      ctx.arc(4 + eyeOx, -19 + eyeOy, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Iron Cauldron Pot
      const potGrad = ctx.createLinearGradient(-POT_R, -10, POT_R, POT_R);
      potGrad.addColorStop(0, '#64748b');
      potGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = potGrad;
      ctx.beginPath();
      ctx.arc(0, 0, POT_R, 0, Math.PI, false);
      ctx.lineTo(-POT_R, -6);
      ctx.lineTo(POT_R, -6);
      ctx.closePath();
      ctx.fill();
      // Pot Rim
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(-POT_R - 2, -10, POT_R * 2 + 4, 7, 3);
      ctx.fill();
      ctx.restore();

      // Particles
      for (const pt of this.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // Virtual Stick Visual Helper
      if (this.pointer && window.PeakSettings.control !== 'direct') {
        ctx.strokeStyle = 'rgba(34,211,238,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.pointer.anchorX, this.pointer.anchorY, 36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(34,211,238,0.65)';
        ctx.beginPath();
        ctx.arc(this.pointer.curX, this.pointer.curY, 13, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fall Toast
      if (this.toastTimer > 0) {
        ctx.fillStyle = 'rgba(15,23,42,0.88)';
        ctx.beginPath();
        ctx.roundRect(w * 0.5 - 140, 74, 280, 34, 17);
        ctx.fill();
        ctx.fillStyle = '#fca5a5';
        ctx.font = '700 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.toast, w * 0.5, 96);
      }
    }
  }

  window.ClimbGame = ClimbGame;
})();
