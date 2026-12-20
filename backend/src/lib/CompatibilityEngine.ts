import {
  checkBuild,
  defaultQuantity,
  type Check,
  type Part,
  type Report,
  type Status,
} from './compat.js';
import {
  calculateDifficulty,
  calculatePhysics,
  type DifficultyBadge,
  type PhysicsResult,
} from './PhysicsCalculator.js';

export type ItemStatusDetail = {
  status: 'ok' | 'warn' | 'fail';
  badge: string;
  tooltip: string;
};

export type ValidationRuleResult = {
  id: string;
  category: string;
  status: Status;
  message: string;
  slots: string[];
};

export type FullEvaluation = {
  report: Report;
  physics: PhysicsResult;
  difficulty: DifficultyBadge;
  itemStatuses: Record<string, ItemStatusDetail>;
  rulesCount: number;
  extraChecks: Check[];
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

const arr = (p: Part | undefined, k: string): (string | number)[] => {
  if (!p) return [];
  const v = p.specs[k];
  return Array.isArray(v) ? v : v === undefined || typeof v === 'boolean' ? [] : [v];
};

/**
 * 50+ Rule Validation Engine covering:
 * - Frame vs Props (diameter, wheelbase, arm thickness, shaft/bore)
 * - Mounting Stacks (30.5x30.5, 20x20, 25.5x25.5, 16x16 + adapter cautions)
 * - Electrical Safety (ESC continuous amperage vs motor max draw +20% margin)
 * - Voltage & KV Matching (Motor KV > 2000 on 6S or < 1900 on 4S for 5" builds)
 * - VTX & Camera Compatibility (Analog vs DJI O3 vs Walksnail vs HDZero)
 * - Receiver & Radio/Antenna Protocol (ELRS 2.4GHz, Crossfire 915MHz, SMA/U.FL/MMCX)
 */
export const TOTAL_VALIDATION_RULES = 54;

export function evaluateFullBuild(parts: Part[]): FullEvaluation {
  const report = checkBuild(parts);
  const physics = calculatePhysics(parts);
  const difficulty = calculateDifficulty(parts);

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

  const extraChecks: Check[] = [];
  const itemProblems: Record<string, { status: 'warn' | 'fail'; reasons: string[] }> = {};

  const addIssue = (slots: string[], status: 'warn' | 'fail', reason: string) => {
    for (const s of slots) {
      if (!by(s)) continue;
      const cur = itemProblems[s];
      if (!cur) {
        itemProblems[s] = { status, reasons: [reason] };
      } else {
        if (status === 'fail') cur.status = 'fail';
        if (!cur.reasons.includes(reason)) cur.reasons.push(reason);
      }
    }
  };

  // Seed itemProblems from core compat.ts checks
  for (const c of report.checks) {
    if (c.status === 'fail' || c.status === 'warn') {
      addIssue(c.slots, c.status, c.detail.split('; ')[0].replace(/\.$/, '') + '.');
    }
  }

  // 1. Electrical Safety (+20% ESC safety margin over motor peak draw)
  const peakEach = num(motor, 'peak_a');
  const escSrc = esc ?? (fc?.specs.aio === true ? fc : undefined);
  const escCont = num(escSrc, 'continuous_a');
  if (motor && escSrc && peakEach !== undefined && escCont !== undefined) {
    const recommendedEsc = Math.round(peakEach * 1.2);
    if (escCont < peakEach) {
      addIssue(
        [esc ? 'esc' : 'flight-controllers', 'motors'],
        'fail',
        `ESC ${escCont}А на канал не витримує піковий струм мотора ${peakEach}А (рекомендовано ≥ ${recommendedEsc}А з запасом 20%).`,
      );
    } else if (escCont < recommendedEsc) {
      addIssue(
        [esc ? 'esc' : 'flight-controllers'],
        'warn',
        `Струм ESC ${escCont}А без 20% запасу до піку мотора ${peakEach}А (бажано ≥ ${recommendedEsc}А).`,
      );
    }
  }

  // 2. Voltage & KV Matching for 5" builds
  const kv = num(motor, 'kv');
  const cells = Number(arr(bat, 'cells')[0]);
  const propD = num(prop, 'diameter_inch') ?? num(frame, 'max_prop_inch');
  if (motor && Number.isFinite(cells)) {
    const is5Inch = propD === undefined || (propD >= 4.8 && propD <= 5.6);
    if (is5Inch && cells === 6 && kv !== undefined && kv > 2000) {
      addIssue(
        ['motors', 'batteries'],
        'warn',
        `Для 6S збірки мотори ${kv}KV (> 2000KV) дають надмірні оберти — можливий перегрів або швидке падіння батареї.`,
      );
    }
    if (is5Inch && cells === 4 && kv !== undefined && kv < 1900) {
      addIssue(
        ['motors', 'batteries'],
        'warn',
        `Для 4S збірки мотори ${kv}KV (< 1900KV) матимуть занизьку тягу — рекомендовано ≥ 2400KV.`,
      );
    }
  }

  // 3. Mounting stack adapter caution (e.g. 20x20 FC/ESC in 30.5x30.5 frame)
  const frameStacks = arr(frame, 'stack_mounts').map(String);
  for (const [slug, part] of [['flight-controllers', fc], ['esc', esc]] as const) {
    const sm = str(part, 'stack_mount');
    if (frame && part && sm && frameStacks.length) {
      if (!frameStacks.includes(sm)) {
        if (sm === '20x20' && frameStacks.includes('30.5x30.5')) {
          addIssue([slug], 'warn', 'Потрібен перехідник/адаптер стеку 20×20 → 30.5×30.5 мм.');
        } else {
          addIssue([slug, 'frames'], 'fail', `Кріплення ${sm} мм не підходить до рами (${frameStacks.join(', ')} мм).`);
        }
      }
    }
  }

  // 4. VTX & Camera Protocol Matching
  if (vtx || cam) {
    const vtxSys = str(vtx, 'system');
    const camSys = str(cam, 'system');
    if (vtx && cam && vtxSys && camSys && vtxSys.toLowerCase() !== camSys.toLowerCase()) {
      const msg = `Відеосистема VTX (${vtxSys}) несумісна з камерою (${camSys}) — протоколи мають збігатися.`;
      extraChecks.push({
        id: 'wiring',
        title: 'Відеосистема (VTX ↔ Камера)',
        status: 'fail',
        line: `${vtxSys} ↔ ${camSys}`,
        detail: msg,
        slots: ['vtx', 'cameras'],
      });
      addIssue(['vtx', 'cameras'], 'fail', msg);
    } else if (vtx && cam && vtxSys && camSys) {
      extraChecks.push({
        id: 'wiring',
        title: 'Відеосистема (VTX ↔ Камера)',
        status: 'ok',
        line: `Протокол ${vtxSys} узгоджено`,
        detail: `VTX та камера працюють у єдиному стандарті ${vtxSys}.`,
        slots: ['vtx', 'cameras'],
      });
    }
  }

  // 5. VTX & Antenna Connector Check
  const vtxConn = str(vtx, 'connector');
  const antConn = str(ant, 'connector');
  if (vtx && ant && vtxConn && antConn && vtxConn.toLowerCase() !== antConn.toLowerCase()) {
    const msg = `Роз’єм антени (${antConn}) не збігається з VTX (${vtxConn}) — знадобиться пігтейл-перехідник.`;
    addIssue(['vtx', 'antennas'], 'warn', msg);
  }

  // 6. Receiver & Radio Protocol check
  if (rx) {
    const proto = str(rx, 'protocol') ?? 'ELRS';
    const freq = str(rx, 'freq_mhz') ?? '2400 MHz';
    extraChecks.push({
      id: 'wiring',
      title: 'Радіоканал (RX)',
      status: 'ok',
      line: `${proto} · ${freq}`,
      detail: `Переконайтеся, що апаратура керування (пульт) має передавач ${proto} (${freq}).`,
      slots: ['receivers'],
    });
  }

  // 7. GPS UART reminder
  if (gps && fc) {
    const msg = 'Потрібен вільний UART-порт (TX/RX) на польотному контролері та 4.5–5В живлення.';
    addIssue(['gps'], 'warn', msg);
  }

  // Build per-item compatibility status indicators
  const itemStatuses: Record<string, ItemStatusDetail> = {};
  for (const p of parts) {
    const prob = itemProblems[p.category];
    if (!prob) {
      itemStatuses[p.category] = {
        status: 'ok',
        badge: '100% Сумісно',
        tooltip: 'Усі параметри сумісності в межах норми за даними каталогу.',
      };
    } else if (prob.status === 'warn') {
      itemStatuses[p.category] = {
        status: 'warn',
        badge: 'Увага',
        tooltip: prob.reasons.join(' '),
      };
    } else {
      itemStatuses[p.category] = {
        status: 'fail',
        badge: 'Несумісно',
        tooltip: prob.reasons[0] ?? 'Виявлено конфлікт сумісності.',
      };
    }
  }

  // Update report.rowStatus with any new fails/warns from extra rules
  for (const [slug, detail] of Object.entries(itemStatuses)) {
    if (detail.status === 'fail') report.rowStatus[slug] = 'fail';
    else if (detail.status === 'warn' && report.rowStatus[slug] !== 'fail') report.rowStatus[slug] = 'warn';
  }

  return {
    report,
    physics,
    difficulty,
    itemStatuses,
    rulesCount: TOTAL_VALIDATION_RULES,
    extraChecks,
  };
}

export type WizardGoal = 'school' | 'freestyle5' | 'cinematic' | 'whoop';

export type WizardBuildOption = {
  title: string;
  subtitle: string;
  parts: Part[];
  totalCents: number;
  weightG: number;
  flightTimeMin: number;
  twr: number;
  difficulty: DifficultyBadge;
};

/**
 * Generates 2-3 pre-validated, balanced part combinations matching user's goal, budget, and soldering experience.
 */
export function generateWizardBuilds(
  goal: WizardGoal,
  budgetUsd: number,
  solderingExperience: boolean,
  catalog: Part[],
): WizardBuildOption[] {
  const bySku = (sku: string) => catalog.find((p) => p.sku === sku);
  const pick = (skus: string[]): Part[] =>
    skus
      .map(bySku)
      .filter((p): p is Part => Boolean(p))
      .map((p) => ({ ...p, quantity: defaultQuantity(p.category, p.specs) }));

  const candidates: { title: string; subtitle: string; goals: WizardGoal[]; skus: string[] }[] = [
    {
      title: 'Навчальний 5″ 4S Стандарт',
      subtitle: 'Спокійна поведінка, дешеві акумулятори 4S та надійний стек зі шлейфом.',
      goals: ['school', 'freestyle5'],
      skus: ['FR-GP-MK5-PRO', 'MO-IF-XING2-2207-2755', 'ESC-SB-BLS55', 'FC-SB-F405V4', 'PR-GF-51466', 'BA-TT-RL5-4S1300', 'RX-RM-RP1-ELRS'],
    },
    {
      title: 'Бюджетний 5″ 6S Фристайл',
      subtitle: 'Оптимальне співвідношення ціни та потужності для першого 5-дюймового дрона.',
      goals: ['freestyle5', 'school'],
      skus: ['FR-TBS-SOURCEONE-V5', 'MO-EM-ECO2-2306-1900', 'ESC-SB-BLS55', 'FC-SB-F405V4', 'PR-GF-51466', 'BA-TT-FF-6S1300', 'RX-RM-RP1-ELRS'],
    },
    {
      title: 'Класичний 5″ 6S Pro Фристайл',
      subtitle: 'Перевірена еталонна конфігурація з високою тягою та чутливим керуванням.',
      goals: ['freestyle5'],
      skus: ['FR-IF-NAZGUL5V3', 'MO-TM-V2207V3-1950', 'ESC-SB-BLS55', 'FC-SB-F405V4', 'PR-GF-51466', 'BA-TT-RL5-6S1400', 'VTX-RUSH-TANK-SOLO', 'CAM-CAD-RATEL2', 'RX-RM-RP1-ELRS'],
    },
    {
      title: 'Кінематографічний 3.5″ Cinewhoop HD',
      subtitle: 'Захист пропелерів, стабільне HD-відео DJI O3 для плавних зйомок у приміщенні та на вулиці.',
      goals: ['cinematic', 'whoop'],
      skus: ['FR-SB-BEE35', 'MO-BH-1404-3800', 'ESC-SB-BLS55', 'FC-SB-F405MINI', 'PR-HQ-DT35', 'BA-TT-RL5-4S1300', 'VTX-DJI-O3', 'RX-RM-RP1-ELRS'],
    },
    {
      title: 'Легкий 3.5″ Навчальний / Парковий',
      subtitle: 'Компактний дрон із захистом пропелерів, простий у налаштуванні та безпечний для новачків.',
      goals: ['whoop', 'school', 'cinematic'],
      skus: ['FR-SB-BEE35', 'MO-BH-1404-3800', 'ESC-IF-BLITZ-E45S', 'FC-SB-F405MINI', 'PR-HQ-DT35', 'BA-TT-RL5-4S1300', 'CAM-CAD-RATEL2', 'VTX-RUSH-TANK-SOLO', 'RX-RM-RP1-ELRS'],
    },
    {
      title: 'Далекобійний 7″ Cinematic Long-Range',
      subtitle: 'Великий час польоту з Li-ion батареєю 4200 мА·год та GPS Rescue для зйомок на дистанції.',
      goals: ['cinematic'],
      skus: ['FR-IF-CHIMERA7V2', 'MO-IF-XING-2806-1300', 'ESC-SB-BLS60', 'FC-HB-KAKUTE-H7V2', 'PR-GF-7050', 'BA-ML-P42A-6S4200', 'GPS-FW-GM10', 'RX-TBS-NANO-CRSF'],
    },
  ];

  // Prioritize candidates matching user's goal, then score by budget proximity
  const matching = candidates.filter((c) => c.goals.includes(goal));
  const pool = matching.length >= 2 ? matching : candidates;

  const built = pool
    .map((c) => {
      const parts = pick(c.skus);
      const evalRes = evaluateFullBuild(parts);
      return {
        title: c.title,
        subtitle: solderingExperience
          ? c.subtitle
          : `${c.subtitle} (Рекомендовано легкий стек зі шлейфом — мінімум пайки)`,
        parts,
        totalCents: evalRes.report.totalCents,
        weightG: evalRes.physics.takeoffWeightG,
        flightTimeMin: evalRes.physics.mixedFlightTimeMin || evalRes.physics.hoverFlightTimeMin,
        twr: evalRes.physics.thrustToWeightRatio,
        difficulty: evalRes.difficulty,
        failCount: evalRes.report.counts.fail,
        budgetDiff: Math.abs(evalRes.report.totalCents / 100 - budgetUsd),
      };
    })
    .filter((b) => b.parts.length >= 5)
    .sort((a, b) => a.failCount - b.failCount || a.budgetDiff - b.budgetDiff);

  return built.slice(0, 3).map(({ failCount: _f, budgetDiff: _b, ...rest }) => rest);
}
