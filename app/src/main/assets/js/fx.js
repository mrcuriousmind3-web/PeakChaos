// Shared Modern Canvas FX, Glossy Rounded Primitives, Particles & Shockwaves
(function () {
  class FXSystem {
    constructor() {
      this.items = [];
    }

    burst(x, y, color = '#22d3ee', count = 12, speed = 220) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speed * (0.4 + Math.random() * 0.7);
        this.items.push({
          kind: 'dot', x, y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          r: 2.5 + Math.random() * 3.5,
          col: color, life: 0.45 + Math.random() * 0.25, max: 0.7,
        });
      }
    }

    ring(x, y, color = '#fbbf24', maxR = 64) {
      this.items.push({ kind: 'ring', x, y, r: 8, maxR, col: color, life: 0.35, max: 0.35 });
    }

    popText(x, y, text, color = '#ffffff') {
      this.items.push({ kind: 'text', x, y, vy: -48, text, col: color, life: 0.85, max: 0.85 });
    }

    confetti(w, count = 40) {
      const cols = ['#22d3ee', '#ec4899', '#f59e0b', '#84cc16', '#a855f7'];
      for (let i = 0; i < count; i++) {
        this.items.push({
          kind: 'confetti',
          x: Math.random() * w, y: -10 - Math.random() * 60,
          vx: (Math.random() - 0.5) * 140, vy: 120 + Math.random() * 180,
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10,
          col: cols[i % cols.length], life: 2.4, max: 2.4,
        });
      }
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.life -= dt;
        if (it.life <= 0) { this.items.splice(i, 1); continue; }
        if (it.kind === 'dot') {
          it.vy += 320 * dt; it.x += it.vx * dt; it.y += it.vy * dt;
        } else if (it.kind === 'ring') {
          it.r += ((it.maxR - 8) / it.max) * dt;
        } else if (it.kind === 'text') {
          it.y += it.vy * dt;
        } else if (it.kind === 'confetti') {
          it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vr * dt;
        }
      }
    }

    draw(ctx) {
      for (const it of this.items) {
        const a = Math.max(0, it.life / it.max);
        ctx.save();
        ctx.globalAlpha = a;
        if (it.kind === 'dot') {
          ctx.fillStyle = it.col;
          ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.fill();
        } else if (it.kind === 'ring') {
          ctx.strokeStyle = it.col; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.stroke();
        } else if (it.kind === 'text') {
          ctx.fillStyle = it.col; ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6;
          ctx.fillText(it.text, it.x, it.y);
        } else if (it.kind === 'confetti') {
          ctx.translate(it.x, it.y); ctx.rotate(it.rot);
          ctx.fillStyle = it.col; ctx.fillRect(-5, -3, 10, 6);
        }
        ctx.restore();
      }
    }
  }

  window.PeakFX = {
    FXSystem,
    drawGlossyRect(ctx, x, y, w, h, r, topCol, botCol, borderCol) {
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, topCol);
      g.addColorStop(1, botCol);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
      // Top inner gloss highlight
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, y, w, Math.max(6, h * 0.28));
      ctx.restore();
      if (borderCol) {
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        ctx.stroke();
      }
    },
  };
})();
