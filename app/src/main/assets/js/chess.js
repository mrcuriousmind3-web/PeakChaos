// Full-Rules Modern Chess: Live Online (WSS MQTT Rooms + Matchmaking), Alpha-Beta AI, & Local 2P
(function () {
  const GLYPHS = {
    wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
    bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
  };
  const VALS = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };
  const PST_P = [
    0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10,
    5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5,
    5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0
  ];
  const PST_N = [
    -50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30,
    -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30,
    -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50
  ];

  // Minimal zero-dependency MQTT 3.1.1 over WebSocket client for live rooms
  class MiniMqtt {
    constructor(urls, onStatus, onMessage) {
      this.urls = urls;
      this.urlIdx = 0;
      this.onStatus = onStatus;
      this.onMessage = onMessage;
      this.ws = null;
      this.connected = false;
      this.pid = 1;
      this.pingTimer = null;
      this.subs = [];
      this.buf = new Uint8Array(0);
    }

    encStr(s) {
      const b = new TextEncoder().encode(s);
      const out = new Uint8Array(2 + b.length);
      out[0] = (b.length >> 8) & 0xff;
      out[1] = b.length & 0xff;
      out.set(b, 2);
      return out;
    }

    encVarLen(n) {
      const arr = [];
      do {
        let d = n % 128;
        n = Math.floor(n / 128);
        if (n > 0) d |= 128;
        arr.push(d);
      } while (n > 0);
      return new Uint8Array(arr);
    }

    pkt(type, body) {
      const vl = this.encVarLen(body.length);
      const out = new Uint8Array(1 + vl.length + body.length);
      out[0] = type;
      out.set(vl, 1);
      out.set(body, 1 + vl.length);
      return out;
    }

    concat(...parts) {
      const len = parts.reduce((a, b) => a + b.length, 0);
      const out = new Uint8Array(len);
      let o = 0;
      for (const p of parts) { out.set(p, o); o += p.length; }
      return out;
    }

    connect() {
      this.close();
      const url = this.urls[this.urlIdx % this.urls.length];
      this.onStatus('connecting', `Connecting to ${url.split('/')[2]}...`);
      try {
        this.ws = new WebSocket(url, 'mqtt');
        this.ws.binaryType = 'arraybuffer';
      } catch (e) {
        this.failover();
        return;
      }

      const timeout = setTimeout(() => {
        if (!this.connected) this.failover();
      }, 6500);

      this.ws.onopen = () => {
        const cid = 'pk_' + Math.random().toString(36).slice(2, 10);
        const vh = new Uint8Array([0, 4, 77, 81, 84, 84, 4, 2, 0, 60]);
        this.ws.send(this.pkt(0x10, this.concat(vh, this.encStr(cid))));
      };

      this.ws.onmessage = (ev) => {
        const chunk = new Uint8Array(ev.data);
        this.buf = this.concat(this.buf, chunk);
        while (this.buf.length >= 2) {
          let mult = 1, rem = 0, idx = 1, b = 0;
          let enough = true;
          do {
            if (idx >= this.buf.length) { enough = false; break; }
            b = this.buf[idx++];
            rem += (b & 127) * mult;
            mult *= 128;
          } while ((b & 128) !== 0);
          if (!enough || this.buf.length < idx + rem) break;

          const ptype = this.buf[0] >> 4;
          const payload = this.buf.slice(idx, idx + rem);
          this.buf = this.buf.slice(idx + rem);

          if (ptype === 2) { // CONNACK
            clearTimeout(timeout);
            this.connected = true;
            this.onStatus('connected', 'Online Ready');
            this.subs.forEach((t) => this.sendSubscribe(t));
            this.pingTimer = setInterval(() => {
              if (this.ws && this.ws.readyState === 1) this.ws.send(new Uint8Array([0xc0, 0]));
            }, 25000);
          } else if (ptype === 3) { // PUBLISH
            const tLen = (payload[0] << 8) | payload[1];
            const topic = new TextDecoder().decode(payload.slice(2, 2 + tLen));
            const qos = (this.buf[0] & 6) >> 1;
            const offset = 2 + tLen + (qos > 0 ? 2 : 0);
            const msg = new TextDecoder().decode(payload.slice(offset));
            this.onMessage(topic, msg);
          }
        }
      };

      this.ws.onerror = () => {
        clearTimeout(timeout);
        if (!this.connected) this.failover();
      };
      this.ws.onclose = () => {
        clearTimeout(timeout);
        if (this.connected) {
          this.connected = false;
          this.onStatus('disconnected', 'Connection closed');
        }
      };
    }

    failover() {
      this.urlIdx++;
      if (this.urlIdx < this.urls.length * 2) {
        this.connect();
      } else {
        this.onStatus('error', 'Offline — Check internet or play vs AI / 2P');
      }
    }

    subscribe(topic) {
      if (!this.subs.includes(topic)) this.subs.push(topic);
      if (this.connected) this.sendSubscribe(topic);
    }

    sendSubscribe(topic) {
      if (!this.ws || this.ws.readyState !== 1) return;
      const pid = this.pid++;
      const body = this.concat(new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]), this.encStr(topic), new Uint8Array([0]));
      this.ws.send(this.pkt(0x82, body));
    }

    publish(topic, obj) {
      if (!this.ws || this.ws.readyState !== 1) return false;
      const msg = new TextEncoder().encode(JSON.stringify(obj));
      this.ws.send(this.pkt(0x30, this.concat(this.encStr(topic), msg)));
      return true;
    }

    close() {
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = null;
      this.connected = false;
      if (this.ws) {
        try { this.ws.close(); } catch {}
        this.ws = null;
      }
    }
  }

  // Chess Logic Engine
  function initBoard() {
    const b = Array.from({ length: 8 }, () => Array(8).fill(null));
    const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    for (let c = 0; c < 8; c++) {
      b[0][c] = 'b' + back[c];
      b[1][c] = 'bP';
      b[6][c] = 'wP';
      b[7][c] = 'w' + back[c];
    }
    return b;
  }

  function cloneState(st) {
    return {
      board: st.board.map((r) => [...r]),
      turn: st.turn,
      castling: { ...st.castling },
      ep: st.ep ? { ...st.ep } : null,
      halfmove: st.halfmove,
    };
  }

  function isSquareAttacked(board, r, c, byColor) {
    const pDir = byColor === 'w' ? 1 : -1;
    // Pawns
    for (const dc of [-1, 1]) {
      const pr = r + pDir, pc = c + dc;
      if (pr >= 0 && pr < 8 && pc >= 0 && pc < 8 && board[pr][pc] === byColor + 'P') return true;
    }
    // Knights
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] === byColor + 'N') return true;
    }
    // King
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const kr = r + dr, kc = c + dc;
        if (kr >= 0 && kr < 8 && kc >= 0 && kc < 8 && board[kr][kc] === byColor + 'K') return true;
      }
    }
    // Orthogonals (R/Q)
    for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr][nc];
        if (p) {
          if (p[0] === byColor && (p[1] === 'R' || p[1] === 'Q')) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
    // Diagonals (B/Q)
    for (const [dr, dc] of [[1,1],[1,-1],[-1,1],[-1,-1]]) {
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr][nc];
        if (p) {
          if (p[0] === byColor && (p[1] === 'B' || p[1] === 'Q')) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
    return false;
  }

  function findKing(board, color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] === color + 'K') return { r, c };
      }
    }
    return null;
  }

  function applyMoveRaw(st, mv) {
    const ns = cloneState(st);
    const b = ns.board;
    const p = b[mv.fr][mv.fc];
    const col = p[0], type = p[1];
    const cap = b[mv.tr][mv.tc];

    b[mv.tr][mv.tc] = mv.promo ? col + mv.promo : p;
    b[mv.fr][mv.fc] = null;

    if (mv.isEp) {
      b[mv.fr][mv.tc] = null;
    }
    if (mv.castle === 'K') {
      b[mv.fr][5] = b[mv.fr][7];
      b[mv.fr][7] = null;
    } else if (mv.castle === 'Q') {
      b[mv.fr][3] = b[mv.fr][0];
      b[mv.fr][0] = null;
    }

    // Update castling rights
    if (type === 'K') {
      ns.castling[col + 'K'] = false;
      ns.castling[col + 'Q'] = false;
    }
    if (mv.fr === 7 && mv.fc === 0) ns.castling.wQ = false;
    if (mv.fr === 7 && mv.fc === 7) ns.castling.wK = false;
    if (mv.fr === 0 && mv.fc === 0) ns.castling.bQ = false;
    if (mv.fr === 0 && mv.fc === 7) ns.castling.bK = false;
    if (mv.tr === 7 && mv.tc === 0) ns.castling.wQ = false;
    if (mv.tr === 7 && mv.tc === 7) ns.castling.wK = false;
    if (mv.tr === 0 && mv.tc === 0) ns.castling.bQ = false;
    if (mv.tr === 0 && mv.tc === 7) ns.castling.bK = false;

    ns.ep = type === 'P' && Math.abs(mv.tr - mv.fr) === 2
      ? { r: (mv.fr + mv.tr) >> 1, c: mv.fc }
      : null;

    ns.halfmove = (type === 'P' || cap) ? 0 : st.halfmove + 1;
    ns.turn = col === 'w' ? 'b' : 'w';
    return ns;
  }

  function legalMoves(st) {
    const b = st.board;
    const col = st.turn;
    const opp = col === 'w' ? 'b' : 'w';
    const pseudo = [];

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (!p || p[0] !== col) continue;
        const type = p[1];

        if (type === 'P') {
          const dir = col === 'w' ? -1 : 1;
          const startR = col === 'w' ? 6 : 1;
          const promoR = col === 'w' ? 0 : 7;
          const push = (tr, tc, extra = {}) => {
            if (tr === promoR) {
              ['Q', 'R', 'B', 'N'].forEach((pr) => pseudo.push({ fr: r, fc: c, tr, tc, promo: pr, ...extra }));
            } else {
              pseudo.push({ fr: r, fc: c, tr, tc, ...extra });
            }
          };
          if (r + dir >= 0 && r + dir < 8 && !b[r + dir][c]) {
            push(r + dir, c);
            if (r === startR && !b[r + dir * 2][c]) push(r + dir * 2, c);
          }
          for (const dc of [-1, 1]) {
            const tr = r + dir, tc = c + dc;
            if (tr < 0 || tr >= 8 || tc < 0 || tc >= 8) continue;
            if (b[tr][tc] && b[tr][tc][0] === opp) push(tr, tc);
            else if (st.ep && st.ep.r === tr && st.ep.c === tc) push(tr, tc, { isEp: true });
          }
        } else if (type === 'N') {
          for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
            const tr = r + dr, tc = c + dc;
            if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && (!b[tr][tc] || b[tr][tc][0] === opp)) {
              pseudo.push({ fr: r, fc: c, tr, tc });
            }
          }
        } else if (type === 'K') {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (!dr && !dc) continue;
              const tr = r + dr, tc = c + dc;
              if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && (!b[tr][tc] || b[tr][tc][0] === opp)) {
                pseudo.push({ fr: r, fc: c, tr, tc });
              }
            }
          }
          const homeR = col === 'w' ? 7 : 0;
          if (r === homeR && c === 4 && !isSquareAttacked(b, homeR, 4, opp)) {
            if (st.castling[col + 'K'] && !b[homeR][5] && !b[homeR][6] && b[homeR][7] === col + 'R' &&
                !isSquareAttacked(b, homeR, 5, opp) && !isSquareAttacked(b, homeR, 6, opp)) {
              pseudo.push({ fr: homeR, fc: 4, tr: homeR, tc: 6, castle: 'K' });
            }
            if (st.castling[col + 'Q'] && !b[homeR][3] && !b[homeR][2] && !b[homeR][1] && b[homeR][0] === col + 'R' &&
                !isSquareAttacked(b, homeR, 3, opp) && !isSquareAttacked(b, homeR, 2, opp)) {
              pseudo.push({ fr: homeR, fc: 4, tr: homeR, tc: 2, castle: 'Q' });
            }
          }
        } else {
          const dirs = type === 'R'
            ? [[1,0],[-1,0],[0,1],[0,-1]]
            : type === 'B'
            ? [[1,1],[1,-1],[-1,1],[-1,-1]]
            : [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
          for (const [dr, dc] of dirs) {
            let tr = r + dr, tc = c + dc;
            while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
              if (!b[tr][tc]) {
                pseudo.push({ fr: r, fc: c, tr, tc });
              } else {
                if (b[tr][tc][0] === opp) pseudo.push({ fr: r, fc: c, tr, tc });
                break;
              }
              tr += dr; tc += dc;
            }
          }
        }
      }
    }

    return pseudo.filter((mv) => {
      const ns = applyMoveRaw(st, mv);
      const k = findKing(ns.board, col);
      return k && !isSquareAttacked(ns.board, k.r, k.c, opp);
    });
  }

  function evaluate(st) {
    let sc = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = st.board[r][c];
        if (!p) continue;
        const sign = p[0] === 'w' ? 1 : -1;
        const idx = p[0] === 'w' ? r * 8 + c : (7 - r) * 8 + c;
        let bonus = 0;
        if (p[1] === 'P') bonus = PST_P[idx];
        else if (p[1] === 'N') bonus = PST_N[idx];
        sc += sign * (VALS[p[1]] + bonus);
      }
    }
    return sc;
  }

  function pickAiMove(st, depth) {
    const moves = legalMoves(st);
    if (!moves.length) return null;
    moves.sort((a, b) => (st.board[b.tr][b.tc] ? 1 : 0) - (st.board[a.tr][a.tc] ? 1 : 0));

    const maxing = st.turn === 'w';
    function alphabeta(node, d, alpha, beta, isMax) {
      if (d === 0) return evaluate(node);
      const mvs = legalMoves(node);
      if (!mvs.length) {
        const k = findKing(node.board, node.turn);
        const opp = node.turn === 'w' ? 'b' : 'w';
        const inChk = k && isSquareAttacked(node.board, k.r, k.c, opp);
        return inChk ? (isMax ? -99999 - d : 99999 + d) : 0;
      }
      if (isMax) {
        let v = -Infinity;
        for (const m of mvs) {
          v = Math.max(v, alphabeta(applyMoveRaw(node, m), d - 1, alpha, beta, false));
          alpha = Math.max(alpha, v);
          if (beta <= alpha) break;
        }
        return v;
      } else {
        let v = Infinity;
        for (const m of mvs) {
          v = Math.min(v, alphabeta(applyMoveRaw(node, m), d - 1, alpha, beta, true));
          beta = Math.min(beta, v);
          if (beta <= alpha) break;
        }
        return v;
      }
    }

    let bestMove = moves[0];
    let bestVal = maxing ? -Infinity : Infinity;
    for (const m of moves) {
      const val = alphabeta(applyMoveRaw(st, m), depth - 1, -Infinity, Infinity, !maxing) + (Math.random() - 0.5) * 8;
      if ((maxing && val > bestVal) || (!maxing && val < bestVal)) {
        bestVal = val;
        bestMove = m;
      }
    }
    return bestMove;
  }

  function toAlg(st, mv) {
    const p = st.board[mv.fr][mv.fc];
    const files = 'abcdefgh';
    const ranks = '87654321';
    if (mv.castle === 'K') return 'O-O';
    if (mv.castle === 'Q') return 'O-O-O';
    const cap = st.board[mv.tr][mv.tc] || mv.isEp ? 'x' : '';
    const piece = p[1] === 'P' ? (cap ? files[mv.fc] : '') : p[1];
    return `${piece}${cap}${files[mv.tc]}${ranks[mv.tr]}${mv.promo ? '=' + mv.promo : ''}`;
  }

  class ChessGame {
    constructor(canvas, overlayEl, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.overlay = overlayEl;
      this.cb = callbacks;
      this.mqtt = null;
      this.mode = 'menu'; // menu | ai | local | online
      this.myColor = 'w';
      this.flipped = false;
      this.aiDepth = 2;
      this.roomCode = '';
      this.peerId = 'u_' + Math.random().toString(36).slice(2, 8);
      this.onlineStatus = 'idle';
      this.onlineMsg = '';
      this.showMenu();
    }

    reset() {
      if (this.mode === 'online') {
        this.disconnectOnline();
      }
      this.showMenu();
    }

    disconnectOnline() {
      if (this.mqtt) {
        this.mqtt.close();
        this.mqtt = null;
      }
    }

    detachInput() {
      this.disconnectOnline();
      if (this._onTap) {
        this.canvas.removeEventListener('touchstart', this._onTap);
        this.canvas.removeEventListener('mousedown', this._onTap);
      }
    }

    attachInput() {
      this._onTap = (e) => {
        if (this.mode === 'menu' || this.gameOver || this.promoPending) return;
        if (this.mode === 'online' && (this.waitingPeer || this.st.turn !== this.myColor)) return;
        if (this.mode === 'ai' && this.st.turn === 'b') return;
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const t = e.changedTouches ? e.changedTouches[0] : e;
        this.handleBoardTap(t.clientX - rect.left, t.clientY - rect.top);
      };
      this.canvas.addEventListener('touchstart', this._onTap, { passive: false });
      this.canvas.addEventListener('mousedown', this._onTap);
    }

    showMenu() {
      this.mode = 'menu';
      this.cb.setHud('PEAK CHESS', 'Online • AI • 2P');
      this.overlay.innerHTML = `
        <div class="party-lobby">
          <div class="lobby-box">
            <h2>&#9819; PeakChaos Online Chess</h2>
            <p style="text-align:center;color:#94a3b8;font-size:13px;">Full rules (castling, en passant, promotion, clocks) + live worldwide rooms.</p>

            <div style="background:rgba(34,211,238,0.08);border:1px solid rgba(34,211,238,0.3);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;">
              <strong style="color:#22d3ee;font-size:13px;">&#127760; Play Live Online Match</strong>
              <div style="display:flex;gap:8px;">
                <button id="ch-create" class="primary-btn" style="flex:1;padding:10px;font-size:13px;">Create Room</button>
                <button id="ch-quick" class="ghost-btn" style="flex:1;padding:10px;font-size:13px;">Quick Match</button>
              </div>
              <div style="display:flex;gap:8px;">
                <input id="ch-code-in" placeholder="Room Code (e.g. 4829)" maxlength="8" style="flex:1;background:#090e1c;border:1px solid rgba(148,163,184,0.3);color:#fff;padding:10px;border-radius:10px;font-weight:700;text-transform:uppercase;" />
                <button id="ch-join" class="pill-opt active" style="flex:0 0 90px;">Join</button>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              <strong style="color:#fbbf24;font-size:13px;">&#129302; Play vs Smart AI (Offline)</strong>
              <div class="pill-group">
                <button class="pill-opt" data-ai="1">Casual</button>
                <button class="pill-opt active" data-ai="2">Tactical</button>
                <button class="pill-opt" data-ai="3">Master</button>
              </div>
            </div>

            <button id="ch-local" class="ghost-btn">&#128101; Local 2-Player Pass &amp; Play</button>
          </div>
        </div>
      `;

      this.overlay.querySelectorAll('[data-ai]').forEach((b) => {
        b.onclick = () => this.startGame('ai', { depth: Number(b.dataset.ai) });
      });
      this.overlay.querySelector('#ch-local').onclick = () => this.startGame('local');
      this.overlay.querySelector('#ch-create').onclick = () => {
        const code = String(Math.floor(1000 + Math.random() * 9000));
        this.startOnline('host', code);
      };
      this.overlay.querySelector('#ch-join').onclick = () => {
        const code = (this.overlay.querySelector('#ch-code-in').value || '').trim().toUpperCase();
        if (code.length >= 3) this.startOnline('guest', code);
      };
      this.overlay.querySelector('#ch-quick').onclick = () => this.startOnline('quick', '');
    }

    startGame(mode, opts = {}) {
      this.mode = mode;
      this.aiDepth = opts.depth || 2;
      this.myColor = opts.color || 'w';
      this.flipped = this.myColor === 'b';
      this.st = {
        board: initBoard(),
        turn: 'w',
        castling: { wK: true, wQ: true, bK: true, bQ: true },
        ep: null,
        halfmove: 0,
      };
      this.history = [];
      this.movesAlg = [];
      this.selected = null;
      this.validForSel = [];
      this.lastMove = null;
      this.promoPending = null;
      this.gameOver = false;
      this.resultText = '';
      this.clocks = { w: 300, b: 300 }; // 5+0 Blitz
      this.waitingPeer = mode === 'online' && !!opts.waiting;
      this.renderGameControls();
      this.syncHud();
    }

    startOnline(role, code) {
      this.disconnectOnline();
      this.roomCode = code || 'LOBBY';
      const brokers = [
        'wss://broker.emqx.io:8084/mqtt',
        'wss://broker.hivemq.com:8884/mqtt',
      ];

      this.startGame('online', { color: role === 'guest' ? 'b' : 'w', waiting: true });
      this.onlineStatus = 'connecting';
      this.onlineMsg = role === 'quick' ? 'Searching public matchmaking...' : `Room ${code} — Connecting...`;

      this.mqtt = new MiniMqtt(
        brokers,
        (status, msg) => {
          this.onlineStatus = status;
          this.onlineMsg = status === 'connected'
            ? (role === 'host'
                ? `Room Code: ${this.roomCode} — Waiting for opponent...`
                : role === 'quick'
                ? 'Searching for an online opponent...'
                : `Joining Room ${this.roomCode}...`)
            : msg;

          if (status === 'connected') {
            if (role === 'quick') {
              const lobbyTopic = 'peakchaos/chess/lobby/v1';
              this.mqtt.subscribe(lobbyTopic);
              this.quickTimer = setInterval(() => {
                if (this.waitingPeer && this.mqtt && this.mqtt.connected) {
                  this.mqtt.publish(lobbyTopic, { type: 'seek', peer: this.peerId, ts: Date.now() });
                } else {
                  clearInterval(this.quickTimer);
                }
              }, 1600);
            } else {
              const topic = `peakchaos/chess/room/${this.roomCode}`;
              this.mqtt.subscribe(topic);
              if (role === 'guest') {
                this.mqtt.publish(topic, { type: 'join', peer: this.peerId });
              }
            }
          }
          this.renderGameControls();
        },
        (topic, raw) => {
          let data;
          try { data = JSON.parse(raw); } catch { return; }
          if (data.peer === this.peerId) return;

          if (topic === 'peakchaos/chess/lobby/v1' && data.type === 'seek' && this.waitingPeer) {
            const pairCode = [this.peerId, data.peer].sort().join('_');
            const amWhite = this.peerId < data.peer;
            this.roomCode = pairCode;
            this.myColor = amWhite ? 'w' : 'b';
            this.flipped = !amWhite;
            this.waitingPeer = false;
            clearInterval(this.quickTimer);
            this.mqtt.subscribe(`peakchaos/chess/room/${this.roomCode}`);
            this.mqtt.publish(`peakchaos/chess/room/${this.roomCode}`, { type: 'ready', peer: this.peerId });
            window.SFX.victory();
            this.renderGameControls();
            this.syncHud();
            return;
          }

          if (data.type === 'join' && this.waitingPeer) {
            this.waitingPeer = false;
            this.mqtt.publish(`peakchaos/chess/room/${this.roomCode}`, { type: 'start', peer: this.peerId });
            window.SFX.victory();
            this.renderGameControls();
            this.syncHud();
          } else if ((data.type === 'start' || data.type === 'ready') && this.waitingPeer) {
            this.waitingPeer = false;
            window.SFX.victory();
            this.renderGameControls();
            this.syncHud();
          } else if (data.type === 'move' && data.mv) {
            this.commitMove(data.mv, true);
          } else if (data.type === 'resign') {
            this.endGame(`${this.myColor === 'w' ? 'White' : 'Black'} wins by resignation!`);
          }
        }
      );
      this.mqtt.connect();
      this.renderGameControls();
    }

    renderGameControls() {
      const statusPill = this.mode === 'online'
        ? `<div style="position:fixed;top:64px;left:12px;right:12px;text-align:center;pointer-events:none;">
             <span style="display:inline-block;background:rgba(15,23,42,0.92);border:1px solid rgba(34,211,238,0.4);padding:5px 12px;border-radius:999px;font-size:12px;color:#22d3ee;">
               ${this.waitingPeer ? this.onlineMsg : `Live Room ${this.roomCode.slice(0, 8)} • You are ${this.myColor === 'w' ? 'White' : 'Black'}`}
             </span>
           </div>`
        : '';

      this.overlay.innerHTML = `
        ${statusPill}
        <div class="mashup-bar">
          <button id="c-flip">&#8645; Flip</button>
          ${this.mode !== 'online' ? '<button id="c-undo">&#8630; Undo</button>' : '<button id="c-resign">&#9873; Resign</button>'}
          <button id="c-menu">&#9819; Modes</button>
        </div>
      `;
      this.overlay.querySelector('#c-flip').onclick = () => { this.flipped = !this.flipped; };
      this.overlay.querySelector('#c-menu').onclick = () => this.reset();
      const undo = this.overlay.querySelector('#c-undo');
      if (undo) {
        undo.onclick = () => {
          const steps = this.mode === 'ai' ? 2 : 1;
          for (let i = 0; i < steps && this.history.length > 0; i++) {
            this.st = this.history.pop();
            this.movesAlg.pop();
          }
          this.selected = null;
          this.validForSel = [];
          this.gameOver = false;
          this.syncHud();
        };
      }
      const resign = this.overlay.querySelector('#c-resign');
      if (resign) {
        resign.onclick = () => {
          if (this.mqtt) this.mqtt.publish(`peakchaos/chess/room/${this.roomCode}`, { type: 'resign', peer: this.peerId });
          this.endGame(`${this.myColor === 'w' ? 'Black' : 'White'} wins by resignation.`);
        };
      }
    }

    syncHud() {
      const label = this.mode === 'ai'
        ? `CHESS VS AI (${['','Casual','Tactical','Master'][this.aiDepth]})`
        : this.mode === 'online'
        ? 'ONLINE CHESS'
        : 'LOCAL 2P CHESS';
      const sub = this.gameOver
        ? this.resultText
        : `${this.st.turn === 'w' ? 'White' : 'Black'} to move`;
      this.cb.setHud(label, sub);
    }

    getBoardRect() {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      const size = Math.min(w - 20, h - 180, 460);
      return {
        x: (w - size) * 0.5,
        y: (h - size) * 0.5,
        size,
        sq: size / 8,
      };
    }

    handleBoardTap(x, y) {
      const br = this.getBoardRect();
      if (x < br.x || x > br.x + br.size || y < br.y || y > br.y + br.size) {
        this.selected = null;
        this.validForSel = [];
        return;
      }
      const vc = Math.floor((x - br.x) / br.sq);
      const vr = Math.floor((y - br.y) / br.sq);
      const r = this.flipped ? 7 - vr : vr;
      const c = this.flipped ? 7 - vc : vc;

      if (this.selected) {
        const matches = this.validForSel.filter((m) => m.tr === r && m.tc === c);
        if (matches.length > 0) {
          if (matches.length > 1) {
            this.showPromoModal(matches);
          } else {
            this.commitMove(matches[0], false);
          }
          return;
        }
      }

      const piece = this.st.board[r][c];
      if (piece && piece[0] === this.st.turn) {
        this.selected = { r, c };
        this.validForSel = legalMoves(this.st).filter((m) => m.fr === r && m.fc === c);
        window.SFX.tick();
      } else {
        this.selected = null;
        this.validForSel = [];
      }
    }

    showPromoModal(matches) {
      this.promoPending = matches;
      const div = document.createElement('div');
      div.className = 'modal';
      div.innerHTML = `
        <div class="modal-card" style="max-width:300px;text-align:center;">
          <h3>Promote Pawn</h3>
          <div class="pill-group">
            ${matches.map((m, idx) => `<button class="pill-opt active" data-pr="${idx}" style="font-size:24px;">${GLYPHS[this.st.turn + m.promo]}</button>`).join('')}
          </div>
        </div>
      `;
      div.querySelectorAll('[data-pr]').forEach((b) => {
        b.onclick = () => {
          const mv = matches[Number(b.dataset.pr)];
          div.remove();
          this.promoPending = null;
          this.commitMove(mv, false);
        };
      });
      this.overlay.appendChild(div);
    }

    commitMove(mv, fromRemote) {
      const alg = toAlg(this.st, mv);
      this.movesAlg.push(alg);
      this.history.push(cloneState(this.st));
      const wasCapture = !!(this.st.board[mv.tr][mv.tc] || mv.isEp);
      this.st = applyMoveRaw(this.st, mv);
      this.lastMove = mv;
      this.selected = null;
      this.validForSel = [];

      if (wasCapture) window.SFX.clank(1.1);
      else window.SFX.tick();
      window.Haptics.tap();

      if (!fromRemote && this.mode === 'online' && this.mqtt) {
        this.mqtt.publish(`peakchaos/chess/room/${this.roomCode}`, { type: 'move', peer: this.peerId, mv });
      }

      // Check game end
      const nextMoves = legalMoves(this.st);
      if (nextMoves.length === 0) {
        const k = findKing(this.st.board, this.st.turn);
        const opp = this.st.turn === 'w' ? 'b' : 'w';
        if (k && isSquareAttacked(this.st.board, k.r, k.c, opp)) {
          this.endGame(`Checkmate! ${opp === 'w' ? 'White' : 'Black'} wins!`);
        } else {
          this.endGame('Draw by Stalemate!');
        }
        return;
      }

      this.syncHud();
      if (this.mode === 'ai' && this.st.turn === 'b' && !this.gameOver) {
        setTimeout(() => {
          if (this.mode === 'ai' && this.st.turn === 'b' && !this.gameOver) {
            const aiMv = pickAiMove(this.st, this.aiDepth);
            if (aiMv) this.commitMove(aiMv, true);
          }
        }, 120);
      }
    }

    endGame(msg) {
      this.gameOver = true;
      this.resultText = msg;
      window.SFX.victory();
      window.Haptics.success();
      this.syncHud();
      const box = document.createElement('div');
      box.className = 'victory-banner';
      box.innerHTML = `
        <div class="lobby-box">
          <h2>&#9819; GAME OVER</h2>
          <p style="text-align:center;color:#e2e8f0;">${msg}</p>
          <button id="ch-again" class="primary-btn">Play Again</button>
          <button id="ch-back" class="ghost-btn">Chess Menu</button>
        </div>
      `;
      box.querySelector('#ch-again').onclick = () => {
        box.remove();
        if (this.mode === 'online') this.showMenu();
        else this.startGame(this.mode, { depth: this.aiDepth });
      };
      box.querySelector('#ch-back').onclick = () => { box.remove(); this.reset(); };
      this.overlay.appendChild(box);
    }

    update(dt) {
      if (this.mode === 'menu' || this.gameOver || this.waitingPeer) return;
      this.clocks[this.st.turn] = Math.max(0, this.clocks[this.st.turn] - dt);
      if (this.clocks[this.st.turn] <= 0) {
        const win = this.st.turn === 'w' ? 'Black' : 'White';
        this.endGame(`Time out! ${win} wins!`);
      }
    }

    draw() {
      const ctx = this.ctx;
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      ctx.fillStyle = '#080c17';
      ctx.fillRect(0, 0, w, h);
      if (this.mode === 'menu') return;

      const br = this.getBoardRect();

      // Clocks bar above and below board
      const fmtClock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
      const topCol = this.flipped ? 'w' : 'b';
      const botCol = this.flipped ? 'b' : 'w';
      ctx.font = '800 14px monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = this.st.turn === topCol ? '#22d3ee' : '#94a3b8';
      ctx.fillText(`${topCol === 'w' ? 'WHITE' : 'BLACK'}  ${fmtClock(this.clocks[topCol])}`, br.x + br.size, br.y - 10);
      ctx.fillStyle = this.st.turn === botCol ? '#f59e0b' : '#94a3b8';
      ctx.fillText(`${botCol === 'w' ? 'WHITE' : 'BLACK'}  ${fmtClock(this.clocks[botCol])}`, br.x + br.size, br.y + br.size + 22);

      // Last 3 moves ticker
      ctx.textAlign = 'left';
      ctx.font = '600 12px sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(this.movesAlg.slice(-6).join(' '), br.x, br.y + br.size + 22);

      // Draw Squares
      const opp = this.st.turn === 'w' ? 'b' : 'w';
      const kingPos = findKing(this.st.board, this.st.turn);
      const inCheck = kingPos && isSquareAttacked(this.st.board, kingPos.r, kingPos.c, opp);

      for (let vr = 0; vr < 8; vr++) {
        for (let vc = 0; vc < 8; vc++) {
          const r = this.flipped ? 7 - vr : vr;
          const c = this.flipped ? 7 - vc : vc;
          const sx = br.x + vc * br.sq;
          const sy = br.y + vr * br.sq;
          const light = (r + c) % 2 === 0;
          ctx.fillStyle = light ? '#334155' : '#1e293b';
          ctx.fillRect(sx, sy, br.sq, br.sq);

          if (this.lastMove && ((this.lastMove.fr === r && this.lastMove.fc === c) || (this.lastMove.tr === r && this.lastMove.tc === c))) {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
            ctx.fillRect(sx, sy, br.sq, br.sq);
          }
          if (this.selected && this.selected.r === r && this.selected.c === c) {
            ctx.fillStyle = 'rgba(34, 211, 238, 0.36)';
            ctx.fillRect(sx, sy, br.sq, br.sq);
          }
          if (inCheck && kingPos.r === r && kingPos.c === c) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
            ctx.fillRect(sx, sy, br.sq, br.sq);
          }

          // Legal move indicator
          const isValid = this.validForSel.some((m) => m.tr === r && m.tc === c);
          if (isValid) {
            ctx.fillStyle = this.st.board[r][c] ? 'rgba(236,72,153,0.45)' : 'rgba(34,211,238,0.45)';
            ctx.beginPath();
            ctx.arc(sx + br.sq * 0.5, sy + br.sq * 0.5, this.st.board[r][c] ? br.sq * 0.42 : br.sq * 0.16, 0, Math.PI * 2);
            ctx.fill();
          }

          // Piece glyph
          const p = this.st.board[r][c];
          if (p) {
            ctx.font = `${Math.floor(br.sq * 0.72)}px serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = p[0] === 'w' ? '#f8fafc' : '#020617';
            if (p[0] === 'b') {
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 1.2;
              ctx.strokeText(GLYPHS[p], sx + br.sq * 0.5, sy + br.sq * 0.54);
            }
            ctx.fillText(GLYPHS[p], sx + br.sq * 0.5, sy + br.sq * 0.54);
          }
        }
      }
      ctx.textBaseline = 'alphabetic';
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(br.x, br.y, br.size, br.size);
    }
  }

  window.ChessGame = ChessGame;
})();
