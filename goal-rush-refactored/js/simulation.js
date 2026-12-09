/* simulation.js — Обновление физики, игровой процесс и таймеры.
 * Загружать после предыдущего файла в порядке, указанном в index.html.
 */

/* =========================================================================
   ФИЗИКА И ИГРОВОЙ ЦИКЛ (UPDATE)
   ========================================================================= */
function updateGame(dt) {
  if (game.cameraShake > 0) {
    game.cameraShake = Math.max(0, game.cameraShake - dt * 22);
    const ang = Math.random() * Math.PI * 2;
    game.cameraShakeX = Math.cos(ang) * game.cameraShake;
    game.cameraShakeY = Math.sin(ang) * game.cameraShake;
  } else {
    game.cameraShakeX = 0;
    game.cameraShakeY = 0;
  }

  // Хитстоп работает ТОЛЬКО во время активного розыгрыша и никогда не блокирует паузу перехода!
  if (game.hitstopTimer > 0) {
    game.hitstopTimer = Math.max(0, game.hitstopTimer - dt);
    if (game.state === 'playing') return;
  }

  for (let i = game.particles.length - 1; i >= 0; i--) {
    const pt = game.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.08, dt);
    pt.vy *= Math.pow(0.08, dt);
    pt.life -= dt;
    if (pt.life <= 0) game.particles.splice(i, 1);
  }

  for (let i = game.shockwaves.length - 1; i >= 0; i--) {
    const sw = game.shockwaves[i];
    sw.life -= dt;
    if (sw.life <= 0) game.shockwaves.splice(i, 1);
  }

  for (let i = game.ballTrail.length - 1; i >= 0; i--) {
    const tr = game.ballTrail[i];
    tr.life -= dt;
    if (tr.life <= 0) game.ballTrail.splice(i, 1);
  }

  if (game.goalMarker) {
    game.goalMarker.timer = Math.max(0, game.goalMarker.timer - dt);
  }

  if (game.netShake > 0) {
    game.netShake = Math.max(0, game.netShake - dt * 2.4);
  }
  if (game.netImpactStrength > 0) {
    game.netImpactStrength = Math.max(0, game.netImpactStrength - dt * 2.1);
  }

  if (controlsModalOpen) return;

  // СОСТОЯНИЕ ПАУЗЫ ПОСЛЕ СОБЫТИЯ (ГОЛ / СЕЙВ / ОТБОР / ПРОМАХ) — 100% БЕЗ ЗАВИСАНИЙ
  if (game.state === 'pause') {
    const p = game.player;
    const b = game.ball;
    const gk = game.gk;

    if (b.inGoalNet) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const backNetY = GOAL_Y - GOAL_DEPTH + b.r + 1.5;
      if (b.y <= backNetY) {
        b.y = backNetY;
        if (!b.netHitDone) {
          b.netHitDone = true;
          game.netImpactX = b.x;
          game.netImpactY = GOAL_Y - GOAL_DEPTH;
          game.netImpactZ = clamp(b.z, 2, CROSSBAR_Z);
          game.netImpactStrength = 1.0;
          game.netShake = 1.0;
          playSound('net');
          triggerCameraShake(2.8);
          spawnParticles(b.x, b.y - b.z, '#ffffff', 10, 95);
        }
        b.vy = Math.abs(b.vy) * 0.28 + 18;
        b.vx *= 0.45;
        b.vz *= 0.4;
      }

      if (b.x < GOAL_LEFT + b.r + 2) {
        b.x = GOAL_LEFT + b.r + 2;
        b.vx = Math.abs(b.vx) * 0.35;
        game.netImpactX = GOAL_LEFT;
        game.netImpactStrength = Math.max(game.netImpactStrength, 0.7);
      } else if (b.x > GOAL_RIGHT - b.r - 2) {
        b.x = GOAL_RIGHT - b.r - 2;
        b.vx = -Math.abs(b.vx) * 0.35;
        game.netImpactX = GOAL_RIGHT;
        game.netImpactStrength = Math.max(game.netImpactStrength, 0.7);
      }

      if (b.y > GOAL_Y - b.r - 1) {
        b.y = GOAL_Y - b.r - 1;
        b.vy = 0;
      }

      if (b.z > CROSSBAR_Z - 3) {
        b.z = CROSSBAR_Z - 3;
        b.vz = -Math.abs(b.vz) * 0.25;
      }

      if (b.z > 0 || b.vz !== 0) {
        b.vz -= BALL_GRAVITY * dt;
        b.z += b.vz * dt;
        if (b.z <= 0) {
          b.z = 0;
          b.vz = Math.abs(b.vz) > 28 ? -b.vz * 0.34 : 0;
        }
      } else {
        b.vx *= Math.pow(0.06, dt);
        b.vy *= Math.pow(0.06, dt);
      }
    } else {
      // Плавное докатывание мяча после отбора ногой, сейва или промаха
      b.x = clamp(b.x + b.vx * dt, PITCH_LEFT - 18, PITCH_RIGHT + 18);
      b.y = clamp(b.y + b.vy * dt, PITCH_TOP - 32, PITCH_BOTTOM + 18);
      b.vx *= Math.pow(0.14, dt);
      b.vy *= Math.pow(0.14, dt);
      if (b.z > 0 || b.vz !== 0) {
        b.vz -= BALL_GRAVITY * dt;
        b.z += b.vz * dt;
        if (b.z <= 0) {
          b.z = 0;
          b.vz = Math.abs(b.vz) > 25 ? -b.vz * 0.32 : 0;
        }
      }
    }

    p.vx *= Math.pow(0.10, dt);
    p.vy *= Math.pow(0.10, dt);
    p.x = clamp(p.x + p.vx * dt, PITCH_LEFT + p.r, PITCH_RIGHT - p.r);
    p.y = clamp(p.y + p.vy * dt, GOAL_Y + p.r + 2, PITCH_BOTTOM - p.r);
    updatePlayerHumanoid(p, b, dt);

    for (const def of game.defenders) {
      def.vx *= Math.pow(0.10, dt);
      def.vy *= Math.pow(0.10, dt);
      def.x = clamp(def.x + def.vx * dt, PITCH_LEFT + def.r, PITCH_RIGHT - def.r);
      def.y = clamp(def.y + def.vy * dt, PITCH_TOP + def.r + 25, PITCH_BOTTOM - def.r);
      updateDefenderHumanoid(def, dt);
    }

    if (gk.z > 0 || gk.vz !== 0) {
      gk.vz -= BALL_GRAVITY * 1.45 * dt;
      gk.z = Math.max(0, gk.z + gk.vz * dt);
      if (gk.z === 0) gk.vz = 0;
    }
    gk.x = clamp(gk.x + gk.vx * dt * 0.4, GOAL_LEFT + 8, GOAL_RIGHT - 8);
    gk.vx *= Math.pow(0.15, dt);
    buildGoalkeeperAnatomy(gk);

    game.pauseTimer -= dt;
    if (game.pauseTimer <= 0) {
      if (game.mode === 'rush' && game.timeLeft <= 0) {
        triggerGameOver();
      } else {
        game.state = 'playing';
        setupEpisode();
        updateHUD();
      }
    }
    return;
  }

  if (game.state !== 'playing') return;

  if (game.mode === 'rush') {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      updateHUD();
      triggerGameOver();
      return;
    }
  }

  const p = game.player;
  const b = game.ball;
  const gk = game.gk;

  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);
  if (b.pushedTimer > 0) b.pushedTimer = Math.max(0, b.pushedTimer - dt);
  if (p.shoulderSlipTimer > 0) p.shoulderSlipTimer = Math.max(0, p.shoulderSlipTimer - dt);
  if (gk.smotherCooldown > 0) gk.smotherCooldown = Math.max(0, gk.smotherCooldown - dt);

  // 1. ДВИЖЕНИЕ НАШЕГО ИГРОКА
  if (p.charging) {
    p.shieldAlpha = Math.max(0, p.shieldAlpha - dt * 5);
    p.chargeTime = Math.min(0.85, p.chargeTime + dt);
    p.vx = p.lockedVx;
    p.vy = p.lockedVy;

    if ((controlMode === 'cursor' || controlMode === 'hybrid') && mouseCursor.inside) {
      const targetAng = Math.atan2(mouseCursor.y - p.y, mouseCursor.x - p.x);
      p.aimAngle = lerpAngle(p.aimAngle, targetAng, Math.min(1, dt * 14));
    } else {
      let rot = 0;
      if (touchStick.active && Math.abs(touchStick.dx) > 0.12) {
        rot = touchStick.dx;
      } else {
        rot = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      }
      p.aimAngle = normalizeAngle(p.aimAngle + rot * 2.05 * dt);
    }
    p.facingAngle = p.aimAngle;
  } else if (b.knockOn) {
    p.shieldAlpha = 0;
    b.knockOnTimer += dt;
    const toBall = safeNorm(b.x - p.x, b.y - p.y, Math.cos(p.facingAngle), Math.sin(p.facingAngle));

    const targetVx = toBall.x * KNOCK_ON_CHASE_SPEED;
    const targetVy = toBall.y * KNOCK_ON_CHASE_SPEED;
    const accel = 1150;

    const dvx = targetVx - p.vx;
    const dvy = targetVy - p.vy;
    const dLen = hypot(dvx, dvy);
    const maxStep = accel * dt;
    if (dLen <= maxStep) {
      p.vx = targetVx;
      p.vy = targetVy;
    } else {
      p.vx += (dvx / dLen) * maxStep;
      p.vy += (dvy / dLen) * maxStep;
    }

    p.facingAngle = lerpAngle(p.facingAngle, Math.atan2(toBall.y, toBall.x), Math.min(1, dt * 15));
    p.aimAngle = p.facingAngle;
  } else if (b.attached) {
    const input = getMovementInput();
    const inputMag = hypot(input.x, input.y);

    let targetVx = 0;
    let targetVy = 0;
    let accel = 780;

    if (inputMag > 0.08) {
      const inNx = input.x / inputMag;
      const inNy = input.y / inputMag;
      if (!p.strideHasDir) {
        p.strideDirX = inNx;
        p.strideDirY = inNy;
        p.strideHasDir = true;
      }

      const dotStride = clamp(inNx * p.strideDirX + inNy * p.strideDirY, -1, 1);
      const turnAngle = Math.acos(dotStride);
      const nextDirAng = lerpAngle(Math.atan2(p.strideDirY, p.strideDirX), Math.atan2(inNy, inNx), Math.min(1, dt * 8));
      p.strideDirX = Math.cos(nextDirAng);
      p.strideDirY = Math.sin(nextDirAng);

      if (turnAngle > 1.30) {
        p.stridePhase *= Math.pow(0.015, dt);
      } else if (turnAngle > 0.28) {
        const contract = clamp((turnAngle - 0.28) / 1.05, 0, 1) * 4.8;
        p.stridePhase = Math.max(0, p.stridePhase - contract * dt);
      } else {
        p.stridePhase = Math.min(1, p.stridePhase + (dt / 0.38) * inputMag);
      }

      const curLeash = BALL_TIGHT_DIST + (BALL_LEAD_MAX_DIST - BALL_TIGHT_DIST) * p.stridePhase;
      p.activeLeashMax = curLeash;

      const rawOrbitX = inNx * inputMag * curLeash;
      const rawOrbitY = inNy * inputMag * curLeash;
      const shielded = computeSafeFootOrbit(rawOrbitX, rawOrbitY, 1.02);

      p.shieldAlpha += ((shielded.shielding > 0.1 ? shielded.shielding : 0) - p.shieldAlpha) * Math.min(1, dt * 12);
      if (shielded.shielding > 0.1) p.shieldAngle = shielded.threatAngle;

      const odx = shielded.x - b.orbitX;
      const ody = shielded.y - b.orbitY;
      const oDist = hypot(odx, ody);
      const maxOrbitStep = 325 * dt;
      if (oDist <= maxOrbitStep) {
        b.orbitX = shielded.x;
        b.orbitY = shielded.y;
      } else {
        b.orbitX += (odx / oDist) * maxOrbitStep;
        b.orbitY += (ody / oDist) * maxOrbitStep;
      }

      const strideSpeed = 136 + (BALL_LEAD_MAX_SPEED - 136) * Math.pow(p.stridePhase, 1.15);
      targetVx = input.x * strideSpeed;
      targetVy = input.y * strideSpeed;
      accel = 980 - 250 * p.stridePhase;
    } else {
      p.stridePhase = Math.max(0, p.stridePhase - dt * 5.0);
      if (hypot(p.vx, p.vy) < 24) p.strideHasDir = false;
      p.activeLeashMax = BALL_TIGHT_DIST + (BALL_LEAD_MAX_DIST - BALL_TIGHT_DIST) * p.stridePhase;

      const shielded = computeSafeFootOrbit(0, 0, 1.02);
      p.shieldAlpha += ((shielded.shielding > 0.1 ? shielded.shielding : 0) - p.shieldAlpha) * Math.min(1, dt * 12);
      if (shielded.shielding > 0.1) p.shieldAngle = shielded.threatAngle;

      const odx = shielded.x - b.orbitX;
      const ody = shielded.y - b.orbitY;
      const oDist = hypot(odx, ody);
      const maxOrbitStep = 175 * dt;
      if (oDist <= maxOrbitStep) {
        b.orbitX = shielded.x;
        b.orbitY = shielded.y;
      } else {
        b.orbitX += (odx / oDist) * maxOrbitStep;
        b.orbitY += (ody / oDist) * maxOrbitStep;
      }

      targetVx = 0;
      targetVy = 0;
      accel = 790;
    }

    const dvx = targetVx - p.vx;
    const dvy = targetVy - p.vy;
    const dLen = hypot(dvx, dvy);
    const maxStep = accel * dt;
    if (dLen <= maxStep) {
      p.vx = targetVx;
      p.vy = targetVy;
    } else {
      p.vx += (dvx / dLen) * maxStep;
      p.vy += (dvy / dLen) * maxStep;
    }

    if (controlMode === 'cursor' && mouseCursor.inside) {
      p.facingAngle = lerpAngle(p.facingAngle, Math.atan2(mouseCursor.y - p.y, mouseCursor.x - p.x), Math.min(1, dt * 12));
    } else if (inputMag > 0.08) {
      p.facingAngle = lerpAngle(p.facingAngle, Math.atan2(input.y, input.x), Math.min(1, dt * 14));
    } else if (hypot(p.vx, p.vy) > 15) {
      p.facingAngle = lerpAngle(p.facingAngle, Math.atan2(p.vy, p.vx), Math.min(1, dt * 8));
    }

    if (controlMode === 'hybrid' && mouseCursor.inside) {
      p.aimAngle = Math.atan2(mouseCursor.y - p.y, mouseCursor.x - p.x);
    } else {
      p.aimAngle = p.facingAngle;
    }
  } else {
    p.vx *= Math.pow(0.18, dt);
    p.vy *= Math.pow(0.18, dt);
  }

  p.x = clamp(p.x + p.vx * dt, PITCH_LEFT + p.r, PITCH_RIGHT - p.r);
  p.y = clamp(p.y, GOAL_Y + p.r + 2, PITCH_BOTTOM - p.r);
  p.y = clamp(p.y + p.vy * dt, GOAL_Y + p.r + 2, PITCH_BOTTOM - p.r);

  // 2. ВРАТАРЬ
  const gkMinX = GOAL_LEFT + 14;
  const gkMaxX = GOAL_RIGHT - 14;

  if (gk.z > 0 || gk.vz !== 0) {
    gk.vz -= BALL_GRAVITY * 1.42 * dt;
    gk.z += gk.vz * dt;
    if (gk.z <= 0) {
      gk.z = 0;
      gk.vz = 0;
    }
  }

  if (gk.pose === 'smother') {
    gk.poseTimer -= dt;
    gk.vx *= Math.pow(0.16, dt);
    gk.vy *= Math.pow(0.16, dt);
    gk.x = clamp(gk.x + gk.vx * dt, PITCH_LEFT + gk.r, PITCH_RIGHT - gk.r);
    gk.y = clamp(gk.y + gk.vy * dt, GOAL_Y + 8, GOAL_Y + 120);
    if (gk.poseTimer <= 0) {
      gk.pose = 'idle';
      gk.smotherCooldown = 0.75;
    }
  } else if (b.attached || b.knockOn) {
    const refX = b.knockOn ? b.x : p.x;
    const refY = b.knockOn ? b.y : p.y;
    const inBoxCenter = refX > GOAL_LEFT - 28 && refX < GOAL_RIGHT + 28;
    const defenderBetween = game.defenders.some(
      (d) => d.tackleState !== 'recover' && d.y < p.y - 8 && Math.abs(d.x - p.x) < 58
    );
    const closeBreakaway = inBoxCenter && ((refY < GOAL_Y + 106 && !defenderBetween) || (b.knockOn && b.y < GOAL_Y + 95));

    if (closeBreakaway) {
      gk.pose = 'rush_kblock';
      const distToAttacker = hypot(b.x - gk.x, b.y - gk.y);

      if (gk.smotherCooldown <= 0 && distToAttacker < 48 && (b.knockOn || distToAttacker < hypot(p.x - gk.x, p.y - gk.y) + 3)) {
        const sn = safeNorm((b.x + b.vx * 0.06) - gk.x, (b.y + b.vy * 0.06) - gk.y, 0, 1);
        gk.pose = 'smother';
        gk.poseDuration = 0.28;
        gk.poseTimer = 0.28;
        gk.diveDir = sn.x >= 0 ? 1 : -1;
        gk.targetX = b.x + b.vx * 0.06;
        gk.targetZ = 4;
        gk.vx = sn.x * 235;
        gk.vy = sn.y * 235;
        gk.facingAngle = Math.atan2(sn.y, sn.x);
        playSound('poke');
      } else {
        const meetDist = clamp((refY - GOAL_Y) * 0.52, 15, 72);
        const gn = safeNorm(refX - WORLD_W / 2, refY - GOAL_Y, 0, 1);
        const desiredX = clamp(WORLD_W / 2 + gn.x * meetDist, GOAL_LEFT + 12, GOAL_RIGHT - 12);
        const desiredY = clamp(GOAL_Y + gn.y * meetDist, GOAL_Y + 12, GOAL_Y + 84);

        const toX = desiredX - gk.x;
        const toY = desiredY - gk.y;
        const toLen = hypot(toX, toY);
        const rushSpd = 152;
        const tvx = toLen > 3 ? (toX / toLen) * rushSpd : 0;
        const tvy = toLen > 3 ? (toY / toLen) * rushSpd : 0;
        gk.vx += (tvx - gk.vx) * Math.min(1, dt * 8);
        gk.vy += (tvy - gk.vy) * Math.min(1, dt * 8);
        gk.x = clamp(gk.x + gk.vx * dt, GOAL_LEFT + 10, GOAL_RIGHT - 10);
        gk.y = clamp(gk.y + gk.vy * dt, GOAL_Y + 10, GOAL_Y + 90);
        gk.facingAngle = lerpAngle(gk.facingAngle, Math.atan2(b.y - gk.y, b.x - gk.x), Math.min(1, dt * 10));
      }
    } else {
      const angleOffsetFromCenter = refX - WORLD_W / 2;
      const nearPostLeaveOpen = -angleOffsetFromCenter * 0.12 + gk.biasFarSide;
      const desiredX = clamp(WORLD_W / 2 + angleOffsetFromCenter * 0.44 + nearPostLeaveOpen, gkMinX + 4, gkMaxX - 4);
      const desiredY = GOAL_Y + 14 + clamp((400 - refY) * 0.045, 0, 10);

      const dx = desiredX - gk.x;
      const dy = desiredY - gk.y;
      const gkMaxSpeed = p.charging ? 82 : 112;
      const targetVx = Math.abs(dx) > 2.5 ? clamp(dx * 4.0, -gkMaxSpeed, gkMaxSpeed) : 0;
      const targetVy = Math.abs(dy) > 2.0 ? clamp(dy * 4.0, -95, 95) : 0;

      gk.vx += (targetVx - gk.vx) * Math.min(1, dt * 7);
      gk.vy += (targetVy - gk.vy) * Math.min(1, dt * 7);
      gk.x = clamp(gk.x + gk.vx * dt, gkMinX, gkMaxX);
      gk.y = clamp(gk.y + gk.vy * dt, GOAL_Y + 9, GOAL_Y + 58);
      gk.facingAngle = lerpAngle(gk.facingAngle, Math.atan2(b.y - gk.y, b.x - gk.x), Math.min(1, dt * 10));

      if (p.charging) gk.pose = 'set_stance';
      else if (hypot(gk.vx, gk.vy) > 22) gk.pose = 'shuffle';
      else gk.pose = 'idle';
    }
  } else if (b.isShot && !b.parried && !b.overBar) {
    if (!gk.shotEvaluated) {
      gk.reactTimer -= dt;
      gk.pose = 'set_stance';
      gk.vx *= Math.pow(0.25, dt);
      gk.vy *= Math.pow(0.25, dt);
      gk.x = clamp(gk.x + gk.vx * dt, gkMinX, gkMaxX);
      gk.y = clamp(gk.y + gk.vy * dt, GOAL_Y + 8, GOAL_Y + 95);
      if (gk.reactTimer <= 0) {
        triggerGoalkeeperShotDecision();
      }
    } else {
      gk.poseTimer = Math.max(0, gk.poseTimer - dt);
      gk.x = clamp(gk.x + gk.vx * dt, GOAL_LEFT + 2, GOAL_RIGHT - 2);
      gk.y = clamp(gk.y + gk.vy * dt, GOAL_Y + 7, GOAL_Y + 95);
      gk.vx *= Math.pow(0.42, dt);
    }
  }

  // Не даём игроку пройти сквозь вратаря
  {
    const kdx = p.x - gk.x;
    const kdy = p.y - gk.y;
    const kDist = hypot(kdx, kdy);
    const minKDist = p.r + gk.r + 1.5;
    if (kDist < minKDist && kDist > 0.001) {
      const nx = kdx / kDist;
      const ny = kdy / kDist;
      const overlap = minKDist - kDist;
      p.x = clamp(p.x + nx * overlap * 0.80, PITCH_LEFT + p.r, PITCH_RIGHT - p.r);
      p.y = clamp(p.y + ny * overlap * 0.80, GOAL_Y + p.r + 2, PITCH_BOTTOM - p.r);
      gk.x = clamp(gk.x - nx * overlap * 0.20, GOAL_LEFT + 8, GOAL_RIGHT - 8);
      gk.y = clamp(gk.y - ny * overlap * 0.20, GOAL_Y + 8, GOAL_Y + 95);
    }
  }

  buildGoalkeeperAnatomy(gk);

  // 3. ЗАЩИТНИКИ: ИИ, ЧАСТЫЙ ВЫПАД ТЕЛОМ С БЫСТРЫМ ВОССТАНОВЛЕНИЕМ И РЕДКИЙ ПОДКАТ
  const ballLeadVx = b.knockOn ? b.vx : (b.pushedTimer > 0 ? p.dashDirX * 225 : b.vx);
  const ballLeadVy = b.knockOn ? b.vy : (b.pushedTimer > 0 ? p.dashDirY * 225 : b.vy);
  const playerSpeed = hypot(p.vx, p.vy);
  const playerStanding = playerSpeed < 18 && !p.charging && b.pushedTimer <= 0 && !b.knockOn;
  const ballTeasedOut = b.attached && hypot(b.orbitX, b.orbitY) > p.r * 0.85;
  const ballInDribble = b.attached || b.knockOn;

  const anchorX = p.x * 0.45 + b.x * 0.55;
  const anchorY = p.y * 0.45 + b.y * 0.55;
  const goalVec = safeNorm(WORLD_W / 2 - anchorX, GOAL_Y - anchorY, 0, -1);
  const toGoalX = goalVec.x;
  const toGoalY = goalVec.y;

  let nearestIdleDef = null;
  let nearestIdleDist = Infinity;
  for (const d of game.defenders) {
    if (d.tackleState !== 'idle') continue;
    const dd = hypot(b.x - d.x, b.y - d.y);
    if (dd < nearestIdleDist) {
      nearestIdleDist = dd;
      nearestIdleDef = d;
    }
  }

  for (const def of game.defenders) {
    if (def.tackleCooldown > 0) def.tackleCooldown -= dt;
    if (def.deflectCooldown > 0) def.deflectCooldown = Math.max(0, def.deflectCooldown - dt);
    if (def.pivotTimer > 0) def.pivotTimer = Math.max(0, def.pivotTimer - dt);
    if (def.pivotCooldown > 0) def.pivotCooldown = Math.max(0, def.pivotCooldown - dt);
    if (def.holdCenterTimer > 0) def.holdCenterTimer = Math.max(0, def.holdCenterTimer - dt);
    if (def.feintCheckCooldown > 0) def.feintCheckCooldown = Math.max(0, def.feintCheckCooldown - dt);
    if (def.offBalanceTimer > 0) def.offBalanceTimer = Math.max(0, def.offBalanceTimer - dt);
    if (def.offBalanceCooldown > 0) def.offBalanceCooldown = Math.max(0, def.offBalanceCooldown - dt);
    if (def.frontalCommitTimer > 0) def.frontalCommitTimer = Math.max(0, def.frontalCommitTimer - dt);
    if (def.frontalCooldown > 0) def.frontalCooldown = Math.max(0, def.frontalCooldown - dt);

    if (!p.charging) def.reactedCharge = false;
    if (b.pushedTimer <= 0 && !b.knockOn) def.reactedPush = false;

    const distToBall = hypot(b.x - def.x, b.y - def.y);
    const distToPlayer = hypot(p.x - def.x, p.y - def.y);

    const relDef = safeNorm(def.x - anchorX, def.y - anchorY, 0, -1);
    const goalSideAlign = relDef.x * toGoalX + relDef.y * toGoalY;

    if (def.tackleState === 'windup') {
      def.tackleTimer -= dt;
      def.facingAngle = Math.atan2(def.tackleDirY, def.tackleDirX);
      def.vx *= Math.pow(0.05, dt);
      def.vy *= Math.pow(0.05, dt);
      if (def.tackleTimer <= 0) {
        def.tackleState = 'slide';
        def.tackleTimer = SLIDE_DURATION;
        def.vx = def.tackleDirX * 320;
        def.vy = def.tackleDirY * 320;
        spawnParticles(def.x, def.y, '#86efac', 7, 100);
      }
    } else if (def.tackleState === 'slide') {
      def.tackleTimer -= dt;
      def.facingAngle = Math.atan2(def.tackleDirY, def.tackleDirX);
      def.vx *= Math.pow(0.32, dt);
      def.vy *= Math.pow(0.32, dt);
      if (Math.random() < 0.45) {
        spawnParticles(def.x, def.y, '#4ade80', 1, 40);
      }
      if (def.tackleTimer <= 0) {
        def.tackleState = 'recover';
        def.tackleTimer = SLIDE_RECOVER;
      }
    } else if (def.tackleState === 'recover') {
      def.tackleTimer -= dt;
      def.vx *= Math.pow(0.04, dt);
      def.vy *= Math.pow(0.04, dt);
      if (def.tackleTimer <= 0) {
        def.tackleState = 'idle';
        def.tackleCooldown = 1.15 + Math.random() * 1.05;
        def.smoothTx = def.x;
        def.smoothTy = def.y;
        pickDefenderAction(def, true);
      }
    } else if (def.tackleState === 'lunge_windup') {
      // Подсед перед выпадом телом (отлично читается по позе и шеврону на траве!)
      def.tackleTimer -= dt;
      def.facingAngle = lerpAngle(def.facingAngle, Math.atan2(def.tackleDirY, def.tackleDirX), Math.min(1, dt * 22));
      def.vx *= Math.pow(0.06, dt);
      def.vy *= Math.pow(0.06, dt);
      if (def.tackleTimer <= 0) {
        def.tackleState = 'lunge';
        def.tackleTimer = LUNGE_DURATION;
        // ВЫПАД ТЕЛОМ: резкий короткий бросок всего корпуса вперёд с вытянутой ударной бутсой!
        def.vx = def.tackleDirX * LUNGE_BURST_SPEED;
        def.vy = def.tackleDirY * LUNGE_BURST_SPEED;
        playSound('lunge');
        spawnParticles(def.x, def.y + 3, '#bbf7d0', 5, 85);
      }
    } else if (def.tackleState === 'lunge') {
      def.tackleTimer -= dt;
      def.facingAngle = Math.atan2(def.tackleDirY, def.tackleDirX);
      // Сильное сцепление опорной ноги быстро гасит скорость к концу 0.15с, чтобы защитник не улетал мимо, как в подкате!
      def.vx *= Math.pow(0.16, dt);
      def.vy *= Math.pow(0.16, dt);
      if (def.tackleTimer <= 0) {
        def.tackleState = 'lunge_recover';
        def.tackleTimer = LUNGE_RECOVER;
      }
    } else if (def.tackleState === 'lunge_recover') {
      // БЫСТРОЕ ВОССТАНОВЛЕНИЕ (0.15с): защитник НЕ лежит и НЕ проваливается — сразу разворачивается и подрабатывает ногами!
      def.tackleTimer -= dt;
      const recVec = safeNorm(b.x - def.x, b.y - def.y, def.tackleDirX, def.tackleDirY);
      def.facingAngle = lerpAngle(def.facingAngle, Math.atan2(recVec.y, recVec.x), Math.min(1, dt * 11));
      const recSpd = 108;
      def.vx += (recVec.x * recSpd - def.vx) * Math.min(1, dt * 8.5);
      def.vy += (recVec.y * recSpd - def.vy) * Math.min(1, dt * 8.5);

      if (def.tackleTimer <= 0) {
        def.tackleState = 'idle';
        def.tackleCooldown = 0.36 + Math.random() * 0.24;
        def.smoothTx = def.x;
        def.smoothTy = def.y;
      }
    } else {
      if (playerStanding) {
        def.stallTimer += dt;
        if (
          def === nearestIdleDef &&
          def.aiMode !== 'press' &&
          !def.stallChecked &&
          def.stallTimer >= def.stallThreshold &&
          distToBall < 200
        ) {
          def.stallChecked = true;
          const impatienceChance = clamp(def.weights.press / 6.8, 0.22, 0.82);
          if (Math.random() < impatienceChance) {
            def.aiMode = 'press';
            def.decisionBallX = b.x;
            def.decisionBallY = b.y;
          }
        }
      } else {
        def.stallTimer = 0;
        def.stallChecked = false;
        def.aiTimer -= dt;
      }

      let urgentReroll = false;
      if (p.charging && !def.reactedCharge) {
        def.reactedCharge = true;
        if (def.aiMode !== 'press') urgentReroll = true;
      }
      if ((b.pushedTimer > 0 || b.knockOn) && !def.reactedPush && distToBall < 175) {
        def.reactedPush = true;
        if (def.aiMode !== 'press') urgentReroll = true;
      }
      if ((def.aiMode === 'jockey' || def.aiMode === 'box_cover') && (b.y < 245 || def.y < GOAL_Y + 92)) {
        urgentReroll = true;
      }
      const nowBeaten = b.y < def.y - 16;
      if (nowBeaten && !def.wasBeaten && def.aiMode !== 'press') {
        urgentReroll = true;
      }

      if (def.aiMode === 'press') {
        const otherRightOnBall = game.defenders.some(
          (o) => o !== def && o.tackleState !== 'recover' && hypot(b.x - o.x, b.y - o.y) < 48
        );
        const brokenAway = !playerStanding && def.aiTimer <= 0 && (
          distToBall > 165 || (otherRightOnBall && distToBall > 88)
        );
        if (brokenAway) pickDefenderAction(def, false);
      } else if (urgentReroll) {
        pickDefenderAction(def, true);
      } else if (!playerStanding && def.aiTimer <= 0) {
        const movedSinceDecision = hypot(b.x - def.decisionBallX, b.y - def.decisionBallY);
        const curMoveAngle = playerSpeed > 22 ? Math.atan2(p.vy, p.vx) : null;
        const changedCourse =
          curMoveAngle !== null &&
          def.decisionMoveAngle !== null &&
          Math.abs(normalizeAngle(curMoveAngle - def.decisionMoveAngle)) > 1.22;

        if (movedSinceDecision > 65 || changedCourse) pickDefenderAction(def, false);
        else def.aiTimer = 0.45;
      }

      const pLatSign = Math.abs(p.vx) > 48
        ? Math.sign(p.vx)
        : (ballTeasedOut && Math.abs(b.orbitX) > 7 ? Math.sign(b.orbitX) : 0);

      if (b.attached && distToBall < 135 && pLatSign !== 0 && pLatSign !== def.seenLatSign) {
        def.seenLatSign = pLatSign;

        if (
          def.offBalanceCooldown <= 0 &&
          distToBall > 32 &&
          distToBall < 122 &&
          Math.abs(def.vx) > 64 &&
          Math.sign(def.vx) !== pLatSign
        ) {
          const commitStrength = clamp((Math.abs(def.vx) - 55) / 120, 0.15, 1.0);
          const catchChance = clamp(0.38 + commitStrength * 0.55 - def.discipline * 0.34, 0.18, 0.86);
          if (Math.random() < catchChance) {
            def.offBalanceTimer = clamp(0.16 + commitStrength * 0.13 - def.discipline * 0.06, 0.13, 0.27);
            def.offBalanceCooldown = 0.65;
            def.offBalanceVx = def.vx * 0.82;
            def.frontalCommitTimer = 0;
            spawnParticles(def.x, def.y + def.r * 0.6, '#bbf7d0', 4, 55);
          } else {
            def.offBalanceCooldown = 0.28;
          }
        } else if (
          def.offBalanceTimer <= 0 &&
          def.feintCheckCooldown <= 0 &&
          distToBall > 50 &&
          Math.abs(def.vx) < 75
        ) {
          if (Math.random() < def.discipline * 0.72) {
            def.holdCenterTimer = 0.16 + def.discipline * 0.16;
          }
          def.feintCheckCooldown = 0.35;
        }
      }

      const ballShielded = !b.knockOn && distToBall > distToPlayer + 5;
      const ballExposedToDef = !ballShielded && (
        b.knockOn ||
        b.pushedTimer > 0 ||
        p.charging ||
        ballTeasedOut ||
        distToBall < distToPlayer - 4 ||
        (playerStanding && def.stallTimer > 0.65)
      );

      if (
        ballInDribble &&
        def.aiMode === 'press' &&
        def.offBalanceTimer <= 0 &&
        def.frontalCommitTimer <= 0 &&
        def.frontalCooldown <= 0 &&
        goalSideAlign > 0.80 &&
        distToBall < 74 &&
        !ballShielded
      ) {
        const frontalChance = ballExposedToDef
          ? clamp(0.55 - def.discipline * 0.25, 0.22, 0.58)
          : clamp(0.28 - def.discipline * 0.22, 0.06, 0.28);
        if (Math.random() < frontalChance) {
          def.frontalCommitTimer = 0.34;
          def.frontalCooldown = 0.9 + Math.random() * 0.7;
        } else {
          def.frontalCooldown = 0.32 + Math.random() * 0.28;
        }
      }
      if (def.frontalCommitTimer > 0 && (goalSideAlign < 0.55 || ballShielded)) {
        def.frontalCommitTimer = 0;
      }

      const goodTackleAngle = b.knockOn || goalSideAlign > 0.36 || distToBall < distToPlayer - 3;
      const canAttemptAction =
        def.offBalanceTimer <= 0 &&
        !ballShielded &&
        goodTackleAngle &&
        (!playerStanding || def.aiMode === 'press' || distToBall < 62);

      // ПРИОРИТЕТ ОТБОРА: 1) частый выпад всем телом (20..76 px), 2) редкий длинный подкат (80..120 px)
      if (ballInDribble && canAttemptAction && def.tackleCooldown <= 0) {
        if (distToBall >= 20 && distToBall <= 76) {
          let lungeChance = def.pokeRate;
          if (ballExposedToDef) lungeChance = Math.min(0.95, lungeChance * 1.42);
          else if (def.aiMode === 'press') lungeChance *= (0.85 + (1 - def.discipline) * 0.25);
          else lungeChance *= 0.72;

          if (Math.random() < lungeChance) {
            const leadTime = hypot(ballLeadVx, ballLeadVy) > 38 ? 0.10 : 0;
            const txLunge = clamp(b.x + ballLeadVx * leadTime, PITCH_LEFT + 16, PITCH_RIGHT - 16);
            const tyLunge = clamp(b.y + ballLeadVy * leadTime, PITCH_TOP + 16, PITCH_BOTTOM - 16);
            const ln = safeNorm(txLunge - def.x, tyLunge - def.y, Math.cos(def.facingAngle), Math.sin(def.facingAngle));
            def.tackleDirX = ln.x;
            def.tackleDirY = ln.y;
            def.tackleStartX = def.x;
            def.tackleStartY = def.y;

            const faceX = Math.cos(def.facingAngle);
            const faceY = Math.sin(def.facingAngle);
            const crossSide = faceX * def.tackleDirY - faceY * def.tackleDirX;
            def.lungeFootSide = crossSide >= 0 ? 1 : -1;
            def.tackleState = 'lunge_windup';
            def.tackleTimer = LUNGE_WINDUP;
          } else {
            def.tackleCooldown = 0.15 + Math.random() * 0.18;
          }
        } else if (distToBall > 80 && distToBall < 120 && !playerStanding) {
          // Редкий длинный подкат только с дальней дистанции!
          let slideChance = def.tackleRate;
          if (def.aiMode === 'jockey' || def.aiMode === 'box_cover' || def.aiMode === 'press') {
            slideChance *= (1 - def.discipline * 0.50);
          }
          if (b.knockOn) slideChance = Math.min(0.45, slideChance * 1.65);

          if (Math.random() < slideChance) {
            const ballSpd = hypot(ballLeadVx, ballLeadVy);
            const leadTime = (ballSpd > 35 && Math.random() < 0.6) ? 0.26 : 0;
            const txLead = clamp(b.x + ballLeadVx * leadTime, PITCH_LEFT + 20, PITCH_RIGHT - 20);
            const tyLead = clamp(b.y + ballLeadVy * leadTime, PITCH_TOP + 20, PITCH_BOTTOM - 20);
            const sn = safeNorm(txLead - def.x, tyLead - def.y, 0, 1);
            def.tackleDirX = sn.x;
            def.tackleDirY = sn.y;
            def.tackleStartX = def.x;
            def.tackleStartY = def.y;
            def.facingAngle = Math.atan2(def.tackleDirY, def.tackleDirX);
            def.tackleState = 'windup';
            def.tackleTimer = SLIDE_WINDUP;
            playSound('warn');
          } else {
            def.tackleCooldown = 0.45 + Math.random() * 0.45;
          }
        }
      }

      if (def.tackleState === 'idle') {
        let rawTx = def.homeX;
        let rawTy = def.homeY;
        let desiredFacing = Math.atan2(b.y - def.y, b.x - def.x);

        const trackBx = def.holdCenterTimer > 0
          ? b.x * 0.62 + (WORLD_W / 2) * 0.38
          : b.x;

        if (!b.attached) {
          rawTx = b.x;
          rawTy = b.y;
          desiredFacing = Math.atan2(rawTy - def.y, rawTx - def.x);
        } else if (def.aiMode === 'press') {
          const pressAnchorX = def.holdCenterTimer > 0 ? (anchorX * 0.7 + (WORLD_W / 2) * 0.3) : anchorX;
          const pg = safeNorm(WORLD_W / 2 - pressAnchorX, GOAL_Y - anchorY, 0, -1);

          if (def.frontalCommitTimer > 0) {
            rawTx = clamp(b.x + ballLeadVx * 0.06, PITCH_LEFT + 20, PITCH_RIGHT - 20);
            rawTy = clamp(b.y + ballLeadVy * 0.06, GOAL_Y + 48, PITCH_BOTTOM - 18);
          } else if (goalSideAlign < 0.25) {
            const sideAround = def.x >= p.x ? 1 : -1;
            const aroundOffset = goalSideAlign < -0.15 ? 42 : 24;
            rawTx = clamp(pressAnchorX + pg.x * def.pressDist + sideAround * aroundOffset, PITCH_LEFT + 24, PITCH_RIGHT - 24);
            rawTy = clamp(anchorY + pg.y * (def.pressDist + 8), GOAL_Y + 52, PITCH_BOTTOM - 22);
          } else {
            const dynamicDist = p.charging ? Math.max(26, def.pressDist - 12) : def.pressDist;
            rawTx = clamp(pressAnchorX + pg.x * dynamicDist + (playerStanding ? 0 : ballLeadVx * 0.07), PITCH_LEFT + 24, PITCH_RIGHT - 24);
            rawTy = clamp(anchorY + pg.y * dynamicDist + (playerStanding ? 0 : Math.min(4, ballLeadVy * 0.06)), GOAL_Y + 52, PITCH_BOTTOM - 22);
          }

          const distToPressSpot = hypot(rawTx - def.x, rawTy - def.y);
          desiredFacing = distToPressSpot > 65
            ? Math.atan2(rawTy - def.y, rawTx - def.x)
            : Math.atan2(b.y - def.y, b.x - def.x);
        } else if (def.aiMode === 'jockey') {
          const gn = safeNorm(WORLD_W / 2 - trackBx, GOAL_Y - b.y, 0, -1);
          rawTx = clamp(trackBx + gn.x * def.jockeyDist + def.funnelOffset * (def.holdCenterTimer > 0 ? 0.3 : 1), PITCH_LEFT + 28, PITCH_RIGHT - 28);
          rawTy = clamp(b.y + gn.y * def.jockeyDist, GOAL_Y + 96, PITCH_BOTTOM - 22);
          desiredFacing = Math.atan2(b.y - def.y, b.x - def.x);
        } else if (def.aiMode === 'cutoff') {
          if (playerStanding && !ballTeasedOut) {
            rawTx = clamp(anchorX + toGoalX * (def.pressDist + 6), PITCH_LEFT + 26, PITCH_RIGHT - 26);
            rawTy = clamp(anchorY + toGoalY * (def.pressDist + 6), GOAL_Y + 58, PITCH_BOTTOM - 22);
            desiredFacing = Math.atan2(b.y - def.y, b.x - def.x);
          } else {
            const sideBias = ballTeasedOut && Math.abs(b.orbitX) > 7 ? Math.sign(b.orbitX) : def.anticipateSide;
            rawTx = clamp(b.x + sideBias * 42 + ballLeadVx * 0.16, PITCH_LEFT + 26, PITCH_RIGHT - 26);
            rawTy = clamp(Math.min(anchorY - 26, b.y - 26 + ballLeadVy * 0.14), GOAL_Y + 64, PITCH_BOTTOM - 22);
            desiredFacing = hypot(rawTx - def.x, rawTy - def.y) > 28
              ? Math.atan2(rawTy - def.y, rawTx - def.x)
              : Math.atan2(b.y - def.y, b.x - def.x);
          }
        } else if (def.aiMode === 'box_cover') {
          const boxShift = clamp((trackBx - WORLD_W / 2) * 0.38, -56, 56);
          rawTx = clamp(WORLD_W / 2 + boxShift + def.funnelOffset * 0.35, GOAL_LEFT + 18, GOAL_RIGHT - 18);
          rawTy = clamp(GOAL_Y + def.boxDepth, GOAL_Y + 76, GOAL_Y + 132);
          desiredFacing = hypot(rawTx - def.x, rawTy - def.y) > 26
            ? Math.atan2(rawTy - def.y, rawTx - def.x)
            : Math.atan2(b.y - def.y, b.x - def.x);
        } else if (def.aiMode === 'shadow') {
          let mate = null;
          let bestMateDist = Infinity;
          for (const o of game.defenders) {
            if (o === def || o.tackleState === 'recover') continue;
            const md = hypot(b.x - o.x, b.y - o.y);
            if (md < bestMateDist) {
              bestMateDist = md;
              mate = o;
            }
          }
          if (mate) {
            const sideSign = mate.x > WORLD_W / 2 ? -1 : 1;
            rawTx = clamp(mate.x + sideSign * 46, PITCH_LEFT + 32, PITCH_RIGHT - 32);
            rawTy = clamp(Math.min(mate.y, b.y) - 74, GOAL_Y + 76, PITCH_BOTTOM - 36);
            desiredFacing = hypot(rawTx - def.x, rawTy - def.y) > 38
              ? Math.atan2(rawTy - def.y, rawTx - def.x)
              : Math.atan2(b.y - def.y, b.x - def.x);
          } else {
            rawTx = clamp(WORLD_W / 2 + (b.x - WORLD_W / 2) * 0.35, GOAL_LEFT + 20, GOAL_RIGHT - 20);
            rawTy = GOAL_Y + 98;
            desiredFacing = Math.atan2(b.y - def.y, b.x - def.x);
          }
        } else {
          const openGoalX = gk.x >= WORLD_W / 2 ? GOAL_LEFT + 28 : GOAL_RIGHT - 28;
          const sn = safeNorm(openGoalX - trackBx, GOAL_Y - b.y, 0, -1);
          const blockDist = clamp(sn.len * 0.44, 52, 112);
          rawTx = clamp(trackBx + sn.x * blockDist, PITCH_LEFT + 26, PITCH_RIGHT - 26);
          rawTy = clamp(b.y + sn.y * blockDist, GOAL_Y + 58, PITCH_BOTTOM - 22);
          desiredFacing = Math.atan2(b.y - def.y, b.x - def.x);
        }

        let sepX = 0;
        let sepY = 0;
        for (const other of game.defenders) {
          if (other === def || other.tackleState === 'slide' || other.tackleState === 'lunge') continue;
          const ox = def.x - other.x;
          const oy = def.y - other.y;
          const oDist = hypot(ox, oy);
          if (oDist < 54 && oDist > 0.001) {
            const push = ((54 - oDist) / 54) * 40;
            sepX += (ox / oDist) * push;
            sepY += (oy / oDist) * push;
          }
        }
        if (playerStanding && def.y < p.y) {
          sepY = Math.min(sepY, Math.max(0, (p.y - 24) - rawTy));
        }
        rawTx = clamp(rawTx + sepX, PITCH_LEFT + def.r, PITCH_RIGHT - def.r);
        rawTy = clamp(rawTy + sepY, PITCH_TOP + def.r + 25, PITCH_BOTTOM - def.r);

        const closeEngage = distToBall < 130 && def.holdCenterTimer <= 0;
        const targetLerp = (def.aiMode === 'press' || !b.attached || closeEngage)
          ? Math.min(1, dt * 15)
          : Math.min(1, dt * 6.5);
        def.smoothTx += (rawTx - def.smoothTx) * targetLerp;
        def.smoothTy += (rawTy - def.smoothTy) * targetLerp;

        const tx = def.smoothTx;
        const ty = def.smoothTy;

        def.facingAngle = lerpAngle(def.facingAngle, desiredFacing, Math.min(1, dt * (def.offBalanceTimer > 0 ? 4.5 : 8.5)));

        const ddx = tx - def.x;
        const ddy = ty - def.y;
        const dDist = hypot(ddx, ddy);

        const curDefSpeed = hypot(def.vx, def.vy);
        if (!playerStanding && curDefSpeed > 145 && dDist > 16 && def.pivotCooldown <= 0) {
          const dotMove = (def.vx * ddx + def.vy * ddy) / (curDefSpeed * dDist);
          if (dotMove < -0.34) {
            def.pivotTimer = 0.20;
            def.pivotCooldown = 0.55;
          }
        }

        const moveAngle = dDist > 0.001 ? Math.atan2(ddy, ddx) : def.facingAngle;
        const align = Math.cos(moveAngle - def.facingAngle);
        const backSpeed = 138;
        const sideSpeed = 176;
        const forwardSpeed = 220;

        let maxDefSpeed = align >= 0
          ? sideSpeed + (forwardSpeed - sideSpeed) * align
          : sideSpeed + (sideSpeed - backSpeed) * align;

        const isHoldingStance = (def.aiMode !== 'press' || def.frontalCommitTimer <= 0) && b.attached;
        const stopRadius = isHoldingStance ? 6 : 3;

        if (isHoldingStance && dDist < 22) {
          maxDefSpeed *= clamp((dDist - stopRadius) / 16, 0, 1);
        }

        let targetVx = dDist > stopRadius ? (ddx / dDist) * maxDefSpeed : 0;
        let targetVy = dDist > stopRadius ? (ddy / dDist) * maxDefSpeed : 0;

        let defAccel = align >= 0.2 ? 465 : 375;
        if (def.pivotTimer > 0) defAccel *= 0.55;

        if (def.offBalanceTimer > 0) {
          targetVx = def.offBalanceVx * 0.55 + targetVx * 0.25;
          defAccel *= 0.42;
        }

        const dvx = targetVx - def.vx;
        const dvy = targetVy - def.vy;
        const dvLen = hypot(dvx, dvy);
        const maxStep = defAccel * dt;
        if (dvLen <= maxStep) {
          def.vx = targetVx;
          def.vy = targetVy;
        } else {
          def.vx += (dvx / dvLen) * maxStep;
          def.vy += (dvy / dvLen) * maxStep;
        }
      }
    }

    def.x = clamp(def.x + def.vx * dt, PITCH_LEFT + def.r, PITCH_RIGHT - def.r);
    def.y = clamp(def.y + def.vy * dt, PITCH_TOP + def.r + 25, PITCH_BOTTOM - def.r);
  }

  // Неналожение корпусов защитников друг на друга
  for (let i = 0; i < game.defenders.length; i++) {
    for (let j = i + 1; j < game.defenders.length; j++) {
      const defA = game.defenders[i];
      const defB = game.defenders[j];
      const dx = defA.x - defB.x;
      const dy = defA.y - defB.y;
      const dist = hypot(dx, dy);
      const minD = defA.r + defB.r + 2;
      if (dist < minD) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const ny = dist > 0.001 ? dy / dist : 0;
        const overlap = minD - dist;
        defA.x = clamp(defA.x + nx * overlap * 0.5, PITCH_LEFT + defA.r, PITCH_RIGHT - defA.r);
        defA.y = clamp(defA.y + ny * overlap * 0.5, PITCH_TOP + defA.r + 25, PITCH_BOTTOM - defA.r);
        defB.x = clamp(defB.x - nx * overlap * 0.5, PITCH_LEFT + defB.r, PITCH_RIGHT - defB.r);
        defB.y = clamp(defB.y - ny * overlap * 0.5, PITCH_TOP + defB.r + 25, PITCH_BOTTOM - defB.r);
      }
    }
  }

  // Физический контакт корпусов людей (плечо в плечо), БЕЗ авто-отбора кругом корпуса!
  for (const def of game.defenders) {
    const pdx = p.x - def.x;
    const pdy = p.y - def.y;
    const pDist = hypot(pdx, pdy);

    if (def.tackleState !== 'slide') {
      let minBodyDist = p.r + def.r;
      let canShoulderSlip = false;

      if (b.attached && !p.charging && pDist > 0.001) {
        const pSpd = hypot(p.vx, p.vy);
        const toDefX = -pdx / pDist;
        const toDefY = -pdy / pDist;
        const headOnDot = pSpd > 22 ? (p.vx / pSpd) * toDefX + (p.vy / pSpd) * toDefY : 0;
        if (headOnDot < 0.80 && pSpd > 25) {
          canShoulderSlip = true;
          minBodyDist = (p.r + def.r) * 0.84;
          if (pDist < (p.r + def.r) * 0.98) {
            p.shoulderSlipTimer = 0.14;
          }
        }
      }

      if (pDist < minBodyDist && pDist > 0.001) {
        const nx = pdx / pDist;
        const ny = pdy / pDist;
        const overlap = minBodyDist - pDist;
        const playerPushShare = def.tackleState === 'lunge' ? 0.68 : (canShoulderSlip ? 0.45 : 0.58);
        p.x = clamp(p.x + nx * overlap * playerPushShare, PITCH_LEFT + p.r, PITCH_RIGHT - p.r);
        p.y = clamp(p.y + ny * overlap * playerPushShare, GOAL_Y + p.r + 2, PITCH_BOTTOM - p.r);
        def.x = clamp(def.x - nx * overlap * (1 - playerPushShare), PITCH_LEFT + def.r, PITCH_RIGHT - def.r);
        def.y = clamp(def.y - ny * overlap * (1 - playerPushShare), PITCH_TOP + def.r + 25, PITCH_BOTTOM - def.r);

        if (canShoulderSlip) {
          const tx1 = -ny;
          const ty1 = nx;
          const tangSign = (p.vx * tx1 + p.vy * ty1) >= 0 ? 1 : -1;
          p.x = clamp(p.x + tx1 * tangSign * overlap * 0.35, PITCH_LEFT + p.r, PITCH_RIGHT - p.r);
          p.y = clamp(p.y + ty1 * tangSign * overlap * 0.35, GOAL_Y + p.r + 2, PITCH_BOTTOM - p.r);
        }
      }
    }
  }

  // Обновляем 3D-скелеты ног и тел всех защитников и игрока после перемещений
  for (const def of game.defenders) {
    updateDefenderHumanoid(def, dt);
  }
  updatePlayerHumanoid(p, b, dt);

  // 4. ФИЗИКА 3D-МЯЧА, ОТБОР СТРОГО НОГАМИ ЗАЩИТНИКОВ И СОЧНЫЕ УДАРЫ
  const prevBallX = b.x;
  const prevBallY = b.y;
  const prevBallZ = b.z;

  if (b.attached) {
    b.z = 0;
    b.vz = 0;
    if (p.charging) {
      const baseOrbitDist = p.r + b.r + 4.0;
      const targetOrbitX = Math.cos(p.aimAngle) * baseOrbitDist;
      const targetOrbitY = Math.sin(p.aimAngle) * baseOrbitDist;
      const odx = targetOrbitX - b.orbitX;
      const ody = targetOrbitY - b.orbitY;
      const oDist = hypot(odx, ody);
      const maxStep = 240 * dt;
      if (oDist <= maxStep) {
        b.orbitX = targetOrbitX;
        b.orbitY = targetOrbitY;
      } else {
        b.orbitX += (odx / oDist) * maxStep;
        b.orbitY += (ody / oDist) * maxStep;
      }
    }

    b.x = clamp(p.x + b.orbitX, PITCH_LEFT + b.r, PITCH_RIGHT - b.r);
    b.y = clamp(p.y + b.orbitY, GOAL_Y + b.r + 1, PITCH_BOTTOM - b.r);
    b.vx = p.vx;
    b.vy = p.vy;

    if (gk.pose === 'smother' || gk.pose === 'rush_kblock') {
      const limbHit = checkBallGoalkeeper3DCollision(b.x, b.y, b.r, b.x, b.y, b.r);
      if (limbHit) {
        b.attached = false;
        b.vx = (b.x - gk.x) * 2;
        b.vy = 40;
        game.streak = 0;
        playSound('save');
        spawnParticles(b.x, b.y, '#facc15', 14, 150);
        endEpisode('save', 'ВРАТАРЬ В НОГАХ!', `Накрыл мяч ${limbHit.capsule.label} на выходе`, '#fbbf24', '#fbbf24');
        return;
      }
    }
  } else {
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.z > 0 || b.vz !== 0) {
      b.vz -= BALL_GRAVITY * dt;
      b.z += b.vz * dt;
      if (b.z > b.shotPeakZ) b.shotPeakZ = b.z;
      if (b.z <= 0) {
        b.z = 0;
        if (Math.abs(b.vz) > 26) {
          b.vz = -b.vz * 0.36;
          b.vx *= 0.90;
          b.vy *= 0.90;
        } else {
          b.vz = 0;
        }
      }
    }

    const friction = b.knockOn
      ? Math.pow(KNOCK_ON_FRICTION, dt)
      : (b.z > 4 ? Math.pow(0.80, dt) : Math.pow(0.54, dt));
    b.vx *= friction;
    b.vy *= friction;

    if (b.isShot && !b.parried) {
      game.ballTrail.push({
        x: b.x,
        y: b.y,
        z: b.z,
        power: b.shotPowerFrac,
        life: 0.22,
        maxLife: 0.22
      });
    }

    // Заслон обзора защитником задерживает старт прыжка вратаря
    if (b.isShot && !gk.shotEvaluated && gk.reactTimer > 0) {
      for (const def of game.defenders) {
        if (def.screenChecked || def.y >= b.shotStartY) continue;
        if (Math.abs(b.y - def.y) < 26 && Math.abs(b.x - def.x) < 38) {
          def.screenChecked = true;
          gk.reactTimer += 0.085;
        }
      }
    }

    // Проверка сейва анатомическим вратарём
    if (!b.parried && !b.overBar) {
      const limbHit = checkBallGoalkeeper3DCollision(prevBallX, prevBallY, prevBallZ + b.r, b.x, b.y, b.z + b.r);
      if (limbHit) {
        if (b.knockOn) {
          b.knockOn = false;
          b.vx *= -0.25;
          b.vy = 45;
          game.streak = 0;
          playSound('save');
          spawnParticles(b.x, b.y, '#fbbf24', 14, 150);
          endEpisode('save', 'ПЕРЕХВАТ ВРАТАРЯ!', `Накрыл проброс ${limbHit.capsule.label}!`, '#fbbf24', '#fbbf24');
          return;
        } else if (limbHit.graze && (limbHit.capsule.part.startsWith('glove') || limbHit.capsule.part.startsWith('boot'))) {
          const pushOut = limbHit.hitX >= gk.x ? 1 : -1;
          b.vx += pushOut * 95;
          b.vz += 22;
          b.goalNote = 'РИКОШЕТОМ ОТ ПЕРЧАТКИ!';
          playSound('poke');
          spawnParticles(limbHit.hitX, limbHit.hitY - limbHit.hitZ, '#fde047', 8, 120);
        } else {
          b.parried = true;
          b.x = limbHit.hitX;
          b.y = Math.max(GOAL_Y + b.r + 2, limbHit.hitY);
          b.z = Math.max(0, limbHit.hitZ - b.r);

          const deflectSide = limbHit.hitX >= gk.x ? 1 : -1;
          b.vx = deflectSide * (175 + Math.random() * 95);
          b.vy = 85 + Math.random() * 60;
          b.vz = Math.max(28, b.vz * 0.35 + 34);

          game.streak = 0;
          playSound('save');
          triggerCameraShake(2.4);
          spawnShockwave(b.x, b.y - b.z, '#fbbf24', 24, 0.18);
          spawnParticles(b.x, b.y - b.z, '#fbbf24', 15, 170);

          let saveTitle = 'СЕЙВ ВРАТАРЯ!';
          let saveSub = `Отбил удар ${limbHit.capsule.label}!`;
          if (limbHit.capsule.part.startsWith('glove') && limbHit.hitZ >= CROSSBAR_Z * 0.68) {
            saveTitle = 'ВЫТАЩИЛ ИЗ ДЕВЯТКИ!';
            saveSub = 'Спас кончиками перчаток под перекладиной!';
          } else if (limbHit.capsule.part.startsWith('glove')) {
            saveTitle = 'СЕЙВ ПЕРЧАТКОЙ!';
          } else if (limbHit.capsule.part.startsWith('leg') || limbHit.capsule.part.startsWith('boot')) {
            saveTitle = 'ОТБИЛ НОГОЙ!';
            saveSub = 'Вратарь выбросил ногу под низовой удар!';
          }

          endEpisode('save', saveTitle, saveSub, '#fbbf24', '#fbbf24');
          return;
        }
      }
    }

    // Штанги
    if (!b.overBar && b.z <= CROSSBAR_Z + 4) {
      const posts = [
        { x: GOAL_LEFT, y: GOAL_Y },
        { x: GOAL_RIGHT, y: GOAL_Y }
      ];
      for (const post of posts) {
        const dx = b.x - post.x;
        const dy = b.y - post.y;
        const dist = hypot(dx, dy);
        const minD = b.r + 4.5;
        if (dist < minD && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          b.x = post.x + nx * minD;
          b.y = post.y + ny * minD;
          const dot = b.vx * nx + b.vy * ny;
          if (dot < 0) {
            b.vx = (b.vx - 2 * dot * nx) * 0.74;
            b.vy = (b.vy - 2 * dot * ny) * 0.74;
            playSound('post');
            triggerCameraShake(4.2);
            spawnShockwave(post.x, post.y - b.z, '#ffffff', 28, 0.22);
            spawnParticles(post.x, post.y - b.z, '#f8fafc', 16, 180);
          }
        }
      }
    }

    // Пересечение створа высоких ворот
    if (!b.parried && !b.overBar && prevBallY >= GOAL_Y - b.r * 0.25 && b.y < GOAL_Y - b.r * 0.25) {
      const denomG = prevBallY - b.y;
      const tGoal = Math.abs(denomG) > 0.001 ? clamp((prevBallY - GOAL_Y) / denomG, 0, 1) : 1;
      const crossX = prevBallX + (b.x - prevBallX) * tGoal;
      const crossZ = Math.max(0, prevBallZ + (b.z - prevBallZ) * tGoal);

      if (crossX > GOAL_LEFT + 3 && crossX < GOAL_RIGHT - 3) {
        if (crossZ > CROSSBAR_Z + 4.5) {
          b.overBar = true;
          game.streak = 0;
          playSound('save');
          endEpisode('miss', 'ВЫШЕ ВОРОТ!', 'Мяч прошёл над перекладиной', '#f59e0b', '#fbbf24');
          return;
        } else if (crossZ >= CROSSBAR_Z - 4.0) {
          b.y = GOAL_Y + b.r + 1;
          b.vy = Math.abs(b.vy) * 0.62;
          b.vx *= 0.84;
          b.vz = Math.max(35, Math.abs(b.vz) * 0.45);
          game.netShake = 0.75;
          playSound('post');
          triggerCameraShake(4.8);
          spawnShockwave(crossX, GOAL_Y - CROSSBAR_Z, '#ffffff', 32, 0.24);
          spawnParticles(crossX, GOAL_Y - CROSSBAR_Z, '#ffffff', 18, 195);
        } else {
          b.inGoalNet = true;
          b.netHitDone = false;

          game.goals++;
          game.streak++;
          if (game.streak > game.bestStreak) game.bestStreak = game.streak;
          if (game.mode === 'rush' && game.goals > game.record) {
            game.record = game.goals;
            saveRecord(game.record);
          }
          const bonus = game.streak >= 3 ? 5.0 : 4.0;
          if (game.mode === 'rush') {
            game.timeLeft += bonus;
          }

          const nearCorner = crossX < GOAL_LEFT + 34 || crossX > GOAL_RIGHT - 34;
          let shotTag = 'Удар низом!';
          if (b.goalNote) {
            shotTag = b.goalNote;
          } else if (crossZ >= CROSSBAR_Z * 0.66 && nearCorner) {
            shotTag = 'В САМУЮ ДЕВЯТКУ!';
          } else if (crossZ >= CROSSBAR_Z * 0.66) {
            shotTag = 'ПОД ПЕРЕКЛАДИНУ!';
          } else if (crossZ < CROSSBAR_Z * 0.25 && nearCorner) {
            shotTag = 'Бильярдно низом в угол!';
          } else if (crossZ >= CROSSBAR_Z * 0.25) {
            shotTag = 'Плотный выстрел!';
          }

          game.goalMarker = {
            x: crossX,
            z: crossZ,
            timer: 1.28,
            maxTimer: 1.28,
            label: shotTag
          };

          playSound('goal');
          triggerCameraShake(3.2);
          spawnShockwave(crossX, GOAL_Y - crossZ, '#34d399', 30, 0.25);
          spawnParticles(crossX, GOAL_Y - crossZ, '#34d399', 22, 210);
          spawnParticles(crossX, GOAL_Y - crossZ, '#fbbf24', 12, 170);

          const subText = game.mode === 'rush'
            ? `${shotTag} +${bonus.toFixed(1)} сек${game.streak >= 3 ? ' (серия!)' : ''}`
            : `${shotTag} Серия: ${game.streak}`;
          endEpisode('goal', 'ГОООЛ!', subText, '#34d399', '#34d399');
          return;
        }
      }
    }

    if (b.knockOn) {
      if (b.x < PITCH_LEFT + b.r) {
        b.x = PITCH_LEFT + b.r;
        b.vx = Math.abs(b.vx) * 0.35;
        b.knockOnWallBounced = true;
      } else if (b.x > PITCH_RIGHT - b.r) {
        b.x = PITCH_RIGHT - b.r;
        b.vx = -Math.abs(b.vx) * 0.35;
        b.knockOnWallBounced = true;
      }
      if (b.y > PITCH_BOTTOM - b.r) {
        b.y = PITCH_BOTTOM - b.r;
        b.vy = -Math.abs(b.vy) * 0.35;
        b.knockOnWallBounced = true;
      } else if (b.y < PITCH_TOP + b.r && (b.x <= GOAL_LEFT + 3 || b.x >= GOAL_RIGHT - 3)) {
        b.y = PITCH_TOP + b.r;
        b.vy = Math.abs(b.vy) * 0.35;
        b.knockOnWallBounced = true;
      }

      const catchDist = hypot(b.x - p.x, b.y - p.y);
      const minCatchTime = b.knockOnWallBounced ? 0.08 : 0.17;
      if ((b.knockOnTimer >= minCatchTime || hypot(b.vx, b.vy) < 42) && catchDist <= p.r + b.r + 7) {
        b.knockOn = false;
        b.knockOnTimer = 0;
        b.knockOnWallBounced = false;
        b.attached = true;
        b.pushedTimer = 0;
        p.dashTimer = 0;
        p.stridePhase = 0.72;
        let ox = b.x - p.x;
        let oy = b.y - p.y;
        const oLen = hypot(ox, oy);
        if (oLen > BALL_LEAD_MAX_DIST && oLen > 0.001) {
          ox = (ox / oLen) * BALL_LEAD_MAX_DIST;
          oy = (oy / oLen) * BALL_LEAD_MAX_DIST;
        }
        b.orbitX = ox;
        b.orbitY = oy;
      }
    } else {
      if (b.y < PITCH_TOP - 26 || b.x < PITCH_LEFT - 14 || b.x > PITCH_RIGHT + 14 || b.y > PITCH_BOTTOM + 14) {
        game.streak = 0;
        playSound('save');
        endEpisode('miss', 'МИМО ВОРОТ!', 'Следующая атака', '#f59e0b', '#fbbf24');
        return;
      }

      if (hypot(b.vx, b.vy) < 32 && b.z < 3) {
        game.streak = 0;
        endEpisode('miss', 'УДАР ЗАБЛОКИРОВАН', 'Защитник погасил удар', '#94a3b8', '#e2e8f0');
        return;
      }
    }
  }

  // 5. ПРОВЕРКА ОТБОРА И БЛОКИРОВКИ СТРОГО НОГАМИ (И ТОРСОМ ПРИ УДАРЕ) ЗАЩИТНИКОВ
  for (const def of game.defenders) {
    if (b.attached || b.knockOn) {
      // ОТБОР ТОЛЬКО ПРИ НЕПОСРЕДСТВЕННОМ КОНТАКТЕ НОГИ СОПЕРНИКА С МЯЧОМ!
      const legSteal = checkDefenderLegSteal(def, b, p);
      if (legSteal) {
        b.attached = false;
        b.knockOn = false;
        b.isShot = false;
        // Мяч отскакивает от отобравшей бутсы защитника вперёд по направлению его ноги
        const kickOut = safeNorm(b.x - def.x, b.y - def.y, Math.cos(def.facingAngle), Math.sin(def.facingAngle));
        b.vx = kickOut.x * 95 + def.vx * 0.35;
        b.vy = kickOut.y * 95 + def.vy * 0.35;
        b.vz = 14;

        game.streak = 0;
        playSound('steal');
        triggerCameraShake(1.6);
        spawnShockwave(legSteal.contact.x, legSteal.contact.y, '#f87171', 20, 0.18);
        spawnParticles(legSteal.contact.x, legSteal.contact.y, '#f87171', 14, 150);

        const stealSub = def.tackleState === 'lunge'
          ? 'Чистый отбор бутсой в выпаде!'
          : (def.tackleState === 'slide' ? 'Выбил мяч ногой в подкате!' : 'Соперник достал мяч ногой!');
        endEpisode('steal', 'ОТБОР МЯЧА!', stealSub, '#ef4444', '#f87171');
        return;
      }
    } else if (b.isShot && def.deflectCooldown <= 0 && def.tackleState !== 'recover') {
      const hitDef = checkShotDefenderCollision(def, prevBallX, prevBallY, prevBallZ + b.r, b.x, b.y, b.z + b.r, b.r);
      if (hitDef) {
        def.deflectCooldown = 0.28;
        if (hitDef.type === 'leg') {
          // Попадание удара в выставленную бутсу или голень защитника -> хлёсткий рикошет или блок!
          const pushOut = safeNorm(hitDef.x - hitDef.hit.x, hitDef.y - hitDef.hit.y, 0, 1);
          if (hypot(b.vx, b.vy) > 650 && hitDef.hit.dist > b.r + hitDef.capsule.r - 1.5) {
            // Скользящий рикошет от бутсы защитника (дезориентирует вратаря!)
            b.vx = b.vx * 0.82 + pushOut.x * 130;
            b.vy = b.vy * 0.82;
            b.vz += 26;
            b.goalNote = 'РИКОШЕТОМ ОТ НОГИ ЗАЩИТНИКА!';
            gk.reactTimer = Math.max(gk.reactTimer, 0.09);
            gk.shotEvaluated = false;
            playSound('poke');
            spawnParticles(hitDef.x, hitDef.y - hitDef.z, '#fde047', 8, 120);
          } else {
            // Жёсткий блок ногой
            b.vx = pushOut.x * 135 + (Math.random() - 0.5) * 90;
            b.vy = Math.abs(b.vy) * 0.32 + 45;
            b.vz = Math.max(30, b.vz * 0.35 + 32);
            playSound('block');
            triggerCameraShake(2.2);
            spawnParticles(hitDef.x, hitDef.y - hitDef.z, '#fde047', 11, 135);
          }
        } else {
          // Попадание удара средней высоты в торс защитника
          const pushOut = safeNorm(hitDef.x - def.x, hitDef.y - def.y, 0, 1);
          b.vx = pushOut.x * 110;
          b.vy = Math.max(35, pushOut.y * 110);
          b.vz = Math.max(15, b.vz * 0.3);
          playSound('block');
          triggerCameraShake(2.4);
          spawnParticles(hitDef.x, hitDef.y - hitDef.z, '#f87171', 12, 135);
        }
      } else if (!b.goalNote && prevBallY >= def.y && b.y < def.y && b.z < 14 && def.rig) {
        // Если мяч прошёл прямо МЕЖДУ левой и правой бутсой защитника — отмечаем пробитие «между ног»!
        const lBootX = def.rig.leftLeg.ankle.x;
        const rBootX = def.rig.rightLeg.ankle.x;
        const minBX = Math.min(lBootX, rBootX);
        const maxBX = Math.max(lBootX, rBootX);
        if (b.x > minBX + 1.5 && b.x < maxBX - 1.5 && (maxBX - minBX) >= 8) {
          b.goalNote = 'ПРОБИЛ ЗАЩИТНИКУ МЕЖДУ НОГ!';
        }
      }
    }
  }

  updateHUD();
}

function triggerGameOver() {
  game.state = 'gameover';
  game.hitstopTimer = 0;
  game.player.charging = false;
  finalGoals.textContent = String(game.goals);
  finalBestStreak.textContent = String(game.bestStreak);
  finalRecord.textContent = String(game.record);
  eventBanner.classList.add('hidden');
  gameOverOverlay.classList.remove('hidden');
  updateHUD();
}
/* === КОНЕЦ ЧАСТИ 2 ИЗ 3 === */
/* === ЧАСТЬ 3 ИЗ 3 (вставить сразу после Части 2) === */

