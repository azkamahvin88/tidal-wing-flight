// TIDAL WING — sky, sun, clouds and the living sea.
// One job: everything behind and beneath the islands. Bright on purpose:
// the whole game is read at thumbnail size, so the sky stays luminous and
// the sea sparkles instead of going muddy.

export const PALETTES = {
  day: {
    name: 'day',
    skyTop: '#1b7fd4', skyMid: '#57b6ec', skyLow: '#cdeffb',
    seaFar: '#0e7fa8', seaNear: '#17b8c4', seaDeep: '#0a6d96',
    sun: '#fff6c8', sunCore: '#ffffff', cloud: '#ffffff', cloudShade: '#cfe9f7',
    sand: '#ffe9b0', grass: '#2fae5f', grassDark: '#1d7a43', rock: '#7a6a58',
    haze: 'rgba(205,239,251,0.55)',
  },
  storm: {
    name: 'storm',
    skyTop: '#3d6f9e', skyMid: '#7fa8c4', skyLow: '#d7e6ea',
    seaFar: '#256d8c', seaNear: '#2f93a8', seaDeep: '#1b5876',
    sun: '#eef3d8', sunCore: '#ffffff', cloud: '#eef4f6', cloudShade: '#9db6c2',
    sand: '#f2dfae', grass: '#2c9457', grassDark: '#1c6b3e', rock: '#6d6154',
    haze: 'rgba(215,230,234,0.6)',
  },
  lantern: {
    name: 'lantern',
    skyTop: '#35549e', skyMid: '#e07a4e', skyLow: '#ffd98a',
    seaFar: '#2a6d9c', seaNear: '#2fa3b4', seaDeep: '#1d5680',
    sun: '#ffd98a', sunCore: '#fff3d0', cloud: '#ffe3c2', cloudShade: '#c98a7a',
    sand: '#ffe2a0', grass: '#2a9a58', grassDark: '#1c703e', rock: '#6d5a4c',
    haze: 'rgba(255,217,138,0.45)',
  },
  dawn: {
    name: 'dawn',
    skyTop: '#4a7fc9', skyMid: '#f2a56b', skyLow: '#ffe9b8',
    seaFar: '#1d84ac', seaNear: '#22b6bc', seaDeep: '#126f94',
    sun: '#fff0b0', sunCore: '#ffffff', cloud: '#fff1dc', cloudShade: '#e0b49a',
    sand: '#ffeab2', grass: '#31ad60', grassDark: '#1f7d45', rock: '#7a6a58',
    haze: 'rgba(255,233,184,0.5)',
  },
};

export function paletteFor(state) {
  return PALETTES[state.palette] || PALETTES.day;
}

// Deterministic pseudo-random from an integer seed, so sparkle, palms and
// wave lines never flicker between frames or screenshot runs.
export function seededUnit(seed) {
  let n = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  n ^= n >>> 13;
  n = Math.imul(n, 0xc2b2ae35);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}

export function horizonYFor(state, height) {
  // Nose up pushes the horizon down the screen; nose down lifts it.
  return height * 0.455 + state.plane.pitch * height * 0.011;
}

export function drawSkyGradient(ctx, state, width, height) {
  const pal = paletteFor(state);
  const horizon = horizonYFor(state, height);
  const grad = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  return horizon;
}

export function drawSunWithGlow(ctx, state, width, height) {
  const pal = paletteFor(state);
  // The sun hangs off the nose quarter so turns sweep it across the sky.
  const sunBearing = 38; // degrees, fixed in the world
  let rel = ((sunBearing - state.plane.hdg + 540) % 360) - 180;
  if (Math.abs(rel) > 95) return;
  const x = width / 2 + (rel / 55) * (width / 2);
  const y = height * (state.palette === 'day' ? 0.16 : 0.3);
  const glow = ctx.createRadialGradient(x, y, 4, x, y, height * 0.42);
  glow.addColorStop(0, 'rgba(255,248,200,0.95)');
  glow.addColorStop(0.18, 'rgba(255,240,180,0.45)');
  glow.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - height * 0.42, y - height * 0.42, height * 0.84, height * 0.84);
  ctx.beginPath();
  ctx.arc(x, y, height * 0.052, 0, Math.PI * 2);
  ctx.fillStyle = pal.sun;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, height * 0.036, 0, Math.PI * 2);
  ctx.fillStyle = pal.sunCore;
  ctx.fill();
  // Soft horizontal lens streak, kept subtle so it never whites out the HUD.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, y, width * 0.16, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// World-anchored cumulus: big, flat-bottomed, shaded underneath.
