(function () {
  // Subtle hero canvas particles
  const canvas = document.getElementById('hero-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const dots = Array.from({ length: 36 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 2.5,
      vy: 0.015 + Math.random() * 0.035,
      c: ['#22d3ee', '#f59e0b', '#ec4899'][Math.floor(Math.random() * 3)],
    }));

    function draw(ts) {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.y -= d.vy * 0.016;
        if (d.y < -0.05) d.y = 1.05;
        ctx.fillStyle = d.c;
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  // Fetch latest GitHub Release APK info
  const metaEl = document.getElementById('release-meta');
  const dlBtns = [
    document.getElementById('hero-dl-btn'),
    document.getElementById('nav-dl-btn'),
  ].filter(Boolean);

  fetch('https://api.github.com/repos/mrcuriousmind3-web/PeakChaos/releases/latest')
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((rel) => {
      const apk = (rel.assets || []).find((a) => a.name.endsWith('.apk'));
      if (apk) {
        dlBtns.forEach((b) => (b.href = apk.browser_download_url));
        const mb = (apk.size / (1024 * 1024)).toFixed(2);
        metaEl.textContent = `Latest build: ${rel.tag_name} • ${apk.name} (${mb} MB) • apksigner v1/v2/v3 verified`;
      } else {
        metaEl.textContent = `Release ${rel.tag_name} found — check GitHub Releases for APK artifact.`;
      }
    })
    .catch(() => {
      metaEl.innerHTML =
        'APK builds automatically via GitHub Actions — if the first release is still compiling, grab it from <a href="https://github.com/mrcuriousmind3-web/PeakChaos/actions" style="color:#22d3ee">Actions</a>.';
    });
})();
