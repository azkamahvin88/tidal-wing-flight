// TIDAL WING — flight instruments and mission chrome. Rule one: ALT,
// SPD and HDG are readable in a thumbnail. Rule two: every gauge is lit,
// labelled and honest — throttle, fuel, hull and attitude all move.

import { roundRectPath, drawCompassStrip, drawAtollMinimap } from './minimap-compass.js';
import { SORTIES, CHAPTERS, REFITS, objectiveHeadline, scoreBreakdown } from './missions-sorties.js';
import { stallSpeedFor } from './flight-physics.js';

function panel(ctx, x, y, w, h, alpha = 0.84) {
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = `rgba(8,32,54,${alpha})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bigReadout(ctx, x, y, w, label, value, unit, accent) {
  panel(ctx, x, y, w, 86);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = accent;
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(label, x + 16, y + 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(value, x + 14, y + 74);
  const valueWidth = ctx.measureText(value).width;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(unit, x + 20 + valueWidth, y + 74);
  ctx.restore();
}

export function drawPrimaryFlightData(ctx, state, width, height) {
  const plane = state.plane;
  const x = 18;
  let y = 18;
  const w = 196;
  bigReadout(ctx, x, y, w, 'ALT', String(Math.max(0, Math.round(plane.alt))), 'FT', '#7fd4ff');
  y += 96;
  const stall = stallSpeedFor(state);
  const spdAccent = plane.spd < stall + 8 ? '#ff6b5e' : '#8dff9a';
  bigReadout(ctx, x, y, w, 'SPD', String(Math.round(plane.spd)), 'KT', spdAccent);
  y += 96;
  const hdg = String(Math.round(plane.hdg) % 360).padStart(3, '0');
  bigReadout(ctx, x, y, w, 'HDG', `${hdg}°`, '', '#ffd166');
  // Vertical speed tape under the stack: climb green, sink red.
  y += 96;
  panel(ctx, x, y, w, 52);
  const vsFpm = Math.round(plane.vs * 60);
  ctx.save();
  ctx.fillStyle = vsFpm >= 0 ? '#8dff9a' : '#ff9a8a';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${vsFpm >= 0 ? '▲' : '▼'} ${Math.abs(vsFpm)}`, x + 16, y + 36);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('FT/MIN', x + 118, y + 36);
  ctx.restore();
}

export function drawMissionBanner(ctx, state, width, height) {
  const headline = objectiveHeadline(state);
  ctx.save();
  ctx.font = '900 34px system-ui, sans-serif';
  const textWidth = ctx.measureText(headline).width;
  const w = Math.min(width * 0.62, textWidth + 64);
  const x = width / 2 - w / 2;
  const y = height * 0.088;
  roundRectPath(ctx, x, y, w, 56, 16);
  ctx.fillStyle = 'rgba(179,32,44,0.92)';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(headline, width / 2, y + 30);
  ctx.restore();
}

export function drawScoreChip(ctx, state, width, height) {
  const sortie = SORTIES[state.missionIndex];
  ctx.save();
  ctx.font = '900 27px system-ui, sans-serif';
  const label = `★ ${state.score}   ${sortie.name}`;
  const w = ctx.measureText(label).width + 44;
  const x = 18;
  const y = height - 104;
  panel(ctx, x, y, w, 44, 0.78);
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + 24);
  ctx.restore();
}

function gaugeDial(ctx, cx, cy, radius, label, frac, color, valueText) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8,32,54,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Lit arc showing the value.
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.78, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * Math.max(0, Math.min(1, frac)));
  ctx.strokeStyle = color;
  ctx.lineWidth = radius * 0.2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.78, Math.PI * 0.75, Math.PI * 2.25);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = radius * 0.2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${radius * 0.52}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(valueText, cx, cy + radius * 0.04);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = `800 ${radius * 0.3}px system-ui, sans-serif`;
  ctx.fillText(label, cx, cy + radius * 0.58);
  ctx.restore();
}

