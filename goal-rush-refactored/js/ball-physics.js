/* ball-physics.js — Удары, проброс мяча, столкновения и взаимодействия с вратарём.
 * Загружать после предыдущего файла в порядке, указанном в index.html.
 */

/* =========================================================================
   ПРЯМЫЕ СОЧНЫЕ 3D-УДАРЫ (БЕЗ ПОДКРУТКИ), ПРОБРОС И УКРЫТИЕ МЯЧА
   ========================================================================= */
function getShotSpreadRad() {
  const p = game.player;
  const chargeFrac = clamp(p.chargeTime / 0.85, 0, 1);
  const speedFrac = clamp(hypot(p.vx, p.vy) / 260, 0, 1.3);
  return 0.018 + chargeFrac * 0.10 + speedFrac * 0.085;
}

// Расчёт стартовых параметров ПРЯМОГО 3D-удара (z в пикселях: 0 = газон, 58 = перекладина)
function computeShotProfile(chargeTime, startX, startY, aimAngle) {
  const frac = clamp(chargeTime / 0.85, 0.08, 1.0);
  const shotSpeed = 440 + frac * 435; // Пушечная скорость до 875 px/s

  const vyEst = Math.sin(aimAngle) * shotSpeed;
  const distToGoalY = Math.max(55, startY - GOAL_Y);
  const tFlight = vyEst < -95 ? clamp(distToGoalY / (-vyEst), 0.12, 0.68) : 0.34;

  let targetGoalZ = 0;
  if (frac < 0.38) {
    targetGoalZ = (frac / 0.38) * 10.5;
  } else if (frac <= 0.85) {
    const mid = (frac - 0.38) / 0.47;
    targetGoalZ = 11.5 + Math.pow(mid, 0.94) * 42.0;
  } else {
    const over = (frac - 0.85) / 0.15;
    targetGoalZ = 54.5 + over * 22.0;
  }

  let vz = (targetGoalZ + 0.5 * BALL_GRAVITY * tFlight * tFlight) / tFlight;
  if (frac < 0.22) {
    vz = frac * 24;
  }

  return { frac, shotSpeed, vz, targetGoalZ, tFlight };
}

function beginShotCharge() {
  if (game.state !== 'playing' || controlsModalOpen) return;
  const p = game.player;
  const b = game.ball;
  if (!b.attached || p.charging) return;

  p.charging = true;
  p.chargeTime = 0;
  p.lockedVx = p.vx;
  p.lockedVy = p.vy;

  if ((controlMode === 'cursor' || controlMode === 'hybrid') && mouseCursor.inside) {
    p.aimAngle = Math.atan2(mouseCursor.y - p.y, mouseCursor.x - p.x);
  } else {
    p.aimAngle = p.facingAngle;
  }
}

