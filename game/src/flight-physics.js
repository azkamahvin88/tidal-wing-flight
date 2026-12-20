// TIDAL WING — how the seaplane flies: throttle, lift, stall, wind,
// fuel, damage, cargo, escort logic and landing judgement. Forgiving
// enough to learn, honest enough that speed and sink rate matter.

import { RUNWAY, LAGOON_ZONE, ISLANDS, headingVector } from './terrain-atolls.js';
import { SORTIES, starsForSortie } from './missions-sorties.js';

const KT_TO_MS = 0.514444;
const FT_TO_M = 0.3048;

export function stallSpeedFor(state) {
  const wingBonus = state.refits.wing * 6;
  const flapBonus = state.plane.flap ? 9 : 0;
  return 52 - wingBonus - flapBonus;
}

export function surfaceAt(state) {
  // Returns what is under the floats: runway, lagoon, island grass or sea.
  const { x, z } = state.plane;
  if (Math.abs(x - RUNWAY.x) <= RUNWAY.halfWidth + 6 && z >= RUNWAY.zNear - 30 && z <= RUNWAY.zFar + 30) {
    return 'runway';
  }
  if (Math.hypot(x - LAGOON_ZONE.x, z - LAGOON_ZONE.z) <= LAGOON_ZONE.r) return 'lagoon';
  for (const island of ISLANDS) {
    if (island.kind === 'lagoon') continue;
    if (Math.hypot(x - island.x, z - island.z) <= island.r * 0.78) return 'land';
  }
  return 'sea';
}

export function gradeLanding(state, surface) {
  const plane = state.plane;
  const sinkFpm = Math.abs(Math.min(0, plane.vs)) * 60;
  const speedPenalty = Math.max(0, plane.spd - 68) * 14;
  const sinkPenalty = Math.max(0, sinkFpm - 260) * 1.1;
  const bankPenalty = Math.abs(plane.roll) * 9;
  let alignmentPenalty = 0;
  if (surface === 'runway') {
    const offCentre = Math.abs(plane.x - RUNWAY.x);
    alignmentPenalty = offCentre * 7 + Math.abs(((plane.hdg + 540) % 360) - 180) * 0;
    const headingError = Math.min(Math.abs(plane.hdg), Math.abs(360 - plane.hdg));
    alignmentPenalty += headingError * 11;
  }
  let score = Math.round(1000 - speedPenalty - sinkPenalty - bankPenalty - alignmentPenalty);
  if (surface === 'sea' || surface === 'lagoon') score = Math.round(score * 0.82);
  score = Math.max(60, Math.min(1000, score));
  let grade = 'ROUGH ARRIVAL';
  if (score >= 880) grade = 'GREASED IT!';
  else if (score >= 720) grade = 'SILK LANDING';
  else if (score >= 540) grade = 'FIRM BUT FINE';
  else if (score >= 340) grade = 'BOUNCY!';
  return { score, grade, sinkFpm: Math.round(sinkFpm) };
}

function applyDamage(state, amount, reason) {
  const plane = state.plane;
  plane.hull = Math.max(0, plane.hull - amount);
  state.shake = Math.min(1, state.shake + amount / 45);
  state.message = reason;
  state.messageT = 2.6;
  state.audio?.thud();
  if (plane.hull <= 0 && state.mode === 'fly') {
    state.mode = 'crash';
    state.crashReason = reason;
    state.audio?.crash();
  }
}

export function dropCargoCrate(state) {
  const obj = state.objective;
  if (obj.cargoLeft <= 0) {
    state.message = 'NO CRATES LEFT';
    state.messageT = 1.6;
    return;
  }
  if (state.crateCooldown > 0) return;
  obj.cargoLeft -= 1;
  state.crateCooldown = 0.9;
  const fwd = headingVector(state.plane.hdg);
  state.crates.push({
    x: state.plane.x + fwd.x * 14,
    z: state.plane.z + fwd.z * 14,
    alt: state.plane.alt - 12,
    vx: fwd.x * state.plane.spd * KT_TO_MS * 0.82,
    vz: fwd.z * state.plane.spd * KT_TO_MS * 0.82,
    vy: -6,
    spin: Math.random() * 6,
    splashed: false,
  });
  state.message = `CRATE AWAY • ${obj.cargoLeft} LEFT`;
  state.messageT = 1.8;
  state.audio?.drop();
}

