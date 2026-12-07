// PS1-Style Stand Action Fighter ("Bizarre Heritage") — Super Story, Arcade & Live Online Versus + PNG Portraits/Stages
(function () {
  const ROSTER = [
    {
      id: 'jotaro', name: 'JOTARO', stand: 'STAR SPIRIT',
      body: '#1e293b', coat: '#312e81', skin: '#f5cba7', standCol: '#a855f7', accent: '#38bdf8',
      speed: 235, power: 1.08, range: 82, hat: 'cap',
      rushCry: 'ORA ORA ORA!', superName: 'STAR TIME STOP', superType: 'timestop',
      quote: 'Yare yare daze... you stood no chance.',
    },
    {
      id: 'dio', name: 'DIO', stand: 'CHRONOS WORLD',
      body: '#78350f', coat: '#eab308', skin: '#fde68a', standCol: '#f59e0b', accent: '#ef4444',
      speed: 245, power: 1.12, range: 80, hat: 'band',
      rushCry: 'MUDA MUDA MUDA!', superName: 'THE WORLD: ROAD DROP', superType: 'timestop',
      quote: 'Time belongs to me alone!',
    },
    {
      id: 'kakyoin', name: 'KAKYOIN', stand: 'EMERALD WEAVER',
      body: '#065f46', coat: '#10b981', skin: '#f5cba7', standCol: '#22c55e', accent: '#34d399',
      speed: 220, power: 0.96, range: 115, hat: 'hair',
      rushCry: 'EMERALD SPLASH!', superName: '20M EMERALD BARRAGE', superType: 'beam',
      quote: 'No one can just deflect the Emerald Splash!',
    },
    {
      id: 'polnareff', name: 'POLNAREFF', stand: 'SILVER BLADE',
      body: '#334155', coat: '#cbd5e1', skin: '#f5cba7', standCol: '#e2e8f0', accent: '#38bdf8',
      speed: 270, power: 0.98, range: 88, hat: 'tall',
      rushCry: 'HORA HORA HORA!', superName: 'ARMOR-OFF MILLION STAB', superType: 'rush',
      quote: 'My blade pierces faster than sight!',
    },
    {
      id: 'avdol', name: 'AVDOL', stand: 'CRIMSON PHOENIX',
      body: '#7c2d12', coat: '#dc2626', skin: '#b45309', standCol: '#f97316', accent: '#fbbf24',
      speed: 215, power: 1.15, range: 90, hat: 'hood',
      rushCry: 'CROSSFIRE HURRICANE!', superName: 'HELLFIRE ANKH STORM', superType: 'beam',
      quote: 'Yes, I am! Burned to ashes!',
    },
    {
      id: 'joseph', name: 'JOSEPH', stand: 'HERMIT VINE',
      body: '#713f12', coat: '#a16207', skin: '#f5cba7', standCol: '#ec4899', accent: '#fbbf24',
      speed: 240, power: 1.0, range: 96, hat: 'fedora',
      rushCry: 'HAMON OVERDRIVE!', superName: 'SUNLIGHT CLACKER VOLLEY', superType: 'rush',
      quote: 'Your next line is: How did I lose?!',
    },
  ];

  const STORY_CHAPTERS = [
    { title: 'Ch.1: Jail Cell Awakening', player: 'jotaro', enemy: 'avdol', stage: 'Cairo Courtyard', img: 'stage_cairo.png', intro: 'Avdol: "Show me the spirit inside you, Jotaro!"' },
    { title: 'Ch.2: Schoolyard Ambush', player: 'jotaro', enemy: 'kakyoin', stage: 'Midnight Courtyard', img: 'stage_train.png', intro: 'Kakyoin: "A flesh bud binds me—defend yourself!"' },
    { title: 'Ch.3: Silver Duel in Hong Kong', player: 'polnareff', enemy: 'avdol', stage: 'Harbor Pier', img: 'stage_cairo.png', intro: 'Polnareff: "Taste the speed of Silver Blade!"' },
    { title: 'Ch.4: Desert Sun Clash', player: 'joseph', enemy: 'kakyoin', stage: 'Sahara Ruins', img: 'stage_desert.png', intro: 'Joseph: "Hamon & Hermit Vine never miss!"' },
    { title: 'Ch.5: Train Car Showdown', player: 'polnareff', enemy: 'dio', stage: 'Midnight Express', img: 'stage_train.png', intro: 'Dio: "Step forward if you wish to defy fate."' },
    { title: 'Ch.6: Cairo Mansion Gate', player: 'avdol', enemy: 'dio', stage: 'Mansion Hall', img: 'stage_mansion.png', intro: 'Avdol: "Crimson Phoenix will illuminate the dark!"' },
    { title: 'Ch.7: Emerald Barrier', player: 'kakyoin', enemy: 'dio', stage: 'Cairo Clocktower', img: 'stage_cairo.png', intro: 'Kakyoin: "I will unravel the secret of The World!"' },
    { title: 'Ch.8: Final Time-Stop Duel', player: 'jotaro', enemy: 'dio', stage: 'Cairo Bridge', img: 'stage_mansion.png', intro: 'DIO: "Nine seconds is my current limit!"' },
  ];

  const STAGES = [
    { name: 'Cairo Rooftops', img: 'stage_cairo.png' },
    { name: 'Desert Colosseum', img: 'stage_desert.png' },
    { name: 'Midnight Express', img: 'stage_train.png' },
    { name: 'Mansion Hall', img: 'stage_mansion.png' },
  ];

  // Asset Cache for generated PNGs
  const IMG_CACHE = {};
  function getImg(file) {
    if (!file) return null;
    if (!IMG_CACHE[file]) {
      const im = new Image();
      im.src = `media/${file}`;
      IMG_CACHE[file] = im;
    }
    return IMG_CACHE[file];
  }
  ROSTER.forEach((r) => getImg(`char_${r.id}.png`));
  STAGES.forEach((s) => getImg(s.img));

  // Minimal WSS MQTT client for Live Online Versus
  class OnlineMqtt {
    constructor(onStatus, onMsg) {
      this.urls = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
      this.uIdx = 0; this.onStatus = onStatus; this.onMsg = onMsg;
      this.ws = null; this.connected = false; this.subs = []; this.pid = 1; this.buf = new Uint8Array(0);
    }
    encStr(s) { const b = new TextEncoder().encode(s); const o = new Uint8Array(2 + b.length); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; }
    pkt(type, body) {
      const vl = []; let n = body.length;
      do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; vl.push(d); } while (n > 0);
      const o = new Uint8Array(1 + vl.length + body.length); o[0] = type; o.set(vl, 1); o.set(body, 1 + vl.length); return o;
    }
    cat(...ps) { const o = new Uint8Array(ps.reduce((a, b) => a + b.length, 0)); let k = 0; ps.forEach((p) => { o.set(p, k); k += p.length; }); return o; }
    connect() {
      this.close();
      const url = this.urls[this.uIdx % this.urls.length];
      this.onStatus('connecting', 'Connecting to online arena...');
      try { this.ws = new WebSocket(url, 'mqtt'); this.ws.binaryType = 'arraybuffer'; } catch { this.fail(); return; }
      const tm = setTimeout(() => { if (!this.connected) this.fail(); }, 6000);
      this.ws.onopen = () => {
        const vh = new Uint8Array([0, 4, 77, 81, 84, 84, 4, 2, 0, 60]);
        this.ws.send(this.pkt(0x10, this.cat(vh, this.encStr('jj_' + Math.random().toString(36).slice(2, 9)))));
      };
      this.ws.onmessage = (ev) => {
        this.buf = this.cat(this.buf, new Uint8Array(ev.data));
        while (this.buf.length >= 2) {
          let m = 1, rem = 0, i = 1, b = 0, ok = true;
          do { if (i >= this.buf.length) { ok = false; break; } b = this.buf[i++]; rem += (b & 127) * m; m *= 128; } while (b & 128);
          if (!ok || this.buf.length < i + rem) break;
          const pt = this.buf[0] >> 4, pl = this.buf.slice(i, i + rem), qos = (this.buf[0] & 6) >> 1;
          this.buf = this.buf.slice(i + rem);
          if (pt === 2) {
            clearTimeout(tm); this.connected = true; this.onStatus('connected', 'Online Ready');
            this.subs.forEach((t) => this.subSend(t));
            this.ping = setInterval(() => { if (this.ws && this.ws.readyState === 1) this.ws.send(new Uint8Array([0xc0, 0])); }, 25000);
          } else if (pt === 3) {
            const tl = (pl[0] << 8) | pl[1], topic = new TextDecoder().decode(pl.slice(2, 2 + tl));
            const msg = new TextDecoder().decode(pl.slice(2 + tl + (qos > 0 ? 2 : 0)));
            this.onMsg(topic, msg);
          }
        }
      };
      this.ws.onerror = () => { clearTimeout(tm); if (!this.connected) this.fail(); };
    }
    fail() { this.uIdx++; if (this.uIdx < 4) this.connect(); else this.onStatus('error', 'Offline — Check internet'); }
    subscribe(t) { if (!this.subs.includes(t)) this.subs.push(t); if (this.connected) this.subSend(t); }
    subSend(t) { const pid = this.pid++; this.ws.send(this.pkt(0x82, this.cat(new Uint8Array([pid >> 8, pid & 255]), this.encStr(t), new Uint8Array([0])))); }
    publish(t, obj) { if (!this.ws || this.ws.readyState !== 1) return; this.ws.send(this.pkt(0x30, this.cat(this.encStr(t), new TextEncoder().encode(JSON.stringify(obj))))); }
    close() { if (this.ping) clearInterval(this.ping); if (this.ws) try { this.ws.close(); } catch {} this.connected = false; }
  }

  class JojoFighterGame {
    constructor(canvas, overlayEl, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.overlay = overlayEl;
      this.cb = callbacks;
      this.mode = 'menu';
      this.selectedChar = 0;
      this.storyIdx = 0;
      this.arcadeStage = 0;
      this.arcadeOrder = [];
      this.savedStory = this.loadProgress();
      this.input = { left: false, right: false, up: false, down: false };
      this.fx = new window.PeakFX.FXSystem();
      this.cutIn = { t: 0, name: '', stand: '', col: '#a855f7', id: 'jotaro' };
      this.mqtt = null;
      this.peerId = 'p_' + Math.random().toString(36).slice(2, 8);
      this.isOnline = false;
      this.syncT = 0;
      this.showMenu();
    }

    loadProgress() { try { return JSON.parse(localStorage.getItem('peakchaos_jojo_story') || '{"cleared":0}'); } catch { return { cleared: 0 }; } }
    saveProgress(cleared) { try { localStorage.setItem('peakchaos_jojo_story', JSON.stringify({ cleared })); } catch {} }
    reset() { this.disconnectOnline(); this.showMenu(); }
    disconnectOnline() { if (this.mqtt) { this.mqtt.close(); this.mqtt = null; } if (this.qTimer) clearInterval(this.qTimer); this.isOnline = false; }

    detachInput() {
      this.disconnectOnline();
      if (this._onKeyDown) window.removeEventListener('keydown', this._onKeyDown);
      if (this._onKeyUp) window.removeEventListener('keyup', this._onKeyUp);
    }

    attachInput() {
      this._onKeyDown = (e) => {
        if (this.mode !== 'fight') return;
        if (e.key === 'ArrowLeft' || e.key === 'a') this.input.left = true;
        if (e.key === 'ArrowRight' || e.key === 'd') this.input.right = true;
        if (e.key === 'ArrowUp' || e.key === 'w') this.input.up = true;
        if (e.key === 'ArrowDown' || e.key === 's') this.input.down = true;
        if (e.key === 'j') this.triggerAttack('light');
        if (e.key === 'k') this.triggerAttack('heavy');
        if (e.key === 'l') this.toggleStand();
        if (e.key === 'u') this.triggerSuper();
      };
      this._onKeyUp = (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a') this.input.left = false;
        if (e.key === 'ArrowRight' || e.key === 'd') this.input.right = false;
        if (e.key === 'ArrowUp' || e.key === 'w') this.input.up = false;
        if (e.key === 'ArrowDown' || e.key === 's') this.input.down = false;
      };
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
    }

    showMenu() {
      this.mode = 'menu';
      window.SFX.playTrack('battle');
      this.cb.setHud('BIZARRE HERITAGE', 'Story • Arcade • Online');
      this.overlay.innerHTML = `
        <div class="party-lobby">
          <div class="lobby-box anim-pop" style="border-radius:28px;border-color:rgba(168,85,247,0.55);">
            <div style="text-align:center;font-size:11px;font-weight:900;letter-spacing:2px;color:#f59e0b;">PS1 STAND ACTION &bull; PNG ART &bull; LIVE ONLINE</div>
            <h2 style="font-size:28px;background:linear-gradient(135deg,#f59e0b,#ec4899,#a855f7);-webkit-background-clip:text;color:transparent;">BIZARRE HERITAGE</h2>

            <button id="jj-story-btn" class="primary-btn" style="background:linear-gradient(135deg,#a855f7,#ec4899);padding:15px;">
              &#128214; SUPER STORY MODE
              <div style="font-size:11px;font-weight:600;opacity:0.9;">8 Chapters &bull; ${this.savedStory.cleared}/8 Cleared (Offline)</div>
            </button>

            <button id="jj-arcade-btn" class="primary-btn" style="background:linear-gradient(135deg,#f59e0b,#ef4444);padding:15px;">
              &#9876; ARCADE MODE
              <div style="font-size:11px;font-weight:600;opacity:0.9;">6 Stand Fighters &bull; 6-Stage Ladder (Offline)</div>
            </button>

            <button id="jj-online-btn" class="primary-btn" style="background:linear-gradient(135deg,#22d3ee,#3b82f6);padding:15px;">
              &#127760; ONLINE VERSUS MODE
              <div style="font-size:11px;font-weight:600;opacity:0.9;">Live 1v1 Room Code &amp; Quick Match</div>
            </button>
          </div>
        </div>
      `;
      this.overlay.querySelector('#jj-story-btn').onclick = () => { window.SFX.tick(); this.showStorySelect(); };
      this.overlay.querySelector('#jj-arcade-btn').onclick = () => { window.SFX.tick(); this.showArcadeSelect(); };
      this.overlay.querySelector('#jj-online-btn').onclick = () => { window.SFX.tick(); this.showOnlineLobby(); };
    }

    showOnlineLobby() {
      this.mode = 'onlineMenu';
      this.cb.setHud('JJBA ONLINE VERSUS', 'Select Fighter & Room');
      this.overlay.innerHTML = `
        <div class="party-lobby">
          <div class="lobby-box anim-pop" style="border-radius:26px;">
            <h2>&#127760; Online Stand Versus</h2>
            <div class="mini-grid">
              ${ROSTER.map((c, idx) => `
                <button class="mini-btn ${this.selectedChar === idx ? 'active' : ''}" data-opick="${idx}" style="display:flex;align-items:center;gap:8px;border-radius:16px;">
                  <img src="media/char_${c.id}.png" style="width:36px;height:36px;border-radius:10px;object-fit:cover;" alt="${c.name}" />
                  <div><strong style="color:${c.accent};margin:0;">${c.name}</strong><span style="font-size:10px;color:#94a3b8">${c.stand}</span></div>
                </button>
              `).join('')}
            </div>
            <div style="display:flex;gap:8px;">
              <button id="jjo-create" class="primary-btn" style="flex:1;padding:12px;">Create Room</button>
              <button id="jjo-quick" class="ghost-btn" style="flex:1;">Quick Match</button>
            </div>
            <div style="display:flex;gap:8px;">
              <input id="jjo-code" placeholder="4-Digit Code" maxlength="8" style="flex:1;background:#090e1c;border:1px solid rgba(148,163,184,0.3);color:#fff;padding:10px;border-radius:12px;font-weight:800;text-transform:uppercase;" />
              <button id="jjo-join" class="pill-opt active" style="flex:0 0 90px;">Join</button>
            </div>
            <button id="jjo-back" class="ghost-btn">Back</button>
          </div>
        </div>
      `;
      this.overlay.querySelectorAll('[data-opick]').forEach((b) => {
        b.onclick = () => { this.selectedChar = Number(b.dataset.opick); window.SFX.tick(); this.showOnlineLobby(); };
      });
      this.overlay.querySelector('#jjo-create').onclick = () => this.connectOnline('host', String(Math.floor(1000 + Math.random() * 9000)));
      this.overlay.querySelector('#jjo-join').onclick = () => {
        const c = (this.overlay.querySelector('#jjo-code').value || '').trim().toUpperCase();
        if (c.length >= 3) this.connectOnline('guest', c);
      };
      this.overlay.querySelector('#jjo-quick').onclick = () => this.connectOnline('quick', 'LOBBY');
      this.overlay.querySelector('#jjo-back').onclick = () => this.showMenu();
    }

    connectOnline(role, code) {
      this.disconnectOnline();
      this.isOnline = true;
      this.roomCode = code;
      this.amHost = role === 'host';
      const myChar = ROSTER[this.selectedChar].id;
      this.overlay.innerHTML = `
        <div class="party-lobby"><div class="lobby-box anim-pop" style="text-align:center;">
          <h2>&#127760; ${role === 'quick' ? 'Quick Matchmaking...' : 'Room ' + code}</h2>
          <p id="jjo-status" style="color:#22d3ee;">Connecting to WSS server...</p>
          <button id="jjo-cancel" class="ghost-btn">Cancel</button>
        </div></div>
      `;
      this.overlay.querySelector('#jjo-cancel').onclick = () => { this.disconnectOnline(); this.showOnlineLobby(); };

      this.mqtt = new OnlineMqtt(
        (st, msg) => {
          const el = this.overlay.querySelector('#jjo-status');
          if (el) el.textContent = st === 'connected' ? (role === 'host' ? `Share Code: ${code} — Waiting for rival...` : role === 'quick' ? 'Searching for Stand opponent...' : `Joining ${code}...`) : msg;
          if (st === 'connected') {
            if (role === 'quick') {
              this.mqtt.subscribe('peakchaos/jojo/lobby/v1');
              this.qTimer = setInterval(() => this.mqtt.publish('peakchaos/jojo/lobby/v1', { type: 'seek', peer: this.peerId, char: myChar }), 1500);
            } else {
              this.mqtt.subscribe(`peakchaos/jojo/room/${code}`);
              if (role === 'guest') this.mqtt.publish(`peakchaos/jojo/room/${code}`, { type: 'join', peer: this.peerId, char: myChar });
            }
          }
        },
        (topic, raw) => {
          let d; try { d = JSON.parse(raw); } catch { return; }
          if (d.peer === this.peerId) return;
          if (topic === 'peakchaos/jojo/lobby/v1' && d.type === 'seek' && this.mode !== 'fight') {
            clearInterval(this.qTimer);
            this.roomCode = [this.peerId, d.peer].sort().join('_');
            this.amHost = this.peerId < d.peer;
            this.mqtt.subscribe(`peakchaos/jojo/room/${this.roomCode}`);
            this.mqtt.publish(`peakchaos/jojo/room/${this.roomCode}`, { type: 'start', peer: this.peerId, char: myChar });
            this.startOnlineFight(myChar, d.char);
          } else if ((d.type === 'join' || d.type === 'start') && this.mode !== 'fight') {
            if (d.type === 'join') this.mqtt.publish(`peakchaos/jojo/room/${this.roomCode}`, { type: 'start', peer: this.peerId, char: myChar });
            this.startOnlineFight(myChar, d.char);
          } else if (d.type === 'sync' && this.mode === 'fight') {
            this.p2.x = -d.x; this.p2.y = d.y; this.p2.state = d.st; this.p2.standOn = d.so;
            if (d.atk && this.p2.state !== 'attack') this.startAttack(this.p2, d.atk);
            if (d.sup) this.startSuper(this.p2);
            this.p1.hp = Math.min(this.p1.hp, d.oppHp);
          }
        }
      );
      this.mqtt.connect();
    }

    startOnlineFight(myId, oppId) {
      this.campaignType = 'online';
      this.launchFight(myId, oppId, { stageName: 'ONLINE ARENA', img: 'stage_cairo.png', intro: `${myId.toUpperCase()} VS ${oppId.toUpperCase()}!`, difficulty: 1 });
    }

    showStorySelect() {
      this.mode = 'storySelect';
      this.cb.setHud('SUPER STORY MODE', `${this.savedStory.cleared}/8 Chapters`);
      this.overlay.innerHTML = `
        <div class="party-lobby">
          <div class="lobby-box anim-pop" style="max-height:86vh;overflow-y:auto;border-radius:26px;">
            <h2>&#128214; Super Story Chapters</h2>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${STORY_CHAPTERS.map((ch, idx) => `
                <button class="mini-btn ${idx <= this.savedStory.cleared ? 'active' : ''}" data-ch="${idx}" style="border-radius:16px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
                  <img src="media/char_${ch.enemy}.png" style="width:42px;height:42px;border-radius:12px;object-fit:cover;" alt="${ch.enemy}" />
                  <div style="flex:1;">
                    <strong>${ch.title}</strong>
                    <span style="color:#94a3b8">${ch.player.toUpperCase()} vs ${ch.enemy.toUpperCase()}</span>
                  </div>
                  <span>${idx < this.savedStory.cleared ? '&#9989;' : '&#9654;'}</span>
                </button>
              `).join('')}
            </div>
            <button id="jj-back-menu" class="ghost-btn">Back</button>
          </div>
        </div>
      `;
      this.overlay.querySelectorAll('[data-ch]').forEach((b) => {
        b.onclick = () => { this.storyIdx = Number(b.dataset.ch); this.startStoryChapter(this.storyIdx); };
      });
      this.overlay.querySelector('#jj-back-menu').onclick = () => this.showMenu();
    }

    showArcadeSelect() {
      this.mode = 'arcadeSelect';
      this.cb.setHud('ARCADE MODE', 'Select Stand Fighter');
      this.overlay.innerHTML = `
        <div class="party-lobby">
          <div class="lobby-box anim-pop" style="border-radius:26px;">
            <h2>&#9876; Select Stand User</h2>
            <div class="mini-grid">
              ${ROSTER.map((c, idx) => `
                <button class="mini-btn ${this.selectedChar === idx ? 'active' : ''}" data-pick="${idx}" style="display:flex;align-items:center;gap:8px;border-radius:18px;border-top:3px solid ${c.standCol}">
                  <img src="media/char_${c.id}.png" style="width:44px;height:44px;border-radius:12px;object-fit:cover;" alt="${c.name}" />
                  <div>
                    <strong style="color:${c.accent};margin:0;">${c.name}</strong>
                    <span style="color:#cbd5e1;font-size:10px;">${c.stand}</span>
                  </div>
                </button>
              `).join('')}
            </div>
            <button id="jj-start-arc" class="primary-btn">Enter Arcade Ladder</button>
            <button id="jj-back-menu" class="ghost-btn">Back</button>
          </div>
        </div>
      `;
      this.overlay.querySelectorAll('[data-pick]').forEach((b) => {
        b.onclick = () => { this.selectedChar = Number(b.dataset.pick); window.SFX.tick(); this.showArcadeSelect(); };
      });
      this.overlay.querySelector('#jj-start-arc').onclick = () => {
        const pId = ROSTER[this.selectedChar].id;
        this.arcadeOrder = ROSTER.filter((r) => r.id !== pId).map((r) => r.id);
        this.arcadeOrder.push('dio');
        this.arcadeStage = 0;
        this.startArcadeMatch();
      };
      this.overlay.querySelector('#jj-back-menu').onclick = () => this.showMenu();
    }

    startStoryChapter(idx) {
      this.isOnline = false;
      const ch = STORY_CHAPTERS[idx];
      this.campaignType = 'story';
      this.launchFight(ch.player, ch.enemy, { stageName: ch.stage, img: ch.img, intro: ch.intro, difficulty: 0.72 + idx * 0.05 });
    }

    startArcadeMatch() {
      this.isOnline = false;
      const pId = ROSTER[this.selectedChar].id;
      const eId = this.arcadeOrder[this.arcadeStage];
      const st = STAGES[this.arcadeStage % STAGES.length];
      this.campaignType = 'arcade';
      this.launchFight(pId, eId, { stageName: `Stage ${this.arcadeStage + 1}: ${st.name}`, img: st.img, intro: `${pId.toUpperCase()} VS ${eId.toUpperCase()}`, difficulty: 0.75 + this.arcadeStage * 0.06 });
    }

    makeFighter(charId, x, facing) {
      const def = ROSTER.find((r) => r.id === charId) || ROSTER[0];
      return { def, x, y: 0, vx: 0, vy: 0, facing, hp: 1000, maxHp: 1000, standGuard: 100, standOn: true, meter: 100, state: 'idle', stateT: 0, atkKind: null, hitApplied: false, combo: 0, stunT: 0 };
    }

    launchFight(pId, eId, opts) {
      this.mode = 'fight';
      this.stage = opts;
      this.p1 = this.makeFighter(pId, -130, 1);
      this.p2 = this.makeFighter(eId, 130, -1);
      this.rounds = { p1: 0, p2: 0 };
      this.roundTime = 99; this.hitstop = 0; this.shake = 0;
      this.timeStop = { active: false, owner: null, t: 0 };
      this.projs = [];
      this.vsSplashT = 1.65; // Animated PNG VS splash!
      this.banner = opts.intro || 'FIGHT!';
      this.bannerT = 2.0;
      this.roundOver = false;
      this.aiThinkT = 0.25;
      this.cb.setHud(opts.stageName, this.isOnline ? 'ONLINE 1V1' : 'BEST OF 3');
      this.renderFightControls();
      window.SFX.victory();
    }

    renderFightControls() {
      this.overlay.innerHTML = `
        <div style="position:fixed;inset:0;pointer-events:none;">
          <div class="interactive" style="position:fixed;left:14px;bottom:18px;display:grid;grid-template-columns:54px 54px 54px;grid-template-rows:54px 54px;gap:6px;">
            <div></div>
            <button id="jj-up" class="hud-btn" style="width:54px;height:54px;border-radius:18px;">▲</button>
            <div></div>
            <button id="jj-left" class="hud-btn" style="width:54px;height:54px;border-radius:18px;">◀</button>
            <button id="jj-down" class="hud-btn" style="width:54px;height:54px;border-radius:18px;">▼</button>
            <button id="jj-right" class="hud-btn" style="width:54px;height:54px;border-radius:18px;">▶</button>
          </div>
          <div class="interactive" style="position:fixed;right:14px;bottom:18px;display:grid;grid-template-columns:60px 60px;gap:8px;">
            <button id="jj-light" class="hud-btn" style="width:60px;height:54px;border-radius:18px;background:rgba(34,211,238,0.28);border-color:#22d3ee;">L</button>
            <button id="jj-heavy" class="hud-btn" style="width:60px;height:54px;border-radius:18px;background:rgba(245,158,11,0.28);border-color:#f59e0b;">H</button>
            <button id="jj-stand" class="hud-btn" style="width:60px;height:54px;border-radius:18px;background:rgba(168,85,247,0.32);border-color:#a855f7;font-size:12px;">STAND</button>
            <button id="jj-super" class="hud-btn" style="width:60px;height:54px;border-radius:18px;background:rgba(236,72,153,0.35);border-color:#ec4899;font-size:12px;">SUPER</button>
          </div>
        </div>
      `;
      const hold = (id, key) => {
        const el = this.overlay.querySelector(id);
        const on = (e) => { e.preventDefault(); this.input[key] = true; };
        const off = (e) => { e.preventDefault(); this.input[key] = false; };
        el.addEventListener('touchstart', on, { passive: false }); el.addEventListener('touchend', off, { passive: false });
        el.addEventListener('touchcancel', off); el.addEventListener('mousedown', on); el.addEventListener('mouseup', off); el.addEventListener('mouseleave', off);
      };
      hold('#jj-left', 'left'); hold('#jj-right', 'right'); hold('#jj-up', 'up'); hold('#jj-down', 'down');
      const tap = (id, fn) => {
        const el = this.overlay.querySelector(id);
        el.addEventListener('touchstart', (e) => { e.preventDefault(); fn(); }, { passive: false });
        el.addEventListener('mousedown', (e) => { e.preventDefault(); fn(); });
      };
      tap('#jj-light', () => this.triggerAttack('light'));
      tap('#jj-heavy', () => this.triggerAttack('heavy'));
      tap('#jj-stand', () => this.toggleStand());
      tap('#jj-super', () => this.triggerSuper());
    }

    toggleStand() {
      if (this.roundOver || this.p1.stunT > 0 || this.p1.standGuard <= 0) return;
      this.p1.standOn = !this.p1.standOn;
      window.SFX.whoosh(); window.Haptics.tap();
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      this.fx.ring(w * 0.5 + this.p1.x, h - 195, this.p1.def.standCol, 70);
      this.fx.popText(w * 0.5 + this.p1.x, h - 235, this.p1.standOn ? 'STAND ON!' : 'STAND OFF', this.p1.def.standCol);
    }

    triggerAttack(kind) { if (!this.roundOver && this.p1.stunT <= 0 && this.p1.state !== 'attack') this.startAttack(this.p1, kind); }
    triggerSuper() { if (!this.roundOver && this.p1.stunT <= 0 && this.p1.meter >= 100) this.startSuper(this.p1); else if (this.p1.meter < 100) window.SFX.bonk(); }

    startAttack(f, kind) {
      f.state = 'attack'; f.atkKind = kind; f.hitApplied = false; f.stateT = kind === 'light' ? 0.24 : 0.42;
      window.SFX.whoosh();
      if (f === this.p1 && this.isOnline && this.mqtt) this.mqtt.publish(`peakchaos/jojo/room/${this.roomCode}`, { type: 'sync', peer: this.peerId, x: f.x, y: f.y, st: f.state, so: f.standOn, atk: kind, oppHp: this.p2.hp });
      if (f.standOn && kind === 'heavy') this.fx.popText(this.canvas.clientWidth * 0.5 + f.x, this.canvas.clientHeight - 245, f.def.rushCry, f.def.standCol);
    }

    startSuper(f) {
      f.meter -= 100; f.standOn = true; window.SFX.victory(); window.Haptics.success(); this.shake = 14;
      this.cutIn = { t: 0.9, name: f.def.name, stand: f.def.superName, col: f.def.standCol, id: f.def.id };
      if (f === this.p1 && this.isOnline && this.mqtt) this.mqtt.publish(`peakchaos/jojo/room/${this.roomCode}`, { type: 'sync', peer: this.peerId, x: f.x, y: f.y, st: f.state, so: f.standOn, sup: true, oppHp: this.p2.hp });
      if (f.def.superType === 'timestop') { this.timeStop = { active: true, owner: f, t: 2.6 }; }
      else if (f.def.superType === 'beam') {
        for (let i = 0; i < 6; i++) setTimeout(() => this.projs.push({ owner: f, x: f.x + f.facing * 35, y: -56 + (i - 2.5) * 14, vx: f.facing * 540, dmg: 38, col: f.def.accent }), i * 65);
      } else { f.vx = f.facing * 520; this.startAttack(f, 'superRush'); f.stateT = 0.55; }
    }

    resolveHit(att, def, dmg, knockX, standChip) {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight, sx = w * 0.5 + def.x, sy = h - 195 + def.y;
      const blocking = (def === this.p1 && ((def.facing === 1 && this.input.left) || (def.facing === -1 && this.input.right))) || (def === this.p2 && def.state === 'block');
      if (blocking && !this.timeStop.active) {
        def.hp = Math.max(0, def.hp - Math.floor(dmg * 0.18)); def.vx = att.facing * knockX * 0.45;
        if (def.standOn) { def.standGuard = Math.max(0, def.standGuard - standChip); if (def.standGuard <= 0) { def.standOn = false; def.stunT = 1.1; this.fx.popText(sx, sy - 45, 'STAND CRASH!', '#ef4444'); } }
        window.SFX.clank(0.6); this.fx.burst(sx, sy, '#38bdf8', 7, 160);
      } else {
        def.hp = Math.max(0, def.hp - dmg); def.vx = att.facing * knockX; def.vy = -120; def.stunT = 0.28;
        att.combo++; att.meter = Math.min(300, att.meter + 28); def.meter = Math.min(300, def.meter + 14);
        this.hitstop = 0.055; this.shake = 8; window.SFX.clank(1.25); window.Haptics.heavy();
        this.fx.burst(sx, sy, att.def.standCol, 12, 240); this.fx.ring(sx, sy, att.def.accent, 54);
        if (att.combo >= 2) this.fx.popText(sx, sy - 40, `${att.combo} HITS!`, '#fbbf24');
      }
    }

    updateFighter(f, opp, dt, isPlayer) {
      if (this.timeStop.active && this.timeStop.owner !== f) return;
      f.facing = opp.x >= f.x ? 1 : -1;
      if (f.stunT > 0) { f.stunT -= dt; f.state = 'stun'; }
      else if (f.state === 'attack') {
        f.stateT -= dt;
        const reach = f.def.range * (f.standOn ? 1.28 : 0.82);
        if (!f.hitApplied && f.stateT <= (f.atkKind === 'light' ? 0.14 : 0.24)) {
          f.hitApplied = true;
          const dx = (opp.x - f.x) * f.facing;
          if (dx >= -15 && dx <= reach && Math.abs(opp.y - f.y) < 75) {
            const base = f.atkKind === 'light' ? 52 : f.atkKind === 'superRush' ? 175 : 98;
            this.resolveHit(f, opp, Math.floor(base * f.def.power * (f.standOn ? 1.25 : 1)), f.atkKind === 'light' ? 140 : 280, f.standOn ? 24 : 10);
          }
        }
        if (f.stateT <= 0) { f.state = 'idle'; opp.combo = 0; }
      } else if (isPlayer) {
        const move = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
        f.vx = move * f.def.speed;
        if (this.input.up && f.y >= 0) { f.vy = -460; window.SFX.whoosh(); }
        f.state = move !== 0 ? 'walk' : 'idle';
      }
      if (!f.standOn && f.standGuard < 100) f.standGuard = Math.min(100, f.standGuard + 16 * dt);
      f.vy += 1280 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.y >= 0) { f.y = 0; f.vy = 0; }
      f.vx *= 0.85; f.x = Math.max(-270, Math.min(270, f.x));
    }

    updateAI(dt) {
      if (this.isOnline) return;
      if (this.timeStop.active && this.timeStop.owner !== this.p2) return;
      if (this.p2.stunT > 0 || this.p2.state === 'attack') return;
      this.aiThinkT -= dt;
      const dist = Math.abs(this.p1.x - this.p2.x), diff = this.stage.difficulty || 0.8;
      if (this.aiThinkT <= 0) {
        this.aiThinkT = 0.22;
        if (this.p2.meter >= 100 && dist < 170 && Math.random() < 0.28 * diff) { this.startSuper(this.p2); return; }
        if (dist <= this.p2.def.range * 1.1 && Math.random() < 0.68 * diff) { this.startAttack(this.p2, Math.random() < 0.6 ? 'light' : 'heavy'); return; }
        if (this.p1.state === 'attack' && dist < 110 && Math.random() < 0.5 * diff) { this.p2.state = 'block'; return; }
      }
      if (dist > 72) { this.p2.vx = this.p2.facing * this.p2.def.speed * 0.86; this.p2.state = 'walk'; }
    }

    update(dt) {
      this.fx.update(dt);
      if (this.cutIn.t > 0) this.cutIn.t -= dt;
      if (this.vsSplashT > 0) { this.vsSplashT -= dt; return; }
      if (this.mode !== 'fight') return;
      dt = Math.min(dt, 0.033);
      if (this.bannerT > 0) this.bannerT -= dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - 28 * dt);
      if (this.hitstop > 0) { this.hitstop -= dt; return; }
      if (this.timeStop.active) { this.timeStop.t -= dt; if (this.timeStop.t <= 0) this.timeStop.active = false; }

      if (!this.roundOver) {
        if (!this.timeStop.active) this.roundTime = Math.max(0, this.roundTime - dt);
        this.updateFighter(this.p1, this.p2, dt, true);
        this.updateAI(dt);
        this.updateFighter(this.p2, this.p1, dt, false);
        const sep = this.p2.x - this.p1.x;
        if (Math.abs(sep) < 40) { const p = (40 - Math.abs(sep)) * 0.5 * (sep >= 0 ? 1 : -1); this.p1.x -= p; this.p2.x += p; }
        for (let i = this.projs.length - 1; i >= 0; i--) {
          const pr = this.projs[i]; pr.x += pr.vx * dt;
          const target = pr.owner === this.p1 ? this.p2 : this.p1;
          if (Math.abs(pr.x - target.x) < 28 && Math.abs(pr.y - (target.y - 52)) < 46) { this.resolveHit(pr.owner, target, pr.dmg, 120, 12); this.projs.splice(i, 1); continue; }
          if (Math.abs(pr.x) > 360) this.projs.splice(i, 1);
        }
        if (this.isOnline && this.mqtt) {
          this.syncT -= dt;
          if (this.syncT <= 0) {
            this.syncT = 0.08;
            this.mqtt.publish(`peakchaos/jojo/room/${this.roomCode}`, { type: 'sync', peer: this.peerId, x: this.p1.x, y: this.p1.y, st: this.p1.state, so: this.p1.standOn, oppHp: this.p2.hp });
          }
        }
        if (this.p1.hp <= 0 || this.p2.hp <= 0 || this.roundTime <= 0) {
          this.roundOver = true;
          const p1Won = this.p2.hp <= 0 || (this.roundTime <= 0 && this.p1.hp >= this.p2.hp);
          if (p1Won) this.rounds.p1++; else this.rounds.p2++;
          this.banner = p1Won ? 'RETIRED! ROUND WIN!' : 'K.O.! YOU FELL!'; this.bannerT = 2.0; window.SFX.victory();
          setTimeout(() => {
            if (this.mode !== 'fight') return;
            if (this.rounds.p1 >= 2 || this.rounds.p2 >= 2) this.finishMatch(this.rounds.p1 >= 2);
            else { this.p1.hp = 1000; this.p2.hp = 1000; this.p1.x = -130; this.p2.x = 130; this.roundTime = 99; this.roundOver = false; }
          }, 1600);
        }
      }
    }

    finishMatch(playerWon) {
      if (playerWon && this.campaignType === 'story' && this.storyIdx + 1 > this.savedStory.cleared) {
        this.savedStory.cleared = this.storyIdx + 1; this.saveProgress(this.savedStory.cleared);
      }
      const nextLabel = playerWon
        ? (this.campaignType === 'story' ? (this.storyIdx + 1 < STORY_CHAPTERS.length ? 'Next Chapter' : 'Story Complete!') : this.campaignType === 'online' ? 'Back to Online Lobby' : (this.arcadeStage + 1 < this.arcadeOrder.length ? 'Next Opponent' : 'Arcade Champion!'))
        : 'Retry Match';
      const modal = document.createElement('div');
      modal.className = 'victory-banner';
      modal.innerHTML = `
        <div class="lobby-box anim-pop" style="border-radius:26px;">
          <h2>${playerWon ? '&#127942; RETIRED!' : '&#128128; TO BE CONTINUED...'}</h2>
          <p style="text-align:center;color:#e2e8f0;font-style:italic;">"${playerWon ? this.p1.def.quote : this.p2.def.quote}"</p>
          <button id="jj-next" class="primary-btn">${nextLabel}</button>
          <button id="jj-menu" class="ghost-btn">Bizarre Heritage Menu</button>
        </div>
      `;
      modal.querySelector('#jj-next').onclick = () => {
        modal.remove();
        if (this.campaignType === 'online') { this.disconnectOnline(); this.showOnlineLobby(); }
        else if (!playerWon) { if (this.campaignType === 'story') this.startStoryChapter(this.storyIdx); else this.startArcadeMatch(); }
        else if (this.campaignType === 'story') { if (this.storyIdx + 1 < STORY_CHAPTERS.length) this.startStoryChapter(++this.storyIdx); else this.showStorySelect(); }
        else { if (this.arcadeStage + 1 < this.arcadeOrder.length) { this.arcadeStage++; this.startArcadeMatch(); } else this.showArcadeSelect(); }
      };
      modal.querySelector('#jj-menu').onclick = () => { modal.remove(); this.reset(); };
      this.overlay.appendChild(modal);
    }

    drawFighter(ctx, f, groundY, w) {
      const sx = w * 0.5 + f.x, sy = groundY + f.y;
      const bob = f.state === 'walk' ? Math.sin(performance.now() * 0.018) * 4 : Math.sin(performance.now() * 0.004) * 2;
      ctx.save(); ctx.translate(sx, sy); ctx.scale(f.facing, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
      if (f.standOn) {
        const atkExt = f.state === 'attack' ? 42 : 0;
        ctx.save(); ctx.translate(-22 + atkExt, -64 + Math.sin(performance.now() * 0.008) * 5);
        ctx.fillStyle = f.def.standCol; ctx.globalAlpha = 0.24; ctx.beginPath(); ctx.ellipse(0, -14, 28, 44, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.88;
        window.PeakFX.drawGlossyRect(ctx, -16, -42, 32, 48, 10, f.def.standCol, '#1e1b4b', f.def.accent);
        ctx.fillStyle = f.def.accent; ctx.beginPath(); ctx.arc(-16, -38, 8, 0, Math.PI * 2); ctx.arc(16, -38, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = f.def.standCol; ctx.beginPath(); ctx.arc(0, -52, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(3, -55, 6, 3);
        if (f.state === 'attack') { ctx.fillStyle = f.def.accent; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(26 + k * 14, -30 + (k % 2 === 0 ? -10 : 10), 8, 0, Math.PI * 2); ctx.fill(); } }
        ctx.restore();
      }
      ctx.fillStyle = f.def.coat; ctx.beginPath(); ctx.moveTo(-12, -50 + bob); ctx.lineTo(-26 - Math.abs(f.vx) * 0.04, -4); ctx.lineTo(-4, -8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = f.def.body; ctx.beginPath(); ctx.roundRect(-12, -28, 10, 28, 4); ctx.roundRect(2, -28, 10, 28, 4); ctx.fill();
      window.PeakFX.drawGlossyRect(ctx, -15, -78 + bob, 30, 52, 9, f.def.coat, f.def.body, 'rgba(255,255,255,0.2)');
      ctx.fillStyle = f.def.accent; ctx.beginPath(); ctx.roundRect(-12, -78 + bob, 24, 9, 4); ctx.fill();
      ctx.fillStyle = f.def.skin; ctx.beginPath(); ctx.arc(0, -90 + bob, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.fillRect(4, -93 + bob, 5, 3);
      ctx.fillStyle = f.def.hat === 'tall' ? '#e2e8f0' : f.def.accent;
      if (f.def.hat === 'tall') ctx.fillRect(-9, -118 + bob, 18, 22); else ctx.beginPath(), ctx.roundRect(-13, -104 + bob, 28, 9, 4), ctx.fill();
      if (f.state === 'attack') { ctx.fillStyle = f.def.accent; ctx.beginPath(); ctx.roundRect(10, -70 + bob, 32, 11, 5); ctx.fill(); }
      ctx.restore();
    }

    draw() {
      const ctx = this.ctx, w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      if (this.mode !== 'fight') { ctx.fillStyle = '#080c17'; ctx.fillRect(0, 0, w, h); return; }

      // Real PNG Stage Backdrop
      const bgImg = getImg(this.stage.img || 'stage_cairo.png');
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, w, h);
        if (this.timeStop.active) { ctx.fillStyle = 'rgba(30,27,75,0.55)'; ctx.fillRect(0, 0, w, h); }
      } else {
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
      }

      ctx.save();
      if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      const groundY = h - 135;
      ctx.fillStyle = 'rgba(15,23,42,0.86)'; ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();

      this.drawFighter(ctx, this.p1, groundY, w);
      this.drawFighter(ctx, this.p2, groundY, w);
      this.projs.forEach((pr) => { ctx.fillStyle = pr.col; ctx.beginPath(); ctx.arc(w * 0.5 + pr.x, groundY + pr.y, 9, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();

      // HUD Bars + PNG Portraits
      const barW = Math.min(155, w * 0.30);
      const drawBar = (x, f, right) => {
        const pImg = getImg(`char_${f.def.id}.png`);
        const px = right ? x + barW + 6 : x - 44;
        if (pImg && pImg.complete && pImg.naturalWidth > 0) {
          ctx.save(); ctx.beginPath(); ctx.roundRect(px, 64, 38, 38, 10); ctx.clip();
          ctx.drawImage(pImg, px, 64, 38, 38); ctx.restore();
          ctx.strokeStyle = f.def.standCol; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(px, 64, 38, 38, 10); ctx.stroke();
        }
        window.PeakFX.drawGlossyRect(ctx, x, 66, barW, 18, 9, '#0f172a', '#020617', 'rgba(255,255,255,0.25)');
        const fill = Math.max(0, (f.hp / f.maxHp) * (barW - 4));
        if (fill > 0) window.PeakFX.drawGlossyRect(ctx, right ? x + barW - 2 - fill : x + 2, 68, fill, 14, 7, f.hp > 300 ? '#fbbf24' : '#ef4444', '#b45309');
        ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.roundRect(x, 88, (f.standGuard / 100) * barW, 5, 3); ctx.fill();
        ctx.fillStyle = f.meter >= 100 ? '#22d3ee' : '#475569'; ctx.beginPath(); ctx.roundRect(x, 96, (f.meter / 300) * barW, 6, 3); ctx.fill();
      };
      drawBar(56, this.p1, false); drawBar(w - 56 - barW, this.p2, true);

      ctx.fillStyle = '#fbbf24'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(Math.ceil(this.roundTime)), w * 0.5, 84);
      ctx.fillStyle = '#cbd5e1'; ctx.font = '700 11px sans-serif';
      ctx.fillText(`${this.rounds.p1} - ${this.rounds.p2}`, w * 0.5, 100);

      // Animated VS Splash Intro with PNG Portraits!
      if (this.vsSplashT > 0) {
        ctx.fillStyle = 'rgba(4,7,15,0.82)'; ctx.fillRect(0, 0, w, h);
        const slide = Math.min(1, (1.65 - this.vsSplashT) * 3.5);
        const im1 = getImg(`char_${this.p1.def.id}.png`), im2 = getImg(`char_${this.p2.def.id}.png`);
        if (im1 && im1.complete) ctx.drawImage(im1, -140 + slide * (w * 0.16 + 140), h * 0.28, 140, 140);
        if (im2 && im2.complete) ctx.drawImage(im2, w + 140 - slide * (w * 0.16 + 280), h * 0.28, 140, 140);
        ctx.fillStyle = '#fbbf24'; ctx.font = '900 34px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('VS', w * 0.5, h * 0.39);
      }

      if (this.cutIn.t > 0) {
        ctx.save(); ctx.globalAlpha = Math.min(1, this.cutIn.t * 2);
        window.PeakFX.drawGlossyRect(ctx, 14, h * 0.42, w - 28, 72, 22, this.cutIn.col, '#0f172a', '#fbbf24');
        const cim = getImg(`char_${this.cutIn.id}.png`);
        if (cim && cim.complete) ctx.drawImage(cim, 22, h * 0.42 + 6, 60, 60);
        ctx.fillStyle = '#fff'; ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${this.cutIn.name}: ${this.cutIn.stand}!`, w * 0.54, h * 0.42 + 43);
        ctx.restore();
      }
      if (this.bannerT > 0 && this.vsSplashT <= 0) {
        window.PeakFX.drawGlossyRect(ctx, w * 0.5 - 155, h * 0.34, 310, 42, 21, '#1e293b', '#090e1c', '#fbbf24');
        ctx.fillStyle = '#fbbf24'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(this.banner, w * 0.5, h * 0.34 + 26);
      }
      this.fx.draw(ctx);
    }
  }

  window.JojoFighterGame = JojoFighterGame;
})();
