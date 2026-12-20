// TIDAL WING — the rescue seaplane herself, drawn as a big shaded vector
// model: high wing, red tips, twin floats, prop blur, spray and wake.
// Chase view fills a third of the frame; cockpit view puts the pilot
// behind a lit instrument panel with the nose and prop in frame.

function roundedPath(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
}

export function drawPropBlur(ctx, x, y, radius, throttle, t) {
  ctx.save();
  const disc = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
  disc.addColorStop(0, 'rgba(40,50,60,0.05)');
  disc.addColorStop(0.75, 'rgba(40,50,60,0.16)');
  disc.addColorStop(0.97, 'rgba(40,50,60,0.34)');
  disc.addColorStop(1, 'rgba(40,50,60,0)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  // Three ghost blades sweeping inside the blur.
  ctx.strokeStyle = 'rgba(30,40,50,0.4)';
  ctx.lineWidth = Math.max(2, radius * 0.07);
  ctx.lineCap = 'round';
  for (let blade = 0; blade < 3; blade++) {
    const angle = t * (14 + throttle * 30) + (blade * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * radius * 0.96, y + Math.sin(angle) * radius * 0.96);
    ctx.stroke();
  }
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - radius * 0.04, y - radius * 0.04, radius * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWingPanel(ctx, cx, cy, span, chord, side, bankLift) {
  // One tapered wing half with aileron line, red tip and white star roundel.
  const tipX = cx + side * span;
  const tipY = cy - bankLift * side - span * 0.045;
  const grad = ctx.createLinearGradient(cx, cy - chord, cx, cy + chord);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#f2f6f9');
  grad.addColorStop(1, '#c9d8e2');
  ctx.fillStyle = grad;
  roundedPath(ctx, [
    [cx, cy - chord * 0.62],
    [tipX, tipY - chord * 0.3],
    [tipX + side * span * 0.035, tipY + chord * 0.08],
    [tipX, tipY + chord * 0.42],
    [cx, cy + chord * 0.66],
  ]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,60,90,0.45)';
  ctx.lineWidth = Math.max(1.5, chord * 0.045);
  ctx.stroke();
  // Red tip cap.
  ctx.fillStyle = '#e63946';
  roundedPath(ctx, [
    [cx + side * span * 0.8, cy - bankLift * side * 0.8 - chord * 0.42],
    [tipX, tipY - chord * 0.3],
    [tipX + side * span * 0.035, tipY + chord * 0.08],
    [tipX, tipY + chord * 0.42],
    [cx + side * span * 0.8, cy - bankLift * side * 0.8 + chord * 0.52],
  ]);
  ctx.fill();
  // Aileron hinge line.
  ctx.strokeStyle = 'rgba(30,60,90,0.4)';
  ctx.beginPath();
  ctx.moveTo(cx + side * span * 0.34, cy - bankLift * side * 0.34 + chord * 0.34);
  ctx.lineTo(cx + side * span * 0.96, tipY + chord * 0.3);
  ctx.stroke();
  // Rescue roundel: red ring, white disc, red cross.
  const rx = cx + side * span * 0.56;
  const ry = cy - bankLift * side * 0.56 - chord * 0.02;
  const rr = chord * 0.34;
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(rx, ry, rr * 0.78, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.fillRect(rx - rr * 0.16, ry - rr * 0.52, rr * 0.32, rr * 1.04);
  ctx.fillRect(rx - rr * 0.52, ry - rr * 0.16, rr * 1.04, rr * 0.32);
  // Navigation light at the very tip.
  ctx.fillStyle = side < 0 ? '#ff3b30' : '#2ee66b';
  ctx.beginPath();
  ctx.arc(tipX, tipY + chord * 0.05, Math.max(3, chord * 0.11), 0, Math.PI * 2);
  ctx.fill();
}

export function drawFloatPontoon(ctx, x, y, length, widthPx, side) {
  const grad = ctx.createLinearGradient(x, y - widthPx, x, y + widthPx);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.6, '#dfeaf2');
  grad.addColorStop(1, '#9fb8c8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - length * 0.5, y);
  ctx.quadraticCurveTo(x - length * 0.52, y - widthPx * 0.8, x - length * 0.2, y - widthPx * 0.72);
  ctx.lineTo(x + length * 0.34, y - widthPx * 0.6);
  ctx.quadraticCurveTo(x + length * 0.56, y - widthPx * 0.2, x + length * 0.5, y + widthPx * 0.25);
  ctx.quadraticCurveTo(x + length * 0.2, y + widthPx * 0.75, x - length * 0.24, y + widthPx * 0.72);
  ctx.quadraticCurveTo(x - length * 0.5, y + widthPx * 0.55, x - length * 0.5, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,60,90,0.5)';
  ctx.lineWidth = Math.max(1.5, widthPx * 0.12);
  ctx.stroke();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.ellipse(x + length * 0.42, y, length * 0.09, widthPx * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  // Struts up to the fuselage.
  ctx.strokeStyle = '#5a6d7c';
  ctx.lineWidth = Math.max(2, widthPx * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - length * 0.24, y - widthPx * 0.6);
  ctx.lineTo(x - side * length * 0.05, y - widthPx * 2.5);
  ctx.moveTo(x + length * 0.26, y - widthPx * 0.55);
  ctx.lineTo(x - side * length * 0.02, y - widthPx * 2.5);
  ctx.stroke();
}

export function drawTailUnit(ctx, cx, cy, size, rudder) {
  // Horizontal stabiliser behind, tall red fin above, both shaded.
  ctx.fillStyle = '#eef4f8';
  roundedPath(ctx, [
    [cx - size * 1.05, cy + size * 0.18],
    [cx - size * 0.2, cy - size * 0.08],
    [cx + size * 0.2, cy - size * 0.08],
    [cx + size * 1.05, cy + size * 0.18],
    [cx + size * 0.92, cy + size * 0.42],
    [cx - size * 0.92, cy + size * 0.42],
  ]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,60,90,0.45)';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.stroke();
  ctx.fillStyle = '#e63946';
  roundedPath(ctx, [
    [cx - size * 1.05, cy + size * 0.18],
    [cx - size * 0.82, cy + size * 0.12],
    [cx - size * 0.8, cy + size * 0.4],
    [cx - size * 0.92, cy + size * 0.42],
  ]);
  ctx.fill();
  roundedPath(ctx, [
    [cx + size * 1.05, cy + size * 0.18],
    [cx + size * 0.82, cy + size * 0.12],
    [cx + size * 0.8, cy + size * 0.4],
    [cx + size * 0.92, cy + size * 0.42],
  ]);
  ctx.fill();
  // Fin with rudder deflection showing the turn.
  const finGrad = ctx.createLinearGradient(cx, cy - size * 1.5, cx, cy);
  finGrad.addColorStop(0, '#ff5560');
  finGrad.addColorStop(1, '#c81f2e');
  ctx.fillStyle = finGrad;
  roundedPath(ctx, [
    [cx - size * 0.2, cy + size * 0.1],
    [cx - size * 0.1 + rudder * size * 0.2, cy - size * 2.55],
    [cx + size * 0.24 + rudder * size * 0.2, cy - size * 2.42],
    [cx + size * 0.3, cy + size * 0.1],
  ]);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${size * 0.42}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TW', cx + rudder * size * 0.12, cy - size * 1.95);
}

export function drawFuselageBody(ctx, cx, cy, length, widthPx) {
  // Rear three-quarter fuselage: fat cabin tapering to the tail cone,
  // nose and prop peeking ahead of the wing.
  const grad = ctx.createLinearGradient(cx - widthPx, cy, cx + widthPx, cy);
  grad.addColorStop(0, '#c9d8e2');
  grad.addColorStop(0.28, '#ffffff');
  grad.addColorStop(0.62, '#f4f9fc');
  grad.addColorStop(1, '#a9c0d0');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx, cy - length * 0.52);
  ctx.bezierCurveTo(cx + widthPx * 0.95, cy - length * 0.42, cx + widthPx * 1.02, cy - length * 0.05, cx + widthPx * 0.72, cy + length * 0.3);
  ctx.bezierCurveTo(cx + widthPx * 0.45, cy + length * 0.5, cx + widthPx * 0.2, cy + length * 0.56, cx, cy + length * 0.56);
  ctx.bezierCurveTo(cx - widthPx * 0.2, cy + length * 0.56, cx - widthPx * 0.45, cy + length * 0.5, cx - widthPx * 0.72, cy + length * 0.3);
  ctx.bezierCurveTo(cx - widthPx * 1.02, cy - length * 0.05, cx - widthPx * 0.95, cy - length * 0.42, cx, cy - length * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,60,90,0.5)';
  ctx.lineWidth = Math.max(1.5, widthPx * 0.05);
  ctx.stroke();
  // Cheatline stripe sweeping along the hull.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(cx - widthPx * 1.1, cy + length * 0.12);
  ctx.quadraticCurveTo(cx, cy - length * 0.06, cx + widthPx * 1.1, cy + length * 0.12);
  ctx.lineTo(cx + widthPx * 1.1, cy + length * 0.3);
  ctx.quadraticCurveTo(cx, cy + length * 0.12, cx - widthPx * 1.1, cy + length * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb703';
  ctx.fillRect(cx - widthPx * 1.1, cy + length * 0.3, widthPx * 2.2, length * 0.045);
  ctx.restore();
  // Cabin windows: dark glass with a sky glint, pilot silhouette inside.
  for (const side of [-1, 1]) {
    const wx = cx + side * widthPx * 0.5;
    const wy = cy - length * 0.33;
    const ww = widthPx * 0.78;
    const wh = length * 0.13;
    const glass = ctx.createLinearGradient(wx, wy - wh, wx, wy + wh);
    glass.addColorStop(0, '#bfe9ff');
    glass.addColorStop(0.5, '#2a6d9c');
    glass.addColorStop(1, '#173d5c');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.ellipse(wx, wy, ww * 0.5, wh * 0.5, side * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = Math.max(1.5, widthPx * 0.06);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(wx - ww * 0.14, wy - wh * 0.2, ww * 0.16, wh * 0.12, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Windshield centre post and roof beacon.
  ctx.strokeStyle = '#22303c';
  ctx.lineWidth = Math.max(2, widthPx * 0.09);
  ctx.beginPath();
  ctx.moveTo(cx, cy - length * 0.5);
  ctx.lineTo(cx, cy - length * 0.18);
  ctx.stroke();
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(cx, cy - length * 0.44, Math.max(2.5, widthPx * 0.1), 0, Math.PI * 2);
  ctx.fill();
  // Registration along the tail cone.
  ctx.fillStyle = '#173d5c';
  ctx.font = `800 ${Math.max(10, widthPx * 0.34)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TW-01', cx, cy + length * 0.42);
}

export function drawSprayAndWake(ctx, state, width, height, cx, cy, size) {
  const plane = state.plane;
  if (plane.alt > 90) return;
  const strength = Math.max(0, 1 - plane.alt / 90) * Math.min(1, plane.spd / 70);
  if (strength <= 0.02) return;
  ctx.save();
  // Twin rooster tails off the floats plus a foam wake streaming back.
  for (const side of [-1, 1]) {
    const fx = cx + side * size * 0.62;
    const fy = cy + size * 0.98;
    const grad = ctx.createLinearGradient(fx, fy, fx + side * size * 1.5, fy + size * 0.9);
    grad.addColorStop(0, `rgba(255,255,255,${Math.min(1, 1.15 * strength)})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx + side * size * 1.0, fy - size * 0.52 * strength, fx + side * size * 1.9, fy + size * 0.66);
    ctx.quadraticCurveTo(fx + side * size * 0.7, fy + size * 0.5, fx, fy + size * 0.3);
    ctx.closePath();
    ctx.fill();
    for (let drop = 0; drop < 26; drop++) {
      const t = ((state.t * 2.6 + drop / 26) % 1);
      const dx = fx + side * size * (0.2 + t * 1.6);
      const dy = fy - Math.sin(t * Math.PI) * size * 0.55 * strength + t * size * 0.75;
      ctx.globalAlpha = (1 - t) * 0.9 * strength;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dx, dy, Math.max(1.5, size * 0.045 * (1 - t * 0.5)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 0.55 * strength;
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  for (let line = 0; line < 5; line++) {
    ctx.lineWidth = Math.max(2, size * 0.05);
    ctx.beginPath();
    ctx.moveTo(cx + (line - 2) * size * 0.34, cy + size * 1.14);
    ctx.quadraticCurveTo(
      cx + (line - 2) * size * 0.72,
      cy + size * 1.7,
      cx + (line - 2) * size * 1.25,
      height + 20,
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function drawChaseSeaplane(ctx, state, width, height) {
  const plane = state.plane;
  const bob = Math.sin(state.t * 2.1) * height * 0.006;
  const cx = width / 2 + plane.roll * width * 0.0016;
  const cy = height * 0.665 + bob - plane.pitch * height * 0.004;
  const size = Math.min(width, height) * 0.215; // wingspan unit: hero-sized, ~38% of frame
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((plane.roll * Math.PI) / 180 * 0.72);
  ctx.translate(-cx, -cy);
  drawSprayAndWake(ctx, state, width, height, cx, cy, size);
  // Soft shadow blob on the sea when low: sells height at a glance.
  if (plane.alt < 700) {
    ctx.save();
    ctx.globalAlpha = 0.22 * (1 - plane.alt / 700);
    ctx.fillStyle = '#06324a';
    ctx.beginPath();
    ctx.ellipse(cx + size * 0.4, cy + size * 1.55, size * 1.5, size * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Prop disc ahead of the nose, visible over the cabin roof.
  drawPropBlur(ctx, cx, cy - size * 1.02, size * 0.46, plane.throttle, state.t);
  // Floats first (behind wing), then tail, wing, fuselage on top.
  drawFloatPontoon(ctx, cx - size * 0.62, cy + size * 0.92, size * 1.15, size * 0.17, -1);
  drawFloatPontoon(ctx, cx + size * 0.62, cy + size * 0.92, size * 1.15, size * 0.17, 1);
  const bankLift = plane.roll * size * 0.004;
  drawWingPanel(ctx, cx, cy - size * 0.34, size * 1.62, size * 0.42, -1, bankLift);
  drawWingPanel(ctx, cx, cy - size * 0.34, size * 1.62, size * 0.42, 1, bankLift);
  // Wing struts down to the floats.
  ctx.strokeStyle = '#5a6d7c';
  ctx.lineWidth = Math.max(2.5, size * 0.035);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * size * 0.95, cy - size * 0.22);
    ctx.lineTo(cx + side * size * 0.62, cy + size * 0.78);
    ctx.moveTo(cx + side * size * 0.4, cy - size * 0.16);
    ctx.lineTo(cx + side * size * 0.62, cy + size * 0.78);
    ctx.stroke();
  }
  drawTailUnit(ctx, cx, cy + size * 0.42, size * 0.5, -plane.roll / 60);
  drawFuselageBody(ctx, cx, cy, size * 1.5, size * 0.42);
  // Exhaust shimmer and heat haze behind the cowl at high throttle.
  if (plane.throttle > 0.55) {
    ctx.save();
    ctx.globalAlpha = (plane.throttle - 0.55) * 0.5;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, size * 0.03);
    for (let wisp = 0; wisp < 3; wisp++) {
      ctx.beginPath();
      ctx.moveTo(cx + (wisp - 1) * size * 0.16, cy - size * 0.72);
      ctx.quadraticCurveTo(
        cx + (wisp - 1) * size * 0.3 + Math.sin(state.t * 9 + wisp) * size * 0.06,
        cy - size * 0.2,
        cx + (wisp - 1) * size * 0.42,
        cy + size * 0.4,
      );
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  return { cx, cy, size };
}

export function drawCockpitFrame(ctx, state, width, height) {
  const plane = state.plane;
  ctx.save();
  // Nose cowl and prop disc ahead of the windshield.
  const noseY = height * 0.66;
  drawPropBlur(ctx, width / 2, noseY - height * 0.1, height * 0.3, plane.throttle, state.t);
  const cowl = ctx.createLinearGradient(0, noseY - height * 0.12, 0, height);
  cowl.addColorStop(0, '#ff5560');
  cowl.addColorStop(0.4, '#e63946');
  cowl.addColorStop(1, '#a31624');
  ctx.fillStyle = cowl;
  ctx.beginPath();
  ctx.moveTo(width * 0.36, height);
  ctx.quadraticCurveTo(width * 0.4, noseY - height * 0.06, width / 2, noseY - height * 0.1);
  ctx.quadraticCurveTo(width * 0.6, noseY - height * 0.06, width * 0.64, height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `900 ${height * 0.032}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('TIDAL WING', width / 2, noseY + height * 0.045);
  // Windshield pillars and roof: thick, dark, unmistakably a cockpit.
  ctx.fillStyle = '#16222e';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(width * 0.13, 0); ctx.lineTo(width * 0.2, height * 0.72); ctx.lineTo(0, height * 0.82);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width, 0); ctx.lineTo(width * 0.87, 0); ctx.lineTo(width * 0.8, height * 0.72); ctx.lineTo(width, height * 0.82);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, width, height * 0.055);
  ctx.fillRect(width / 2 - width * 0.008, 0, width * 0.016, height * 0.3);
  // Wing roots visible at the lower corners.
  ctx.fillStyle = '#f2f6f9';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.8);
  ctx.lineTo(width * 0.24, height * 0.7);
  ctx.lineTo(width * 0.26, height * 0.8);
  ctx.lineTo(0, height * 0.94);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width, height * 0.8);
  ctx.lineTo(width * 0.76, height * 0.7);
  ctx.lineTo(width * 0.74, height * 0.8);
  ctx.lineTo(width, height * 0.94);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.fillRect(0, height * 0.8, width * 0.05, height * 0.1);
  ctx.fillRect(width * 0.95, height * 0.8, width * 0.05, height * 0.1);
  ctx.restore();
}

export function drawCargoCrateFalling(ctx, state, width, height, crate, project) {
  const p = project(state, width, height, crate.x, crate.z, crate.alt);
  if (!p) return;
  const s = Math.max(8, Math.min(90, 52 * p.scale));
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(state.t * 2 + crate.spin) * 0.3);
  // Little parachute canopy: supplies, not bombs.
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.arc(0, -s * 0.85, s * 0.85, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -s * 0.85, s * 0.42, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d3d1e';
  ctx.lineWidth = Math.max(1.5, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, -s * 0.85); ctx.lineTo(-s * 0.32, -s * 0.1);
  ctx.moveTo(s * 0.85, -s * 0.85); ctx.lineTo(s * 0.32, -s * 0.1);
  ctx.moveTo(0, -s * 1.68); ctx.lineTo(0, -s * 0.1);
  ctx.stroke();
  ctx.fillStyle = '#c98a3d';
  ctx.fillRect(-s * 0.42, -s * 0.1, s * 0.84, s * 0.84);
  ctx.strokeStyle = '#7a4d16';
  ctx.lineWidth = Math.max(2, s * 0.09);
  ctx.strokeRect(-s * 0.42, -s * 0.1, s * 0.84, s * 0.84);
  ctx.fillStyle = '#e63946';
  ctx.fillRect(-s * 0.09, s * 0.08, s * 0.18, s * 0.48);
  ctx.fillRect(-s * 0.24, s * 0.23, s * 0.48, s * 0.18);
  ctx.restore();
}

export function drawEscortPlane(ctx, state, width, height, project) {
  const escort = state.objective.escort;
  if (!escort) return;
  const p = project(state, width, height, escort.x, escort.z, escort.alt);
  if (!p) return;
  const s = Math.max(14, Math.min(150, 95 * p.scale));
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(state.t * 2.6) * s * 0.05);
  ctx.rotate(Math.sin(state.t * 0.7) * 0.12);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.34, s * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-s * 1.05, -s * 0.09, s * 2.1, s * 0.18);
  ctx.fillStyle = '#1b7fd4';
  ctx.fillRect(-s * 1.05, -s * 0.09, s * 0.3, s * 0.18);
  ctx.fillRect(s * 0.75, -s * 0.09, s * 0.3, s * 0.18);
  ctx.fillStyle = '#1b7fd4';
  roundedPath(ctx, [[-s * 0.08, -s * 0.05], [s * 0.06, -s * 0.62], [s * 0.3, -s * 0.58], [s * 0.3, -s * 0.05]]);
  ctx.fill();
  drawPropBlur(ctx, 0, -s * 0.34, s * 0.42, 0.7, state.t);
  ctx.restore();
}