function updateCrates(state, dt) {
  const obj = state.objective;
  for (const crate of state.crates) {
    if (crate.splashed) continue;
    // Parachute drag: forward speed bleeds off, descent settles gentle.
    crate.vx *= Math.max(0, 1 - dt * 0.55);
    crate.vz *= Math.max(0, 1 - dt * 0.55);
    crate.vy = Math.max(crate.vy - dt * 26, -17);
    crate.x += crate.vx * dt + state.wind.x * dt * 0.4;
    crate.z += crate.vz * dt + state.wind.z * dt * 0.4;
    crate.alt += crate.vy * dt;
    if (crate.alt <= 4) {
      crate.alt = 4;
      crate.splashed = true;
      const target = obj.dropTarget;
      const dist = target ? Math.hypot(crate.x - target.x, crate.z - target.z) : 9999;
      if (target && dist <= target.r) {
        obj.dropsLanded += 1;
        const bullseye = dist < target.r * 0.38;
        state.score += bullseye ? 650 : 400;
        state.message = bullseye ? 'BULLSEYE DROP! +650' : 'CRATE DELIVERED +400';
        state.messageT = 2.8;
        state.audio?.chime();
        burstConfetti(state, crate.x, crate.z, 60);
      } else {
        state.message = 'CRATE IN THE SEA — AIM UPWIND';
        state.messageT = 2.6;
        state.audio?.splash();
      }
    }
  }
  state.crates = state.crates.filter((crate) => !crate.splashed || state.t - (crate.doneAt || state.t) < 4);
}

export function burstConfetti(state, x, z, alt) {
  for (let i = 0; i < 42; i++) {
    state.particles.push({
      x, z, alt,
      vx: (Math.random() - 0.5) * 26,
      vz: (Math.random() - 0.5) * 26,
      vy: 12 + Math.random() * 26,
      life: 1.4 + Math.random(),
      hue: [45, 150, 200, 350][i % 4],
    });
  }
}

