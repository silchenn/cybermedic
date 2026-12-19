import { useMemo } from 'react';
import { LINKS, deviceById } from '../data/network';
import { blockedLinks } from '../sim/reach';
import { scenarioById } from '../sim/scenarios';
import type { SimState } from '../sim/state';
import { useStore } from '../store';
import type { Lang, ZoneId } from '../types';

/**
 * Illustrated cut-away of the hospital: an SVG "dollhouse" with every device drawn as a prop
 * (IV pole, CT gantry, server racks…) and an HTML hotspot on top of each one.
 * Kept free of three.js so this view loads without the 3D bundle.
 */

/** Visible part of the drawing (SVG user units). Sky / ground extend beyond it to fill the stage. */
const VB = { x: 0, y: 40, w: 1180, h: 800 };

/** Hotspot rectangles in SVG units: [deviceId, x, y, w, h]. Big props first so small ones stay clickable on top. */
const SPOTS: [string, number, number, number, number][] = [
  ['IOT-CT-01', 290, 178, 262, 130],
  ['WS-RAD-01', 640, 214, 150, 92],
  ['IOT-LAB-01', 874, 202, 96, 66],
  ['AP-3F-LAB', 966, 156, 54, 30],
  ['ACC-SW-3F', 208, 196, 38, 50],
  ['IOT-PUMP-01', 458, 338, 60, 98],
  ['IOT-MON-01', 630, 326, 92, 60],
  ['AP-2F-WARD', 744, 308, 54, 36],
  ['WS-NURSE-03', 918, 360, 76, 58],
  ['MOB-NURSE-LI', 1020, 362, 50, 56],
  ['ACC-SW-2F', 208, 342, 38, 50],
  ['WS-REG-01', 288, 534, 70, 48],
  ['AP-1F-LOBBY', 574, 468, 54, 36],
  ['GUEST-PHONE', 622, 560, 46, 82],
  ['ROGUE-AP', 732, 604, 48, 40],
  ['IOT-CAM-01', 1098, 472, 34, 30],
  ['IOT-BMS-01', 1024, 522, 48, 36],
  ['ACC-SW-1F', 208, 512, 38, 50],
  ['SRV-AD', 238, 686, 66, 121],
  ['SRV-EHR', 318, 686, 66, 121],
  ['SRV-PACS', 398, 686, 66, 121],
  ['SRV-FILE', 478, 686, 66, 121],
  ['SRV-BACKUP', 558, 686, 66, 121],
  ['DMZ-WEB', 638, 686, 66, 121],
  ['CORE-SW1', 738, 686, 74, 121],
  ['RTR-EDGE', 838, 718, 96, 38],
  ['FW-EDGE', 838, 760, 96, 44],
  ['WLC-01', 942, 766, 50, 36],
  ['SIEM-01', 996, 728, 128, 80],
  ['INTERNET', 28, 52, 144, 62],
  ['ATTACKER', 196, 50, 112, 68],
];

const RACKS: [string, number, string][] = [
  ['SRV-AD', 240, 'SRV-AD'],
  ['SRV-EHR', 320, 'SRV-EHR'],
  ['SRV-PACS', 400, 'SRV-PACS'],
  ['SRV-FILE', 480, 'SRV-FILE'],
  ['SRV-BACKUP', 560, 'BACKUP'],
  ['DMZ-WEB', 640, 'DMZ-WEB'],
];

/** Floor bands, used to dim floors that are filtered out. */
const FLOOR_BANDS: [ZoneId, number, number][] = [
  ['f3', 150, 160],
  ['f2', 310, 160],
  ['f1', 470, 175],
  ['b1', 645, 175],
];

