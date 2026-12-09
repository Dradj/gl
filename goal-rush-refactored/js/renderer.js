/* renderer.js — Canvas-отрисовка поля, игроков, мяча и эффектов.
 * Загружать после предыдущего файла в порядке, указанном в index.html.
 */

/* =========================================================================
   2.5D-ОТРИСОВКА ВЫСОКИХ ВОРОТ, ГУМАНОИДОВ С НОГАМИ/РУКАМИ И ЭФФЕКТОВ
   ========================================================================= */
function renderGoal25DBackAndNet() {
  const topFrontY = GOAL_Y - GOAL_HEIGHT_Z;
  const backGroundY = GOAL_Y - GOAL_DEPTH;
  const backRoofZ = GOAL_HEIGHT_Z * 0.88;
  const topBackY = backGroundY - backRoofZ;

  const shakePhase = Math.sin(performance.now() * 0.055);
  const globalShake = game.netShake > 0 ? shakePhase * 3.5 * game.netShake : 0;

  const netDisplace = (wx, wy, wz) => {
    if (game.netImpactStrength <= 0.01) return { dx: globalShake * 0.4, dy: 0 };
    const dist = hypot3(wx - game.netImpactX, (wy - game.netImpactY) * 1.2, wz - game.netImpactZ);
    const wave = Math.exp(-dist / 36) * game.netImpactStrength;
    const osc = Math.cos((1 - game.netImpactStrength) * 16);
    const pushX = ((wx - WORLD_W / 2) / (GOAL_WIDTH * 0.5)) * 4 * wave * osc;
    const pushY = -11.5 * wave * osc;
    return { dx: pushX + globalShake * 0.4, dy: pushY };
  };

  ctx.save();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.fillRect(GOAL_LEFT, backGroundY, GOAL_WIDTH, GOAL_DEPTH);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(GOAL_LEFT, GOAL_Y + 1);
  ctx.lineTo(GOAL_RIGHT, GOAL_Y + 1);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.52)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(GOAL_LEFT, GOAL_Y);
  ctx.lineTo(GOAL_LEFT + 5, backGroundY);
  ctx.lineTo(GOAL_RIGHT - 5, backGroundY);
  ctx.lineTo(GOAL_RIGHT, GOAL_Y);
  ctx.moveTo(GOAL_LEFT + 5, backGroundY);
  ctx.lineTo(GOAL_LEFT + 5, topBackY);
  ctx.moveTo(GOAL_RIGHT - 5, backGroundY);
  ctx.lineTo(GOAL_RIGHT - 5, topBackY);
  ctx.lineTo(GOAL_LEFT + 5, topBackY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.05;
  const cols = 14;
  const rows = 6;
  for (let c = 0; c <= cols; c++) {
    const u = c / cols;
    const bx = lerp(GOAL_LEFT + 5, GOAL_RIGHT - 5, u);
    ctx.beginPath();
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      const bz = v * backRoofZ;
      const disp = netDisplace(bx, backGroundY, bz);
      const sx = bx + disp.dx;
      const sy = backGroundY - bz + disp.dy;
      if (r === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
  for (let r = 1; r <= rows; r++) {
    const v = r / rows;
    const bz = v * backRoofZ;
    ctx.beginPath();
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const bx = lerp(GOAL_LEFT + 5, GOAL_RIGHT - 5, u);
      const disp = netDisplace(bx, backGroundY, bz);
      const sx = bx + disp.dx;
      const sy = backGroundY - bz + disp.dy;
      if (c === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }

  const drawSideNet = (frontX, backX) => {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.07)';
    ctx.beginPath();
    ctx.moveTo(frontX, GOAL_Y);
    ctx.lineTo(backX, backGroundY);
    ctx.lineTo(backX, topBackY);
    ctx.lineTo(frontX, topFrontY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const f = i / 5;
      ctx.beginPath();
      ctx.moveTo(lerp(frontX, backX, f), lerp(GOAL_Y, backGroundY, f));
      ctx.lineTo(lerp(frontX, backX, f), lerp(topFrontY, topBackY, f));
      ctx.stroke();
    }
    for (let j = 1; j <= 4; j++) {
      const f = j / 5;
      ctx.beginPath();
      ctx.moveTo(frontX, lerp(GOAL_Y, topFrontY, f));
      ctx.lineTo(backX, lerp(backGroundY, topBackY, f));
      ctx.stroke();
    }
  };
  drawSideNet(GOAL_LEFT, GOAL_LEFT + 5);
  drawSideNet(GOAL_RIGHT, GOAL_RIGHT - 5);

  ctx.restore();
}

function renderGoal25DFrontFrame() {
  const topFrontY = GOAL_Y - GOAL_HEIGHT_Z;
  const backGroundY = GOAL_Y - GOAL_DEPTH;
  const backRoofZ = GOAL_HEIGHT_Z * 0.88;
  const topBackY = backGroundY - backRoofZ;

  ctx.save();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.moveTo(GOAL_LEFT, topFrontY);
  ctx.lineTo(GOAL_RIGHT, topFrontY);
  ctx.lineTo(GOAL_RIGHT - 5, topBackY);
  ctx.lineTo(GOAL_LEFT + 5, topBackY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 1;
  for (let c = 1; c < 14; c++) {
    const u = c / 14;
    ctx.beginPath();
    ctx.moveTo(lerp(GOAL_LEFT, GOAL_RIGHT, u), topFrontY);
    ctx.lineTo(lerp(GOAL_LEFT + 5, GOAL_RIGHT - 5, u), topBackY);
    ctx.stroke();
  }
  for (let r = 1; r <= 2; r++) {
    const v = r / 3;
    ctx.beginPath();
    ctx.moveTo(lerp(GOAL_LEFT, GOAL_LEFT + 5, v), lerp(topFrontY, topBackY, v));
    ctx.lineTo(lerp(GOAL_RIGHT, GOAL_RIGHT - 5, v), lerp(topFrontY, topBackY, v));
    ctx.stroke();
  }

  if (game.goalMarker && game.goalMarker.timer > 0) {
    const gm = game.goalMarker;
    const a = clamp(gm.timer / gm.maxTimer, 0, 1);
    const hitScreenY = GOAL_Y - gm.z;
    const pulseR = 9 + (1 - a) * 14;

    ctx.strokeStyle = `rgba(52, 211, 153, ${a * 0.65})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(gm.x, GOAL_Y);
    ctx.lineTo(gm.x, hitScreenY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = `rgba(52, 211, 153, ${a * 0.95})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(gm.x, hitScreenY, pulseR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(250, 204, 21, ${a})`;
    ctx.beginPath();
    ctx.arc(gm.x, hitScreenY, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 7.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(GOAL_LEFT, GOAL_Y);
  ctx.lineTo(GOAL_LEFT, topFrontY);
  ctx.lineTo(GOAL_RIGHT, topFrontY);
  ctx.lineTo(GOAL_RIGHT, GOAL_Y);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5.0;
  ctx.beginPath();
  ctx.moveTo(GOAL_LEFT, GOAL_Y);
  ctx.lineTo(GOAL_LEFT, topFrontY);
  ctx.lineTo(GOAL_RIGHT, topFrontY);
  ctx.lineTo(GOAL_RIGHT, GOAL_Y);
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(GOAL_LEFT, GOAL_Y, 4.2, 0, Math.PI * 2);
  ctx.arc(GOAL_RIGHT, GOAL_Y, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCapsule2D(ax, ay, bx, by, width, fillCol, outlineCol = '#0f172a') {
  ctx.lineCap = 'round';
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = width + 2.4;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();

  ctx.strokeStyle = fillCol;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
}

function renderCompositeGoalkeeper(gk) {
  if (!gk.parts) buildGoalkeeperAnatomy(gk);
  const pts = gk.parts;
  const toSY = (pt) => pt.y - pt.z;

  ctx.save();

  const minX = Math.min(pts.lFoot.x, pts.lHand.x, pts.pelvis.x) - 4;
  const maxX = Math.max(pts.rFoot.x, pts.rHand.x, pts.pelvis.x) + 4;
  const shadowCenterX = (minX + maxX) * 0.5;
  const shadowHalfW = clamp((maxX - minX) * 0.46, 13, 34);
  const shadowAlpha = clamp(0.32 - gk.z * 0.004, 0.14, 0.32);
  ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
  ctx.beginPath();
  ctx.ellipse(shadowCenterX, gk.y + 3, shadowHalfW, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawCapsule2D(pts.lHip.x, toSY(pts.lHip), pts.lKnee.x, toSY(pts.lKnee), 6.4, '#1e293b');
  drawCapsule2D(pts.rHip.x, toSY(pts.rHip), pts.rKnee.x, toSY(pts.rKnee), 6.4, '#1e293b');
  drawCapsule2D(pts.lKnee.x, toSY(pts.lKnee), pts.lFoot.x, toSY(pts.lFoot), 5.2, '#facc15');
  drawCapsule2D(pts.rKnee.x, toSY(pts.rKnee), pts.rFoot.x, toSY(pts.rFoot), 5.2, '#facc15');

  [pts.lFoot, pts.rFoot].forEach((ft) => {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(ft.x, toSY(ft), 4.6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  drawCapsule2D(pts.lHip.x, toSY(pts.lHip), pts.rHip.x, toSY(pts.rHip), 7.5, '#0f172a');
  drawCapsule2D(pts.pelvis.x, toSY(pts.pelvis), pts.chest.x, toSY(pts.chest), 12.2, '#eab308');
  drawCapsule2D(pts.lShoulder.x, toSY(pts.lShoulder), pts.rShoulder.x, toSY(pts.rShoulder), 8.2, '#facc15');

  drawCapsule2D(pts.lShoulder.x, toSY(pts.lShoulder), pts.lElbow.x, toSY(pts.lElbow), 5.2, '#eab308');
  drawCapsule2D(pts.lElbow.x, toSY(pts.lElbow), pts.lHand.x, toSY(pts.lHand), 4.8, '#fde047');
  drawCapsule2D(pts.rShoulder.x, toSY(pts.rShoulder), pts.rElbow.x, toSY(pts.rElbow), 5.2, '#eab308');
  drawCapsule2D(pts.rElbow.x, toSY(pts.rElbow), pts.rHand.x, toSY(pts.rHand), 4.8, '#fde047');

  [pts.lHand, pts.rHand].forEach((hd) => {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(hd.x, toSY(hd), 5.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(hd.x, toSY(hd), 2.1, 0, Math.PI * 2);
    ctx.fill();
  });

  const headSY = toSY(pts.head);
  ctx.fillStyle = '#fed7aa';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(pts.head.x, headSY, 5.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(pts.head.x, headSY - 1.4, 4.5, Math.PI, 0);
  ctx.fill();

  ctx.restore();
}

// 2.5D-отрисовка ЗАЩИТНИКА-ЧЕЛОВЕКА с акцентом на физические ноги, бутсы и видимый выпад телом
function renderDefenderHumanoid(def) {
  if (!def.rig) updateDefenderHumanoid(def, 0);
  const rig = def.rig;
  const toSY = (pt) => pt.y - pt.z * 0.86;

  ctx.save();

  // 1. Телеграф замаха перед ВЫПАДОМ ТЕЛОМ (чёткий оранжево-жёлтый шеврон на газоне)
  if (def.tackleState === 'lunge_windup') {
    const prog = 1 - clamp(def.tackleTimer / LUNGE_WINDUP, 0, 1);
    const reach = 44;
    ctx.save();
    ctx.translate(def.x, def.y);
    ctx.rotate(Math.atan2(def.tackleDirY, def.tackleDirX));
    ctx.fillStyle = `rgba(251, 146, 60, ${0.18 + prog * 0.22})`;
    ctx.beginPath();
    ctx.moveTo(6, -10);
    ctx.lineTo(reach, 0);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(8 + prog * 14, -8);
    ctx.lineTo(22 + prog * 16, 0);
    ctx.lineTo(8 + prog * 14, 8);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Яркий росчерк-шлейф движения при активном ВЫПАДЕ ТЕЛОМ
  if (def.tackleState === 'lunge') {
    const atkLeg = (def.lungeFootSide || 1) < 0 ? rig.leftLeg : rig.rightLeg;
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(def.tackleStartX, def.tackleStartY);
    ctx.lineTo(atkLeg.toe.x, toSY(atkLeg.toe));
    ctx.stroke();
    ctx.restore();
  }

  // 3. Тень на газоне (растягивается под ноги при выпаде/подкате)
  const shadowCX = (rig.leftLeg.ankle.x + rig.rightLeg.ankle.x + def.x) / 3;
  const shadowCY = (rig.leftLeg.ankle.y + rig.rightLeg.ankle.y + def.y) / 3 + 2.5;
  const footSpan = hypot(rig.leftLeg.toe.x - rig.rightLeg.toe.x, rig.leftLeg.toe.y - rig.rightLeg.toe.y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(shadowCX, shadowCY, clamp(10 + footSpan * 0.28, 11, 22), 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Сортируем ноги по глубине экрана Y, чтобы ближняя к камере нога рисовалась поверх дальней
  const legs = [rig.leftLeg, rig.rightLeg].sort((a, b) => a.ankle.y - b.ankle.y);

  const drawDefenderLeg = (leg) => {
    const highlightBoot = (def.tackleState === 'lunge' || def.tackleState === 'slide') && leg.isAttackLeg;
    // Бедро (тёмные шорты)
    drawCapsule2D(leg.hip.x, toSY(leg.hip), leg.knee.x, toSY(leg.knee), 6.2, '#1e293b');
    // Голень (белая гетра с красной полосой у колена)
    drawCapsule2D(leg.knee.x, toSY(leg.knee), leg.ankle.x, toSY(leg.ankle), 4.8, '#f8fafc');
    // Коленный сустав / верхняя кромка гетры
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(leg.knee.x, toSY(leg.knee), 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Бутса (физический сегмент ankle -> toe, которым совершается отбор!)
    drawCapsule2D(
      leg.ankle.x,
      toSY(leg.ankle),
      leg.toe.x,
      toSY(leg.toe),
      5.2,
      highlightBoot ? '#fde047' : '#0f172a',
      highlightBoot ? '#0f172a' : '#f8fafc'
    );
  };

  // Если нога уведена назад по Y (выше корпуса на экране), рисуем её ДО торса, а передние ноги — ПОСЛЕ таза, чтобы их было отлично видно!
  for (const leg of legs) {
    if (leg.toe.y <= def.y + 1) drawDefenderLeg(leg);
  }

  // 5. Таз (шорты)
  drawCapsule2D(rig.leftLeg.hip.x, toSY(rig.leftLeg.hip), rig.rightLeg.hip.x, toSY(rig.rightLeg.hip), 7.6, '#0f172a');

  // Передние ноги (направленные вниз к камере / к мячу) рисуем поверх линии шорт для идеальной читаемости!
  for (const leg of legs) {
    if (leg.toe.y > def.y + 1) drawDefenderLeg(leg);
  }

  // 6. Визуальные руки (задняя рука, если она выше груди)
  const arms = [rig.leftArm, rig.rightArm].sort((a, b) => a.hand.y - b.hand.y);
  const drawDefenderArm = (arm, jerseyCol) => {
    drawCapsule2D(arm.shoulder.x, toSY(arm.shoulder), arm.elbow.x, toSY(arm.elbow), 4.4, jerseyCol);
    drawCapsule2D(arm.elbow.x, toSY(arm.elbow), arm.hand.x, toSY(arm.hand), 3.8, '#fed7aa');
  };

  let jerseyMain = '#dc2626';
  let jerseyTrim = '#ef4444';
  if (def.tackleState === 'recover') {
    jerseyMain = '#7f1d1d';
    jerseyTrim = '#991b1b';
  } else if (def.tackleState === 'lunge' || def.tackleState === 'slide') {
    jerseyMain = '#ef4444';
    jerseyTrim = '#fca5a5';
  } else if (def.offBalanceTimer > 0) {
    jerseyMain = '#b91c1c';
  }

  if (arms[0].hand.y < rig.chest.y) drawDefenderArm(arms[0], jerseyMain);

  // 7. Торс и плечи в футболке соперника
  const isWarn = def.tackleState === 'windup' || def.tackleState === 'lunge_windup';
  drawCapsule2D(
    rig.pelvis.x,
    toSY(rig.pelvis),
    rig.chest.x,
    toSY(rig.chest),
    11.2,
    jerseyMain,
    isWarn ? '#fef08a' : '#0f172a'
  );
  drawCapsule2D(
    rig.lShoulder.x,
    toSY(rig.lShoulder),
    rig.rShoulder.x,
    toSY(rig.rShoulder),
    8.4,
    jerseyTrim,
    isWarn ? '#fef08a' : '#ffffff'
  );

  // Остальные визуальные руки
  if (arms[0].hand.y >= rig.chest.y) drawDefenderArm(arms[0], jerseyMain);
  drawDefenderArm(arms[1], jerseyMain);

  // 8. Голова соперника с причёской и разворотом в сторону взгляда
  const headSY = toSY(rig.head);
  ctx.fillStyle = '#fed7aa';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(rig.head.x, headSY, 4.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Тёмные волосы на затылке (показывают, куда смотрит защитник)
  ctx.save();
  ctx.translate(rig.head.x, headSY);
  ctx.rotate(def.facingAngle || 0);
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(-0.8, 0, 4.5, Math.PI * 0.55, Math.PI * 1.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (def.tackleState === 'windup') {
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 16px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('!', rig.head.x, headSY - 7);
  }

  ctx.restore();
}

// Упрощённая и чистая 2.5D-моделька НАШЕГО ИГРОКА (ноги, бутсы, торс, руки, голова)
function renderPlayerHumanoid(p, b) {
  if (!p.rig) updatePlayerHumanoid(p, b, 0);
  const rig = p.rig;
  const toSY = (pt) => pt.y - pt.z * 0.86;

  ctx.save();

  // Индикатор готовности проброса на газоне под ногами
  const dashReady = b.attached && (!dashCooldownEnabled || p.dashCooldown <= 0);
  if (dashReady && game.state === 'playing') {
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.38 + pulse * 0.34})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, p.r + 5 + pulse * 1.8, (p.r + 5) * 0.68, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Дуга укрытия корпусом со стороны ближайшего защитника
  if (p.shieldAlpha > 0.08 && b.attached && game.state === 'playing') {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.strokeStyle = `rgba(186, 230, 253, ${clamp(p.shieldAlpha * 0.75, 0, 0.75)})`;
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 4.0, p.shieldAngle - 0.55, p.shieldAngle + 0.55);
    ctx.stroke();
    ctx.restore();
  }

  // Тень игрока на газоне
  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 3.5, 12.5, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ноги и бутсы нашего игрока
  const drawSimpleLeg = (hip, ankle, toe, isKicking) => {
    drawCapsule2D(hip.x, toSY(hip), ankle.x, toSY(ankle), 4.8, '#e2e8f0');
    drawCapsule2D(
      ankle.x,
      toSY(ankle),
      toe.x,
      toSY(toe),
      4.8,
      isKicking ? '#38bdf8' : '#0f172a',
      '#ffffff'
    );
  };

  const leftFirst = rig.lAnkle.y < rig.rAnkle.y;
  if (leftFirst) {
    drawSimpleLeg(rig.lHip, rig.lAnkle, rig.lToe, false);
    drawSimpleLeg(rig.rHip, rig.rAnkle, rig.rToe, p.charging || p.kickSwingTimer > 0);
  } else {
    drawSimpleLeg(rig.rHip, rig.rAnkle, rig.rToe, p.charging || p.kickSwingTimer > 0);
    drawSimpleLeg(rig.lHip, rig.lAnkle, rig.lToe, false);
  }

  // Шорты
  drawCapsule2D(rig.lHip.x, toSY(rig.lHip), rig.rHip.x, toSY(rig.rHip), 7.0, '#1e3a8a');

  // Визуальные руки
  const jerseyCol = b.knockOn ? '#0ea5e9' : '#2563eb';
  const shoulderCol = b.knockOn ? '#7dd3fc' : '#3b82f6';
  drawCapsule2D(rig.lShoulder.x, toSY(rig.lShoulder), rig.lHand.x, toSY(rig.lHand), 3.8, '#fed7aa');
  drawCapsule2D(rig.rShoulder.x, toSY(rig.rShoulder), rig.rHand.x, toSY(rig.rHand), 3.8, '#fed7aa');

  // Торс и плечи (синяя футболка)
  drawCapsule2D(rig.pelvis.x, toSY(rig.pelvis), rig.chest.x, toSY(rig.chest), 10.6, jerseyCol);
  drawCapsule2D(rig.lShoulder.x, toSY(rig.lShoulder), rig.rShoulder.x, toSY(rig.rShoulder), 8.0, shoulderCol, '#ffffff');

  // Голова
  const headSY = toSY(rig.head);
  ctx.fillStyle = '#fed7aa';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(rig.head.x, headSY, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(rig.head.x, headSY);
  ctx.rotate(p.facingAngle || 0);
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.arc(-0.8, 0, 4.4, Math.PI * 0.55, Math.PI * 1.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Шкала силы и высоты прямого удара над головой
  if (p.charging) {
    const frac = clamp(p.chargeTime / 0.85, 0, 1);
    const bw = 46;
    const bh = 6;
    const bx = p.x - bw / 2;
    const by = headSY - 15;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = frac > 0.85 ? '#ef4444' : frac > 0.38 ? '#f59e0b' : '#22c55e';
    ctx.fillRect(bx, by, bw * frac, bh);

    let heightLabel = 'НИЗОМ';
    let labelColor = '#4ade80';
    if (frac > 0.85) {
      heightLabel = 'РИСК ВЫШЕ!';
      labelColor = '#f87171';
    } else if (frac > 0.62) {
      heightLabel = 'ПОД ПЛАНКУ';
      labelColor = '#fde047';
    } else if (frac > 0.38) {
      heightLabel = 'СРЕДНЕ';
      labelColor = '#fbbf24';
    }

    ctx.font = '900 9.5px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(heightLabel, p.x + 1, by - 2);
    ctx.fillStyle = labelColor;
    ctx.fillText(heightLabel, p.x, by - 3);
  }

  ctx.restore();
}

function render() {
  ctx.save();
  if (game.cameraShake > 0.05) {
    ctx.translate(game.cameraShakeX, game.cameraShakeY);
  }

  // 1. Газон
  const stripeCount = 11;
  const stripeH = WORLD_H / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#166534' : '#15803d';
    ctx.fillRect(-10, i * stripeH - 5, WORLD_W + 20, stripeH + 10);
  }

  ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
  ctx.fillRect(-10, -10, WORLD_W + 20, 22);

  // 2. Разметка поля
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(PITCH_LEFT, PITCH_TOP, PITCH_RIGHT - PITCH_LEFT, PITCH_BOTTOM - PITCH_TOP);

  const penW = 304;
  const penH = 148;
  ctx.strokeRect((WORLD_W - penW) / 2, PITCH_TOP, penW, penH);

  const boxW = 194;
  const boxH = 56;
  ctx.strokeRect((WORLD_W - boxW) / 2, PITCH_TOP, boxW, boxH);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(WORLD_W / 2, PITCH_TOP + 104, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(WORLD_W / 2, PITCH_TOP + 104, 62, 0.24 * Math.PI, 0.76 * Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(WORLD_W / 2, PITCH_BOTTOM, 66, Math.PI, 0);
  ctx.stroke();

  // 3. Задняя и боковая сетка высоких ворот
  renderGoal25DBackAndNet();

  const p = game.player;
  const b = game.ball;

  const draw3DBallAndTrail = () => {
    for (const tr of game.ballTrail) {
      const a = clamp(tr.life / tr.maxLife, 0, 1);
      ctx.save();
      if (tr.z > 6) {
        ctx.fillStyle = `rgba(0, 0, 0, ${a * 0.13})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y + 2, 3.2 * a, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = tr.power > 0.6
          ? `rgba(253, 224, 71, ${a * 0.50})`
          : `rgba(125, 211, 252, ${a * 0.42})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y - tr.z, (3.6 + tr.power * 3.0) * a, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(110, 231, 183, ${a * 0.40})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, (3.8 + tr.power * 2.2) * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const heightFrac = clamp(b.z / CROSSBAR_Z, 0, 1.35);
    const ballVisualScale = 1 + heightFrac * 0.22;
    const shadowShrink = clamp(1 - heightFrac * 0.38, 0.42, 1);

    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${0.35 * shadowShrink})`;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 3, b.r * shadowShrink * 1.08, b.r * 0.72 * shadowShrink, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawBallY = b.y - b.z;
    const drawBallR = b.r * ballVisualScale;
    const screenVx = b.vx;
    const screenVy = b.vy - b.vz;
    const spd2D = hypot(screenVx, screenVy);
    const stretch = b.isShot && !b.inGoalNet ? clamp(1 + (spd2D - 320) / 1450, 1, 1.28) : 1;
    const squash = 1 / Math.sqrt(stretch);

    ctx.translate(b.x, drawBallY);
    if (stretch > 1.02 && spd2D > 10) {
      ctx.rotate(Math.atan2(screenVy, screenVx));
      ctx.scale(stretch, squash);
    }

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = heightFrac > 0.45 ? '#eab308' : '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, drawBallR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, drawBallR * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (b.inGoalNet) {
    draw3DBallAndTrail();
    renderGoal25DFrontFrame();
  } else {
    renderGoal25DFrontFrame();
  }

  // 4. Телеграф редкого длинного подката
  for (const def of game.defenders) {
    if (def.tackleState === 'windup') {
      const progress = 1 - clamp(def.tackleTimer / SLIDE_WINDUP, 0, 1);
      const len = 92;
      ctx.save();
      ctx.translate(def.x, def.y);
      ctx.rotate(Math.atan2(def.tackleDirY, def.tackleDirX));
      ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
      ctx.fillRect(0, -13, len, 26);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.fillRect(0, -13, len * progress, 26);
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(0, -13, len, 26);
      ctx.restore();
    }
  }

  // 5. Контур поводка мяча и линия проброса
  if (b.attached && game.state === 'playing') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.activeLeashMax, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (b.knockOn && game.state === 'playing') {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 6. Прицел прямого удара с 2.5D-дугой высоты и мишенью в плоскости ворот
  if (b.attached && game.state === 'playing') {
    const startX = p.x + Math.cos(p.aimAngle) * (p.r + b.r + 3);
    const startY = p.y + Math.sin(p.aimAngle) * (p.r + b.r + 3);
    const dirX = Math.cos(p.aimAngle);
    const dirY = Math.sin(p.aimAngle);
    const spread = p.charging ? getShotSpreadRad() : 0.035;

    if (p.charging) {
      const prof = computeShotProfile(p.chargeTime, startX, startY, p.aimAngle);
      let rayLen = 130 + prof.frac * 105;
      let hitsGoalPlane = false;
      if (dirY < -0.18 && startY > GOAL_Y) {
        const distToGoalLine = (startY - GOAL_Y) / (-dirY);
        if (distToGoalLine < 420) {
          rayLen = distToGoalLine;
          hitsGoalPlane = true;
        }
      }

      const endGroundX = startX + dirX * rayLen;
      const endGroundY = startY + dirY * rayLen;
      const tAtEnd = rayLen / prof.shotSpeed;
      const endZ = Math.max(0, prof.vz * tAtEnd - 0.5 * BALL_GRAVITY * tAtEnd * tAtEnd);
      const midT = tAtEnd * 0.5;
      const midZ = Math.max(0, prof.vz * midT - 0.5 * BALL_GRAVITY * midT * midT);
      const midGroundX = startX + dirX * (rayLen * 0.5);
      const midGroundY = startY + dirY * (rayLen * 0.5);

      const col = prof.frac > 0.85 ? '#f87171' : (prof.frac > 0.38 ? '#fde047' : '#34d399');

      ctx.save();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.10)';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.arc(startX, startY, Math.min(rayLen, 210), p.aimAngle - spread, p.aimAngle + spread);
      ctx.closePath();
      ctx.fill();

      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endGroundX, endGroundY);
      ctx.stroke();

      ctx.setLineDash([7, 4]);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(startX, startY - 2);
      ctx.quadraticCurveTo(midGroundX, midGroundY - midZ * 1.15, endGroundX, endGroundY - endZ);
      ctx.stroke();
      ctx.setLineDash([]);

      if (hitsGoalPlane) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(endGroundX, endGroundY);
        ctx.lineTo(endGroundX, endGroundY - endZ);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(endGroundX, endGroundY - endZ, 6.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(endGroundX, endGroundY - endZ, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dirX * 68, dirY * 68);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // 7. Y-сортировка 2.5D-фигурок людей (вратарь, защитники, наш игрок и мяч на траве),
  // чтобы дальние люди не перекрывали ближних, а мяч за спиной/перед ногами лежал с правильной глубиной!
  const renderables = [
    { y: game.gk.y, draw: () => renderCompositeGoalkeeper(game.gk) },
    { y: p.y, draw: () => renderPlayerHumanoid(p, b) }
  ];

  for (const def of game.defenders) {
    renderables.push({ y: def.y, draw: () => renderDefenderHumanoid(def) });
  }

  if (!b.inGoalNet) {
    // Если мяч высоко в воздухе (b.z > 20), рисуем его поверх полевых игроков, иначе — по реальной координате Y на газоне
    const ballSortY = b.z > 22 ? WORLD_H + 50 : b.y + 2;
    renderables.push({ y: ballSortY, draw: draw3DBallAndTrail });
  }

  renderables.sort((a, bItem) => a.y - bItem.y);
  for (const item of renderables) {
    item.draw();
  }

  // 8. Ударные кольца, частицы и курсор
  for (const sw of game.shockwaves) {
    const prog = 1 - clamp(sw.life / sw.maxLife, 0, 1);
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = (1 - prog) * 0.85;
    ctx.lineWidth = 2.8 * (1 - prog * 0.5);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, 6 + prog * sw.maxR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const pt of game.particles) {
    ctx.save();
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if ((controlMode === 'cursor' || controlMode === 'hybrid') && mouseCursor.inside && game.state === 'playing') {
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(mouseCursor.x, mouseCursor.y, 9, 0, Math.PI * 2);
    ctx.moveTo(mouseCursor.x - 14, mouseCursor.y);
    ctx.lineTo(mouseCursor.x - 5, mouseCursor.y);
    ctx.moveTo(mouseCursor.x + 5, mouseCursor.y);
    ctx.lineTo(mouseCursor.x + 14, mouseCursor.y);
    ctx.moveTo(mouseCursor.x, mouseCursor.y - 14);
    ctx.lineTo(mouseCursor.x, mouseCursor.y - 5);
    ctx.moveTo(mouseCursor.x, mouseCursor.y + 5);
    ctx.lineTo(mouseCursor.x, mouseCursor.y + 14);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

