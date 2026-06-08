const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");

const hpBar = document.querySelector("#hpBar");
const hpText = document.querySelector("#hpText");
const weaponText = document.querySelector("#weaponText");
const killsText = document.querySelector("#killsText");
const startOverlay = document.querySelector("#startOverlay");
const gameOverOverlay = document.querySelector("#gameOverOverlay");
const victoryOverlay = document.querySelector("#victoryOverlay");
const pauseOverlay = document.querySelector("#pauseOverlay");
const finalStats = document.querySelector("#finalStats");
const victoryStats = document.querySelector("#victoryStats");
const startButton = document.querySelector("#startButton");
const restartButton = document.querySelector("#restartButton");
const stopButton = document.querySelector("#stopButton");
const continueButton = document.querySelector("#continueButton");
const pauseRestartButton = document.querySelector("#pauseRestartButton");
const victoryRestartButton = document.querySelector("#victoryRestartButton");
const homeButton = document.querySelector("#homeButton");
const hunterChoices = document.querySelector("#hunterChoices");
const areaChoices = document.querySelector("#areaChoices");

const weapons = [
  { name: "Iron Knife", type: "cold", damage: 24, range: 120, cooldown: 360, color: "#d9dee8" },
  { name: "Hunter Axe", type: "cold", damage: 36, range: 145, cooldown: 430, color: "#c6a162" },
  { name: "Silver Spear", type: "cold", damage: 50, range: 180, cooldown: 480, color: "#dce9ff" },
  { name: "Crossbow", type: "warm", damage: 58, range: 240, cooldown: 540, color: "#a66a42" },
  { name: "Revolver", type: "warm", damage: 76, range: 360, cooldown: 460, color: "#f3cc78" },
  { name: "Shotgun", type: "warm", damage: 112, range: 280, cooldown: 650, color: "#f08955" },
  { name: "Moon Rifle", type: "warm", damage: 138, range: 520, cooldown: 520, color: "#81d8ff" },
];

const bossStages = [
  { name: "Nibblehex", creature: "mouse", size: 76, hp: 230, speed: 54, damage: 9, body: "#625264", head: "#86708a", accent: "#f4c04d" },
  { name: "Ironhorn Brute", creature: "cattle", size: 88, hp: 360, speed: 60, damage: 11, body: "#4e3e35", head: "#745b49", accent: "#e7a35f" },
  { name: "Grim Tusk", creature: "pig", size: 96, hp: 520, speed: 66, damage: 13, body: "#633c4a", head: "#895465", accent: "#f19aae" },
  { name: "Venomcoil", creature: "snake", size: 104, hp: 720, speed: 72, damage: 15, body: "#274c42", head: "#397262", accent: "#74e08c" },
  { name: "Stonehorn", creature: "rhino", size: 116, hp: 980, speed: 78, damage: 18, body: "#44505a", head: "#62717d", accent: "#c5d2da" },
  { name: "OMEGA-9", creature: "machineWolf", size: 136, hp: 1900, speed: 72, damage: 22, body: "#222a33", head: "#354451", accent: "#81d8ff" },
];

const keys = new Set();
const state = {
  running: false,
  gameOver: false,
  paused: false,
  lastTime: 0,
  width: 0,
  height: 0,
  groundY: 0,
  spawnTimer: 0,
  packTimer: 0,
  attackFlash: 0,
  message: "",
  messageTimer: 0,
  player: null,
  wolves: [],
  packs: [],
  particles: [],
  projectiles: [],
  bossActive: false,
  weaponLevel: 0,
  totalKills: 0,
  upgradeKills: 0,
  nextUpgrade: 5,
  hunter: "farmer",
  area: "city",
};

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.width = width;
  state.height = height;
  state.groundY = height * 0.74;
  if (state.player) {
    state.player.y = state.groundY;
    state.player.vy = 0;
    state.player.grounded = true;
    state.player.x = Math.min(Math.max(state.player.x, 54), width - 74);
  }
}

