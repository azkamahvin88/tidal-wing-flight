// TIDAL WING — nine rescue sorties in three chapters. Each sortie is a
// different decision: thread rings, drop supplies, pick up a swimmer,
// ride a storm, chase lanterns, climb a thermal, escort a friend,
// grease a landing, then fly the dawn home.

export const CHAPTERS = [
  { name: 'CHAPTER 1 · FIRST WINGS', blurb: 'Learn the atolls. Big rings, kind wind.' },
  { name: 'CHAPTER 2 · HARD WEATHER', blurb: 'Storms, dusk lanterns and a volcano thermal.' },
  { name: 'CHAPTER 3 · THE LONG RESCUE', blurb: 'Escort, precision, and the final dawn run.' },
];

function ringRoute(points, radius) {
  return points.map((point, index) => ({
    index,
    x: point[0],
    z: point[1],
    alt: point[2],
    r: radius,
    done: false,
  }));
}

export const SORTIES = [
  {
    id: 'ring-run',
    chapter: 0,
    name: '1 · RING RUN',
    banner: 'RING RUN',
    brief: 'Thread every gold ring over the home atolls.',
    type: 'rings',
    palette: 'day',
    start: { x: 0, z: -160, alt: 520, hdg: 4, spd: 112 },
    windKt: 6, fuel: 100, par: 150,
    rings: () => ringRoute([
      [30, 420, 520], [-240, 980, 560], [-560, 1500, 500], [-140, 2050, 620],
      [330, 2450, 560], [760, 2050, 500], [620, 1400, 580], [300, 900, 520],
    ], 62),
  },
  {
    id: 'supply-drop',
    chapter: 0,
    name: '2 · SUPPLY DROP',
    banner: 'DROP SUPPLIES',
    brief: 'Drop 3 parachute crates into Kala Village lagoon.',
    type: 'drop',
    palette: 'day',
    start: { x: 520, z: -120, alt: 640, hdg: 335, spd: 108 },
    windKt: 8, fuel: 100, par: 170,
    cargo: 5, dropsNeeded: 3,
    rings: () => ringRoute([[80, 520, 600], [-420, 860, 560]], 66),
  },
  {
    id: 'lagoon-rescue',
    chapter: 0,
    name: '3 · LAGOON RESCUE',
    banner: 'RESCUE PICKUP',
    brief: 'Land on the green lagoon ring, pick up the swimmer, climb away.',
    type: 'rescue',
    palette: 'day',
    start: { x: 120, z: 700, alt: 560, hdg: 28, spd: 104 },
    windKt: 7, fuel: 100, par: 190,
    rings: () => ringRoute([[520, 1500, 520], [880, 2050, 440]], 66),
  },
  {
    id: 'storm-run',
    chapter: 1,
    name: '4 · STORM RUN',
    banner: 'STORM RUN',
    brief: 'Gusts shove the wing. Small inputs, steady throttle.',
    type: 'rings',
    palette: 'storm',
    start: { x: -500, z: -200, alt: 700, hdg: 18, spd: 124 },
    windKt: 26, fuel: 92, par: 165,
    rings: () => ringRoute([
      [-260, 560, 680], [220, 1050, 760], [700, 1500, 640], [420, 2200, 820],
      [-160, 2700, 700], [-640, 2150, 780], [-520, 1350, 660], [60, 800, 720],
    ], 58),
  },
  {
    id: 'lantern-run',
    chapter: 1,
    name: '5 · LANTERN RUN',
    banner: 'LANTERN RUN',
    brief: 'Dusk rings lit by village lanterns. Stay bright, stay smooth.',
    type: 'rings',
    palette: 'lantern',
    start: { x: 700, z: -260, alt: 580, hdg: 348, spd: 110 },
    windKt: 9, fuel: 96, par: 170,
    rings: () => ringRoute([
      [520, 460, 560], [60, 900, 620], [-480, 1250, 540], [-820, 1850, 640],
      [-300, 2450, 580], [380, 2750, 660], [900, 2250, 560], [760, 1400, 600],
    ], 60),
  },
  {
    id: 'thermal-climb',
    chapter: 1,
    name: '6 · VOLCANO THERMAL',
    banner: 'THERMAL CLIMB',
    brief: 'Ride Mount Tidal\'s thermal through the rings to 2,400 ft.',
    type: 'climb',
    palette: 'day',
    start: { x: -260, z: 1500, alt: 760, hdg: 332, spd: 106 },
    windKt: 11, fuel: 88, par: 200,
    targetAlt: 2400,
    rings: () => ringRoute([
      [-700, 2350, 980], [-1050, 3050, 1350], [-1250, 3650, 1750], [-1050, 4200, 2150],
    ], 70),
  },
  {
    id: 'escort',
    chapter: 2,
    name: '7 · ESCORT',
    banner: 'ESCORT WINGMAN',
    brief: 'Stay near the yellow wingman for 45 seconds. Match her speed.',
    type: 'escort',
    palette: 'day',
    start: { x: -700, z: 200, alt: 720, hdg: 22, spd: 108 },
    windKt: 10, fuel: 100, par: 210,
    escortSeconds: 45,
    rings: () => ringRoute([[-300, 1100, 720], [300, 2000, 720]], 72),
  },
  {
    id: 'precision-landing',
    chapter: 2,
    name: '8 · PRECISION LANDING',
    banner: 'PRECISION LANDING',
    brief: 'One approach. Slow, aligned, gentle: grease it on Home Strip.',
    type: 'landing',
    palette: 'dawn',
    start: { x: 300, z: -520, alt: 780, hdg: 0, spd: 102 },
    windKt: 12, fuel: 80, par: 150,
    rings: () => ringRoute([[300, 420, 560], [300, 880, 330]], 58),
  },
  {
    id: 'final-dawn',
    chapter: 2,
    name: '9 · FINAL DAWN RUN',
    banner: 'FINAL DAWN RUN',
    brief: 'Every skill at once: rings, a drop, then land as the sun lifts.',
    type: 'final',
    palette: 'dawn',
    start: { x: -900, z: -420, alt: 640, hdg: 36, spd: 116 },
    windKt: 14, fuel: 100, par: 260,
    cargo: 3, dropsNeeded: 1,
    rings: () => ringRoute([
      [-420, 420, 600], [120, 920, 560], [620, 1350, 620],
      [420, 2050, 540], [-80, 2550, 640], [-620, 2050, 560],
    ], 60),
  },
];