function releaseShot() {
  const p = game.player;
  const b = game.ball;
  const gk = game.gk;
  if (!p.charging) return;
  p.charging = false;

  if (!b.attached || game.state !== 'playing') {
    p.chargeTime = 0;
    return;
  }

  const startX = p.x + Math.cos(p.aimAngle) * (p.r + b.r + 3);
  const startY = p.y + Math.sin(p.aimAngle) * (p.r + b.r + 3);
  const profile = computeShotProfile(p.chargeTime, startX, startY, p.aimAngle);

  const spread = getShotSpreadRad();
  const angleOffset = (Math.random() * 2 - 1) * spread;
  const finalAngle = p.aimAngle + angleOffset;

  b.attached = false;
  b.isShot = true;
  b.shotPowerFrac = profile.frac;
  b.shotStartX = startX;
  b.shotStartY = startY;
  b.shotPeakZ = 0;
  b.parried = false;
  b.overBar = false;
  b.inGoalNet = false;
  b.netHitDone = false;
  b.goalNote = '';
  b.knockOn = false;
  b.knockOnTimer = 0;
  b.knockOnWallBounced = false;
  b.pushedTimer = 0;

  b.x = startX;
  b.y = startY;
  b.z = 1.5;
  b.vx = Math.cos(finalAngle) * profile.shotSpeed;
  b.vy = Math.sin(finalAngle) * profile.shotSpeed;
  b.vz = profile.vz;

  p.kickSwingTimer = 0.18;

  const distToGk = hypot(gk.x - startX, gk.y - startY);
  gk.reactTimer = clamp(0.065 + (distToGk / 340) * 0.095 - profile.frac * 0.025, 0.055, 0.185);
  gk.shotEvaluated = false;

  for (const def of game.defenders) {
    def.screenChecked = false;
  }

  if (profile.frac > 0.48) {
    game.hitstopTimer = 0.016 + profile.frac * 0.012;
    triggerCameraShake(2.2 + profile.frac * 3.8);
  } else {
    triggerCameraShake(1.1);
  }
  spawnShockwave(startX, startY, profile.frac > 0.6 ? '#fde047' : '#6ee7b7', 18 + profile.frac * 22, 0.20);
  spawnParticles(startX, startY, '#ffffff', 8 + Math.round(profile.frac * 8), 130 + profile.frac * 110);
  if (profile.frac < 0.45) {
    spawnParticles(startX, startY, '#4ade80', 6, 95);
  }

  p.chargeTime = 0;
  playSound('kick', profile.frac);
}

function triggerDash() {
  if (game.state !== 'playing' || controlsModalOpen) return;
  const p = game.player;
  const b = game.ball;
  if (!b.attached || p.charging) return;
  if (dashCooldownEnabled && p.dashCooldown > 0) return;

  p.stridePhase = 0;

  let dx = 0;
  let dy = 0;

  if ((controlMode === 'cursor' || controlMode === 'hybrid') && mouseCursor.inside) {
    dx = mouseCursor.x - b.x;
    dy = mouseCursor.y - b.y;
  } else if (touchStick.active && hypot(touchStick.dx, touchStick.dy) > 0.1) {
    dx = touchStick.dx;
    dy = touchStick.dy;
  } else {
    dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    if (dx === 0 && dy === 0 && hypot(b.orbitX, b.orbitY) > 4) {
      dx = b.orbitX;
      dy = b.orbitY;
    }
  }

  const len = hypot(dx, dy);
  if (len > 0.05) {
    p.dashDirX = dx / len;
    p.dashDirY = dy / len;
  } else {
    p.dashDirX = Math.cos(p.facingAngle);
    p.dashDirY = Math.sin(p.facingAngle);
  }

  b.attached = false;
  b.isShot = false;
  b.knockOn = true;
  b.knockOnTimer = 0;
  b.knockOnWallBounced = false;
  b.pushedTimer = 0.42;
  b.z = 0;
  b.vz = 0;

  b.vx = p.dashDirX * KNOCK_ON_SPEED;
  b.vy = p.dashDirY * KNOCK_ON_SPEED;

  const dotVel = p.vx * p.dashDirX + p.vy * p.dashDirY;
  if (dotVel < 0) {
    p.vx -= p.dashDirX * dotVel * 0.85;
    p.vy -= p.dashDirY * dotVel * 0.85;
  }

  p.dashTimer = 0.42;
  p.dashCooldown = dashCooldownEnabled ? DASH_COOLDOWN : 0;
  p.facingAngle = Math.atan2(p.dashDirY, p.dashDirX);

  playSound('dash');
  spawnParticles(b.x, b.y, '#38bdf8', 8, 115);
}

function getMovementInput() {
  if (touchStick.active) {
    return { x: touchStick.dx, y: touchStick.dy };
  }

  if (controlMode === 'cursor') {
    if (!mouseCursor.inside) return { x: 0, y: 0 };
    const dx = mouseCursor.x - game.player.x;
    const dy = mouseCursor.y - game.player.y;
    const dist = hypot(dx, dy);
    if (dist < 16) return { x: 0, y: 0 };
    const mag = clamp((dist - 16) / 60, 0, 1);
    return { x: (dx / dist) * mag, y: (dy / dist) * mag };
  }

  let ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  let iy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  const len = hypot(ix, iy);
  if (len > 1) {
    ix /= len;
    iy /= len;
  }
  return { x: ix, y: iy };
}

