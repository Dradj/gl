/* core.js — Основные константы, DOM, утилиты, аудио, настройки и сценарии.
 * Загружать после предыдущего файла в порядке, указанном в index.html.
 */

/* =========================================================================
   КОНСТАНТЫ МИРА, ВЫСОКИХ 2.5D-ВОРОТ, ГУМАНОИДОВ И ФИЗИКИ
   ========================================================================= */
const WORLD_W = 500;
const WORLD_H = 650;

const PITCH_LEFT = 24;
const PITCH_RIGHT = WORLD_W - 24;
const PITCH_TOP = 102;
const PITCH_BOTTOM = WORLD_H - 22;

const GOAL_WIDTH = 172;
const GOAL_LEFT = (WORLD_W - GOAL_WIDTH) / 2;
const GOAL_RIGHT = (WORLD_W + GOAL_WIDTH) / 2;
const GOAL_Y = PITCH_TOP;
const GOAL_DEPTH = 36;
const GOAL_HEIGHT_Z = 58;
const CROSSBAR_Z = GOAL_HEIGHT_Z;
const BALL_GRAVITY = 210;

// Компактные физические радиусы корпусов людей (отбор мяча идёт НЕ кругом корпуса, а ногами!)
const PLAYER_BODY_R = 11.2;
const DEF_BODY_R = 11.5;

const INITIAL_TIME = 30.0;
const RECORD_KEY = 'goal_rush_30s_record_v2';
const KEYBINDS_KEY = 'goal_rush_keybinds_v3';
const CONTROL_MODE_KEY = 'goal_rush_control_mode_v1';
const DASH_CD_SETTING_KEY = 'goal_rush_dash_cd_enabled_v1';
const DEFAULT_KEYBINDS = { shoot: 'Space', dash: 'ShiftLeft' };

const DASH_COOLDOWN = 2.2;
const KNOCK_ON_DIST = 76;
const KNOCK_ON_SPEED = 470;
const KNOCK_ON_FRICTION = Math.exp(-KNOCK_ON_SPEED / KNOCK_ON_DIST);
const KNOCK_ON_CHASE_SPEED = 300;

// Длинный подкат — редкий приём на дальней дистанции с долгим вставанием
const SLIDE_WINDUP = 0.30;
const SLIDE_DURATION = 0.26;
const SLIDE_RECOVER = 0.70;

// Выпад телом (мини-подкат в полуприседе) — частый основной приём с быстрым восстановлением!
const LUNGE_WINDUP = 0.12;
const LUNGE_DURATION = 0.15;
const LUNGE_RECOVER = 0.15;
const LUNGE_BURST_SPEED = 355;

// Ведение мяча: «Мелкий и широкий шаг» + «Плечо и укрытие»
const BALL_TIGHT_DIST = 18.5;
const BALL_LEAD_MAX_DIST = 34.5;
const BALL_LEAD_MAX_SPEED = 222;

/* =========================================================================
   DOM-ЭЛЕМЕНТЫ
   ========================================================================= */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const pitchShell = document.getElementById('pitchShell');

const timerDisplay = document.getElementById('timerDisplay');
const goalsDisplay = document.getElementById('goalsDisplay');
const streakDisplay = document.getElementById('streakDisplay');
const modeToggleBtn = document.getElementById('modeToggleBtn');
const controlsBtn = document.getElementById('controlsBtn');
const restartQuickBtn = document.getElementById('restartQuickBtn');
const ctrlModeBtns = document.querySelectorAll('[data-ctrl-mode]');

const eventBanner = document.getElementById('eventBanner');
const eventBannerBox = document.getElementById('eventBannerBox');
const eventTitle = document.getElementById('eventTitle');
const eventSub = document.getElementById('eventSub');

const startOverlay = document.getElementById('startOverlay');
const playRushBtn = document.getElementById('playRushBtn');
const playCrowdBtn = document.getElementById('playCrowdBtn');
const playDuelBtn = document.getElementById('playDuelBtn');
const playPracticeBtn = document.getElementById('playPracticeBtn');

const gameOverOverlay = document.getElementById('gameOverOverlay');
const finalGoals = document.getElementById('finalGoals');
const finalBestStreak = document.getElementById('finalBestStreak');
const finalRecord = document.getElementById('finalRecord');
const retryBtn = document.getElementById('retryBtn');
const overCrowdBtn = document.getElementById('overCrowdBtn');
const overDuelBtn = document.getElementById('overDuelBtn');
const overPracticeBtn = document.getElementById('overPracticeBtn');

