// 46 Distinct Full Games Browser & Unified Runner
(function () {
  const HS_KEY = 'peakchaos_arcade_hs_v1';

  function loadHS() {
    try { return JSON.parse(localStorage.getItem(HS_KEY) || '{}'); } catch { return {}; }
  }
  function saveHS(map) {
    try { localStorage.setItem(HS_KEY, JSON.stringify(map)); } catch {}
  }

  class ArcadeHubGame {
    constructor(canvas, overlayEl, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.overlay = overlayEl;
      this.cb = callbacks;
      this.hs = loadHS();
      this.query = '';
      this.activeCat = 'All';
      this.running = null;
      this.curGame = null;
      this.dragOrigin = null;
      this.showCatalog();
    }

    reset() {
      if (this.curGame) this.launch(this.curGame);
      else this.showCatalog();
    }

    showCatalog() {
      this.running = null;
      this.curGame = null;
      const games = window.ARCADE_GAMES || [];
      const cats = ['All', ...Array.from(new Set(games.map((g) => g.cat)))];
      const filtered = games.filter((g) => {
        const matchCat = this.activeCat === 'All' || g.cat === this.activeCat;
        const matchQ = !this.query || g.title.toLowerCase().includes(this.query.toLowerCase()) || g.cat.toLowerCase().includes(this.query.toLowerCase());
        return matchCat && matchQ;
      });
      this.cb.setHud('46 FULL ARCADE GAMES', `${filtered.length} / ${games.length} Distinct Games`);

      this.overlay.innerHTML = `
        <div class="arcade-browser interactive">
          <div class="arcade-top">
            <input id="arc-search" type="search" placeholder="Search ${games.length} unique full games..." value="${this.query.replace(/"/g, '&quot;')}" />
            <button id="arc-rand" class="pill-opt active" style="flex:0 0 auto;padding:8px 12px;">&#127922; Random</button>
          </div>
          <div class="cat-strip">
            ${cats.map((c) => `<button class="cat-chip ${this.activeCat === c ? 'active' : ''}" data-cat="${c}">${c}</button>`).join('')}
          </div>
          <div class="arcade-grid">
            ${filtered.map((g) => `
              <button class="arc-card" data-gid="${g.id}" style="border-top:3px solid ${g.cfg.accent}">
                <span class="arc-id">#${g.id} &bull; ${g.cat}</span>
                <strong>${g.title}</strong>
                <small>${this.hs[g.id] ? 'Best: ' + this.hs[g.id] : (g.cfg.tag || 'Tap to Play')}</small>
              </button>
            `).join('')}
          </div>
        </div>
      `;

      const sIn = this.overlay.querySelector('#arc-search');
      sIn.oninput = () => {
        this.query = sIn.value;
        this.showCatalog();
        const nextIn = this.overlay.querySelector('#arc-search');
        nextIn.focus();
        nextIn.setSelectionRange(this.query.length, this.query.length);
      };
      this.overlay.querySelector('#arc-rand').onclick = () => {
        const pick = games[Math.floor(Math.random() * games.length)];
        this.launch(pick);
      };
      this.overlay.querySelectorAll('[data-cat]').forEach((b) => {
        b.onclick = () => { this.activeCat = b.dataset.cat; window.SFX.tick(); this.showCatalog(); };
      });
      this.overlay.querySelectorAll('[data-gid]').forEach((b) => {
        b.onclick = () => {
          const g = games.find((x) => x.id === Number(b.dataset.gid));
          if (g) this.launch(g);
        };
      });
    }

    launch(game) {
      this.curGame = game;
      this.overlay.innerHTML = `<div id="arc-ctrl-bar" class="mashup-bar"></div>`;
      const bar = this.overlay.querySelector('#arc-ctrl-bar');
      this.cb.setHud(`#${game.id} ${game.title}`, 'Score: 0');

      const api = {
        setScore: (s) => {
          this.cb.setHud(`#${game.id} ${game.title}`, `Score: ${s}`);
          if (!this.hs[game.id] || s > this.hs[game.id]) {
            this.hs[game.id] = s;
            saveHS(this.hs);
          }
        },
        setControls: (btns) => {
          bar.innerHTML = '';
          const libBtn = document.createElement('button');
          libBtn.textContent = '☰ All Games';
          libBtn.onclick = () => this.showCatalog();
          bar.appendChild(libBtn);
          btns.forEach((b) => {
            const el = document.createElement('button');
            el.textContent = b.label;
            el.onclick = () => b.act(el);
            bar.appendChild(el);
          });
        },
        end: (finalScore) => {
          if (!this.hs[game.id] || finalScore > this.hs[game.id]) {
            this.hs[game.id] = finalScore;
            saveHS(this.hs);
          }
          const modal = document.createElement('div');
          modal.className = 'victory-banner';
          modal.innerHTML = `
            <div class="lobby-box">
              <h2>${game.title}</h2>
              <p style="text-align:center;color:#e2e8f0;font-size:15px;">
                Final Score: <strong>${finalScore}</strong><br/>
                <small style="color:#94a3b8">Best: ${this.hs[game.id] || finalScore}</small>
              </p>
              <button id="ag-retry" class="primary-btn">Play Again</button>
              <button id="ag-list" class="ghost-btn">All Games</button>
            </div>
          `;
          modal.querySelector('#ag-retry').onclick = () => { modal.remove(); this.launch(game); };
          modal.querySelector('#ag-list').onclick = () => { modal.remove(); this.showCatalog(); };
          this.overlay.appendChild(modal);
        },
      };

      const factory = window.ArcadeEngines[game.engine];
      this.running = factory(this.canvas, game.cfg, api);
      window.SFX.tick();
    }

    attachInput() {
      const pos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const t = e.changedTouches ? e.changedTouches[0] : e;
        return { x: t.clientX - rect.left, y: t.clientY - rect.top };
      };
      this._down = (e) => {
        if (!this.running) return;
        e.preventDefault();
        const p = pos(e);
        this.dragOrigin = p;
        if (this.running.onDown) this.running.onDown(p.x, p.y);
      };
      this._move = (e) => {
        if (!this.running || !this.dragOrigin) return;
        e.preventDefault();
        const p = pos(e);
        if (this.running.onDrag) this.running.onDrag(p.x, p.y);
      };
      this._up = (e) => {
        if (!this.running || !this.dragOrigin) return;
        const p = pos(e);
        const dx = p.x - this.dragOrigin.x;
        const dy = p.y - this.dragOrigin.y;
        this.dragOrigin = null;
        if (this.running.onUp) this.running.onUp(p.x, p.y);
        if (Math.hypot(dx, dy) > 28 && this.running.onSwipe) {
          this.running.onSwipe(dx, dy);
        } else if (Math.hypot(dx, dy) <= 20 && this.running.onTap) {
          this.running.onTap(p.x, p.y);
        }
      };

      this.canvas.addEventListener('touchstart', this._down, { passive: false });
      this.canvas.addEventListener('touchmove', this._move, { passive: false });
      this.canvas.addEventListener('touchend', this._up);
      this.canvas.addEventListener('mousedown', this._down);
      window.addEventListener('mousemove', this._move);
      window.addEventListener('mouseup', this._up);
    }

    detachInput() {
      this.canvas.removeEventListener('touchstart', this._down);
      this.canvas.removeEventListener('touchmove', this._move);
      this.canvas.removeEventListener('touchend', this._up);
      this.canvas.removeEventListener('mousedown', this._down);
      window.removeEventListener('mousemove', this._move);
      window.removeEventListener('mouseup', this._up);
    }

    update(dt) {
      if (this.running && this.running.update) this.running.update(Math.min(dt, 0.033));
    }

    draw() {
      if (this.running && this.running.draw) this.running.draw();
      else {
        const ctx = this.ctx;
        ctx.fillStyle = '#080c17';
        ctx.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
      }
    }
  }

  window.ArcadeHubGame = ArcadeHubGame;
})();