function resetGame() {
  state.running = true;
  state.gameOver = false;
  state.paused = false;
  state.spawnTimer = 900;
  state.packTimer = 7500;
  state.attackFlash = 0;
  state.message = "";
  state.messageTimer = 0;
  state.wolves = [];
  state.packs = [];
  state.particles = [];
  state.projectiles = [];
  state.bossActive = false;
  state.weaponLevel = 0;
  state.totalKills = 0;
  state.upgradeKills = 0;
  state.nextUpgrade = 5;
  state.player = {
    x: Math.max(90, state.width * 0.18),
    y: state.groundY,
    hp: 100,
    facing: 1,
    lastAttack: -9999,
    pendingColdAttack: false,
    vy: 0,
    grounded: true,
    hurtTimer: 0,
  };
  startOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  victoryOverlay.classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  stopButton.classList.remove("hidden");
  updateHud();
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function getWolfPressure() {
  const level = state.weaponLevel;
  return {
    maxAlive: Math.min(4 + level, 10),
    spawnDelay: Math.max(480, 1500 - level * 150),
    speedBonus: level * 8,
    healthBonus: level * 11,
    alertRange: 220 + level * 18,
  };
}

function makeWolf() {
  const pressure = getWolfPressure();
  const size = rand(45, 62);
  const hp = 52 + pressure.healthBonus + state.totalKills * 0.65;
  const spawnLeft = Math.random() < 0.38;
  let x = spawnLeft ? rand(45, Math.max(75, state.width * 0.28)) : rand(Math.max(280, state.width * 0.62), state.width - 50);
  if (Math.abs(x - state.player.x) < 190) x = spawnLeft ? Math.max(45, state.player.x - 210) : Math.min(state.width - 50, state.player.x + 210);
  return {
    x,
    y: state.groundY,
    size,
    hp,
    maxHp: hp,
    speed: rand(50, 78) + pressure.speedBonus + Math.min(state.totalKills * 0.28, 32),
    damage: 7 + Math.floor(state.weaponLevel * 1.4),
    attackCooldown: 0,
    patrolOrigin: x,
    patrolRadius: rand(45, 155),
    patrolDirection: Math.random() < 0.5 ? -1 : 1,
    patrolTimer: rand(500, 2400),
    facing: spawnLeft ? 1 : -1,
    alerted: false,
    step: rand(0, Math.PI * 2),
  };
}

function makeBoss(finalBoss = false) {
  const stage = bossStages[finalBoss ? bossStages.length - 1 : state.weaponLevel - 1];
  const size = stage.size;
  const hp = stage.hp;
  const x = Math.max(state.width - size, state.player.x + 300);
  return {
    x: Math.min(state.width - 55, x),
    y: state.groundY,
    size,
    hp,
    maxHp: hp,
    speed: stage.speed,
    damage: stage.damage,
    attackCooldown: 500,
    patrolOrigin: x,
    patrolRadius: 40,
    patrolDirection: -1,
    patrolTimer: 1000,
    facing: -1,
    alerted: true,
    boss: true,
    finalBoss,
    name: stage.name,
    bodyColor: stage.body,
    headColor: stage.head,
    accentColor: stage.accent,
    creature: stage.creature,
    step: 0,
  };
}

function makePack() {
  return {
    x: rand(90, Math.max(120, state.width - 110)),
    y: state.groundY - 8,
    size: 24,
    pulse: 0,
  };
}

function attack(time) {
  if (!state.running || state.gameOver || state.paused) return;
  const weapon = weapons[state.weaponLevel];
  if (time - state.player.lastAttack < weapon.cooldown) return;

  state.player.lastAttack = time;
  state.attackFlash = weapon.type === "cold" ? 280 : 120;
  state.player.pendingColdAttack = weapon.type === "cold";

  if (weapon.name === "Crossbow") {
    state.projectiles.push({
      x: state.player.x + state.player.facing * 74,
      y: state.player.y - 58,
      vx: state.player.facing * 560,
      damage: weapon.damage,
      life: 900,
      facing: state.player.facing,
    });
  } else if (weapon.type === "warm") {
    hitWithWeapon(weapon);
    addMuzzleSparks(weapon);
  }
}

function jump() {
  if (!state.running || state.gameOver || state.paused || !state.player.grounded) return;
  state.player.vy = -570;
  state.player.grounded = false;
}

function hitWithWeapon(weapon) {
  let hit = false;
  for (const wolf of state.wolves) {
    const dx = wolf.x - state.player.x;
    const sameDirection = Math.sign(dx || state.player.facing) === state.player.facing;
    const inRange = Math.abs(dx) <= weapon.range + wolf.size * 0.35 && Math.abs(wolf.y - state.player.y) < 90;
    if (sameDirection && inRange) {
      wolf.hp -= weapon.damage;
      hit = true;
      addParticles(wolf.x, wolf.y - 34, weapon.type === "warm" ? "#ffd166" : "#d8edff", 10);
      if (weapon.type === "cold") break;
    }
  }

  if (!hit && weapon.type === "warm") {
    addParticles(state.player.x + state.player.facing * 90, state.player.y - 42, "#f4c04d", 5);
  }
}

function addParticles(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x,
      y,
      vx: rand(-70, 70),
      vy: rand(-120, -20),
      life: rand(220, 520),
      maxLife: 520,
      color,
    });
  }
}

function addMuzzleSparks(weapon) {
  const muzzleDistance = weapon.name === "Revolver" ? 86 : weapon.name === "Shotgun" ? 125 : 134;
  const x = state.player.x + state.player.facing * muzzleDistance;
  const y = state.player.y - 58;
  for (let i = 0; i < 14; i += 1) {
    state.particles.push({
      x,
      y,
      vx: state.player.facing * rand(90, 250) + rand(-35, 35),
      vy: rand(-130, 110),
      life: rand(90, 240),
      maxLife: 240,
      color: i % 3 === 0 ? "#fff3b0" : "#f4a340",
    });
  }
}

function upgradeWeapon() {
  if (state.weaponLevel >= weapons.length - 1) return;
  state.weaponLevel += 1;
  state.upgradeKills = 0;
  state.nextUpgrade += 5;
  state.message = `Upgraded to ${weapons[state.weaponLevel].name}`;
  state.messageTimer = 2200;
  addParticles(state.player.x, state.player.y - 55, weapons[state.weaponLevel].color, 26);
  const finalBoss = state.weaponLevel === weapons.length - 1;
  state.wolves.push(makeBoss(finalBoss));
  state.bossActive = true;
  state.message = finalBoss ? "FINAL BOSS: OMEGA-9" : `BOSS: ${state.wolves[state.wolves.length - 1].name}`;
  state.messageTimer = 2600;
}

