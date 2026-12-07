// Procedural Web Audio SFX + Ambient Arcade BGM + Native Android Haptics
(function () {
  let ctx = null;
  let bgmTimer = null;
  let stepIdx = 0;

  const Settings = {
    sound: true,
    bgm: false,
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

  const BGM_NOTES = [220, 261.6, 329.6, 392, 329.6, 261.6, 293.7, 349.2];
  function startBgmLoop() {
    if (bgmTimer) clearInterval(bgmTimer);
    if (!Settings.bgm || !Settings.sound) return;
    bgmTimer = setInterval(() => {
      if (!Settings.bgm || !Settings.sound) return;
      const f = BGM_NOTES[stepIdx % BGM_NOTES.length];
      tone(f, f * 0.99, 0.22, 'triangle', 0.025);
      if (stepIdx % 4 === 0) tone(f * 0.5, f * 0.48, 0.26, 'sine', 0.035);
      stepIdx++;
    }, 280);
  }

  const SFX = {
    clank(intensity = 1) {
      const v = Math.min(0.2, 0.075 * intensity);
      tone(220 + Math.random() * 80, 85, 0.09, 'triangle', v);
      tone(520 + Math.random() * 140, 260, 0.05, 'square', v * 0.35);
    },
    whoosh() { tone(190, 360, 0.08, 'sine', 0.045); },
    splash() {
      tone(340, 580, 0.14, 'sine', 0.09);
      setTimeout(() => tone(480, 740, 0.12, 'sine', 0.07), 50);
    },
    screwPop() { tone(440, 920, 0.09, 'triangle', 0.11); },
    busHorn() {
      tone(280, 275, 0.18, 'sawtooth', 0.075);
      tone(350, 345, 0.18, 'sawtooth', 0.055);
    },
    bonk() { tone(165, 62, 0.16, 'square', 0.13); },
    tick() { tone(660, 540, 0.04, 'sine', 0.06); },
    victory() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, f * 1.02, 0.22, 'triangle', 0.11), i * 90);
      });
    },
    fall() { tone(420, 110, 0.35, 'sawtooth', 0.08); },
    syncBgm: startBgmLoop,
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