const controlsOverlay = document.getElementById('controlsOverlay');
const rebindHint = document.getElementById('rebindHint');
const bindShootBtn = document.getElementById('bindShootBtn');
const bindDashBtn = document.getElementById('bindDashBtn');
const toggleDashCdBtn = document.getElementById('toggleDashCdBtn');
const resetBindsBtn = document.getElementById('resetBindsBtn');
const closeControlsBtn = document.getElementById('closeControlsBtn');

const controlHintBox = document.getElementById('controlHintBox');
const scenarioBadge = document.getElementById('scenarioBadge');
const recordHint = document.getElementById('recordHint');

const touchStickZone = document.getElementById('touchStickZone');
const touchStickKnob = document.getElementById('touchStickKnob');
const touchSprintBtn = document.getElementById('touchSprintBtn');
const touchShootBtn = document.getElementById('touchShootBtn');

/* =========================================================================
   УТИЛИТЫ, 3D-ГЕОМЕТРИЯ КАПСУЛ И ЗВУК (WEB AUDIO API)
   ========================================================================= */
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hypot(x, y) {
  return Math.sqrt(x * x + y * y);
}

function hypot3(x, y, z) {
  return Math.sqrt(x * x + y * y + z * z);
}

function safeNorm(x, y, fallbackX = 0, fallbackY = 1) {
  const len = Math.sqrt(x * x + y * y);
  if (len > 0.0001 && Number.isFinite(len)) {
    return { x: x / len, y: y / len, len };
  }
  return { x: fallbackX, y: fallbackY, len: 0 };
}

function normalizeAngle(a) {
  if (!Number.isFinite(a)) return 0;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(current, target, t) {
  const diff = normalizeAngle(target - current);
  return normalizeAngle(current + diff * t);
}

function closestPointOnSegment3D(px, py, pz, ax, ay, az, bx, by, bz) {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const lenSq = abx * abx + aby * aby + abz * abz;
  let t = 0;
  if (lenSq > 0.0001) {
    t = clamp(((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / lenSq, 0, 1);
  }
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  return { x: cx, y: cy, z: cz, t, dist: Math.sqrt(dx * dx + dy * dy + dz * dz) };
}

function distPointToSegment2D(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  let t = 0;
  if (lenSq > 0.0001) {
    t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  }
  return hypot(px - (ax + abx * t), py - (ay + aby * t));
}

let audioCtx = null;
let noiseBuffer = null;

function ensureAudio() {
  try {
    if (!audioCtx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) audioCtx = new AudioCtor();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    if (audioCtx && !noiseBuffer) {
      const len = Math.floor(audioCtx.sampleRate * 0.35);
      noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
  } catch (e) {}
}

function playSound(type, power = 0.7) {
  if (!audioCtx) return;
  try {
    const now = audioCtx.currentTime;

    if (type === 'kick') {
      const p = clamp(power, 0.2, 1.0);
      const subOsc = audioCtx.createOscillator();
      const subGain = audioCtx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(145 + p * 75, now);
      subOsc.frequency.exponentialRampToValueAtTime(38, now + 0.14 + p * 0.05);
      subGain.gain.setValueAtTime(0.32 + p * 0.24, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16 + p * 0.05);
      subOsc.connect(subGain);
      subGain.connect(audioCtx.destination);
      subOsc.start(now);
      subOsc.stop(now + 0.22);

      const snapOsc = audioCtx.createOscillator();
      const snapGain = audioCtx.createGain();
      snapOsc.type = 'triangle';
      snapOsc.frequency.setValueAtTime(360 + p * 260, now);
      snapOsc.frequency.exponentialRampToValueAtTime(85, now + 0.055);
      snapGain.gain.setValueAtTime(0.18 + p * 0.18, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      snapOsc.connect(snapGain);
      snapGain.connect(audioCtx.destination);
      snapOsc.start(now);
      snapOsc.stop(now + 0.065);

      if (noiseBuffer) {
        const nSrc = audioCtx.createBufferSource();
        nSrc.buffer = noiseBuffer;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900 + p * 1100, now);
        filter.Q.setValueAtTime(1.4, now);
        const nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.16 + p * 0.22, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        nSrc.connect(filter);
        filter.connect(nGain);
        nGain.connect(audioCtx.destination);
        nSrc.start(now);
        nSrc.stop(now + 0.055);
      }
      return;
    }

    if (type === 'post') {
      const freqs = [690, 1140, 1720];
      freqs.forEach((f, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = idx === 0 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(f, now);
        o.frequency.exponentialRampToValueAtTime(f * 0.94, now + 0.28);
        g.gain.setValueAtTime(0.20 / (idx + 1), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28 - idx * 0.04);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(now);
        o.stop(now + 0.30);
      });
      return;
    }

    if (type === 'net') {
      if (noiseBuffer) {
        const nSrc = audioCtx.createBufferSource();
        nSrc.buffer = noiseBuffer;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1850, now);
        filter.frequency.exponentialRampToValueAtTime(620, now + 0.22);
        filter.Q.setValueAtTime(1.1, now);
        const nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.28, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        nSrc.connect(filter);
        filter.connect(nGain);
        nGain.connect(audioCtx.destination);
        nSrc.start(now);
        nSrc.stop(now + 0.24);
      }
      return;
    }

    if (type === 'goal') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + idx * 0.055);
        g.gain.setValueAtTime(0.15, now + idx * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.24);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(now + idx * 0.055);
        o.stop(now + idx * 0.055 + 0.25);
      });
      return;
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'dash') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.09);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'lunge') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.09);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'poke') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.065);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (type === 'block') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.11);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'warn') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(640, now + 0.045);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === 'save' || type === 'steal') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  } catch (e) {}
}

