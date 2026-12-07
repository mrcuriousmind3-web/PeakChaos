// Procedural Web Audio SFX + Real Stereo WAV Background Music Player + Android Haptics
(function () {
  let ctx = null;
  let currentTrack = '';
  let bgAudio = null;

  const Settings = {
    sound: true,
    bgm: true,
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

  function playTrack(trackKey) {
    if (!trackKey) trackKey = currentTrack || 'hub';
    currentTrack = trackKey;
    if (!Settings.bgm || !Settings.sound) {
      if (bgAudio) { try { bgAudio.pause(); } catch {} }
      return;
    }
    const src = `media/bgm_${trackKey}.wav`;
    if (!bgAudio) {
      bgAudio = new Audio();
      bgAudio.loop = true;
      bgAudio.volume = 0.36;
    }
    if (!bgAudio.src.endsWith(src)) {
      bgAudio.src = src;
    }
    bgAudio.play().catch(() => {});
  }

  // Unlock HTMLAudio on first user gesture
  const unlock = () => {
    ensureAudio();
    if (Settings.bgm && Settings.sound) playTrack(currentTrack || 'hub');
  };
  window.addEventListener('touchstart', unlock, { passive: true, once: true });
  window.addEventListener('mousedown', unlock, { passive: true, once: true });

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
    playTrack,
    syncBgm: () => playTrack(currentTrack || 'hub'),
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