function computeSafeFootOrbit(rawOrbitX, rawOrbitY, maxDeflectRad) {
  const p = game.player;
  let threatX = 0;
  let threatY = 0;
  let nearestDef = null;
  let nearestDist = Infinity;

  for (const def of game.defenders) {
    if (def.tackleState === 'recover') continue;
    const dx = def.x - p.x;
    const dy = def.y - p.y;
    const d = hypot(dx, dy);
    if (d < 78 && d > 0.001) {
      const w = Math.pow(clamp((78 - d) / 50, 0, 1), 1.25);
      threatX += (dx / d) * w;
      threatY += (dy / d) * w;
      if (d < nearestDist) {
        nearestDist = d;
        nearestDef = def;
      }
    }
  }

  const tLen = hypot(threatX, threatY);
  if (tLen < 0.05) {
    return { x: rawOrbitX, y: rawOrbitY, shielding: 0, threatAngle: 0 };
  }

  const tnx = threatX / tLen;
  const tny = threatY / tLen;
  const threatAng = Math.atan2(tny, tnx);
  const strength = clamp(tLen, 0, 1.15);
  const rawLen = hypot(rawOrbitX, rawOrbitY);

  if (rawLen < 3) {
    const standTuck = 12.5 * clamp(strength, 0, 1);
    return {
      x: -tnx * standTuck,
      y: -tny * standTuck,
      shielding: clamp(strength, 0, 1),
      threatAngle: threatAng
    };
  }

  const ballAng = Math.atan2(rawOrbitY, rawOrbitX);
  const diff = normalizeAngle(ballAng - threatAng);
  const coneRad = 1.90;

  if (Math.abs(diff) >= coneRad) {
    return { x: rawOrbitX, y: rawOrbitY, shielding: 0, threatAngle: threatAng };
  }

  let sideSign = Math.sign(diff);
  if (Math.abs(diff) < 0.09 && nearestDef) {
    const cross = rawOrbitX * (nearestDef.y - p.y) - rawOrbitY * (nearestDef.x - p.x);
    sideSign = cross >= 0 ? -1 : 1;
  }

  const factor = (1 - Math.abs(diff) / coneRad) * clamp(strength, 0, 1);
  const deflect = sideSign * maxDeflectRad * factor;
  const safeAng = normalizeAngle(ballAng + deflect);
  const tuckedLen = Math.max(16.5, rawLen * (1 - 0.22 * factor));

  return {
    x: Math.cos(safeAng) * tuckedLen,
    y: Math.sin(safeAng) * tuckedLen,
    shielding: factor,
    threatAngle: threatAng
  };
}

/* =========================================================================
   КОЛЛИЗИИ НОГ СОПЕРНИКА И АНАТОМИЧЕСКОГО ВРАТАРЯ С МЯЧОМ
   ========================================================================= */
// Проверка непосредственного контакта НОГИ соперника (бутса / голень / бедро) с мячом при отборе
function checkDefenderLegSteal(def, b, p) {
  if (!def.rig || !def.rig.legCapsules) return null;
  const ballCenterZ = b.z + b.r;

  for (const cap of def.rig.legCapsules) {
    const hit = closestPointOnSegment3D(
      b.x, b.y, ballCenterZ,
      cap.a.x, cap.a.y, cap.a.z,
      cap.b.x, cap.b.y, cap.b.z
    );

    if (hit.dist <= b.r + cap.r) {
      // Если мяч укрыт за корпусом игрока, нога защитника не может пройти сквозь центр торса нашего игрока
      if (b.attached) {
        const defToBall = hypot(b.x - def.x, b.y - def.y);
        const defToPlayer = hypot(p.x - def.x, p.y - def.y);
        const legThroughTorso = distPointToSegment2D(p.x, p.y, cap.a.x, cap.a.y, b.x, b.y) < p.r * 0.78;
        if (legThroughTorso && defToBall > defToPlayer + 3.5) {
          continue;
        }
      }
      return { capsule: cap, contact: hit };
    }
  }
  return null;
}

