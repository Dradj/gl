/* entities.js — Анатомия и визуальные модели игроков, защитников и вратаря.
 * Загружать после предыдущего файла в порядке, указанном в index.html.
 */

/* =========================================================================
   АНАТОМИЧЕСКИЙ 2.5D-ВРАТАРЬ (14 КАПСУЛ КОНЕЧНОСТЕЙ)
   ========================================================================= */
function buildGoalkeeperAnatomy(gk) {
  const t = performance.now() * 0.006;
  const spd = hypot(gk.vx, gk.vy);
  const stepSwing = (gk.pose === 'shuffle' || gk.pose === 'rush_kblock') ? Math.sin(t * 2.2) * 3.5 : 0;

  let targetTilt = 0;
  if (gk.pose === 'dive') {
    const prog = clamp(1 - gk.poseTimer / Math.max(0.1, gk.poseDuration), 0, 1);
    const diveEase = Math.sin(Math.min(1, prog * 1.35) * Math.PI * 0.5);
    const highFactor = clamp((gk.targetZ - 20) / 36, 0, 1);
    targetTilt = gk.diveDir * lerp(0.55, 1.24 - highFactor * 0.22, diveEase);
  } else if (gk.pose === 'split_leg') {
    targetTilt = gk.diveDir * 0.22;
  } else if (gk.pose === 'wrong_footed') {
    targetTilt = gk.diveDir * 0.34;
  } else if (gk.pose === 'smother') {
    targetTilt = (gk.diveDir || 1) * 0.85;
  } else if (Math.abs(gk.vx) > 15) {
    targetTilt = clamp(gk.vx / 260, -0.18, 0.18);
  }
  gk.bodyTilt = lerp(gk.bodyTilt, targetTilt, 0.28);

  const sinT = Math.sin(gk.bodyTilt);
  const cosT = Math.cos(gk.bodyTilt);
  const upX = sinT;
  const upZ = cosT;
  const rightX = cosT;
  const rightZ = -sinT;

  let crouch = 0;
  if (gk.pose === 'set_stance') crouch = 3.0;
  else if (gk.pose === 'rush_kblock') crouch = 4.5;
  else if (gk.pose === 'split_leg') crouch = 7.5;
  else if (gk.pose === 'smother') crouch = 9.0;

  const pelvisX = gk.x;
  const pelvisY = gk.y;
  const pelvisZ = Math.max(5, 17 - crouch + gk.z);

  const torsoLen = 15.5;
  const chestX = pelvisX + upX * torsoLen;
  const chestY = pelvisY;
  const chestZ = Math.max(6, pelvisZ + upZ * torsoLen);

  const headX = chestX + upX * 6.8;
  const headY = chestY;
  const headZ = Math.max(7, chestZ + upZ * 6.8);

  const shoulderHalf = 8.2;
  const hipHalf = 5.4;

  const lShoulder = { x: chestX - rightX * shoulderHalf, y: chestY, z: chestZ - rightZ * shoulderHalf };
  const rShoulder = { x: chestX + rightX * shoulderHalf, y: chestY, z: chestZ + rightZ * shoulderHalf };
  const lHip = { x: pelvisX - rightX * hipHalf, y: pelvisY, z: pelvisZ - rightZ * hipHalf };
  const rHip = { x: pelvisX + rightX * hipHalf, y: pelvisY, z: pelvisZ + rightZ * hipHalf };

  let lFoot = { x: gk.x - 6.8, y: gk.y + stepSwing * 0.4, z: Math.max(0, gk.z * 0.82) };
  let rFoot = { x: gk.x + 6.8, y: gk.y - stepSwing * 0.4, z: Math.max(0, gk.z * 0.82) };

  if (gk.pose === 'set_stance') {
    lFoot = { x: gk.x - 10.5, y: gk.y + 1.5, z: 0 };
    rFoot = { x: gk.x + 10.5, y: gk.y + 1.5, z: 0 };
  } else if (gk.pose === 'rush_kblock') {
    lFoot = { x: gk.x - 13.5, y: gk.y + 4, z: 0 };
    rFoot = { x: gk.x + 13.5, y: gk.y + 4, z: 0 };
  } else if (gk.pose === 'split_leg') {
    const prog = clamp(1 - gk.poseTimer / Math.max(0.1, gk.poseDuration), 0, 1);
    const reach = Math.sin(Math.min(1, prog * 1.5) * Math.PI * 0.5) * 24;
    if (gk.diveDir < 0) {
      lFoot = { x: gk.x - 9 - reach, y: gk.y + 3, z: 2.5 };
      rFoot = { x: gk.x + 8, y: gk.y - 1, z: 0 };
    } else {
      rFoot = { x: gk.x + 9 + reach, y: gk.y + 3, z: 2.5 };
      lFoot = { x: gk.x - 8, y: gk.y - 1, z: 0 };
    }
  } else if (gk.pose === 'dive') {
    const kickZ = clamp(gk.z + Math.abs(sinT) * 11, 2, 28);
    lFoot = { x: pelvisX - upX * 15 - rightX * 4.5, y: gk.y - 1, z: Math.max(1.5, kickZ - rightZ * 3) };
    rFoot = { x: pelvisX - upX * 15 + rightX * 4.5, y: gk.y + 1, z: Math.max(1.5, kickZ + rightZ * 3) };
  } else if (gk.pose === 'smother') {
    const d = gk.diveDir || 1;
    lFoot = { x: pelvisX - d * 15, y: gk.y - 3, z: 2 };
    rFoot = { x: pelvisX - d * 13, y: gk.y + 2, z: 2 };
  } else if (gk.pose === 'wrong_footed') {
    lFoot = { x: gk.x - 8 + gk.diveDir * 4, y: gk.y + 1, z: 0 };
    rFoot = { x: gk.x + 8 + gk.diveDir * 4, y: gk.y - 1, z: 0 };
  } else if (spd > 15) {
    lFoot.z = Math.max(0, Math.sin(t * 2.2) * 2.5);
    rFoot.z = Math.max(0, -Math.sin(t * 2.2) * 2.5);
  }

  const lKnee = {
    x: (lHip.x + lFoot.x) * 0.5 - 1.5,
    y: (lHip.y + lFoot.y) * 0.5 + 2.2,
    z: (lHip.z + lFoot.z) * 0.5 + 1.5
  };
  const rKnee = {
    x: (rHip.x + rFoot.x) * 0.5 + 1.5,
    y: (rHip.y + rFoot.y) * 0.5 + 2.2,
    z: (rHip.z + rFoot.z) * 0.5 + 1.5
  };

  const MAX_ARM_LEN = 21.5;
  let lHand = { x: lShoulder.x - 6.5, y: gk.y + 3, z: chestZ - 6 };
  let rHand = { x: rShoulder.x + 6.5, y: gk.y + 3, z: chestZ - 6 };

  const reachArmToward = (sh, tx, ty, tz, sideSign) => {
    const dx = tx - sh.x;
    const dy = ty - sh.y;
    const dz = tz - sh.z;
    const d = hypot3(dx, dy, dz) || 1;
    const clampedLen = Math.min(MAX_ARM_LEN, Math.max(10, d));
    return {
      x: sh.x + (dx / d) * clampedLen,
      y: sh.y + (dy / d) * clampedLen,
      z: Math.max(2, sh.z + (dz / d) * clampedLen + sideSign * 0.5)
    };
  };

  if (gk.pose === 'set_stance') {
    lHand = { x: gk.x - 14.5, y: gk.y + 4, z: chestZ - 4.5 };
    rHand = { x: gk.x + 14.5, y: gk.y + 4, z: chestZ - 4.5 };
  } else if (gk.pose === 'rush_kblock') {
    lHand = { x: gk.x - 18.5, y: gk.y + 6, z: 11 };
    rHand = { x: gk.x + 18.5, y: gk.y + 6, z: 11 };
  } else if (gk.pose === 'smother') {
    const d = gk.diveDir || 1;
    lHand = reachArmToward(lShoulder, gk.targetX, gk.y + 10, 4, -1);
    rHand = reachArmToward(rShoulder, gk.targetX + d * 4, gk.y + 10, 5, 1);
  } else if (gk.pose === 'dive' || gk.pose === 'high_reach') {
    const leadOffset = gk.diveDir * 3.5;
    if (gk.diveDir <= 0) {
      lHand = reachArmToward(lShoulder, gk.targetX + leadOffset, gk.y + 3, gk.targetZ, 0);
      rHand = reachArmToward(rShoulder, gk.targetX + 5, gk.y + 3, Math.max(6, gk.targetZ - 6), 0);
    } else {
      rHand = reachArmToward(rShoulder, gk.targetX + leadOffset, gk.y + 3, gk.targetZ, 0);
      lHand = reachArmToward(lShoulder, gk.targetX - 5, gk.y + 3, Math.max(6, gk.targetZ - 6), 0);
    }
  } else if (gk.pose === 'split_leg') {
    lHand = { x: lShoulder.x - 14, y: gk.y + 4, z: chestZ - 1 };
    rHand = { x: rShoulder.x + 14, y: gk.y + 4, z: chestZ - 1 };
  } else if (gk.pose === 'wrong_footed') {
    lHand = { x: lShoulder.x - 8 + gk.diveDir * 5, y: gk.y + 3, z: chestZ - 7 };
    rHand = { x: rShoulder.x + 8 + gk.diveDir * 5, y: gk.y + 3, z: chestZ - 7 };
  }

  const lElbow = {
    x: (lShoulder.x + lHand.x) * 0.5 - 2.0,
    y: (lShoulder.y + lHand.y) * 0.5 + 1.2,
    z: (lShoulder.z + lHand.z) * 0.5 - 1.2
  };
  const rElbow = {
    x: (rShoulder.x + rHand.x) * 0.5 + 2.0,
    y: (rShoulder.y + rHand.y) * 0.5 + 1.2,
    z: (rShoulder.z + rHand.z) * 0.5 - 1.2
  };

  const capsules = [
    { part: 'torso', label: 'корпусом', a: { x: pelvisX, y: pelvisY, z: pelvisZ }, b: { x: chestX, y: chestY, z: chestZ }, r: 6.4 },
    { part: 'head', label: 'головой', a: { x: headX, y: headY, z: headZ - 1 }, b: { x: headX, y: headY, z: headZ + 1.5 }, r: 4.9 },
    { part: 'arm_l1', label: 'рукой', a: lShoulder, b: lElbow, r: 2.9 },
    { part: 'arm_l2', label: 'предплечьем', a: lElbow, b: lHand, r: 2.8 },
    { part: 'glove_l', label: 'перчаткой', a: lHand, b: lHand, r: 4.9 },
    { part: 'arm_r1', label: 'рукой', a: rShoulder, b: rElbow, r: 2.9 },
    { part: 'arm_r2', label: 'предплечьем', a: rElbow, b: rHand, r: 2.8 },
    { part: 'glove_r', label: 'перчаткой', a: rHand, b: rHand, r: 4.9 },
    { part: 'leg_l1', label: 'бедром', a: lHip, b: lKnee, r: 3.5 },
    { part: 'leg_l2', label: 'ногой', a: lKnee, b: lFoot, r: 3.2 },
    { part: 'boot_l', label: 'ногой', a: lFoot, b: lFoot, r: 4.1 },
    { part: 'leg_r1', label: 'бедром', a: rHip, b: rKnee, r: 3.5 },
    { part: 'leg_r2', label: 'ногой', a: rKnee, b: rFoot, r: 3.2 },
    { part: 'boot_r', label: 'ногой', a: rFoot, b: rFoot, r: 4.1 }
  ];

  gk.parts = {
    pelvis: { x: pelvisX, y: pelvisY, z: pelvisZ },
    chest: { x: chestX, y: chestY, z: chestZ },
    head: { x: headX, y: headY, z: headZ },
    lShoulder, rShoulder, lElbow, rElbow, lHand, rHand,
    lHip, rHip, lKnee, rKnee, lFoot, rFoot,
    capsules
  };
}

