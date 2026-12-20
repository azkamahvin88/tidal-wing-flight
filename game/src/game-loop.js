// TIDAL WING — boot, state, scene composition and the frame loop.
// Rescue seaplane over coral atolls: nine sorties, gold rings, supply
// drops, a lagoon rescue, storm and lantern runs, a volcano thermal,
// formation escort, precision landing and a final dawn run home.

import {
  drawSkyGradient, drawSunWithGlow, drawCloudLayers, drawSeaSurface,
  drawSeaSparkle, drawWaveRings, drawBirdFlock, drawRainStreaks,
  drawLanternGlowDots,
} from './sky-and-sea.js';
import {
  projectWorldPoint, drawArchipelago, drawSailboats, drawAllRings,
  drawDropTargetMarker, drawRescueMarker,
} from './terrain-atolls.js';
import {
  drawChaseSeaplane, drawCockpitFrame, drawCargoCrateFalling, drawEscortPlane,
} from './seaplane-model.js';
import { stepFlightPhysics, dropCargoCrate } from './flight-physics.js';
import { SORTIES, REFITS, buildObjective } from './missions-sorties.js';
import {
  drawFlightHud, drawCockpitDashboard, drawMainMenu, drawPauseOverlay,
  drawSortieComplete, drawCrashOverlay,
} from './hud-instruments.js';
import { createAudioEngine } from './audio-engine.js';
import { createInputController } from './input-controls.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

function loadProgress() {
  try {
    const raw = window.localStorage.getItem('tidal-wing-progress');
    if (raw) return JSON.parse(raw);
  } catch (error) {
    // Private mode or file protocol: progress simply does not persist.
  }
  return { points: 500, stars: {}, refits: { engine: 0, wing: 0, floats: 0, tank: 0 } };
}

const progress = loadProgress();
const state = {
  canvas,
  t: 0,
  mode: 'menu',
  cam: 'chase',
  palette: 'day',
  missionIndex: 0,
  plane: freshPlane(SORTIES[0]),
  objective: buildObjective(SORTIES[0]),
  wind: { x: 0, z: 0, kt: 6 },
  score: 0,
  elapsed: 0,
  crates: [],
  particles: [],
  buttons: [],
  message: '',
  messageT: 0,
  shake: 0,
  crateCooldown: 0,
  onSurface: null,
  surfaceBelow: 'sea',
  inThermal: false,
  escortNear: false,
  landingFlash: null,
  landingFlashT: 0,
  crashReason: '',
  earnedStars: 0,
  points: progress.points ?? 500,
  stars: progress.stars || {},
  refits: { engine: 0, wing: 0, floats: 0, tank: 0, ...(progress.refits || {}) },
  audio: createAudioEngine(),
  frozen: false,
};

function freshPlane(sortie) {
  return {
    x: sortie.start.x,
    z: sortie.start.z,
    alt: sortie.start.alt,
    hdg: sortie.start.hdg,
    spd: sortie.start.spd,
    pitch: 3,
    roll: 0,
    throttle: 0.68,
    fuel: sortie.fuel,
    hull: 100,
    flap: false,
    gear: true,
    vs: 0,
    stalling: false,
  };
}

state.saveProgress = () => {
  try {
    window.localStorage.setItem('tidal-wing-progress', JSON.stringify({
      points: state.points,
      stars: state.stars,
      refits: state.refits,
    }));
  } catch (error) {
    // Non-fatal: the sortie still counts for this session.
  }
};

function startSortie(index) {
  state.missionIndex = Math.max(0, Math.min(SORTIES.length - 1, index));
  const sortie = SORTIES[state.missionIndex];
  state.palette = sortie.palette;
  state.plane = freshPlane(sortie);
  if (state.refits.tank > 0) state.plane.fuel = Math.min(130, state.plane.fuel * 1.3);
  state.objective = buildObjective(sortie);
  state.score = 0;
  state.elapsed = 0;
  state.crates = [];
  state.particles = [];
  state.message = sortie.brief.toUpperCase();
  state.messageT = 3.4;
  state.landingFlash = null;
  state.landingFlashT = 0;
  state.onSurface = null;
  state.mode = 'fly';
  state.audio.unlock();
  announce(`${sortie.name}. ${sortie.brief}`);
}

