import type { Part } from './compat.js';

export type DifficultyLevel = 'plug_and_play' | 'light_soldering' | 'advanced';

export type DifficultyBadge = {
  level: DifficultyLevel;
  label: string;
  detail: string;
};

export type PhysicsResult = {
  takeoffWeightG: number;
  partsWeightG: number;
  estimatedMissingWeightG: number;
  maxThrustG: number;
  singleMotorThrustG: number;
  thrustToWeightRatio: number;
  hoverThrottlePct: number;
  batteryWh: number;
  hoverPowerW: number;
  electronicsDrawW: number;
  hoverFlightTimeMin: number;
  mixedFlightTimeMin: number;
  legalAlert250g: boolean;
  legalMessage: string;
  weightZone: 'under_250' | 'over_250';
  twrZone: 'red' | 'yellow' | 'green' | 'orange';
  isEstimated: boolean;
};

const num = (p: Part | undefined, k: string): number | undefined => {
  if (!p) return undefined;
  const v = p.specs[k];
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
};

const str = (p: Part | undefined, k: string): string | undefined => {
  if (!p) return undefined;
  const v = p.specs[k];
  return typeof v === 'string' ? v : undefined;
};

const firstCell = (p: Part | undefined): number | undefined => {
  if (!p) return undefined;
  const v = p.specs.cells;
  if (Array.isArray(v) && v.length) {
    const n = Number(v[0]);
    return Number.isFinite(n) ? n : undefined;
  }
  return typeof v === 'number' ? v : undefined;
};

/** Parse stator dimensions like "2207" or "2806.5" into volume proxy for thrust estimation. */
function parseStatorVolume(stator?: string): number {
  if (!stator) return 22 * 22 * 7;
  const clean = stator.replace(/[^\d.]/g, '');
  if (clean.length >= 4) {
    const d = Number(clean.slice(0, 2));
    const h = Number(clean.slice(2));
    if (Number.isFinite(d) && Number.isFinite(h) && d > 0 && h > 0) {
      return d * d * h;
    }
  }
  return 22 * 22 * 7;
}

/**
 * Estimate single motor max thrust (grams) using explicit spec if available,
 * or physics-based scaling from stator size, KV, battery voltage, and prop diameter.
 */
function estimateSingleMotorThrustG(
  motor: Part | undefined,
  prop: Part | undefined,
  cells: number,
): number {
  if (!motor) return 0;
  const explicit = num(motor, 'max_thrust_g');
  if (explicit && explicit > 0) return explicit;

  const kv = num(motor, 'kv') ?? 1950;
  const stator = str(motor, 'stator');
  const vol = parseStatorVolume(stator);
  const propD = num(prop, 'diameter_inch') ?? (vol > 4500 ? 7 : vol < 1200 ? 3.5 : 5.1);
  const pitch = num(prop, 'pitch_inch') ?? 4.3;

  const vLoaded = cells * 3.6;
  const powerProxy = (vol / 3388) * (kv * vLoaded / 40000);
  const propFactor = Math.pow(propD / 5.1, 1.85) * Math.pow(pitch / 4.3, 0.25);
  const raw = 1480 * Math.pow(Math.max(0.2, powerProxy), 0.72) * propFactor;
  return Math.round(Math.max(120, Math.min(3600, raw)));
}

export function calculateDifficulty(parts: Part[]): DifficultyBadge {
  const fc = parts.find((p) => p.category === 'flight-controllers');
  const esc = parts.find((p) => p.category === 'esc');
  const vtx = parts.find((p) => p.category === 'vtx');
  const rx = parts.find((p) => p.category === 'receivers');
  const gps = parts.find((p) => p.category === 'gps');

  const isAio = fc?.specs.aio === true;
  const sameStack = Boolean(fc && esc && str(fc, 'stack_family') && str(fc, 'stack_family') === str(esc, 'stack_family'));
  const hasPeripherals = Boolean(vtx || rx || gps);

  if (isAio && !hasPeripherals) {
    return {
      level: 'plug_and_play',
      label: 'Plug & Play (Без пайки)',
      detail: 'AIO-плата з роз’ємами під мотори дозволяє зібрати дрон майже без паяльника.',
    };
  }
  if ((sameStack || isAio) && !gps) {
    return {
      level: 'light_soldering',
      label: 'Легка пайка (12 контактів)',
      detail: 'Готовий стек з’єднується шлейфом — достатньо припаяти 12 проводів моторів і живлення XT60.',
    };
  }
  return {
    level: 'advanced',
    label: 'Просунута збірка',
    detail: 'Потребує розпаювання периферії (VTX/RX/GPS), перевірки UART та розпіновки FC ↔ ESC.',
  };
}

