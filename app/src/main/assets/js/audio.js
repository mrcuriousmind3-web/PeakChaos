// Procedural Web Audio SFX + Native Android Haptics Bridge
(function () {
  let ctx = null;

  const Settings = {
    sound: true,
    haptics: true,
    control: 'stick',
    sensitivity: 12,
    chaos: false,
  };

  function ensureAudio() {
    if (!Settings.sound) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, dur, type = 'sine', vol = 0.12) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  const SFX = {
    clank(intensity = 1) {
      const v = Math.min(0.2, 0.07 * intensity);
      tone(220 + Math.random() * 80, 90, 0.09, 'triangle', v);
      tone(520 + Math.random() * 140, 260, 0.05, 'square', v * 0.4);
    },
    whoosh() {
      tone(180, 320, 0.08, 'sine', 0.04);
    },
    splash() {
      tone(340, 580, 0.14, 'sine', 0.09);
      setTimeout(() => tone(480, 720, 0.12, 'sine', 0.07), 50);
    },
    screwPop() {
      tone(420, 880, 0.09, 'triangle', 0.11);
    },
    busHorn() {
      tone(280, 275, 0.18, 'sawtooth', 0.08);
      tone(350, 345, 0.18, 'sawtooth', 0.06);
    },
    bonk() {
      tone(160, 65, 0.16, 'square', 0.13);
    },
    tick() {
      tone(640, 520, 0.04, 'sine', 0.06);
    },
    victory() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, f * 1.02, 0.22, 'triangle', 0.11), i * 95);
      });
    },
    fall() {
      tone(420, 110, 0.35, 'sawtooth', 0.08);
    },
  };

  const Haptics = {
    vibrate(ms) {
      if (!Settings.haptics) return;
      if (window.PeakBridge && typeof window.PeakBridge.vibrate === 'function') {
        window.PeakBridge.vibrate(ms);
      } else if (navigator.vibrate) {
        navigator.vibrate(ms);
      }
    },
    tap() { this.vibrate(12); },
    heavy() { this.vibrate(32); },
    success() { this.vibrate(45); },
  };

  window.PeakSettings = Settings;
  window.SFX = SFX;
  window.Haptics = Haptics;
})();