/* =========================================================================
   2.5D-ГУМАНОИД СОПЕРНИКА С ДЕТАЛЬНОЙ ФИЗИКОЙ НОГ (РУКИ — ТОЛЬКО ВИЗУАЛ)
   ========================================================================= */
function updateDefenderHumanoid(def, dt) {
  const b = game.ball;
  const spd = hypot(def.vx, def.vy);
  const ang = Number.isFinite(def.facingAngle) ? def.facingAngle : Math.PI / 2;
  const fx = Math.cos(ang);
  const fy = Math.sin(ang);
  // Правый вектор относительно взгляда защитника
  const rx = -fy;
  const ry = fx;

  // Проекции скорости на оси тела (вперёд/назад и приставной шаг вбок)
  const fwdVel = def.vx * fx + def.vy * fy;
  const latVel = def.vx * rx + def.vy * ry;

  // Фаза бегового/приставного шага зависит от реального перемещения по газону (без скольжения!)
  if (def.tackleState === 'idle') {
    const cycleRate = clamp(spd * 0.082, 0, 17);
    def.strideCycle = (def.strideCycle || 0) + cycleRate * dt;
  }

  const phase = def.strideCycle || 0;
  const sinP = Math.sin(phase);
  const cosP = Math.cos(phase);

  // Базовые высоты и наклон корпуса
  let pelvisZ = 14.5;
  let leanFwd = clamp(fwdVel / 220, -0.15, 0.25) * 5.0;
  let leanSide = clamp(latVel / 190, -0.25, 0.25) * 4.0;

  if (def.aiMode === 'jockey' && spd < 130 && def.tackleState === 'idle') {
    pelvisZ = 12.6; // Низкая заряженная стойка защитника
    leanFwd += 2.2;
  }
  if (def.offBalanceTimer > 0) {
    pelvisZ = 12.2;
    leanSide += Math.sign(def.offBalanceVx || 1) * 5.2;
  }

  if (def.tackleState === 'lunge_windup') {
    const p = 1 - clamp(def.tackleTimer / LUNGE_WINDUP, 0, 1);
    pelvisZ = lerp(14.0, 10.2, p);
    leanFwd = lerp(2.0, -3.5, p); // Глубокий подсед перед взрывным выпадом телом
  } else if (def.tackleState === 'lunge') {
    pelvisZ = 9.4;
    leanFwd = 7.8; // Весь корпус выстреливает вперёд в низком выпаде
  } else if (def.tackleState === 'lunge_recover') {
    const p = 1 - clamp(def.tackleTimer / LUNGE_RECOVER, 0, 1);
    pelvisZ = lerp(9.8, 13.8, p);
    leanFwd = lerp(6.0, 2.0, p);
  } else if (def.tackleState === 'windup') {
    pelvisZ = 11.0;
    leanFwd = -3.0;
  } else if (def.tackleState === 'slide') {
    pelvisZ = 4.6;
    leanFwd = -5.5; // В подкате корпус ложится назад, ноги летят вперёд
  } else if (def.tackleState === 'recover') {
    pelvisZ = 8.2;
    leanFwd = 1.5;
  }

  const pelvis = { x: def.x, y: def.y, z: pelvisZ };
  const chest = {
    x: def.x + fx * leanFwd + rx * leanSide,
    y: def.y + fy * leanFwd + ry * leanSide,
    z: pelvisZ + (def.tackleState === 'slide' ? 5.5 : 12.0)
  };
  const head = {
    x: chest.x + fx * 1.8,
    y: chest.y + fy * 1.8,
    z: chest.z + (def.tackleState === 'slide' ? 4.2 : 6.0)
  };

  const hipHalf = 5.2;
  const shoulderHalf = 8.4;

  const lHip = { x: pelvis.x - rx * hipHalf, y: pelvis.y - ry * hipHalf, z: pelvis.z };
  const rHip = { x: pelvis.x + rx * hipHalf, y: pelvis.y + ry * hipHalf, z: pelvis.z };

  const lShoulder = { x: chest.x - rx * shoulderHalf, y: chest.y - ry * shoulderHalf, z: chest.z - 1.0 };
  const rShoulder = { x: chest.x + rx * shoulderHalf, y: chest.y + ry * shoulderHalf, z: chest.z - 1.0 };

  // ---------------- НОГИ СОПЕРНИКА (ГЛАВНЫЙ ГЕЙМПЛЕЙНЫЙ ЭЛЕМЕНТ) ----------------
  // sideSign: -1 = левая нога, +1 = правая нога
  const buildLeg = (hip, sideSign, legSin, legCos) => {
    let ankleX = hip.x + rx * sideSign * 2.2;
    let ankleY = hip.y + ry * sideSign * 2.2;
    let ankleZ = 1.6;
    let toeDirX = fx;
    let toeDirY = fy;
    let kneeLiftZ = 7.2;
    let kneeFwdBias = 3.2;
    let kneeSideBias = sideSign * 1.6;

    const isAttackLeg = (def.lungeFootSide || 1) === sideSign;

    if (def.tackleState === 'lunge_windup') {
      const p = 1 - clamp(def.tackleTimer / LUNGE_WINDUP, 0, 1);
      if (isAttackLeg) {
        // Заряжаемая ударная нога чуть подбирается под корпус с поднятым коленом
        ankleX = def.x + fx * lerp(2, -3.5, p) + rx * sideSign * 5.8;
        ankleY = def.y + fy * lerp(2, -3.5, p) + ry * sideSign * 5.8;
        ankleZ = 1.6 + p * 3.8;
        kneeLiftZ = 8.5 + p * 3.0;
        kneeFwdBias = 5.0;
      } else {
        // Опорная нога жёстко упирается сзади для толчка всем телом
        ankleX = def.x - fx * (5.5 + p * 3.5) + rx * sideSign * 6.8;
        ankleY = def.y - fy * (5.5 + p * 3.5) + ry * sideSign * 6.8;
        ankleZ = 1.4;
      }
    } else if (def.tackleState === 'lunge') {
      // ВЫПАД ТЕЛОМ: всё тело летит вперёд + ведущая ударная нога далеко выброшена перед корпусом!
      const p = 1 - clamp(def.tackleTimer / LUNGE_DURATION, 0, 1);
      const thrust = Math.sin(Math.min(1, p * 1.45) * Math.PI * 0.5);
      if (isAttackLeg) {
        const reach = lerp(9.0, 20.5, thrust);
        ankleX = def.x + fx * reach + rx * sideSign * 2.0;
        ankleY = def.y + fy * reach + ry * sideSign * 2.0;
        ankleZ = 2.0;
        kneeLiftZ = 5.4;
        kneeFwdBias = 4.5;
        kneeSideBias = sideSign * 0.8;
      } else {
        // Задняя опорная нога остаётся позади в низкой растяжке для баланса и быстрого возврата
        const trail = lerp(7.0, 13.5, thrust);
        ankleX = def.x - fx * trail + rx * sideSign * 6.5;
        ankleY = def.y - fy * trail + ry * sideSign * 6.5;
        ankleZ = 1.5;
        kneeLiftZ = 4.8;
        kneeFwdBias = -2.0;
      }
    } else if (def.tackleState === 'lunge_recover') {
      // БЫСТРОЕ ВОССТАНОВЛЕНИЕ: упругая подтяжка передней ноги обратно в широкую стойку за 0.15с!
      const rem = clamp(def.tackleTimer / LUNGE_RECOVER, 0, 1);
      if (isAttackLeg) {
        const reach = lerp(2.5, 17.0, rem * rem);
        ankleX = def.x + fx * reach + rx * sideSign * lerp(6.8, 2.2, rem);
        ankleY = def.y + fy * reach + ry * sideSign * lerp(6.8, 2.2, rem);
        ankleZ = 1.6 + Math.sin(rem * Math.PI) * 2.2;
      } else {
        const trail = lerp(1.5, 11.0, rem);
        ankleX = def.x - fx * trail + rx * sideSign * 7.0;
        ankleY = def.y - fy * trail + ry * sideSign * 7.0;
        ankleZ = 1.5;
      }
    } else if (def.tackleState === 'slide') {
      if (isAttackLeg) {
        ankleX = def.x + fx * 22.5 + rx * sideSign * 1.8;
        ankleY = def.y + fy * 22.5 + ry * sideSign * 1.8;
        ankleZ = 1.8;
        kneeLiftZ = 3.2;
      } else {
        // Вторая нога согнута под собой в подкате
        ankleX = def.x + fx * 5.0 + rx * sideSign * 6.5;
        ankleY = def.y + fy * 5.0 + ry * sideSign * 6.5;
        ankleZ = 1.6;
        kneeLiftZ = 3.5;
        kneeSideBias = sideSign * 4.5;
      }
    } else if (def.tackleState === 'recover') {
      ankleX = def.x + fx * (sideSign * 3.5) + rx * sideSign * 7.2;
      ankleY = def.y + fy * (sideSign * 3.5) + ry * sideSign * 7.2;
      ankleZ = 1.5;
      kneeLiftZ = 5.0;
    } else {
      // Свободное движение / бег / плассирование в стойке
      const runBlend = clamp(spd / 135, 0, 1);
      // Ширина постановки стоп: в плассировании ноги расставлены шире (~15.5 px между бутсами -> реальное окно для прокидки между ног!)
      const stanceHalf = (def.aiMode === 'jockey' || spd < 75) ? 7.8 : 5.8;
      const strideAmp = lerp(2.0, 10.8, runBlend);

      const moveDir = spd > 14 ? safeNorm(def.vx, def.vy, fx, fy) : { x: fx, y: fy };
      const swingOffset = legSin * strideAmp;
      const lift = Math.max(0, legCos) * 4.6 * runBlend;

      ankleX = def.x + rx * sideSign * stanceHalf + moveDir.x * swingOffset;
      ankleY = def.y + ry * sideSign * stanceHalf + moveDir.y * swingOffset;
      ankleZ = 1.5 + lift;

      // Если защитник пойман на противоходе — внешняя опорная нога «залипает» шире в стороне заноса
      if (def.offBalanceTimer > 0) {
        const slideSign = Math.sign(def.offBalanceVx || 1);
        ankleX += slideSign * 3.5;
      }

      // Активная работа ближней ногой в плотном плассировании: когда открытый мяч совсем рядом спереди (< 26 px), бутса слегка перекрывает линию
      const dBall = hypot(b.x - hip.x, b.y - hip.y);
      if ((b.attached || b.knockOn) && dBall < 27 && spd < 130) {
        const toBx = b.x - def.x;
        const toBy = b.y - def.y;
        const frontDot = (toBx * fx + toBy * fy) / (hypot(toBx, toBy) || 1);
        const sideDot = toBx * rx + toBy * ry;
        if (frontDot > 0.35 && sideDot * sideSign >= -2) {
          const reachFrac = clamp((27 - dBall) / 18, 0, 1) * 0.55;
          ankleX = lerp(ankleX, b.x, reachFrac);
          ankleY = lerp(ankleY, b.y, reachFrac);
        }
      }

      if (spd > 35 && fwdVel > 20) {
        toeDirX = lerp(fx, moveDir.x, 0.55);
        toeDirY = lerp(fy, moveDir.y, 0.55);
        const tn = safeNorm(toeDirX, toeDirY, fx, fy);
        toeDirX = tn.x;
        toeDirY = tn.y;
      }
      kneeLiftZ = 6.8 + lift * 0.55;
      kneeFwdBias = 3.4 + Math.max(0, legSin) * 2.5 * runBlend;
    }

    const knee = {
      x: (hip.x + ankleX) * 0.5 + fx * kneeFwdBias + rx * kneeSideBias,
      y: (hip.y + ankleY) * 0.5 + fy * kneeFwdBias + ry * kneeSideBias,
      z: Math.max(2.8, (hip.z + ankleZ) * 0.5 * 0.72 + kneeLiftZ * 0.45)
    };

    const bootLen = (def.tackleState === 'lunge' && isAttackLeg) ? 6.4 : 5.4;
    const toe = {
      x: ankleX + toeDirX * bootLen,
      y: ankleY + toeDirY * bootLen,
      z: Math.max(1.2, ankleZ - 0.3)
    };

    return { hip, knee, ankle: { x: ankleX, y: ankleY, z: ankleZ }, toe, isAttackLeg };
  };

  const leftLeg = buildLeg(lHip, -1, sinP, cosP);
  const rightLeg = buildLeg(rHip, 1, -sinP, -cosP);

  // ---------------- РУКИ СОПЕРНИКА (СТРОГО ВИЗУАЛЬНЫЕ, БЕЗ КОЛЛИЗИЙ!) ----------------
  const buildVisualArm = (shoulder, sideSign, armSin) => {
    const runBlend = clamp(spd / 140, 0, 1);
    let spread = (def.aiMode === 'jockey' || def.tackleState !== 'idle') ? 5.8 : 3.6;
    let fwdSwing = armSin * (3.5 + runBlend * 6.0);
    let handZ = shoulder.z - 7.5;

    if (def.tackleState === 'lunge') {
      // В выпаде руки уходят широко в стороны-назад для баланса корпуса
      spread = 8.5;
      fwdSwing = ((def.lungeFootSide || 1) === sideSign) ? -5.5 : 4.5;
      handZ = shoulder.z - 4.0;
    } else if (def.tackleState === 'slide') {
      spread = 9.0;
      fwdSwing = -4.0;
      handZ = 4.5;
    }

    const elbow = {
      x: shoulder.x + rx * sideSign * (spread * 0.65) + fx * (fwdSwing * 0.45),
      y: shoulder.y + ry * sideSign * (spread * 0.65) + fy * (fwdSwing * 0.45),
      z: (shoulder.z + handZ) * 0.5
    };
    const hand = {
      x: shoulder.x + rx * sideSign * spread + fx * fwdSwing,
      y: shoulder.y + ry * sideSign * spread + fy * fwdSwing,
      z: Math.max(2.0, handZ)
    };
    return { shoulder, elbow, hand };
  };

  const leftArm = buildVisualArm(lShoulder, -1, -sinP);
  const rightArm = buildVisualArm(rShoulder, 1, sinP);

  // ФИЗИЧЕСКИЕ 3D-КАПСУЛЫ ТОЛЬКО ДЛЯ НОГ (отбор и низовой блок) И ТОРСА (блок ударов средней высоты)
  const legCapsules = [
    { side: 'L', part: 'boot', a: leftLeg.ankle, b: leftLeg.toe, r: 4.1 },
    { side: 'L', part: 'shin', a: leftLeg.knee, b: leftLeg.ankle, r: 3.4 },
    { side: 'L', part: 'thigh', a: leftLeg.hip, b: leftLeg.knee, r: 3.6 },
    { side: 'R', part: 'boot', a: rightLeg.ankle, b: rightLeg.toe, r: 4.1 },
    { side: 'R', part: 'shin', a: rightLeg.knee, b: rightLeg.ankle, r: 3.4 },
    { side: 'R', part: 'thigh', a: rightLeg.hip, b: rightLeg.knee, r: 3.6 }
  ];

  const torsoCapsule = { a: pelvis, b: chest, r: 6.2 };

  def.rig = {
    fx, fy, rx, ry,
    pelvis, chest, head,
    lShoulder, rShoulder,
    leftLeg, rightLeg,
    leftArm, rightArm,
    legCapsules,
    torsoCapsule
  };
}

