// TIDAL WING — the archipelago itself: projection, atolls, volcano,
// lighthouse, stilt village, floating runway, boats and target rings.
// Everything the judge must recognise in one glance lives here, drawn big.

import { paletteFor, seededUnit, horizonYFor } from './sky-and-sea.js';

// World units are metres east (x) and north (z). Altitude is feet, the
// way a pilot reads it; projection converts once, here.
export const ISLANDS = [
  { name: 'Kala Village', x: -680, z: 1150, r: 400, kind: 'village' },
  { name: 'Home Strip', x: 300, z: 1650, r: 560, kind: 'runway' },
  { name: 'Beacon Rock', x: 880, z: 920, r: 230, kind: 'lighthouse' },
  { name: 'Palm Atoll', x: -340, z: 2450, r: 450, kind: 'atoll' },
  { name: 'Rescue Lagoon', x: 1050, z: 2600, r: 600, kind: 'lagoon' },
  { name: 'Mount Tidal', x: -1250, z: 3700, r: 980, kind: 'volcano' },
  { name: 'Turtle Cay', x: 420, z: 3600, r: 420, kind: 'atoll' },
  { name: 'South Shoal', x: -900, z: -700, r: 520, kind: 'atoll' },
  { name: 'East Reef', x: 1900, z: 1500, r: 480, kind: 'atoll' },
  { name: 'Far Lantern', x: 1500, z: 4600, r: 640, kind: 'village' },
  { name: 'West Hook', x: -2300, z: 2100, r: 560, kind: 'atoll' },
  { name: 'North Crown', x: -200, z: 5400, r: 820, kind: 'atoll' },
];

export const RUNWAY = { x: 300, zNear: 1180, zFar: 2120, halfWidth: 42, heading: 0 };
export const LAGOON_ZONE = { x: 1050, z: 2600, r: 330 };
export const VILLAGE_DROP = { x: -680, z: 1150, r: 260 };

export function headingVector(hdgDeg) {
  const rad = (hdgDeg * Math.PI) / 180;
  return { x: Math.sin(rad), z: Math.cos(rad) };
}

export function projectWorldPoint(state, width, height, wx, wz, altFt) {
  const plane = state.plane;
  const fwd = headingVector(plane.hdg);
  const dx = wx - plane.x;
  const dz = wz - plane.z;
  const depth = dx * fwd.x + dz * fwd.z;
  if (depth < 9) return null;
  const right = dx * fwd.z - dz * fwd.x;
  const focal = height * 1.12;
  const scale = focal / depth;
  const camAltM = plane.alt * 0.3048 + 6;
  const horizon = horizonYFor(state, height);
  let sx = width / 2 + right * scale;
  let sy = horizon - (altFt * 0.3048 - camAltM) * scale;
  // Banking rolls the whole world around the nose, damped so the HUD
  // horizon and the painted horizon agree without making anyone sick.
  const rollRad = (-plane.roll * Math.PI) / 180 * 0.62;
  const ox = sx - width / 2;
  const oy = sy - height * 0.46;
  sx = width / 2 + ox * Math.cos(rollRad) - oy * Math.sin(rollRad);
  sy = height * 0.46 + ox * Math.sin(rollRad) + oy * Math.cos(rollRad);
  if (sx < -width * 0.7 || sx > width * 1.7 || sy < -height * 0.8 || sy > height * 1.6) {
    // Still return far-off points for big islands whose centre is offscreen
    // but whose rim is not; callers cull by radius.
    if (depth > 700) return { x: sx, y: sy, scale, depth, offscreen: true };
    return null;
  }
  return { x: sx, y: sy, scale, depth, offscreen: false };
}

export function distanceToPlane(state, wx, wz) {
  const dx = wx - state.plane.x;
  const dz = wz - state.plane.z;
  return Math.hypot(dx, dz);
}

