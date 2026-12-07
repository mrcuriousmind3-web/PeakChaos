// Modern Arcade Engines 11-15: Precision Stack, 15-Slide, Connect-4 AI, Physics Golf, Brain/Reflex
(function () {
  window.ArcadeEngines = window.ArcadeEngines || {};

  // 11. PRECISION TOWER STACK
  window.ArcadeEngines.stack = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const slabs = [{ x: 0, w: cfg.startW || 150 }];
    let cur = { x: -120, w: cfg.startW || 150, dir: 1 }, score = 0, over = false;
    api.setControls([]);

    function drop() {
      if (over) return;
      const top = slabs[slabs.length - 1];
      const left = Math.max(top.x - top.w * 0.5, cur.x - cur.w * 0.5);
      const right = Math.min(top.x + top.w * 0.5, cur.x + cur.w * 0.5);
      const overlap = right - left;
      if (overlap <= 4) { over = true; window.SFX.bonk(); api.end(score); return; }
      const perfect = Math.abs(cur.x - top.x) < 6;
      const nw = perfect ? top.w : overlap;
      const nx = perfect ? top.x : (left + right) * 0.5;
      slabs.push({ x: nx, w: nw });
      score += perfect ? 100 : 50;
      window.SFX.screwPop();
      api.setScore(score);
      cur = { x: -130, w: nw, dir: 1 };
    }

    return {
      update(dt) {
        if (over) return;
        cur.x += cur.dir * (cfg.speed || 200) * dt;
        if (cur.x > 130) cur.dir = -1;
        if (cur.x < -130) cur.dir = 1;
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const camOffset = Math.max(0, (slabs.length - 8) * 24);
        slabs.forEach((s, i) => {
          const y = h - 90 - i * 24 + camOffset;
          ctx.fillStyle = i % 2 === 0 ? cfg.accent : '#ec4899';
          ctx.fillRect(w * 0.5 + s.x - s.w * 0.5, y, s.w, 22);
        });
        const cy = h - 90 - slabs.length * 24 + camOffset;
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(w * 0.5 + cur.x - cur.w * 0.5, cy, cur.w, 22);
      },
      onTap() { drop(); },
    };
  };

  // 12. NEON 15-SLIDE PUZZLE
  window.ArcadeEngines.slide15 = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const N = cfg.size || 4;
    const arr = Array.from({ length: N * N }, (_, i) => (i + 1) % (N * N));
    // Valid random walk shuffle so 100% solvable
    let zi = N * N - 1;
    for (let k = 0; k < 160; k++) {
      const r = Math.floor(zi / N), c = zi % N;
      const nb = [];
      if (r > 0) nb.push(zi - N); if (r < N - 1) nb.push(zi + N);
      if (c > 0) nb.push(zi - 1); if (c < N - 1) nb.push(zi + 1);
      const pick = nb[Math.floor(Math.random() * nb.length)];
      [arr[zi], arr[pick]] = [arr[pick], arr[zi]];
      zi = pick;
    }
    let moves = 0, over = false;
    api.setControls([]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 28, h - 180, 360), cs = size / N;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        arr.forEach((v, i) => {
          if (v === 0) return;
          const r = Math.floor(i / N), c = i % N;
          ctx.fillStyle = v === i + 1 ? cfg.accent : '#1e293b';
          ctx.beginPath(); ctx.roundRect(ox + c * cs + 3, oy + r * cs + 3, cs - 6, cs - 6, 10); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.floor(cs * 0.36)}px sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(v), ox + (c + 0.5) * cs, oy + (r + 0.52) * cs);
        });
        ctx.textBaseline = 'alphabetic';
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 28, h - 180, 360), cs = size / N;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= N || c < 0 || c >= N) return;
        const idx = r * N + c, zr = Math.floor(zi / N), zc = zi % N;
        if (Math.abs(r - zr) + Math.abs(c - zc) === 1) {
          [arr[idx], arr[zi]] = [arr[zi], arr[idx]];
          zi = idx; moves++;
          window.SFX.tick();
          api.setScore(moves);
          if (arr.every((v, i) => v === (i + 1) % (N * N))) {
            over = true; window.SFX.victory(); api.end(Math.max(100, 2000 - moves * 10));
          }
        }
      },
    };
  };

  // 13. NEON CONNECT-4 VS AI
  window.ArcadeEngines.connect4 = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const C = cfg.cols || 7, R = cfg.rows || 6;
    const grid = Array.from({ length: R }, () => Array(C).fill(0));
    let turn = 1, over = false, score = 0;
    api.setControls([]);

    function checkWin(p) {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (grid[r][c] !== p) continue;
        for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
          let k = 1;
          while (k < 4 && r + dr * k >= 0 && r + dr * k < R && c + dc * k >= 0 && c + dc * k < C && grid[r + dr * k][c + dc * k] === p) k++;
          if (k === 4) return true;
        }
      }
      return false;
    }

    function dropCol(col, p) {
      for (let r = R - 1; r >= 0; r--) {
        if (grid[r][col] === 0) { grid[r][col] = p; return r; }
      }
      return -1;
    }

    function aiPlay() {
      const valid = [];
      for (let c = 0; c < C; c++) if (grid[0][c] === 0) valid.push(c);
      if (!valid.length) { over = true; api.end(100); return; }
      // Check immediate win or block
      for (const p of [2, 1]) {
        for (const c of valid) {
          const r = dropCol(c, p);
          const w = checkWin(p);
          grid[r][c] = 0;
          if (w) { dropCol(c, 2); return; }
        }
      }
      const pick = valid[Math.floor(Math.random() * valid.length)];
      dropCol(pick, 2);
    }

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const cs = Math.floor(Math.min((w - 28) / C, (h - 180) / R));
        const ox = (w - cs * C) * 0.5, oy = (h - cs * R) * 0.48;
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(ox - 6, oy - 6, cs * C + 12, cs * R + 12, 14); ctx.fill();
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
          ctx.fillStyle = grid[r][c] === 1 ? cfg.accent : grid[r][c] === 2 ? '#ec4899' : '#080c17';
          ctx.beginPath(); ctx.arc(ox + (c + 0.5) * cs, oy + (r + 0.5) * cs, cs * 0.38, 0, Math.PI * 2); ctx.fill();
        }
      },
      onTap(x) {
        if (over || turn !== 1) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const cs = Math.floor(Math.min((w - 28) / C, (h - 180) / R));
        const ox = (w - cs * C) * 0.5;
        const c = Math.floor((x - ox) / cs);
        if (c < 0 || c >= C || dropCol(c, 1) === -1) return;
        score += 25; api.setScore(score); window.SFX.clank(0.7);
        if (checkWin(1)) { over = true; window.SFX.victory(); api.end(score + 500); return; }
        turn = 2;
        setTimeout(() => {
          if (over) return;
          aiPlay(); window.SFX.clank(0.5);
          if (checkWin(2)) { over = true; window.SFX.bonk(); api.end(score); return; }
          turn = 1;
        }, 200);
      },
    };
  };

  // 14. PHYSICS MINI-GOLF
  window.ArcadeEngines.golf = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let bx = 0.5, by = 0.8, vx = 0, vy = 0, strokes = 0, hole = 1, dragStart = null, dragCur = null;
    let hx = 0.5, hy = 0.22, obs = [];
    api.setControls([]);

    function makeHole() {
      bx = 0.25 + Math.random() * 0.5; by = 0.8; vx = 0; vy = 0;
      hx = 0.2 + Math.random() * 0.6; hy = 0.22;
      obs = Array.from({ length: cfg.obstacles || 2 }, (_, i) => ({
        x: 0.2 + Math.random() * 0.5, y: 0.38 + i * 0.14, w: 0.26, h: 0.03
      }));
    }
    makeHole();

    return {
      update(dt) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        let px = bx * w, py = by * h;
        px += vx * dt; py += vy * dt;
        const fr = Math.pow(cfg.friction || 0.982, dt * 60);
        vx *= fr; vy *= fr;
        if (Math.hypot(vx, vy) < 8) { vx = 0; vy = 0; }
        if (px < 20) { px = 20; vx = Math.abs(vx); }
        if (px > w - 20) { px = w - 20; vx = -Math.abs(vx); }
        if (py < 70) { py = 70; vy = Math.abs(vy); }
        if (py > h - 40) { py = h - 40; vy = -Math.abs(vy); }
        for (const o of obs) {
          const ox = o.x * w, oy = o.y * h, ow = o.w * w, oh = o.h * h;
          if (px >= ox && px <= ox + ow && py >= oy - 10 && py <= oy + oh + 10) {
            vy = -vy; py += vy > 0 ? 12 : -12; window.SFX.clank(0.6);
          }
        }
        bx = px / w; by = py / h;
        if (Math.hypot(px - hx * w, py - hy * h) < 18 && Math.hypot(vx, vy) < 320) {
          hole++; window.SFX.victory(); api.setScore(hole * 100 - strokes * 10); makeHole();
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#020617'; ctx.beginPath(); ctx.arc(hx * w, hy * h, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = cfg.accent;
        for (const o of obs) ctx.fillRect(o.x * w, o.y * h, o.w * w, o.h * h);
        if (dragStart && dragCur) {
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(bx * w, by * h);
          ctx.lineTo(bx * w + (dragStart.x - dragCur.x), by * h + (dragStart.y - dragCur.y));
          ctx.stroke();
        }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx * w, by * h, 10, 0, Math.PI * 2); ctx.fill();
      },
      onDown(x, y) { if (vx === 0 && vy === 0) { dragStart = { x, y }; dragCur = { x, y }; } },
      onDrag(x, y) { if (dragStart) dragCur = { x, y }; },
      onUp() {
        if (dragStart && dragCur) {
          vx = Math.max(-700, Math.min(700, (dragStart.x - dragCur.x) * 4));
          vy = Math.max(-700, Math.min(700, (dragStart.y - dragCur.y) * 4));
          strokes++; window.SFX.whoosh();
        }
        dragStart = dragCur = null;
      },
    };
  };

  // 15. CYBER BRAIN & REFLEX TRAINER (Stroop, Math, Simon, Aim, Whack)
  window.ArcadeEngines.brain = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const COLS = [{ n: 'CYAN', c: '#22d3ee' }, { n: 'PINK', c: '#ec4899' }, { n: 'GOLD', c: '#f59e0b' }, { n: 'LIME', c: '#84cc16' }];
    let score = 0, timeLeft = 30, over = false, sub = cfg.submode || 'stroop';
    let target = { x: 0.5, y: 0.5 }, prompt = {}, simonSeq = [0, 2], simonPos = 0;
    api.setControls([]);

    function nextPrompt() {
      if (sub === 'stroop') {
        const w = COLS[Math.floor(Math.random() * 4)];
        const c = COLS[Math.floor(Math.random() * 4)];
        prompt = { text: w.n, ink: c.c, answer: c.n };
      } else if (sub === 'math') {
        const a = 2 + Math.floor(Math.random() * 14), b = 2 + Math.floor(Math.random() * 12);
        const ans = a + b;
        const opts = [ans, ans + 2, ans - 1, ans + 4].sort(() => Math.random() - 0.5);
        prompt = { text: `${a} + ${b} = ?`, opts, ans };
      } else {
        target = { x: 0.18 + Math.random() * 0.64, y: 0.25 + Math.random() * 0.5 };
      }
    }
    nextPrompt();

    return {
      update(dt) {
        if (over) return;
        timeLeft -= dt;
        if (timeLeft <= 0) { over = true; api.end(score); }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#94a3b8'; ctx.font = '800 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`TIME: ${Math.ceil(timeLeft)}s`, w * 0.5, 92);

        if (sub === 'stroop') {
          ctx.fillStyle = prompt.ink; ctx.font = '900 42px sans-serif';
          ctx.fillText(prompt.text, w * 0.5, h * 0.35);
          ctx.fillStyle = '#cbd5e1'; ctx.font = '600 13px sans-serif';
          ctx.fillText('TAP THE INK COLOR (NOT THE WORD)', w * 0.5, h * 0.43);
          const bw = (w - 48) / 2;
          COLS.forEach((col, i) => {
            const bx = 18 + (i % 2) * (bw + 12), by = h * 0.52 + Math.floor(i / 2) * 76;
            ctx.fillStyle = col.c; ctx.beginPath(); ctx.roundRect(bx, by, bw, 62, 14); ctx.fill();
            ctx.fillStyle = '#0f172a'; ctx.font = '900 16px sans-serif';
            ctx.fillText(col.n, bx + bw * 0.5, by + 37);
          });
        } else if (sub === 'math') {
          ctx.fillStyle = '#f8fafc'; ctx.font = '900 38px sans-serif';
          ctx.fillText(prompt.text, w * 0.5, h * 0.36);
          const bw = (w - 48) / 2;
          prompt.opts.forEach((opt, i) => {
            const bx = 18 + (i % 2) * (bw + 12), by = h * 0.52 + Math.floor(i / 2) * 76;
            ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(bx, by, bw, 62, 14); ctx.fill();
            ctx.strokeStyle = cfg.accent; ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.font = '900 22px sans-serif';
            ctx.fillText(String(opt), bx + bw * 0.5, by + 39);
          });
        } else if (sub === 'simon') {
          ctx.fillStyle = '#e2e8f0'; ctx.font = '700 15px sans-serif';
          ctx.fillText(`SEQ: ${simonSeq.map((i) => COLS[i].n).join(' → ')}`, w * 0.5, h * 0.32);
          const bw = (w - 48) / 2;
          COLS.forEach((col, i) => {
            const bx = 18 + (i % 2) * (bw + 12), by = h * 0.48 + Math.floor(i / 2) * 84;
            ctx.fillStyle = col.c; ctx.beginPath(); ctx.roundRect(bx, by, bw, 70, 14); ctx.fill();
          });
        } else {
          ctx.fillStyle = cfg.accent;
          ctx.beginPath(); ctx.arc(target.x * w, target.y * h, 34, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = '900 13px sans-serif';
          ctx.fillText('TAP!', target.x * w, target.y * h + 5);
        }
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (sub === 'stroop' || sub === 'math' || sub === 'simon') {
          const bw = (w - 48) / 2, topY = sub === 'simon' ? h * 0.48 : h * 0.52, rowH = sub === 'simon' ? 84 : 76;
          for (let i = 0; i < 4; i++) {
            const bx = 18 + (i % 2) * (bw + 12), by = topY + Math.floor(i / 2) * rowH;
            if (x >= bx && x <= bx + bw && y >= by && y <= by + 70) {
              if (sub === 'stroop') {
                if (COLS[i].n === prompt.answer) { score += 50; window.SFX.screwPop(); } else { score = Math.max(0, score - 20); window.SFX.bonk(); }
                nextPrompt();
              } else if (sub === 'math') {
                if (prompt.opts[i] === prompt.ans) { score += 50; window.SFX.screwPop(); } else { score = Math.max(0, score - 20); window.SFX.bonk(); }
                nextPrompt();
              } else {
                if (i === simonSeq[simonPos]) {
                  simonPos++; window.SFX.tick();
                  if (simonPos >= simonSeq.length) {
                    score += simonSeq.length * 40;
                    simonSeq.push(Math.floor(Math.random() * 4));
                    simonPos = 0; window.SFX.victory();
                  }
                } else {
                  simonPos = 0; window.SFX.bonk();
                }
              }
              api.setScore(score);
              break;
            }
          }
        } else {
          if (Math.hypot(x - target.x * w, y - target.y * h) <= 42) {
            score += 35; window.SFX.screwPop(); api.setScore(score); nextPrompt();
          }
        }
      },
    };
  };
})();