// Sub-stepped проверка попадания летящего удара в НОГИ или ТОРС защитника (руки игнорируются!)
function checkShotDefenderCollision(def, prevX, prevY, prevZ, curX, curY, curZ, ballR) {
  if (!def.rig || def.tackleState === 'recover') return null;

  // Быстрый отсев по 2D-расстоянию
  const minD2D = distPointToSegment2D(def.x, def.y, prevX, prevY, curX, curY);
  if (minD2D > 36) return null;

  const steps = 5;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const sx = lerp(prevX, curX, t);
    const sy = lerp(prevY, curY, t);
    const sz = Math.max(ballR, lerp(prevZ, curZ, t));

    // 1. Сначала проверяем обе физические ноги (бутсы, голени, бёдра) — между ними мяч пролетает в «домик»!
    for (const cap of def.rig.legCapsules) {
      const hit = closestPointOnSegment3D(sx, sy, sz, cap.a.x, cap.a.y, cap.a.z, cap.b.x, cap.b.y, cap.b.z);
      if (hit.dist <= ballR + cap.r) {
        return { type: 'leg', capsule: cap, x: sx, y: sy, z: sz, hit };
      }
    }

    // 2. Затем проверяем торс (на высоте таз..грудь; верховые удары выше груди перелетают защитника)
    const tc = def.rig.torsoCapsule;
    const tHit = closestPointOnSegment3D(sx, sy, sz, tc.a.x, tc.a.y, tc.a.z, tc.b.x, tc.b.y, tc.b.z);
    if (tHit.dist <= ballR + tc.r) {
      return { type: 'torso', capsule: tc, x: sx, y: sy, z: sz, hit: tHit };
    }
  }
  return null;
}

function triggerGoalkeeperShotDecision() {
  const gk = game.gk;
  const b = game.ball;
  gk.shotEvaluated = true;

  if (b.vy >= -25) return;

  const tToPlane = clamp((gk.y - b.y) / (-b.vy), 0.04, 0.82);
  const shotSpeed = hypot(b.vx, b.vy);
  const readJitter = shotSpeed > 680 ? 11 : 6;
  const predX = b.x + b.vx * tToPlane + (Math.random() - 0.5) * readJitter;
  const predZ = Math.max(2, b.z + b.vz * tToPlane - 0.5 * BALL_GRAVITY * tToPlane * tToPlane + (Math.random() - 0.5) * 8);

  const dx = predX - gk.x;
  const absDx = Math.abs(dx);
  const dir = dx >= 0 ? 1 : -1;

  gk.targetX = clamp(predX, GOAL_LEFT - 6, GOAL_RIGHT + 6);
  gk.targetZ = clamp(predZ, 3, CROSSBAR_Z + 8);

  const movingOpposite = Math.abs(gk.vx) > 28 && Math.sign(gk.vx) !== dir && absDx > 14;
  const nearPostFreeze = shotSpeed > 660 && absDx > 16 && absDx < 48 && Math.random() < 0.24;

  if ((movingOpposite && Math.random() < 0.65) || nearPostFreeze) {
    gk.pose = 'wrong_footed';
    gk.poseDuration = 0.42;
    gk.poseTimer = 0.42;
    gk.diveDir = -dir;
    gk.vx = (Math.abs(gk.vx) > 20 ? Math.sign(gk.vx) : -dir) * 44;
    gk.vy = 0;
    gk.vz = 0;
    return;
  }

  if (predZ < 17 && absDx >= 9 && absDx <= 34 && Math.random() < 0.68) {
    gk.pose = 'split_leg';
    gk.poseDuration = 0.40;
    gk.poseTimer = 0.40;
    gk.diveDir = dir;
    gk.vx = dir * clamp(absDx * 3.2, 45, 115);
    gk.vy = 0;
    gk.vz = 0;
    return;
  }

  if (absDx <= 18) {
    gk.pose = 'high_reach';
    gk.poseDuration = 0.38;
    gk.poseTimer = 0.38;
    gk.diveDir = dir;
    gk.vx = clamp(dx * 3.4, -75, 75);
    gk.vy = 0;
    gk.vz = predZ > 36 ? 95 : 0;
    return;
  }

  gk.pose = 'dive';
  gk.diveDir = dir;
  gk.poseDuration = 0.48;
  gk.poseTimer = 0.48;

  const diveSpd = clamp((absDx - 13) / Math.max(0.17, tToPlane), 135, 228);
  gk.vx = dir * diveSpd;
  gk.vy = 0;

  if (predZ > 34) {
    gk.vz = clamp(95 + (predZ - 34) * 3.2, 95, 175);
  } else if (predZ > 18) {
    gk.vz = 48;
  } else {
    gk.vz = 12;
  }
}

