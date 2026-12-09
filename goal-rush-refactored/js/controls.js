/* controls.js — Интерфейс, обработчики ввода, адаптация canvas и игровой цикл.
 * Загружать после предыдущего файла в порядке, указанном в index.html.
 */

/* =========================================================================
   ОБНОВЛЕНИЕ UI НАСТРОЕК И ОБРАБОТЧИКИ ВВОДА
   ========================================================================= */
function updateKeybindLabels() {
  const shootName = formatKeyCode(keybinds.shoot);
  const dashName = formatKeyCode(keybinds.dash);

  bindShootBtn.textContent = rebindingAction === 'shoot' ? 'НАЖМИ КЛАВИШУ...' : shootName;
  bindDashBtn.textContent = rebindingAction === 'dash' ? 'НАЖМИ КЛАВИШУ...' : dashName;

  toggleDashCdBtn.textContent = dashCooldownEnabled ? `ВКЛ (${DASH_COOLDOWN.toFixed(1)}с)` : 'ВЫКЛ (без отката)';
  toggleDashCdBtn.classList.toggle('text-sky-300', dashCooldownEnabled);
  toggleDashCdBtn.classList.toggle('border-sky-500/50', dashCooldownEnabled);
  toggleDashCdBtn.classList.toggle('text-amber-300', !dashCooldownEnabled);
  toggleDashCdBtn.classList.toggle('border-amber-500/50', !dashCooldownEnabled);

  document.querySelectorAll('.js-shoot-key').forEach((el) => { el.textContent = shootName; });
  document.querySelectorAll('.js-dash-key').forEach((el) => { el.textContent = dashName; });

  updateControlModeUI();
}

function updateControlModeUI() {
  const shootName = formatKeyCode(keybinds.shoot);
  const dashName = formatKeyCode(keybinds.dash);
  const cdLabel = dashCooldownEnabled ? 'с откатом' : 'без отката';

  ctrlModeBtns.forEach((btn) => {
    const active = btn.dataset.ctrlMode === controlMode;
    btn.classList.toggle('bg-emerald-500', active);
    btn.classList.toggle('text-slate-950', active);
    btn.classList.toggle('bg-slate-800', !active);
    btn.classList.toggle('text-slate-300', !active);
  });

  if (controlMode === 'keyboard') {
    controlHintBox.innerHTML = `
      <span><strong class="text-white">WASD / Стрелки</strong> — мелкий шаг на виражах + укрытие мяча</span>
      <span><strong class="text-sky-400">${dashName}</strong> — короткий проброс + рывок (${cdLabel})</span>
      <span><strong class="text-emerald-400">Зажать ${shootName}</strong> — сила и высота прямого удара</span>
    `;
  } else if (controlMode === 'hybrid') {
    controlHintBox.innerHTML = `
      <span><strong class="text-white">WASD / Стрелки</strong> — мелкий шаг на виражах + укрытие мяча</span>
      <span><strong class="text-sky-400">ПКМ / ${dashName}</strong> — короткий проброс + рывок (${cdLabel})</span>
      <span><strong class="text-emerald-400">Мышь + ЛКМ / ${shootName}</strong> — сила и высота прямого удара</span>
    `;
  } else {
    controlHintBox.innerHTML = `
      <span><strong class="text-white">Курсор мыши</strong> — контроль мяча и прицел в точку курсора</span>
      <span><strong class="text-sky-400">ПКМ / ${dashName}</strong> — короткий проброс + рывок (${cdLabel})</span>
      <span><strong class="text-emerald-400">Зажать ЛКМ / ${shootName}</strong> — сила и высота прямого удара</span>
    `;
  }
}

function setControlMode(mode) {
  controlMode = mode;
  try {
    localStorage.setItem(CONTROL_MODE_KEY, mode);
  } catch (e) {}
  updateControlModeUI();
}

function clientToWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * WORLD_W,
    y: ((clientY - rect.top) / rect.height) * WORLD_H
  };
}

function isKeyMatch(eCode, boundCode) {
  if (eCode === boundCode) return true;
  if ((boundCode === 'ShiftLeft' || boundCode === 'ShiftRight') && (eCode === 'ShiftLeft' || eCode === 'ShiftRight')) return true;
  if ((boundCode === 'ControlLeft' || boundCode === 'ControlRight') && (eCode === 'ControlLeft' || eCode === 'ControlRight')) return true;
  if ((boundCode === 'AltLeft' || boundCode === 'AltRight') && (eCode === 'AltLeft' || eCode === 'AltRight')) return true;
  return false;
}