/* =========================================================================
   НАСТРОЙКИ УПРАВЛЕНИЯ
   ========================================================================= */
function loadRecord() {
  try {
    return parseInt(localStorage.getItem(RECORD_KEY) || '0', 10) || 0;
  } catch (e) {
    return 0;
  }
}

function saveRecord(val) {
  try {
    localStorage.setItem(RECORD_KEY, String(val));
  } catch (e) {}
}

function loadKeybinds() {
  try {
    const raw = localStorage.getItem(KEYBINDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.shoot && parsed.dash) {
        return { shoot: parsed.shoot, dash: parsed.dash };
      }
    }
  } catch (e) {}
  return { ...DEFAULT_KEYBINDS };
}

function saveKeybinds() {
  try {
    localStorage.setItem(KEYBINDS_KEY, JSON.stringify(keybinds));
  } catch (e) {}
}

function loadControlMode() {
  try {
    const m = localStorage.getItem(CONTROL_MODE_KEY);
    if (m === 'keyboard' || m === 'hybrid' || m === 'cursor') return m;
  } catch (e) {}
  return 'keyboard';
}

function loadDashCooldownSetting() {
  try {
    const raw = localStorage.getItem(DASH_CD_SETTING_KEY);
    if (raw === 'false') return false;
  } catch (e) {}
  return true;
}

function saveDashCooldownSetting() {
  try {
    localStorage.setItem(DASH_CD_SETTING_KEY, String(dashCooldownEnabled));
  } catch (e) {}
}

function formatKeyCode(code) {
  if (!code) return '---';
  if (code === 'Space') return 'ПРОБЕЛ';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'CTRL';
  if (code === 'AltLeft' || code === 'AltRight') return 'ALT';
  if (code === 'Enter') return 'ENTER';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code.toUpperCase();
}

let keybinds = loadKeybinds();
let controlMode = loadControlMode();
let dashCooldownEnabled = loadDashCooldownSetting();
let controlsModalOpen = false;
let rebindingAction = null;

const keys = { up: false, down: false, left: false, right: false };
const touchStick = { active: false, dx: 0, dy: 0, touchId: null };
const mouseCursor = { inside: false, x: WORLD_W / 2, y: WORLD_H / 2 };

/* =========================================================================
   СОСТОЯНИЕ ИГРЫ И СЦЕНАРИИ
   ========================================================================= */
