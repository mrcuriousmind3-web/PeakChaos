// 300 Modern Style Games Catalog (30 Distinct Engines x 10 Curated Variants = 300 Games)
(function () {
  const COLS = ['#22d3ee', '#ec4899', '#f59e0b', '#84cc16', '#a855f7', '#38bdf8'];

  const SPECS = [
    { engine: 'tetris', cat: 'Block Drop', names: ['Neon Stacker','Cyber Tetromino','Mirror Matrix','Blitz 60s Drop','Micro 7x14','Mega 12x22','Hyper Fall','Laser Well','Chrome Stack','Apex Tetrix'],
      cfg: (i) => ({ cols: i===4?7:i===5?12:10, rows: i===4?14:i===5?22:18, speed: 0.68-(i%5)*0.09, mirror: i===2, blitz: i===3?60:0, tag: i===2?'Mirror':'Classic', accent: COLS[i%6] }) },
    { engine: 'merge2048', cat: 'Merge & 2048', names: ['Cyber 2048','Mega 5x5 Merge','Fibonacc-AI','Tri-Power 3x','Pocket 3x3','Nova 4096','Zen Glass','Turbo Slide','Matrix Fold','Omega Merge'],
      cfg: (i) => ({ size: i===1?5:i===4?3:4, mode: i===2?'fib':i===3?'tri':'pow2', tag: i===2?'Fibonacci':i===3?'Power-3':'2x Merge', accent: COLS[i%6] }) },
    { engine: 'snake', cat: 'Snake & Tron', names: ['Neon Viper','Tron Lightcycle','Portal Serpent','Turbo Cobra','Poison Fruit','Grid Slither','Volt Fang','Warp Boa','Crystal Asp','Apex Viper'],
      cfg: (i) => ({ wrap: i%2===0, speed: 0.14-(i%5)*0.017, poison: i===4||i===8, trailMode: i===1, tag: i===1?'Tron Trail':i%2===0?'Portal':'Walled', accent: COLS[i%6] }) },
    { engine: 'breaker', cat: 'Brick Breaker', names: ['Synth Arkanoid','Multi-Orb Chaos','Micro Paddle','Hyper Bounce','Crystal Wall','Laser Deflector','Volt Ricochet','Chrome Bricks','Star Smash','Apex Arkanoid'],
      cfg: (i) => ({ ballSpeed: 280+(i%5)*40, paddleW: i===2?62:96-(i%4)*8, rows: 4+(i%4), multi: i===1||i===6, tag: i===1?'Multi-Ball':'Arcade', accent: COLS[i%6] }) },
    { engine: 'shooter', cat: 'Space Shooter', names: ['Galaxy Swarm','Twin Spread','Nova Ace','Bullet Storm','Void Hunter','Plasma Falcon','Boss Raid','Drone Siege','Nebula Blitz','Apex Galaxia'],
      cfg: (i) => ({ fireRate: 0.19-(i%4)*0.025, enemyRate: 0.85-(i%5)*0.11, spread: i===1||i===6?3:1, tag: i===1||i===6?'3-Way':'Rapid', accent: COLS[i%6] }) },
    { engine: 'runner', cat: 'Neon Runner', names: ['Geometry Spike','Gravity Flip','Double-Jump Pro','Moon Hop','Laser Hurdles','Cyber Sprinter','Volt Runner','Skyline Leap','Warp Dash','Apex Dash'],
      cfg: (i) => ({ speed: 250+(i%5)*35, gravityFlip: i===1||i===8, doubleJump: i!==0, lowGrav: i===3, tag: i===1?'Grav-Flip':i===3?'Low-G':'Dash', accent: COLS[i%6] }) },
    { engine: 'match3', cat: 'Match-3 Gems', names: ['Crystal Cascade','Zen 4-Colors','Combo 60s Blitz','Prism Match','Cyber Diamonds','Volt Pop','Aura Stones','Candy Synth','Orbit Gems','Apex Gems'],
      cfg: (i) => ({ colors: i===1?4:i%3===0?6:5, size: i%4===0?7:6, timed: i===2?60:0, tag: i===2?'60s Blitz':'Cascade', accent: COLS[i%6] }) },
    { engine: 'mines', cat: 'Logic Mines', names: ['Cyber Sweep','Pro 10x12 Mines','Micro 6x6','Danger Zone','Radar Logic','Quantum Mines','Blitz Defusal','Stealth Sweep','Matrix Clear','Apex Mines'],
      cfg: (i) => ({ cols: i===2?6:i===1?10:8, rows: i===2?6:i===1?12:9, mines: i===2?6:i===1?22:10+(i%6), tag: `${i===2?6:i===1?22:10+(i%6)} Bombs`, accent: COLS[i%6] }) },
    { engine: 'flappy', cat: 'One-Tap Flight', names: ['Cyber Flap','Neon Sub','Rocket Jet','Laser Gates','Tiny Drone','Moon Glider','Volt Moth','Portal Wing','Turbo Sparrow','Apex Flap'],
      cfg: (i) => ({ gravity: 760+(i%5)*95, gap: 150-(i%5)*10, speed: 170+(i%5)*22, tag: 'One-Tap', accent: COLS[i%6] }) },
    { engine: 'bubble', cat: 'Orb Shooter', names: ['Orb Pop Blitz','Ricochet Snipe','Neon Bubbles','Prism Pop','Cosmic Orbs','Cyber Marble','Volt Pop','Frost Orbs','Aqua Burst','Apex Bubbles'],
      cfg: (i) => ({ colors: 4+(i%3), tag: `${4+(i%3)} Colors`, accent: COLS[i%6] }) },
    { engine: 'stack', cat: 'Tower Stack', names: ['Neon Tower','Slice Lock','Micro Slab','Hyper Stack','Synth Spire','Volt Drop','Chrome Floors','Quantum Rise','Warp Pillar','Apex Tower'],
      cfg: (i) => ({ speed: 185+(i%6)*28, startW: i===2?105:150, tag: 'Timing', accent: COLS[i%6] }) },
    { engine: 'slide15', cat: 'Slide Puzzles', names: ['Cyber 15-Slide','Mini 8-Puzzle','Mega 24-Slide','Neon Matrix','Number Shift','Quantum Order','Holo Grid','Chrome Tiles','Logic Fifteen','Apex Slide'],
      cfg: (i) => ({ size: i===1?3:i===2?5:4, tag: `${i===1?3:i===2?5:4}x${i===1?3:i===2?5:4}`, accent: COLS[i%6] }) },
    { engine: 'connect4', cat: 'Connect-4 AI', names: ['Neon Connect-4','Pro 8x7 Drop','Mini 5x5 Four','Laser Tokens','AI Grand Drop','Pulse Discs','Chrome Four','Volt Duel','Matrix Connect','Apex Connect'],
      cfg: (i) => ({ cols: i===1?8:i===2?5:7, rows: i===1?7:i===2?5:6, tag: 'vs AI', accent: COLS[i%6] }) },
    { engine: 'golf', cat: 'Physics Golf', names: ['Neon Mini-Golf','Ricochet Putt','Zero-G Putt','Laser Fairway','Corner Bank','Volt Green','Chrome Hole','Orbit Shot','Warp Green','Apex Putt'],
      cfg: (i) => ({ obstacles: 1+(i%4), friction: i===2?0.992:0.982, tag: 'Physics', accent: COLS[i%6] }) },
    { engine: 'brain', cat: 'Brain & Reflex', names: ['Stroop Color','Math Sprint X','Simon Pulse','Reflex Aim','Speed Stroop','Rapid Math','Memory Echo','Laser Target','Neuro Focus','Apex Brain'],
      cfg: (i) => ({ submode: ['stroop','math','simon','aim'][i%4], tag: ['Stroop','Math','Simon','Aim'][i%4], accent: COLS[i%6] }) },
    { engine: 'airhockey', cat: 'Air Hockey', names: ['Neon Air Hockey','Turbo Puck','Micro Goalie','Cyber Pong','Volt Striker','Laser Rink','Pro AI Rink','Hyper Puck','Chrome Hockey','Apex Hockey'],
      cfg: (i) => ({ aiSpeed: 3.6+(i%5)*0.8, paddleW: i===2?64:88, tag: 'vs AI', accent: COLS[i%6] }) },
    { engine: 'crossy', cat: 'Traffic Hop', names: ['Cyber Frogger','Rush Highway','Neon Crossy','Turbo Lanes','Night Traffic','Volt Hopper','Laser Street','Grid Crossing','Metro Dodge','Apex Hopper'],
      cfg: (i) => ({ speedMul: 0.9+(i%5)*0.22, tag: 'Dodge', accent: COLS[i%6] }) },
    { engine: 'asteroids', cat: 'Asteroids 360', names: ['Vector Asteroids','Deep Belt','Shard Storm','Orbit 360','Void Rocks','Laser Turret','Hyper Field','Meteor Rain','Quantum Belt','Apex Asteroids'],
      cfg: (i) => ({ rockCount: 5+(i%5), tag: '360° Aim', accent: COLS[i%6] }) },
    { engine: 'invaders', cat: 'Space Invaders', names: ['Cyber Invaders','Alien Armada','Retro Wave','Turbo March','Neon Fleet','Photon Defense','Laser Formation','Star Siege','Chrome Armada','Apex Invaders'],
      cfg: (i) => ({ fleetSpeed: 42+(i%5)*14, tag: 'Formation', accent: COLS[i%6] }) },
    { engine: 'slice', cat: 'Orb Slicer', names: ['Neon Slicer','Fruit Cyber','Bomb Dodge','Hyper Blade','Plasma Cut','Laser Katana','Turbo Arc','Prism Slice','Volt Ninja','Apex Slicer'],
      cfg: (i) => ({ rate: 0.85-(i%5)*0.1, tag: 'Swipe', accent: COLS[i%6] }) },
    { engine: 'knife', cat: 'Knife Spin', names: ['Knife Hit Neon','Turbo Spin','Dagger Core','Laser Wheel','Volt Blades','Chrome Target','Hyper Rim','Pulse Throw','Star Edge','Apex Knife'],
      cfg: (i) => ({ spinSpeed: 1.8+(i%5)*0.45, tag: 'Precision', accent: COLS[i%6] }) },
    { engine: 'piano', cat: 'Rhythm Tiles', names: ['Synth Tiles','Neon Beat','Hyper BPM','Laser Keys','Cyber Piano','Volt Rhythm','Pulse Drop','Turbo Keys','Chrome Notes','Apex Beat'],
      cfg: (i) => ({ fallSpeed: 260+(i%5)*40, noteRate: 0.52-(i%5)*0.06, tag: '4-Lane', accent: COLS[i%6] }) },
    { engine: 'colorswitch', cat: 'Color Switch', names: ['Color Switch Orbit','Prism Ring','Neon Bounce','Hyper Wheel','Volt Switch','Chrome Ring','Laser Wheel','Pulse Orbit','Star Ring','Apex Switch'],
      cfg: (i) => ({ ringSpeed: 1.9+(i%5)*0.4, tag: 'One-Tap', accent: COLS[i%6] }) },
    { engine: 'lightsout', cat: 'Lights Out', names: ['Lights Out 4x4','Micro 3x3','Mega 5x5','Neon Grid','Matrix Toggle','Volt Switch','Quantum Lamps','Chrome Logic','Pulse Matrix','Apex Lights'],
      cfg: (i) => ({ size: i===1?3:i===2?5:4, tag: `${i===1?3:i===2?5:4}x${i===1?3:i===2?5:4}`, accent: COLS[i%6] }) },
    { engine: 'memory', cat: 'Memory Pairs', names: ['Cyber Pairs','Symbol Match','Neon Deck','Holo Flip','Volt Cards','Star Memory','Chrome Pairs','Prism Match','Pulse Deck','Apex Memory'],
      cfg: (i) => ({ tag: '4x4 Flip', accent: COLS[i%6] }) },
    { engine: 'othello', cat: 'Reversi AI', names: ['Neon Othello','Cyber Reversi','Corner Blitz','Matrix Flip','Volt Discs','Chrome Board','Pulse Reversi','Star Othello','Quantum Flip','Apex Reversi'],
      cfg: (i) => ({ tag: '6x6 AI', accent: COLS[i%6] }) },
    { engine: 'plinko', cat: 'Plinko Drop', names: ['Neon Plinko','Cyber Pegs','Gold Drop','Volt Pyramid','Turbo Balls','Chrome Plinko','Prism Pins','Pulse Drop','Star Jackpot','Apex Plinko'],
      cfg: (i) => ({ tag: '10 Balls', accent: COLS[i%6] }) },
    { engine: 'sokoban', cat: 'Crate Push', names: ['Cyber Sokoban','Crate Mover','Warehouse X','Volt Cargo','Neon Dock','Chrome Boxes','Prism Push','Pulse Vault','Star Cargo','Apex Sokoban'],
      cfg: (i) => ({ tag: 'Puzzle', accent: COLS[i%6] }) },
    { engine: 'blackjack', cat: 'Card 21', names: ['Neon Blackjack','Cyber 21','Vegas Synth','Volt Dealer','Chrome Deck','Prism 21','Pulse Casino','Star Cards','Royal 21','Apex 21'],
      cfg: (i) => ({ tag: 'Cards', accent: COLS[i%6] }) },
    { engine: 'whack', cat: 'Whack-a-Bot', names: ['Whack-a-Bot','Cyber Mole','Bomb Dodger','Hyper Grid','Volt Bots','Chrome Tap','Laser Mole','Pulse Reflex','Star Whack','Apex Whack'],
      cfg: (i) => ({ speed: 0.85-(i%5)*0.09, tag: '3x3 Grid', accent: COLS[i%6] }) },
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
        cfg: sp.cfg(idx),
      });
    });
  }

  window.ARCADE_GAMES = games; // 30 distinct engines x 10 variants = 300 games
})();
