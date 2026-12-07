# PeakChaos Free Organic Growth & Monetization Playbook

All online modes in **PeakChaos** (**Online JJBA Stand Versus** and **Online Chess**) already run **100% free** using zero-cost public WSS MQTT matchmaking (`broker.emqx.io` / `broker.hivemq.com`), and the app includes a **native Android Share Sheet** (`Invite & Share` button) so every player can invite friends directly on WhatsApp, Discord, Instagram, or Telegram.

---

## 1. How to Earn Money Directly from This APK (Zero Upfront Cost)

### A. Activate Unity Ads (Direct APK Monetization — No Google Play Needed)
Unity Ads SDK (`com.unity3d.ads:unity-ads:4.12.1`) is already wired into `app/build.gradle.kts` and `MainActivity.kt`. To turn on live rewarded & interstitial ad revenue:
1. Create a free account at **https://dashboard.unity3d.com/** -> **Unity Ads Monetization** -> **Add Project** (`PeakChaos`, Android).
2. Copy your **Android Game ID** (a 7-digit number) and ensure placements `Rewarded_Android` and `Interstitial_Android` exist.
3. In your GitHub repo **Settings → Secrets and variables → Actions → New repository secret**:
   - `UNITY_GAME_ID` = `<your 7-digit Game ID>`
   - `UNITY_TEST_MODE` = `false` (keep `true` while testing!)
4. Re-run **Actions → Build Signed Android APK**. Every APK built afterward automatically earns from rewarded & interstitial views!

### B. Zero-Fee Tip Jar & Pay-What-You-Want on itch.io / Ko-fi
- Upload `PeakChaos-signed.apk` to **https://itch.io** as **Free / Pay-What-You-Want ($0 minimum, suggested $2–$5)**. Players regularly leave tips for 2–4 player party packs and Getting Over It-style rage games!
- Create a free **Ko-fi** (`ko-fi.com`) or **BuyMeACoffee** page and link it on your itch.io page and website.

---

## 2. Free Organic Campaigns (Copy-Paste Ready)

### Step 1: Turn On Your Live Website & GitHub Topics (2 Minutes)
1. Go to **GitHub Repo → Settings → Pages → Source: `GitHub Actions`** (or Branch `main` / `/docs`) so `https://mrcuriousmind3-web.github.io/PeakChaos/` goes live.
2. On the main repo page, click the **Gear icon next to About** and add Topics:
   `android-game`, `apk`, `multiplayer`, `2-player`, `4-player`, `chess`, `fighting-game`, `getting-over-it`

### Step 2: Free App Stores Accepting Direct APKs ($0 Cost)
Submit `PeakChaos-signed.apk` + screenshots to:
- **itch.io** (tag: `android`, `multiplayer`, `local-multiplayer`, `fighting`, `rage-game`)
- **TapTap** (`taptap.io` developer console — huge mobile anime/fighting audience)
- **Uptodown** & **APKPure** (free indie APK submissions)
- **GameJolt** (great for Getting Over It & JoJo fan-game traffic)

### Step 3: Free Viral Short-Form Video Hooks (TikTok / YouTube Shorts / Reels)
Record 15–30 second screen captures from your phone and post daily with `#androidgames #4playergames #gettingoverit #jojo`:
1. **The Rage Fall Clip**: Climb to 80m in *The Cauldron Climb*, miss a hook on a Neon Water Tube, fall back to 10m -> *"I spent 20 minutes climbing a stack of buses and lost it all in 2 seconds (Free APK in bio)"*.
2. **4-Player Chaos Clip**: Show 4 people tapping corners in *Cauldron Sumo* or *Tank Battle* on one phone -> *"Best free 2-3-4 player game for school/friends (no Wi-Fi needed)"*.
3. **Time Stop Comeback**: Activate *Star Time Stop* in *Bizarre Heritage* at 5% HP -> *"PS1-style JoJo Stand game running offline + online on Android (57 games in 20 MB)"*.

### Step 4: Community Launch Template (Reddit `r/AndroidGaming`, Discord, X)
> **Title:** I built a free 20 MB Android APK with 57 games: a Getting Over It climb, Bus+Water+Screw mashup, 12 2–4P couch games, Online Chess & an Online PS1-style Stand Fighter!
> **Body:** Hey everyone! I wanted an all-in-one game I could play offline with friends OR online for free without paywalls. Features:
> - 120m physics sledgehammer climb (*The Cauldron Climb*)
> - Bus + Water Sort + Screw 3-in-1 unified puzzle
> - 12 two-to-four player same-screen party games + Cup Tournament
> - PS1-style Stand Fighter (*Bizarre Heritage* — Story, Arcade & Free Online 1v1)
> - Live Online Chess + 46 standalone arcade games
> Free signed APK & details: https://mrcuriousmind3-web.github.io/PeakChaos/