function update(dt, time) {
  if (!state.running || state.gameOver || state.paused) return;

  const player = state.player;
  const moveLeft = keys.has("ArrowLeft") || keys.has("a") || keys.has("A");
  const moveRight = keys.has("ArrowRight") || keys.has("d") || keys.has("D");
  const speed = 255;

  if (moveLeft) {
    player.x -= speed * dt;
    player.facing = -1;
  }
  if (moveRight) {
    player.x += speed * dt;
    player.facing = 1;
  }
  player.x = Math.max(46, Math.min(state.width - 58, player.x));
  player.vy += 1320 * dt;
  player.y += player.vy * dt;
  if (player.y >= state.groundY) {
    player.y = state.groundY;
    player.vy = 0;
    player.grounded = true;
  }
  player.hurtTimer = Math.max(0, player.hurtTimer - dt * 1000);

  state.spawnTimer -= dt * 1000;
  if (state.spawnTimer <= 0) {
    const pressure = getWolfPressure();
    const regularCount = state.wolves.filter((wolf) => !wolf.boss).length;
    const regularLimit = state.bossActive ? Math.max(3, Math.ceil(pressure.maxAlive * 0.65)) : pressure.maxAlive;
    const groupSize = Math.random() < 0.3 ? 2 : 1;
    for (let i = 0; i < groupSize && regularCount + i < regularLimit; i += 1) {
      state.wolves.push(makeWolf());
    }
    state.spawnTimer = pressure.spawnDelay + rand(-260, 620);
  }

  state.packTimer -= dt * 1000;
  if (state.packTimer <= 0) {
    if (state.packs.length < 1) state.packs.push(makePack());
    state.packTimer = rand(11000, 18000);
  }

  for (const wolf of state.wolves) {
    const distance = player.x - wolf.x;
    const pressure = getWolfPressure();
    wolf.step += dt * 8;
    wolf.attackCooldown = Math.max(0, wolf.attackCooldown - dt * 1000);
    wolf.patrolTimer -= dt * 1000;
    wolf.alerted = wolf.boss || Math.abs(distance) <= pressure.alertRange;

    const attackDistance = wolf.boss ? wolf.size * 0.42 : 45;
    if (wolf.alerted && Math.abs(distance) > attackDistance) {
      wolf.facing = Math.sign(distance) || wolf.facing;
      wolf.x += Math.sign(distance) * wolf.speed * dt;
    } else if (wolf.alerted && wolf.attackCooldown <= 0) {
      wolf.attackCooldown = wolf.finalBoss ? 520 : 680;
      if (player.y >= state.groundY - 52) {
        player.hp = Math.max(0, player.hp - (wolf.damage || 5));
        player.hurtTimer = 180;
        addParticles(player.x, player.y - 45, "#ef524f", 8);
        updateHud();
      } else {
        addParticles(player.x, state.groundY - 35, "#b9edff", 5);
      }
    } else if (!wolf.alerted) {
      const leftEdge = wolf.patrolOrigin - wolf.patrolRadius;
      const rightEdge = wolf.patrolOrigin + wolf.patrolRadius;
      if (wolf.x <= leftEdge || wolf.x >= rightEdge || wolf.patrolTimer <= 0) {
        wolf.patrolDirection *= -1;
        wolf.patrolTimer = rand(900, 2200);
      }
      wolf.facing = wolf.patrolDirection;
      wolf.x += wolf.patrolDirection * wolf.speed * 0.32 * dt;
    }
    wolf.x = Math.max(42, Math.min(state.width - 42, wolf.x));
  }

  for (const projectile of state.projectiles) {
    projectile.x += projectile.vx * dt;
    projectile.life -= dt * 1000;
    for (const wolf of state.wolves) {
      const sameDirection = Math.sign(wolf.x - projectile.x || projectile.facing) === projectile.facing;
      if (sameDirection && Math.abs(wolf.x - projectile.x) <= wolf.size * 0.45) {
        wolf.hp -= projectile.damage;
        projectile.life = 0;
        addParticles(wolf.x, wolf.y - 42, "#dce9ff", 10);
        break;
      }
    }
  }
  state.projectiles = state.projectiles.filter(
    (projectile) => projectile.life > 0 && projectile.x > -80 && projectile.x < state.width + 80,
  );

  const beforeKills = state.totalKills;
  let finalBossDefeated = false;
  state.wolves = state.wolves.filter((wolf) => {
    if (wolf.hp > 0) return true;
    addParticles(wolf.x, wolf.y - wolf.size * 0.6, wolf.boss ? "#f4c04d" : "#9c1c2d", wolf.boss ? 38 : 15);
    if (wolf.boss) {
      state.bossActive = false;
      finalBossDefeated = wolf.finalBoss;
      state.message = `${wolf.name} defeated!`;
      state.messageTimer = 1800;
    } else {
      state.totalKills += 1;
      state.upgradeKills += 1;
    }
    return false;
  });
  if (finalBossDefeated) {
    finishGame();
    return;
  }
  if (state.totalKills !== beforeKills) {
    updateHud();
  }
  if (!state.bossActive && state.upgradeKills >= state.nextUpgrade) upgradeWeapon();

  state.packs = state.packs.filter((pack) => {
    pack.pulse += dt * 5;
    if (Math.abs(pack.x - player.x) < 42 && player.hp < 100) {
      player.hp = Math.min(100, player.hp + 10);
      state.message = "+10 HP";
      state.messageTimer = 900;
      addParticles(pack.x, pack.y - 12, "#49d18b", 14);
      updateHud();
      return false;
    }
    return true;
  });

  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 280 * dt;
    particle.life -= dt * 1000;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  if (player.pendingColdAttack && state.attackFlash <= 170) {
    player.pendingColdAttack = false;
    hitWithWeapon(weapons[state.weaponLevel]);
  }
  state.attackFlash = Math.max(0, state.attackFlash - dt * 1000);
  state.messageTimer = Math.max(0, state.messageTimer - dt * 1000);

  if (player.hp <= 0) {
    endGame();
  }
}

function endGame() {
  state.running = false;
  state.gameOver = true;
  state.paused = false;
  pauseOverlay.classList.add("hidden");
  stopButton.classList.add("hidden");
  finalStats.textContent = `You defeated ${state.totalKills} werewolves and reached ${weapons[state.weaponLevel].name}.`;
  gameOverOverlay.classList.remove("hidden");
}

function finishGame() {
  state.running = false;
  state.gameOver = false;
  state.paused = false;
  stopButton.classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  victoryStats.textContent = `You defeated ${state.totalKills} werewolves, destroyed OMEGA-9, and finished the game with the Moon Rifle.`;
  victoryOverlay.classList.remove("hidden");
}

function stopGame() {
  if (!state.running || state.gameOver || state.paused) return;
  state.paused = true;
  keys.clear();
  pauseOverlay.classList.remove("hidden");
}

function continueGame() {
  if (!state.running || state.gameOver || !state.paused) return;
  state.paused = false;
  pauseOverlay.classList.add("hidden");
}

function goHome() {
  state.running = false;
  state.gameOver = false;
  state.paused = false;
  keys.clear();
  state.wolves = [];
  state.packs = [];
  state.particles = [];
  state.projectiles = [];
  state.bossActive = false;
  state.player = null;
  pauseOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  victoryOverlay.classList.add("hidden");
  stopButton.classList.add("hidden");
  startOverlay.classList.remove("hidden");
  render();
}

function updateHud() {
  hpText.textContent = String(Math.round(state.player?.hp ?? 100));
  hpBar.style.width = `${state.player?.hp ?? 100}%`;
  weaponText.textContent = weapons[state.weaponLevel].name;
  const capped = state.weaponLevel >= weapons.length - 1;
  killsText.textContent = capped ? `${state.totalKills}` : `${state.upgradeKills} / ${state.nextUpgrade}`;
}

function drawBackground() {
  const w = state.width;
  const h = state.height;
  const ground = state.groundY;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#080b18");
  sky.addColorStop(0.48, "#151a2c");
  sky.addColorStop(1, "#0b0c10");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 97) % w;
    const y = 18 + ((i * 53) % Math.max(80, ground - 120));
    ctx.fillStyle = i % 7 === 0 ? "#f8f4d7" : "#c8d4ff";
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.restore();

  const moonX = w * 0.76;
  const moonY = h * 0.16;
  const moonR = Math.min(72, Math.max(42, w * 0.065));
  const glow = ctx.createRadialGradient(moonX, moonY, moonR * 0.2, moonX, moonY, moonR * 2.2);
  glow.addColorStop(0, "rgba(247, 241, 207, 0.45)");
  glow.addColorStop(1, "rgba(247, 241, 207, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f5efcf";
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(194, 186, 157, 0.24)";
  ctx.beginPath();
  ctx.arc(moonX - moonR * 0.25, moonY - moonR * 0.1, moonR * 0.18, 0, Math.PI * 2);
  ctx.arc(moonX + moonR * 0.22, moonY + moonR * 0.2, moonR * 0.13, 0, Math.PI * 2);
  ctx.fill();

  drawArea(state.area, w, h, ground);
}