export const REFITS = [
  { id: 'engine', name: 'ENGINE', cost: 400, blurb: '+12% thrust, climbs harder' },
  { id: 'wing', name: 'WING', cost: 350, blurb: 'Stall 6 kt slower, gentler turns' },
  { id: 'floats', name: 'FLOATS', cost: 300, blurb: 'Water landings forgive more' },
  { id: 'tank', name: 'TANK', cost: 250, blurb: '+30% fuel on every sortie' },
];

export function buildObjective(sortie) {
  const objective = {
    type: sortie.type,
    rings: sortie.rings ? sortie.rings() : [],
    nextRing: 0,
    ringsDone: 0,
    cargoLeft: sortie.cargo || 0,
    dropsLanded: 0,
    dropsNeeded: sortie.dropsNeeded || 0,
    dropTarget: null,
    rescueZone: null,
    rescued: false,
    escort: null,
    escortTime: 0,
    targetAlt: sortie.targetAlt || 0,
    landed: false,
    landingScore: 0,
    landingGrade: '',
    finished: false,
  };
  if (sortie.type === 'drop' || sortie.type === 'final') {
    objective.dropTarget = { x: -680, z: 1150, r: 270 };
  }
  if (sortie.type === 'rescue') {
    objective.rescueZone = { x: 1050, z: 2600, r: 340 };
  }
  if (sortie.type === 'escort') {
    objective.escort = { x: -560, z: 620, alt: 720, hdg: 24, spd: 96 };
  }
  return objective;
}

export function objectiveHeadline(state) {
  const sortie = SORTIES[state.missionIndex];
  const obj = state.objective;
  const ringText = obj.rings.length ? `RING ${Math.min(obj.ringsDone + 1, obj.rings.length)}/${obj.rings.length}` : '';
  switch (obj.type) {
    case 'rings':
      return `${sortie.banner} • ${ringText}`;
    case 'drop':
      return obj.ringsDone < obj.rings.length
        ? `${sortie.banner} • ${ringText}`
        : `${sortie.banner} • CRATES ${obj.dropsLanded}/${obj.dropsNeeded}`;
    case 'rescue':
      if (obj.ringsDone < obj.rings.length) return `${sortie.banner} • ${ringText}`;
      return obj.rescued ? 'SWIMMER ABOARD • CLIMB AWAY' : 'LAND IN THE GREEN LAGOON';
    case 'climb':
      return `${sortie.banner} • ${Math.round(state.plane.alt)} / ${obj.targetAlt} FT`;
    case 'escort':
      return `${sortie.banner} • ${Math.floor(obj.escortTime)} / ${sortie.escortSeconds} S`;
    case 'landing':
      return state.plane.alt < 320 ? 'FINAL APPROACH • RUNWAY 36' : `${sortie.banner} • ${ringText}`;
    case 'final':
      if (obj.ringsDone < obj.rings.length) return `${sortie.banner} • ${ringText}`;
      if (obj.dropsLanded < obj.dropsNeeded) return 'DROP THE LAST CRATE • KALA VILLAGE';
      return 'LAND AT HOME STRIP • DAWN';
    default:
      return sortie.banner;
  }
}

export function starsForSortie(state) {
  const sortie = SORTIES[state.missionIndex];
  let stars = 1;
  if (state.plane.hull > 72 && state.elapsed < sortie.par * 1.35) stars = 2;
  if (state.plane.hull > 90 && state.plane.fuel > 28 && state.elapsed < sortie.par) stars = 3;
  return stars;
}

export function scoreBreakdown(state) {
  const obj = state.objective;
  const lines = [
    ['Rings threaded', obj.ringsDone * 250],
    ['Crates delivered', obj.dropsLanded * 400],
    ['Rescue', obj.rescued ? 800 : 0],
    ['Landing', obj.landingScore],
    ['Hull preserved', Math.round(state.plane.hull * 4)],
    ['Fuel remaining', Math.round(state.plane.fuel * 3)],
  ];
  return lines.filter((line) => line[1] > 0);
}