const game = {
  mode: 'rush',
  state: 'start',
  timeLeft: INITIAL_TIME,
  goals: 0,
  streak: 0,
  bestStreak: 0,
  record: loadRecord(),
  pauseTimer: 0,
  pauseOutcome: '',
  hitstopTimer: 0,
  cameraShake: 0,
  cameraShakeX: 0,
  cameraShakeY: 0,
  netShake: 0,
  netImpactX: WORLD_W / 2,
  netImpactY: GOAL_Y - GOAL_DEPTH,
  netImpactZ: 20,
  netImpactStrength: 0,
  goalMarker: null,
  shockwaves: [],
  particles: [],
  ballTrail: [],
  scenarioName: 'Атака по центру',
  player: {
    x: WORLD_W / 2,
    y: 500,
    vx: 0,
    vy: 0,
    r: PLAYER_BODY_R,
    facingAngle: -Math.PI / 2,
    aimAngle: -Math.PI / 2,
    charging: false,
    chargeTime: 0,
    kickSwingTimer: 0,
    strideCycle: 0,
    lockedVx: 0,
    lockedVy: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    stridePhase: 0,
    strideDirX: 0,
    strideDirY: -1,
    strideHasDir: false,
    activeLeashMax: BALL_TIGHT_DIST,
    shoulderSlipTimer: 0,
    shieldAlpha: 0,
    shieldAngle: 0,
    rig: null
  },
  ball: {
    x: WORLD_W / 2,
    y: 500,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    r: 7.2,
    attached: true,
    isShot: false,
    shotPowerFrac: 0,
    shotStartX: WORLD_W / 2,
    shotStartY: 500,
    shotPeakZ: 0,
    parried: false,
    overBar: false,
    inGoalNet: false,
    netHitDone: false,
    goalNote: '',
    knockOn: false,
    knockOnTimer: 0,
    knockOnWallBounced: false,
    orbitX: 0,
    orbitY: 0,
    pushedTimer: 0
  },
  gk: {
    x: WORLD_W / 2,
    y: GOAL_Y + 16,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    r: 12.5,
    facingAngle: Math.PI / 2,
    pose: 'idle',
    poseTimer: 0,
    poseDuration: 0.42,
    diveDir: 0,
    bodyTilt: 0,
    targetX: WORLD_W / 2,
    targetZ: 22,
    reactTimer: 0,
    shotEvaluated: false,
    smotherCooldown: 0,
    biasFarSide: 0,
    parts: null
  },
  defenders: []
};

const SCENARIOS = [
  {
    name: 'Атака по центру',
    player: { x: 250, y: 515 },
    defenders: [
      { x: 245, y: 355, role: 'press' },
      { x: 325, y: 255, role: 'cover' },
      { x: 165, y: 285, role: 'zone' }
    ]
  },
  {
    name: 'Прорыв слева',
    player: { x: 120, y: 490 },
    defenders: [
      { x: 165, y: 365, role: 'press' },
      { x: 260, y: 250, role: 'cover' },
      { x: 355, y: 310, role: 'zone' }
    ]
  },
  {
    name: 'Прорыв справа',
    player: { x: 380, y: 490 },
    defenders: [
      { x: 335, y: 365, role: 'press' },
      { x: 240, y: 250, role: 'cover' },
      { x: 145, y: 310, role: 'zone' }
    ]
  },
  {
    name: 'Контратака 1 в 2',
    player: { x: 250, y: 540 },
    defenders: [
      { x: 195, y: 340, role: 'press' },
      { x: 305, y: 275, role: 'cover' }
    ]
  }
];

const CROWD_SCENARIOS = [
  {
    name: 'Коробка из 3 защитников',
    player: { x: 250, y: 462 },
    defenders: [
      { x: 202, y: 390, role: 'press' },
      { x: 298, y: 390, role: 'press' },
      { x: 250, y: 292, role: 'cover' }
    ]
  },
  {
    name: 'Тиски в центре (1 в 4)',
    player: { x: 250, y: 482 },
    defenders: [
      { x: 192, y: 410, role: 'press' },
      { x: 308, y: 410, role: 'press' },
      { x: 215, y: 290, role: 'cover' },
      { x: 288, y: 285, role: 'zone' }
    ]
  },
  {
    name: 'Зажат у левой бровки',
    player: { x: 125, y: 465 },
    defenders: [
      { x: 128, y: 370, role: 'press' },
      { x: 196, y: 422, role: 'press' },
      { x: 245, y: 288, role: 'cover' }
    ]
  },
  {
    name: 'Лабиринт у штрафной',
    player: { x: 250, y: 438 },
    defenders: [
      { x: 248, y: 358, role: 'press' },
      { x: 178, y: 342, role: 'zone' },
      { x: 322, y: 342, role: 'zone' },
      { x: 250, y: 255, role: 'cover' }
    ]
  }
];

const DUEL_SCENARIOS = [
  {
    name: 'Дуэль по центру',
    player: { x: 250, y: 515 },
    defenders: [{ x: 250, y: 335, role: 'press' }]
  },
  {
    name: 'Дуэль слева',
    player: { x: 145, y: 500 },
    defenders: [{ x: 195, y: 335, role: 'press' }]
  },
  {
    name: 'Дуэль справа',
    player: { x: 355, y: 500 },
    defenders: [{ x: 305, y: 335, role: 'press' }]
  }
];

const DEF_ACTIONS = ['press', 'jockey', 'cutoff', 'box_cover', 'shadow', 'block_shot'];

