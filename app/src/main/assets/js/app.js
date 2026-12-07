// App Controller: Hub, Routing, Persistent Stats, Native Share Loop, Ad Reward Hook & BGM Switching
(function () {
  const SAVE_KEY = 'peakchaos_save_v1';
  const defaultSave = { bestHeight: 0, mashupLevel: 1, partyWins: 0, bonusCoins: 0, settings: {} };

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? { ...defaultSave, ...JSON.parse(raw) } : { ...defaultSave };
    } catch { return { ...defaultSave }; }
  }
  function writeSave(data) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch {}
  }

  const save = loadSave();
  Object.assign(window.PeakSettings, save.settings || {});

  window.PeakShare = function (title, text) {
    const msg = `${text}\nDownload PeakChaos Free APK: https://github.com/mrcuriousmind3-web/PeakChaos/releases/latest/download/PeakChaos-signed.apk`;
    if (window.PeakBridge && typeof window.PeakBridge.shareText === 'function') {
      window.PeakBridge.shareText(title, msg);
    } else if (navigator.share) {
      navigator.share({ title, text: msg }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(msg).catch(() => {});
    }
  };

  window.onAdReward = function () {
    save.bonusCoins = (save.bonusCoins || 0) + 100;
    writeSave(save);
    window.SFX.victory();
  };

  const hubScreen = document.getElementById('hub-screen');
  const gameStage = document.getElementById('game-stage');
  const gameHud = document.getElementById('game-hud');
  const hudTitle = document.getElementById('hud-title');
  const hudSub = document.getElementById('hud-sub');
  const overlayUi = document.getElementById('overlay-ui');
  const mainCanvas = document.getElementById('main-canvas');
  const bgCanvas = document.getElementById('hub-bg-canvas');

  let activeGame = null;
  let lastTs = performance.now();

  function refreshHubStats() {
    document.getElementById('stat-best-height').textContent = `${save.bestHeight.toFixed(1)}m`;
    document.getElementById('stat-mashup-lvl').textContent = `${save.mashupLevel}`;
    document.getElementById('stat-party-wins').textContent = `${save.partyWins}`;
  }

  function resizeCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function openMode(mode) {
    if (activeGame && activeGame.detachInput) activeGame.detachInput();
    hubScreen.classList.add('hidden');
    gameStage.classList.remove('hidden');
    gameHud.classList.remove('hidden');
    overlayUi.innerHTML = '';
    resizeCanvas(mainCanvas);

    const callbacks = {
      setHud: (t, s) => { hudTitle.textContent = t; hudSub.textContent = s; },
      goHub: () => returnToHub(),
      onBestHeight: (m) => { if (m > save.bestHeight) { save.bestHeight = m; writeSave(save); } },
      getSavedLevel: () => save.mashupLevel,
      onLevelComplete: (nextLvl) => { if (nextLvl > save.mashupLevel) { save.mashupLevel = nextLvl; writeSave(save); } },
      onPartyWin: () => { save.partyWins++; writeSave(save); },
    };

    if (mode === 'climb') { activeGame = new window.ClimbGame(mainCanvas, overlayUi, callbacks); window.SFX.playTrack('climb'); }
    else if (mode === 'mashup') { activeGame = new window.MashupGame(mainCanvas, overlayUi, callbacks); window.SFX.playTrack('hub'); }
    else if (mode === 'party') { activeGame = new window.PartyGame(mainCanvas, overlayUi, callbacks); window.SFX.playTrack('party'); }
    else if (mode === 'chess') { activeGame = new window.ChessGame(mainCanvas, overlayUi, callbacks); window.SFX.playTrack('hub'); }
    else if (mode === 'jojo') { activeGame = new window.JojoFighterGame(mainCanvas, overlayUi, callbacks); window.SFX.playTrack('battle'); }
    else { activeGame = new window.ArcadeHubGame(mainCanvas, overlayUi, callbacks); window.SFX.playTrack('party'); }

    activeGame.attachInput();
    window.SFX.tick();
  }

  function returnToHub() {
    if (activeGame && activeGame.detachInput) activeGame.detachInput();
    activeGame = null;
    overlayUi.innerHTML = '';
    gameStage.classList.add('hidden');
    gameHud.classList.add('hidden');
    hubScreen.classList.remove('hidden');
    window.SFX.playTrack('hub');
    refreshHubStats();
  }

  const bgNodes = Array.from({ length: 28 }, () => ({
    x: Math.random(), y: Math.random(), r: 1.5 + Math.random() * 2.5,
    vy: 0.015 + Math.random() * 0.03,
    col: ['#22d3ee', '#f59e0b', '#ec4899'][Math.floor(Math.random() * 3)],
  }));

  function loop(ts) {
    const dt = (ts - lastTs) / 1000; lastTs = ts;
    if (activeGame) {
      resizeCanvas(mainCanvas); activeGame.update(dt); activeGame.draw();
    } else {
      resizeCanvas(bgCanvas);
      const bctx = bgCanvas.getContext('2d'), bw = bgCanvas.clientWidth, bh = bgCanvas.clientHeight;
      bctx.fillStyle = '#080c17'; bctx.fillRect(0, 0, bw, bh);
      for (const n of bgNodes) {
        n.y -= n.vy * dt; if (n.y < -0.05) n.y = 1.05;
        bctx.fillStyle = n.col; bctx.globalAlpha = 0.28;
        bctx.beginPath(); bctx.arc(n.x * bw, n.y * bh, n.r, 0, Math.PI * 2); bctx.fill();
      }
      bctx.globalAlpha = 1;
    }
    requestAnimationFrame(loop);
  }

  document.querySelectorAll('.mode-card').forEach((btn) => { btn.onclick = () => openMode(btn.dataset.mode); });
  document.getElementById('btn-back-hub').onclick = returnToHub;
  document.getElementById('btn-reset').onclick = () => { if (activeGame && activeGame.reset) activeGame.reset(); window.SFX.tick(); };

  const shareBtn = document.getElementById('btn-share-app');
  if (shareBtn) {
    shareBtn.onclick = () => {
      window.PeakShare(
        'Challenge me in PeakChaos!',
        `I climbed ${save.bestHeight.toFixed(1)}m and won ${save.partyWins} Party matches in PeakChaos (57 games + Online JJBA + Online Chess)!`
      );
    };
  }

  const btnSound = document.getElementById('btn-sound');
  const syncSoundUI = () => {
    btnSound.innerHTML = window.PeakSettings.sound ? '&#128266;' : '&#128263;';
    document.getElementById('opt-sound').checked = window.PeakSettings.sound;
    window.SFX.syncBgm();
  };
  btnSound.onclick = () => {
    window.PeakSettings.sound = !window.PeakSettings.sound;
    save.settings = { ...window.PeakSettings }; writeSave(save); syncSoundUI();
  };

  const bindModal = (openId, modalId) => {
    document.getElementById(openId).onclick = () => document.getElementById(modalId).classList.remove('hidden');
  };
  bindModal('btn-open-settings', 'modal-settings');
  bindModal('btn-open-guide', 'modal-guide');
  document.querySelectorAll('.close-modal').forEach((b) => {
    b.onclick = () => document.getElementById(b.dataset.close).classList.add('hidden');
  });

  const optSound = document.getElementById('opt-sound');
  const optBgm = document.getElementById('opt-bgm');
  const optHaptics = document.getElementById('opt-haptics');
  const optControl = document.getElementById('opt-control');
  const optSens = document.getElementById('opt-sens');
  const optChaos = document.getElementById('opt-chaos');

  optBgm.checked = window.PeakSettings.bgm !== false;
  optHaptics.checked = window.PeakSettings.haptics;
  optControl.value = window.PeakSettings.control;
  optSens.value = window.PeakSettings.sensitivity;
  optChaos.checked = !!window.PeakSettings.chaos;

  const saveOpts = () => {
    window.PeakSettings.sound = optSound.checked;
    window.PeakSettings.bgm = optBgm.checked;
    window.PeakSettings.haptics = optHaptics.checked;
    window.PeakSettings.control = optControl.value;
    window.PeakSettings.sensitivity = Number(optSens.value);
    window.PeakSettings.chaos = optChaos.checked;
    save.settings = { ...window.PeakSettings }; writeSave(save); syncSoundUI();
  };
  [optSound, optBgm, optHaptics, optControl, optSens, optChaos].forEach((el) => { el.onchange = saveOpts; });

  document.getElementById('btn-reset-save').onclick = () => {
    save.bestHeight = 0; save.mashupLevel = 1; save.partyWins = 0; writeSave(save);
    refreshHubStats(); document.getElementById('modal-settings').classList.add('hidden');
  };

  window.onAndroidBack = function () {
    const openModal = document.querySelector('.modal:not(.hidden)');
    if (openModal) { openModal.classList.add('hidden'); return true; }
    if (activeGame) { returnToHub(); return true; }
    return false;
  };

  syncSoundUI(); refreshHubStats(); requestAnimationFrame(loop);
})();