function backToMenu() {
  state.mode = 'menu';
  const sortie = SORTIES[state.missionIndex];
  state.palette = 'day';
  state.plane = { ...freshPlane(SORTIES[0]), x: 0, z: 0, alt: 480, hdg: 6, spd: 112, pitch: 4, roll: -7, throttle: 0.72 };
  state.objective = buildObjective(SORTIES[0]);
  state.objective.rings = demoRings();
  state.objective.ringsDone = 2;
  state.objective.nextRing = 2;
  state.crates = [];
  state.message = '';
  state.messageT = 0;
  announce('Tidal Wing mission select. Nine rescue sorties over the coral atolls.');
  void sortie;
}

function demoRings() {
  return [
    { index: 0, x: -60, z: -420, alt: 500, r: 66, done: true },
    { index: 1, x: -20, z: -180, alt: 495, r: 66, done: true },
    { index: 2, x: -20, z: 560, alt: 625, r: 80, done: false },
    { index: 3, x: -260, z: 1250, alt: 560, r: 64, done: false },
    { index: 4, x: 330, z: 1900, alt: 540, r: 64, done: false },
    { index: 5, x: 760, z: 2400, alt: 580, r: 64, done: false },
    { index: 6, x: 300, z: 3100, alt: 560, r: 64, done: false },
    { index: 7, x: -340, z: 3800, alt: 600, r: 64, done: false },
  ];
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

const actions = {
  drop() {
    dropCargoCrate(state);
  },
  toggleFlap() {
    state.plane.flap = !state.plane.flap;
    state.message = state.plane.flap ? 'FLAPS DOWN' : 'FLAPS UP';
    state.messageT = 1.4;
    state.audio.click();
  },
  toggleGear() {
    state.plane.gear = !state.plane.gear;
    state.message = state.plane.gear ? 'FLOATS DOWN' : 'FLOATS UP';
    state.messageT = 1.4;
    state.audio.click();
  },
  toggleCamera() {
    state.cam = state.cam === 'chase' ? 'cockpit' : 'chase';
    state.message = state.cam === 'cockpit' ? 'COCKPIT CAMERA' : 'CHASE CAMERA';
    state.messageT = 1.4;
  },
  togglePause() {
    if (state.mode === 'fly') state.mode = 'pause';
    else if (state.mode === 'pause') state.mode = 'fly';
  },
  restart() {
    startSortie(state.missionIndex);
  },
  launch() {
    startSortie(state.missionIndex);
  },
  next() {
    startSortie(Math.min(SORTIES.length - 1, state.missionIndex + 1));
  },
  selectMission(index) {
    state.missionIndex = index;
    state.audio.click();
  },
  button(action) {
    state.audio.unlock();
    state.audio.click();
    if (action.startsWith('mission:')) {
      state.missionIndex = Number(action.slice(8));
    } else if (action.startsWith('refit:')) {
      buyRefit(action.slice(6));
    } else if (action === 'launch') {
      startSortie(state.missionIndex);
    } else if (action === 'resume') {
      state.mode = 'fly';
    } else if (action === 'menu') {
      backToMenu();
    } else if (action === 'restart') {
      startSortie(state.missionIndex);
    } else if (action === 'next') {
      actions.next();
    }
  },
};

function buyRefit(id) {
  const refit = REFITS.find((entry) => entry.id === id);
  if (!refit || state.refits[id] > 0) return;
  if (state.points < refit.cost) {
    state.message = 'NOT ENOUGH REFIT POINTS';
    state.messageT = 1.8;
    return;
  }
  state.points -= refit.cost;
  state.refits[id] = 1;
  state.saveProgress();
}

const controller = createInputController(state, actions);

function drawParticles(width, height) {
  ctx.save();
  for (const particle of state.particles) {
    const p = projectWorldPoint(state, width, height, particle.x, particle.z, particle.alt);
    if (!p) continue;
    const size = Math.max(2, Math.min(11, 8 * p.scale));
    ctx.globalAlpha = Math.max(0, Math.min(1, particle.life));
    ctx.fillStyle = `hsl(${particle.hue} 90% 58%)`;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(state.t * 6 + particle.hue);
    ctx.fillRect(-size / 2, -size / 4, size, size / 2);
    ctx.restore();
  }
  ctx.restore();
}

function renderScene(width, height) {
  const horizon = drawSkyGradient(ctx, state, width, height);
  drawSunWithGlow(ctx, state, width, height);
  drawCloudLayers(ctx, state, width, height, projectWorldPoint);
  drawSeaSurface(ctx, state, width, height, horizon);
  drawSeaSparkle(ctx, state, width, height, projectWorldPoint);
  drawWaveRings(ctx, state, width, height, projectWorldPoint);
  drawArchipelago(ctx, state, width, height);
  drawSailboats(ctx, state, width, height);
  drawDropTargetMarker(ctx, state, width, height);
  drawRescueMarker(ctx, state, width, height);
  drawLanternGlowDots(ctx, state, width, height, projectWorldPoint);
  drawAllRings(ctx, state, width, height);
  drawEscortPlane(ctx, state, width, height, projectWorldPoint);
  for (const crate of state.crates) {
    drawCargoCrateFalling(ctx, state, width, height, crate, projectWorldPoint);
  }
  drawParticles(width, height);
  drawBirdFlock(ctx, state, width, height, projectWorldPoint);
  drawRainStreaks(ctx, state, width, height);
}

function render() {
  const width = canvas.width;
  const height = canvas.height;
  ctx.save();
  if (state.shake > 0.01) {
    const amp = state.shake * 13;
    ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
  }
  renderScene(width, height);
  if (state.cam === 'cockpit' && state.mode !== 'menu') {
    drawCockpitFrame(ctx, state, width, height);
    drawCockpitDashboard(ctx, state, width, height);
  } else {
    drawChaseSeaplane(ctx, state, width, height);
  }
  ctx.restore();
  if (state.mode === 'menu') {
    drawMainMenu(ctx, state, width, height);
  } else {
    drawFlightHud(ctx, state, width, height);
    if (state.mode === 'pause') drawPauseOverlay(ctx, state, width, height);
    if (state.mode === 'done') drawSortieComplete(ctx, state, width, height);
    if (state.mode === 'crash') drawCrashOverlay(ctx, state, width, height);
  }
}

function resizeCanvas() {
  canvas.width = Math.max(640, window.innerWidth);
  canvas.height = Math.max(420, window.innerHeight);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// --- Screenshot / demo states -------------------------------------------
// ?shot=cover|cockpit|ring|landing poses the real game in a frozen,
// representative moment so screenshots are honest renders of this code.
function applyShotPose(name) {
  state.frozen = true;
  state.t = 12.34;
  state.mode = 'fly';
  state.cam = 'chase';
  state.message = '';
  state.messageT = 0;
  state.landingFlash = null;
  state.landingFlashT = 0;
  state.crates = [];
  state.particles = [];
  if (name === 'cover') {
    state.missionIndex = 0;
    state.palette = 'day';
    state.plane = {
      x: -150, z: -60, alt: 470, hdg: 11, spd: 118, pitch: 4, roll: -7,
      throttle: 0.72, fuel: 78, hull: 96, flap: false, gear: true, vs: 6.5, stalling: false,
    };
    state.objective = buildObjective(SORTIES[0]);
    state.objective.rings = demoRings();
    state.objective.ringsDone = 2;
    state.objective.nextRing = 2;
    state.score = 1250;
    state.wind.kt = 6;
  } else if (name === 'cockpit') {
    state.missionIndex = 7;
    state.palette = 'dawn';
    state.cam = 'cockpit';
    state.plane = {
      x: 300, z: 700, alt: 210, hdg: 0, spd: 96, pitch: -3, roll: 2,
      throttle: 0.48, fuel: 64, hull: 100, flap: true, gear: true, vs: -7.5, stalling: false,
    };
    state.objective = buildObjective(SORTIES[7]);
    state.objective.rings = [];
    state.objective.ringsDone = 2;
    state.objective.nextRing = 2;
    state.score = 760;
    state.wind.kt = 12;
  } else if (name === 'ring') {
    state.missionIndex = 1;
    state.palette = 'day';
    state.plane = {
      x: -260, z: 520, alt: 540, hdg: 344, spd: 112, pitch: 6, roll: -30,
      throttle: 0.78, fuel: 71, hull: 92, flap: false, gear: true, vs: 9, stalling: false,
    };
    state.objective = buildObjective(SORTIES[1]);
    state.objective.rings = [
      { index: 0, x: -60, z: -200, alt: 560, r: 66, done: true },
      { index: 1, x: -180, z: 160, alt: 550, r: 66, done: true },
      { index: 2, x: -405, z: 1045, alt: 655, r: 76, done: false },
      { index: 3, x: -680, z: 1600, alt: 580, r: 64, done: false },
      { index: 4, x: -200, z: 2200, alt: 560, r: 64, done: false },
      { index: 5, x: 330, z: 2600, alt: 590, r: 64, done: false },
      { index: 6, x: 760, z: 2100, alt: 560, r: 64, done: false },
      { index: 7, x: 300, z: 1300, alt: 540, r: 64, done: false },
    ];
    state.objective.ringsDone = 2;
    state.objective.nextRing = 2;
    state.objective.cargoLeft = 3;
    state.objective.dropsLanded = 1;
    state.crates = [{
      x: -500, z: 900, alt: 300, vx: 0, vz: 0, vy: -17, spin: 1.4, splashed: false,
    }];
    state.score = 1480;
    state.wind.kt = 8;
  } else if (name === 'landing') {
    state.missionIndex = 8;
    state.palette = 'dawn';
    state.plane = {
      x: 110, z: 720, alt: 16, hdg: 9, spd: 62, pitch: 7, roll: -3,
      throttle: 0.34, fuel: 41, hull: 98, flap: true, gear: true, vs: -3.4, stalling: false,
    };
    state.objective = buildObjective(SORTIES[8]);
    state.objective.rings = [];
    state.objective.ringsDone = 6;
    state.objective.nextRing = 6;
    state.objective.dropsLanded = 1;
    state.objective.landingScore = 920;
    state.objective.landingGrade = 'GREASED IT!';
    state.landingFlash = { grade: 'GREASED IT!', score: 920, sinkFpm: 204 };
    state.landingFlashT = 4;
    state.score = 2840;
    state.wind.kt = 9;
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShotPose(shot);
} else {
  backToMenu();
}

// Exposed for local smoke tests; harmless in play.
window.__tidalWing = { state, startSortie, applyShotPose };

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!state.frozen) {
    state.t += dt;
    if (state.mode === 'fly') {
      controller.refreshAxes();
      stepFlightPhysics(state, dt, controller.input);
    } else if (state.mode === 'menu') {
      // Idle hero shot behind the menu: gentle bank, prop turning.
      state.plane.roll = -7 + Math.sin(state.t * 0.5) * 4;
      state.plane.pitch = 4 + Math.sin(state.t * 0.7) * 1.6;
    }
    state.audio.updateEngine(state.plane.throttle, state.plane.spd, state.mode === 'fly');
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