export function calculatePhysics(parts: Part[]): PhysicsResult {
  const by = (cat: string) => parts.find((p) => p.category === cat);
  const frame = by('frames');
  const motor = by('motors');
  const esc = by('esc');
  const fc = by('flight-controllers');
  const prop = by('props');
  const bat = by('batteries');
  const vtx = by('vtx');
  const cam = by('cameras');
  const rx = by('receivers');
  const ant = by('antennas');
  const gps = by('gps');

  const motorCount = num(frame, 'motor_count') ?? 4;

  // Sum actual weights of selected components
  let partsWeightG = 0;
  for (const p of parts) {
    const w = num(p, 'weight_g') ?? 0;
    const pack = num(p, 'pack_qty') ?? 1;
    partsWeightG += w * p.quantity * pack;
  }

  // Estimate missing essential weights if user hasn't picked all optional FPV gear yet
  let missingG = 0;
  if (!vtx) missingG += 18;
  if (!cam) missingG += 8;
  if (!rx) missingG += 3;
  if (!ant) missingG += 10;
  // Hardware, straps, zip-ties, wires (~18g)
  const accessoriesG = parts.length > 0 ? 18 : 0;

  const takeoffWeightG = Math.round(partsWeightG + accessoriesG);
  const effectiveWeightForFlightG = Math.round(partsWeightG + missingG + accessoriesG);

  const cells = firstCell(bat) ?? firstCell(motor) ?? 6;
  const singleMotorThrustG = estimateSingleMotorThrustG(motor, prop, cells);
  const maxThrustG = singleMotorThrustG * motorCount;

  const denomWeight = takeoffWeightG > 0 ? takeoffWeightG : 550;
  const thrustToWeightRatio = motor && takeoffWeightG > 0
    ? Math.round((maxThrustG / denomWeight) * 100) / 100
    : 0;

  const hoverThrottlePct = thrustToWeightRatio > 0
    ? Math.round(Math.min(100, Math.max(5, (1 / thrustToWeightRatio) * 100)))
    : 0;

  const capMah = num(bat, 'capacity_mah') ?? 0;
  const nomV = num(bat, 'nominal_v') ?? cells * 3.7;
  const batteryWh = Math.round(((capMah / 1000) * nomV) * 10) / 10;

  // Electronics draw (FC + RX + VTX + Cam) ~10W average
  const electronicsDrawW = vtx ? (str(vtx, 'system') === 'DJI' ? 14 : 10) : 8;
  // Hover power draw ~ ~145W per kg for 5" quads, scaled slightly for size
  const hoverPowerW = effectiveWeightForFlightG > 0
    ? Math.round((effectiveWeightForFlightG / 1000) * 155)
    : 0;

  let hoverFlightTimeMin = 0;
  let mixedFlightTimeMin = 0;
  if (batteryWh > 0 && hoverPowerW > 0) {
    hoverFlightTimeMin = Math.round((((batteryWh * 0.8) / (hoverPowerW + electronicsDrawW)) * 60) * 10) / 10;
    mixedFlightTimeMin = Math.round((hoverFlightTimeMin * 0.65) * 10) / 10;
  }

  const legalAlert250g = takeoffWeightG >= 250;
  const legalMessage = legalAlert250g
    ? `Злітна вага ${takeoffWeightG} г (≥ 250 г): дрон підпадає під обов’язкову реєстрацію оператора та категорію A1/A3 (правила БПЛА).`
    : `Злітна вага ${takeoffWeightG} г (< 250 г): суб-250г клас, спрощені вимоги для навчальних та тренувальних польотів.`;

  let twrZone: PhysicsResult['twrZone'] = 'red';
  if (thrustToWeightRatio >= 10) twrZone = 'orange';
  else if (thrustToWeightRatio >= 5.5) twrZone = 'green';
  else if (thrustToWeightRatio >= 2) twrZone = 'yellow';

  return {
    takeoffWeightG,
    partsWeightG: Math.round(partsWeightG),
    estimatedMissingWeightG: missingG + accessoriesG,
    maxThrustG,
    singleMotorThrustG,
    thrustToWeightRatio,
    hoverThrottlePct,
    batteryWh,
    hoverPowerW,
    electronicsDrawW,
    hoverFlightTimeMin,
    mixedFlightTimeMin,
    legalAlert250g,
    legalMessage,
    weightZone: legalAlert250g ? 'over_250' : 'under_250',
    twrZone,
    isEstimated: !motor || !bat || !num(motor, 'max_thrust_g'),
  };
}