const CLOUD_FIELD = [];
for (let i = 0; i < 46; i++) {
  CLOUD_FIELD.push({
    x: -5200 + seededUnit(i * 7 + 1) * 10400,
    z: -2600 + seededUnit(i * 7 + 2) * 9800,
    alt: 950 + seededUnit(i * 7 + 3) * 850,
    size: 260 + seededUnit(i * 7 + 4) * 420,
    seed: i,
  });
}

export function drawCumulusCloud(ctx, x, y, size, pal, seed) {
  ctx.save();
  const puffs = 7;
  for (let i = 0; i < puffs; i++) {
    const t = i / (puffs - 1);
    const px = x + (t - 0.5) * size * 1.7;
    const lift = Math.sin(t * Math.PI) * size * 0.34;
    const r = size * (0.3 + seededUnit(seed * 31 + i) * 0.24) * (0.55 + Math.sin(t * Math.PI) * 0.6);
    ctx.beginPath();
    ctx.arc(px, y - lift, r, 0, Math.PI * 2);
    ctx.fillStyle = pal.cloud;
    ctx.fill();
  }
  // Flat shaded base sells the cumulus silhouette at small sizes.
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.1, size * 0.95, size * 0.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.cloudShade;
  ctx.globalAlpha = 0.75;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.95, size * 0.18, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.cloud;
  ctx.fill();
  ctx.restore();
}

export function drawCloudLayers(ctx, state, width, height, project) {
  const pal = paletteFor(state);
  const drawn = [];
  for (const cloud of CLOUD_FIELD) {
    const p = project(state, width, height, cloud.x, cloud.z, cloud.alt);
    if (!p || p.depth < 500) continue;
    drawn.push({ p, cloud });
  }
  drawn.sort((a, b) => b.p.depth - a.p.depth);
  for (const { p, cloud } of drawn) {
    const size = Math.min(cloud.size * p.scale, height * 0.25);
    if (size < 8) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0.35, Math.min(0.96, 2600 / p.depth));
    drawCumulusCloud(ctx, p.x, p.y, size, pal, cloud.seed);
    ctx.restore();
  }
}

export function drawSeaSurface(ctx, state, width, height, horizon) {
  const pal = paletteFor(state);
  const grad = ctx.createLinearGradient(0, horizon, 0, height);
  grad.addColorStop(0, pal.seaFar);
  grad.addColorStop(0.35, pal.seaNear);
  grad.addColorStop(1, pal.seaDeep);
  ctx.fillStyle = grad;
  // The sea plane tilts with the bank so a turn feels like a turn.
  const tilt = -state.plane.roll * width * 0.004;
  ctx.beginPath();
  ctx.moveTo(-width * 0.2, horizon + tilt);
  ctx.lineTo(width * 1.2, horizon - tilt);
  ctx.lineTo(width * 1.2, height * 1.05);
  ctx.lineTo(-width * 0.2, height * 1.05);
  ctx.closePath();
  ctx.fill();
  // Bright horizon haze band where sea meets sky.
  ctx.fillStyle = pal.haze;
  ctx.beginPath();
  ctx.moveTo(-width * 0.2, horizon + tilt - 3);
  ctx.lineTo(width * 1.2, horizon - tilt - 3);
  ctx.lineTo(width * 1.2, horizon - tilt + height * 0.035);
  ctx.lineTo(-width * 0.2, horizon + tilt + height * 0.035);
  ctx.closePath();
  ctx.fill();
}

