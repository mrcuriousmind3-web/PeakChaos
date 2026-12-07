// Full Game Engines 31-38: Sudoku 9x9, Wordle, Battleship AI, Checkers AI, Flow Pipe, Tower Defense, Pac-Maze, Pinball
(function () {
  window.ArcadeEngines = window.ArcadeEngines || {};

  // 31. CYBER SUDOKU 9x9
  window.ArcadeEngines.sudoku = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const BASE = [
      [5,3,4,6,7,8,9,1,2],[6,7,2,1,9,5,3,4,8],[1,9,8,3,4,2,5,6,7],
      [8,5,9,7,6,1,4,2,3],[4,2,6,8,5,3,7,9,1],[7,1,3,9,2,4,8,5,6],
      [9,6,1,5,3,7,2,8,4],[2,8,7,4,1,9,6,3,5],[3,4,5,2,8,6,1,7,9]
    ];
    // Permute digits & rows within bands for fresh puzzle each run
    const perm = [1,2,3,4,5,6,7,8,9].sort(() => Math.random() - 0.5);
    const sol = BASE.map((row) => row.map((v) => perm[v - 1]));
    const grid = sol.map((row) => row.map((v) => (Math.random() < 0.45 ? v : 0)));
    const fixed = grid.map((row) => row.map((v) => v !== 0));
    let sel = { r: 0, c: 0 }, mistakes = 0, score = 0, over = false;

    const nums = [1,2,3,4,5,6,7,8,9].map((n) => ({
      label: String(n),
      act: () => {
        if (over || fixed[sel.r][sel.c]) return;
        if (sol[sel.r][sel.c] === n) {
          grid[sel.r][sel.c] = n;
          score += 50; api.setScore(score); window.SFX.screwPop();
          if (grid.every((r, ri) => r.every((v, ci) => v === sol[ri][ci]))) {
            over = true; window.SFX.victory(); api.end(score + 500);
          }
        } else {
          mistakes++; window.SFX.bonk();
          if (mistakes >= 3) { over = true; api.end(score); }
        }
      },
    }));
    api.setControls(nums.slice(0, 5));
    // Add second quick row via overlay inside canvas tap bottom!
    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 24, h - 240, 360), cs = size / 9;
        const ox = (w - size) * 0.5, oy = 68;
        for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
          const x = ox + c * cs, y = oy + r * cs;
          ctx.fillStyle = (sel.r === r && sel.c === c) ? 'rgba(34,211,238,0.28)' : fixed[r][c] ? '#1e293b' : '#0f172a';
          ctx.fillRect(x, y, cs, cs);
          ctx.strokeStyle = 'rgba(148,163,184,0.25)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, cs, cs);
          if (grid[r][c]) {
            ctx.fillStyle = fixed[r][c] ? '#f8fafc' : cfg.accent;
            ctx.font = `800 ${Math.floor(cs * 0.55)}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(grid[r][c]), x + cs * 0.5, y + cs * 0.54);
          }
        }
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
        for (let i = 0; i <= 9; i += 3) {
          ctx.beginPath(); ctx.moveTo(ox + i * cs, oy); ctx.lineTo(ox + i * cs, oy + size); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ox, oy + i * cs); ctx.lineTo(ox + size, oy + i * cs); ctx.stroke();
        }
        // Bottom 6..9 tap row on canvas
        const padY = oy + size + 16, bw = (size - 12) / 4;
        [6,7,8,9].forEach((n, i) => {
          const bx = ox + i * (bw + 4);
          ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(bx, padY, bw, 40, 10); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = '800 18px sans-serif';
          ctx.fillText(String(n), bx + bw * 0.5, padY + 21);
        });
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#fca5a5'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`Mistakes: ${mistakes}/3`, w * 0.5, padY + 60);
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 24, h - 240, 360), cs = size / 9;
        const ox = (w - size) * 0.5, oy = 68, padY = oy + size + 16;
        if (y >= padY && y <= padY + 42 && x >= ox && x <= ox + size) {
          const idx = Math.floor((x - ox) / ((size - 12) / 4 + 1));
          const n = 6 + Math.min(3, Math.max(0, idx));
          if (!fixed[sel.r][sel.c]) {
            if (sol[sel.r][sel.c] === n) {
              grid[sel.r][sel.c] = n; score += 50; api.setScore(score); window.SFX.screwPop();
              if (grid.every((r, ri) => r.every((v, ci) => v === sol[ri][ci]))) { over = true; window.SFX.victory(); api.end(score + 500); }
            } else { mistakes++; window.SFX.bonk(); if (mistakes >= 3) { over = true; api.end(score); } }
          }
          return;
        }
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r >= 0 && r < 9 && c >= 0 && c < 9) { sel = { r, c }; window.SFX.tick(); }
      },
    };
  };

  // 32. NEON WORDLE (5-LETTER WORD GUESS)
  window.ArcadeEngines.wordle = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const WORDS = ['CRANE','SLATE','BRICK','FLAME','GHOST','STORM','PLANT','WATER','SCREW','CHESS','PULSE','LASER','CYBER','SPARK','CROWN','TRAIL','DRIFT','GLASS','QUEST','BRAVE','TIGER','ORBIT','FROST','SHINE','PRISM','BLAZE','CLOUD','METAL','STONE','ROUND'];
    const target = WORDS[Math.floor(Math.random() * WORDS.length)];
    const guesses = [];
    let cur = '', over = false;
    const ROWS_KB = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
    api.setControls([
      { label: '⌫ DEL', act: () => { if (!over && cur.length) cur = cur.slice(0, -1); } },
      { label: 'ENTER ↵', act: () => submit() },
    ]);

    function submit() {
      if (over || cur.length < 5) return;
      guesses.push(cur);
      window.SFX.tick();
      if (cur === target) {
        over = true; window.SFX.victory();
        const sc = (7 - guesses.length) * 200;
        api.setScore(sc); api.end(sc);
      } else if (guesses.length >= 6) {
        over = true; window.SFX.bonk(); api.end(50);
      }
      cur = '';
    }

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const cs = Math.min(48, (w - 60) / 5);
        const ox = (w - cs * 5 - 16) * 0.5, oy = 70;
        for (let r = 0; r < 6; r++) {
          const word = r < guesses.length ? guesses[r] : (r === guesses.length ? cur : '');
          for (let c = 0; c < 5; c++) {
            const x = ox + c * (cs + 4), y = oy + r * (cs + 4);
            let fill = '#0f172a';
            if (r < guesses.length) {
              const ch = word[c];
              fill = ch === target[c] ? '#16a34a' : target.includes(ch) ? '#d97706' : '#334155';
            }
            ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, cs, cs, 8); ctx.fill();
            ctx.strokeStyle = 'rgba(148,163,184,0.3)'; ctx.stroke();
            if (word[c]) {
              ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.floor(cs * 0.5)}px sans-serif`;
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText(word[c], x + cs * 0.5, y + cs * 0.54);
            }
          }
        }
        // On-canvas QWERTY keyboard
        const ky0 = oy + 6 * (cs + 4) + 14;
        ROWS_KB.forEach((row, ri) => {
          const kw = Math.min(34, (w - 24) / row.length - 3);
          const rx = (w - row.length * (kw + 3)) * 0.5;
          for (let i = 0; i < row.length; i++) {
            const kx = rx + i * (kw + 3), ky = ky0 + ri * 40;
            ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(kx, ky, kw, 34, 6); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '800 13px sans-serif';
            ctx.fillText(row[i], kx + kw * 0.5, ky + 19);
          }
        });
        ctx.textBaseline = 'alphabetic';
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, cs = Math.min(48, (w - 60) / 5);
        const ky0 = 70 + 6 * (cs + 4) + 14;
        ROWS_KB.forEach((row, ri) => {
          const kw = Math.min(34, (w - 24) / row.length - 3);
          const rx = (w - row.length * (kw + 3)) * 0.5;
          const ky = ky0 + ri * 40;
          if (y >= ky && y <= ky + 34) {
            const i = Math.floor((x - rx) / (kw + 3));
            if (i >= 0 && i < row.length && cur.length < 5) {
              cur += row[i]; window.SFX.tick();
            }
          }
        });
      },
    };
  };

  // 33. BATTLESHIP NAVAL AI (8x8)
  window.ArcadeEngines.battleship = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const N = 8;
    const placeFleet = () => {
      const g = Array.from({ length: N }, () => Array(N).fill(0)); // 0 empty, 1 ship, 2 miss, 3 hit
      [4, 3, 3, 2, 2].forEach((len) => {
        for (let tries = 0; tries < 50; tries++) {
          const horiz = Math.random() < 0.5;
          const r = Math.floor(Math.random() * (horiz ? N : N - len + 1));
          const c = Math.floor(Math.random() * (horiz ? N - len + 1 : N));
          let ok = true;
          for (let k = 0; k < len; k++) if (g[r + (horiz ? 0 : k)][c + (horiz ? k : 0)] !== 0) ok = false;
          if (ok) { for (let k = 0; k < len; k++) g[r + (horiz ? 0 : k)][c + (horiz ? k : 0)] = 1; break; }
        }
      });
      return g;
    };
    const enemy = placeFleet(), player = placeFleet();
    let score = 0, over = false, msg = 'Tap Enemy Radar to Fire!';
    api.setControls([]);

    function aiFire() {
      const cand = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (player[r][c] < 2) cand.push([r, c]);
      if (!cand.length) return;
      const [r, c] = cand[Math.floor(Math.random() * cand.length)];
      player[r][c] = player[r][c] === 1 ? 3 : 2;
      if (player.flat().filter((v) => v === 1).length === 0) { over = true; window.SFX.bonk(); api.end(score); }
    }

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 28, (h - 210) * 0.5, 250), cs = size / N;
        const ox = (w - size) * 0.5;
        const drawGrid = (g, oy, hideShips, label) => {
          ctx.fillStyle = '#94a3b8'; ctx.font = '800 11px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(label, w * 0.5, oy - 6);
          for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
            const v = g[r][c], x = ox + c * cs, y = oy + r * cs;
            ctx.fillStyle = v === 3 ? '#ef4444' : v === 2 ? '#334155' : (v === 1 && !hideShips) ? '#22d3ee' : '#0f172a';
            ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
            ctx.strokeStyle = 'rgba(148,163,184,0.2)'; ctx.strokeRect(x + 1, y + 1, cs - 2, cs - 2);
          }
        };
        drawGrid(enemy, 76, true, `ENEMY RADAR — ${msg}`);
        drawGrid(player, 76 + size + 30, false, 'YOUR FLEET');
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 28, (h - 210) * 0.5, 250), cs = size / N;
        const ox = (w - size) * 0.5, oy = 76;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= N || c < 0 || c >= N || enemy[r][c] >= 2) return;
        if (enemy[r][c] === 1) {
          enemy[r][c] = 3; score += 100; msg = 'DIRECT HIT!'; window.SFX.clank(1.2); api.setScore(score);
          if (enemy.flat().filter((v) => v === 1).length === 0) { over = true; window.SFX.victory(); api.end(score + 500); return; }
        } else {
          enemy[r][c] = 2; msg = 'SPLASH (MISS)'; window.SFX.splash();
        }
        aiFire();
      },
    };
  };

  // 34. NEON CHECKERS / DRAUGHTS AI (8x8)
  window.ArcadeEngines.checkers = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const b = Array.from({ length: 8 }, (_, r) =>
      Array.from({ length: 8 }, (_, c) => {
        if ((r + c) % 2 === 1 && r < 3) return { p: 2, k: false };
        if ((r + c) % 2 === 1 && r > 4) return { p: 1, k: false };
        return null;
      })
    );
    let sel = null, score = 0, over = false;
    api.setControls([]);

    function movesFor(r, c) {
      const pc = b[r][c]; if (!pc) return [];
      const dirs = pc.k ? [[-1,-1],[-1,1],[1,-1],[1,1]] : (pc.p === 1 ? [[-1,-1],[-1,1]] : [[1,-1],[1,1]]);
      const out = [];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          if (!b[nr][nc]) out.push({ tr: nr, tc: nc });
          else if (b[nr][nc].p !== pc.p) {
            const jr = nr + dr, jc = nc + dc;
            if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !b[jr][jc]) out.push({ tr: jr, tc: jc, cap: [nr, nc] });
          }
        }
      }
      return out;
    }

    function apply(fr, fc, m) {
      const pc = b[fr][fc];
      b[m.tr][m.tc] = pc; b[fr][fc] = null;
      if (m.cap) { b[m.cap[0]][m.cap[1]] = null; if (pc.p === 1) score += 100; }
      if ((pc.p === 1 && m.tr === 0) || (pc.p === 2 && m.tr === 7)) pc.k = true;
    }

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 24, h - 180, 380), cs = size / 8;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        const mvs = sel ? movesFor(sel.r, sel.c) : [];
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#334155' : '#0f172a';
          ctx.fillRect(ox + c * cs, oy + r * cs, cs, cs);
          if (mvs.some((m) => m.tr === r && m.tc === c)) {
            ctx.fillStyle = 'rgba(34,211,238,0.4)';
            ctx.beginPath(); ctx.arc(ox + (c + 0.5) * cs, oy + (r + 0.5) * cs, cs * 0.2, 0, Math.PI * 2); ctx.fill();
          }
          const pc = b[r][c];
          if (pc) {
            ctx.fillStyle = pc.p === 1 ? cfg.accent : '#ec4899';
            ctx.beginPath(); ctx.arc(ox + (c + 0.5) * cs, oy + (r + 0.5) * cs, cs * 0.36, 0, Math.PI * 2); ctx.fill();
            if (pc.k) { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.stroke(); }
          }
        }
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 24, h - 180, 380), cs = size / 8;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= 8 || c < 0 || c >= 8) return;
        if (sel) {
          const mv = movesFor(sel.r, sel.c).find((m) => m.tr === r && m.tc === c);
          if (mv) {
            apply(sel.r, sel.c, mv); sel = null; window.SFX.clank(0.7); api.setScore(score);
            // AI turn
            setTimeout(() => {
              const all = [];
              for (let rr = 0; rr < 8; rr++) for (let cc = 0; cc < 8; cc++) {
                if (b[rr][cc] && b[rr][cc].p === 2) movesFor(rr, cc).forEach((m) => all.push({ rr, cc, m }));
              }
              if (!all.length) { over = true; window.SFX.victory(); api.end(score + 500); return; }
              all.sort((a, z) => (z.m.cap ? 1 : 0) - (a.m.cap ? 1 : 0));
              const pick = all[0];
              apply(pick.rr, pick.cc, pick.m); window.SFX.tick();
            }, 180);
            return;
          }
        }
        sel = b[r][c] && b[r][c].p === 1 ? { r, c } : null;
      },
    };
  };

  // 35. FLOW PIPE CONNECT (MULTI-LEVEL)
  window.ArcadeEngines.flow = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const LEVELS = [
      { n: 5, pairs: [{ c: '#ef4444', a: [0,0], b: [4,1] }, { c: '#22d3ee', a: [0,2], b: [3,2] }, { c: '#84cc16', a: [0,4], b: [4,3] }, { c: '#f59e0b', a: [1,1], b: [4,4] }] },
      { n: 5, pairs: [{ c: '#ef4444', a: [0,0], b: [4,4] }, { c: '#22d3ee', a: [0,4], b: [3,1] }, { c: '#ec4899', a: [1,2], b: [4,0] }, { c: '#84cc16', a: [2,3], b: [4,2] }] },
    ];
    let lvlIdx = 0, paths = [], grid = [], activeCol = -1, score = 0;
    function load(idx) {
      lvlIdx = idx % LEVELS.length;
      const L = LEVELS[lvlIdx];
      grid = Array.from({ length: L.n }, () => Array(L.n).fill(-1));
      paths = L.pairs.map(() => []);
    }
    load(0);
    api.setControls([{ label: 'Reset Pipe', act: () => load(lvlIdx) }]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight, L = LEVELS[lvlIdx];
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 28, h - 180, 360), cs = size / L.n;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        for (let r = 0; r < L.n; r++) for (let c = 0; c < L.n; c++) {
          ctx.strokeStyle = 'rgba(148,163,184,0.2)'; ctx.strokeRect(ox + c * cs, oy + r * cs, cs, cs);
        }
        paths.forEach((p, idx) => {
          if (p.length < 2) return;
          ctx.strokeStyle = L.pairs[idx].c; ctx.lineWidth = cs * 0.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath();
          p.forEach(([r, c], i) => {
            const px = ox + (c + 0.5) * cs, py = oy + (r + 0.5) * cs;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
          ctx.stroke();
        });
        L.pairs.forEach((pr) => {
          [pr.a, pr.b].forEach(([r, c]) => {
            ctx.fillStyle = pr.c;
            ctx.beginPath(); ctx.arc(ox + (c + 0.5) * cs, oy + (r + 0.5) * cs, cs * 0.34, 0, Math.PI * 2); ctx.fill();
          });
        });
      },
      onDown(x, y) {
        const w = canvas.clientWidth, h = canvas.clientHeight, L = LEVELS[lvlIdx];
        const size = Math.min(w - 28, h - 180, 360), cs = size / L.n;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        const idx = L.pairs.findIndex((pr) => (pr.a[0] === r && pr.a[1] === c) || (pr.b[0] === r && pr.b[1] === c));
        if (idx !== -1) {
          activeCol = idx;
          paths[idx].forEach(([pr, pc]) => (grid[pr][pc] = -1));
          paths[idx] = [[r, c]]; grid[r][c] = idx;
        }
      },
      onDrag(x, y) {
        if (activeCol === -1) return;
        const w = canvas.clientWidth, h = canvas.clientHeight, L = LEVELS[lvlIdx];
        const size = Math.min(w - 28, h - 180, 360), cs = size / L.n;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= L.n || c < 0 || c >= L.n) return;
        const p = paths[activeCol], last = p[p.length - 1];
        if (Math.abs(r - last[0]) + Math.abs(c - last[1]) === 1 && grid[r][c] === -1) {
          p.push([r, c]); grid[r][c] = activeCol; window.SFX.tick();
        }
      },
      onUp() {
        if (activeCol === -1) return;
        const L = LEVELS[lvlIdx];
        const solved = L.pairs.every((pr, i) => {
          const p = paths[i]; if (p.length < 2) return false;
          const s = p[0], e = p[p.length - 1];
          return ((s[0] === pr.a[0] && s[1] === pr.a[1] && e[0] === pr.b[0] && e[1] === pr.b[1]) ||
                  (s[0] === pr.b[0] && s[1] === pr.b[1] && e[0] === pr.a[0] && e[1] === pr.a[1]));
        });
        activeCol = -1;
        if (solved) { score += 300; api.setScore(score); window.SFX.victory(); load(lvlIdx + 1); }
      },
    };
  };

  // 36. CYBER TOWER DEFENSE
  window.ArcadeEngines.towerdef = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const PATH = [[0.1,0.22],[0.82,0.22],[0.82,0.48],[0.18,0.48],[0.18,0.74],[0.9,0.74]];
    const turrets = [], enemies = [], shots = [];
    let gold = 120, lives = 10, wave = 1, spawnT = 0.6, score = 0, over = false;
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = Math.max(0.45, 1.3 - wave * 0.08);
          enemies.push({ seg: 0, t: 0, hp: 2 + wave, x: PATH[0][0] * w, y: PATH[0][1] * h });
        }
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          const a = PATH[e.seg], b = PATH[e.seg + 1];
          if (!b) { lives--; enemies.splice(i, 1); if (lives <= 0) { over = true; api.end(score); } continue; }
          const dx = (b[0] - a[0]) * w, dy = (b[1] - a[1]) * h;
          const d = Math.hypot(dx, dy) || 1;
          e.t += (85 * dt) / d;
          if (e.t >= 1) { e.seg++; e.t = 0; }
          const curA = PATH[e.seg], curB = PATH[e.seg + 1] || curA;
          e.x = (curA[0] + (curB[0] - curA[0]) * e.t) * w;
          e.y = (curA[1] + (curB[1] - curA[1]) * e.t) * h;
        }
        for (const tu of turrets) {
          tu.cd -= dt;
          if (tu.cd <= 0 && enemies.length) {
            const target = enemies.find((e) => Math.hypot(e.x - tu.x * w, e.y - tu.y * h) < 130);
            if (target) {
              tu.cd = 0.55;
              shots.push({ x: tu.x * w, y: tu.y * h, target });
              window.SFX.tick();
            }
          }
        }
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          const dx = s.target.x - s.x, dy = s.target.y - s.y, d = Math.hypot(dx, dy) || 1;
          s.x += (dx / d) * 380 * dt; s.y += (dy / d) * 380 * dt;
          if (d < 14) {
            s.target.hp--;
            shots.splice(i, 1);
            if (s.target.hp <= 0) {
              const ei = enemies.indexOf(s.target);
              if (ei !== -1) { enemies.splice(ei, 1); gold += 15; score += 30; if (score % 300 === 0) wave++; api.setScore(score); }
            }
          }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); PATH.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0] * w, p[1] * h) : ctx.lineTo(p[0] * w, p[1] * h))); ctx.stroke();
        ctx.fillStyle = cfg.accent;
        for (const tu of turrets) { ctx.beginPath(); ctx.arc(tu.x * w, tu.y * h, 14, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#ef4444';
        for (const e of enemies) { ctx.beginPath(); ctx.arc(e.x, e.y, 10, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#fbbf24';
        for (const s of shots) { ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#cbd5e1'; ctx.font = '800 12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`GOLD: ${gold} (Turret=50)  •  LIVES: ${lives}  •  TAP TO PLACE`, w * 0.5, h - 62);
      },
      onTap(x, y) {
        if (over || gold < 50) return;
        gold -= 50;
        turrets.push({ x: x / canvas.clientWidth, y: y / canvas.clientHeight, cd: 0 });
        window.SFX.screwPop();
      },
    };
  };

  // 37. PAC-MAZE ARCADE
  window.ArcadeEngines.pacmaze = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const MAP = [
      '###########',
      '#....#....#',
      '#.##.#.##.#',
      '#.........#',
      '###.#.#.###',
      '#.........#',
      '#.##.#.##.#',
      '#....#....#',
      '###########',
    ];
    const R = MAP.length, C = MAP[0].length;
    const dots = MAP.map((row) => row.split('').map((ch) => ch === '.'));
    let pac = { r: 3, c: 5 }, dir = [0, 1], ghosts = [{ r: 1, c: 1 }, { r: 7, c: 9 }], t = 0, score = 0, over = false;
    api.setControls([
      { label: '◀', act: () => { dir = [0, -1]; } },
      { label: '▲', act: () => { dir = [-1, 0]; } },
      { label: '▼', act: () => { dir = [1, 0]; } },
      { label: '▶', act: () => { dir = [0, 1]; } },
    ]);

    return {
      update(dt) {
        if (over) return;
        t += dt; if (t < 0.2) return; t = 0;
        const nr = pac.r + dir[0], nc = pac.c + dir[1];
        if (MAP[nr] && MAP[nr][nc] !== '#') { pac = { r: nr, c: nc }; }
        if (dots[pac.r][pac.c]) {
          dots[pac.r][pac.c] = false; score += 20; api.setScore(score); window.SFX.tick();
          if (dots.flat().every((d) => !d)) { over = true; window.SFX.victory(); api.end(score + 500); return; }
        }
        ghosts.forEach((g) => {
          const opts = [[0,1],[0,-1],[1,0],[-1,0]].filter(([dr, dc]) => MAP[g.r + dr][g.c + dc] !== '#');
          opts.sort((a, b) => Math.hypot(g.r + a[0] - pac.r, g.c + a[1] - pac.c) - Math.hypot(g.r + b[0] - pac.r, g.c + b[1] - pac.c));
          const mv = Math.random() < 0.7 ? opts[0] : opts[Math.floor(Math.random() * opts.length)];
          g.r += mv[0]; g.c += mv[1];
          if (g.r === pac.r && g.c === pac.c) { over = true; window.SFX.bonk(); api.end(score); }
        });
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const cs = Math.min((w - 20) / C, (h - 180) / R);
        const ox = (w - cs * C) * 0.5, oy = (h - cs * R) * 0.48;
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
          if (MAP[r][c] === '#') { ctx.fillStyle = '#1e3a8a'; ctx.fillRect(ox + c * cs, oy + r * cs, cs - 1, cs - 1); }
          else if (dots[r][c]) { ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(ox + (c + 0.5) * cs, oy + (r + 0.5) * cs, 3, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(ox + (pac.c + 0.5) * cs, oy + (pac.r + 0.5) * cs, cs * 0.36, 0.25, Math.PI * 1.85); ctx.lineTo(ox + (pac.c + 0.5) * cs, oy + (pac.r + 0.5) * cs); ctx.fill();
        ctx.fillStyle = '#ec4899';
        ghosts.forEach((g) => { ctx.beginPath(); ctx.arc(ox + (g.c + 0.5) * cs, oy + (g.r + 0.5) * cs, cs * 0.36, 0, Math.PI * 2); ctx.fill(); });
      },
      onSwipe(dx, dy) {
        if (Math.abs(dx) > Math.abs(dy)) dir = dx > 0 ? [0, 1] : [0, -1];
        else dir = dy > 0 ? [1, 0] : [-1, 0];
      },
    };
  };

  // 38. NEON PINBALL
  window.ArcadeEngines.pinball = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let bx = 0.72, by = 0.35, vx = -140, vy = 80, score = 0, balls = 3, flipL = false, flipR = false, over = false;
    const bumpers = [{ x: 0.35, y: 0.32, r: 24 }, { x: 0.65, y: 0.32, r: 24 }, { x: 0.5, y: 0.46, r: 26 }];
    api.setControls([
      { label: '◀ FLIP L', act: () => { flipL = true; setTimeout(() => (flipL = false), 180); } },
      { label: 'FLIP R ▶', act: () => { flipR = true; setTimeout(() => (flipR = false), 180); } },
    ]);

    return {
      update(dt) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        vy += 640 * dt;
        let x = bx * w + vx * dt, y = by * h + vy * dt;
        if (x < 18) { x = 18; vx = Math.abs(vx) * 0.9; }
        if (x > w - 18) { x = w - 18; vx = -Math.abs(vx) * 0.9; }
        if (y < 70) { y = 70; vy = Math.abs(vy) * 0.9; }
        for (const bp of bumpers) {
          const px = bp.x * w, py = bp.y * h, d = Math.hypot(x - px, y - py);
          if (d < bp.r + 10) {
            const nx = (x - px) / (d || 1), ny = (y - py) / (d || 1);
            x = px + nx * (bp.r + 10); y = py + ny * (bp.r + 10);
            vx = nx * 420; vy = ny * 420;
            score += 50; api.setScore(score); window.SFX.clank(1.1);
          }
        }
        // Flippers bounce zone
        if (y > h - 115 && y < h - 85) {
          if (x < w * 0.48 && (flipL || vy > 0)) { vy = flipL ? -580 : -280; vx += 140; window.SFX.whoosh(); }
          else if (x > w * 0.52 && (flipR || vy > 0)) { vy = flipR ? -580 : -280; vx -= 140; window.SFX.whoosh(); }
        }
        if (y > h - 55) {
          balls--;
          if (balls <= 0) { over = true; api.end(score); return; }
          x = w * 0.7; y = h * 0.25; vx = -120; vy = 50;
        }
        bx = x / w; by = y / h;
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        bumpers.forEach((bp) => {
          ctx.fillStyle = cfg.accent; ctx.beginPath(); ctx.arc(bp.x * w, bp.y * h, bp.r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(w * 0.22, h - 105); ctx.lineTo(w * 0.46, flipL ? h - 132 : h - 92); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(w * 0.78, h - 105); ctx.lineTo(w * 0.54, flipR ? h - 132 : h - 92); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx * w, by * h, 10, 0, Math.PI * 2); ctx.fill();
      },
      onTap(x) {
        if (x < canvas.clientWidth * 0.5) { flipL = true; setTimeout(() => (flipL = false), 180); }
        else { flipR = true; setTimeout(() => (flipR = false), 180); }
      },
    };
  };
})();