function drawArea(area, w, h, ground) {
  if (area === "forest") {
    drawPines(0, ground - 16, w, 95, "#17261d");
    drawPines(31, ground - 2, w, 135, "#0c1710");
    ctx.fillStyle = "#211b16";
    ctx.fillRect(0, ground - 18, w, h - ground + 18);
    for (let x = 8; x < w; x += 68) {
      ctx.fillStyle = x % 3 === 0 ? "#34271d" : "#2a211a";
      ctx.beginPath();
      ctx.ellipse(x, ground + 20 + (x % 29), 28 + (x % 18), 8, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(78, 101, 93, 0.32)";
      ctx.beginPath();
      ctx.ellipse(x + 8, ground + 18 + (x % 29), 18, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#516044";
    for (let x = 22; x < w; x += 91) {
      ctx.fillRect(x, ground - 5, 4, 14);
      ctx.fillRect(x - 4, ground + 2, 12, 3);
    }
    return;
  }

  if (area === "desert") {
    ctx.fillStyle = "#4b3b32";
    ctx.beginPath();
    ctx.moveTo(0, ground - 40);
    ctx.quadraticCurveTo(w * 0.25, ground - 100, w * 0.5, ground - 35);
    ctx.quadraticCurveTo(w * 0.75, ground - 82, w, ground - 28);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#273729";
    for (let x = 55; x < w; x += 185) {
      ctx.fillRect(x, ground - 78, 10, 68);
      ctx.fillRect(x - 17, ground - 58, 20, 8);
      ctx.fillRect(x - 18, ground - 67, 8, 18);
      ctx.fillRect(x + 7, ground - 45, 19, 8);
      ctx.fillRect(x + 18, ground - 54, 8, 18);
      ctx.fillStyle = "#405242";
      ctx.fillRect(x + 2, ground - 73, 2, 55);
      ctx.fillStyle = "#273729";
    }
    const baseX = w * 0.58;
    ctx.fillStyle = "#31322f";
    ctx.fillRect(baseX, ground - 105, Math.min(280, w * 0.32), 92);
    ctx.fillStyle = "#191b1a";
    ctx.fillRect(baseX + 32, ground - 67, 46, 54);
    ctx.fillRect(baseX + 135, ground - 75, 55, 62);
    ctx.fillStyle = "#444640";
    ctx.beginPath();
    ctx.moveTo(baseX - 10, ground - 105);
    ctx.lineTo(baseX + 65, ground - 126);
    ctx.lineTo(baseX + 112, ground - 105);
    ctx.lineTo(baseX + 168, ground - 118);
    ctx.lineTo(baseX + 225, ground - 105);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#7f322b";
    ctx.fillRect(baseX + 92, ground - 75, 34, 8);
    ctx.fillStyle = "#a5a59a";
    ctx.font = "900 11px Inter, sans-serif";
    ctx.fillText("MIL", baseX + 98, ground - 78);
    return;
  }

  if (area === "city") {
    ctx.fillStyle = "#11151d";
    for (let x = 0; x < w; x += 82) {
      const buildingH = 90 + ((x * 7) % 115);
      ctx.beginPath();
      ctx.moveTo(x, ground);
      ctx.lineTo(x, ground - buildingH + 18);
      ctx.lineTo(x + 13, ground - buildingH + 4);
      ctx.lineTo(x + 27, ground - buildingH + 17);
      ctx.lineTo(x + 44, ground - buildingH);
      ctx.lineTo(x + 68, ground - buildingH + 12);
      ctx.lineTo(x + 68, ground);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(244, 192, 77, 0.35)";
      for (let y = ground - buildingH + 18; y < ground - 20; y += 24) {
        ctx.fillRect(x + 12, y, 8, 10);
        ctx.fillRect(x + 38, y, 8, 10);
      }
      ctx.fillStyle = "#080a0e";
      ctx.fillRect(x + 23, ground - buildingH + 42, 14, 18);
      ctx.fillStyle = "#11151d";
    }
    ctx.fillStyle = "#202228";
    ctx.fillRect(0, ground - 8, w, h - ground + 8);
    ctx.fillStyle = "#44464a";
    for (let x = 20; x < w; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, ground + 2);
      ctx.lineTo(x + 24, ground - 12);
      ctx.lineTo(x + 42, ground + 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, ground + 20);
    ctx.lineTo(w, ground + 20);
    ctx.stroke();
    return;
  }

  if (area === "highway") {
    ctx.fillStyle = "#1a1c22";
    ctx.fillRect(0, ground - 16, w, h - ground + 16);
    ctx.strokeStyle = "rgba(244, 192, 77, 0.5)";
    ctx.lineWidth = 4;
    ctx.setLineDash([38, 30]);
    ctx.beginPath();
    ctx.moveTo(0, ground + 48);
    ctx.lineTo(w, ground + 38);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#737a82";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, ground - 18);
    ctx.lineTo(w, ground - 18);
    ctx.stroke();
    for (let x = 30; x < w; x += 75) {
      ctx.fillStyle = "#737a82";
      ctx.fillRect(x, ground - 30, 5, 22);
    }
    ctx.fillStyle = "#25272c";
    ctx.fillRect(w * 0.72, ground - 58, 78, 34);
    ctx.fillStyle = "#15171a";
    ctx.beginPath();
    ctx.arc(w * 0.72 + 17, ground - 20, 10, 0, Math.PI * 2);
    ctx.arc(w * 0.72 + 62, ground - 20, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPines(offset, baseY, width, height, color) {
  ctx.fillStyle = color;
  for (let x = -40 + offset; x < width + 60; x += 48) {
    const variation = Math.abs((x * 17) % 95);
    const treeH = height * 0.65 + variation;
    const treeW = 22 + Math.abs((x * 11) % 25);
    ctx.beginPath();
    ctx.moveTo(x, baseY - treeH);
    ctx.lineTo(x - treeW, baseY);
    ctx.lineTo(x + treeW, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#32261d";
    ctx.fillRect(x - 5, baseY - 5, 10, 34);
    ctx.fillStyle = color;
  }
}

function drawPlayer() {
  const p = state.player;
  if (!p) return;
  const flicker = p.hurtTimer > 0 && Math.floor(p.hurtTimer / 45) % 2 === 0;
  ctx.save();
  ctx.globalAlpha = Math.max(0.15, 0.42 - (state.groundY - p.y) / 300);
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.ellipse(p.x, state.groundY + 4, 25, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.facing, 1);

  drawHunter(state.hunter, flicker);

  drawWeapon(weapons[state.weaponLevel]);
  ctx.restore();
}

function drawHunter(hunter, flicker) {
  const hurt = flicker ? "#ef524f" : null;
  if (hunter === "farmer") {
    ctx.fillStyle = hurt || "#6d4a2e";
    ctx.fillRect(-15, -66, 30, 44);
    ctx.fillStyle = "#315477";
    ctx.fillRect(-11, -55, 22, 30);
    ctx.fillStyle = "#d7b28a";
    ctx.beginPath();
    ctx.arc(0, -80, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b68a42";
    ctx.fillRect(-22, -96, 44, 6);
    ctx.fillRect(-14, -104, 28, 10);
    ctx.fillStyle = "#3b241b";
    ctx.fillRect(-8, -84, 3, 3);
    ctx.fillRect(5, -84, 3, 3);
    ctx.fillRect(-3, -78, 6, 4);
    ctx.fillRect(6, -74, 19, 4);
    ctx.fillStyle = "#f4a340";
    ctx.fillRect(23, -74, 4, 4);
    ctx.strokeStyle = "rgba(229, 232, 232, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(27, -78);
    ctx.bezierCurveTo(39, -89, 24, -95, 35, -105);
    ctx.moveTo(19, -80);
    ctx.bezierCurveTo(28, -92, 15, -99, 24, -110);
    ctx.stroke();
  } else if (hunter === "soldier") {
    ctx.fillStyle = hurt || "#536b45";
    ctx.fillRect(-16, -67, 32, 45);
    ctx.fillStyle = "#283c31";
    ctx.fillRect(-13, -59, 9, 12);
    ctx.fillRect(4, -43, 10, 13);
    ctx.fillStyle = "#b98e6b";
    ctx.beginPath();
    ctx.arc(0, -80, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#455641";
    ctx.beginPath();
    ctx.arc(0, -85, 17, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-18, -86, 36, 6);
    ctx.fillStyle = "#252e24";
    ctx.fillRect(-8, -84, 4, 3);
    ctx.fillRect(5, -84, 4, 3);
    ctx.fillRect(-2, -80, 4, 5);
    ctx.fillRect(-5, -73, 10, 2);
    ctx.fillStyle = "#778960";
    ctx.fillRect(-13, -49, 8, 5);
    ctx.fillRect(4, -37, 9, 5);
  } else if (hunter === "robot") {
    ctx.fillStyle = hurt || "#394b59";
    ctx.fillRect(-17, -68, 34, 47);
    ctx.fillStyle = "#657b89";
    ctx.fillRect(-11, -61, 22, 22);
    ctx.fillStyle = "#2b3741";
    ctx.fillRect(-14, -94, 28, 25);
    ctx.fillStyle = "#81d8ff";
    ctx.fillRect(-9, -85, 18, 4);
    ctx.fillRect(-4, -53, 8, 8);
    ctx.strokeStyle = "#9cb7c5";
    ctx.lineWidth = 2;
    ctx.strokeRect(-15, -66, 30, 43);
    ctx.fillStyle = "#81d8ff";
    ctx.fillRect(-16, -43, 4, 13);
    ctx.fillRect(12, -43, 4, 13);
  } else {
    ctx.fillStyle = "#171924";
    ctx.beginPath();
    ctx.ellipse(-11, -75, 8, 33, -0.12, 0, Math.PI * 2);
    ctx.ellipse(12, -74, 7, 30, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hurt || "#232936";
    ctx.beginPath();
    ctx.moveTo(-14, -62);
    ctx.quadraticCurveTo(0, -72, 14, -62);
    ctx.lineTo(12, -24);
    ctx.lineTo(-12, -24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#4d6580";
    ctx.fillRect(-8, -59, 16, 25);
    ctx.fillStyle = "#d4a681";
    ctx.beginPath();
    ctx.arc(0, -80, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#171924";
    ctx.beginPath();
    ctx.arc(-4, -84, 15, Math.PI * 0.75, Math.PI * 2.05);
    ctx.fill();
    ctx.fillStyle = "#202633";
    ctx.fillRect(-18, -43, 8, 22);
    ctx.fillStyle = "#38251f";
    ctx.fillRect(-8, -84, 3, 3);
    ctx.fillRect(5, -84, 3, 3);
    ctx.fillRect(-1, -80, 3, 5);
    ctx.fillRect(-4, -73, 9, 2);
    ctx.fillStyle = "#849db8";
    ctx.fillRect(-13, -62, 5, 24);
  }
  ctx.fillStyle = "#1a2234";
  ctx.fillRect(-12, -22, 10, 27);
  ctx.fillRect(4, -22, 10, 27);
  ctx.fillStyle = "#c4cad8";
  ctx.fillRect(12, -58, 16, 8);
}

function drawWeapon(weapon) {
  ctx.save();
  ctx.translate(24, -58);

  if (weapon.type === "cold") {
    const swingProgress = state.attackFlash > 0 ? 1 - state.attackFlash / 280 : 0;
    const weaponLength = Math.min(145, weapon.range - 35);
    if (weapon.name === "Silver Spear") {
      const thrust = state.attackFlash > 0 ? Math.sin(swingProgress * Math.PI) * 54 : 0;
      ctx.translate(thrust, 0);
    } else {
      const swingAngle = state.attackFlash > 0 ? -0.85 + Math.sin(swingProgress * Math.PI) * 1.7 : -0.12;
      ctx.rotate(swingAngle);
    }
    if (state.attackFlash > 0 && weapon.name !== "Silver Spear") {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = weapon.color;
      ctx.lineWidth = 16;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(weaponLength, -8);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = weapon.color;
  ctx.fillStyle = weapon.color;

  if (weapon.name === "Iron Knife") {
    ctx.fillStyle = "#5a3928";
    ctx.fillRect(-4, -5, 24, 10);
    ctx.fillStyle = "#d9dee8";
    ctx.beginPath();
    ctx.moveTo(19, -8);
    ctx.lineTo(88, -5);
    ctx.lineTo(105, 0);
    ctx.lineTo(88, 7);
    ctx.lineTo(19, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#b88a4e";
    ctx.fillRect(15, -12, 7, 24);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(25, -4);
    ctx.lineTo(91, -2);
    ctx.stroke();
    ctx.fillStyle = "#2b1b13";
    ctx.fillRect(1, -3, 4, 6);
    ctx.fillRect(9, -3, 4, 6);
  } else if (weapon.name === "Hunter Axe") {
    ctx.strokeStyle = "#775036";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(112, -7);
    ctx.stroke();
    ctx.fillStyle = "#c6a162";
    ctx.beginPath();
    ctx.moveTo(82, -34);
    ctx.lineTo(119, -28);
    ctx.lineTo(126, -6);
    ctx.lineTo(92, 10);
    ctx.lineTo(98, -7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ece7dd";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(88, -29);
    ctx.lineTo(117, -24);
    ctx.stroke();
    ctx.strokeStyle = "#3e271b";
    ctx.beginPath();
    ctx.moveTo(15, -1);
    ctx.lineTo(65, -5);
    ctx.stroke();
  } else if (weapon.name === "Silver Spear") {
    ctx.strokeStyle = "#79533b";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(128, -7);
    ctx.stroke();
    ctx.fillStyle = "#dce9ff";
    ctx.beginPath();
    ctx.moveTo(122, -20);
    ctx.lineTo(153, -8);
    ctx.lineTo(123, 7);
    ctx.lineTo(128, -7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(128, -10);
    ctx.lineTo(146, -8);
    ctx.stroke();
    ctx.fillStyle = "#b88a4e";
    ctx.fillRect(105, -12, 8, 10);
  } else if (weapon.name === "Crossbow") {
    ctx.strokeStyle = "#a66a42";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(64, 0);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(48, 0, 29, -1.35, 1.35);
    ctx.stroke();
    ctx.strokeStyle = "#d9dee8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(54, -28);
    ctx.lineTo(54, 28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(82, 0);
    ctx.stroke();
    ctx.fillStyle = "#775036";
    ctx.fillRect(20, 3, 12, 20);
    ctx.fillStyle = "#dce9ff";
    ctx.beginPath();
    ctx.moveTo(48, -3);
    ctx.lineTo(81, 0);
    ctx.lineTo(48, 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#3e271b";
    ctx.lineWidth = 2;
    ctx.strokeRect(4, -4, 52, 8);
  } else if (weapon.name === "Revolver") {
    ctx.fillStyle = "#b8bec9";
    ctx.fillRect(0, -9, 58, 15);
    ctx.beginPath();
    ctx.arc(19, 6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5a3928";
    ctx.beginPath();
    ctx.moveTo(8, 9);
    ctx.lineTo(28, 9);
    ctx.lineTo(22, 31);
    ctx.lineTo(8, 27);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#555a63";
    ctx.beginPath();
    ctx.arc(20, 1, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#17191d";
    ctx.beginPath();
    ctx.arc(20, 1, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(55, -5, 7, 7);
    ctx.strokeStyle = "#17191d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(31, 12, 7, 0.2, 2.5);
    ctx.stroke();
  } else if (weapon.name === "Shotgun") {
    ctx.fillStyle = "#6c432d";
    ctx.fillRect(-4, -7, 38, 15);
    ctx.fillStyle = "#555a63";
    ctx.fillRect(30, -11, 66, 7);
    ctx.fillRect(30, 1, 66, 7);
    ctx.fillStyle = "#9a693f";
    ctx.fillRect(42, 9, 25, 8);
    ctx.fillStyle = "#17191d";
    ctx.fillRect(94, -10, 7, 6);
    ctx.fillRect(94, 2, 7, 6);
    ctx.strokeStyle = "#c69463";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, -3);
    ctx.lineTo(29, -3);
    ctx.stroke();
  } else if (weapon.name === "Moon Rifle") {
    ctx.fillStyle = "#343943";
    ctx.fillRect(-4, -9, 92, 16);
    ctx.fillStyle = "#81d8ff";
    ctx.fillRect(42, -13, 64, 7);
    ctx.fillRect(20, 7, 42, 8);
    ctx.beginPath();
    ctx.arc(35, -15, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#20232a";
    ctx.fillRect(8, 7, 14, 24);
    ctx.fillStyle = "#11151a";
    ctx.fillRect(102, -12, 9, 6);
    ctx.strokeStyle = "#a6edff";
    ctx.lineWidth = 2;
    ctx.strokeRect(45, -12, 58, 6);
    ctx.fillStyle = "#b9edff";
    ctx.beginPath();
    ctx.arc(35, -15, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (weapon.type === "warm" && weapon.name !== "Crossbow" && state.attackFlash > 0) {
    const muzzleX = weapon.name === "Revolver" ? 62 : weapon.name === "Shotgun" ? 101 : 110;
    ctx.fillStyle = "rgba(255, 209, 102, 0.9)";
    ctx.beginPath();
    ctx.moveTo(muzzleX, 0);
    ctx.lineTo(muzzleX + 28, -12);
    ctx.lineTo(muzzleX + 20, 1);
    ctx.lineTo(muzzleX + 30, 13);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawWolf(wolf) {
  const bob = Math.sin(wolf.step) * 3;
  if (wolf.boss) {
    ctx.save();
    ctx.fillStyle = wolf.accentColor || "#f4c04d";
    ctx.font = `900 ${wolf.finalBoss ? 18 : 14}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
    ctx.shadowBlur = 8;
    ctx.fillText(wolf.name, wolf.x, wolf.y - wolf.size - 56);
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y + 5, wolf.size * 0.48, wolf.boss ? 11 : 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(wolf.x, wolf.y + bob);
  ctx.scale(wolf.facing, 1);

  if (wolf.boss) drawBossCreature(wolf);
  else drawRegularWolf(wolf);

  const barW = wolf.boss ? Math.min(150, wolf.size * 1.25) : 52;
  const barY = wolf.boss ? -wolf.size - 48 : -158;
  ctx.scale(-1, 1);
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.fillRect(-barW / 2, barY, barW, wolf.boss ? 9 : 6);
  ctx.fillStyle = wolf.accentColor || "#ef524f";
  ctx.fillRect(-barW / 2, barY, barW * Math.max(0, wolf.hp / wolf.maxHp), wolf.boss ? 9 : 6);
  ctx.strokeStyle = "rgba(255,255,255,0.42)";
  ctx.lineWidth = 1;
  ctx.strokeRect(-barW / 2, barY, barW, wolf.boss ? 9 : 6);
  ctx.restore();
}

function drawRegularWolf(wolf) {
  const stride = Math.sin(wolf.step) * 9;
  const clawReach = Math.sin(wolf.step * 0.5) * 2;

  ctx.strokeStyle = "#292630";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-7, -31);
  ctx.lineTo(-12 + stride, -3);
  ctx.moveTo(8, -31);
  ctx.lineTo(13 - stride, -3);
  ctx.stroke();
  ctx.fillStyle = "#d6d2cf";
  ctx.fillRect(-19 + stride, -5, 15, 4);
  ctx.fillRect(6 - stride, -5, 15, 4);

  ctx.fillStyle = "#34313b";
  ctx.beginPath();
  ctx.moveTo(-wolf.size * 0.3, -34);
  ctx.lineTo(-wolf.size * 0.38, -70);
  ctx.lineTo(-wolf.size * 0.16, -91);
  ctx.lineTo(wolf.size * 0.16, -91);
  ctx.lineTo(wolf.size * 0.34, -67);
  ctx.lineTo(wolf.size * 0.28, -34);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#34313b";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-wolf.size * 0.25, -70);
  ctx.lineTo(wolf.size * 0.3 + clawReach, -60);
  ctx.moveTo(wolf.size * 0.24, -70);
  ctx.lineTo(wolf.size * 0.58 + clawReach, -51);
  ctx.stroke();
  ctx.fillStyle = "#d6d2cf";
  ctx.beginPath();
  ctx.moveTo(wolf.size * 0.3 + clawReach, -65);
  ctx.lineTo(wolf.size * 0.48 + clawReach, -61);
  ctx.lineTo(wolf.size * 0.32 + clawReach, -56);
  ctx.moveTo(wolf.size * 0.58 + clawReach, -56);
  ctx.lineTo(wolf.size * 0.77 + clawReach, -52);
  ctx.lineTo(wolf.size * 0.59 + clawReach, -47);
  ctx.fill();

  ctx.fillStyle = "#4a4652";
  ctx.beginPath();
  ctx.arc(wolf.size * 0.12, -101, wolf.size * 0.29, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#292630";
  ctx.beginPath();
  ctx.moveTo(-wolf.size * 0.08, -118);
  ctx.lineTo(wolf.size * 0.03, -139);
  ctx.lineTo(wolf.size * 0.14, -116);
  ctx.lineTo(wolf.size * 0.25, -138);
  ctx.lineTo(wolf.size * 0.35, -112);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = wolf.alerted ? "#ef524f" : "#f4c04d";
  ctx.fillRect(wolf.size * 0.18, -105, 5, 5);
  ctx.fillStyle = "#18151c";
  ctx.beginPath();
  ctx.ellipse(wolf.size * 0.38, -94, wolf.size * 0.2, wolf.size * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#eee4d6";
  ctx.beginPath();
  ctx.moveTo(wolf.size * 0.32, -89);
  ctx.lineTo(wolf.size * 0.4, -76);
  ctx.lineTo(wolf.size * 0.44, -90);
  ctx.closePath();
  ctx.fill();
}

function drawBossCreature(wolf) {
  const s = wolf.size;
  ctx.fillStyle = wolf.bodyColor;
  ctx.strokeStyle = wolf.accentColor;
  ctx.lineJoin = "round";

  if (wolf.creature === "snake") {
    ctx.strokeStyle = wolf.bodyColor;
    ctx.lineWidth = s * 0.27;
    ctx.beginPath();
    ctx.arc(-s * 0.06, -24, s * 0.34, 0, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-s * 0.12, -46, s * 0.25, 0, Math.PI * 1.75);
    ctx.stroke();
    ctx.fillStyle = wolf.headColor;
    ctx.beginPath();
    ctx.moveTo(0, -78);
    ctx.lineTo(s * 0.55, -68);
    ctx.lineTo(s * 0.6, -44);
    ctx.lineTo(0, -50);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = wolf.accentColor;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(-s * 0.12 + i * s * 0.06, -47 + i * 3, s * 0.12, 0.4, 2.1);
      ctx.stroke();
    }
    ctx.fillStyle = "#ef524f";
    ctx.fillRect(s * 0.34, -63, 6, 4);
    ctx.strokeStyle = wolf.accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 0.58, -53);
    ctx.lineTo(s * 0.82, -49);
    ctx.moveTo(s * 0.74, -50);
    ctx.lineTo(s * 0.84, -58);
    ctx.moveTo(s * 0.74, -50);
    ctx.lineTo(s * 0.84, -42);
    ctx.stroke();
    return;
  }

  if (wolf.creature === "machineWolf") {
    ctx.fillStyle = wolf.bodyColor;
    ctx.fillRect(-s * 0.48, -70, s * 0.78, 52);
    ctx.fillStyle = wolf.headColor;
    ctx.beginPath();
    ctx.moveTo(s * 0.15, -80);
    ctx.lineTo(s * 0.55, -70);
    ctx.lineTo(s * 0.7, -48);
    ctx.lineTo(s * 0.2, -37);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = wolf.accentColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(-s * 0.4, -63, s * 0.26, s * 0.24);
    ctx.beginPath();
    ctx.moveTo(-s * 0.38, -44);
    ctx.lineTo(s * 0.24, -44);
    ctx.moveTo(-s * 0.18, -70);
    ctx.lineTo(-s * 0.05, -17);
    ctx.stroke();
    ctx.fillStyle = wolf.accentColor;
    ctx.fillRect(s * 0.4, -62, 12, 7);
    ctx.fillRect(s * 0.56, -50, 18, 4);
    ctx.fillRect(-s * 0.38, -18, 17, 29);
    ctx.fillRect(s * 0.08, -18, 17, 29);
    ctx.beginPath();
    ctx.moveTo(-s * 0.46, -54);
    ctx.lineTo(-s * 0.7, -72);
    ctx.lineTo(-s * 0.5, -37);
    ctx.closePath();
    ctx.fill();
    return;
  }

  ctx.fillStyle = wolf.bodyColor;
  ctx.beginPath();
  ctx.ellipse(-8, -40, s * 0.5, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = wolf.headColor;
  ctx.beginPath();
  ctx.arc(s * 0.3, -55, s * 0.28, 0, Math.PI * 2);
  ctx.fill();

  if (wolf.creature === "mouse") {
    ctx.beginPath();
    ctx.arc(s * 0.16, -77, s * 0.17, 0, Math.PI * 2);
    ctx.arc(s * 0.39, -79, s * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = wolf.bodyColor;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(-s * 0.42, -40, s * 0.5, 2.8, 5.7);
    ctx.stroke();
    ctx.strokeStyle = "#d8c8b6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s * 0.48, -56);
    ctx.lineTo(s * 0.76, -65);
    ctx.moveTo(s * 0.48, -52);
    ctx.lineTo(s * 0.77, -52);
    ctx.moveTo(s * 0.48, -48);
    ctx.lineTo(s * 0.73, -39);
    ctx.stroke();
  } else if (wolf.creature === "cattle") {
    ctx.strokeStyle = wolf.accentColor;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(s * 0.2, -76);
    ctx.quadraticCurveTo(-s * 0.06, -112, -s * 0.3, -88);
    ctx.moveTo(s * 0.43, -76);
    ctx.quadraticCurveTo(s * 0.68, -112, s * 0.82, -84);
    ctx.stroke();
    ctx.fillStyle = "#1b120e";
    ctx.fillRect(s * 0.43, -50, 5, 5);
    ctx.fillRect(s * 0.55, -50, 5, 5);
  } else if (wolf.creature === "pig") {
    ctx.fillStyle = "#b97a89";
    ctx.beginPath();
    ctx.ellipse(s * 0.53, -50, s * 0.19, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4b2530";
    ctx.fillRect(s * 0.49, -51, 4, 4);
    ctx.fillRect(s * 0.57, -51, 4, 4);
    ctx.fillStyle = wolf.accentColor;
    ctx.beginPath();
    ctx.moveTo(s * 0.43, -40);
    ctx.lineTo(s * 0.63, -23);
    ctx.lineTo(s * 0.5, -47);
    ctx.moveTo(s * 0.28, -41);
    ctx.lineTo(s * 0.39, -19);
    ctx.lineTo(s * 0.36, -47);
    ctx.fill();
  } else if (wolf.creature === "rhino") {
    ctx.fillStyle = wolf.accentColor;
    ctx.beginPath();
    ctx.moveTo(s * 0.52, -67);
    ctx.lineTo(s * 0.9, -87);
    ctx.lineTo(s * 0.6, -49);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#2d3740";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-s * 0.18, -47, s * 0.2, -0.7, 0.9);
    ctx.arc(s * 0.05, -48, s * 0.18, -0.7, 0.9);
    ctx.stroke();
  }

  ctx.fillStyle = wolf.accentColor;
  ctx.fillRect(s * 0.38, -61, 7, 7);
  ctx.fillStyle = "#f5eee7";
  ctx.beginPath();
  ctx.moveTo(s * 0.44, -48);
  ctx.lineTo(s * 0.55, -36);
  ctx.lineTo(s * 0.58, -49);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1b1720";
  ctx.fillRect(-s * 0.35, -20, 15, 29);
  ctx.fillRect(s * 0.1, -20, 15, 29);
}

function drawProjectiles() {
  for (const projectile of state.projectiles) {
    ctx.save();
    ctx.translate(projectile.x, projectile.y);
    ctx.scale(projectile.facing, 1);
    ctx.strokeStyle = "#dce9ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(18, 0);
    ctx.stroke();
    ctx.fillStyle = "#dce9ff";
    ctx.beginPath();
    ctx.moveTo(18, -5);
    ctx.lineTo(30, 0);
    ctx.lineTo(18, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ef524f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-28, -6);
    ctx.moveTo(-20, 0);
    ctx.lineTo(-28, 6);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPack(pack) {
  const lift = Math.sin(pack.pulse) * 3;
  ctx.save();
  ctx.translate(pack.x, pack.y + lift);
  ctx.fillStyle = "#f5f7fb";
  ctx.fillRect(-12, -18, 24, 24);
  ctx.fillStyle = "#ef524f";
  ctx.fillRect(-4, -16, 8, 20);
  ctx.fillRect(-10, -10, 20, 8);
  ctx.restore();
}

function drawParticles() {
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function drawText() {
  if (state.messageTimer <= 0) return;
  ctx.save();
  ctx.font = "800 22px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#f5f7fb";
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 12;
  ctx.fillText(state.message, state.width / 2, state.height * 0.23);
  ctx.restore();
}

function drawControlsHint() {
  if (state.width < 680 || !state.running) return;
  ctx.save();
  ctx.font = "700 13px Inter, system-ui, sans-serif";
  ctx.fillStyle = "rgba(245, 247, 251, 0.72)";
  ctx.textAlign = "center";
  ctx.fillText("Move: A/D or Arrow Keys    Attack: J    Jump: Space", state.width / 2, state.height - 24);
  ctx.restore();
}

function render() {
  drawBackground();
  for (const pack of state.packs) drawPack(pack);
  drawPlayer();
  for (const wolf of state.wolves) drawWolf(wolf);
  drawProjectiles();
  drawParticles();
  drawText();
  drawControlsHint();
}

function loop(time) {
  const dt = Math.min(0.033, (time - state.lastTime) / 1000 || 0);
  state.lastTime = time;
  update(dt, time);
  render();
  requestAnimationFrame(loop);
}

function bindChoices(container, attribute, stateKey) {
  container.addEventListener("click", (event) => {
    const choice = event.target.closest(`[${attribute}]`);
    if (!choice) return;
    state[stateKey] = choice.getAttribute(attribute);
    for (const button of container.querySelectorAll(".choice")) {
      button.classList.toggle("selected", button === choice);
    }
    render();
  });
}

window.addEventListener("keydown", (event) => {
  keys.add(event.key);
  if (event.key === "j" || event.key === "J") {
    event.preventDefault();
    attack(performance.now());
  }
  if (event.code === "Space" || event.key === " ") {
    event.preventDefault();
    if (!event.repeat) jump();
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key);
});

bindChoices(hunterChoices, "data-hunter", "hunter");
bindChoices(areaChoices, "data-area", "area");
startButton.addEventListener("click", resetGame);
restartButton.addEventListener("click", resetGame);
pauseRestartButton.addEventListener("click", resetGame);
victoryRestartButton.addEventListener("click", resetGame);
stopButton.addEventListener("click", stopGame);
continueButton.addEventListener("click", continueGame);
homeButton.addEventListener("click", goHome);
window.addEventListener("resize", resize);

resize();
render();
requestAnimationFrame(loop);
