/* ai.js — Тактика защитников, создание эпизодов и поведение ИИ.
 * Загружать после предыдущего файла в порядке, указанном в index.html.
 */

/* =========================================================================
   ПРОФИЛИ И ВЫБОР ТАКТИКИ ЗАЩИТНИКОВ + СБРОС ЭПИЗОДА
   ========================================================================= */
function createDefenderProfile() {
  const shuffled = [...DEF_ACTIONS];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  const primary = shuffled[0];
  const secondary = shuffled[1];
  const weights = {};
  for (const act of DEF_ACTIONS) {
    if (act === primary) weights[act] = 3.5 + Math.random() * 2.0;
    else if (act === secondary) weights[act] = 1.5 + Math.random() * 1.3;
    else weights[act] = 0.25 + Math.random() * 0.6;
  }

  let discipline = 0.25 + Math.random() * 0.52;
  if (primary === 'jockey' || primary === 'box_cover') discipline = clamp(discipline + 0.16, 0.25, 0.88);
  if (primary === 'press' || primary === 'cutoff') discipline = clamp(discipline - 0.06, 0.20, 0.84);

  return {
    weights,
    primary,
    secondary,
    discipline,
    // Короткий выпад телом происходит ЗНАЧИТЕЛЬНО чаще редкого длинного подката!
    pokeRate: 0.60 + Math.random() * 0.28,
    tackleRate: 0.07 + Math.random() * 0.15,
    pressDist: 38 + Math.random() * 8,
    jockeyDist: 62 + Math.random() * 18,
    funnelOffset: (Math.random() * 2 - 1) * 24,
    boxDepth: 84 + Math.random() * 34
  };
}

function pickDefenderAction(def, isUrgent = false) {
  const p = game.player;
  const b = game.ball;
  const others = game.defenders.filter((o) => o !== def);
  const distToBall = hypot(b.x - def.x, b.y - def.y);

  const onFlank = b.x < 145 || b.x > 355;
  const teammatePressingBall = others.some(
    (o) => o.tackleState !== 'recover' && (hypot(b.x - o.x, b.y - o.y) < 85 || (o.aiMode === 'press' && hypot(b.x - o.x, b.y - o.y) < 125))
  );
  const hasValidShadowMate = others.some((o) => o.tackleState !== 'recover');
  const defBeaten = b.y < def.y - 15;
  const teammateAhead = others.some((o) => o.tackleState !== 'recover' && o.y < b.y + 12);
  const inDeepZone = b.y < 215 || def.y < GOAL_Y + 95;

  const mult = {
    press: 1.0,
    jockey: 1.0,
    cutoff: 1.0,
    box_cover: 1.0,
    shadow: hasValidShadowMate ? 1.0 : 0.0,
    block_shot: 1.0
  };

  if (onFlank && teammatePressingBall && distToBall >= 75) {
    mult.box_cover *= 2.4;
    mult.shadow *= 2.4;
    mult.press *= 0.45;
  }

  if (b.y > 320) {
    mult.box_cover *= 1.8;
    mult.jockey *= 1.4;
  } else if (inDeepZone) {
    mult.jockey *= 0.15;
    mult.box_cover *= 0.15;
    mult.press *= 1.65;
    mult.cutoff *= 1.45;
    mult.block_shot *= 1.55;
  }

  if (p.charging) {
    mult.block_shot *= 2.6;
    mult.press *= 1.8;
    mult.jockey *= 0.4;
  }

  if ((b.pushedTimer > 0 || b.knockOn) && distToBall < 170) {
    mult.press *= 2.2;
    mult.cutoff *= 1.75;
    mult.jockey *= 0.3;
  }

  if (defBeaten) {
    mult.jockey *= 0.12;
    mult.block_shot *= 0.25;
    if (!teammateAhead) {
      mult.press *= 2.2;
      mult.box_cover *= 1.8;
    } else {
      mult.box_cover *= 2.0;
      mult.shadow *= 1.5;
      mult.press *= 1.3;
    }
  }

  if (!isUrgent && def.aiMode && mult[def.aiMode] > 0.3) {
    mult[def.aiMode] *= 1.9;
  }

  let total = 0;
  const eff = {};
  for (const act of DEF_ACTIONS) {
    eff[act] = def.weights[act] * mult[act];
    total += eff[act];
  }

  let chosen = def.primary;
  if (total > 0) {
    let roll = Math.random() * total;
    for (const act of DEF_ACTIONS) {
      roll -= eff[act];
      if (roll <= 0) {
        chosen = act;
        break;
      }
    }
  }

  const prevMode = def.aiMode;
  def.aiMode = chosen;

  if (chosen === 'cutoff' && prevMode !== 'cutoff') {
    if (Math.abs(p.vx) > 28) {
      def.anticipateSide = Math.random() < 0.68 ? Math.sign(p.vx) : -Math.sign(p.vx);
    } else {
      def.anticipateSide = Math.random() < 0.5 ? -1 : 1;
    }
    if (b.x < PITCH_LEFT + 70) def.anticipateSide = 1;
    if (b.x > PITCH_RIGHT - 70) def.anticipateSide = -1;
  }

  def.decisionBallX = b.x;
  def.decisionBallY = b.y;
  const pSpd = hypot(p.vx, p.vy);
  def.decisionMoveAngle = pSpd > 18 ? Math.atan2(p.vy, p.vx) : null;
  def.wasBeaten = defBeaten;
  def.aiTimer = 1.35 + Math.random() * 0.7;
}

