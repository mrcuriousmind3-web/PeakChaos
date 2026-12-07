// Modern Arcade Engines 16-22: Air Hockey, Crossy Hopper, Asteroids, Space Invaders, Slicer, Knife Hit, Rhythm Tiles
(function () {
  window.ArcadeEngines = window.ArcadeEngines || {};

  // 16. NEON AIR HOCKEY / CYBER PONG
  window.ArcadeEngines.airhockey = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let px = 0.5, ax = 0.5, puck = { x: 0.5, y: 0.5, vx: 210, vy: 260 };
    let score = 0, aiScore = 0, over = false;
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        let x = puck.x * w + puck.vx * dt, y = puck.y * h + puck.vy * dt;
        if (x < 14) { x = 14; puck.vx = Math.abs(puck.vx); }
        if (x > w - 14) { x = w - 14; puck.vx = -Math.abs(puck.vx); }

        // AI paddle tracks puck
        const aiTarget = x / w;
        ax += (aiTarget - ax) * Math.min(1, (cfg.aiSpeed || 4.2) * dt);

        // Player paddle (bottom) & AI paddle (top)
        const pw = cfg.paddleW || 88;
        if (y > h - 92 && y < h - 70 && Math.abs(x - px * w) < pw * 0.55 && puck.vy > 0) {
          puck.vy = -Math.abs(puck.vy) * 1.04;
          puck.vx = ((x - px * w) / (pw * 0.5)) * 320;
          window.SFX.clank(0.8);
        }
        if (y < 104 && y > 82 && Math.abs(x - ax * w) < pw * 0.55 && puck.vy < 0) {
          puck.vy = Math.abs(puck.vy) * 1.02;
          puck.vx = ((x - ax * w) / (pw * 0.5)) * 280;
          window.SFX.clank(0.6);
        }

        if (y < 60) {
          score += 100; api.setScore(score); window.SFX.victory();
          x = w * 0.5; y = h * 0.5; puck.vy = 250;
          if (score >= 500) { over = true; api.end(score); return; }
        } else if (y > h - 40) {
          aiScore++; window.SFX.bonk();
          x = w * 0.5; y = h * 0.5; puck.vy = -250;
          if (aiScore >= 5) { over = true; api.end(score); return; }
        }
        puck.x = x / w; puck.y = y / h;
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight, pw = cfg.paddleW || 88;
        ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(148,163,184,0.2)'; ctx.setLineDash([8, 8]);
        ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#ec4899'; ctx.fillRect(ax * w - pw * 0.5, 84, pw, 12);
        ctx.fillStyle = cfg.accent; ctx.fillRect(px * w - pw * 0.5, h - 84, pw, 12);
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(puck.x * w, puck.y * h, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94a3b8'; ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`YOU ${Math.floor(score / 100)} - ${aiScore} AI`, w * 0.5, h * 0.5 - 8);
      },
      onDrag(x) { px = Math.max(0.1, Math.min(0.9, x / canvas.clientWidth)); },
    };
  };

  // 17. NEON FROGGER / CROSSY TRAFFIC HOPPER
  window.ArcadeEngines.crossy = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const ROWS = 10, COLS = 9;
    let frog = { x: 4, y: 9 }, score = 0, over = false;
    const lanes = Array.from({ length: ROWS }, (_, r) => ({
      dir: r % 2 === 0 ? 1 : -1,
      spd: (r === 0 || r === 9) ? 0 : (1.2 + (r % 4) * 0.45) * (cfg.speedMul || 1),
      cars: (r === 0 || r === 9) ? [] : [0, 3.2, 6.2].slice(0, 2 + (r % 2)),
    }));
    const hop = (dx, dy) => {
      if (over) return;
      frog.x = Math.max(0, Math.min(COLS - 1, frog.x + dx));
      frog.y = Math.max(0, Math.min(ROWS - 1, frog.y + dy));
      window.SFX.tick();
      if (frog.y === 0) {
        score += 100; api.setScore(score); window.SFX.victory();
        frog = { x: 4, y: 9 };
      }
    };
    api.setControls([
      { label: '◀', act: () => hop(-1, 0) },
      { label: '▲', act: () => hop(0, -1) },
      { label: '▼', act: () => hop(0, 1) },
      { label: '▶', act: () => hop(1, 0) },
    ]);

    return {
      update(dt) {
        if (over) return;
        for (let r = 1; r < ROWS - 1; r++) {
          const ln = lanes[r];
          for (let i = 0; i < ln.cars.length; i++) {
            ln.cars[i] = (ln.cars[i] + ln.dir * ln.spd * dt + COLS) % COLS;
            if (r === frog.y && Math.abs(ln.cars[i] - frog.x) < 0.72) {
              over = true; window.SFX.bonk(); api.end(score); return;
            }
          }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const cs = Math.min((w - 24) / COLS, (h - 180) / ROWS);
        const ox = (w - cs * COLS) * 0.5, oy = 70;
        for (let r = 0; r < ROWS; r++) {
          ctx.fillStyle = (r === 0 || r === 9) ? 'rgba(34,211,238,0.12)' : 'rgba(30,41,59,0.55)';
          ctx.fillRect(ox, oy + r * cs, cs * COLS, cs - 2);
          ctx.fillStyle = '#ef4444';
          for (const cx of lanes[r].cars) {
            ctx.beginPath(); ctx.roundRect(ox + cx * cs, oy + r * cs + 4, cs * 1.1, cs - 10, 6); ctx.fill();
          }
        }
        ctx.fillStyle = cfg.accent;
        ctx.beginPath(); ctx.arc(ox + (frog.x + 0.5) * cs, oy + (frog.y + 0.5) * cs, cs * 0.36, 0, Math.PI * 2); ctx.fill();
      },
      onSwipe(dx, dy) {
        if (Math.abs(dx) > Math.abs(dy)) hop(dx > 0 ? 1 : -1, 0);
        else hop(0, dy > 0 ? 1 : -1);
      },
      onTap() { hop(0, -1); },
    };
  };

  // 18. VECTOR ASTEROIDS 360
  window.ArcadeEngines.asteroids = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let ang = -Math.PI / 2, score = 0, over = false, fireT = 0;
    const rocks = Array.from({ length: cfg.rockCount || 6 }, () => ({
      x: Math.random(), y: Math.random() * 0.4,
      vx: (Math.random() - 0.5) * 90, vy: 30 + Math.random() * 60, r: 22,
    }));
    const shots = [];
    api.setControls([
      { label: '⟲', act: () => { ang -= 0.45; } },
      { label: 'FIRE', act: () => shoot() },
      { label: '⟳', act: () => { ang += 0.45; } },
    ]);
    function shoot() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      shots.push({ x: w * 0.5, y: h * 0.65, vx: Math.cos(ang) * 440, vy: Math.sin(ang) * 440 });
      window.SFX.whoosh();
    }

    return {
      update(dt) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        fireT -= dt;
        if (fireT <= 0) { fireT = 0.45; shoot(); }
        for (let i = shots.length - 1; i >= 0; i--) {
          shots[i].x += shots[i].vx * dt; shots[i].y += shots[i].vy * dt;
          if (shots[i].x < 0 || shots[i].x > w || shots[i].y < 0 || shots[i].y > h) shots.splice(i, 1);
        }
        for (let i = rocks.length - 1; i >= 0; i--) {
          const r = rocks[i];
          let rx = ((r.x * w + r.vx * dt + w) % w), ry = ((r.y * h + r.vy * dt + h) % h);
          r.x = rx / w; r.y = ry / h;
          if (Math.hypot(rx - w * 0.5, ry - h * 0.65) < r.r + 14) { over = true; window.SFX.bonk(); api.end(score); return; }
          for (let j = shots.length - 1; j >= 0; j--) {
            if (Math.hypot(shots[j].x - rx, shots[j].y - ry) < r.r + 5) {
              shots.splice(j, 1);
              score += 40; api.setScore(score); window.SFX.clank(0.7);
              if (r.r > 13) {
                rocks.push({ x: r.x, y: r.y, vx: -r.vx * 1.3, vy: r.vy * 1.1, r: 12 });
                r.r = 12; r.vx *= 1.3;
              } else {
                rocks.splice(i, 1);
                rocks.push({ x: Math.random(), y: 0.05, vx: (Math.random() - 0.5) * 100, vy: 50 + Math.random() * 60, r: 22 });
              }
              break;
            }
          }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.translate(w * 0.5, h * 0.65); ctx.rotate(ang);
        ctx.strokeStyle = cfg.accent; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-12, -12); ctx.lineTo(-12, 12); ctx.closePath(); ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
        for (const r of rocks) { ctx.beginPath(); ctx.arc(r.x * w, r.y * h, r.r, 0, Math.PI * 2); ctx.stroke(); }
        ctx.fillStyle = '#fbbf24';
        for (const s of shots) { ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill(); }
      },
      onTap(x, y) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ang = Math.atan2(y - h * 0.65, x - w * 0.5);
        shoot();
      },
      onDrag(x, y) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ang = Math.atan2(y - h * 0.65, x - w * 0.5);
      },
    };
  };

  // 19. CYBER INVADERS
  window.ArcadeEngines.invaders = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let px = 0.5, fleetX = 0, fleetY = 85, fleetDir = 1, fireT = 0, score = 0, over = false;
    const aliens = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) aliens.push({ r, c, alive: true });
    const shots = [];
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        fleetX += fleetDir * (cfg.fleetSpeed || 48) * dt;
        if (fleetX > 48 || fleetX < -48) { fleetDir *= -1; fleetY += 16; }
        fireT -= dt;
        if (fireT <= 0) { fireT = 0.25; shots.push({ x: px * w, y: h - 92 }); }
        for (let i = shots.length - 1; i >= 0; i--) {
          shots[i].y -= 480 * dt;
          if (shots[i].y < 50) { shots.splice(i, 1); continue; }
          for (const a of aliens) {
            if (!a.alive) continue;
            const ax = w * 0.5 + fleetX + (a.c - 3) * 38, ay = fleetY + a.r * 30;
            if (Math.hypot(shots[i].x - ax, shots[i].y - ay) < 16) {
              a.alive = false; shots.splice(i, 1);
              score += 30; api.setScore(score); window.SFX.screwPop();
              break;
            }
          }
        }
        if (aliens.every((a) => !a.alive)) { over = true; window.SFX.victory(); api.end(score + 400); }
        if (fleetY + 90 > h - 100) { over = true; api.end(score); }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        for (const a of aliens) {
          if (!a.alive) continue;
          const ax = w * 0.5 + fleetX + (a.c - 3) * 38, ay = fleetY + a.r * 30;
          ctx.fillStyle = a.r % 2 === 0 ? cfg.accent : '#ec4899';
          ctx.fillRect(ax - 12, ay - 9, 24, 18);
        }
        ctx.fillStyle = '#fbbf24';
        for (const s of shots) ctx.fillRect(s.x - 2, s.y - 8, 4, 10);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(px * w - 22, h - 84, 44, 14);
      },
      onDrag(x) { px = Math.max(0.08, Math.min(0.92, x / canvas.clientWidth)); },
    };
  };

  // 20. NEON ORB SLICER
  window.ArcadeEngines.slice = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const items = [], trail = [];
    let spawnT = 0.5, score = 0, lives = 3, over = false;
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = cfg.rate || 0.75;
          items.push({
            x: 40 + Math.random() * (w - 80), y: h - 20,
            vx: (Math.random() - 0.5) * 140, vy: -(520 + Math.random() * 140),
            bomb: Math.random() < 0.22,
          });
        }
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.vy += 680 * dt; it.x += it.vx * dt; it.y += it.vy * dt;
          if (it.y > h + 40) {
            if (!it.bomb) { lives--; if (lives <= 0) { over = true; api.end(score); } }
            items.splice(i, 1);
          }
        }
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].t -= dt; if (trail[i].t <= 0) trail.splice(i, 1);
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        for (const it of items) {
          ctx.fillStyle = it.bomb ? '#ef4444' : cfg.accent;
          ctx.beginPath(); ctx.arc(it.x, it.y, 20, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4;
        if (trail.length > 1) {
          ctx.beginPath(); ctx.moveTo(trail[0].x, trail[0].y);
          trail.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.stroke();
        }
      },
      onDrag(x, y) {
        if (over) return;
        trail.push({ x, y, t: 0.16 });
        for (let i = items.length - 1; i >= 0; i--) {
          if (Math.hypot(items[i].x - x, items[i].y - y) < 28) {
            if (items[i].bomb) { over = true; window.SFX.bonk(); api.end(score); return; }
            items.splice(i, 1); score += 25; window.SFX.splash(); api.setScore(score);
          }
        }
      },
    };
  };

  // 21. KNIFE HIT SPIN TARGET
  window.ArcadeEngines.knife = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let wheelAng = 0, stuck = [], flying = null, score = 0, over = false;
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        wheelAng += (cfg.spinSpeed || 2.1) * dt;
        if (flying) {
          flying.y -= 920 * dt;
          const h = canvas.clientHeight;
          const cy = h * 0.34;
          if (flying.y <= cy + 62) {
            const hitAng = (Math.PI * 0.5 - wheelAng + Math.PI * 20) % (Math.PI * 2);
            if (stuck.some((a) => Math.abs(Math.atan2(Math.sin(a - hitAng), Math.cos(a - hitAng))) < 0.28)) {
              over = true; window.SFX.bonk(); api.end(score); return;
            }
            stuck.push(hitAng);
            flying = null;
            score += 50; window.SFX.clank(1); api.setScore(score);
          }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight, cx = w * 0.5, cy = h * 0.34;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(wheelAng);
        for (const a of stuck) {
          ctx.save(); ctx.rotate(a);
          ctx.fillStyle = '#e2e8f0'; ctx.fillRect(58, -3, 30, 6);
          ctx.restore();
        }
        ctx.fillStyle = cfg.accent; ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#f8fafc';
        const ky = flying ? flying.y : h - 105;
        ctx.fillRect(cx - 3, ky, 6, 34);
      },
      onTap() { if (!over && !flying) { flying = { y: canvas.clientHeight - 105 }; window.SFX.whoosh(); } },
    };
  };

  // 22. SYNTH RHYTHM PIANO TILES
  window.ArcadeEngines.piano = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const tiles = [];
    let spawnT = 0.2, score = 0, over = false;
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        const h = canvas.clientHeight;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = cfg.noteRate || 0.48;
          tiles.push({ lane: Math.floor(Math.random() * 4), y: -80 });
        }
        for (let i = tiles.length - 1; i >= 0; i--) {
          tiles[i].y += (cfg.fallSpeed || 290) * dt;
          if (tiles[i].y > h - 30) { over = true; window.SFX.bonk(); api.end(score); return; }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight, lw = w / 4;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        for (let i = 1; i < 4; i++) {
          ctx.strokeStyle = 'rgba(148,163,184,0.18)';
          ctx.beginPath(); ctx.moveTo(i * lw, 0); ctx.lineTo(i * lw, h); ctx.stroke();
        }
        ctx.fillStyle = cfg.accent;
        for (const t of tiles) ctx.fillRect(t.lane * lw + 6, t.y, lw - 12, 84);
      },
      onTap(x) {
        if (over) return;
        const lane = Math.floor((x / canvas.clientWidth) * 4);
        const idx = tiles.findIndex((t) => t.lane === lane);
        if (idx !== -1) {
          tiles.splice(idx, 1); score += 30; window.SFX.tick(); api.setScore(score);
        } else {
          over = true; window.SFX.bonk(); api.end(score);
        }
      },
    };
  };
})();
