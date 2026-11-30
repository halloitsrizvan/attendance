// Foreground: the Darul Irfan academic block (drawn from the campus photo), coconut palms,
// riverside bank and the Kadalundi river with sun reflection. Original artwork. Decorative only.

const FLOORS = [
  { y: 235, x0: 440, x1: 1160 },
  { y: 285, x0: 430, x1: 1170 },
  { y: 335, x0: 420, x1: 1180 },
  { y: 385, x0: 410, x1: 1190 },
];
const FLOOR_H = 50;
const BAY = 48;

function Floor({ y, x0, x1, index }) {
  const w = x1 - x0;
  const bays = Math.floor((w - 80) / BAY);
  const start = x0 + 40;
  const lit = i => (i * 7 + index * 3) % 5 !== 0;
  return (
    <g>
      {/* corridor recess */}
      <rect x={x0} y={y} width={w} height={FLOOR_H} fill="#3b3150" />
      {/* inner wall with windows and doors */}
      {Array.from({ length: bays }, (_, i) => {
        const bx = start + i * BAY;
        return (
          <g key={i}>
            <rect x={bx + 14} y={y + 16} width={20} height={index === 3 ? 30 : 18} rx="2"
              fill={lit(i) ? '#ffc76a' : '#6b5a6e'} opacity={lit(i) ? 0.95 : 0.8} />
            {lit(i) && <rect x={bx + 14} y={y + 16} width={20} height={4} fill="#fff0c2" opacity=".7" />}
          </g>
        );
      })}
      {/* columns */}
      {Array.from({ length: bays + 1 }, (_, i) => (
        <rect key={i} x={start + i * BAY - 3} y={y + 8} width={6} height={FLOOR_H - 8} fill="#ead6b8" />
      ))}
      {/* arches under slab */}
      <path
        d={`M${start} ${y + 9}` + Array.from({ length: bays }, () => `q${BAY / 2} 16 ${BAY} 0`).join('') + `V${y}H${start}z`}
        fill="#f4e3c8"
      />
      {/* parapet */}
      <rect x={x0} y={y + FLOOR_H - 13} width={w} height={13} fill="#f0dcbc" />
      <rect x={x0} y={y + FLOOR_H - 13} width={w} height={2.5} fill="#fff4de" />
      {/* slab edge */}
      <rect x={x0 - 6} y={y} width={w + 12} height={9} fill="#fbeed6" />
      <rect x={x0 - 6} y={y + 7} width={w + 12} height={2} fill="#c9a98a" opacity=".6" />
      {/* end walls */}
      <rect x={x0} y={y + 9} width={40} height={FLOOR_H - 9} fill="#efd8b6" />
      <rect x={x1 - 40} y={y + 9} width={40} height={FLOOR_H - 9} fill="#d9b994" />
      <rect x={x0 + 13} y={y + 18} width={14} height={16} rx="2" fill="#5a4b63" />
      <rect x={x1 - 27} y={y + 18} width={14} height={16} rx="2" fill="#4c3f58" />
    </g>
  );
}

function Palm({ x, y, s = 1, flip = false, tone = '#262a4a' }) {
  const f = flip ? -1 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * f} ${s})`} fill={tone}>
      <path d="M-4 0C-2-60 6-120 22-170l8 2C16-120 8-60 6 0z" />
      <g transform="translate(26 -172)">
        <path d="M0 0C-30-26-70-28-104-8c34-10 70-2 100 14z" />
        <path d="M0 0C-20-40-52-60-86-62c30 10 60 34 82 66z" />
        <path d="M0 0C8-38 34-64 68-74c-26 20-46 46-62 78z" />
        <path d="M0 0C34-22 76-20 106 2C72-6 38-2 4 8z" />
        <path d="M0 0C30 4 60 28 74 62C52 36 28 20-2 10z" />
        <path d="M0 0C-26 8-52 34-62 66C-42 40-20 22 4 10z" />
        <circle cx="0" cy="4" r="8" />
      </g>
    </g>
  );
}

function Bush({ x, y, s = 1, tone = '#2e3358' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={tone}>
      <circle cx="0" cy="0" r="34" />
      <circle cx="36" cy="-12" r="40" />
      <circle cx="76" cy="4" r="30" />
      <rect x="-30" y="0" width="134" height="34" />
    </g>
  );
}

export default function CampusScene({ className }) {
  return (
    <svg className={className} viewBox="0 0 1600 520" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lp-river" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d74a8" />
          <stop offset="1" stopColor="#4b4f88" />
        </linearGradient>
        <linearGradient id="lp-roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a3f3f" />
          <stop offset="1" stopColor="#4a2d36" />
        </linearGradient>
        <linearGradient id="lp-bank" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3d66" />
          <stop offset="1" stopColor="#2c2f52" />
        </linearGradient>
      </defs>

      {/* Building */}
      <g className="lp-anim-rise">
        {/* roof */}
        <path d="M425 238L470 192H1130L1175 238z" fill="url(#lp-roof)" />
        <path d="M470 192H1130" stroke="#8a5550" strokeWidth="3" />
        {Array.from({ length: 34 }, (_, i) => {
          const x = 480 + i * 19.5;
          return <path key={i} d={`M${x} 194L${x - 8 + (x - 800) * 0.06} 236`} stroke="#3c2430" strokeWidth="1.4" opacity=".55" />;
        })}
        <path d="M440 214H1160" stroke="#3c2430" strokeWidth="1.2" opacity=".5" />
        <rect x="420" y="236" width="760" height="5" fill="#2e1f2a" />

        {FLOORS.map((f, i) => <Floor key={f.y} {...f} index={i} />)}

        {/* name board */}
        <rect x="748" y="392" width="104" height="18" rx="2" fill="#2f7d4f" stroke="#e9f3e6" strokeWidth="1.5" />
        <path d="M760 401h80" stroke="#e9f3e6" strokeWidth="2" strokeDasharray="6 3" opacity=".9" />

        {/* plinth and steps */}
        <rect x="400" y="435" width="800" height="10" fill="#cdb091" />
        <rect x="770" y="445" width="60" height="5" fill="#bfa082" />
      </g>

      {/* Bank, palms and bushes */}
      <path d="M0 430C200 418 380 440 600 440s520-6 720-14 280 6 280 6V470H0z" fill="url(#lp-bank)" />
      <g className="lp-anim-rise-2">
        <Bush x={110} y={430} s={1.1} />
        <Bush x={1380} y={432} s={1} tone="#2b2f52" />
        <Palm x={170} y={446} s={1.25} />
        <Palm x={300} y={450} s={0.95} flip tone="#2b2f50" />
        <Palm x={1300} y={448} s={1.15} flip />
        <Palm x={1440} y={452} s={1.35} />
        <Palm x={60} y={452} s={0.8} flip tone="#30345a" />
        <Bush x={500} y={438} s={0.55} tone="#30355c" />
        <Bush x={1040} y={438} s={0.6} tone="#30355c" />
      </g>

      {/* River */}
      <rect x="0" y="466" width="1600" height="54" fill="url(#lp-river)" />
      <g className="lp-anim-shimmer">
        <path d="M720 478h160M690 492h220M740 506h120" stroke="#ffc76a" strokeWidth="5" strokeLinecap="round" opacity=".85" />
        <path d="M200 486h90M1260 498h110M420 504h70M1080 482h60" stroke="#c9b6e6" strokeWidth="3" strokeLinecap="round" opacity=".6" />
      </g>
    </svg>
  );
}