function spawnParticles(x, y, color, count = 12, speed = 150) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (0.3 + Math.random() * 0.7) * speed;
    game.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 0.35 + Math.random() * 0.3,
      maxLife: 0.65,
      size: 2.5 + Math.random() * 3,
      color
    });
  }
}

function spawnShockwave(x, y, color = '#fde047', maxR = 34, duration = 0.22) {
  game.shockwaves.push({ x, y, color, maxR, life: duration, maxLife: duration });
}

function triggerCameraShake(intensity) {
  game.cameraShake = Math.max(game.cameraShake, intensity);
}

function setupEpisode() {
  const p = game.player;
  const b = game.ball;
  const gk = game.gk;

  let sc;
  if (game.mode === 'practice') {
    sc = { name: 'Тренировка с вратарём', player: { x: WORLD_W / 2, y: 495 }, defenders: [] };
  } else if (game.mode === 'duel') {
    sc = DUEL_SCENARIOS[Math.floor(Math.random() * DUEL_SCENARIOS.length)];
  } else if (game.mode === 'crowd') {
    sc = CROWD_SCENARIOS[Math.floor(Math.random() * CROWD_SCENARIOS.length)];
  } else {
    sc = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
  }

  game.scenarioName = sc.name;
  scenarioBadge.textContent = sc.name;
  game.ballTrail = [];
  game.shockwaves = [];
  game.goalMarker = null;
  game.netImpactStrength = 0;
  game.hitstopTimer = 0;
  game.cameraShake = 0;
  game.pauseOutcome = '';

  p.x = sc.player.x;
  p.y = sc.player.y;
  p.vx = 0;
  p.vy = 0;
  p.r = PLAYER_BODY_R;
  p.facingAngle = -Math.PI / 2;
  p.aimAngle = -Math.PI / 2;
  p.charging = false;
  p.chargeTime = 0;
  p.kickSwingTimer = 0;
  p.strideCycle = 0;
  p.lockedVx = 0;
  p.lockedVy = 0;
  p.dashTimer = 0;
  p.dashCooldown = 0;

  p.stridePhase = 0;
  p.strideDirX = 0;
  p.strideDirY = -1;
  p.strideHasDir = false;
  p.activeLeashMax = BALL_TIGHT_DIST;
  p.shoulderSlipTimer = 0;
  p.shieldAlpha = 0;

  b.attached = true;
  b.isShot = false;
  b.shotPowerFrac = 0;
  b.shotStartX = p.x;
  b.shotStartY = p.y;
  b.shotPeakZ = 0;
  b.parried = false;
  b.overBar = false;
  b.inGoalNet = false;
  b.netHitDone = false;
  b.goalNote = '';
  b.knockOn = false;
  b.knockOnTimer = 0;
  b.knockOnWallBounced = false;
  b.orbitX = 0;
  b.orbitY = 0;
  b.x = p.x;
  b.y = p.y;
  b.z = 0;
  b.vx = 0;
  b.vy = 0;
  b.vz = 0;
  b.pushedTimer = 0;

  gk.x = WORLD_W / 2;
  gk.y = GOAL_Y + 16;
  gk.z = 0;
  gk.vx = 0;
  gk.vy = 0;
  gk.vz = 0;
  gk.facingAngle = Math.PI / 2;
  gk.pose = 'idle';
  gk.poseTimer = 0;
  gk.poseDuration = 0.42;
  gk.diveDir = 0;
  gk.bodyTilt = 0;
  gk.targetX = WORLD_W / 2;
  gk.targetZ = 22;
  gk.reactTimer = 0;
  gk.shotEvaluated = false;
  gk.smotherCooldown = 0;
  gk.biasFarSide = (Math.random() - 0.5) * 9;
  buildGoalkeeperAnatomy(gk);

  game.defenders = sc.defenders.map((d) => {
    const profile = createDefenderProfile();
    const defObj = {
      x: d.x,
      y: d.y,
      vx: 0,
      vy: 0,
      r: DEF_BODY_R,
      role: d.role,
      homeX: d.x,
      homeY: d.y,
      smoothTx: d.x,
      smoothTy: d.y,
      facingAngle: Math.atan2(p.y - d.y, p.x - d.x),
      strideCycle: Math.random() * Math.PI * 2,
      weights: profile.weights,
      primary: profile.primary,
      secondary: profile.secondary,
      discipline: profile.discipline,
      tackleRate: profile.tackleRate,
      pokeRate: profile.pokeRate,
      pressDist: profile.pressDist,
      jockeyDist: profile.jockeyDist,
      funnelOffset: profile.funnelOffset,
      boxDepth: profile.boxDepth,
      aiMode: null,
      aiTimer: 1.4,
      decisionBallX: p.x,
      decisionBallY: p.y,
      decisionMoveAngle: null,
      wasBeaten: false,
      stallTimer: 0,
      stallThreshold: 1.1 + Math.random() * 0.55,
      stallChecked: false,
      frontalCommitTimer: 0,
      frontalCooldown: 0.4 + Math.random() * 0.5,
      anticipateSide: Math.random() < 0.5 ? -1 : 1,
      holdCenterTimer: 0,
      feintCheckCooldown: 0,
      seenLatSign: 0,
      offBalanceTimer: 0,
      offBalanceCooldown: 0,
      offBalanceVx: 0,
      pivotTimer: 0,
      pivotCooldown: 0,
      reactedCharge: false,
      reactedPush: false,
      deflectCooldown: 0,
      screenChecked: false,
      lungeFootSide: 1,
      tackleState: 'idle',
      tackleTimer: 0,
      tackleCooldown: 0.28 + Math.random() * 0.35,
      tackleDirX: 0,
      tackleDirY: 1,
      tackleStartX: d.x,
      tackleStartY: d.y,
      rig: null
    };
    updateDefenderHumanoid(defObj, 0.016);
    return defObj;
  });

  updatePlayerHumanoid(p, b, 0.016);

  for (const def of game.defenders) {
    pickDefenderAction(def, true);
  }

  eventBanner.classList.add('hidden');
  eventBanner.classList.remove('banner-pop');
}