export function drawAttitudeBall(ctx, state, cx, cy, radius) {
  const plane = state.plane;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#57b6ec';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate((-plane.roll * Math.PI) / 180);
  const pitchShift = plane.pitch * radius * 0.045;
  ctx.fillStyle = '#1d9db4';
  ctx.fillRect(-radius * 1.4, pitchShift, radius * 2.8, radius * 1.6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-radius * 1.4, pitchShift - 2, radius * 2.8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const step of [-2, -1, 1, 2]) {
    const w = radius * (step % 2 === 0 ? 0.62 : 0.4);
    ctx.fillRect(-w / 2, pitchShift + step * radius * 0.34 - 1.5, w, 3);
  }
  ctx.restore();
  // Fixed aircraft symbol.
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = Math.max(3, radius * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.72, cy);
  ctx.lineTo(cx - radius * 0.22, cy);
  ctx.lineTo(cx - radius * 0.22, cy + radius * 0.16);
  ctx.moveTo(cx + radius * 0.72, cy);
  ctx.lineTo(cx + radius * 0.22, cy);
  ctx.lineTo(cx + radius * 0.22, cy + radius * 0.16);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `800 ${radius * 0.3}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('ATT', cx, cy + radius * 0.82);
  ctx.restore();
}

export function drawEngineCluster(ctx, state, width, height) {
  const plane = state.plane;
  const radius = Math.max(42, Math.min(58, height * 0.078));
  const baseY = height - radius - 28;
  const startX = width - radius - 22;
  const gap = radius * 2 + 14;
  drawAttitudeBall(ctx, state, startX - gap * 3, baseY, radius);
  gaugeDial(ctx, startX - gap * 2, baseY, radius, 'THR', plane.throttle, '#ffd166', `${Math.round(plane.throttle * 100)}`);
  const fuelColor = plane.fuel < 22 ? '#ff6b5e' : '#8dff9a';
  gaugeDial(ctx, startX - gap, baseY, radius, 'FUEL', plane.fuel / 100, fuelColor, `${Math.round(plane.fuel)}`);
  const hullColor = plane.hull < 38 ? '#ff6b5e' : plane.hull < 68 ? '#ffd166' : '#7fd4ff';
  gaugeDial(ctx, startX, baseY, radius, 'HULL', plane.hull / 100, hullColor, `${Math.round(plane.hull)}`);
  // Flap / float / wind chips above the cluster.
  ctx.save();
  ctx.font = '900 19px system-ui, sans-serif';
  const chips = [
    plane.flap ? 'FLAP DN' : 'FLAP UP',
    plane.gear ? 'FLOATS DN' : 'FLOATS UP',
    `WIND ${state.wind.kt || 0} KT`,
  ];
  let chipX = width - 18;
  const chipY = baseY - radius - 46;
  for (let i = chips.length - 1; i >= 0; i--) {
    const w = ctx.measureText(chips[i]).width + 30;
    chipX -= w;
    panel(ctx, chipX, chipY, w, 36, 0.8);
    ctx.fillStyle = i === 2 ? '#7fd4ff' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(chips[i], chipX + w / 2, chipY + 19);
    chipX -= 10;
  }
  ctx.restore();
}

export function drawWarnings(ctx, state, width, height) {
  const plane = state.plane;
  const warnings = [];
  if (plane.stalling) warnings.push({ text: '⚠ STALL — NOSE DOWN', color: '#e63946' });
  if (plane.fuel < 18 && plane.fuel > 0) warnings.push({ text: '⚠ LOW FUEL', color: '#e07a1a' });
  if (plane.hull < 38) warnings.push({ text: '⚠ HULL CRITICAL', color: '#e63946' });
  if (state.inThermal) warnings.push({ text: 'THERMAL LIFT ↑', color: '#1d9d6c' });
  if (state.escortNear) warnings.push({ text: 'IN FORMATION ✓', color: '#1d9d6c' });
  ctx.save();
  let y = height * 0.2;
  for (const warning of warnings) {
    if (warning.color === '#e63946' && Math.floor(state.t * 3) % 2 === 0) {
      y += 54;
      continue;
    }
    ctx.font = '900 28px system-ui, sans-serif';
    const w = ctx.measureText(warning.text).width + 48;
    roundRectPath(ctx, width / 2 - w / 2, y, w, 46, 12);
    ctx.fillStyle = warning.color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(warning.text, width / 2, y + 25);
    y += 54;
  }
  ctx.restore();
}

export function drawCentreMessage(ctx, state, width, height) {
  if (state.messageT <= 0 || !state.message) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.messageT / 0.5);
  ctx.font = '900 40px system-ui, sans-serif';
  const w = ctx.measureText(state.message).width + 64;
  const x = width / 2 - w / 2;
  const y = height * 0.3;
  roundRectPath(ctx, x, y, w, 64, 16);
  ctx.fillStyle = 'rgba(8,32,54,0.88)';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message, width / 2, y + 34);
  ctx.restore();
}

export function drawLandingFlash(ctx, state, width, height) {
  if (!state.landingFlash || state.landingFlashT <= 0) return;
  const flash = state.landingFlash;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.landingFlashT / 0.6);
  const w = 540;
  const x = width / 2 - w / 2;
  const y = height * 0.3;
  panel(ctx, x, y, w, 118, 0.9);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.fillText(flash.grade, width / 2, y + 50);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`LANDING +${flash.score} · SINK ${flash.sinkFpm} FT/MIN`, width / 2, y + 90);
  ctx.restore();
}

export function drawFlightHud(ctx, state, width, height) {
  drawCompassStrip(ctx, state, width, height);
  drawMissionBanner(ctx, state, width, height);
  drawPrimaryFlightData(ctx, state, width, height);
  drawAtollMinimap(ctx, state, width, height);
  if (state.cam !== 'cockpit') drawEngineCluster(ctx, state, width, height);
  drawWarnings(ctx, state, width, height);
  drawCentreMessage(ctx, state, width, height);
  drawLandingFlash(ctx, state, width, height);
  if (state.cam !== 'cockpit') drawScoreChip(ctx, state, width, height);
  // Controls reminder, small but present, bottom-left.
  ctx.save();
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.strokeStyle = 'rgba(8,32,54,0.7)';
  ctx.lineWidth = 3;
  const hint = 'W/S throttle · ←→↑↓ fly · SPACE drop · C camera · P pause';
  ctx.strokeText(hint, 18, height - 20);
  ctx.fillText(hint, 18, height - 20);
  ctx.restore();
}

export function drawCockpitDashboard(ctx, state, width, height) {
  // The cockpit gets its own big lit panel: six gauges and a yoke that
  // moves with the controls, so the instruments visibly get flown.
  const panelH = height * 0.3;
  const y = height - panelH;
  ctx.save();
  const grad = ctx.createLinearGradient(0, y, 0, height);
  grad.addColorStop(0, '#24384a');
  grad.addColorStop(1, '#101c28');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(width * 0.06, height);
  ctx.lineTo(width * 0.1, y + panelH * 0.24);
  ctx.quadraticCurveTo(width / 2, y - panelH * 0.16, width * 0.9, y + panelH * 0.24);
  ctx.lineTo(width * 0.94, height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const radius = Math.min(62, height * 0.082);
  const cy = y + panelH * 0.46;
  const centres = [0.2, 0.32, 0.44, 0.56, 0.68, 0.8].map((f) => width * f);
  const plane = state.plane;
  gaugeDial(ctx, centres[0], cy, radius, 'SPD KT', plane.spd / 180, '#8dff9a', String(Math.round(plane.spd)));
  drawAttitudeBall(ctx, state, centres[1], cy, radius);
  gaugeDial(ctx, centres[2], cy, radius, 'ALT FT', plane.alt / 3000, '#7fd4ff', String(Math.round(plane.alt)));
  gaugeDial(ctx, centres[3], cy, radius, 'HDG', plane.hdg / 360, '#ffd166', `${String(Math.round(plane.hdg) % 360).padStart(3, '0')}°`);
  gaugeDial(ctx, centres[4], cy, radius, 'THR', plane.throttle, '#ffd166', `${Math.round(plane.throttle * 100)}`);
  gaugeDial(ctx, centres[5], cy, radius, 'FUEL', plane.fuel / 100, plane.fuel < 22 ? '#ff6b5e' : '#8dff9a', String(Math.round(plane.fuel)));
  // Yoke: column plus ram-horn wheel, rotated by roll, pushed by pitch.
  const yokeX = width / 2;
  const yokeY = height - 6 - plane.pitch * 1.2;
  ctx.save();
  ctx.translate(yokeX, yokeY);
  ctx.rotate((plane.roll * Math.PI) / 180 * 0.8);
  ctx.strokeStyle = '#0c141e';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.82, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.strokeStyle = '#3c5a74';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.82, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.fillStyle = '#16222e';
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.18, radius * 0.42, radius * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.font = `900 ${radius * 0.3}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TW', 0, radius * 0.2);
  ctx.restore();
  // Throttle quadrant on the right of the panel.
  const quadX = width * 0.885;
  const quadY = y + panelH * 0.3;
  const quadH = panelH * 0.52;
  ctx.fillStyle = '#0c141e';
  roundRectPath(ctx, quadX - 13, quadY, 26, quadH, 12);
  ctx.fill();
  const leverY = quadY + quadH * (1 - plane.throttle);
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.arc(quadX, leverY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THR', quadX, quadY + quadH + 22);
  ctx.restore();
}

function menuButton(ctx, state, x, y, w, h, label, action, accent = '#e63946', fontPx = 24) {
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${fontPx}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  state.buttons.push({ x, y, w, h, action });
}

export function drawMainMenu(ctx, state, width, height) {
  state.buttons = [];
  ctx.save();
  // Title block top-left over the live scene: the plane still hero-frames.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(8,32,54,0.55)';
  roundRectPath(ctx, 26, 20, Math.min(width * 0.56, 700), 128, 20);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('TIDAL WING', 52, 86);
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText('RESCUE OVER THE CORAL ATOLLS', 54, 124);
  // Sortie cards: three chapters, nine missions, stars you earned.
  const cardW = Math.min(330, width * 0.26);
  const cardH = 76;
  const gapX = 16;
  const totalW = cardW * 3 + gapX * 2;
  const startX = width / 2 - totalW / 2;
  const startY = height * 0.345;
  for (let chapter = 0; chapter < 3; chapter++) {
    const cx = startX + chapter * (cardW + gapX);
    ctx.fillStyle = 'rgba(8,32,54,0.85)';
    roundRectPath(ctx, cx, startY - 44, cardW, 36, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(CHAPTERS[chapter].name, cx + cardW / 2, startY - 20);
    const sorties = SORTIES.filter((sortie) => sortie.chapter === chapter);
    sorties.forEach((sortie, row) => {
      const index = SORTIES.indexOf(sortie);
      const y = startY + row * (cardH + 12);
      const selected = index === state.missionIndex;
      roundRectPath(ctx, cx, y, cardW, cardH, 14);
      ctx.fillStyle = selected ? 'rgba(230,57,70,0.95)' : 'rgba(8,32,54,0.86)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = selected ? 3.5 : 2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 20px system-ui, sans-serif';
      ctx.fillText(sortie.name, cx + 16, y + 30);
      ctx.font = '600 16.5px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      wrapText(ctx, sortie.brief, cx + 16, y + 52, cardW - 40, 19, 2);
      const stars = state.stars[sortie.id] || 0;
      ctx.font = '900 19px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd166';
      ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), cx + cardW - 14, y + 30);
      state.buttons.push({ x: cx, y, w: cardW, h: cardH, action: `mission:${index}` });
    });
  }
  // Refit shop strip + launch button.
  const shopY = startY + 3 * (cardH + 10) + 6;
  ctx.fillStyle = 'rgba(8,32,54,0.85)';
  roundRectPath(ctx, startX, shopY, totalW, 56, 14);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText(`REFIT POINTS ${state.points}`, startX + 18, shopY + 36);
  REFITS.forEach((refit, i) => {
    const owned = state.refits[refit.id] > 0;
    const bx = startX + 250 + i * ((totalW - 270) / 4);
    const bw = (totalW - 270) / 4 - 10;
    menuButton(
      ctx, state, bx, shopY + 10, bw, 44,
      owned ? `${refit.name} ✓` : `${refit.name} ${refit.cost}`,
      `refit:${refit.id}`,
      owned ? '#1d9d6c' : state.points >= refit.cost ? '#1b7fd4' : '#5a6d7c',
      19,
    );
  });
  const launchW = 380;
  menuButton(ctx, state, width / 2 - launchW / 2, shopY + 66, launchW, 54, '▶  TAKE OFF', 'launch', '#e63946', 28);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('W/S throttle · arrows / A D fly · F flap · G floats · SPACE drop crate · C camera · mouse steer with M', width / 2, shopY + 142);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines) return;
    } else {
      line = test;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

export function drawPauseOverlay(ctx, state, width, height) {
  state.buttons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(8,32,54,0.55)';
  ctx.fillRect(0, 0, width, height);
  panel(ctx, width / 2 - 260, height / 2 - 170, 520, 340, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', width / 2, height / 2 - 96);
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('W/S throttle · arrows fly · F flap · G floats', width / 2, height / 2 - 48);
  ctx.fillText('SPACE drop · C camera · R restart sortie', width / 2, height / 2 - 18);
  menuButton(ctx, state, width / 2 - 170, height / 2 + 22, 340, 56, 'RESUME', 'resume', '#1d9d6c', 26);
  menuButton(ctx, state, width / 2 - 170, height / 2 + 92, 340, 56, 'MISSION SELECT', 'menu', '#1b7fd4', 24);
  ctx.restore();
}

export function drawSortieComplete(ctx, state, width, height) {
  state.buttons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(8,32,54,0.45)';
  ctx.fillRect(0, 0, width, height);
  const w = 560;
  const h = 470;
  const x = width / 2 - w / 2;
  const y = height / 2 - h / 2;
  panel(ctx, x, y, w, h, 0.95);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText('SORTIE COMPLETE!', width / 2, y + 66);
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('★'.repeat(state.earnedStars || 1) + '☆'.repeat(3 - (state.earnedStars || 1)), width / 2, y + 136);
  ctx.font = '800 24px system-ui, sans-serif';
  let lineY = y + 188;
  for (const [label, value] of scoreBreakdown(state)) {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(label, x + 70, lineY);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(value), x + w - 70, lineY);
    lineY += 36;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`SCORE ${state.score}`, width / 2, lineY + 16);
  menuButton(ctx, state, x + 50, y + h - 84, 210, 56, 'NEXT SORTIE', 'next', '#e63946', 23);
  menuButton(ctx, state, x + w - 260, y + h - 84, 210, 56, 'MISSIONS', 'menu', '#1b7fd4', 23);
  ctx.restore();
}

export function drawCrashOverlay(ctx, state, width, height) {
  state.buttons = [];
  ctx.save();
  ctx.fillStyle = 'rgba(90,16,22,0.5)';
  ctx.fillRect(0, 0, width, height);
  const w = 560;
  const h = 360;
  const x = width / 2 - w / 2;
  const y = height / 2 - h / 2;
  panel(ctx, x, y, w, h, 0.95);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = '900 50px system-ui, sans-serif';
  ctx.fillText('TW-01 IS DOWN', width / 2, y + 76);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(state.crashReason || 'THE SEA WON THIS ONE', width / 2, y + 128);
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('Slow down, flare gently, and the floats forgive almost anything.', width / 2, y + 172);
  ctx.fillText(`Score kept: ${state.score}`, width / 2, y + 210);
  menuButton(ctx, state, x + 50, y + h - 88, 210, 58, 'FLY AGAIN', 'restart', '#e63946', 24);
  menuButton(ctx, state, x + w - 260, y + h - 88, 210, 58, 'MISSIONS', 'menu', '#1b7fd4', 24);
  ctx.restore();
}