const T = {
  zh: {
    hospital: '仁心综合医院', ct: 'CT 室', reading: '阅片室', lab: '检验科', ward: '201 病房', icu: 'ICU', nurse: '护士站',
    lobby: '门诊大厅', er: '急诊', b1: 'B1 数据中心', reg: '挂号收费', erSign: '急诊 ER',
    f3: '3F 影像', f2: '2F 病区', f1: '1F 门诊', fb1: 'B1 机房', internet: '互联网', c2: 'C2 服务器',
  },
  en: {
    hospital: 'RenXin General', ct: 'CT room', reading: 'Reading', lab: 'Lab', ward: 'Ward 201', icu: 'ICU', nurse: 'Nurse station',
    lobby: 'Lobby', er: 'ER', b1: 'B1 data center', reg: 'Registration', erSign: 'EMERGENCY',
    f3: '3F Imaging', f2: '2F Ward', f1: '1F Lobby', fb1: 'B1 Servers', internet: 'Internet', c2: 'C2 server',
  },
} satisfies Record<Lang, Record<string, string>>;

const visible = (id: string, s: SimState) => {
  const d = deviceById(id);
  return !!d && (!d.hidden || s.revealed.includes(id));
};

/** A device is offline when every (visible) link it has is administratively down. */
function offlineSet(s: SimState): Set<string> {
  const blocked = blockedLinks(s);
  const total = new Map<string, number>();
  const down = new Map<string, number>();
  for (const lk of LINKS) {
    if (lk.hidden && !s.revealed.includes(lk.id)) continue;
    for (const end of [lk.a, lk.b]) {
      total.set(end, (total.get(end) ?? 0) + 1);
      if (blocked.has(lk.id)) down.set(end, (down.get(end) ?? 0) + 1);
    }
  }
  const out = new Set<string>();
  for (const [id, n] of down) if (n === total.get(id)) out.add(id);
  return out;
}

const pct = (v: number, base: number, size: number) => `${((v - base) / size) * 100}%`;

