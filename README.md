# PeakChaos

**PeakChaos** is a multi-mode Android arcade & puzzle game built 100% on GitHub (zero local build files required), featuring:

1. **The Cauldron Climb (Main Game — Getting Over It Alternative)**: Swing a physics-driven sledgehammer up a 120-meter vertical mountain across 5 biomes (Bus Scrapyard, Tilting Screw Scaffolds, Neon Water Tube Lab, Devil's Bus Chimney, and Summit Spire).
2. **Bus + Water Sort + Screw (3-in-1 Unified Mashup)**: Unscrew overlapping acrylic plates to unlock road gates and locked water tubes, pour matching 4-layer colored liquid tubes, and drive/launch color-matched buses across the bridge.
3. **2, 3 & 4 Player Multi-Touch Party Arena**: Simultaneous same-screen multiplayer (with toggleable AI Bots per seat) across 6 rapid-fire games:
   - *Climb Sprint*
   - *Bus Traffic Dash*
   - *Water Sort Blitz*
   - *Screw Panic*
   - *Cauldron Sumo Smash*
   - *Chaos Quickdraw*

---

## Why "App Not Installed" Happened After Google Play Protect Passed (And How It's Fixed)

When Google Play Protect finishes scanning an APK and passes it, only for Android to show **"App not installed"**, the failure occurs inside Android's `PackageInstaller` rather than Play Protect. Common causes fixed in `.github/workflows/build-apk.yml`:

1. **Unsigned Release APK (`assembleRelease`)**: Gradle builds `app-release-unsigned.apk` unless signed. Android refuses unsigned APKs immediately after scan.
2. **Missing v2/v3 Signature Schemes**: Using `jarsigner` (v1 only) fails on Android 11+ (`targetSdk >= 30`). This repo signs with `apksigner` enabling **v1 + v2 + v3** and runs `apksigner verify --verbose`.
3. **Incorrect `zipalign` Order**: `zipalign -p -f -v 4` must run **before** `apksigner` so `resources.arsc` is 4-byte/page aligned without invalidating v2/v3 hashes.
4. **Manifest Flags**: `MainActivity` explicitly sets `android:exported="true"` (mandatory on Android 12+), uses `minSdk = 24` / `targetSdk = 34`, and never emits `testOnly="true"`.
5. **Keystore Mismatch on Reinstall**: If you previously installed a debug/different-key build with the same `applicationId`, uninstall it before installing a CI build signed with a new key (or set `KEYSTORE_BASE64`, `KEYSTORE_PASS`, `KEY_ALIAS`, `KEY_PASS` in repo Secrets for persistent upgrades).

---

## Downloads & Website

- **Website (GitHub Pages)**: `https://mrcuriousmind3-web.github.io/PeakChaos/`
- **Latest Signed APK**: `https://github.com/mrcuriousmind3-web/PeakChaos/releases/latest/download/PeakChaos-signed.apk`
