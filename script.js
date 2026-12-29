(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const W = canvas.width;
  const H = canvas.height;
  const FLOOR_Y = 468;
  const RAIL_Y = 66;

  // UI elements
  const scoreVal = document.getElementById("scoreVal");
  const bestVal = document.getElementById("bestVal");
  const levelVal = document.getElementById("levelVal");
  const progressVal = document.getElementById("progressVal");
  const durabilityVal = document.getElementById("durabilityVal");
  const timeVal = document.getElementById("timeVal");
  const livesVal = document.getElementById("livesVal");
  const magnetPill = document.getElementById("magnetPill");
  const magnetText = document.getElementById("magnetText");
  const comboBadge = document.getElementById("comboBadge");

  const startOverlay = document.getElementById("startOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const levelIntroOverlay = document.getElementById("levelIntroOverlay");
  const introTitle = document.getElementById("introTitle");
  const introSubtitle = document.getElementById("introSubtitle");
  const introObjectives = document.getElementById("introObjectives");
  const startLevelBtn = document.getElementById("startLevelBtn");
  const levelCompleteOverlay = document.getElementById("levelCompleteOverlay");
  const levelCompleteTitle = document.getElementById("levelCompleteTitle");
  const levelCompleteMsg = document.getElementById("levelCompleteMsg");
  const lcScore = document.getElementById("lcScore");
  const lcLevel = document.getElementById("lcLevel");
  const lcBest = document.getElementById("lcBest");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const endTitle = document.getElementById("endTitle");
  const finalScore = document.getElementById("finalScore");
  const finalSorted = document.getElementById("finalSorted");
  const finalBest = document.getElementById("finalBest");

  const startBtn = document.getElementById("startBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartPauseBtn = document.getElementById("restartPauseBtn");
  const restartBtn = document.getElementById("restartBtn");
  const muteBtn = document.getElementById("muteBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const restartHudBtn = document.getElementById("restartHudBtn");
  const touchMagnetBtn = document.getElementById("touchMagnetBtn");

  const STORAGE_KEY = "magnetic_crane_best_v1";
  let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
  bestVal.textContent = bestScore;

  // Drop zones
  const bins = [
    {
      id: "steel",
      label: "STEEL BAY",
      x: 24,
      y: FLOOR_Y - 12,
      w: 170,
      h: 74,
      color: "#4f6f8f",
      accent: "#7ba7d4",
    },
    {
      id: "hazard",
      label: "HAZARD PIT",
      x: 395,
      y: FLOOR_Y - 12,
      w: 170,
      h: 74,
      color: "#7f2828",
      accent: "#ef4444",
    },
    {
      id: "copper",
      label: "COPPER / GOLD",
      x: W - 194,
      y: FLOOR_Y - 12,
      w: 170,
      h: 74,
      color: "#8f5b12",
      accent: "#f59e0b",
    },
  ];

  // Solid industrial obstacles (configured per level)
  const baseObstacles = [
    { x: 194, y: FLOOR_Y - 58, w: 18, h: 58 },
    { x: 377, y: FLOOR_Y - 58, w: 18, h: 58 },
    { x: 565, y: FLOOR_Y - 58, w: 18, h: 58 },
    { x: 748, y: FLOOR_Y - 58, w: 18, h: 58 },
  ];
  const level2Obstacles = [
    ...baseObstacles,
    // Tall mid-yard divider requiring careful routing over/around
    { x: 471, y: FLOOR_Y - 190, w: 18, h: 190 },
    // Mid-air steel girders creating routing choke points
    { x: 255, y: 270, w: 105, h: 20 },
    { x: 600, y: 250, w: 105, h: 20 },
    { x: 405, y: 175, w: 150, h: 18 },
  ];
  const level3Obstacles = [
    ...baseObstacles,
    // Moving horizontal steel beams
    { x: 260, y: 210, w: 120, h: 20, moveAxis: "x", baseX: 260, amp: 85, speed: 1.5, phase: 0 },
    { x: 580, y: 285, w: 120, h: 20, moveAxis: "x", baseX: 580, amp: 85, speed: 1.8, phase: Math.PI },
    // Moving vertical center gate
    { x: 471, y: 240, w: 18, h: 120, moveAxis: "y", baseY: 240, amp: 70, speed: 1.4, phase: 0.5 },
  ];
  const level4Obstacles = [
    ...baseObstacles,
    { x: 471, y: FLOOR_Y - 150, w: 18, h: 150 },
    { x: 250, y: 235, w: 115, h: 20 },
    { x: 595, y: 235, w: 115, h: 20 },
  ];
  const level5Obstacles = [
    ...baseObstacles,
    // Combined static barriers (Level 2/4) + moving gates (Level 3)
    { x: 471, y: FLOOR_Y - 140, w: 18, h: 140 },
    { x: 245, y: 205, w: 110, h: 20, moveAxis: "x", baseX: 245, amp: 70, speed: 1.5, phase: 0 },
    { x: 605, y: 205, w: 110, h: 20, moveAxis: "x", baseX: 605, amp: 70, speed: 1.7, phase: Math.PI },
    { x: 471, y: 185, w: 18, h: 105, moveAxis: "y", baseY: 185, amp: 55, speed: 1.4, phase: 0.6 },
  ];
  let obstacles = baseObstacles;

  // Input state
  const keys = { left: false, right: false, up: false, down: false };

  // Game state
  let state = "start"; // start | playing | paused | gameover
  let score = 0;
  let sortedCount = 0;
  let levelDelivered = 0;
  let combo = 1;
  let level = 1;
  let timeLeft = 60;
  let lives = 3;
  let spawnTimer = 0;
  let screenShake = 0;
  let magnetActiveTimer = 0;
  let magnetCooldownTimer = 0;
  let lastTime = 0;
  let muted = false;

  // Audio
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, duration = 0.08, type = "sine", gainVal = 0.07, endFreq = null) {
    if (muted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  // Crane state
  const crane = {
    x: W / 2,
    vx: 0,
    cableLen: 150,
    minLen: 60,
    maxLen: 380,
    angle: 0,
    angleVel: 0,
    magnetOn: true,
    magnetMode: "attract", // attract | repel
    colorBlend: 0, // 0 = blue (attract), 1 = orange (repel)
    attached: null,
    headX: W / 2,
    headY: RAIL_Y + 150,
  };

  let items = [];
  let particles = [];
  let popups = [];

  // Level Manager (unified configuration for all 5 levels)
  const LEVELS = [
    {
      num: 1,
      title: "LEVEL 1 — TUTORIAL",
      subtitle: "Learn to lift and safely lock cargo.",
      objectives: ["Move crane with WASD / Arrows", "Attract the Steel crate (Space: Attract/Repel)", "Lower gently into STEEL BAY (left)"],
      time: 90,
      goal: 1,
      color: "#3b82f6",
      obstacles: baseObstacles,
      spawns: [{ type: "steel", x: 310 }],
    },
    {
      num: 2,
      title: "LEVEL 2 — STATIC ROUTING",
      subtitle: "Carefully route 2 cargo around solid steel barriers.",
      objectives: ["Steel crate → Left Bay", "Copper crate → Right Bay", "Avoid hitting the suspended girders"],
      time: 90,
      goal: 2,
      color: "#f59e0b",
      obstacles: level2Obstacles,
      spawns: [{ type: "steel", x: 650 }, { type: "copper", x: 305 }],
    },
    {
      num: 3,
      title: "LEVEL 3 — MOVING GATES",
      subtitle: "Time your route past oscillating steel barriers.",
      objectives: ["Deliver Steel → Left Bay", "Deliver Copper → Right Bay", "Watch the moving horizontal beams & center gate"],
      time: 90,
      goal: 2,
      color: "#f97316",
      obstacles: level3Obstacles,
      spawns: [{ type: "steel", x: 665 }, { type: "copper", x: 295 }],
    },
    {
      num: 4,
      title: "LEVEL 4 — TRIPLE SHIFT",
      subtitle: "Deliver 3 cargo types within 120 seconds.",
      objectives: ["Steel → Left Bay", "Hazard Drum → Center Pit (drop gently!)", "Copper → Right Bay"],
      time: 120,
      goal: 3,
      color: "#ef4444",
      obstacles: level4Obstacles,
      spawns: [{ type: "steel", x: 660 }, { type: "copper", x: 295 }, { type: "hazard", x: 345 }],
    },
    {
      num: 5,
      title: "LEVEL 5 — GRAND FINALE",
      subtitle: "Combined challenge of all previous levels!",
      objectives: ["Deliver all 4 cargo crates safely", "Navigate static & moving barriers together", "Complete before the 120s timer expires"],
      time: 120,
      goal: 4,
      color: "#22c55e",
      obstacles: level5Obstacles,
      spawns: [{ type: "steel", x: 650 }, { type: "copper", x: 265 }, { type: "hazard", x: 695 }, { type: "copper", x: 335 }],
    },
    {
      num: 6,
      title: "LEVEL 6 — OVERHEAT",
      subtitle: "4 targets with a 5-second magnet cooldown!",
      objectives: ["Deliver all 4 cargo crates safely", "Magnet disables automatically after 5s of use", "Time your drops around the cooldown!"],
      time: 120,
      goal: 4,
      color: "#a855f7",
      obstacles: level5Obstacles,
      spawns: [{ type: "steel", x: 650 }, { type: "copper", x: 265 }, { type: "hazard", x: 695 }, { type: "copper", x: 335 }],
    },
  ];

  function getLevelConfig(lvl) {
    return LEVELS[lvl - 1] || null;
  }

  function showLevelIntro(lvl) {
    const cfg = getLevelConfig(lvl);
    if (!cfg) {
      setupLevel(lvl);
      state = "playing";
      lastTime = performance.now();
      return;
    }
    setupLevel(lvl);
    state = "intro";
    introTitle.textContent = cfg.title;
    introSubtitle.textContent = `${cfg.subtitle}  (${cfg.time}s)`;
    introObjectives.innerHTML = cfg.objectives
      .map((obj) => `<div class="legend-item"><span class="swatch" style="background:${cfg.color}"></span><span>${obj}</span></div>`)
      .join("");
    startOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    levelCompleteOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    levelIntroOverlay.classList.remove("hidden");
  }

  function setupLevel(lvl) {
    const cfg = getLevelConfig(lvl);
    level = lvl;
    levelDelivered = 0;
    combo = 1;
    timeLeft = cfg ? cfg.time : 60;
    spawnTimer = 1.2;
    screenShake = 0;
    magnetActiveTimer = 0;
    magnetCooldownTimer = 0;

    obstacles = (cfg ? cfg.obstacles : baseObstacles).map((o) => ({ ...o }));

    crane.x = W / 2;
    crane.vx = 0;
    crane.cableLen = lvl >= 2 ? 105 : 140;
    crane.angle = 0;
    crane.angleVel = 0;
    crane.magnetOn = true;
    crane.magnetMode = "attract";
    crane.colorBlend = 0;
    crane.attached = null;

    items = [];
    particles = [];
    popups = [];

    if (cfg) {
      cfg.spawns.forEach((s) => spawnItem(s.type, s.x));
    } else {
      spawnItem("steel", 270);
      spawnItem("copper", 670);
      spawnItem("steel", 340);
    }

    updateHUD();
  }

  function resetGame() {
    score = 0;
    sortedCount = 0;
    lives = 3;
    setupLevel(1);
  }

  function completeLevel() {
    state = "levelComplete";
    crane.attached = null;
    const timeBonus = Math.max(0, Math.ceil(timeLeft)) * 10;
    score += timeBonus;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
    }
    levelCompleteTitle.textContent = level === 6 ? "ALL 6 LEVELS CLEARED!" : `LEVEL ${level} COMPLETE`;
    levelCompleteMsg.textContent = level === 6
      ? `Congratulations! Time bonus: +${timeBonus} pts`
      : `Time bonus: +${timeBonus} pts (${Math.ceil(timeLeft)}s left)`;
    nextLevelBtn.textContent = level === 6 ? "PLAY AGAIN" : "NEXT LEVEL";
    lcScore.textContent = score;
    lcLevel.textContent = level;
    lcBest.textContent = bestScore;
    updateHUD();
    levelCompleteOverlay.classList.remove("hidden");
    playTone(523, 0.14, "triangle", 0.09, 784);
  }

  function startGame() {
    ensureAudio();
    resetGame();
    showLevelIntro(1);
  }

  function startNextLevel() {
    ensureAudio();
    if (level >= 6) {
      resetGame();
      showLevelIntro(1);
    } else {
      showLevelIntro(level + 1);
    }
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      pauseOverlay.classList.remove("hidden");
    } else if (state === "paused") {
      state = "playing";
      pauseOverlay.classList.add("hidden");
      lastTime = performance.now();
    }
  }

  function endGame(reason) {
    state = "gameover";
    crane.magnetOn = false;
    crane.attached = null;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
    }
    endTitle.textContent = reason === "lives" ? "CRANE DAMAGED" : "SHIFT COMPLETE";
    finalScore.textContent = score;
    finalSorted.textContent = sortedCount;
    finalBest.textContent = bestScore;
    updateHUD();
    gameOverOverlay.classList.remove("hidden");
  }

  function toggleMagnet() {
    if (state !== "playing") return;
    if (magnetCooldownTimer > 0) {
      playTone(140, 0.08, "sawtooth", 0.05, 110);
      return;
    }
    ensureAudio();
    crane.magnetOn = true;
    crane.magnetMode = crane.magnetMode === "attract" ? "repel" : "attract";

    if (crane.magnetMode === "attract") {
      playTone(220, 0.11, "triangle", 0.08, 380);
    } else {
      playTone(340, 0.12, "sawtooth", 0.06, 150);
      if (crane.attached) {
        const obj = crane.attached;
        const swingTangential = crane.angleVel * crane.cableLen;
        obj.vx = crane.vx * 0.55 + swingTangential * 0.75;
        obj.vy = 260 / obj.mass;
        obj.angVel = crane.angleVel * 1.1;
        obj.attached = false;
        crane.attached = null;
        addParticles(crane.headX, crane.headY + 14, "#fb7185", 14, 150);
      }
    }
    updateHUD();
  }

  function spawnItem(forcedType = null, forcedX = null) {
    if (items.length >= 10) return;

    const r = Math.random();
    let type = forcedType;
    if (!type) {
      const hazardChance = Math.min(0.28, 0.14 + (level - 1) * 0.03);
      if (r < hazardChance) type = "hazard";
      else if (r < 0.56) type = "steel";
      else type = "copper";
    }

    const isGold = type === "copper" && Math.random() < 0.25;
    const w = type === "steel" ? 48 : type === "copper" ? (isGold ? 36 : 42) : 34;
    const h = type === "steel" ? 36 : type === "copper" ? (isGold ? 36 : 38) : 44;

    // Spawn on either inner yard floor gap (avoiding directly inside bins)
    let x = forcedX;
    if (x === null) {
      const leftZone = Math.random() < 0.5;
      x = leftZone
        ? 220 + Math.random() * 140
        : 590 + Math.random() * 150;
    }

    items.push({
      type,
      isGold,
      x,
      y: FLOOR_Y - h / 2 - 4,
      w,
      h,
      vx: 0,
      vy: 0,
      angle: 0,
      angVel: 0,
      mass: type === "steel" ? 1.45 : type === "hazard" ? 1.1 : isGold ? 0.9 : 1.05,
      restitution: type === "steel" ? 0.2 : type === "hazard" ? 0.28 : 0.25,
      friction: type === "steel" ? 0.78 : 0.84,
      durability: 100,
      value: isGold ? 250 : type === "hazard" ? 180 : 120,
      attached: false,
      dropStartY: FLOOR_Y,
      pulse: Math.random() * Math.PI * 2,
    });
  }

  function addParticles(x, y, color, count = 12, speed = 130) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.75);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 40,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  function addPopup(x, y, text, color = "#fff") {
    popups.push({ x, y, text, color, life: 1.0 });
  }

  function updateHUD() {
    scoreVal.textContent = score;
    bestVal.textContent = bestScore;
    levelVal.textContent = level;
    const cfg = getLevelConfig(level);
    progressVal.textContent = cfg ? `${levelDelivered}/${cfg.goal}` : `${sortedCount}`;
    const dur = crane.attached
      ? crane.attached.durability
      : items.length > 0
        ? items.reduce((s, it) => s + it.durability, 0) / items.length
        : 100;
    durabilityVal.textContent = `${Math.round(dur)}%`;
    durabilityVal.style.color = dur > 60 ? "#22c55e" : dur > 35 ? "#f59e0b" : "#ef4444";
    timeVal.textContent = Math.max(0, Math.ceil(timeLeft));
    timeVal.classList.toggle("low-time", state === "playing" && timeLeft <= 15);
    livesVal.textContent = "♥".repeat(Math.max(0, lives)) + "♡".repeat(Math.max(0, 3 - lives));
    comboBadge.textContent = `x${combo}`;

    if (crane.magnetOn) {
      if (crane.magnetMode === "repel") {
        magnetPill.classList.remove("active");
        magnetPill.classList.add("repel");
        magnetText.textContent = "REPEL MODE";
      } else {
        magnetPill.classList.remove("repel");
        magnetPill.classList.add("active");
        magnetText.textContent = crane.attached ? "LOAD LOCKED" : "ATTRACT MODE";
      }
    } else {
      magnetPill.classList.remove("active", "repel");
      magnetText.textContent = magnetCooldownTimer > 0
        ? `COOLDOWN ${magnetCooldownTimer.toFixed(1)}s`
        : "MAGNET OFF";
    }
  }

  function update(dt) {
    if (state !== "playing") return;

    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      endGame("time");
      return;
    }

    if (level > 6) {
      level = 7 + Math.floor(Math.max(0, sortedCount - 16) / 6);
    }

    // Level 6 magnet cooldown: disables magnet for 2.5s after 5s of continuous use
    if (level === 6) {
      if (magnetCooldownTimer > 0) {
        magnetCooldownTimer = Math.max(0, magnetCooldownTimer - dt);
        if (magnetCooldownTimer === 0) {
          crane.magnetOn = true;
          magnetActiveTimer = 0;
          addPopup(crane.headX, crane.headY - 24, "MAGNET READY", "#3b82f6");
          playTone(440, 0.1, "triangle", 0.06, 620);
        }
      } else if (crane.magnetOn) {
        magnetActiveTimer += dt;
        if (magnetActiveTimer >= 5) {
          magnetActiveTimer = 0;
          magnetCooldownTimer = 2.5;
          crane.magnetOn = false;
          if (crane.attached) {
            const obj = crane.attached;
            obj.vx = crane.vx * 0.45;
            obj.vy = 20;
            obj.attached = false;
            crane.attached = null;
          }
          addPopup(crane.headX, crane.headY - 24, "OVERHEAT! 2.5s", "#ef4444");
          playTone(180, 0.25, "sawtooth", 0.09, 95);
        }
      }
    }

    // Update moving obstacles (Level 3, 5+)
    const tObs = performance.now() * 0.001;
    for (const obs of obstacles) {
      if (obs.moveAxis === "x") {
        obs.x = obs.baseX + Math.sin(tObs * obs.speed + obs.phase) * obs.amp;
      } else if (obs.moveAxis === "y") {
        obs.y = obs.baseY + Math.sin(tObs * obs.speed + obs.phase) * obs.amp;
      }
    }

    // Spawn timer (disabled during Levels 1–6)
    if (level > 6) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnItem();
        spawnTimer = Math.max(1.5, 3.2 - (level - 6) * 0.25);
      }
    }

    // Smoothly animate color blend between blue (attract) and orange (repel)
    const targetBlend = crane.magnetMode === "repel" ? 1 : 0;
    crane.colorBlend += (targetBlend - crane.colorBlend) * Math.min(1, dt * 8);

    // Crane movement
    const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const maxSpeed = 300;
    const accel = 1150;
    if (moveDir !== 0) {
      crane.vx += moveDir * accel * dt;
    } else {
      crane.vx *= Math.pow(0.06, dt);
    }
    crane.vx = Math.max(-maxSpeed, Math.min(maxSpeed, crane.vx));
    crane.x += crane.vx * dt;
    if (crane.x < 68) {
      crane.x = 68;
      crane.vx = 0;
    }
    if (crane.x > W - 68) {
      crane.x = W - 68;
      crane.vx = 0;
    }

    // Cable raise / lower
    const cableDir = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    const weightFactor = crane.attached ? 0.78 / crane.attached.mass : 1;
    crane.cableLen += cableDir * 240 * weightFactor * dt;
    crane.cableLen = Math.max(crane.minLen, Math.min(crane.maxLen, crane.cableLen));

    // Simple pendulum physics for cable sway
    const gravity = 980;
    const angularAccel =
      -(gravity / crane.cableLen) * Math.sin(crane.angle) -
      (crane.vx * 0.008) * Math.cos(crane.angle) -
      crane.angleVel * 2.2;
    crane.angleVel += angularAccel * dt;
    crane.angle += crane.angleVel * dt;
    crane.angle = Math.max(-0.55, Math.min(0.55, crane.angle));

    crane.headX = crane.x + Math.sin(crane.angle) * crane.cableLen;
    crane.headY = RAIL_Y + Math.cos(crane.angle) * crane.cableLen;

    // Keep crane head strictly inside the playable area (even during sway)
    const headMarginX = 36;
    if (crane.headX < headMarginX) {
      crane.headX = headMarginX;
      crane.angle = Math.asin(Math.max(-1, (crane.headX - crane.x) / crane.cableLen));
      crane.angleVel = Math.max(0, crane.angleVel);
    } else if (crane.headX > W - headMarginX) {
      crane.headX = W - headMarginX;
      crane.angle = Math.asin(Math.min(1, (crane.headX - crane.x) / crane.cableLen));
      crane.angleVel = Math.min(0, crane.angleVel);
    }
    if (crane.headY < RAIL_Y + 34) {
      crane.headY = RAIL_Y + 34;
    } else if (crane.headY > FLOOR_Y - 22) {
      crane.cableLen = Math.max(crane.minLen, Math.min(crane.cableLen, FLOOR_Y - 22 - RAIL_Y));
      crane.headY = RAIL_Y + Math.cos(crane.angle) * crane.cableLen;
    }

    // Solid obstacle collision for crane head (prevents passing through barriers)
    const headHalfW = 24;
    const headHalfH = 12;
    for (const obs of obstacles) {
      const obsCx = obs.x + obs.w * 0.5;
      const obsCy = obs.y + obs.h * 0.5;
      const dx = crane.headX - obsCx;
      const dy = crane.headY - obsCy;
      const overlapX = (headHalfW + obs.w * 0.5) - Math.abs(dx);
      const overlapY = (headHalfH + obs.h * 0.5) - Math.abs(dy);

      if (overlapX > 0 && overlapY > 0) {
        if (overlapX < overlapY) {
          const nx = dx >= 0 ? 1 : -1;
          crane.headX += nx * overlapX;
          crane.x += nx * overlapX * 0.65;
          crane.vx *= -0.15;
          crane.angleVel *= -0.2;
        } else {
          const ny = dy >= 0 ? 1 : -1;
          crane.headY += ny * overlapY;
          crane.cableLen = Math.max(
            crane.minLen,
            Math.min(crane.maxLen, (crane.headY - RAIL_Y) / Math.max(0.2, Math.cos(crane.angle)))
          );
        }
      }
    }

    // Distance-based magnetic attraction / repulsion force
    if (crane.magnetOn && !crane.attached) {
      const magnetRadius = 155;
      const isRepel = crane.magnetMode === "repel";

      for (const obj of items) {
        const dx = crane.headX - obj.x;
        const dy = (crane.headY + obj.h * 0.45) - obj.y;
        const dist = Math.hypot(dx, dy);

        if (!isRepel && dist < 28) {
          obj.attached = true;
          crane.attached = obj;
          obj.dropStartY = obj.y;
          obj.vx = 0;
          obj.vy = 0;
          obj.angVel = 0;
          addParticles(crane.headX, crane.headY + 8, "#38bdf8", 12, 120);
          playTone(520, 0.08, "square", 0.05, 760);
          updateHUD();
          break;
        }

        if (dist < magnetRadius && dist > 0.001) {
          const strength = 1 - dist / magnetRadius;
          // Stronger force as distance decreases (quadratic falloff), scaled by mass
          const dir = isRepel ? -1 : 1;
          const force = (dir * (300 + 1250 * strength * strength)) / obj.mass;
          obj.vx += (dx / dist) * force * dt;
          obj.vy += (dy / dist) * force * dt;
          // Gentle rotational response to the magnetic field
          obj.angVel += (dir * dx * 0.045 * strength) * dt;
        }
      }
    }

    // Update items with realistic momentum, friction, angular velocity & collisions
    for (let i = items.length - 1; i >= 0; i--) {
      const obj = items[i];
      obj.pulse += dt * 4;

      if (obj.attached) {
        obj.x = crane.headX;
        obj.y = crane.headY + obj.h * 0.52 + 10;
        obj.vx = 0;
        obj.vy = 0;
        obj.angle = crane.angle * 0.75;
        obj.angVel = 0;
        obj.dropStartY = Math.min(obj.dropStartY, obj.y);

        // Keep attached cargo solid against obstacles (no penetrating barriers)
        const aHalfW = obj.w / 2;
        const aHalfH = obj.h / 2;
        for (const obs of obstacles) {
          const obsCx = obs.x + obs.w * 0.5;
          const obsCy = obs.y + obs.h * 0.5;
          const dx = obj.x - obsCx;
          const dy = obj.y - obsCy;
          const overlapX = (aHalfW + obs.w * 0.5) - Math.abs(dx);
          const overlapY = (aHalfH + obs.h * 0.5) - Math.abs(dy);

          if (overlapX > 0 && overlapY > 0) {
            if (overlapX < overlapY) {
              const nx = dx >= 0 ? 1 : -1;
              obj.x += nx * overlapX;
              crane.headX += nx * overlapX;
              crane.x += nx * overlapX * 0.65;
              crane.vx *= -0.15;
              crane.angleVel *= -0.2;
            } else {
              const ny = dy >= 0 ? 1 : -1;
              obj.y += ny * overlapY;
              crane.headY += ny * overlapY;
              crane.cableLen = Math.max(
                crane.minLen,
                Math.min(crane.maxLen, (crane.headY - RAIL_Y) / Math.max(0.2, Math.cos(crane.angle)))
              );
            }
          }
        }
        continue;
      }

      const halfW = obj.w / 2;
      const halfH = obj.h / 2;
      const onFloor = obj.y + halfH >= FLOOR_Y - 1.5;

      // Gravity & air drag
      obj.vy += 760 * dt;
      if (!onFloor) {
        const airDrag = Math.pow(0.88, dt);
        obj.vx *= airDrag;
        obj.angVel *= Math.pow(0.65, dt);
      }

      // Integrate linear & angular motion
      obj.x += obj.vx * dt;
      obj.y += obj.vy * dt;
      obj.angle += obj.angVel * dt;

      // Left / Right wall collision boundaries
      if (obj.x < halfW + 10) {
        obj.x = halfW + 10;
        obj.vx = Math.abs(obj.vx) * obj.restitution;
        obj.angVel *= -0.5;
      } else if (obj.x > W - halfW - 10) {
        obj.x = W - halfW - 10;
        obj.vx = -Math.abs(obj.vx) * obj.restitution;
        obj.angVel *= -0.5;
      }

      // Ceiling boundary (under gantry rail)
      if (obj.y < RAIL_Y + halfH + 6) {
        obj.y = RAIL_Y + halfH + 6;
        obj.vy = Math.abs(obj.vy) * obj.restitution;
      }

      // Smooth obstacle collision resolution (steel barriers)
      for (const obs of obstacles) {
        const obsCx = obs.x + obs.w * 0.5;
        const obsCy = obs.y + obs.h * 0.5;
        const dx = obj.x - obsCx;
        const dy = obj.y - obsCy;
        const overlapX = (halfW + obs.w * 0.5) - Math.abs(dx);
        const overlapY = (halfH + obs.h * 0.5) - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          if (overlapX < overlapY) {
            const nx = dx >= 0 ? 1 : -1;
            obj.x += nx * overlapX;
            if (obj.vx * nx < 0) {
              obj.vx = -obj.vx * obj.restitution;
              obj.angVel += (obj.vy * 0.008) * nx;
            }
          } else {
            const ny = dy >= 0 ? 1 : -1;
            obj.y += ny * overlapY;
            if (obj.vy * ny < 0) {
              obj.vy = -obj.vy * obj.restitution;
              obj.vx *= Math.pow(0.15, dt);
              if (Math.abs(obj.vy) < 28) obj.vy = 0;
            }
          }
        }
      }

      // Floor / bin collision
      if (obj.y + halfH >= FLOOR_Y) {
        const impactSpeed = Math.abs(obj.vy);
        obj.y = FLOOR_Y - halfH;

        // Check if inside a drop bay
        const bin = bins.find((b) => obj.x >= b.x + 8 && obj.x <= b.x + b.w - 8);
        if (bin) {
          const safeSpeed = obj.type === "hazard" ? 340 : 420;
          if (bin.id === obj.type) {
            if (impactSpeed <= safeSpeed) {
              // Lock cargo smoothly into its matching glowing delivery zone
              const basePts = obj.value * combo;
              const durabilityBonus = Math.round(obj.durability * 1.5);
              const pts = basePts + durabilityBonus;
              score += pts;
              sortedCount += 1;
              levelDelivered += 1;
              combo = Math.min(5, combo + 1);
              addParticles(obj.x, FLOOR_Y - 12, bin.accent, 22, 185);
              addPopup(obj.x, FLOOR_Y - 40, `LOCKED +${pts} (${Math.round(obj.durability)}%)`, bin.accent);
              playTone(440 + combo * 55, 0.14, "triangle", 0.08, 660 + combo * 75);
              if (obj.isGold) timeLeft = Math.min(99, timeLeft + 5);
              items.splice(i, 1);
              updateHUD();
              if (level === 1 && levelDelivered >= 1) {
                completeLevel();
                return;
              }
              if (level === 2 && levelDelivered >= 2) {
                completeLevel();
                return;
              }
              if (level === 3 && levelDelivered >= 2) {
                completeLevel();
                return;
              }
              if (level === 4 && levelDelivered >= 3) {
                completeLevel();
                return;
              }
              if (level === 5 && levelDelivered >= 4) {
                completeLevel();
                return;
              }
              if (level === 6 && levelDelivered >= 4) {
                completeLevel();
                return;
              }
              continue;
            } else if (obj.type === "hazard") {
              explodeAt(obj.x, obj.y, "TOO FAST! -1 LIFE");
              items.splice(i, 1);
              continue;
            } else {
              // Too fast for safe lock: bounce out with warning
              obj.vy = -Math.max(180, impactSpeed * 0.42);
              addParticles(obj.x, FLOOR_Y - 4, "#fbbf24", 10, 120);
              addPopup(obj.x, FLOOR_Y - 34, "TOO FAST!", "#fbbf24");
              playTone(210, 0.12, "square", 0.05, 140);
              continue;
            }
          } else {
            // Wrong bin
            if (obj.type === "hazard") {
              explodeAt(obj.x, obj.y, "WRONG BAY! -1 LIFE");
            } else {
              combo = 1;
              const pts = 30;
              score += pts;
              addPopup(obj.x, FLOOR_Y - 36, `WRONG +${pts}`, "#f87171");
              playTone(170, 0.18, "sawtooth", 0.07, 110);
              if (level <= 6) {
                // Keep puzzle completable by respawning the misplaced crate
                spawnItem(obj.type, obj.type === "steel" ? 650 : 305);
              }
            }
            items.splice(i, 1);
            updateHUD();
            continue;
          }
        }

        // Dropped hard on concrete floor
        if (obj.type === "hazard" && impactSpeed > 350) {
          explodeAt(obj.x, obj.y, "BOOM! -1 LIFE");
          items.splice(i, 1);
          continue;
        }

        if (impactSpeed > 120) {
          const dmg = Math.min(35, (impactSpeed - 120) * 0.08);
          obj.durability = Math.max(20, obj.durability - dmg);
          addParticles(obj.x, FLOOR_Y - 2, "#cbd5e1", 6, 80);
          playTone(120, 0.06, "triangle", 0.04, 70);
        }

        // Surface bounce & concrete friction
        obj.vy = -obj.vy * obj.restitution;
        if (Math.abs(obj.vy) < 32) obj.vy = 0;

        // Realistic sliding friction on floor
        const surfaceFric = Math.pow(0.08 * obj.friction, dt);
        obj.vx *= surfaceFric;
        if (Math.abs(obj.vx) < 4) obj.vx = 0;

        // Righting torque so crates settle flat on the floor
        obj.angVel += -obj.angle * 18 * dt;
        obj.angVel *= Math.pow(0.05, dt);
        if (Math.abs(obj.angle) < 0.02 && Math.abs(obj.angVel) < 0.05) {
          obj.angle = 0;
          obj.angVel = 0;
        }

        obj.dropStartY = obj.y;
      }
    }

    // Crate-to-crate collision resolution (momentum transfer & separation)
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        if (a.attached && b.attached) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overlapX = (a.w + b.w) * 0.5 - Math.abs(dx);
        const overlapY = (a.h + b.h) * 0.5 - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          const totalMass = a.mass + b.mass;
          const aShare = a.attached ? 0 : b.attached ? 1 : b.mass / totalMass;
          const bShare = b.attached ? 0 : a.attached ? 1 : a.mass / totalMass;
          const e = Math.min(a.restitution, b.restitution);

          if (overlapX < overlapY) {
            const nx = dx >= 0 ? 1 : -1;
            a.x -= nx * overlapX * aShare;
            b.x += nx * overlapX * bShare;

            const rvx = b.vx - a.vx;
            const velAlongNormal = rvx * nx;
            if (velAlongNormal < 0) {
              const jImp = (-(1 + e) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
              if (!a.attached) a.vx -= (jImp / a.mass) * nx;
              if (!b.attached) b.vx += (jImp / b.mass) * nx;
            }
          } else {
            const ny = dy >= 0 ? 1 : -1;
            a.y -= ny * overlapY * aShare;
            b.y += ny * overlapY * bShare;

            const rvy = b.vy - a.vy;
            const velAlongNormal = rvy * ny;
            if (velAlongNormal < 0) {
              const jImp = (-(1 + e) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
              if (!a.attached) a.vy -= (jImp / a.mass) * ny;
              if (!b.attached) b.vy += (jImp / b.mass) * ny;
            }
          }
        }
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 320 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Update popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      pop.y -= 42 * dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);

    updateHUD();
  }

  function explodeAt(x, y, label) {
    lives -= 1;
    combo = 1;
    screenShake = 12;
    addParticles(x, y, "#ef4444", 26, 240);
    addParticles(x, y, "#fbbf24", 16, 190);
    addPopup(x, y - 34, label, "#ff6b6b");
    playTone(110, 0.32, "sawtooth", 0.12, 35);
    updateHUD();
    if (lives <= 0) {
      setTimeout(() => {
        if (state === "playing") endGame("lives");
      }, 300);
    }
  }

  function drawBackground() {
    // Deep industrial sky / warehouse interior gradient
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#101720");
    g.addColorStop(0.42, "#1c2735");
    g.addColorStop(0.78, "#2b2524");
    g.addColorStop(1, "#1e1a1a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Warm industrial skylight glow from upper windows
    const glow = ctx.createRadialGradient(W * 0.5, 110, 40, W * 0.5, 220, 460);
    glow.addColorStop(0, "rgba(245, 179, 1, 0.12)");
    glow.addColorStop(0.6, "rgba(245, 158, 11, 0.04)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, FLOOR_Y);

    // Distant factory skyline (smokestacks, silos, warehouse roofs)
    ctx.fillStyle = "rgba(11, 16, 23, 0.55)";
    ctx.fillRect(0, 310, W, FLOOR_Y - 310);
    // Silos
    ctx.fillRect(60, 235, 58, 90);
    ctx.fillRect(128, 255, 44, 70);
    // Smokestacks
    ctx.fillRect(745, 175, 22, 145);
    ctx.fillRect(790, 200, 18, 120);
    // Sawtooth roof silhouette
    ctx.beginPath();
    ctx.moveTo(240, 310);
    for (let x = 240; x < 680; x += 88) {
      ctx.lineTo(x + 60, 255);
      ctx.lineTo(x + 88, 310);
    }
    ctx.closePath();
    ctx.fill();

    // Glowing factory windows in the background
    ctx.fillStyle = "rgba(245, 179, 1, 0.09)";
    for (let x = 44; x < W - 40; x += 150) {
      for (let row = 0; row < 2; row++) {
        ctx.fillRect(x, 342 + row * 36, 56, 22);
      }
    }

    // Steel warehouse wall columns & X-bracing trusses
    ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
    ctx.lineWidth = 3;
    for (let x = 0; x <= W; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, RAIL_Y);
      ctx.lineTo(x, FLOOR_Y);
      ctx.stroke();

      if (x < W) {
        ctx.beginPath();
        ctx.moveTo(x, RAIL_Y);
        ctx.lineTo(x + 160, FLOOR_Y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 160, RAIL_Y);
        ctx.lineTo(x, FLOOR_Y);
        ctx.stroke();
      }
    }

    // Overhead hanging lamps with subtle light cones
    const lamps = [180, 480, 780];
    for (const lx of lamps) {
      ctx.fillStyle = "rgba(253, 224, 71, 0.045)";
      ctx.beginPath();
      ctx.moveTo(lx - 18, RAIL_Y + 12);
      ctx.lineTo(lx + 18, RAIL_Y + 12);
      ctx.lineTo(lx + 125, FLOOR_Y);
      ctx.lineTo(lx - 125, FLOOR_Y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#334155";
      ctx.fillRect(lx - 18, RAIL_Y, 36, 10);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(lx - 12, RAIL_Y + 10, 24, 3);
    }

    // Gantry rail beam
    ctx.fillStyle = "#263240";
    ctx.fillRect(0, RAIL_Y - 24, W, 24);
    ctx.fillStyle = "#52657c";
    ctx.fillRect(0, RAIL_Y - 6, W, 6);

    // Hazard stripe on gantry rail
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, RAIL_Y - 24, W, 8);
    ctx.clip();
    ctx.fillStyle = "#f5b301";
    for (let x = -24; x < W + 24; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, RAIL_Y - 24);
      ctx.lineTo(x + 12, RAIL_Y - 24);
      ctx.lineTo(x + 4, RAIL_Y - 16);
      ctx.lineTo(x - 8, RAIL_Y - 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Concrete floor & curb edge
    ctx.fillStyle = "#182029";
    ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
    ctx.fillStyle = "#3b4a5c";
    ctx.fillRect(0, FLOOR_Y, W, 4);

    // Subtle yellow safety stripe along floor edge
    ctx.fillStyle = "rgba(245, 179, 1, 0.35)";
    for (let x = 0; x < W; x += 48) {
      ctx.fillRect(x, FLOOR_Y + 4, 24, 3);
    }
  }

  function drawBins() {
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.005);

    for (const b of bins) {
      const hasMatchingLoad = crane.attached && crane.attached.type === b.id;
      const glowAlpha = hasMatchingLoad ? 0.34 + pulse * 0.22 : 0.14 + pulse * 0.08;

      // Glowing vertical zone beacon above delivery bay
      const zoneGlow = ctx.createLinearGradient(0, b.y - 68, 0, b.y);
      zoneGlow.addColorStop(0, "rgba(0, 0, 0, 0)");
      zoneGlow.addColorStop(1, b.accent);
      ctx.save();
      ctx.globalAlpha = glowAlpha;
      ctx.fillStyle = zoneGlow;
      ctx.fillRect(b.x + 6, b.y - 68, b.w - 12, 68);
      ctx.restore();

      // Bay floor highlight
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);

      // Glowing border
      ctx.save();
      ctx.strokeStyle = b.accent;
      ctx.lineWidth = hasMatchingLoad ? 4 : 3;
      ctx.shadowColor = b.accent;
      ctx.shadowBlur = hasMatchingLoad ? 18 : 9;
      ctx.strokeRect(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3);
      ctx.restore();

      // Opening lip
      ctx.fillStyle = "#0e131a";
      ctx.fillRect(b.x + 10, b.y + 6, b.w - 20, 14);

      // Label
      ctx.fillStyle = "#eef3f8";
      ctx.font = "800 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(b.label, b.x + b.w / 2, b.y + 48);
    }

    // Draw solid steel divider obstacles with hazard caps
    for (const obs of obstacles) {
      ctx.fillStyle = "#334155";
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(obs.x + 0.75, obs.y + 0.75, obs.w - 1.5, obs.h - 1.5);

      // Yellow hazard top cap
      ctx.fillStyle = "#f5b301";
      ctx.fillRect(obs.x, obs.y, obs.w, 8);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(obs.x + 5, obs.y, 4, 8);
      ctx.fillRect(obs.x + 13, obs.y, 4, 8);
    }
  }

  function drawCrane() {
    const tx = crane.x;
    const now = performance.now();
    const wheelSpin = tx * 0.14;
    const drumSpin = crane.cableLen * 0.12;

    ctx.save();

    // Trolley drop shadow on rail
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(tx - 46, RAIL_Y - 12, 92, 8);

    // Side bogie wheel brackets (metal)
    const metalGrad = ctx.createLinearGradient(tx - 44, RAIL_Y - 40, tx + 44, RAIL_Y - 8);
    metalGrad.addColorStop(0, "#64748b");
    metalGrad.addColorStop(0.25, "#cbd5e1");
    metalGrad.addColorStop(0.5, "#475569");
    metalGrad.addColorStop(0.8, "#94a3b8");
    metalGrad.addColorStop(1, "#334155");

    ctx.fillStyle = metalGrad;
    ctx.beginPath();
    ctx.roundRect(tx - 44, RAIL_Y - 34, 88, 22, 4);
    ctx.fill();
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Upper motor housing / cabin cap
    const capGrad = ctx.createLinearGradient(tx - 30, RAIL_Y - 46, tx - 30, RAIL_Y - 32);
    capGrad.addColorStop(0, "#fbbf24");
    capGrad.addColorStop(0.5, "#f5b301");
    capGrad.addColorStop(1, "#b45309");
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.roundRect(tx - 28, RAIL_Y - 44, 56, 12, 3);
    ctx.fill();
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Rivets on metal body
    ctx.fillStyle = "#1e293b";
    for (const rx of [-36, -24, 24, 36]) {
      ctx.beginPath();
      ctx.arc(tx + rx, RAIL_Y - 28, 1.8, 0, Math.PI * 2);
      ctx.arc(tx + rx, RAIL_Y - 18, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center winch drum (rotates with cable length)
    ctx.save();
    ctx.translate(tx, RAIL_Y - 20);
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(-16, -9, 32, 18, 4);
    ctx.fill();
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const isRepel = crane.magnetMode === "repel";
    const tBlend = crane.colorBlend;
    const rC = Math.round(59 + (249 - 59) * tBlend);
    const gC = Math.round(130 + (115 - 130) * tBlend);
    const bC = Math.round(246 + (22 - 246) * tBlend);
    const fieldRgb = `${rC}, ${gC}, ${bC}`;
    const fieldHex = `rgb(${fieldRgb})`;

    // Moving cable coils on drum
    const coilOffset = ((drumSpin % 6) + 6) % 6;
    ctx.strokeStyle = crane.magnetOn ? fieldHex : "#cbd5e1";
    ctx.lineWidth = 1.4;
    for (let cx = -12 + coilOffset; cx <= 12; cx += 6) {
      ctx.beginPath();
      ctx.moveTo(cx, -7);
      ctx.lineTo(cx, 7);
      ctx.stroke();
    }
    ctx.restore();

    // Pulsing amber beacon lights on trolley edges
    const beaconPulse = 0.55 + 0.45 * Math.sin(now * 0.008);
    for (const bx of [-38, 38]) {
      ctx.fillStyle = `rgba(245, 179, 1, ${beaconPulse})`;
      ctx.beginPath();
      ctx.arc(tx + bx, RAIL_Y - 36, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(245, 179, 1, ${beaconPulse * 0.25})`;
      ctx.beginPath();
      ctx.arc(tx + bx, RAIL_Y - 36, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual spinning steel bogie wheels
    for (const wx of [-28, 28]) {
      ctx.save();
      ctx.translate(tx + wx, RAIL_Y - 6);
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Rotating spokes
      ctx.rotate(wheelSpin);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.moveTo(0, -5);
      ctx.lineTo(0, 5);
      ctx.stroke();
      ctx.restore();

      // Cargo durability bar (shown once damaged below 100%)
      if (obj.durability < 99.5) {
        const bw = 38;
        const pct = Math.max(0, obj.durability / 100);
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw, 5);
        ctx.fillStyle = pct > 0.6 ? "#22c55e" : pct > 0.35 ? "#f59e0b" : "#ef4444";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw * pct, 5);
      }
    }

    // Glowing braided magnet cable
    if (crane.magnetOn) {
      const glowPulse = 0.5 + 0.5 * Math.sin(now * 0.015);
      ctx.save();
      ctx.strokeStyle = `rgba(${fieldRgb}, ${0.3 + glowPulse * 0.35})`;
      ctx.lineWidth = 9;
      ctx.shadowColor = fieldHex;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(tx, RAIL_Y - 11);
      ctx.lineTo(crane.headX, crane.headY - 8);
      ctx.stroke();
      ctx.restore();

      // Cargo durability bar (shown once damaged below 100%)
      if (obj.durability < 99.5) {
        const bw = 38;
        const pct = Math.max(0, obj.durability / 100);
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw, 5);
        ctx.fillStyle = pct > 0.6 ? "#22c55e" : pct > 0.35 ? "#f59e0b" : "#ef4444";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw * pct, 5);
      }
    }

    // Inner steel cable core
    ctx.strokeStyle = crane.magnetOn ? (isRepel ? "#ffe4e6" : "#e0f2fe") : "#cbd5e1";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(tx, RAIL_Y - 11);
    ctx.lineTo(crane.headX, crane.headY - 8);
    ctx.stroke();

    // Animated energy pulse traveling down (attract) or up (repel) the cable
    if (crane.magnetOn) {
      const rawT = (now * 0.0022) % 1;
      const t = isRepel ? 1 - rawT : rawT;
      const px = tx + (crane.headX - tx) * t;
      const py = (RAIL_Y - 11) + (crane.headY - 8 - (RAIL_Y - 11)) * t;
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = fieldHex;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Electromagnet head
    ctx.translate(crane.headX, crane.headY);
    ctx.rotate(crane.angle);

    // Magnetic field rings & subtle attraction/repulsion cone
    if (crane.magnetOn) {
      const cone = ctx.createLinearGradient(0, 14, 0, 74);
      cone.addColorStop(0, `rgba(${fieldRgb}, 0.34)`);
      cone.addColorStop(1, `rgba(${fieldRgb}, 0)`);
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(-22, 14);
      ctx.lineTo(22, 14);
      ctx.lineTo(48, 74);
      ctx.lineTo(-48, 74);
      ctx.closePath();
      ctx.fill();

      const pulse = (now * 0.0038) % 1;
      for (let i = 0; i < 3; i++) {
        const p = (pulse + i / 3) % 1;
        const ringProgress = isRepel ? p : 1 - p;
        ctx.strokeStyle = `rgba(${fieldRgb}, ${(1 - p) * 0.7})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 14, 16 + ringProgress * 48, 0.14 * Math.PI, 0.86 * Math.PI);
        ctx.stroke();
      }
    }

    // Top steel shackle / swivel hook
    ctx.fillStyle = "#64748b";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -10, 6, Math.PI, 0);
    ctx.stroke();
    ctx.fillRect(-10, -10, 20, 7);

    // Heavy metallic bell housing
    const headGrad = ctx.createLinearGradient(-28, -4, 28, 16);
    headGrad.addColorStop(0, "#334155");
    headGrad.addColorStop(0.3, "#94a3b8");
    headGrad.addColorStop(0.6, "#475569");
    headGrad.addColorStop(1, "#1e293b");
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.roundRect(-28, -4, 56, 18, 6);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Copper coil band
    ctx.fillStyle = crane.magnetOn ? "#fbbf24" : "#92400e";
    ctx.fillRect(-24, 1, 48, 4);

    // Glowing magnetic pole plate
    ctx.save();
    if (crane.magnetOn) {
      ctx.shadowColor = fieldHex;
      ctx.shadowBlur = 14;
      ctx.fillStyle = isRepel ? "#fda4af" : "#7dd3fc";
    } else {
      ctx.fillStyle = "#475569";
    }
    ctx.fillRect(-22, 9, 44, 6);
    ctx.restore();

    ctx.restore();

    // Draw realistic steel chain connecting magnet head to attached cargo
    if (crane.attached) {
      const obj = crane.attached;
      const x1 = crane.headX;
      const y1 = crane.headY + 13;
      const x2 = obj.x;
      const y2 = obj.y - obj.h * 0.5;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const links = Math.max(3, Math.round(dist / 7));

      ctx.save();
      ctx.translate(x1, y1);
      ctx.rotate(angle);

      for (let i = 0; i <= links; i++) {
        const lx = (dist * i) / links;
        const isFlat = i % 2 === 0;
        ctx.strokeStyle = i % 2 === 0 ? "#cbd5e1" : "#94a3b8";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        if (isFlat) {
          ctx.ellipse(lx, 0, 5.2, 3.0, 0, 0, Math.PI * 2);
        } else {
          ctx.ellipse(lx, 0, 3.8, 1.5, 0, 0, Math.PI * 2);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Anchor shackle ring on cargo top
      ctx.save();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x2, y2 + 2, 4.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Cargo durability bar (shown once damaged below 100%)
      if (obj.durability < 99.5) {
        const bw = 38;
        const pct = Math.max(0, obj.durability / 100);
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw, 5);
        ctx.fillStyle = pct > 0.6 ? "#22c55e" : pct > 0.35 ? "#f59e0b" : "#ef4444";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw * pct, 5);
      }
    }
  }

  function drawItems() {
    // Visual magnetic attraction / repulsion lines for cargo inside the field
    if (crane.magnetOn && !crane.attached) {
      const magnetRadius = 155;
      const tBlend = crane.colorBlend;
      const rC = Math.round(59 + (249 - 59) * tBlend);
      const gC = Math.round(130 + (115 - 130) * tBlend);
      const bC = Math.round(246 + (22 - 246) * tBlend);
      const lineRgb = `${rC}, ${gC}, ${bC}`;
      const dashOffset = (performance.now() * 0.04) * (crane.magnetMode === "repel" ? -1 : 1);
      ctx.save();
      for (const obj of items) {
        const dist = Math.hypot(crane.headX - obj.x, (crane.headY + obj.h * 0.45) - obj.y);
        if (dist < magnetRadius) {
          const strength = 1 - dist / magnetRadius;
          ctx.strokeStyle = `rgba(${lineRgb}, ${0.2 + strength * 0.65})`;
          ctx.lineWidth = 1.4 + strength * 2.4;
          ctx.setLineDash([7, 7]);
          ctx.lineDashOffset = dashOffset;
          ctx.beginPath();
          ctx.moveTo(crane.headX, crane.headY + 12);
          ctx.lineTo(obj.x, obj.y);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Cargo durability bar (shown once damaged below 100%)
      if (obj.durability < 99.5) {
        const bw = 38;
        const pct = Math.max(0, obj.durability / 100);
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw, 5);
        ctx.fillStyle = pct > 0.6 ? "#22c55e" : pct > 0.35 ? "#f59e0b" : "#ef4444";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw * pct, 5);
      }
    }

    for (const obj of items) {
      ctx.save();
      ctx.translate(obj.x, obj.y);
      ctx.rotate(obj.angle);

      const hw = obj.w / 2;
      const hh = obj.h / 2;

      if (obj.type === "steel") {
        ctx.fillStyle = "#6b88a8";
        ctx.fillRect(-hw, -hh, obj.w, obj.h);
        ctx.strokeStyle = "#a3c2e0";
        ctx.lineWidth = 2;
        ctx.strokeRect(-hw + 1, -hh + 1, obj.w - 2, obj.h - 2);
        // Rivets
        ctx.fillStyle = "#2b3d52";
        ctx.fillRect(-hw + 5, -hh + 5, 4, 4);
        ctx.fillRect(hw - 9, -hh + 5, 4, 4);
        ctx.fillRect(-hw + 5, hh - 9, 4, 4);
        ctx.fillRect(hw - 9, hh - 9, 4, 4);
      } else if (obj.type === "copper") {
        ctx.fillStyle = obj.isGold ? "#facc15" : "#d97706";
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, obj.w, obj.h, 6);
        ctx.fill();
        ctx.strokeStyle = obj.isGold ? "#fef08a" : "#fbbf24";
        ctx.lineWidth = 2;
        ctx.stroke();
        // Coil stripes
        ctx.fillStyle = obj.isGold ? "#ca8a04" : "#92400e";
        ctx.fillRect(-hw + 5, -6, obj.w - 10, 4);
        ctx.fillRect(-hw + 5, 4, obj.w - 10, 4);
      } else {
        // Hazard drum
        ctx.fillStyle = "#b91c1c";
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, obj.w, obj.h, 5);
        ctx.fill();
        ctx.fillStyle = "#f5b301";
        ctx.fillRect(-hw, -6, obj.w, 12);
        ctx.fillStyle = "#111827";
        ctx.font = "900 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", 0, 4);
      }

      ctx.restore();

      // Cargo durability bar (shown once damaged below 100%)
      if (obj.durability < 99.5) {
        const bw = 38;
        const pct = Math.max(0, obj.durability / 100);
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw, 5);
        ctx.fillStyle = pct > 0.6 ? "#22c55e" : pct > 0.35 ? "#f59e0b" : "#ef4444";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw * pct, 5);
      }
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPopups() {
    ctx.font = "800 16px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    for (const pop of popups) {
      ctx.globalAlpha = Math.max(0, pop.life);
      ctx.fillStyle = "#0b1118";
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.save();
    if (screenShake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * screenShake,
        (Math.random() - 0.5) * screenShake
      );
    }

    drawBackground();
    drawBins();
    drawItems();
    drawCrane();
    drawParticles();
    drawPopups();

    // Level countdown timer progress bar along top edge
    if (state === "playing" || state === "paused") {
      const cfg = getLevelConfig(level);
      const maxT = cfg ? cfg.time : 60;
      const pct = Math.max(0, Math.min(1, timeLeft / maxT));
      ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
      ctx.fillRect(0, 0, W, 6);
      ctx.fillStyle = pct > 0.5 ? "#22c55e" : pct > 0.25 ? "#f59e0b" : "#ef4444";
      ctx.fillRect(0, 0, W * pct, 6);
    }

    // Level 1–6 instruction banners
    if (state === "playing" && level <= 6) {
      const bannerText = level === 1
        ? "TUTORIAL: Move with WASD / Arrows  •  Attract the steel crate  •  Lower gently into STEEL BAY  •  Space: Attract / Repel"
        : level === 2
          ? `LEVEL 2: Route both crates around the steel barriers  •  Steel → Left Bay  •  Copper → Right Bay  (${levelDelivered}/2)`
          : level === 3
            ? `LEVEL 3: Dodge the moving barriers!  •  Steel → Left Bay  •  Copper → Right Bay  (${levelDelivered}/2)`
            : level === 4
              ? `LEVEL 4: Deliver all 3 cargo in 120s!  •  Steel → Left  •  Hazard → Center  •  Copper → Right  (${levelDelivered}/3)`
              : level === 5
                ? `LEVEL 5 FINALE: Combined Challenge! All barriers & cargo types  (${levelDelivered}/4)`
                : `LEVEL 6 OVERHEAT: 4 targets  •  Magnet cools down after 5s!  (${levelDelivered}/4)`;
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      ctx.strokeStyle = level === 1 ? "#3b82f6" : level === 2 ? "#f59e0b" : level === 3 ? "#f97316" : level === 4 ? "#ef4444" : level === 5 ? "#22c55e" : "#a855f7";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(140, 88, W - 280, 38, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e0f2fe";
      ctx.font = "700 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(bannerText, W / 2, 112);
      ctx.restore();

      // Cargo durability bar (shown once damaged below 100%)
      if (obj.durability < 99.5) {
        const bw = 38;
        const pct = Math.max(0, obj.durability / 100);
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw, 5);
        ctx.fillStyle = pct > 0.6 ? "#22c55e" : pct > 0.35 ? "#f59e0b" : "#ef4444";
        ctx.fillRect(obj.x - bw / 2, obj.y - obj.h / 2 - 12, bw * pct, 5);
      }
    }

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Keyboard events (WASD + Arrow keys)
  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (code === "ArrowLeft" || code === "KeyA") { e.preventDefault(); keys.left = true; }
    if (code === "ArrowRight" || code === "KeyD") { e.preventDefault(); keys.right = true; }
    if (code === "ArrowUp" || code === "KeyW") { e.preventDefault(); keys.up = true; }
    if (code === "ArrowDown" || code === "KeyS") { e.preventDefault(); keys.down = true; }
    if (code === "Space") {
      e.preventDefault();
      if (state === "start") startGame();
      else toggleMagnet();
    }
    if (code === "KeyP") togglePause();
    if (code === "KeyR" && (state === "playing" || state === "paused" || state === "gameover")) {
      startGame();
    }
  });

  window.addEventListener("keyup", (e) => {
    const code = e.code;
    if (code === "ArrowLeft" || code === "KeyA") keys.left = false;
    if (code === "ArrowRight" || code === "KeyD") keys.right = false;
    if (code === "ArrowUp" || code === "KeyW") keys.up = false;
    if (code === "ArrowDown" || code === "KeyS") keys.down = false;
  });

  window.addEventListener("blur", () => {
    keys.left = keys.right = keys.up = keys.down = false;
  });

  // Canvas click toggles magnet during gameplay
  canvas.addEventListener("pointerdown", () => {
    if (state === "playing") toggleMagnet();
  });

  // Touch / on-screen buttons
  document.querySelectorAll("[data-control]").forEach((btn) => {
    const dir = btn.dataset.control;
    const set = (val) => { keys[dir] = val; };
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); set(true); });
    btn.addEventListener("pointerup", () => set(false));
    btn.addEventListener("pointerleave", () => set(false));
    btn.addEventListener("pointercancel", () => set(false));
  });
  touchMagnetBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    toggleMagnet();
  });

  // Buttons
  startBtn.addEventListener("click", startGame);
  startLevelBtn.addEventListener("click", () => {
    ensureAudio();
    levelIntroOverlay.classList.add("hidden");
    state = "playing";
    lastTime = performance.now();
  });
  nextLevelBtn.addEventListener("click", startNextLevel);
  resumeBtn.addEventListener("click", togglePause);
  restartPauseBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", togglePause);
  restartHudBtn.addEventListener("click", startGame);
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "🔇" : "🔊";
  });

  // Initial render
  lastTime = performance.now();
  resetGame();
  requestAnimationFrame(loop);
})();
