// Modern Arcade Engines 1-5: Tetris, 2048 Merge, Snake/Tron, Brick Breaker, Space Shooter
(function () {
  window.ArcadeEngines = window.ArcadeEngines || {};

  // 1. TETRIS / NEON BLOCK DROP
  window.ArcadeEngines.tetris = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const cols = cfg.cols || 10, rows = cfg.rows || 18;
    const SHAPES = [
      [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]],
      [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]], [[1,1,0],[0,1,1]], [[0,1,1],[1,1,0]]
    ];
    const COLORS = ['#22d3ee','#fbbf24','#a855f7','#3b82f6','#f97316','#84cc16','#ec4899'];
    let grid = Array.from({ length: rows }, () => Array(cols).fill(0));
    let score = 0, timer = 0, timeLeft = cfg.blitz || 0, over = false;
    let piece = null;

    function spawn() {
      const id = Math.floor(Math.random() * SHAPES.length);
      piece = {
        m: SHAPES[id].map((r) => [...r]),
        c: id + 1,
        x: Math.floor((cols - SHAPES[id][0].length) / 2),
        y: 0,
      };
      if (collides(piece.x, piece.y, piece.m)) { over = true; api.end(score); }
    }
    function collides(nx, ny, m) {
      for (let r = 0; r < m.length; r++)
        for (let c = 0; c < m[r].length; c++)
          if (m[r][c]) {
            const gx = nx + c, gy = ny + r;
            if (gx < 0 || gx >= cols || gy >= rows || (gy >= 0 && grid[gy][gx])) return true;
          }
      return false;
    }
    function rotate() {
      const m = piece.m[0].map((_, i) => piece.m.map((r) => r[i]).reverse());
      if (!collides(piece.x, piece.y, m)) { piece.m = m; window.SFX.tick(); }
    }
    function lock() {
      for (let r = 0; r < piece.m.length; r++)
        for (let c = 0; c < piece.m[r].length; c++)
          if (piece.m[r][c] && piece.y + r >= 0) grid[piece.y + r][piece.x + c] = piece.c;
      let cleared = 0;
      for (let r = rows - 1; r >= 0; r--) {
        if (grid[r].every((v) => v > 0)) {
          grid.splice(r, 1);
          grid.unshift(Array(cols).fill(0));
          cleared++; r++;
        }
      }
      if (cleared) {
        score += cleared * cleared * 100;
        window.SFX.victory();
        window.Haptics.tap();
      } else {
        score += 10;
        window.SFX.clank(0.5);
      }
      api.setScore(score);
      spawn();
    }
    function dropOne() {
      if (!collides(piece.x, piece.y + 1, piece.m)) piece.y++;
      else lock();
    }
    spawn();

    api.setControls([
      { label: '◀', act: () => { const d = cfg.mirror ? 1 : -1; if (!collides(piece.x + d, piece.y, piece.m)) piece.x += d; } },
      { label: '⟳', act: () => rotate() },
      { label: '▼', act: () => { while (!collides(piece.x, piece.y + 1, piece.m)) piece.y++; lock(); } },
      { label: '▶', act: () => { const d = cfg.mirror ? -1 : 1; if (!collides(piece.x + d, piece.y, piece.m)) piece.x += d; } },
    ]);

    return {
      update(dt) {
        if (over) return;
        if (cfg.blitz) {
          timeLeft -= dt;
          if (timeLeft <= 0) { over = true; api.end(score); return; }
        }
        timer += dt;
        if (timer >= (cfg.speed || 0.55)) { timer = 0; dropOne(); }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const cs = Math.floor(Math.min((w - 28) / cols, (h - 170) / rows));
        const ox = (w - cs * cols) * 0.5, oy = 66;
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.strokeRect(ox - 1, oy - 1, cs * cols + 2, cs * rows + 2);
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) {
            if (grid[r][c]) {
              ctx.fillStyle = COLORS[grid[r][c] - 1];
              ctx.fillRect(ox + c * cs + 1, oy + r * cs + 1, cs - 2, cs - 2);
            }
          }
        if (piece) {
          ctx.fillStyle = COLORS[piece.c - 1];
          for (let r = 0; r < piece.m.length; r++)
            for (let c = 0; c < piece.m[r].length; c++)
              if (piece.m[r][c]) ctx.fillRect(ox + (piece.x + c) * cs + 1, oy + (piece.y + r) * cs + 1, cs - 2, cs - 2);
        }
      },
      onTap(x, y) {
        if (over) return;
        if (y < canvas.clientHeight * 0.45) rotate();
        else if (x < canvas.clientWidth * 0.4) { if (!collides(piece.x - 1, piece.y, piece.m)) piece.x--; }
        else if (x > canvas.clientWidth * 0.6) { if (!collides(piece.x + 1, piece.y, piece.m)) piece.x++; }
        else dropOne();
      },
    };
  };

  // 2. 2048 / CYBER MERGE
  window.ArcadeEngines.merge2048 = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const N = cfg.size || 4;
    let board = Array.from({ length: N }, () => Array(N).fill(0));
    let score = 0;

    function addTile() {
      const emp = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!board[r][c]) emp.push([r, c]);
      if (!emp.length) return;
      const [r, c] = emp[Math.floor(Math.random() * emp.length)];
      board[r][c] = cfg.mode === 'tri' ? 3 : cfg.mode === 'fib' ? 1 : Math.random() < 0.85 ? 2 : 4;
    }
    addTile(); addTile();

    function canMerge(a, b) {
      if (cfg.mode === 'fib') return (a === 1 && b === 1) || Math.abs(a - b) <= Math.min(a, b) && a !== b && isFibSum(a + b);
      return a === b;
    }
    function isFibSum(v) {
      let a = 1, b = 1;
      while (b < v) { const t = a + b; a = b; b = t; }
      return b === v;
    }
    function slideRow(row) {
      const arr = row.filter((v) => v > 0);
      for (let i = 0; i < arr.length - 1; i++) {
        if ((cfg.mode === 'fib' && canMerge(arr[i], arr[i + 1])) || (cfg.mode !== 'fib' && arr[i] === arr[i + 1])) {
          arr[i] = cfg.mode === 'tri' ? arr[i] * 3 : arr[i] + arr[i + 1];
          score += arr[i];
          arr.splice(i + 1, 1);
        }
      }
      while (arr.length < N) arr.push(0);
      return arr;
    }
    function move(dir) {
      const prev = JSON.stringify(board);
      for (let i = 0; i < N; i++) {
        if (dir === 'L') board[i] = slideRow(board[i]);
        else if (dir === 'R') board[i] = slideRow([...board[i]].reverse()).reverse();
        else {
          let col = board.map((r) => r[i]);
          if (dir === 'D') col.reverse();
          col = slideRow(col);
          if (dir === 'D') col.reverse();
          for (let r = 0; r < N; r++) board[r][i] = col[r];
        }
      }
      if (JSON.stringify(board) !== prev) {
        addTile();
        window.SFX.tick();
        api.setScore(score);
      }
    }
    api.setControls([
      { label: '◀', act: () => move('L') },
      { label: '▲', act: () => move('U') },
      { label: '▼', act: () => move('D') },
      { label: '▶', act: () => move('R') },
    ]);

    return {
      update() {},
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 28, h - 180, 380);
        const cs = size / N;
        const ox = (w - size) * 0.5, oy = (h - size) * 0.45;
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const v = board[r][c];
            ctx.fillStyle = v ? cfg.accent : '#1e293b';
            ctx.globalAlpha = v ? Math.min(1, 0.3 + Math.log2(v + 1) * 0.08) : 1;
            ctx.beginPath();
            ctx.roundRect(ox + c * cs + 4, oy + r * cs + 4, cs - 8, cs - 8, 10);
            ctx.fill();
            ctx.globalAlpha = 1;
            if (v) {
              ctx.fillStyle = '#fff';
              ctx.font = `900 ${Math.floor(cs * 0.34)}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(v), ox + (c + 0.5) * cs, oy + (r + 0.52) * cs);
            }
          }
        }
        ctx.textBaseline = 'alphabetic';
      },
      onSwipe(dx, dy) {
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'R' : 'L');
        else move(dy > 0 ? 'D' : 'U');
      },
    };
  };

  // 3. SNAKE & TRON LIGHTCYCLE
  window.ArcadeEngines.snake = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const G = 18;
    let snake = [{ x: 9, y: 9 }, { x: 8, y: 9 }, { x: 7, y: 9 }];
    let dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 };
    let food = { x: 14, y: 9 };
    let poison = cfg.poison ? { x: 4, y: 12 } : null;
    let timer = 0, score = 0, over = false;

    function spawnFood() {
      food = { x: Math.floor(Math.random() * G), y: Math.floor(Math.random() * G) };
    }
    const turn = (nx, ny) => { if (nx !== -dir.x || ny !== -dir.y) nextDir = { x: nx, y: ny }; };
    api.setControls([
      { label: '◀', act: () => turn(-1, 0) },
      { label: '▲', act: () => turn(0, -1) },
      { label: '▼', act: () => turn(0, 1) },
      { label: '▶', act: () => turn(1, 0) },
    ]);

    return {
      update(dt) {
        if (over) return;
        timer += dt;
        if (timer < (cfg.speed || 0.12)) return;
        timer = 0;
        dir = nextDir;
        let nx = snake[0].x + dir.x, ny = snake[0].y + dir.y;
        if (cfg.wrap) { nx = (nx + G) % G; ny = (ny + G) % G; }
        else if (nx < 0 || nx >= G || ny < 0 || ny >= G) { over = true; api.end(score); return; }
        if (snake.some((s) => s.x === nx && s.y === ny)) { over = true; api.end(score); return; }
        if (poison && nx === poison.x && ny === poison.y) { over = true; api.end(score); return; }
        snake.unshift({ x: nx, y: ny });
        if (nx === food.x && ny === food.y) {
          score += 50;
          window.SFX.screwPop();
          api.setScore(score);
          spawnFood();
          if (cfg.trailMode) snake.push({ ...snake[snake.length - 1] });
        } else if (!cfg.trailMode) {
          snake.pop();
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const size = Math.min(w - 24, h - 170, 380);
        const cs = size / G, ox = (w - size) * 0.5, oy = 68;
        ctx.strokeStyle = cfg.accent; ctx.strokeRect(ox, oy, size, size);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(ox + (food.x + 0.5) * cs, oy + (food.y + 0.5) * cs, cs * 0.36, 0, Math.PI * 2); ctx.fill();
        if (poison) {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(ox + poison.x * cs + 3, oy + poison.y * cs + 3, cs - 6, cs - 6);
        }
        snake.forEach((s, i) => {
          ctx.fillStyle = i === 0 ? '#fff' : cfg.accent;
          ctx.fillRect(ox + s.x * cs + 1, oy + s.y * cs + 1, cs - 2, cs - 2);
        });
      },
      onSwipe(dx, dy) {
        if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0);
        else turn(0, dy > 0 ? 1 : -1);
      },
    };
  };

  // 4. SYNTH ARKANOID / BRICK BREAKER
  window.ArcadeEngines.breaker = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    const pw = cfg.paddleW || 88;
    let px = 0.5, score = 0, over = false;
    const balls = [{ x: 180, y: 340, vx: (cfg.ballSpeed || 280) * 0.65, vy: -(cfg.ballSpeed || 280) }];
    if (cfg.multi) balls.push({ x: 200, y: 340, vx: -(cfg.ballSpeed || 280) * 0.65, vy: -(cfg.ballSpeed || 280) });
    const bricks = [];
    const rows = cfg.rows || 5, cols = 7;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) bricks.push({ r, c, alive: true });
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const padX = px * w;
        const padY = h - 75;
        const bw = (w - 32) / cols;
        for (const b of balls) {
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < 8) { b.x = 8; b.vx = Math.abs(b.vx); }
          if (b.x > w - 8) { b.x = w - 8; b.vx = -Math.abs(b.vx); }
          if (b.y < 64) { b.y = 64; b.vy = Math.abs(b.vy); }
          if (b.y >= padY - 8 && b.y <= padY + 12 && Math.abs(b.x - padX) <= pw * 0.56 && b.vy > 0) {
            b.vy = -Math.abs(b.vy);
            b.vx = ((b.x - padX) / (pw * 0.5)) * (cfg.ballSpeed || 280);
            window.SFX.clank(0.6);
          }
          for (const br of bricks) {
            if (!br.alive) continue;
            const rx = 16 + br.c * bw, ry = 84 + br.r * 26;
            if (b.x >= rx && b.x <= rx + bw - 4 && b.y >= ry && b.y <= ry + 20) {
              br.alive = false; b.vy = -b.vy; score += 25;
              window.SFX.screwPop(); api.setScore(score);
              break;
            }
          }
        }
        if (bricks.every((br) => !br.alive)) { over = true; api.end(score + 500); }
        if (balls.every((b) => b.y > h + 20)) { over = true; api.end(score); }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h);
        const bw = (w - 32) / cols;
        for (const br of bricks) {
          if (!br.alive) continue;
          ctx.fillStyle = br.r % 2 === 0 ? cfg.accent : '#ec4899';
          ctx.beginPath();
          ctx.roundRect(16 + br.c * bw, 84 + br.r * 26, bw - 4, 20, 5);
          ctx.fill();
        }
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.roundRect(px * w - pw * 0.5, h - 75, pw, 12, 6); ctx.fill();
        ctx.fillStyle = '#fbbf24';
        for (const b of balls) { ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, Math.PI * 2); ctx.fill(); }
      },
      onDrag(x) { px = Math.max(0.1, Math.min(0.9, x / canvas.clientWidth)); },
    };
  };

  // 5. BULLET-HELL SPACE SHOOTER
  window.ArcadeEngines.shooter = function (canvas, cfg, api) {
    const ctx = canvas.getContext('2d');
    let sx = 0.5, fireT = 0, spawnT = 0, score = 0, over = false;
    const bullets = [], enemies = [];
    api.setControls([]);

    return {
      update(dt) {
        if (over) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        fireT -= dt; spawnT -= dt;
        if (fireT <= 0) {
          fireT = cfg.fireRate || 0.16;
          const bx = sx * w, by = h - 90;
          bullets.push({ x: bx, y: by, vx: 0, vy: -520 });
          if (cfg.spread === 3) {
            bullets.push({ x: bx, y: by, vx: -90, vy: -500 });
            bullets.push({ x: bx, y: by, vx: 90, vy: -500 });
          }
        }
        if (spawnT <= 0) {
          spawnT = cfg.enemyRate || 0.65;
          enemies.push({ x: 24 + Math.random() * (w - 48), y: 60, vy: 120 + Math.random() * 90, hp: 1 });
        }
        for (let i = bullets.length - 1; i >= 0; i--) {
          bullets[i].x += bullets[i].vx * dt;
          bullets[i].y += bullets[i].vy * dt;
          if (bullets[i].y < 40) bullets.splice(i, 1);
        }
        for (let i = enemies.length - 1; i >= 0; i--) {
          const en = enemies[i];
          en.y += en.vy * dt;
          if (en.y > h - 60) { over = true; api.end(score); return; }
          for (let j = bullets.length - 1; j >= 0; j--) {
            if (Math.hypot(bullets[j].x - en.x, bullets[j].y - en.y) < 20) {
              bullets.splice(j, 1); enemies.splice(i, 1);
              score += 20; window.SFX.clank(0.5); api.setScore(score);
              break;
            }
          }
        }
      },
      draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = cfg.accent;
        const px = sx * w, py = h - 80;
        ctx.beginPath(); ctx.moveTo(px, py - 16); ctx.lineTo(px - 15, py + 14); ctx.lineTo(px + 15, py + 14); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fbbf24';
        for (const b of bullets) ctx.fillRect(b.x - 2, b.y - 8, 4, 12);
        ctx.fillStyle = '#ef4444';
        for (const en of enemies) { ctx.beginPath(); ctx.arc(en.x, en.y, 13, 0, Math.PI * 2); ctx.fill(); }
      },
      onDrag(x) { sx = Math.max(0.08, Math.min(0.92, x / canvas.clientWidth)); },
    };
  };
})();