window.addEventListener('keydown', (e) => {
  if (controlsModalOpen && rebindingAction) {
    e.preventDefault();
    if (e.code === 'Escape') {
      rebindingAction = null;
      rebindHint.textContent = 'Назначение отменено';
      updateKeybindLabels();
      return;
    }
    keybinds[rebindingAction] = e.code;
    saveKeybinds();
    rebindingAction = null;
    rebindHint.textContent = 'Клавиша сохранена!';
    updateKeybindLabels();
    return;
  }

  if (e.code === 'ArrowUp' || e.code === 'KeyW') { keys.up = true; e.preventDefault(); }
  if (e.code === 'ArrowDown' || e.code === 'KeyS') { keys.down = true; e.preventDefault(); }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.left = true; e.preventDefault(); }
  if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.right = true; e.preventDefault(); }

  if (isKeyMatch(e.code, keybinds.shoot)) {
    e.preventDefault();
    if (!e.repeat) {
      ensureAudio();
      beginShotCharge();
    }
  }

  if (isKeyMatch(e.code, keybinds.dash)) {
    e.preventDefault();
    if (!e.repeat) {
      ensureAudio();
      triggerDash();
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;

  if (isKeyMatch(e.code, keybinds.shoot)) {
    releaseShot();
  }
});

window.addEventListener('blur', () => {
  keys.up = keys.down = keys.left = keys.right = false;
  if (game.player.charging) releaseShot();
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('mousedown', (e) => {
  if (game.state !== 'playing' || controlsModalOpen) return;
  ensureAudio();
  const pt = clientToWorld(e.clientX, e.clientY);

  if (controlMode === 'cursor' || controlMode === 'hybrid') {
    mouseCursor.inside = true;
    mouseCursor.x = pt.x;
    mouseCursor.y = pt.y;
    if (e.button === 0) beginShotCharge();
    else if (e.button === 2) triggerDash();
  }
});

window.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const inside =
    e.clientX >= rect.left &&
    e.clientX <= rect.right &&
    e.clientY >= rect.top &&
    e.clientY <= rect.bottom;

  const pt = clientToWorld(e.clientX, e.clientY);
  mouseCursor.inside = inside;
  mouseCursor.x = clamp(pt.x, 0, WORLD_W);
  mouseCursor.y = clamp(pt.y, 0, WORLD_H);
});

window.addEventListener('mouseup', (e) => {
  if ((controlMode === 'cursor' || controlMode === 'hybrid') && e.button === 0) {
    releaseShot();
  }
});

function updateTouchStick(clientX, clientY) {
  const rect = touchStickZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.36;
  const dx = clientX - cx;
  const dy = clientY - cy;
  const dist = hypot(dx, dy);
  const clamped = Math.min(dist, maxR);
  const nx = dist > 0.001 ? dx / dist : 0;
  const ny = dist > 0.001 ? dy / dist : 0;

  touchStick.dx = nx * (clamped / maxR);
  touchStick.dy = ny * (clamped / maxR);
  touchStickKnob.style.transform = `translate(${nx * clamped}px, ${ny * clamped}px)`;
}

touchStickZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  ensureAudio();
  const t = e.changedTouches[0];
  touchStick.active = true;
  touchStick.touchId = t.identifier;
  updateTouchStick(t.clientX, t.clientY);
}, { passive: false });

touchStickZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === touchStick.touchId) {
      updateTouchStick(t.clientX, t.clientY);
    }
  }
}, { passive: false });

const endTouchStick = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchStick.touchId) {
      touchStick.active = false;
      touchStick.dx = 0;
      touchStick.dy = 0;
      touchStick.touchId = null;
      touchStickKnob.style.transform = 'translate(0px, 0px)';
    }
  }
};
touchStickZone.addEventListener('touchend', endTouchStick);
touchStickZone.addEventListener('touchcancel', endTouchStick);

