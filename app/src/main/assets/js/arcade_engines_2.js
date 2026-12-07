// Modern Arcade Engines 6-10: Runner, Match-3, Minesweeper, Flappy Flight, Bubble Shooter
(function () {
  window.ArcadeEngines = window.ArcadeEngines || {};

  // 6. NEON RUNNER / GEOMETRY DASH
  window.ArcadeEngines.runner = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let py = 0, vy = 0, gravDir = 1, jumps = 0, score = 0, spawnT = 0.8, over = false;
    const spikes = [];
    const grav = cfg.lowGrav ? 720 : 1280;
    api.setControls([]);

    function doJump() {
      if (over) return;
      if (cfg.gravityFlip) {
        gravDir *= -1;
        window.SFX.whoosh();
      } else if (jumps < (cfg.doubleJump ? 2 : 1)) {
        vy = -480;
        jumps++;
        window.SFX.whoosh();
      }
    }

    return {
      update(dt) {
        if (over) return;
        const h = canvas.clientHeight;
        const floorY = h - 90, ceilY = 90;
        score += Math.floor(dt * 60);
        api.setScore(score);

        vy += grav * gravDir * dt;
        py += vy * dt;
        if (py >= 0 && gravDir > 0) { py = 0; vy = 0; jumps = 0; }
        const maxUp = -(floorY - ceilY);
        if (py <= maxUp && gravDir < 0) { py = maxUp; vy = 0; jumps = 0; }

        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = 0.85 + Math.random() * 0.7;
          const topSide = cfg.gravityFlip && Math.random() < 0.5;
          spikes.push({ x: canvas.clientWidth + 30, top: topSide, h: 28 + Math.random() * 18 });
        }
        const playerX = 76;
        const playerScreenY = floorY + py;
        for (let i = spikes.length - 1; i >= 0; i--) {
          const sp = spikes[i];
          sp.x -= (cfg.speed || 260) * dt;
          const sy = sp.top ? ceilY + sp.h * 0.5 : floorY - sp.h * 0.5;
          if (Math.abs(sp.x - playerX) < 20 && Math.abs(sy - playerScreenY) < 22) {
            over = true; window.SFX.bonk(); api.end(score); return;
          }
          if (sp.x < -40) spikes.splice(i, 1);
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const floorY = h - 90, ceilY = 90;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = cfg.accent; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, floorY + 14); ctx.lineTo(w, floorY + 14); ctx.stroke();
        if (cfg.gravityFlip) {
          ctx.beginPath(); ctx.moveTo(0, ceilY - 14); ctx.lineTo(w, ceilY - 14); ctx.stroke();
        }
        ctx.fillStyle = cfg.accent;
        ctx.fillRect(62, floorY + py - 14, 28, 28);
        ctx.fillStyle = '#ef4444';
        for (const sp of spikes) {
          ctx.beginPath();
          if (sp.top) {
            ctx.moveTo(sp.x - 12, ceilY - 14); ctx.lineTo(sp.x + 12, ceilY - 14); ctx.lineTo(sp.x, ceilY - 14 + sp.h);
          } else {
            ctx.moveTo(sp.x - 12, floorY + 14); ctx.lineTo(sp.x + 12, floorY + 14); ctx.lineTo(sp.x, floorY + 14 - sp.h);
          }
          ctx.closePath(); ctx.fill();
        }
      },
      onTap() { doJump(); },
    };
  };

  // 7. MATCH-3 GEMS
  window.ArcadeEngines.match3 = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const N = cfg.size || 6, NC = cfg.colors || 5;
    const COLS = ['#ef4444','#22d3ee','#f59e0b','#84cc16','#ec4899','#a855f7'];
    let grid = Array.from({ length: N }, () => Array.from({ length: N }, () => Math.floor(Math.random() * NC)));
    let sel = null, score = 0, timeLeft = cfg.timed || 0, over = false;
    api.setControls([]);

    function resolve() {
      let changed = false;
      const mark = Array.from({ length: N }, () => Array(N).fill(false));
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const v = grid[r][c];
          if (c <= N - 3 && grid[r][c + 1] === v && grid[r][c + 2] === v) {
            mark[r][c] = mark[r][c + 1] = mark[r][c + 2] = true; changed = true;
          }
          if (r <= N - 3 && grid[r + 1][c] === v && grid[r + 2][c] === v) {
            mark[r][c] = mark[r + 1][c] = mark[r + 2][c] = true; changed = true;
          }
        }
      }
      if (!changed) return false;
      for (let c = 0; c < N; c++) {
        const col = [];
        for (let r = N - 1; r >= 0; r--) if (!mark[r][c]) col.push(grid[r][c]); else score += 20;
        while (col.length < N) col.push(Math.floor(Math.random() * NC));
        for (let r = N - 1; r >= 0; r--) grid[r][c] = col[N - 1 - r];
      }
      window.SFX.splash();
      api.setScore(score);
      return true;
    }
    while (resolve()) {}
    score = 0; api.setScore(0);

    return {
      update(dt) {
        if (over) return;
        if (cfg.timed) {
          timeLeft -= dt;
          if (timeLeft <= 0) { over = true; api.end(score); }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 28, h - 180, 380);
        const cs = size / N, ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const x = ox + c * cs, y = oy + r * cs;
            ctx.fillStyle = COLS[grid[r][c]];
            ctx.beginPath();
            ctx.arc(x + cs * 0.5, y + cs * 0.5, cs * 0.36, 0, Math.PI * 2);
            ctx.fill();
            if (sel && sel.r === r && sel.c === c) {
              ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
              ctx.strokeRect(x + 2, y + 2, cs - 4, cs - 4);
            }
          }
        }
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 28, h - 180, 380);
        const cs = size / N, ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= N || c < 0 || c >= N) return;
        if (!sel) { sel = { r, c }; window.SFX.tick(); return; }
        if (Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1) {
          const tmp = grid[r][c]; grid[r][c] = grid[sel.r][sel.c]; grid[sel.r][sel.c] = tmp;
          if (!resolve()) {
            grid[sel.r][sel.c] = grid[r][c]; grid[r][c] = tmp;
            window.SFX.bonk();
          } else {
            while (resolve()) {}
          }
        }
        sel = null;
      },
    };
  };

  // 8. CYBER MINESWEEPER
  window.ArcadeEngines.mines = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const R = cfg.rows || 9, C = cfg.cols || 8, M = cfg.mines || 10;
    let flagMode = false, first = true, over = false, score = 0;
    const grid = Array.from({ length: R }, () => Array.from({ length: C }, () => ({ mine: false, rev: false, flag: false, adj: 0 })));
    api.setControls([{ label: '🚩 Flag Mode: OFF', act: (btn) => { flagMode = !flagMode; btn.textContent = `🚩 Flag Mode: ${flagMode ? 'ON' : 'OFF'}`; } }]);

    function plant(sr, sc) {
      let left = M;
      while (left > 0) {
        const r = Math.floor(Math.random() * R), c = Math.floor(Math.random() * C);
        if (!grid[r][c].mine && !(r === sr && c === sc)) { grid[r][c].mine = true; left--; }
      }
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        let cnt = 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < R && nc >= 0 && nc < C && grid[nr][nc].mine) cnt++;
        }
        grid[r][c].adj = cnt;
      }
    }

    function reveal(r, c) {
      if (r < 0 || r >= R || c < 0 || c >= C || grid[r][c].rev || grid[r][c].flag) return;
      grid[r][c].rev = true;
      if (grid[r][c].mine) { over = true; window.SFX.bonk(); api.end(score); return; }
      score += 10; api.setScore(score);
      if (grid[r][c].adj === 0) {
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) reveal(r + dr, c + dc);
      }
    }

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const cs = Math.floor(Math.min((w - 28) / C, (h - 180) / R));
        const ox = (w - cs * C) * 0.5, oy = 70;
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
          const cell = grid[r][c], x = ox + c * cs, y = oy + r * cs;
          ctx.fillStyle = cell.rev ? (cell.mine ? '#ef4444' : '#0f172a') : '#1e293b';
          ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
          ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.strokeRect(x + 1, y + 1, cs - 2, cs - 2);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${Math.floor(cs * 0.48)}px sans-serif`;
          if (cell.flag && !cell.rev) { ctx.fillStyle = '#f59e0b'; ctx.fillText('⚑', x + cs * 0.5, y + cs * 0.54); }
          else if (cell.rev && !cell.mine && cell.adj > 0) { ctx.fillStyle = cfg.accent; ctx.fillText(String(cell.adj), x + cs * 0.5, y + cs * 0.54); }
        }
        ctx.textBaseline = 'alphabetic';
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const cs = Math.floor(Math.min((w - 28) / C, (h - 180) / R));
        const ox = (w - cs * C) * 0.5, oy = 70;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= R || c < 0 || c >= C) return;
        if (flagMode) { grid[r][c].flag = !grid[r][c].flag; window.SFX.tick(); return; }
        if (first) { first = false; plant(r, c); }
        reveal(r, c);
        window.SFX.tick();
        if (!over && grid.flat().filter((cl) => !cl.mine && !cl.rev).length === 0) {
          over = true; window.SFX.victory(); api.end(score + 500);
        }
      },
    };
  };

  // 9. ONE-TAP FLIGHT / CYBER FLAP
  window.ArcadeEngines.flappy = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let by = 240, vy = 0, score = 0, spawnT = 0.6, over = false;
    const pipes = [];
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        vy += (cfg.gravity || 840) * dt;
        by += vy * dt;
        if (by < 56 || by > h - 20) { over = true; api.end(score); return; }
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = 1.65;
          const gapY = 140 + Math.random() * (h - 280);
          pipes.push({ x: w + 30, gapY, scored: false });
        }
        for (let i = pipes.length - 1; i >= 0; i--) {
          const p = pipes[i];
          p.x -= (cfg.speed || 180) * dt;
          if (!p.scored && p.x < 72) { p.scored = true; score += 10; window.SFX.screwPop(); api.setScore(score); }
          const gap = cfg.gap || 140;
          if (Math.abs(p.x - 72) < 26 && (by < p.gapY - gap * 0.5 || by > p.gapY + gap * 0.5)) {
            over = true; window.SFX.bonk(); api.end(score); return;
          }
          if (p.x < -50) pipes.splice(i, 1);
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const gap = cfg.gap || 140;
        ctx.fillStyle = cfg.accent;
        for (const p of pipes) {
          ctx.fillRect(p.x - 22, 0, 44, p.gapY - gap * 0.5);
          ctx.fillRect(p.x - 22, p.gapY + gap * 0.5, 44, h);
        }
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(72, by, 14, 0, Math.PI * 2); ctx.fill();
      },
      onTap() { if (!over) { vy = -330; window.SFX.whoosh(); } },
    };
  };

  // 10. ORB / BUBBLE SHOOTER
  window.ArcadeEngines.bubble = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const COLS = ['#ef4444','#22d3ee','#f59e0b','#84cc16','#ec4899','#a855f7'];
    const NC = cfg.colors || 5, C = 8;
    const grid = Array.from({ length: 10 }, (_, r) =>
      Array.from({ length: C }, () => (r < 4 ? Math.floor(Math.random() * NC) : -1))
    );
    let nextCol = Math.floor(Math.random() * NC), shot = null, score = 0, over = false;
    api.setControls([]);

    function popCluster(sr, sc, col) {
      const seen = new Set(), stack = [[sr, sc]], group = [];
      while (stack.length) {
        const [r, c] = stack.pop();
        const k = r + ',' + c;
        if (seen.has(k) || r < 0 || r >= 10 || c < 0 || c >= C || grid[r][c] !== col) continue;
        seen.add(k); group.push([r, c]);
        stack.push([r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]);
      }
      if (group.length >= 3) {
        group.forEach(([r, c]) => (grid[r][c] = -1));
        score += group.length * 30;
        window.SFX.splash();
        api.setScore(score);
      }
    }

    return {
      update(dt) {
        if (over || !shot) return;
        const w = canvas.clientWidth, rOrb = Math.min(20, (w - 24) / (C * 2));
        const ox = (w - C * rOrb * 2) * 0.5;
        shot.x += shot.vx * dt; shot.y += shot.vy * dt;
        if (shot.x < ox + rOrb || shot.x > w - ox - rOrb) shot.vx *= -1;
        let hit = shot.y <= 76 + rOrb;
        if (!hit) {
          for (let r = 0; r < 10; r++) for (let c = 0; c < C; c++) {
            if (grid[r][c] === -1) continue;
            const gx = ox + (c * 2 + 1) * rOrb, gy = 76 + (r * 2 + 1) * rOrb;
            if (Math.hypot(shot.x - gx, shot.y - gy) <= rOrb * 1.85) hit = true;
          }
        }
        if (hit) {
          const c = Math.max(0, Math.min(C - 1, Math.floor((shot.x - ox) / (rOrb * 2))));
          const r = Math.max(0, Math.min(9, Math.floor((shot.y - 76) / (rOrb * 2))));
          grid[r][c] = shot.col;
          popCluster(r, c, shot.col);
          shot = null;
          if (grid[9].some((v) => v !== -1)) { over = true; api.end(score); }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const rOrb = Math.min(20, (w - 24) / (C * 2));
        const ox = (w - C * rOrb * 2) * 0.5;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        for (let r = 0; r < 10; r++) for (let c = 0; c < C; c++) {
          if (grid[r][c] === -1) continue;
          ctx.fillStyle = COLS[grid[r][c]];
          ctx.beginPath(); ctx.arc(ox + (c * 2 + 1) * rOrb, 76 + (r * 2 + 1) * rOrb, rOrb - 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = COLS[nextCol];
        ctx.beginPath(); ctx.arc(w * 0.5, h - 75, rOrb, 0, Math.PI * 2); ctx.fill();
        if (shot) {
          ctx.fillStyle = COLS[shot.col];
          ctx.beginPath(); ctx.arc(shot.x, shot.y, rOrb - 2, 0, Math.PI * 2); ctx.fill();
        }
      },
      onTap(x, y) {
        if (over || shot) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const dx = x - w * 0.5, dy = Math.min(-40, y - (h - 75));
        const d = Math.hypot(dx, dy);
        shot = { x: w * 0.5, y: h - 75, vx: (dx / d) * 560, vy: (dy / d) * 560, col: nextCol };
        nextCol = Math.floor(Math.random() * NC);
        window.SFX.whoosh();
      },
    };
  };
})();