function updateModeToggleLabel() {
  if (game.mode === 'rush') modeToggleBtn.textContent = '⏱️ 30 сек ▾';
  else if (game.mode === 'crowd') modeToggleBtn.textContent = '🕸️ Окруж. ▾';
  else if (game.mode === 'duel') modeToggleBtn.textContent = '🛡️ 1 защ. ▾';
  else modeToggleBtn.textContent = '🧤 Врат. ▾';
}

function startMatch(mode = 'rush') {
  ensureAudio();
  game.mode = mode;
  game.state = 'playing';
  game.timeLeft = INITIAL_TIME;
  game.goals = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.pauseTimer = 0;
  game.hitstopTimer = 0;
  game.particles = [];
  game.ballTrail = [];

  startOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');

  updateModeToggleLabel();
  setupEpisode();
  updateHUD();
}

function showBanner(title, sub, borderColor, titleColor) {
  eventTitle.textContent = title;
  eventSub.textContent = sub;
  eventBannerBox.style.borderColor = borderColor;
  eventTitle.style.color = titleColor;
  eventBanner.classList.remove('hidden');
  eventBanner.classList.remove('banner-pop');
  void eventBanner.offsetWidth;
  eventBanner.classList.add('banner-pop');
}

function endEpisode(type, title, sub, borderColor, titleColor) {
  if (game.state !== 'playing') return;
  // Принудительный сброс хитстопа, чтобы пауза после отбора/удара НИКОГДА не стопорилась!
  game.hitstopTimer = 0;
  game.state = 'pause';
  game.pauseOutcome = type;
  game.pauseTimer = type === 'goal' ? 1.28 : 0.85;
  game.player.charging = false;
  game.player.chargeTime = 0;
  showBanner(title, sub, borderColor, titleColor);
  updateHUD();
}

function updateHUD() {
  if (game.mode !== 'rush') {
    timerDisplay.textContent = '∞';
    timerDisplay.classList.remove('pulse-low');
  } else {
    timerDisplay.textContent = Math.max(0, game.timeLeft).toFixed(1);
    timerDisplay.classList.toggle('pulse-low', game.timeLeft <= 5 && game.state === 'playing');
  }
  goalsDisplay.textContent = String(game.goals);
  streakDisplay.textContent = String(game.streak);
  recordHint.textContent = `Рекорд: ${game.record} голов`;
}
/* === КОНЕЦ ЧАСТИ 1 ИЗ 3 === */

/* === ЧАСТЬ 2 ИЗ 3 (вставить сразу после Части 1) === */