/* =========================================================================
   УПРОЩЁННАЯ ГУМАНОИДНАЯ МОДЕЛЬ НАШЕГО ИГРОКА (ПОД БУДУЩИЙ СПРАЙТ)
   ========================================================================= */
function updatePlayerHumanoid(p, b, dt) {
  const spd = hypot(p.vx, p.vy);
  if (p.kickSwingTimer > 0) {
    p.kickSwingTimer = Math.max(0, p.kickSwingTimer - dt);
  }
  p.strideCycle = (p.strideCycle || 0) + clamp(spd * 0.088, 0, 18) * dt;

  const ang = Number.isFinite(p.facingAngle) ? p.facingAngle : -Math.PI / 2;
  const fx = Math.cos(ang);
  const fy = Math.sin(ang);
  const rx = -fy;
  const ry = fx;

  const runBlend = clamp(spd / 145, 0, 1);
  const sinP = Math.sin(p.strideCycle);
  const cosP = Math.cos(p.strideCycle);

  const lean = (b.knockOn ? 5.2 : runBlend * 3.8) - (p.charging ? clamp(p.chargeTime / 0.85, 0, 1) * 2.5 : 0);
  const pelvis = { x: p.x, y: p.y, z: 14.0 };
  const chest = { x: p.x + fx * lean, y: p.y + fy * lean, z: 26.0 };
  const head = { x: chest.x + fx * 1.4, y: chest.y + fy * 1.4, z: 32.2 };

  const hipHalf = 4.6;
  const shoulderHalf = 7.6;

  const lHip = { x: pelvis.x - rx * hipHalf, y: pelvis.y - ry * hipHalf, z: pelvis.z };
  const rHip = { x: pelvis.x + rx * hipHalf, y: pelvis.y + ry * hipHalf, z: pelvis.z };
  const lShoulder = { x: chest.x - rx * shoulderHalf, y: chest.y - ry * shoulderHalf, z: chest.z - 1.0 };
  const rShoulder = { x: chest.x + rx * shoulderHalf, y: chest.y + ry * shoulderHalf, z: chest.z - 1.0 };

  const moveDir = spd > 15 ? safeNorm(p.vx, p.vy, fx, fy) : { x: fx, y: fy };
  const strideAmp = lerp(1.5, 9.8, runBlend);

  // Левая (опорная) нога
  const lSwing = sinP * strideAmp;
  const lLift = Math.max(0, cosP) * 4.0 * runBlend;
  const lAnkle = {
    x: p.x - rx * 5.0 + moveDir.x * (p.charging ? 2.5 : lSwing),
    y: p.y - ry * 5.0 + moveDir.y * (p.charging ? 2.5 : lSwing),
    z: 1.5 + (p.charging ? 0 : lLift)
  };
  const lToe = { x: lAnkle.x + fx * 4.8, y: lAnkle.y + fy * 4.8, z: 1.3 };

  // Правая (ударная / ведущая) нога: наглядно отводится назад при наборе силы удара и бьёт вперёд при выстреле!
  let rAnkleX = p.x + rx * 5.0 - moveDir.x * lSwing;
  let rAnkleY = p.y + ry * 5.0 - moveDir.y * lSwing;
  let rAnkleZ = 1.5 + Math.max(0, -cosP) * 4.0 * runBlend;

  if (p.charging) {
    const chargeFrac = clamp(p.chargeTime / 0.85, 0, 1);
    const backPull = 5.5 + chargeFrac * 9.5;
    rAnkleX = p.x + rx * 5.4 - fx * backPull;
    rAnkleY = p.y + ry * 5.4 - fy * backPull;
    rAnkleZ = 2.5 + chargeFrac * 5.5;
  } else if (p.kickSwingTimer > 0) {
    const kProg = p.kickSwingTimer / 0.18;
    const fwdFollow = Math.sin(kProg * Math.PI * 0.5) * 12.5;
    rAnkleX = p.x + rx * 4.2 + fx * fwdFollow;
    rAnkleY = p.y + ry * 4.2 + fy * fwdFollow;
    rAnkleZ = 2.0 + fwdFollow * 0.35;
  }

  const rAnkle = { x: rAnkleX, y: rAnkleY, z: rAnkleZ };
  const rToe = { x: rAnkle.x + fx * 5.0, y: rAnkle.y + fy * 5.0, z: Math.max(1.3, rAnkle.z - 0.3) };

  // Визуальные руки игрока (без коллизий)
  const armSwing = (p.charging ? 4.5 : sinP * (3.0 + runBlend * 5.2));
  const lHand = {
    x: lShoulder.x - rx * 3.2 - fx * armSwing,
    y: lShoulder.y - ry * 3.2 - fy * armSwing,
    z: chest.z - 7.0
  };
  const rHand = {
    x: rShoulder.x + rx * 3.2 + fx * armSwing,
    y: rShoulder.y + ry * 3.2 + fy * armSwing,
    z: chest.z - 7.0
  };

  p.rig = {
    fx, fy, rx, ry,
    pelvis, chest, head,
    lHip, rHip, lAnkle, lToe, rAnkle, rToe,
    lShoulder, rShoulder, lHand, rHand
  };
}