export function drawSeaSparkle(ctx, state, width, height, project) {
  // Sun glitter: short white dashes anchored to the world grid, so they
  // stream past correctly as the plane moves instead of swimming on screen.
  const px = state.plane.x;
  const pz = state.plane.z;
  const cell = 90;
  const baseX = Math.floor(px / cell);
  const baseZ = Math.floor(pz / cell);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineCap = 'round';
  for (let gx = -16; gx <= 16; gx++) {
    for (let gz = -2; gz <= 30; gz++) {
      const wx = (baseX + gx) * cell + seededUnit((baseX + gx) * 131 + (baseZ + gz) * 17) * cell;
      const wz = (baseZ + gz) * cell + seededUnit((baseX + gx) * 57 + (baseZ + gz) * 101) * cell;
      const p = project(state, width, height, wx, wz, 0);
      if (!p || p.depth < 60 || p.depth > 3400) continue;
      const len = Math.max(2, Math.min(46, 26 * p.scale));
      const wobble = Math.sin(state.t * 2.2 + wx * 0.05 + wz * 0.03) * len * 0.16;
      ctx.globalAlpha = Math.max(0.08, Math.min(0.8, 900 / p.depth));
      ctx.lineWidth = Math.max(1, Math.min(4, 2.4 * p.scale));
      ctx.beginPath();
      ctx.moveTo(p.x - len / 2 + wobble, p.y);
      ctx.lineTo(p.x + len / 2 + wobble, p.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawWaveRings(ctx, state, width, height, project) {
  // Slow expanding foam rings around reef heads: cheap life for the lagoon.
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const wx = -3600 + seededUnit(i * 13 + 5) * 7200;
    const wz = -400 + seededUnit(i * 13 + 6) * 6400;
    const p = project(state, width, height, wx, wz, 0);
    if (!p || p.depth < 140 || p.depth > 3000) continue;
    const phase = (state.t * 0.14 + seededUnit(i * 13 + 7)) % 1;
    const rx = (30 + phase * 90) * p.scale;
    ctx.globalAlpha = (1 - phase) * 0.4;
    ctx.strokeStyle = '#eaffff';
    ctx.lineWidth = Math.max(1, 2 * p.scale);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, rx * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBirdFlock(ctx, state, width, height, project) {
  ctx.save();
  ctx.strokeStyle = 'rgba(20,50,80,0.8)';
  ctx.lineCap = 'round';
  for (let flock = 0; flock < 3; flock++) {
    const cx = -1400 + flock * 1500 + Math.sin(state.t * 0.05 + flock * 2) * 500;
    const cz = 1800 + flock * 1100;
    const alt = 620 + flock * 160;
    for (let bird = 0; bird < 7; bird++) {
      const bx = cx + (bird % 4) * 55 - 80;
      const bz = cz + Math.floor(bird / 4) * 70;
      const p = project(state, width, height, bx, bz, alt + Math.sin(state.t * 3 + bird) * 8);
      if (!p || p.depth > 3600) continue;
      const wing = Math.max(3, Math.min(22, 15 * p.scale));
      const flap = Math.sin(state.t * 7 + bird * 1.7) * wing * 0.45;
      ctx.lineWidth = Math.max(1, 2.2 * p.scale);
      ctx.beginPath();
      ctx.moveTo(p.x - wing, p.y - flap);
      ctx.quadraticCurveTo(p.x, p.y + wing * 0.22, p.x + wing, p.y - flap);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawRainStreaks(ctx, state, width, height) {
  if (state.palette !== 'storm') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(230,245,255,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = seededUnit(i * 3 + Math.floor(state.t * 9)) * width;
    const y = (seededUnit(i * 5 + 1) * height + state.t * 620) % height;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 26);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawLanternGlowDots(ctx, state, width, height, project) {
  // Dusk missions stay bright: the village lanterns become the runway lights.
  if (state.palette !== 'lantern' && state.palette !== 'dawn') return;
  ctx.save();
  for (let i = 0; i < 60; i++) {
    const wx = -2600 + seededUnit(i * 19 + 2) * 5200;
    const wz = 300 + seededUnit(i * 19 + 3) * 4200;
    const p = project(state, width, height, wx, wz, 26);
    if (!p || p.depth > 3200) continue;
    const r = Math.max(1.6, Math.min(7, 5 * p.scale));
    const twinkle = 0.65 + Math.sin(state.t * 3 + i * 2.4) * 0.35;
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#ffca55';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = twinkle * 0.3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
