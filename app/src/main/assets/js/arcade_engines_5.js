// Modern Arcade Engines 23-30: Color Switch, Lights Out, Memory, Othello AI, Plinko, Sokoban, Blackjack, Whack-a-Bot
(function () {
  window.ArcadeEngines = window.ArcadeEngines || {};

  // 23. COLOR SWITCH ORBIT
  window.ArcadeEngines.colorswitch = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const COLS = ['#22d3ee', '#ec4899', '#f59e0b', '#84cc16'];
    let by = 0.72, vy = 0, myCol = 0, ringY = 0.35, ringAng = 0, score = 0, over = false;
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        const h = canvas.clientHeight;
        ringAng += (cfg.ringSpeed || 2.2) * dt;
        vy += 760 * dt;
        by += (vy * dt) / h;
        if (by > 0.88) { over = true; api.end(score); return; }
        if (Math.abs(by - ringY) * h < 12 && Math.abs((by - ringY) * h) < 70) {
          // Check crossing top/bottom arc of ring (radius 64)
        }
        if (by < ringY - 0.14) {
          score += 50; api.setScore(score); window.SFX.screwPop();
          myCol = Math.floor(Math.random() * 4);
          by = 0.72; vy = -120;
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight, cx = w * 0.5, cy = ringY * h;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = COLS[i]; ctx.lineWidth = 12;
          ctx.beginPath(); ctx.arc(cx, cy, 62, ringAng + i * Math.PI * 0.5, ringAng + (i + 1) * Math.PI * 0.5); ctx.stroke();
        }
        ctx.fillStyle = COLS[myCol];
        ctx.beginPath(); ctx.arc(cx, by * h, 11, 0, Math.PI * 2); ctx.fill();
      },
      onTap() { if (!over) { vy = -340; window.SFX.whoosh(); } },
    };
  };

  // 24. LIGHTS OUT MATRIX
  window.ArcadeEngines.lightsout = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const N = cfg.size || 4;
    const grid = Array.from({ length: N }, () => Array(N).fill(false));
    let moves = 0, over = false;
    function toggle(r, c) {
      [[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr, dc]) => {
        if (r + dr >= 0 && r + dr < N && c + dc >= 0 && c + dc < N) grid[r + dr][c + dc] = !grid[r + dr][c + dc];
      });
    }
    for (let k = 0; k < 8; k++) toggle(Math.floor(Math.random() * N), Math.floor(Math.random() * N));
    api.setControls([]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 32, h - 180, 360), cs = size / N;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          ctx.fillStyle = grid[r][c] ? cfg.accent : '#1e293b';
          ctx.beginPath(); ctx.roundRect(ox + c * cs + 4, oy + r * cs + 4, cs - 8, cs - 8, 12); ctx.fill();
        }
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 32, h - 180, 360), cs = size / N;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= N || c < 0 || c >= N) return;
        toggle(r, c); moves++; window.SFX.tick(); api.setScore(moves);
        if (grid.every((row) => row.every((v) => !v))) {
          over = true; window.SFX.victory(); api.end(Math.max(100, 1000 - moves * 20));
        }
      },
    };
  };

  // 25. CYBER MEMORY PAIRS
  window.ArcadeEngines.memory = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const N = 4;
    const SYMS = ['★','◆','▲','●','⚡','✿','❖','✦'];
    const deck = [...SYMS, ...SYMS].sort(() => Math.random() - 0.5).map((s) => ({ s, open: false, done: false }));
    let pick = [], lock = false, score = 0, over = false;
    api.setControls([]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 28, h - 180, 360), cs = size / N;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        deck.forEach((card, i) => {
          const r = Math.floor(i / N), c = i % N;
          ctx.fillStyle = card.done ? 'rgba(132,204,22,0.3)' : card.open ? cfg.accent : '#1e293b';
          ctx.beginPath(); ctx.roundRect(ox + c * cs + 4, oy + r * cs + 4, cs - 8, cs - 8, 10); ctx.fill();
          if (card.open || card.done) {
            ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.floor(cs * 0.45)}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(card.s, ox + (c + 0.5) * cs, oy + (r + 0.54) * cs);
          }
        });
        ctx.textBaseline = 'alphabetic';
      },
      onTap(x, y) {
        if (over || lock) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 28, h - 180, 360), cs = size / N;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= N || c < 0 || c >= N) return;
        const idx = r * N + c;
        if (deck[idx].open || deck[idx].done) return;
        deck[idx].open = true; pick.push(idx); window.SFX.tick();
        if (pick.length === 2) {
          const [a, b] = pick;
          if (deck[a].s === deck[b].s) {
            deck[a].done = deck[b].done = true; pick = [];
            score += 100; api.setScore(score); window.SFX.screwPop();
            if (deck.every((d) => d.done)) { over = true; window.SFX.victory(); api.end(score); }
          } else {
            lock = true;
            setTimeout(() => { deck[a].open = deck[b].open = false; pick = []; lock = false; }, 520);
          }
        }
      },
    };
  };

  // 26. NEON OTHELLO / REVERSI AI
  window.ArcadeEngines.othello = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const N = 6;
    const grid = Array.from({ length: N }, () => Array(N).fill(0));
    grid[2][2] = 2; grid[2][3] = 1; grid[3][2] = 1; grid[3][3] = 2;
    let turn = 1, over = false;
    api.setControls([]);

    function flipsFor(r, c, p) {
      if (grid[r][c] !== 0) return [];
      const opp = p === 1 ? 2 : 1, all = [];
      for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
        const line = [];
        let nr = r + dr, nc = c + dc;
        while (nr >= 0 && nr < N && nc >= 0 && nc < N && grid[nr][nc] === opp) {
          line.push([nr, nc]); nr += dr; nc += dc;
        }
        if (line.length && nr >= 0 && nr < N && nc >= 0 && nc < N && grid[nr][nc] === p) all.push(...line);
      }
      return all;
    }

    function playMove(r, c, p) {
      const fl = flipsFor(r, c, p);
      if (!fl.length) return false;
      grid[r][c] = p;
      fl.forEach(([fr, fc]) => (grid[fr][fc] = p));
      return true;
    }

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 28, h - 180, 360), cs = size / N;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          ctx.fillStyle = '#064e3b'; ctx.fillRect(ox + c * cs + 1, oy + r * cs + 1, cs - 2, cs - 2);
          if (grid[r][c]) {
            ctx.fillStyle = grid[r][c] === 1 ? cfg.accent : '#ec4899';
            ctx.beginPath(); ctx.arc(ox + (c + 0.5) * cs, oy + (r + 0.5) * cs, cs * 0.36, 0, Math.PI * 2); ctx.fill();
          }
        }
      },
      onTap(x, y) {
        if (over || turn !== 1) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 28, h - 180, 360), cs = size / N;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= N || c < 0 || c >= N || !playMove(r, c, 1)) return;
        window.SFX.tick();
        const myCnt = grid.flat().filter((v) => v === 1).length;
        api.setScore(myCnt * 10);
        turn = 2;
        setTimeout(() => {
          const opts = [];
          for (let rr = 0; rr < N; rr++) for (let cc = 0; cc < N; cc++) {
            const fl = flipsFor(rr, cc, 2);
            if (fl.length) opts.push({ rr, cc, n: fl.length });
          }
          if (opts.length) {
            opts.sort((a, b) => b.n - a.n);
            playMove(opts[0].rr, opts[0].cc, 2);
          }
          turn = 1;
          if (grid.flat().every((v) => v !== 0)) {
            over = true; api.end(grid.flat().filter((v) => v === 1).length * 50);
          }
        }, 200);
      },
    };
  };

  // 27. NEON PLINKO DROP
  window.ArcadeEngines.plinko = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const balls = [], pegs = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c <= r + 2; c++) {
      pegs.push({ rx: 0.5 + (c - (r + 2) * 0.5) * 0.11, ry: 0.24 + r * 0.09 });
    }
    let score = 0, drops = 10, over = false;
    api.setControls([]);

    return {
      update(dt) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        for (let i = balls.length - 1; i >= 0; i--) {
          const b = balls[i];
          b.vy += 680 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
          for (const p of pegs) {
            const px = p.rx * w, py = p.ry * h;
            const d = Math.hypot(b.x - px, b.y - py);
            if (d < 14) {
              const nx = (b.x - px) / (d || 1), ny = (b.y - py) / (d || 1);
              b.x = px + nx * 14; b.y = py + ny * 14;
              b.vx = nx * 120 + (Math.random() - 0.5) * 40; b.vy = Math.abs(ny * 80);
              window.SFX.tick();
            }
          }
          if (b.y > h - 75) {
            const mult = Math.abs(b.x / w - 0.5) > 0.28 ? 100 : 40;
            score += mult; api.setScore(score); window.SFX.screwPop();
            balls.splice(i, 1);
            if (drops <= 0 && balls.length === 0 && !over) { over = true; api.end(score); }
          }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#94a3b8';
        for (const p of pegs) { ctx.beginPath(); ctx.arc(p.rx * w, p.ry * h, 5, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = cfg.accent;
        for (const b of balls) { ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#cbd5e1'; ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`TAP TOP TO DROP (${drops} LEFT)`, w * 0.5, 92);
      },
      onTap(x) {
        if (over || drops <= 0) return;
        drops--;
        balls.push({ x, y: 110, vx: (Math.random() - 0.5) * 30, vy: 20 });
      },
    };
  };

  // 28. SOKOBAN CRATE PUSHER
  window.ArcadeEngines.sokoban = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const N = 7;
    const walls = new Set(['0,0','0,1','0,2','0,3','0,4','0,5','0,6','6,0','6,1','6,2','6,3','6,4','6,5','6,6','1,0','2,0','3,0','4,0','5,0','1,6','2,6','3,6','4,6','5,6']);
    const targets = ['2,4','4,4'];
    let crates = [[2,2],[4,2]], pl = [3,1], moves = 0, over = false;
    const step = (dr, dc) => {
      if (over) return;
      const nr = pl[0] + dr, nc = pl[1] + dc;
      if (walls.has(nr + ',' + nc)) return;
      const ci = crates.findIndex((c) => c[0] === nr && c[1] === nc);
      if (ci !== -1) {
        const cr = nr + dr, cc = nc + dc;
        if (walls.has(cr + ',' + cc) || crates.some((c) => c[0] === cr && c[1] === cc)) return;
        crates[ci] = [cr, cc];
      }
      pl = [nr, nc]; moves++; window.SFX.tick(); api.setScore(moves);
      if (targets.every((t) => crates.some((c) => c[0] + ',' + c[1] === t))) {
        over = true; window.SFX.victory(); api.end(Math.max(200, 1200 - moves * 15));
      }
    };
    api.setControls([
      { label: '◀', act: () => step(0, -1) },
      { label: '▲', act: () => step(-1, 0) },
      { label: '▼', act: () => step(1, 0) },
      { label: '▶', act: () => step(0, 1) },
    ]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 28, h - 180, 350), cs = size / N;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.48;
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          const x = ox + c * cs, y = oy + r * cs;
          ctx.fillStyle = walls.has(r + ',' + c) ? '#334155' : '#0f172a';
          ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
          if (targets.includes(r + ',' + c)) {
            ctx.strokeStyle = '#84cc16'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(x + cs * 0.5, y + cs * 0.5, cs * 0.25, 0, Math.PI * 2); ctx.stroke();
          }
        }
        ctx.fillStyle = '#f59e0b';
        crates.forEach(([r, c]) => ctx.fillRect(ox + c * cs + 6, oy + r * cs + 6, cs - 12, cs - 12));
        ctx.fillStyle = cfg.accent;
        ctx.beginPath(); ctx.arc(ox + (pl[1] + 0.5) * cs, oy + (pl[0] + 0.5) * cs, cs * 0.32, 0, Math.PI * 2); ctx.fill();
      },
      onSwipe(dx, dy) {
        if (Math.abs(dx) > Math.abs(dy)) step(0, dx > 0 ? 1 : -1);
        else step(dy > 0 ? 1 : -1, 0);
      },
    };
  };

  // 29. NEON BLACKJACK 21
  window.ArcadeEngines.blackjack = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const drawCard = () => Math.min(10, 1 + Math.floor(Math.random() * 13));
    const sum = (hand) => hand.reduce((a, b) => a + b, 0);
    let pHand = [drawCard(), drawCard()], dHand = [drawCard(), drawCard()], chips = 200, status = 'Hit or Stand!';
    api.setControls([
      { label: 'HIT', act: () => {
        pHand.push(drawCard()); window.SFX.tick();
        if (sum(pHand) > 21) { chips -= 50; status = 'BUST! Tap New'; api.setScore(chips); window.SFX.bonk(); }
      }},
      { label: 'STAND', act: () => {
        while (sum(dHand) < 17) dHand.push(drawCard());
        const ps = sum(pHand), ds = sum(dHand);
        if (ds > 21 || ps > ds) { chips += 50; status = 'YOU WIN +50!'; window.SFX.victory(); }
        else if (ps === ds) { status = 'PUSH!'; }
        else { chips -= 50; status = 'DEALER WINS!'; window.SFX.bonk(); }
        api.setScore(chips);
      }},
      { label: 'NEW HAND', act: () => {
        pHand = [drawCard(), drawCard()]; dHand = [drawCard(), drawCard()]; status = 'Hit or Stand!';
      }},
    ]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#fff'; ctx.font = '800 18px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`DEALER: ${dHand.join(' + ')} = ${sum(dHand)}`, w * 0.5, h * 0.34);
        ctx.fillStyle = cfg.accent;
        ctx.fillText(`YOU: ${pHand.join(' + ')} = ${sum(pHand)}`, w * 0.5, h * 0.52);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`${status}  •  CHIPS: ${chips}`, w * 0.5, h * 0.68);
      },
    };
  };

  // 30. WHACK-A-BOT GRID
  window.ArcadeEngines.whack = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let active = 4, bomb = false, timer = 0.8, timeLeft = 25, score = 0, over = false;
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        timeLeft -= dt; timer -= dt;
        if (timeLeft <= 0) { over = true; api.end(score); return; }
        if (timer <= 0) {
          timer = Math.max(0.35, (cfg.speed || 0.78) - score * 0.0004);
          active = Math.floor(Math.random() * 9);
          bomb = Math.random() < 0.22;
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 36, h - 200, 340), cs = size / 3;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.5;
        ctx.fillStyle = '#94a3b8'; ctx.font = '800 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`TIME: ${Math.ceil(timeLeft)}s`, w * 0.5, oy - 18);
        for (let i = 0; i < 9; i++) {
          const r = Math.floor(i / 3), c = i % 3;
          ctx.fillStyle = i === active ? (bomb ? '#ef4444' : cfg.accent) : '#1e293b';
          ctx.beginPath(); ctx.arc(ox + (c + 0.5) * cs, oy + (r + 0.5) * cs, cs * 0.38, 0, Math.PI * 2); ctx.fill();
        }
      },
      onTap(x, y) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const size = Math.min(w - 36, h - 200, 340), cs = size / 3;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.5;
        const c = Math.floor((x - ox) / cs), r = Math.floor((y - oy) / cs);
        if (r < 0 || r >= 3 || c < 0 || c >= 3) return;
        if (r * 3 + c === active) {
          if (bomb) { score = Math.max(0, score - 50); window.SFX.bonk(); }
          else { score += 40; window.SFX.screwPop(); }
          active = -1; api.setScore(score);
        }
      },
    };
  };
})();