function updateParticles(state, dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.z += particle.vz * dt;
    particle.alt += particle.vy * dt;
    particle.vy -= dt * 30;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

function checkRingPass(state) {
  const obj = state.objective;
  const ring = obj.rings[obj.nextRing];
  if (!ring) return;
  const plane = state.plane;
  const dist = Math.hypot(plane.x - ring.x, plane.z - ring.z);
  const altDiff = Math.abs(plane.alt - ring.alt);
  if (dist < ring.r * 0.92 && altDiff < ring.r * 1.5) {
    ring.done = true;
    obj.ringsDone += 1;
    obj.nextRing += 1;
    const centred = dist < ring.r * 0.42 && altDiff < ring.r * 0.7;
    state.score += centred ? 380 : 250;
    state.message = centred ? `PERFECT RING! +380` : `RING ${obj.ringsDone}/${obj.rings.length} +250`;
    state.messageT = 2.4;
    state.audio?.chime();
    burstConfetti(state, ring.x, ring.z, ring.alt);
  }
}

function updateEscort(state, dt) {
  const escort = state.objective.escort;
  if (!escort) return;
  // The wingman flies a lazy oval over the atolls; stay with her.
  escort.hdg += Math.sin(state.t * 0.16) * dt * 7;
  const fwd = headingVector(escort.hdg);
  escort.x += fwd.x * escort.spd * KT_TO_MS * dt;
  escort.z += fwd.z * escort.spd * KT_TO_MS * dt;
  escort.alt = 720 + Math.sin(state.t * 0.4) * 55;
  const plane = state.plane;
  const dist = Math.hypot(plane.x - escort.x, plane.z - escort.z);
  const altDiff = Math.abs(plane.alt - escort.alt);
  state.escortNear = dist < 430 && altDiff < 260;
  if (state.escortNear && state.objective.ringsDone >= state.objective.rings.length) {
    state.objective.escortTime += dt;
    if (Math.floor(state.objective.escortTime) % 10 === 0 && state.objective.escortTime > 1) {
      state.score += dt * 6;
    }
  }
}

function checkObjectiveComplete(state) {
  const obj = state.objective;
  const sortie = SORTIES[state.missionIndex];
  if (obj.finished || state.mode !== 'fly') return;
  const ringsDone = obj.ringsDone >= obj.rings.length;
  let complete = false;
  switch (obj.type) {
    case 'rings':
      complete = ringsDone;
      break;
    case 'drop':
      complete = ringsDone && obj.dropsLanded >= obj.dropsNeeded;
      break;
    case 'rescue':
      complete = ringsDone && obj.rescued && state.plane.alt > 320;
      break;
    case 'climb':
      complete = ringsDone && state.plane.alt >= obj.targetAlt;
      break;
    case 'escort':
      complete = ringsDone && obj.escortTime >= sortie.escortSeconds;
      break;
    case 'landing':
      complete = obj.landed;
      break;
    case 'final':
      complete = ringsDone && obj.dropsLanded >= obj.dropsNeeded && obj.landed;
      break;
    default:
      complete = false;
  }
  if (complete) {
    obj.finished = true;
    state.mode = 'done';
    state.earnedStars = starsForSortie(state);
    state.score += Math.round(state.plane.hull * 4 + state.plane.fuel * 3);
    const previous = state.stars[sortie.id] || 0;
    if (state.earnedStars > previous) {
      state.points += (state.earnedStars - previous) * 220 + 180;
      state.stars[sortie.id] = state.earnedStars;
    } else {
      state.points += 90;
    }
    state.saveProgress?.();
    state.audio?.fanfare();
  }
}

export function stepFlightPhysics(state, dt, input) {
  const plane = state.plane;
  const sortie = SORTIES[state.missionIndex];
  state.elapsed += dt;
  state.crateCooldown = Math.max(0, state.crateCooldown - dt);

  // --- Controls shape the targets; the airframe chases them with lag. ---
  const throttleRate = 0.55;
  if (input.throttleUp) plane.throttle = Math.min(1, plane.throttle + throttleRate * dt);
  if (input.throttleDown) plane.throttle = Math.max(0, plane.throttle - throttleRate * dt);
  const pitchTarget = input.pitch * 17;
  const rollTarget = input.roll * 46;
  plane.pitch += (pitchTarget - plane.pitch) * Math.min(1, dt * 2.6);
  plane.roll += (rollTarget - plane.roll) * Math.min(1, dt * 2.2);

  // --- Wind: steady push plus gusts that grow with the sortie. ---
  const gust = Math.sin(state.t * 0.9) * 0.5 + Math.sin(state.t * 2.7) * 0.3;
  const windKt = sortie.windKt * (1 + gust * (sortie.palette === 'storm' ? 0.75 : 0.3));
  const windFrom = 315;
  const windRad = ((windFrom + 180) * Math.PI) / 180;
  state.wind.x = Math.sin(windRad) * windKt * KT_TO_MS;
  state.wind.z = Math.cos(windRad) * windKt * KT_TO_MS;
  state.wind.kt = Math.round(windKt);
  if (sortie.palette === 'storm') {
    plane.roll += Math.sin(state.t * 3.1) * dt * 9;
    plane.pitch += Math.sin(state.t * 2.3 + 1) * dt * 4;
  }

  // --- Speed: thrust against drag, gravity along the flight path. ---
  const engineBonus = 1 + state.refits.engine * 0.12;
  const maxSpeed = 158 * engineBonus;
  const dragTarget = plane.throttle * maxSpeed - (plane.flap ? 17 : 0) - (plane.gear ? 7 : 0);
  plane.spd += (dragTarget - plane.spd) * Math.min(1, dt * 0.32);
  plane.spd -= Math.sin((plane.pitch * Math.PI) / 180) * dt * 21;
  plane.spd = Math.max(0, Math.min(196, plane.spd));

  // --- Turn: banked lift swings the nose; coordinated and readable. ---
  const turnRate = (plane.roll / 46) * 26 * Math.min(1.25, 105 / Math.max(55, plane.spd));
  plane.hdg = ((plane.hdg + turnRate * dt) % 360 + 360) % 360;

  // --- Lift, stall and vertical speed. ---
  const stall = stallSpeedFor(state);
  plane.stalling = plane.spd < stall && plane.alt > 26;
  let liftFps = Math.sin((plane.pitch * Math.PI) / 180) * plane.spd * KT_TO_MS / FT_TO_M;
  if (plane.flap) liftFps += 3.2;
  if (plane.stalling) {
    liftFps -= (stall - plane.spd) * 0.85;
    plane.pitch -= dt * 7; // nose drops: the classic stall break
    if (state.t - (state.lastStallWarn || 0) > 1.1) {
      state.lastStallWarn = state.t;
      state.audio?.warn();
    }
  }
  // Volcano thermal: free lift inside the smoke column.
  const thermalDist = Math.hypot(plane.x + 1250, plane.z - 3700);
  state.inThermal = thermalDist < 720 && plane.alt < 2900;
  if (state.inThermal) liftFps += 13 * (1 - thermalDist / 720);
  plane.vs += (liftFps - plane.vs) * Math.min(1, dt * 1.9);

  // --- Move through the world, wind included. ---
  const fwd = headingVector(plane.hdg);
  const groundMs = plane.spd * KT_TO_MS;
  plane.x += (fwd.x * groundMs + state.wind.x * 0.55) * dt;
  plane.z += (fwd.z * groundMs + state.wind.z * 0.55) * dt;
  plane.alt += plane.vs * dt;
  plane.alt = Math.min(plane.alt, 5200);

  // --- Fuel burns with throttle; empty tanks glide, they do not stop. ---
  if (plane.fuel > 0) {
    plane.fuel = Math.max(0, plane.fuel - dt * (0.22 + plane.throttle * 0.85));
    if (plane.fuel === 0) {
      state.message = 'TANKS DRY — GLIDE TO WATER';
      state.messageT = 3.2;
    }
  } else {
    plane.throttle = Math.max(0, plane.throttle - dt * 0.4);
  }

  // --- Touchdown: judge it, bounce it, or break it. ---
  const surface = surfaceAt(state);
  state.surfaceBelow = surface;
  if (plane.alt <= 7) {
    plane.alt = 7;
    const sinkFpm = Math.abs(Math.min(0, plane.vs)) * 60;
    const floatForgiveness = state.refits.floats * 130;
    const hardLimit = surface === 'land' ? 520 : 880 + floatForgiveness;
    if (sinkFpm > hardLimit || plane.spd > 128) {
      applyDamage(state, surface === 'land' ? 55 : 38, surface === 'land' ? 'HIT THE ISLAND HARD' : 'SLAMMED THE SEA');
      plane.vs = Math.abs(plane.vs) * 0.32;
      plane.alt = 26;
      plane.spd *= 0.82;
      state.audio?.splash();
    } else {
      const wasAirborne = !state.onSurface;
      state.onSurface = surface;
      plane.vs = Math.max(plane.vs, 0);
      if (plane.throttle < 0.42) {
        plane.spd = Math.max(0, plane.spd - dt * (surface === 'runway' ? 15 : 19));
      }
      if (wasAirborne && plane.spd > 34) {
        const landing = gradeLanding(state, surface);
        if (landing.score > state.objective.landingScore) {
          state.objective.landingScore = landing.score;
          state.objective.landingGrade = landing.grade;
        }
        state.objective.landed = true;
        state.landingFlash = landing;
        state.landingFlashT = 4.2;
        state.message = `${landing.grade} +${landing.score}`;
        state.messageT = 3.4;
        state.audio?.splash();
        if (surface === 'lagoon' && state.objective.rescueZone && !state.objective.rescued) {
          state.objective.rescued = true;
          state.score += 800;
          state.message = 'SWIMMER ABOARD! +800 — CLIMB AWAY';
          state.messageT = 3.6;
          state.audio?.chime();
        }
      }
      if (surface === 'land' && plane.spd > 26) {
        applyDamage(state, dt * 16, 'DRAGGING THROUGH PALMS');
        plane.spd = Math.max(0, plane.spd - dt * 30);
      }
    }
  } else if (plane.alt > 40) {
    state.onSurface = null;
  }

  // Skimming spray costs a little hull if you drag the floats at speed.
  if (plane.alt < 22 && plane.spd > 118 && surface !== 'runway') {
    applyDamage(state, dt * 5, 'FLOATS DIGGING IN');
  }

  checkRingPass(state);
  updateCrates(state, dt);
  updateParticles(state, dt);
  updateEscort(state, dt);
  checkObjectiveComplete(state);
  state.shake = Math.max(0, state.shake - dt * 1.6);
  state.messageT = Math.max(0, state.messageT - dt);
  state.landingFlashT = Math.max(0, (state.landingFlashT || 0) - dt);
}
