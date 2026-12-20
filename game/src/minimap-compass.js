// TIDAL WING — compass strip and atoll minimap. Both are sized to be
// read in a contact-sheet thumbnail: fat ticks, one gold target, one
// red plane arrow, north always marked.

import { ISLANDS, RUNWAY } from './terrain-atolls.js';

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

export function drawCompassStrip(ctx, state, width, height) {
  const stripW = Math.min(width * 0.42, 560);
  const stripH = Math.max(34, height * 0.052);
  const x = width / 2 - stripW / 2;
  const y = height * 0.018;
  ctx.save();
  roundRectPath(ctx, x, y, stripW, stripH, 12);
  ctx.fillStyle = 'rgba(8,32,54,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  roundRectPath(ctx, x, y, stripW, stripH, 12);
  ctx.clip();
  const pxPerDeg = stripW / 110;
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const firstTick = Math.ceil((state.plane.hdg - 75) / 5) * 5;
  for (let tick = firstTick; tick <= state.plane.hdg + 75; tick += 5) {
    const heading = ((tick % 360) + 360) % 360;
    const tx = width / 2 + (tick - state.plane.hdg) * pxPerDeg;
    if (heading % 45 === 0) {
      ctx.fillStyle = heading === 0 ? '#ffb703' : '#ffffff';
      ctx.font = `900 ${stripH * 0.52}px system-ui, sans-serif`;
      ctx.fillText(names[heading], tx, y + stripH * 0.52);
    } else if (heading % 15 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(tx - 1.5, y + stripH * 0.3, 3, stripH * 0.4);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(tx - 1, y + stripH * 0.42, 2, stripH * 0.18);
    }
  }
  // Target bearing diamond rides the strip so navigation is one glance.
  const target = nextTargetPoint(state);
  if (target) {
    const bearing = (Math.atan2(target.x - state.plane.x, target.z - state.plane.z) * 180) / Math.PI;
    let rel = ((bearing - state.plane.hdg + 540) % 360) - 180;
    rel = Math.max(-52, Math.min(52, rel));
    const tx = width / 2 + rel * pxPerDeg;
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(tx, y + 3);
    ctx.lineTo(tx + 8, y + stripH * 0.3);
    ctx.lineTo(tx, y + stripH * 0.58);
    ctx.lineTo(tx - 8, y + stripH * 0.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Centre lubber line.
  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.moveTo(width / 2 - 9, y + stripH);
  ctx.lineTo(width / 2 + 9, y + stripH);
  ctx.lineTo(width / 2, y + stripH - 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function nextTargetPoint(state) {
  const obj = state.objective;
  const ring = obj.rings[obj.nextRing];
  if (ring) return ring;
  if (obj.dropTarget && obj.dropsLanded < obj.dropsNeeded) return obj.dropTarget;
  if (obj.rescueZone && !obj.rescued) return obj.rescueZone;
  if (obj.escort) return obj.escort;
  if (obj.type === 'landing' || obj.type === 'final') return { x: RUNWAY.x, z: 1500 };
  return null;
}

export function drawAtollMinimap(ctx, state, width, height) {
  const radius = Math.max(74, Math.min(118, height * 0.155));
  const cx = width - radius - 18;
  const cy = radius + 18;
  const range = 4600; // metres from centre to rim
  const scale = radius / range;
  ctx.save();
  // Sea disc with a bright rim.
  const sea = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius);
  sea.addColorStop(0, 'rgba(23,150,190,0.92)');
  sea.addColorStop(1, 'rgba(10,90,140,0.94)');
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = sea;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
  ctx.clip();
  // Range rings.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  for (const frac of [0.36, 0.68]) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
  const toMap = (wx, wz) => ({
    x: cx + (wx - state.plane.x) * scale,
    y: cy - (wz - state.plane.z) * scale,
  });
  // Islands as green blobs with sand rims; runway as a white bar.
  for (const island of ISLANDS) {
    const p = toMap(island.x, island.z);
    const r = Math.max(4, island.r * scale);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = island.kind === 'volcano' ? '#8a7a66' : '#2fae5f';
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.72, 0, Math.PI * 2); ctx.fill();
    if (island.kind === 'lagoon') {
      ctx.fillStyle = '#25c8d8';
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.42, 0, Math.PI * 2); ctx.fill();
    }
  }
  const rwyA = toMap(RUNWAY.x, RUNWAY.zNear);
  const rwyB = toMap(RUNWAY.x, RUNWAY.zFar);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rwyA.x, rwyA.y);
  ctx.lineTo(rwyB.x, rwyB.y);
  ctx.stroke();
  // Remaining rings: gold for next, pale for later, green when done.
  for (const ring of state.objective.rings) {
    const p = toMap(ring.x, ring.z);
    ctx.fillStyle = ring.done ? '#37d67a' : ring.index === state.objective.nextRing ? '#ffb703' : 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, ring.index === state.objective.nextRing ? 7 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (ring.index === state.objective.nextRing) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  const target = nextTargetPoint(state);
  if (target && !state.objective.rings[state.objective.nextRing]) {
    const p = toMap(target.x, target.z);
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10 + Math.sin(state.t * 4) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.objective.escort) {
    const p = toMap(state.objective.escort.x, state.objective.escort.z);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
  // Plane arrow at centre, rotated to heading (north up).
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((state.plane.hdg * Math.PI) / 180);
  ctx.fillStyle = '#e63946';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(10, 11);
  ctx.lineTo(0, 5);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.max(16, radius * 0.2)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(8,32,54,0.8)'; ctx.lineWidth = 4; ctx.strokeText('N', cx, cy - radius + 16); ctx.fillText('N', cx, cy - radius + 16);
  ctx.restore();
  return { cx, cy, radius };
}
