import { useState } from 'react';
import type { BuildLine } from '../api';

type WireConn = {
  id: string;
  label: string;
  padFrom: string;
  padTo: string;
  color: string;
  path: string;
  desc: string;
};

const WIRES: WireConn[] = [
  {
    id: 'bat-esc',
    label: 'Живлення батареї (BAT+ / GND)',
    padFrom: 'XT60 (+/−)',
    padTo: 'ESC BAT+ / GND',
    color: '#ef4444',
    path: 'M 140 165 L 250 165',
    desc: 'Товсті силові дроти (12–14 AWG) від акумулятора + обов’язковий електролітичний конденсатор на вході ESC.',
  },
  {
    id: 'esc-fc',
    label: 'Шлейф ESC ↔ FC (8-pin)',
    padFrom: 'ESC 8-pin',
    padTo: 'FC ESC-Port',
    color: '#38bdf8',
    path: 'M 335 195 L 335 245',
    desc: 'Передає VBAT, GND, сигнали моторів M1–M4 (DShot), датчик струму (CURR) та телеметрію.',
  },
  {
    id: 'fc-vtx',
    label: 'Відеопередавач (VTX)',
    padFrom: 'FC 9V/BAT, GND, TX/RX',
    padTo: 'VTX VIN, GND, RX/TX',
    color: '#eab308',
    path: 'M 425 270 L 540 165',
    desc: 'Живлення 9В (або VBAT) + UART (TX/RX) для SmartAudio / MSP DisplayPort OSD.',
  },
  {
    id: 'cam-vtx',
    label: 'FPV-камера ↔ FC/VTX',
    padFrom: 'CAM 5V, GND, VID',
    padTo: 'FC 5V, GND, CAM',
    color: '#f59e0b',
    path: 'M 425 295 L 540 295',
    desc: 'Для аналогової камери відеосигнал іде через OSD-чіп на FC; для DJI O3 камера підключається шлейфом прямо в Air Unit.',
  },
  {
    id: 'fc-rx',
    label: 'Приймач керування (RX)',
    padFrom: 'FC 4V5/5V, GND, RX/TX',
    padTo: 'RX 5V, GND, TX/RX',
    color: '#22c55e',
    path: 'M 425 320 L 540 375',
    desc: 'Крос-підключення UART: TX приймача → RX контролера, RX приймача → TX контролера (протокол CRSF для ELRS/Crossfire).',
  },
  {
    id: 'esc-motors',
    label: 'Мотори 1–4 (3 фази на кожен)',
    padFrom: 'ESC M1–M4 (по 3 пади)',
    padTo: '4× Безколекторні мотори',
    color: '#a855f7',
    path: 'M 250 135 L 140 85 M 420 135 L 470 85',
    desc: 'Кожен мотор має 3 дроти (порядок пайки будь-який — напрямок обертання змінюється програмно в Betaflight/BLHeli).',
  },
];