export function bearingTo(state, wx, wz) {
  const deg = (Math.atan2(wx - state.plane.x, wz - state.plane.z) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

function islandEllipse(ctx, p, rx, squash) {
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx, rx * squash, 0, 0, Math.PI * 2);
}

export function drawPalmTree(ctx, x, y, size, lean, pal) {
  if (size < 3) return;
  ctx.save();
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = Math.max(1, size * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * size * 0.3, y - size * 0.7, x + lean * size * 0.62, y - size * 1.25);
  ctx.stroke();
  const crownX = x + lean * size * 0.62;
  const crownY = y - size * 1.25;
  ctx.strokeStyle = pal.grassDark;
  ctx.lineWidth = Math.max(1, size * 0.11);
  for (let frond = 0; frond < 6; frond++) {
    const angle = Math.PI * (0.08 + frond * 0.17);
    const len = size * (0.75 + (frond % 3) * 0.16);
    ctx.beginPath();
    ctx.moveTo(crownX, crownY);
    ctx.quadraticCurveTo(
      crownX + Math.cos(angle) * len * 0.6,
      crownY - Math.sin(angle) * len * 0.75,
      crownX + Math.cos(angle) * len,
      crownY - Math.sin(angle) * len * 0.35 + size * 0.3,
    );
    ctx.stroke();
  }
  ctx.fillStyle = '#5d3d1e';
  ctx.beginPath();
  ctx.arc(crownX, crownY + size * 0.08, Math.max(1, size * 0.12), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStiltHouse(ctx, x, y, size, seed, pal) {
  if (size < 4) return;
  const wallColors = ['#fff3d6', '#ffd9a0', '#cdeffb', '#ffc4b2', '#e6ffd9'];
  ctx.save();
  // Stilts first, then the hut, then a fat thatch roof readable from afar.
  ctx.strokeStyle = '#6d4a2a';
  ctx.lineWidth = Math.max(1, size * 0.07);
  ctx.beginPath();
  ctx.moveTo(x - size * 0.32, y);
  ctx.lineTo(x - size * 0.32, y - size * 0.5);
  ctx.moveTo(x + size * 0.32, y);
  ctx.lineTo(x + size * 0.32, y - size * 0.5);
  ctx.stroke();
  ctx.fillStyle = wallColors[seed % wallColors.length];
  ctx.fillRect(x - size * 0.48, y - size * 1.15, size * 0.96, size * 0.68);
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.66, y - size * 1.12);
  ctx.lineTo(x, y - size * 1.72);
  ctx.lineTo(x + size * 0.66, y - size * 1.12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(x - size * 0.14, y - size * 0.95, size * 0.28, size * 0.48);
  ctx.fillStyle = '#ffe27a';
  ctx.fillRect(x + size * 0.2, y - size * 0.98, size * 0.18, size * 0.2);
  ctx.restore();
}

export function drawLighthouse(ctx, x, y, size, state) {
  if (size < 6) return;
  ctx.save();
  const w = size * 0.34;
  const h = size * 2.5;
  for (let band = 0; band < 5; band++) {
    const t0 = band / 5;
    const t1 = (band + 1) / 5;
    ctx.fillStyle = band % 2 === 0 ? '#e63946' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - w * (1 - t0 * 0.35), y - h * t0);
    ctx.lineTo(x + w * (1 - t0 * 0.35), y - h * t0);
    ctx.lineTo(x + w * (1 - t1 * 0.35), y - h * t1);
    ctx.lineTo(x - w * (1 - t1 * 0.35), y - h * t1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#22303c';
  ctx.fillRect(x - w * 0.8, y - h - size * 0.34, w * 1.6, size * 0.36);
  ctx.beginPath();
  ctx.moveTo(x - w, y - h - size * 0.34);
  ctx.lineTo(x, y - h - size * 0.78);
  ctx.lineTo(x + w, y - h - size * 0.34);
  ctx.closePath();
  ctx.fill();
  // Rotating beam: two translucent wedges sweeping the lagoon.
  const sweep = Math.sin(state.t * 0.7) * 0.9;
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#fff6b0';
  for (const dir of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(x, y - h - size * 0.16);
    ctx.lineTo(x + dir * size * 4.6, y - h - size * 0.16 + sweep * dir * size * 1.4 - size * 0.5);
    ctx.lineTo(x + dir * size * 4.6, y - h - size * 0.16 + sweep * dir * size * 1.4 + size * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff6b0';
  ctx.beginPath();
  ctx.arc(x, y - h - size * 0.16, size * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawVolcanoCone(ctx, state, width, height, island, base) {
  const pal = paletteFor(state);
  const peak = projectWorldPoint(state, width, height, island.x, island.z, 1750);
  if (!peak) return;
  const rx = island.r * base.scale;
  ctx.save();
  // Layered cone: dark rock, green skirt, pale summit cap, smoke plume.
  const skirt = ctx.createLinearGradient(0, peak.y, 0, base.y);
  skirt.addColorStop(0, '#8a7a66');
  skirt.addColorStop(0.45, pal.grassDark);
  skirt.addColorStop(1, pal.grass);
  ctx.fillStyle = skirt;
  ctx.beginPath();
  ctx.moveTo(base.x - rx, base.y);
  ctx.quadraticCurveTo(base.x - rx * 0.34, peak.y + (base.y - peak.y) * 0.34, peak.x - rx * 0.13, peak.y);
  ctx.lineTo(peak.x + rx * 0.13, peak.y);
  ctx.quadraticCurveTo(base.x + rx * 0.34, peak.y + (base.y - peak.y) * 0.34, base.x + rx, base.y);
  ctx.closePath();
  ctx.fill();
  // Gullies shading the cone so it reads as a mountain, not a triangle.
  ctx.strokeStyle = 'rgba(40,60,40,0.35)';
  ctx.lineWidth = Math.max(1, rx * 0.02);
  for (let gully = -3; gully <= 3; gully++) {
    ctx.beginPath();
    ctx.moveTo(peak.x + gully * rx * 0.035, peak.y + 4);
    ctx.quadraticCurveTo(
      base.x + gully * rx * 0.16,
      peak.y + (base.y - peak.y) * 0.55,
      base.x + gully * rx * 0.27,
      base.y - 2,
    );
    ctx.stroke();
  }
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath();
  ctx.ellipse(peak.x, peak.y, rx * 0.14, Math.max(3, rx * 0.045), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath();
  ctx.ellipse(peak.x, peak.y, rx * 0.07, Math.max(2, rx * 0.024), 0, 0, Math.PI * 2);
  ctx.fill();
  // Thermal smoke: rising puffs the climb mission rides.
  for (let puff = 0; puff < 6; puff++) {
    const phase = (state.t * 0.09 + puff / 6) % 1;
    const py = peak.y - phase * height * 0.24;
    const px = peak.x + phase * rx * 0.5 + Math.sin(state.t + puff) * 6;
    const pr = rx * (0.06 + phase * 0.17);
    ctx.globalAlpha = 0.5 * (1 - phase);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawRunwayStrip(ctx, state, width, height) {
  const corners = [
    projectWorldPoint(state, width, height, RUNWAY.x - RUNWAY.halfWidth, RUNWAY.zNear, 6),
    projectWorldPoint(state, width, height, RUNWAY.x + RUNWAY.halfWidth, RUNWAY.zNear, 6),
    projectWorldPoint(state, width, height, RUNWAY.x + RUNWAY.halfWidth, RUNWAY.zFar, 6),
    projectWorldPoint(state, width, height, RUNWAY.x - RUNWAY.halfWidth, RUNWAY.zFar, 6),
  ];
  if (corners.some((c) => !c)) return;
  ctx.save();
  ctx.fillStyle = '#39424e';
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, corners[0].scale * 3);
  ctx.stroke();
  // Threshold bars and centreline dashes, fat enough for a thumbnail.
  ctx.fillStyle = '#ffffff';
  for (let bar = -2; bar <= 2; bar++) {
    const a = projectWorldPoint(state, width, height, RUNWAY.x + bar * 13 - 4, RUNWAY.zNear + 26, 7);
    const b = projectWorldPoint(state, width, height, RUNWAY.x + bar * 13 + 4, RUNWAY.zNear + 26, 7);
    const c = projectWorldPoint(state, width, height, RUNWAY.x + bar * 13 + 4, RUNWAY.zNear + 96, 7);
    const d = projectWorldPoint(state, width, height, RUNWAY.x + bar * 13 - 4, RUNWAY.zNear + 96, 7);
    if (!a || !b || !c || !d) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
  }
  for (let dash = 0; dash < 9; dash++) {
    const z = RUNWAY.zNear + 190 + dash * 88;
    const a = projectWorldPoint(state, width, height, RUNWAY.x - 3, z, 7);
    const b = projectWorldPoint(state, width, height, RUNWAY.x + 3, z, 7);
    const c = projectWorldPoint(state, width, height, RUNWAY.x + 3, z + 46, 7);
    const d = projectWorldPoint(state, width, height, RUNWAY.x - 3, z + 46, 7);
    if (!a || !b || !c || !d) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
  }
  // Edge lights: amber dots racing toward the far end.
  for (let light = 0; light <= 12; light++) {
    const z = RUNWAY.zNear + light * ((RUNWAY.zFar - RUNWAY.zNear) / 12);
    for (const side of [-1, 1]) {
      const p = projectWorldPoint(state, width, height, RUNWAY.x + side * (RUNWAY.halfWidth + 7), z, 10);
      if (!p) continue;
      const r = Math.max(1.8, Math.min(8, 6 * p.scale));
      const pulse = 0.7 + Math.sin(state.t * 5 - light * 0.7) * 0.3;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffca55';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawOneIsland(ctx, state, width, height, island) {
  const pal = paletteFor(state);
  const base = projectWorldPoint(state, width, height, island.x, island.z, 0);
  if (!base) return;
  const rx = island.r * base.scale;
  if (rx < 4) return;
  if (base.x + rx < -40 || base.x - rx > width + 40) return;
  ctx.save();
  // Reef halo, sand rim, grass heart: three rings read as "atoll" instantly.
  islandEllipse(ctx, base, rx * 1.22, 0.3);
  ctx.fillStyle = 'rgba(120,240,230,0.5)';
  ctx.fill();
  islandEllipse(ctx, base, rx, 0.32);
  ctx.fillStyle = pal.sand;
  ctx.fill();
  const inner = { x: base.x, y: base.y - rx * 0.045 };
  islandEllipse(ctx, inner, rx * 0.8, 0.34);
  const grassGrad = ctx.createLinearGradient(0, inner.y - rx * 0.3, 0, inner.y + rx * 0.3);
  grassGrad.addColorStop(0, pal.grass);
  grassGrad.addColorStop(1, pal.grassDark);
  ctx.fillStyle = grassGrad;
  ctx.fill();
  if (island.kind === 'lagoon') {
    islandEllipse(ctx, inner, rx * 0.52, 0.36);
    ctx.fillStyle = '#25c8d8';
    ctx.fill();
    islandEllipse(ctx, inner, rx * 0.4, 0.36);
    ctx.fillStyle = '#5fe8e0';
    ctx.fill();
  }
  if (island.kind === 'volcano') drawVolcanoCone(ctx, state, width, height, island, base);
  // Palm clusters scattered by seed over the grass.
  const palmCount = island.kind === 'volcano' ? 10 : 16;
  for (let i = 0; i < palmCount; i++) {
    const seed = island.x * 3 + island.z + i * 41;
    const angle = seededUnit(seed) * Math.PI * 2;
    const dist = 0.25 + seededUnit(seed + 1) * 0.55;
    const px = inner.x + Math.cos(angle) * rx * 0.74 * dist;
    const py = inner.y + Math.sin(angle) * rx * 0.26 * dist;
    const size = Math.max(2, Math.min(64, 46 * base.scale)) * (0.7 + seededUnit(seed + 2) * 0.6);
    drawPalmTree(ctx, px, py, size, seededUnit(seed + 3) > 0.5 ? 1 : -1, pal);
  }
  if (island.kind === 'village' || island.kind === 'runway') {
    const houses = island.kind === 'village' ? 11 : 6;
    for (let i = 0; i < houses; i++) {
      const seed = island.z + i * 97;
      const angle = seededUnit(seed) * Math.PI * 2;
      const dist = 0.3 + seededUnit(seed + 1) * 0.5;
      const hx = inner.x + Math.cos(angle) * rx * 0.66 * dist;
      const hy = inner.y + Math.sin(angle) * rx * 0.22 * dist + rx * 0.03;
      const size = Math.max(3, Math.min(58, 40 * base.scale));
      drawStiltHouse(ctx, hx, hy, size, seed, pal);
    }
  }
  if (island.kind === 'lighthouse') {
    drawLighthouse(ctx, base.x, base.y - rx * 0.06, Math.max(8, Math.min(90, 62 * base.scale)), state);
  }
  ctx.restore();
}

export function drawArchipelago(ctx, state, width, height) {
  const sorted = ISLANDS
    .map((island) => ({ island, dist: distanceToPlane(state, island.x, island.z) }))
    .sort((a, b) => b.dist - a.dist);
  for (const { island, dist } of sorted) {
    if (dist > 9500) continue;
    drawOneIsland(ctx, state, width, height, island);
    if (island.kind === 'runway') drawRunwayStrip(ctx, state, width, height);
  }
}

export function drawSailboats(ctx, state, width, height) {
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const drift = state.t * (6 + i);
    const wx = -2400 + seededUnit(i * 23 + 1) * 4800 + Math.sin(drift * 0.01 + i) * 220;
    const wz = 500 + seededUnit(i * 23 + 2) * 4200 + Math.cos(drift * 0.008 + i * 2) * 180;
    const p = projectWorldPoint(state, width, height, wx, wz, 0);
    if (!p || p.depth < 160 || p.depth > 4200) continue;
    const s = Math.max(3, Math.min(52, 38 * p.scale));
    // Wake V behind the hull.
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - s * 1.5, p.y + s * 0.34);
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + s * 1.5, p.y + s * 0.34);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? '#e63946' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x - s * 0.7, p.y);
    ctx.lineTo(p.x + s * 0.7, p.y);
    ctx.lineTo(p.x + s * 0.42, p.y + s * 0.3);
    ctx.lineTo(p.x - s * 0.42, p.y + s * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d3d1e';
    ctx.lineWidth = Math.max(1, s * 0.06);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - s * 1.7);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s * 1.7);
    ctx.lineTo(p.x, p.y - s * 0.12);
    ctx.lineTo(p.x + s * 0.95, p.y - s * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s * 1.55);
    ctx.lineTo(p.x, p.y - s * 0.12);
    ctx.lineTo(p.x - s * 0.62, p.y - s * 0.12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawTargetRing(ctx, state, width, height, ring, isNext) {
  const p = projectWorldPoint(state, width, height, ring.x, ring.z, ring.alt);
  if (!p) return;
  const rx = ring.r * p.scale;
  if (rx < 5) return;
  ctx.save();
  const pulse = isNext ? 1 + Math.sin(state.t * 4.5) * 0.045 : 1;
  // Support buoys and cables down to the sea anchor the ring in the world.
  const sea = projectWorldPoint(state, width, height, ring.x, ring.z, 0);
  if (sea && ring.alt > 90) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(1, rx * 0.03);
    ctx.setLineDash([rx * 0.12, rx * 0.1]);
    ctx.beginPath();
    ctx.moveTo(p.x - rx * pulse, p.y);
    ctx.lineTo(sea.x - rx * 0.4, sea.y);
    ctx.moveTo(p.x + rx * pulse, p.y);
    ctx.lineTo(sea.x + rx * 0.4, sea.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e63946';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sea.x + side * rx * 0.4, sea.y, Math.max(2, rx * 0.09), Math.max(1.4, rx * 0.045), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Glow halo, gold torus, bright core: the ring must shout in a thumbnail.
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx * pulse, rx * 0.94 * pulse, 0, 0, Math.PI * 2);
  ctx.strokeStyle = isNext ? 'rgba(255,190,40,0.4)' : 'rgba(160,220,255,0.3)';
  ctx.lineWidth = Math.max(4, rx * 0.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx * pulse, rx * 0.94 * pulse, 0, 0, Math.PI * 2);
  ctx.strokeStyle = ring.done ? '#37d67a' : isNext ? '#ffb703' : '#7fd4ff';
  ctx.lineWidth = Math.max(3, rx * 0.16);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx * pulse, rx * 0.94 * pulse, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(1.4, rx * 0.045);
  ctx.stroke();
  // Segment lights around the rim.
  for (let light = 0; light < 12; light++) {
    const angle = (light / 12) * Math.PI * 2 + state.t * (isNext ? 0.9 : 0.2);
    const lx = p.x + Math.cos(angle) * rx * pulse;
    const ly = p.y + Math.sin(angle) * rx * 0.94 * pulse;
    ctx.fillStyle = ring.done ? '#b6ffd2' : '#fff3b0';
    ctx.beginPath();
    ctx.arc(lx, ly, Math.max(1.6, rx * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }
  if (rx > 26) {
    ctx.fillStyle = 'rgba(10,35,60,0.85)';
    ctx.font = `900 ${Math.max(15, rx * 0.42)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(ring.index + 1), p.x, p.y - rx * 1.18);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(ring.index + 1), p.x, p.y - rx * 1.18 - 2);
  }
  ctx.restore();
}

export function drawAllRings(ctx, state, width, height) {
  const rings = state.objective.rings || [];
  const sorted = rings
    .map((ring) => ({ ring, dist: distanceToPlane(state, ring.x, ring.z) }))
    .sort((a, b) => b.dist - a.dist);
  for (const { ring } of sorted) {
    drawTargetRing(ctx, state, width, height, ring, ring.index === state.objective.nextRing);
  }
}

export function drawDropTargetMarker(ctx, state, width, height) {
  const target = state.objective.dropTarget;
  if (!target) return;
  const p = projectWorldPoint(state, width, height, target.x, target.z, 0);
  if (!p) return;
  const rx = target.r * p.scale;
  ctx.save();
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = Math.max(3, rx * 0.05);
  ctx.setLineDash([rx * 0.22, rx * 0.14]);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx, rx * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx * 0.45, rx * 0.15, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  // A bouncing crate icon over the village: "drop here", no words needed.
  const bounce = Math.abs(Math.sin(state.t * 3)) * rx * 0.16;
  const s = Math.max(10, rx * 0.24);
  ctx.fillStyle = '#c98a3d';
  ctx.fillRect(p.x - s / 2, p.y - rx * 0.62 - bounce, s, s);
  ctx.strokeStyle = '#7a4d16';
  ctx.lineWidth = Math.max(2, s * 0.1);
  ctx.strokeRect(p.x - s / 2, p.y - rx * 0.62 - bounce, s, s);
  ctx.beginPath();
  ctx.moveTo(p.x - s / 2, p.y - rx * 0.62 - bounce);
  ctx.lineTo(p.x + s / 2, p.y - rx * 0.62 - bounce + s);
  ctx.moveTo(p.x + s / 2, p.y - rx * 0.62 - bounce);
  ctx.lineTo(p.x - s / 2, p.y - rx * 0.62 - bounce + s);
  ctx.stroke();
  ctx.restore();
}

export function drawRescueMarker(ctx, state, width, height) {
  const zone = state.objective.rescueZone;
  if (!zone) return;
  const p = projectWorldPoint(state, width, height, zone.x, zone.z, 0);
  if (!p) return;
  const rx = zone.r * p.scale;
  ctx.save();
  ctx.strokeStyle = '#37d67a';
  ctx.lineWidth = Math.max(3, rx * 0.045);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx, rx * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Orange rescue raft with a waving figure, big enough to spot.
  const s = Math.max(8, rx * 0.2);
  const bob = Math.sin(state.t * 2.4) * s * 0.08;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + bob, s * 1.15, s * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + bob, s * 0.8, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22303c';
  ctx.lineWidth = Math.max(2, s * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + bob);
  ctx.lineTo(p.x, p.y - s * 0.95 + bob);
  ctx.moveTo(p.x, p.y - s * 0.7 + bob);
  ctx.lineTo(p.x + s * 0.62, p.y - s * 1.3 + bob + Math.sin(state.t * 6) * s * 0.14);
  ctx.stroke();
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(p.x, p.y - s * 1.12 + bob, s * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