touchShootBtn.addEventListener('touchstart', (e) => { e.preventDefault(); ensureAudio(); beginShotCharge(); }, { passive: false });
touchShootBtn.addEventListener('touchend', (e) => { e.preventDefault(); releaseShot(); }, { passive: false });
touchShootBtn.addEventListener('mousedown', () => { ensureAudio(); beginShotCharge(); });
touchShootBtn.addEventListener('mouseup', () => releaseShot());

touchSprintBtn.addEventListener('touchstart', (e) => { e.preventDefault(); ensureAudio(); triggerDash(); }, { passive: false });
touchSprintBtn.addEventListener('click', () => { ensureAudio(); triggerDash(); });

playRushBtn.addEventListener('click', () => startMatch('rush'));
playCrowdBtn.addEventListener('click', () => startMatch('crowd'));
playDuelBtn.addEventListener('click', () => startMatch('duel'));
playPracticeBtn.addEventListener('click', () => startMatch('practice'));
retryBtn.addEventListener('click', () => startMatch('rush'));
overCrowdBtn.addEventListener('click', () => startMatch('crowd'));
overDuelBtn.addEventListener('click', () => startMatch('duel'));
overPracticeBtn.addEventListener('click', () => startMatch('practice'));
restartQuickBtn.addEventListener('click', () => startMatch(game.mode));
modeToggleBtn.addEventListener('click', () => {
  const order = ['rush', 'crowd', 'duel', 'practice'];
  const nextMode = order[(order.indexOf(game.mode) + 1) % order.length];
  startMatch(nextMode);
});

ctrlModeBtns.forEach((btn) => {
  btn.addEventListener('click', () => setControlMode(btn.dataset.ctrlMode));
});

controlsBtn.addEventListener('click', () => {
  controlsModalOpen = true;
  rebindingAction = null;
  rebindHint.textContent = 'Нажми на кнопку действия, чтобы изменить клавишу или параметр';
  updateKeybindLabels();
  controlsOverlay.classList.remove('hidden');
});

bindShootBtn.addEventListener('click', () => {
  rebindingAction = 'shoot';
  rebindHint.textContent = 'Нажми новую клавишу для УДАРА (Esc — отмена)';
  updateKeybindLabels();
});

bindDashBtn.addEventListener('click', () => {
  rebindingAction = 'dash';
  rebindHint.textContent = 'Нажми новую клавишу для ПРОБРОСА (Esc — отмена)';
  updateKeybindLabels();
});

toggleDashCdBtn.addEventListener('click', () => {
  dashCooldownEnabled = !dashCooldownEnabled;
  if (!dashCooldownEnabled) {
    game.player.dashCooldown = 0;
  }
  saveDashCooldownSetting();
  rebindHint.textContent = dashCooldownEnabled ? 'Откат рывка включён' : 'Рывок без отката включён';
  updateKeybindLabels();
});

resetBindsBtn.addEventListener('click', () => {
  keybinds = { ...DEFAULT_KEYBINDS };
  saveKeybinds();
  dashCooldownEnabled = true;
  saveDashCooldownSetting();
  rebindingAction = null;
  rebindHint.textContent = 'Настройки сброшены по умолчанию';
  updateKeybindLabels();
});

closeControlsBtn.addEventListener('click', () => {
  controlsModalOpen = false;
  rebindingAction = null;
  controlsOverlay.classList.add('hidden');
});

/* =========================================================================
   АДАПТИВНЫЙ CANVAS И ЗАЩИЩЁННЫЙ ИГРОВОЙ ЦИКЛ
   ========================================================================= */
function resizeCanvas() {
  const rect = pitchShell.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  ctx.setTransform(canvas.width / WORLD_W, 0, 0, canvas.height / WORLD_H, 0, 0);
  render();
}

window.addEventListener('resize', resizeCanvas);

let lastFrameTime = performance.now();

function gameLoop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  try {
    updateGame(dt);
    render();
  } catch (err) {
    console.error('Frame error recovered:', err);
    if (game.state === 'pause') {
      game.state = 'playing';
      setupEpisode();
    }
  }
  requestAnimationFrame(gameLoop);
}

window.onload = function () {
  updateKeybindLabels();
  updateModeToggleLabel();
  setupEpisode();
  updateHUD();
  resizeCanvas();
  lastFrameTime = performance.now();
  requestAnimationFrame(gameLoop);
};
