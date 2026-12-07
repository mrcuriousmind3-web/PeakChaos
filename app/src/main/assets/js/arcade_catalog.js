// 300 Modern Style Games Catalog (15 Engines x 20 Distinct Variants = 300 Playable Games)
(function () {
  const PALETTES = [
    ['#22d3ee', '#0ea5e9'], ['#ec4899', '#f43f5e'], ['#f59e0b', '#f97316'],
    ['#84cc16', '#10b981'], ['#a855f7', '#6366f1'], ['#38bdf8', '#818cf8'],
  ];

  const SPECS = [
    {
      engine: 'tetris', cat: 'Block Drop',
      names: [
        'Neon Stacker', 'Cyber Tetromino', 'Hyper Drop 99', 'Mirror Matrix', 'Gravity Surge',
        'Blitz 60s Drop', 'Micro 7x14', 'Mega 12x22', 'Laser Line', 'Ghostless Pro',
        'Plasma Bricks', 'Zero-G Poly', 'Reactor Core', 'Turbo Shift', 'Synth Fall',
        'Frost Blocks', 'Inferno Well', 'Chrome Stack', 'Quantum Fit', 'Apex Tetrix'
      ],
      makeCfg: (i) => ({
        cols: i === 6 ? 7 : i === 7 ? 12 : 10,
        rows: i === 6 ? 14 : i === 7 ? 22 : 18,
        speed: 0.72 - (i % 6) * 0.09,
        mirror: i === 3,
        blitz: i === 5 ? 60 : 0,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'merge2048', cat: 'Merge & 2048',
      names: [
        'Cyber 2048', 'Mega 5x5 Merge', 'Fibonacc-AI', 'Tri-Power 3x', 'Quantum Slide',
        'Neon Tile Fusion', 'Blitz Merge', 'Obsidian Grid', 'Nova 4096', 'Pocket 3x3',
        'Hyper Shift', 'Plasma Doubler', 'Zen Glass 2048', 'Turbo Combine', 'Prism Numbers',
        'Matrix Fold', 'Solar Sum', 'Cobalt Tiles', 'Vortex 2048', 'Omega Merge'
      ],
      makeCfg: (i) => ({
        size: i === 1 ? 5 : i === 9 ? 3 : 4,
        mode: i === 2 ? 'fib' : i === 3 ? 'tri' : 'pow2',
        target: i === 8 ? 4096 : 2048,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'snake', cat: 'Snake & Tron',
      names: [
        'Neon Viper', 'Tron Lightcycle', 'Portal Serpent', 'Turbo Cobra', 'Laser Python',
        'Cyber Worm', 'Orbit Boa', 'Poison Fruit', 'Hyper Mamba', 'Grid Slither',
        'Plasma Tail', 'Ghost Adder', 'Pixel Hydra', 'Synth Anaconda', 'Volt Fang',
        'Warp Sidewinder', 'Infinity Ouroboros', 'Crystal Asp', 'Pulse Racer', 'Apex Viper'
      ],
      makeCfg: (i) => ({
        wrap: i % 2 === 0,
        speed: 0.14 - (i % 5) * 0.018,
        poison: i === 7 || i === 13,
        trailMode: i === 1,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'breaker', cat: 'Brick Breaker',
      names: [
        'Synth Arkanoid', 'Neon Shatter', 'Laser Paddle', 'Multi-Orb Chaos', 'Hyper Bounce',
        'Cyber Breakout', 'Crystal Wall', 'Turbo Deflector', 'Prism Smash', 'Micro Ball',
        'Boss Shield', 'Gravity Bricks', 'Volt Ricochet', 'Starlight Break', 'Pulse Striker',
        'Chrome Blocks', 'Vortex Paddle', 'Solar Smasher', 'Omega Break', 'Apex Arkanoid'
      ],
      makeCfg: (i) => ({
        ballSpeed: 280 + (i % 6) * 35,
        paddleW: i === 9 ? 64 : 96 - (i % 4) * 8,
        rows: 4 + (i % 4),
        multi: i === 3 || i === 14,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'shooter', cat: 'Space Shooter',
      names: [
        'Galaxy Swarm', 'Bullet Storm X', 'Nova Interceptor', 'Cyber Wing', 'Asteroid Blitz',
        'Laser Horizon', 'Orbital Striker', 'Void Hunter', 'Hyper Squadron', 'Plasma Falcon',
        'Vortex Defender', 'Boss Core Rush', 'Twin Cannon', 'Starlight Fury', 'Quantum Raid',
        'Drone Siege', 'Nebula Assault', 'Photon Ace', 'Warp Blaster', 'Apex Galaxia'
      ],
      makeCfg: (i) => ({
        fireRate: 0.19 - (i % 4) * 0.025,
        enemyRate: 0.9 - (i % 5) * 0.11,
        spread: i === 12 || i === 3 ? 3 : 1,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'runner', cat: 'Neon Runner',
      names: [
        'Geometry Spike', 'Gravity Flip', 'Roof Dash', 'Cyber Sprinter', 'Laser Hurdles',
        'Double-Jump Pro', 'Pulse Horizon', 'Neon Parkour', 'Moon Hop', 'Hyper Vault',
        'Synth Strider', 'Volt Runner', 'Skyline Leap', 'Chrome Dash', 'Warp Hurdler',
        'Prism Glide', 'Edge Jumper', 'Turbo Track', 'Velocity X', 'Apex Dash'
      ],
      makeCfg: (i) => ({
        speed: 250 + (i % 6) * 32,
        gravityFlip: i === 1 || i === 14,
        doubleJump: i !== 0,
        lowGrav: i === 8,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'match3', cat: 'Match-3 Gems',
      names: [
        'Crystal Cascade', 'Gem Swap Pro', 'Neon Jewels', 'Combo Blitz', 'Prism Match',
        'Zen 4-Colors', 'Cyber Diamonds', 'Hexa Spark', 'Starlight Gems', 'Volt Pop',
        'Aura Stones', 'Turbo Jewels', 'Candy Synth', 'Lumen Tiles', 'Orbit Gems',
        'Frost Crystals', 'Solar Shards', 'Velvet Pop', 'Nova Swap', 'Apex Gems'
      ],
      makeCfg: (i) => ({
        colors: i === 5 ? 4 : i % 3 === 0 ? 6 : 5,
        size: i % 4 === 0 ? 7 : 6,
        timed: i === 3 || i === 11 ? 60 : 0,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'mines', cat: 'Logic Mines',
      names: [
        'Cyber Sweep', 'Pro Mines 10x12', 'Micro 6x6', 'Danger Zone', 'Radar Logic',
        'Safe Grid', 'Quantum Mines', 'Blitz Defusal', 'Zero-Mistake', 'Volt Field',
        'Laser Grid', 'Deep Scan', 'Stealth Sweep', 'Chrome Mines', 'Hex Sector',
        'Bomb Squad', 'Matrix Clear', 'Pulse Detector', 'Nova Sweep', 'Apex Mines'
      ],
      makeCfg: (i) => ({
        cols: i === 2 ? 6 : i === 1 ? 10 : 8,
        rows: i === 2 ? 6 : i === 1 ? 12 : 9,
        mines: i === 2 ? 6 : i === 1 ? 22 : 10 + (i % 6),
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'flappy', cat: 'One-Tap Flight',
      names: [
        'Cyber Flap', 'Neon Sub', 'Rocket Thruster', 'Laser Gates', 'Tiny Drone',
        'Hyper Wing', 'Moon Glider', 'Synth Bird', 'Plasma Jet', 'Cave Flyer',
        'Volt Moth', 'Gravity Wing', 'Portal Flap', 'Star Hopper', 'Turbo Sparrow',
        'Chrome Owl', 'Pulse Pilot', 'Warp Fin', 'Cloud Surfer', 'Apex Flap'
      ],
      makeCfg: (i) => ({
        gravity: 780 + (i % 5) * 90,
        gap: 152 - (i % 5) * 10,
        speed: 170 + (i % 6) * 20,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'bubble', cat: 'Orb Shooter',
      names: [
        'Orb Pop Blitz', 'Ricochet Snipe', 'Neon Bubbles', 'Prism Pop', 'Cluster Blast',
        'Cosmic Orbs', 'Laser Aim', 'Cyber Marble', 'Pulse Drop', 'Volt Pop',
        'Star Bubbles', 'Chrome Spheres', 'Turbo Pop', 'Frost Orbs', 'Solar Pop',
        'Aqua Burst', 'Plasma Pearls', 'Vortex Aim', 'Candy Orbs', 'Apex Bubbles'
      ],
      makeCfg: (i) => ({
        colors: 4 + (i % 3),
        cols: 8,
        dropEvery: 6 - (i % 3),
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'stack', cat: 'Precision Timing',
      names: [
        'Neon Tower', 'Slice Lock', 'Orbit Catch', 'Laser Alignment', 'Skyscraper 100',
        'Hyper Stack', 'Micro Slab', 'Synth Spire', 'Volt Drop', 'Chrome Floors',
        'Pulse Lock', 'Cyber Monolith', 'Gravity Slab', 'Prism Tower', 'Solar Spire',
        'Quantum Rise', 'Metro Stack', 'Warp Pillar', 'Crystal Rise', 'Apex Tower'
      ],
      makeCfg: (i) => ({
        speed: 180 + (i % 7) * 28,
        startW: i === 6 ? 110 : 150,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'slide15', cat: 'Slide & Path',
      names: [
        'Cyber 15-Slide', 'Mini 8-Puzzle', 'Mega 24-Slide', 'Neon Matrix', 'Number Shift',
        'Quantum Order', 'Speed Slide', 'Holo Grid', 'Volt Shuffle', 'Chrome Tiles',
        'Logic Fifteen', 'Prism Sequence', 'Pulse Order', 'Binary Shift', 'Zen Slide',
        'Turbo Fifteen', 'Solar Grid', 'Vortex Tiles', 'Nova Order', 'Apex Slide'
      ],
      makeCfg: (i) => ({
        size: i === 1 ? 3 : i === 2 ? 5 : 4,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'connect4', cat: 'Strategy Board',
      names: [
        'Neon Connect-4', 'Cyber Gravity 4', 'Pro 8x7 Drop', 'Mini 5x5 Four', 'AI Grand Drop',
        'Laser Tokens', 'Pulse Discs', 'Chrome Four', 'Volt Duel', 'Matrix Connect',
        'Quantum Row', 'Starlight 4', 'Turbo Discs', 'Cobalt Four', 'Prism Align',
        'Orbit Connect', 'Solar Four', 'Vortex Line', 'Nova Strategy', 'Apex Connect'
      ],
      makeCfg: (i) => ({
        cols: i === 2 ? 8 : i === 3 ? 5 : 7,
        rows: i === 2 ? 7 : i === 3 ? 5 : 6,
        aiSmart: i % 3 === 0 ? 2 : 1,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'golf', cat: 'Physics Golf',
      names: [
        'Neon Mini-Golf', 'Ricochet Putt', 'Cyber Trickshot', 'Laser Fairway', 'Zero-G Putt',
        'Corner Bank', 'Volt Green', 'Chrome Hole', 'Prism Putt', 'Starlight Course',
        'Hyper Bank', 'Pocket Putt', 'Orbit Shot', 'Warp Green', 'Solar Stroke',
        'Tunnel Putt', 'Pulse Golf', 'Vortex Par', 'Nova Links', 'Apex Putt'
      ],
      makeCfg: (i) => ({
        obstacles: 1 + (i % 4),
        friction: i === 4 ? 0.992 : 0.982,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
    {
      engine: 'brain', cat: 'Brain & Reflex',
      names: [
        'Stroop Color Blitz', 'Math Sprint X', 'Simon Neon Pulse', 'Reflex Aim Tap', 'Whack-a-Bot',
        'Speed Odd-One', 'Binary Flash', 'Memory Sequence', 'Quick Compare', 'Focus Grid',
        'Laser Target', 'Reaction 100ms', 'Logic Count', 'Color Match Rush', 'Pattern Echo',
        'Neuro Dash', 'Pulse Tapper', 'Volt Reflex', 'Mind Matrix', 'Apex Brain'
      ],
      makeCfg: (i) => ({
        submode: ['stroop', 'math', 'simon', 'aim', 'whack'][i % 5],
        speed: 1 + (i % 4) * 0.25,
        accent: PALETTES[i % PALETTES.length][0],
      }),
    },
  ];

  const games = [];
  let id = 1;
  for (const sp of SPECS) {
    sp.names.forEach((name, idx) => {
      games.push({
        id: id++,
        title: name,
        cat: sp.cat,
        engine: sp.engine,
        cfg: sp.makeCfg(idx),
      });
    });
  }

  window.ARCADE_GAMES = games; // Exactly 300 games!
})();
