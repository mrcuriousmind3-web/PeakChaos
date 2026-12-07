// Full Game Engines 39-46: Drift Racer, 8-Ball Pool, Nonogram, Simon, Math Blitz, Dice Board Race, Tri-Peaks Cards, Missile Command
(function () {
  window.ArcadeEngines = window.ArcadeEngines || {};

  // 39. 2D TOP-DOWN DRIFT RACER
  window.ArcadeEngines.racer = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let rx = 0.5, ry = 0.78, ang = 0, spd = 0, laps = 0, cp = false, score = 0;
    let steer = 0;
    api.setControls([
      { label: '◀ LEFT', act: () => { steer = -2.8; setTimeout(() => (steer = 0), 160); } },
      { label: 'BOOST ⚡', act: () => { spd = 290; window.SFX.whoosh(); } },
      { label: 'RIGHT ▶', act: () => { steer = 2.8; setTimeout(() => (steer = 0), 160); } },
    ]);

    return {
      update(dt) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        spd = Math.min(240, spd + 130 * dt);
        ang += steer * dt;
        rx += (Math.cos(ang) * spd * dt) / w;
        ry += (Math.sin(ang) * spd * dt) / h;
        rx = Math.max(0.08, Math.min(0.92, rx));
        ry = Math.max(0.18, Math.min(0.84, ry));
        // Oval bounds speed check
        const dx = (rx - 0.5) / 0.35, dy = (ry - 0.5) / 0.25;
        const rDist = Math.hypot(dx, dy);
        if (rDist < 0.45 || rDist > 1.25) spd *= 0.92;
        if (ry < 0.35) cp = true;
        if (cp && ry > 0.68 && Math.abs(rx - 0.5) < 0.14) {
          cp = false; laps++; score += 200; api.setScore(score); window.SFX.victory();
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 62;
        ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.5, w * 0.34, h * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.67); ctx.lineTo(w * 0.5, h * 0.81); ctx.stroke();
        ctx.save(); ctx.translate(rx * w, ry * h); ctx.rotate(ang);
        ctx.fillStyle = cfg.accent; ctx.fillRect(-14, -8, 28, 16);
        ctx.restore();
        ctx.fillStyle = '#fbbf24'; ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`LAPS: ${laps}`, w * 0.5, 90);
      },
      onDrag(x) { steer = x < canvas.clientWidth * 0.5 ? -2.8 : 2.8; },
      onUp() { steer = 0; },
    };
  };

  // 40. 8-BALL POOL TRICKSHOT
  window.ArcadeEngines.pool = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const balls = [
      { x: 0.5, y: 0.72, vx: 0, vy: 0, col: '#ffffff', cue: true },
      { x: 0.5, y: 0.34, vx: 0, vy: 0, col: '#f59e0b' },
      { x: 0.44, y: 0.28, vx: 0, vy: 0, col: '#ef4444' },
      { x: 0.56, y: 0.28, vx: 0, vy: 0, col: '#22d3ee' },
      { x: 0.5, y: 0.24, vx: 0, vy: 0, col: '#ec4899' },
    ];
    let dragS = null, dragC = null, score = 0;
    api.setControls([]);

    return {
      update(dt) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const tx = 24, ty = 76, tw = w - 48, th = h - 160;
        const pockets = [[tx,ty],[tx+tw,ty],[tx,ty+th*0.5],[tx+tw,ty+th*0.5],[tx,ty+th],[tx+tw,ty+th]];
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i];
          let px = b.x * w + b.vx * dt, py = b.y * h + b.vy * dt;
          b.vx *= Math.pow(0.985, dt * 60); b.vy *= Math.pow(0.985, dt * 60);
          if (Math.hypot(b.vx, b.vy) < 8) { b.vx = 0; b.vy = 0; }
          if (px < tx + 11) { px = tx + 11; b.vx = Math.abs(b.vx); }
          if (px > tx + tw - 11) { px = tx + tw - 11; b.vx = -Math.abs(b.vx); }
          if (py < ty + 11) { py = ty + 11; b.vy = Math.abs(b.vy); }
          if (py > ty + th - 11) { py = ty + th - 11; b.vy = -Math.abs(b.vy); }
          b.x = px / w; b.y = py / h;
          if (pockets.some(([kx, ky]) => Math.hypot(px - kx, py - ky) < 18)) {
            if (b.cue) { b.x = 0.5; b.y = 0.72; b.vx = 0; b.vy = 0; window.SFX.bonk(); }
            else {
              balls.splice(i, 1); score += 100; api.setScore(score); window.SFX.victory();
              if (balls.length === 1) api.end(score + 300);
            }
          }
        }
        for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i], b = balls[j];
          const dx = (b.x - a.x) * w, dy = (b.y - a.y) * h, d = Math.hypot(dx, dy);
          if (d < 22 && d > 0) {
            const nx = dx / d, ny = dy / d;
            const dvx = a.vx - b.vx, dvy = a.vy - b.vy, dot = dvx * nx + dvy * ny;
            if (dot > 0) {
              a.vx -= dot * nx; a.vy -= dot * ny;
              b.vx += dot * nx; b.vy += dot * ny;
              window.SFX.clank(0.6);
            }
          }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const tx = 24, ty = 76, tw = w - 48, th = h - 160;
        ctx.fillStyle = '#065f46'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 10;
        ctx.fillRect(tx, ty, tw, th); ctx.strokeRect(tx, ty, tw, th);
        ctx.fillStyle = '#020617';
        [[tx,ty],[tx+tw,ty],[tx,ty+th*0.5],[tx+tw,ty+th*0.5],[tx,ty+th],[tx+tw,ty+th]].forEach(([kx, ky]) => {
          ctx.beginPath(); ctx.arc(kx, ky, 15, 0, Math.PI * 2); ctx.fill();
        });
        if (dragS && dragC && balls[0]) {
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(balls[0].x * w, balls[0].y * h);
          ctx.lineTo(balls[0].x * w + (dragS.x - dragC.x), balls[0].y * h + (dragS.y - dragC.y)); ctx.stroke();
        }
        balls.forEach((b) => { ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(b.x * w, b.y * h, 11, 0, Math.PI * 2); ctx.fill(); });
      },
      onDown(x, y) { if (balls[0] && balls[0].vx === 0 && balls[0].vy === 0) { dragS = { x, y }; dragC = { x, y }; } },
      onDrag(x, y) { if (dragS) dragC = { x, y }; },
      onUp() {
        if (dragS && dragC && balls[0]) {
          balls[0].vx = Math.max(-720, Math.min(720, (dragS.x - dragC.x) * 4.5));
          balls[0].vy = Math.max(-720, Math.min(720, (dragS.y - dragC.y) * 4.5));
          window.SFX.clank(0.8);
        }
        dragS = dragC = null;
      },
    };
  };

  // 41. NONOGRAM PICTURE LOGIC (5x5)
  window.ArcadeEngines.nonogram = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const N = 5;
    const sol = Array.from({ length: N }, () => Array.from({ length: N }, () => (Math.random() < 0.55 ? 1 : 0)));
    const grid = Array.from({ length: N }, () => Array(N).fill(0));
    const clues = (line) => {
      const out = []; let run = 0;
      line.forEach((v) => { if (v) run++; else if (run) { out.push(run); run = 0; } });
      if (run) out.push(run);
      return out.length ? out.join(' ') : '0';
    };
    const rowClues = sol.map(clues);
    const colClues = Array.from({ length: N }, (_, c) => clues(sol.map((r) => r[c])));
    let moves = 0, over = false;
    api.setControls([]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 90, h - 220, 280), cs = size / N;
        const ox = (w - size) * 0.56, oy = (h - size) * 0.52;
        ctx.fillStyle = '#94a3b8'; ctx.font = '800 12px sans-serif'; ctx.textAlign = 'right';
        rowClues.forEach((cl, r) => ctx.fillText(cl, ox - 10, oy + (r + 0.58) * cs));
        ctx.textAlign = 'center';
        colClues.forEach((cl, c) => ctx.fillText(cl, ox + (c + 0.5) * cs, oy - 12));
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          ctx.fillStyle = grid[r][c] ? cfg.accent : '#1e293b';
          ctx.fillRect(ox + c * cs + 2, oy + r * cs + 2, cs - 4, cs - 4);
        }
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 90, h - 220, 280), cs = size / N;
        const ox = (w - size) * 0.56, oy = (h - size) * 0.52;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= N || c < 0 || c >= N) return;
        grid[r][c] = grid[r][c] ? 0 : 1; moves++; window.SFX.tick();
        if (grid.every((row, ri) => row.every((v, ci) => v === sol[ri][ci]))) {
          over = true; window.SFX.victory(); api.setScore(500); api.end(500);
        }
      },
    };
  };

  // 42. SIMON AUDIO-VISUAL MEMORY
  window.ArcadeEngines.simon = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const PADS = ['#22d3ee', '#ec4899', '#f59e0b', '#84cc16'];
    const seq = [Math.floor(Math.random() * 4)], playerPos = { i: 0 };
    let lit = -1, lock = true, score = 0, over = false;
    function playSeq() {
      lock = true;
      seq.forEach((p, idx) => {
        setTimeout(() => {
          lit = p; window.SFX.tick();
          setTimeout(() => { lit = -1; if (idx === seq.length - 1) lock = false; }, 260);
        }, idx * 420 + 250);
      });
    }
    playSeq();
    api.setControls([]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 40, h - 200, 320), hs = size * 0.46;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.5;
        PADS.forEach((col, i) => {
          const px = ox + (i % 2) * (hs + size * 0.08), py = oy + Math.floor(i / 2) * (hs + size * 0.08);
          ctx.fillStyle = col; ctx.globalAlpha = lit === i ? 1 : 0.38;
          ctx.beginPath(); ctx.roundRect(px, py, hs, hs, 18); ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#cbd5e1'; ctx.font = '800 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(lock ? 'WATCH SEQUENCE...' : `YOUR TURN (${playerPos.i}/${seq.length})`, w * 0.5, oy - 16);
      },
      onTap(x, y) {
        if (over || lock) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 40, h - 200, 320), hs = size * 0.46;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.5;
        for (let i = 0; i < 4; i++) {
          const px = ox + (i % 2) * (hs + size * 0.08), py = oy + Math.floor(i / 2) * (hs + size * 0.08);
          if (x >= px && x <= px + hs && y >= py && y <= py + hs) {
            lit = i; setTimeout(() => (lit = -1), 160);
            if (i === seq[playerPos.i]) {
              window.SFX.screwPop(); playerPos.i++;
              if (playerPos.i >= seq.length) {
                score += seq.length * 50; api.setScore(score);
                seq.push(Math.floor(Math.random() * 4)); playerPos.i = 0; playSeq();
              }
            } else {
              over = true; window.SFX.bonk(); api.end(score);
            }
            break;
          }
        }
      },
    };
  };

  // 43. MATH BLITZ ARENA
  window.ArcadeEngines.mathblitz = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let q = {}, timeLeft = 30, score = 0, over = false;
    function nextQ() {
      const a = 3 + Math.floor(Math.random() * 18), b = 2 + Math.floor(Math.random() * 14);
      const op = Math.random() < 0.5 ? '+' : '×';
      const ans = op === '+' ? a + b : a * b;
      const opts = [ans, ans + 2, ans - 3, ans + 5].sort(() => Math.random() - 0.5);
      q = { txt: `${a} ${op} ${b} = ?`, ans, opts };
    }
    nextQ();
    api.setControls([]);

    return {
      update(dt) { if (!over) { timeLeft -= dt; if (timeLeft <= 0) { over = true; api.end(score); } } },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#94a3b8'; ctx.font = '800 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`TIME: ${Math.ceil(timeLeft)}s`, w * 0.5, 94);
        ctx.fillStyle = '#fff'; ctx.font = '900 38px sans-serif'; ctx.fillText(q.txt, w * 0.5, h * 0.36);
        const bw = (w - 48) / 2;
        q.opts.forEach((o, i) => {
          const bx = 18 + (i % 2) * (bw + 12), by = h * 0.5 + Math.floor(i / 2) * 76;
          ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(bx, by, bw, 62, 14); ctx.fill();
          ctx.strokeStyle = cfg.accent; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = '900 22px sans-serif'; ctx.fillText(String(o), bx + bw * 0.5, by + 39);
        });
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight, bw = (w - 48) / 2;
        for (let i = 0; i < 4; i++) {
          const bx = 18 + (i % 2) * (bw + 12), by = h * 0.5 + Math.floor(i / 2) * 76;
          if (x >= bx && x <= bx + bw && y >= by && y <= by + 62) {
            if (q.opts[i] === q.ans) { score += 50; window.SFX.screwPop(); } else { score = Math.max(0, score - 20); window.SFX.bonk(); }
            api.setScore(score); nextQ(); break;
          }
        }
      },
    };
  };

  // 44. SNAKES & LADDERS DICE RACE
  window.ArcadeEngines.dicerace = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const JUMPS = { 4: 14, 9: 31, 21: 42, 28: 46, 17: 7, 34: 12, 47: 26 };
    let pPos = 1, aiPos = 1, lastRoll = '-', over = false;
    api.setControls([
      { label: '🎲 ROLL DICE', act: () => {
        if (over) return;
        const r = 1 + Math.floor(Math.random() * 6);
        lastRoll = `You rolled ${r}`; pPos = Math.min(50, pPos + r);
        if (JUMPS[pPos]) pPos = JUMPS[pPos];
        window.SFX.tick(); api.setScore(pPos * 20);
        if (pPos >= 50) { over = true; window.SFX.victory(); api.end(1000); return; }
        setTimeout(() => {
          const ar = 1 + Math.floor(Math.random() * 6);
          aiPos = Math.min(50, aiPos + ar); if (JUMPS[aiPos]) aiPos = JUMPS[aiPos];
          if (aiPos >= 50 && !over) { over = true; window.SFX.bonk(); api.end(pPos * 10); }
        }, 250);
      }},
    ]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const cols = 10, rows = 5, cs = Math.min((w - 24) / cols, (h - 220) / rows);
        const ox = (w - cs * cols) * 0.5, oy = 96;
        for (let sq = 1; sq <= 50; sq++) {
          const r = 4 - Math.floor((sq - 1) / 10), c = (Math.floor((sq - 1) / 10) % 2 === 0) ? (sq - 1) % 10 : 9 - ((sq - 1) % 10);
          ctx.fillStyle = JUMPS[sq] > sq ? '#065f46' : JUMPS[sq] < sq ? '#7f1d1d' : '#1e293b';
          ctx.fillRect(ox + c * cs + 1, oy + r * cs + 1, cs - 2, cs - 2);
          ctx.fillStyle = '#94a3b8'; ctx.font = '700 10px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(String(sq), ox + (c + 0.5) * cs, oy + (r + 0.55) * cs);
          if (pPos === sq) { ctx.fillStyle = cfg.accent; ctx.beginPath(); ctx.arc(ox + (c + 0.35) * cs, oy + (r + 0.35) * cs, cs * 0.22, 0, Math.PI * 2); ctx.fill(); }
          if (aiPos === sq) { ctx.fillStyle = '#ec4899'; ctx.beginPath(); ctx.arc(ox + (c + 0.65) * cs, oy + (r + 0.65) * cs, cs * 0.22, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.fillStyle = '#fbbf24'; ctx.font = '800 15px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${lastRoll}  •  YOU: ${pPos}/50  •  AI: ${aiPos}/50`, w * 0.5, oy + rows * cs + 36);
      },
    };
  };

  // 45. TRI-PEAKS CARD SOLITAIRE
  window.ArcadeEngines.tripeaks = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const cards = Array.from({ length: 15 }, (_, i) => ({
      v: 1 + Math.floor(Math.random() * 13),
      rx: 0.14 + (i % 5) * 0.18,
      ry: 0.24 + Math.floor(i / 5) * 0.14,
      cleared: false,
    }));
    let active = 1 + Math.floor(Math.random() * 13), deckLeft = 24, score = 0, over = false;
    api.setControls([
      { label: 'DRAW CARD', act: () => {
        if (over || deckLeft <= 0) return;
        deckLeft--; active = 1 + Math.floor(Math.random() * 13); window.SFX.tick();
        if (deckLeft <= 0) { over = true; api.end(score); }
      }},
    ]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
        cards.forEach((cd) => {
          if (cd.cleared) return;
          const x = cd.rx * w - 22, y = cd.ry * h - 28;
          ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(x, y, 44, 56, 8); ctx.fill();
          ctx.fillStyle = '#0f172a'; ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(String(cd.v), x + 22, y + 34);
        });
        ctx.fillStyle = cfg.accent; ctx.beginPath(); ctx.roundRect(w * 0.5 - 26, h * 0.72, 52, 66, 10); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(String(active), w * 0.5, h * 0.72 + 40);
        ctx.fillStyle = '#fff'; ctx.font = '700 12px sans-serif';
        ctx.fillText(`TAP CARD ±1 FROM ${active}  •  DECK: ${deckLeft}`, w * 0.5, h * 0.67);
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        for (const cd of cards) {
          if (cd.cleared) continue;
          const cx = cd.rx * w, cy = cd.ry * h;
          if (Math.abs(x - cx) < 26 && Math.abs(y - cy) < 32) {
            const diff = Math.abs(cd.v - active);
            if (diff === 1 || diff === 12) {
              cd.cleared = true; active = cd.v; score += 100; window.SFX.screwPop(); api.setScore(score);
              if (cards.every((c) => c.cleared)) { over = true; window.SFX.victory(); api.end(score + 500); }
            } else window.SFX.bonk();
            break;
          }
        }
      },
    };
  };

  // 46. MISSILE DEFENSE COMMAND
  window.ArcadeEngines.missile = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const cities = [0.2, 0.4, 0.6, 0.8].map((x) => ({ x, alive: true }));
    const missiles = [], blasts = [];
    let spawnT = 0.6, score = 0, over = false;
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = 0.9;
          const aliveC = cities.filter((c) => c.alive);
          if (!aliveC.length) { over = true; api.end(score); return; }
          const tgt = aliveC[Math.floor(Math.random() * aliveC.length)];
          const sx = Math.random() * w;
          const dx = tgt.x * w - sx, dy = h - 55, d = Math.hypot(dx, dy);
          missiles.push({ x: sx, y: 60, vx: (dx / d) * 105, vy: (dy / d) * 105, tgt });
        }
        for (let i = blasts.length - 1; i >= 0; i--) {
          blasts[i].r += 85 * dt; blasts[i].t -= dt;
          if (blasts[i].t <= 0) blasts.splice(i, 1);
        }
        for (let i = missiles.length - 1; i >= 0; i--) {
          const m = missiles[i];
          m.x += m.vx * dt; m.y += m.vy * dt;
          if (blasts.some((b) => Math.hypot(b.x - m.x, b.y - m.y) < b.r)) {
            missiles.splice(i, 1); score += 40; window.SFX.clank(0.7); api.setScore(score); continue;
          }
          if (m.y >= h - 55) {
            m.tgt.alive = false; missiles.splice(i, 1); window.SFX.bonk();
            if (cities.every((c) => !c.alive)) { over = true; api.end(score); }
          }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, w, h);
        cities.forEach((c) => {
          if (!c.alive) return;
          ctx.fillStyle = cfg.accent; ctx.fillRect(c.x * w - 18, h - 65, 36, 20);
        });
        ctx.fillStyle = '#ef4444';
        missiles.forEach((m) => { ctx.beginPath(); ctx.arc(m.x, m.y, 5, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillStyle = 'rgba(251,191,36,0.45)';
        blasts.forEach((b) => { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); });
      },
      onTap(x, y) { if (!over) { blasts.push({ x, y, r: 8, t: 0.45 }); window.SFX.whoosh(); } },
    };
  };
})();