function checkBallGoalkeeper3DCollision(prevX, prevY, prevZ, curX, curY, curZ) {
  const gk = game.gk;
  const b = game.ball;
  if (!gk.parts || !gk.parts.capsules) buildGoalkeeperAnatomy(gk);

  const minSegY = Math.min(prevY, curY) - b.r - 12;
  const maxSegY = Math.max(prevY, curY) + b.r + 12;
  if (gk.y < minSegY || gk.y > maxSegY) return null;

  const steps = 6;
  let minClearance = Infinity;

  for (let s = 1; s <= steps; s++) {
    const frac = s / steps;
    const sx = lerp(prevX, curX, frac);
    const sy = lerp(prevY, curY, frac);
    const sz = Math.max(b.r, lerp(prevZ, curZ, frac));

    for (const cap of gk.parts.capsules) {
      const hit = closestPointOnSegment3D(
        sx, sy, sz,
        cap.a.x, cap.a.y, cap.a.z,
        cap.b.x, cap.b.y, cap.b.z
      );
      const sumR = b.r + cap.r;
      const clearance = hit.dist - sumR;
      if (clearance < minClearance) minClearance = clearance;

      if (hit.dist <= sumR) {
        return {
          capsule: cap,
          hitX: sx,
          hitY: sy,
          hitZ: sz,
          contactPoint: hit,
          graze: hit.dist > sumR - 1.35 && hypot(b.vx, b.vy) > 690
        };
      }
    }
  }

  if (!b.goalNote && prevY >= gk.y && curY < gk.y) {
    const tCross = Math.abs(prevY - curY) > 0.001 ? clamp((prevY - gk.y) / (prevY - curY), 0, 1) : 0.5;
    const cx = lerp(prevX, curX, tCross);
    const cz = Math.max(0, lerp(prevZ, curZ, tCross));
    const pts = gk.parts;

    const minFootX = Math.min(pts.lFoot.x, pts.rFoot.x);
    const maxFootX = Math.max(pts.lFoot.x, pts.rFoot.x);
    if (cx > minFootX + 2.5 && cx < maxFootX - 2.5 && cz < pts.pelvis.z + 2) {
      b.goalNote = 'МЕЖДУ НОГ ВРАТАРЯ!';
    } else {
      const activeHand = cx < gk.x ? pts.lHand : pts.rHand;
      const activeFoot = cx < gk.x ? pts.lFoot : pts.rFoot;
      if (Math.abs(cx - activeHand.x) < 18 && cz < activeHand.z - 6 && activeHand.z > 22) {
        b.goalNote = 'ПОД РУКОЙ ВРАТАРЯ!';
      } else if (gk.pose === 'split_leg' && Math.abs(cx - activeFoot.x) < 18 && cz > activeFoot.z + 6 && cz < 34) {
        b.goalNote = 'НАД НОГОЙ ВРАТАРЯ!';
      } else if (minClearance < 5.5) {
        b.goalNote = 'В САНТИМЕТРАХ ОТ ПЕРЧАТКИ!';
      }
    }
  }

  return null;
}