export function HospitalIllustration() {
  const lang = useStore((s) => s.lang);
  const sim = useStore((s) => s.sim);
  const selected = useStore((s) => s.selected);
  const select = useStore((s) => s.select);
  const highlight = useStore((s) => s.highlight);
  const floor = useStore((s) => s.floor);
  const showFlows = useStore((s) => s.showFlows);
  const run = useStore((s) => s.run);
  const t = T[lang];

  const offline = useMemo(() => offlineSet(sim), [sim]);
  const live = !!run && !run.finishedAt && scenarioById(run.id)!.attackFlows(sim).length > 0;
  const bad = (id: string) => sim.compromised.includes(id);
  const attackerShown = visible('ATTACKER', sim);
  const rogueShown = visible('ROGUE-AP', sim);

  return (
    <div className={`illus ${selected ? 'with-panel' : ''}`}>
      <div className="illus-box">
        <svg
          className="illus-svg"
          viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
          preserveAspectRatio="xMidYMid meet"
          onClick={() => select(null)}
          aria-hidden
        >
          <defs>
            <linearGradient id="ill-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="640">
              <stop offset="0" stopColor="#0B1230" />
              <stop offset="0.85" stopColor="#1D2B5A" />
              <stop offset="1" stopColor="#2B3E73" />
            </linearGradient>
            <pattern id="ill-leds" width="12" height="12" patternUnits="userSpaceOnUse">
              <rect width="12" height="12" fill="#111827" />
              <rect x="2" y="4" width="5" height="3" rx="1" fill="#22C55E" />
              <rect x="8" y="4" width="2" height="3" fill="#38BDF8" />
            </pattern>
            <pattern id="ill-leds-red" width="12" height="12" patternUnits="userSpaceOnUse">
              <rect width="12" height="12" fill="#1F0A0A" />
              <rect x="2" y="4" width="8" height="3" rx="1" fill="#EF4444" />
            </pattern>
            <g id="ill-bed">
              <rect x="0" y="-88" width="12" height="80" rx="3" fill="#94A3B8" />
              <rect x="178" y="-70" width="10" height="62" rx="3" fill="#94A3B8" />
              <path d="M20,-40 V-8 M170,-40 V-8" stroke="#94A3B8" strokeWidth="4" />
              <circle cx="20" cy="-5" r="5" fill="#475569" />
              <circle cx="170" cy="-5" r="5" fill="#475569" />
              <rect x="10" y="-52" width="170" height="12" rx="4" fill="#CBD5E1" />
              <rect x="12" y="-64" width="166" height="14" rx="6" fill="#FFFFFF" />
              <ellipse cx="38" cy="-66" rx="21" ry="7" fill="#F8FAFC" stroke="#E2E8F0" />
              <circle cx="40" cy="-76" r="11" fill="#F2C9A5" />
              <path d="M29,-79 a11,11 0 0 1 22,0 z" fill="#5B4030" />
              <rect x="52" y="-74" width="126" height="20" rx="9" fill="#7DD3FC" />
              <path d="M60,-66 H170" stroke="#BAE6FD" strokeWidth="2" />
            </g>
            <g id="ill-cabinet">
              <rect width="30" height="42" rx="3" fill="#334155" stroke="#64748B" strokeWidth="1.5" />
              <path d="M5,10 h20 M5,20 h20 M5,30 h20" stroke="#5EEAD4" strokeWidth="2.5" strokeDasharray="2 2" className="ill-blink" />
            </g>
            <g id="ill-ap">
              <ellipse cx="0" cy="0" rx="22" ry="6" fill="#FFFFFF" stroke="#94A3B8" />
              <circle cx="0" cy="1" r="2" fill="#22C55E" className="ill-blink" />
              <path d="M-14,13 a18,10 0 0 0 28,0 M-20,21 a26,14 0 0 0 40,0" stroke="#38BDF8" strokeWidth="2" fill="none" opacity=".7" />
            </g>
          </defs>

          {/* sky, ground and soil reach far past the viewBox so the stage is filled at any aspect ratio */}
          <rect x="-4000" y="-4000" width="9000" height="4640" fill="url(#ill-sky)" />
          <g fill="#FFFFFF">
            <circle cx="90" cy="150" r="1.5" className="ill-blink" />
            <circle cx="330" cy="70" r="1.2" />
            <circle cx="470" cy="110" r="1.5" />
            <circle cx="900" cy="70" r="1.2" className="ill-blink" />
            <circle cx="1060" cy="110" r="1.5" />
            <circle cx="1170" cy="60" r="1.2" />
          </g>
          <circle cx="1100" cy="84" r="22" fill="#FDF6D8" opacity=".9" />
          <rect x="-4000" y="640" width="9000" height="14" fill="#3F6B47" />
          <rect x="-4000" y="654" width="9000" height="4000" fill="#22180F" />
          <g fill="#2E2116">
            <circle cx="60" cy="720" r="5" />
            <circle cx="140" cy="800" r="7" />
            <circle cx="1165" cy="700" r="6" />
          </g>

          {/* Internet + attacker in the sky */}
          <g>
            <path d="M52,108 a20,20 0 0 1 6,-38 a28,28 0 0 1 52,-6 a22,22 0 0 1 36,20 a16,16 0 0 1 -4,24 z" fill="#E2E8F0" opacity=".92" />
            <text x="100" y="98" textAnchor="middle" fontSize="15" fontWeight="700" fill="#334155">{t.internet}</text>
          </g>
          {attackerShown && (
            <g>
              <path d="M150,84 H200" stroke="#EF4444" strokeWidth="2.5" className="ill-flow" />
              <rect x="204" y="58" width="96" height="52" rx="10" fill="#3B0A0A" stroke="#EF4444" strokeWidth="2.5" />
              <circle cx="226" cy="80" r="9" fill="#EF4444" />
              <path d="M221,78 h3 M228,78 h3 M222,86 h8" stroke="#3B0A0A" strokeWidth="2" />
              <text x="268" y="89" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FCA5A5">{t.c2}</text>
            </g>
          )}

          {/* roof sign */}
          <rect x="600" y="100" width="6" height="30" fill="#64748B" />
          <rect x="734" y="100" width="6" height="30" fill="#64748B" />
          <rect x="556" y="56" width="228" height="48" rx="12" fill="#FFFFFF" stroke="#FCA5A5" strokeWidth="3" />
          <path d="M578,66 h10 v10 h10 v10 h-10 v10 h-10 v-10 h-10 v-10 h10z" fill="#DC2626" />
          <text x="694" y="88" textAnchor="middle" fontSize={lang === 'zh' ? 23 : 18} fontWeight="800" fill="#0F172A">{t.hospital}</text>

          {/* shell and rooms */}
          <rect x="180" y="128" width="980" height="26" rx="6" fill="#64748B" />
          <rect x="195" y="150" width="950" height="495" fill="#CBD5E1" />
          <rect x="195" y="650" width="950" height="166" fill="#475569" />
          <rect x="205" y="160" width="395" height="145" fill="#E6F0FA" />
          <rect x="610" y="160" width="220" height="145" fill="#DCE5F1" />
          <rect x="840" y="160" width="295" height="145" fill="#EEF5EC" />
          <rect x="205" y="315" width="355" height="150" fill="#F6EEDF" />
          <rect x="570" y="315" width="260" height="150" fill="#E8F1F8" />
          <rect x="840" y="315" width="295" height="150" fill="#F3F0F7" />
          <rect x="205" y="475" width="595" height="165" fill="#F4F6F9" />
          <rect x="810" y="475" width="325" height="165" fill="#FBEDEE" />
          <rect x="205" y="660" width="930" height="150" fill="#0F1B2D" />
          <g fontSize="14" fontWeight="700" fill="#64748B">
            <text x="256" y="180">{t.ct}</text>
            <text x="620" y="180">{t.reading}</text>
            <text x="850" y="180">{t.lab}</text>
            <text x="256" y="335">{t.ward}</text>
            <text x="580" y="335">{t.icu}</text>
            <text x="850" y="335">{t.nurse}</text>
            <text x="256" y="495">{t.lobby}</text>
            <text x="216" y="680" fill="#7DD3FC">{t.b1}</text>
          </g>
          <g fontSize="17" fontWeight="800" fill="#E0E7FF">
            <text x="24" y="236">{t.f3}</text>
            <text x="24" y="396">{t.f2}</text>
            <text x="24" y="530">{t.f1}</text>
            <text x="24" y="736" fill="#7DD3FC">{t.fb1}</text>
          </g>

          {/* access-switch wall cabinets */}
          <use href="#ill-cabinet" x="212" y="200" />
          <use href="#ill-cabinet" x="212" y="346" />
          <use href="#ill-cabinet" x="212" y="516" />

          {/* 3F — CT */}
          <rect x="300" y="185" width="92" height="120" rx="32" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="346" cy="240" r="30" fill="#CBD5E1" />
          <circle cx="346" cy="240" r="21" fill="#334155" />
          <circle cx="346" cy="240" r="30" fill="none" stroke="#38BDF8" strokeWidth="2" className="ill-blink" />
          <rect x="380" y="258" width="160" height="12" rx="6" fill="#E2E8F0" stroke="#94A3B8" />
          <rect x="448" y="270" width="32" height="35" fill="#94A3B8" />
          <circle cx="396" cy="250" r="9" fill="#F2C9A5" />
          <rect x="405" y="245" width="110" height="13" rx="6" fill="#93C5FD" />
          {/* 3F — reading room */}
          <rect x="640" y="265" width="170" height="8" rx="2" fill="#B08968" />
          <path d="M650,273 V305 M800,273 V305" stroke="#8B6B4F" strokeWidth="4" />
          <rect x="656" y="222" width="58" height="40" rx="3" fill="#0F172A" stroke="#475569" strokeWidth="2" />
          <ellipse cx="685" cy="242" rx="14" ry="16" fill="#94A3B8" opacity=".7" />
          <rect x="722" y="222" width="58" height="40" rx="3" fill="#0F172A" stroke="#475569" strokeWidth="2" />
          <path d="M734,252 l10,-18 l8,12 l6,-6 l12,12" stroke="#CBD5E1" strokeWidth="2" fill="none" />
          <circle cx="796" cy="232" r="10" fill="#C68B59" />
          <rect x="784" y="243" width="24" height="22" rx="8" fill="#FFFFFF" />
          {/* 3F — lab */}
          <use href="#ill-ap" x="993" y="167" />
          <rect x="860" y="262" width="260" height="10" rx="2" fill="#B08968" />
          <rect x="870" y="272" width="240" height="33" fill="#D6DCE4" />
          <rect x="880" y="208" width="84" height="54" rx="6" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
          <rect x="890" y="216" width="34" height="18" rx="2" fill="#064E3B" />
          <path d="M893,226 h8 l3,-5 l4,9 l3,-4 h8" stroke="#4ADE80" strokeWidth="1.5" fill="none" />
          <g stroke="#64748B" strokeWidth="1">
            <rect x="990" y="228" width="8" height="34" rx="4" fill="#FECACA" />
            <rect x="1004" y="228" width="8" height="34" rx="4" fill="#FEF08A" />
            <rect x="1018" y="228" width="8" height="34" rx="4" fill="#DDD6FE" />
            <rect x="1032" y="228" width="8" height="34" rx="4" fill="#FECACA" />
          </g>
          <path d="M1070,262 v-10 h30 v10 M1085,252 v-30 l10,-8" stroke="#475569" strokeWidth="5" fill="none" strokeLinecap="round" />

          {/* 2F — ward with IV pole and infusion pump */}
          <use href="#ill-bed" x="250" y="465" />
          <path d="M470,342 V458 M452,462 h36 M455,342 h30" stroke="#94A3B8" strokeWidth="3" />
          <path d="M458,346 h24 v30 a12,12 0 0 1 -24,0z" fill="#DBEAFE" stroke="#93C5FD" strokeWidth="2" />
          <rect x="460" y="360" width="20" height="16" fill="#93C5FD" opacity=".8" />
          <rect x="462" y="350" width="16" height="5" fill="#FFFFFF" />
          <rect x="466" y="388" width="8" height="12" rx="2" fill="#E0F2FE" stroke="#93C5FD" />
          <circle cx="470" cy="390" r="1.8" fill="#38BDF8" className="ill-drop" />
          <path d="M470,400 C470,440 360,400 330,396" stroke="#BAE6FD" strokeWidth="2" fill="none" />
          <rect x="476" y="404" width="36" height="28" rx="5" fill="#F1F5F9" stroke="#64748B" strokeWidth="2" />
          <rect x="481" y="409" width="26" height="10" rx="2" fill="#052E16" />
          <path d="M484,414 h18" stroke="#4ADE80" strokeWidth="2" />
          <circle cx="488" cy="425" r="2" fill="#F59E0B" />
          <circle cx="500" cy="425" r="2" fill="#64748B" />
          <rect x="360" y="338" width="64" height="42" rx="3" fill="#1E293B" stroke="#F8FAFC" strokeWidth="3" />
          <circle cx="402" cy="352" r="4" fill="#FDF6D8" />
          {/* 2F — ICU monitor */}
          <use href="#ill-bed" x="605" y="465" />
          <path d="M600,345 h40" stroke="#94A3B8" strokeWidth="4" />
          <rect x="636" y="330" width="80" height="50" rx="5" fill="#0F172A" stroke="#475569" strokeWidth="2" />
          <path d="M642,350 h14 l4,-10 l5,20 l4,-10 h18 l4,-8 l4,16 l3,-8 h14" stroke="#4ADE80" strokeWidth="2" fill="none" className="ill-ecg" />
          <text x="644" y="374" fontSize="11" fill="#4ADE80">HR 72</text>
          <text x="682" y="374" fontSize="11" fill="#38BDF8">SpO₂ 98</text>
          <use href="#ill-ap" x="770" y="321" />
          {/* 2F — nurse station */}
          <rect x="870" y="412" width="245" height="10" rx="2" fill="#B08968" />
          <rect x="880" y="422" width="225" height="43" fill="#E2E8F0" />
          <rect x="926" y="370" width="54" height="38" rx="3" fill={bad('WS-NURSE-03') ? '#7F1D1D' : '#0F172A'} stroke="#475569" strokeWidth="2" />
          <rect x="948" y="408" width="10" height="4" fill="#475569" />
          {bad('WS-NURSE-03') ? (
            <path d="M938,378 h30 M938,386 h22 M938,394 h26" stroke="#FCA5A5" strokeWidth="2" className="ill-blink" />
          ) : (
            <rect x="931" y="375" width="44" height="28" fill="#1D4ED8" opacity=".7" />
          )}
          <circle cx="1040" cy="382" r="11" fill="#F2C9A5" />
          <rect x="1031" y="367" width="18" height="7" rx="2" fill="#FFFFFF" stroke="#E2E8F0" />
          <path d="M1038,370.5 h4 M1040,368.5 v4" stroke="#DC2626" strokeWidth="1.5" />
          <rect x="1026" y="393" width="28" height="20" rx="8" fill="#FFFFFF" stroke="#E2E8F0" />
          <rect x="1052" y="396" width="9" height="14" rx="2" fill="#0F172A" />
          <rect x="1053.5" y="398" width="6" height="8" fill={bad('MOB-NURSE-LI') ? '#F87171' : '#A5F3FC'} />

          {/* 1F — lobby */}
          <rect x="310" y="498" width="104" height="28" rx="6" fill="#0EA5E9" />
          <text x="362" y="517" textAnchor="middle" fontSize={lang === 'zh' ? 14 : 12} fontWeight="700" fill="#FFFFFF">{t.reg}</text>
          <path d="M330,486 v12 M394,486 v12" stroke="#94A3B8" strokeWidth="2" />
          <rect x="250" y="578" width="230" height="10" rx="2" fill="#B08968" />
          <rect x="260" y="588" width="210" height="52" fill="#E2E8F0" />
          <path d="M330,604 h70" stroke="#0EA5E9" strokeWidth="4" />
          <rect x="296" y="542" width="54" height="34" rx="3" fill="#0F172A" stroke="#475569" strokeWidth="2" />
          <rect x="301" y="547" width="44" height="24" fill={bad('WS-REG-01') ? '#B91C1C' : '#1D4ED8'} opacity=".75" />
          <circle cx="420" cy="557" r="11" fill="#C68B59" />
          <rect x="407" y="567" width="26" height="12" rx="6" fill="#0EA5E9" />
          <g fill="#93C5FD">
            <rect x="556" y="606" width="46" height="8" rx="3" />
            <rect x="556" y="578" width="8" height="34" rx="3" />
            <rect x="616" y="606" width="46" height="8" rx="3" />
            <rect x="616" y="578" width="8" height="34" rx="3" />
            <rect x="676" y="606" width="46" height="8" rx="3" />
            <rect x="676" y="578" width="8" height="34" rx="3" />
          </g>
          <path d="M560,614 v26 M598,614 v26 M620,614 v26 M658,614 v26 M680,614 v26 M718,614 v26" stroke="#64748B" strokeWidth="3" />
          <circle cx="642" cy="575" r="10" fill="#F2C9A5" />
          <rect x="630" y="585" width="24" height="22" rx="8" fill="#F59E0B" />
          <path d="M634,607 h22 v22" stroke="#334155" strokeWidth="6" fill="none" />
          <rect x="654" y="586" width="7" height="12" rx="1.5" fill="#0F172A" />
          <rect x="655" y="588" width="5" height="7" fill="#A5F3FC" className="ill-blink" />
          <use href="#ill-ap" x="600" y="481" />
          {rogueShown && (
            <g>
              <circle cx="756" cy="628" r="16" fill="#EF4444" className="ill-pulse" />
              <rect x="740" y="620" width="32" height="16" rx="3" fill="#1F2937" stroke="#EF4444" strokeWidth="2" />
              <path d="M746,620 l-4,-12 M766,620 l4,-12" stroke="#1F2937" strokeWidth="2.5" />
              <circle cx="750" cy="628" r="2" fill="#EF4444" className="ill-blink" />
            </g>
          )}
          {/* 1F — ER */}
          <rect x="890" y="494" width="96" height="28" rx="6" fill="#DC2626" />
          <text x="938" y="513" textAnchor="middle" fontSize={lang === 'zh' ? 14 : 12} fontWeight="700" fill="#FFFFFF">{t.erSign}</text>
          <use href="#ill-bed" x="880" y="640" />
          <path d="M1110,478 h16 M1104,484 h20 v12 h-20z" stroke="#475569" strokeWidth="2" fill="#E2E8F0" />
          <circle cx="1108" cy="490" r="3" fill="#EF4444" className="ill-blink" />
          <rect x="1028" y="526" width="40" height="28" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="2" />
          <circle cx="1040" cy="540" r="8" fill="none" stroke="#64748B" strokeWidth="2" />
          <path d="M1034,540 h12 M1040,534 v12" stroke="#64748B" strokeWidth="2" className="ill-spin" />
          <rect x="1052" y="534" width="10" height="6" rx="1" fill="#16A34A" />
          <rect x="1137" y="560" width="8" height="80" fill="#BAE6FD" />

          {/* ambulance */}
          <path d="M30,600 h110 v-24 h26 l18,24 v34 h-154z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="150" y="582" width="18" height="16" rx="2" fill="#7DD3FC" />
          <rect x="30" y="614" width="154" height="7" fill="#DC2626" />
          <path d="M76,586 h8 v8 h8 v8 h-8 v8 h-8 v-8 h-8 v-8 h8z" fill="#DC2626" />
          <rect x="146" y="568" width="10" height="8" rx="2" fill="#EF4444" className="ill-blink" />
          <rect x="158" y="568" width="10" height="8" rx="2" fill="#3B82F6" />
          <circle cx="62" cy="636" r="12" fill="#1F2937" />
          <circle cx="62" cy="636" r="5" fill="#94A3B8" />
          <circle cx="160" cy="636" r="12" fill="#1F2937" />
          <circle cx="160" cy="636" r="5" fill="#94A3B8" />

          {/* B1 — cable tray and riser */}
          <path d="M225,672 H1120" stroke="#F59E0B" strokeWidth="3" strokeDasharray="10 6" opacity=".7" />
          <path d="M1128,800 V160" stroke="#334155" strokeWidth="6" />
          {showFlows && <path d="M1128,800 V160" stroke={live ? '#EF4444' : '#22D3EE'} strokeWidth="3" className="ill-riser" />}
          {RACKS.map(([id, x]) => (
            <g key={id}>
              <rect x={x} y="690" width="62" height="115" rx="4" fill={bad(id) ? '#3B1111' : '#1E293B'} stroke={bad(id) ? '#EF4444' : '#475569'} strokeWidth="2" />
              <rect x={x + 6} y="698" width="50" height="98" fill={bad(id) ? 'url(#ill-leds-red)' : 'url(#ill-leds)'} className={bad(id) ? 'ill-blink' : undefined} />
            </g>
          ))}
          <rect x="740" y="690" width="70" height="115" rx="4" fill="#1E293B" stroke="#22D3EE" strokeWidth="2" />
          <g fill="#0F766E">
            <rect x="748" y="700" width="54" height="14" rx="2" />
            <rect x="748" y="720" width="54" height="14" rx="2" />
            <rect x="748" y="740" width="54" height="14" rx="2" />
          </g>
          <path d="M752,707 h46 M752,727 h46 M752,747 h46" stroke="#5EEAD4" strokeWidth="3" strokeDasharray="3 3" className="ill-blink" />
          <rect x="842" y="722" width="88" height="30" rx="4" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="856" cy="737" r="4" fill="#22C55E" />
          <path d="M868,737 h52" stroke="#64748B" strokeWidth="3" strokeDasharray="4 3" />
          <rect x="842" y="764" width="88" height="36" rx="4" fill="#431407" stroke="#F97316" strokeWidth="2" />
          <path d="M854,772 h64 M854,782 h64 M854,792 h64" stroke="#F97316" strokeWidth="2" opacity=".6" />
          <rect x="946" y="772" width="42" height="28" rx="4" fill="#1E293B" stroke="#A5F3FC" strokeWidth="2" />
          <path d="M954,786 a10,6 0 0 1 26,0" stroke="#A5F3FC" strokeWidth="2" fill="none" />
          <rect x="1000" y="772" width="120" height="8" rx="2" fill="#475569" />
          <path d="M1012,780 v26 M1108,780 v26" stroke="#475569" strokeWidth="4" />
          <rect x="1002" y="734" width="54" height="34" rx="3" fill="#0B1220" stroke="#64748B" strokeWidth="2" />
          <rect x="1062" y="734" width="54" height="34" rx="3" fill="#0B1220" stroke="#64748B" strokeWidth="2" />
          <g fill={live ? '#EF4444' : '#38BDF8'}>
            <rect x="1008" y="752" width="6" height="12" />
            <rect x="1018" y="744" width="6" height="20" />
            <rect x="1028" y="756" width="6" height="8" />
          </g>
          <path d="M1068,760 l10,-10 l10,6 l10,-14 l12,8" stroke="#22D3EE" strokeWidth="2" fill="none" />
          <g fontSize="10" fontWeight="600" fill="#CBD5E1" textAnchor="middle">
            {RACKS.map(([id, x, label]) => (
              <text key={id} x={x + 31} y="826" fill={bad(id) ? '#FCA5A5' : undefined}>
                {label}
              </text>
            ))}
            <text x="775" y="826">CORE-SW1</text>
            <text x="886" y="826">RTR / FW</text>
            <text x="967" y="826">WLC</text>
            <text x="1060" y="826">SIEM-01</text>
          </g>

          {/* floor filter */}
          {floor !== 'all' &&
            FLOOR_BANDS.filter(([z]) => z !== floor).map(([z, y, h]) => (
              <rect key={z} x="195" y={y} width="950" height={h} fill="#0B1230" opacity=".62" pointerEvents="none" />
            ))}
        </svg>

        {SPOTS.filter(([id]) => visible(id, sim)).map(([id, x, y, w, h]) => {
          const d = deviceById(id)!;
          const dimmed = (highlight.length > 0 && !highlight.includes(id)) || (floor !== 'all' && d.zone !== floor && d.zone !== 'outside');
          const cls = [
            'hot',
            selected === id && 'on',
            bad(id) && 'bad',
            offline.has(id) && 'off',
            highlight.includes(id) && 'hl',
            dimmed && 'dim',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={id}
              className={cls}
              style={{ left: pct(x, VB.x, VB.w), top: pct(y, VB.y, VB.h), width: pct(w, 0, VB.w), height: pct(h, 0, VB.h) }}
              onClick={(e) => {
                e.stopPropagation();
                select(id);
              }}
              aria-label={`${id} · ${d.name[lang]}`}
            >
              <span className="tag">{id}</span>
              {bad(id) && <span className="alert">!</span>}
              {offline.has(id) && <span className="off-badge">{lang === 'zh' ? '已断网' : 'Offline'}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