export default function WiringDiagram({ items }: { items: BuildLine[] }) {
  const [activeWire, setActiveWire] = useState<string>('esc-fc');

  const nameOf = (slug: string, fallback: string) =>
    items.find((i) => i.product.categorySlug === slug)?.product.name ?? fallback;

  const fcName = nameOf('flight-controllers', 'Flight Controller (не обрано)');
  const escName = nameOf('esc', '4-in-1 ESC (не обрано)');
  const vtxName = nameOf('vtx', 'VTX (опціонально)');
  const camName = nameOf('cameras', 'FPV Camera (опціонально)');
  const rxName = nameOf('receivers', 'ELRS / CRSF RX');
  const batName = nameOf('batteries', 'LiPo Battery (XT60)');
  const motorName = nameOf('motors', '4× Motors');

  const selected = WIRES.find((w) => w.id === activeWire) ?? WIRES[0];

  return (
    <section className="wiring-lab">
      <div className="wiring-lab__head">
        <div>
          <h3>Лабораторія схем (2D Wiring Diagram)</h3>
          <p className="muted">Натисніть на будь-який кабель або вузол, щоб побачити карту контактів (pad-ів) та поради з пайки.</p>
        </div>
        <div className="wiring-legend">
          <span><i style={{ background: '#ef4444' }} /> BAT+ / Живлення</span>
          <span><i style={{ background: '#38bdf8' }} /> Шлейф / UART</span>
          <span><i style={{ background: '#eab308' }} /> Video / OSD</span>
          <span><i style={{ background: '#22c55e' }} /> RX (CRSF)</span>
          <span><i style={{ background: '#a855f7' }} /> 3-Phase Motors</span>
        </div>
      </div>

      <div className="wiring-lab__body">
        <div className="wiring-svg-wrap">
          <svg viewBox="0 0 720 430" className="wiring-svg" role="img" aria-label="Інтерактивна схема підключення FPV-компонентів">
            {/* Background grid */}
            <defs>
              <pattern id="wgrid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="720" height="430" fill="url(#wgrid)" rx="6" />

            {/* Wires */}
            {WIRES.map((w) => {
              const isAct = w.id === activeWire;
              return (
                <g key={w.id} className="wire-path" onClick={() => setActiveWire(w.id)} style={{ cursor: 'pointer' }}>
                  <path d={w.path} stroke={w.color} strokeWidth={isAct ? 5 : 3} strokeLinecap="round" fill="none" opacity={isAct ? 1 : 0.6} />
                  <path d={w.path} stroke="transparent" strokeWidth={16} fill="none" />
                </g>
              );
            })}

            {/* Motors Box */}
            <g transform="translate(24, 30)">
              <rect width="150" height="68" rx="6" fill="#191c1f" stroke="#a855f7" strokeWidth="1.5" />
              <text x="12" y="24" fill="#a855f7" fontSize="11" fontWeight="700">MOTORS (M1–M4)</text>
              <text x="12" y="45" fill="#f5f5f2" fontSize="11">{motorName.slice(0, 20)}</text>
            </g>

            {/* Battery Box */}
            <g transform="translate(24, 130)" onClick={() => setActiveWire('bat-esc')} style={{ cursor: 'pointer' }}>
              <rect width="130" height="72" rx="6" fill="#191c1f" stroke="#ef4444" strokeWidth="1.5" />
              <text x="12" y="24" fill="#ef4444" fontSize="11" fontWeight="700">BATTERY</text>
              <text x="12" y="45" fill="#f5f5f2" fontSize="11">{batName.slice(0, 17)}</text>
              <circle cx="130" cy="35" r="4" fill="#ef4444" />
            </g>

            {/* ESC Box */}
            <g transform="translate(250, 115)" onClick={() => setActiveWire('esc-fc')} style={{ cursor: 'pointer' }}>
              <rect width="175" height="80" rx="6" fill="#15181b" stroke="#394047" strokeWidth="2" />
              <text x="14" y="25" fill="#38bdf8" fontSize="12" fontWeight="700">4-IN-1 ESC</text>
              <text x="14" y="46" fill="#bcc2c8" fontSize="11">{escName.slice(0, 23)}</text>
              <text x="14" y="65" fill="#717a81" fontSize="10">BAT+ | GND | M1-M4 | CURR</text>
              <circle cx="0" cy="50" r="4" fill="#ef4444" />
              <circle cx="85" cy="80" r="4" fill="#38bdf8" />
            </g>

            {/* FC Box (Centerpiece) */}
            <g transform="translate(250, 245)" onClick={() => setActiveWire('esc-fc')} style={{ cursor: 'pointer' }}>
              <rect width="175" height="110" rx="6" fill="#15181b" stroke="#ff6b26" strokeWidth="2" />
              <text x="14" y="25" fill="#ff6b26" fontSize="12" fontWeight="700">FLIGHT CONTROLLER</text>
              <text x="14" y="46" fill="#f5f5f2" fontSize="11">{fcName.slice(0, 23)}</text>
              <text x="14" y="68" fill="#bcc2c8" fontSize="10">• UART1: RX (TX/RX, 5V)</text>
              <text x="14" y="84" fill="#bcc2c8" fontSize="10">• UART2: VTX (9V/BAT, OSD)</text>
              <text x="14" y="100" fill="#bcc2c8" fontSize="10">• CAM: 5V / GND / VID</text>
              <circle cx="85" cy="0" r="4" fill="#38bdf8" />
              <circle cx="175" cy="25" r="4" fill="#eab308" />
              <circle cx="175" cy="50" r="4" fill="#f59e0b" />
              <circle cx="175" cy="75" r="4" fill="#22c55e" />
            </g>

            {/* VTX Box */}
            <g transform="translate(540, 125)" onClick={() => setActiveWire('fc-vtx')} style={{ cursor: 'pointer' }}>
              <rect width="156" height="72" rx="6" fill="#191c1f" stroke="#eab308" strokeWidth="1.5" />
              <text x="12" y="24" fill="#eab308" fontSize="11" fontWeight="700">VTX / AIR UNIT</text>
              <text x="12" y="45" fill="#f5f5f2" fontSize="11">{vtxName.slice(0, 21)}</text>
              <text x="12" y="61" fill="#717a81" fontSize="10">9V/BAT · GND · TX/RX</text>
              <circle cx="0" cy="40" r="4" fill="#eab308" />
            </g>

            {/* Camera Box */}
            <g transform="translate(540, 255)" onClick={() => setActiveWire('cam-vtx')} style={{ cursor: 'pointer' }}>
              <rect width="156" height="72" rx="6" fill="#191c1f" stroke="#f59e0b" strokeWidth="1.5" />
              <text x="12" y="24" fill="#f59e0b" fontSize="11" fontWeight="700">FPV CAMERA</text>
              <text x="12" y="45" fill="#f5f5f2" fontSize="11">{camName.slice(0, 21)}</text>
              <text x="12" y="61" fill="#717a81" fontSize="10">5V · GND · VIDEO</text>
              <circle cx="0" cy="40" r="4" fill="#f59e0b" />
            </g>

            {/* RX Box */}
            <g transform="translate(540, 345)" onClick={() => setActiveWire('fc-rx')} style={{ cursor: 'pointer' }}>
              <rect width="156" height="64" rx="6" fill="#191c1f" stroke="#22c55e" strokeWidth="1.5" />
              <text x="12" y="22" fill="#22c55e" fontSize="11" fontWeight="700">RECEIVER (RX)</text>
              <text x="12" y="42" fill="#f5f5f2" fontSize="11">{rxName.slice(0, 21)}</text>
              <circle cx="0" cy="30" r="4" fill="#22c55e" />
            </g>
          </svg>
        </div>

        <aside className="wiring-info">
          <div className="wiring-info__tabs">
            {WIRES.map((w) => (
              <button
                key={w.id}
                type="button"
                className={`chip${activeWire === w.id ? ' is-active' : ''}`}
                onClick={() => setActiveWire(w.id)}
              >
                {w.label.split(' (')[0]}
              </button>
            ))}
          </div>
          <div className="wiring-info__card">
            <span className="wiring-info__dot" style={{ background: selected.color }} />
            <h4>{selected.label}</h4>
            <div className="wiring-info__pads">
              <div><span className="muted">Звідки:</span> <b>{selected.padFrom}</b></div>
              <div><span className="muted">Куди:</span> <b>{selected.padTo}</b></div>
            </div>
            <p className="muted">{selected.desc}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
