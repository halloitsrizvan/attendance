// Foreground: the Darul Irfan academic block, drawn from public/college/campus.png:
// hipped tile roof, four storeys of open corridors with thick white slab bands, shallow
// arches with lamps between slender columns, two-tone inner walls, stair, name board,
// solid end block, paved courtyard, trees, palms and the Kadalundi river.
// Original artwork. Decorative only.

/* ---------- perspective helper ----------
   t: 0 (near/left end) .. 1 (far/right end) along the facade
   v: height above ground in building units (near-end scale)
   The facade recedes to the right: ground line rises, roof line falls. */
const X0 = 410;
const W = 780;
const G0 = 445;
const RISE = 18;
const SHRINK = 0.2;
const sc = t => 1 - SHRINK * t;
const P = (t, v) => [X0 + W * t, G0 - RISE * t - v * sc(t)];
const pt = (t, v, dx = 0, dy = 0) => {
  const [x, y] = P(t, v);
  return `${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
};
const quad = (t0, t1, v0, v1) => `M${pt(t0, v0)}L${pt(t1, v0)}L${pt(t1, v1)}L${pt(t0, v1)}Z`;

/* ---------- building layout ---------- */
const TS = 0.075; // solid end block on the left
const BAYS = 14;
const colT = k => TS + (k * (1 - TS)) / BAYS;
const COL_W = 0.0055;

// open corridor zones (v0 = top of parapet / floor, v1 = underside of slab above)
const FLOORS = [
  { i: 0, v0: 6, v1: 58, dado: 24, wall: '#e9cfae', wallTop: '#f0d8b8' },
  { i: 1, v0: 76, v1: 122, dado: 15, wall: '#eccaa0', wallTop: '#f3d4ac' },
  { i: 2, v0: 140, v1: 186, dado: 15, wall: '#efc595', wallTop: '#f6cf9f' },
  { i: 3, v0: 204, v1: 248, dado: 0, wall: '#f3bf84', wallTop: '#f8cb92' },
];
// white slab / parapet bands
const BANDS = [
  [58, 76],
  [122, 140],
  [186, 204],
];
const EAVE = 250;
const RIDGE = 298;

const lit = (f, k) => (k * 5 + f * 3) % 7 > 1;

function Corridor({ f }) {
  const { i, v0, v1, dado, wall, wallTop } = f;
  const bays = Array.from({ length: BAYS }, (_, k) => k);
  return (
    <g>
      {/* inner wall */}
      <path d={quad(TS, 1, v0, v1)} fill={wall} />
      <path d={quad(TS, 1, v1 - 14, v1)} fill={wallTop} opacity=".8" />
      {/* dark dado band */}
      {dado > 0 && <path d={quad(TS, 1, v0, v0 + dado)} fill="#46415a" />}
      {/* corridor floor shadow line */}
      <path d={quad(TS, 1, v0, v0 + 2.5)} fill="#2e2a3d" opacity=".55" />

      {/* windows / doors per bay */}
      {bays.map(k => {
        const a = colT(k);
        const b = colT(k + 1);
        const m = (a + b) / 2;
        const half = (b - a) * 0.17;
        const on = lit(i, k);
        if (i === 0) {
          // ground floor: doors, plus a notice board every few bays
          const door = k % 2 === 0;
          return (
            <g key={k}>
              {door ? (
                <path d={quad(m - half, m + half, v0, v0 + 36)} fill={on ? '#5a4252' : '#2b2838'} />
              ) : (
                <path d={quad(m - half, m + half, v0 + 18, v0 + 36)} fill={on ? '#ffc56a' : '#3a3548'} />
              )}
              {k % 4 === 1 && <path d={quad(m + half * 1.4, m + half * 2.6, v0 + 20, v0 + 31)} fill={k % 8 === 1 ? '#c8423a' : '#3f6fb0'} />}
            </g>
          );
        }
        return (
          <g key={k}>
            <path d={quad(m - half * 1.12, m + half * 1.12, v0 + dado + 1.5, v1 - 10.5)} fill="#d9a873" opacity=".7" />
            <path d={quad(m - half, m + half, v0 + dado + 3, v1 - 12)} fill="#2b2737" />
            {on && <path d={quad(m - half * 0.85, m + half * 0.85, v1 - 21, v1 - 13)} fill="#ffb95e" opacity={i === 3 ? 0.4 : 0.22} />}
            <path d={quad(m - 0.0007, m + 0.0007, v0 + dado + 3, v1 - 12)} fill="#d9a873" opacity=".45" />
          </g>
        );
      })}

      {/* stair seen through the corridor (middle bays, floors 1-2) */}
      {(i === 1 || i === 2) && (
        <g>
          <path d={`M${pt(0.405, v0 + 1)}L${pt(0.425, v0 + 1)}L${pt(0.47, v1 - 6)}L${pt(0.45, v1 - 6)}Z`} fill="#c7a684" />
          {Array.from({ length: 6 }, (_, s) => {
            const tt = 0.41 + s * 0.0095;
            const vv = v0 + 4 + s * ((v1 - v0 - 12) / 6);
            return <path key={s} d={`M${pt(tt, vv)}L${pt(tt + 0.014, vv)}`} stroke="#8f6f5a" strokeWidth="1.2" />;
          })}
        </g>
      )}

      {/* shallow arches hanging from the slab, with lamps at the column heads */}
      {i < 3 && bays.map(k => {
        const a = colT(k) + COL_W / 2;
        const b = colT(k + 1) - COL_W / 2;
        const m = (a + b) / 2;
        return (
          <path
            key={`a${k}`}
            d={`M${pt(a, v1)}L${pt(a, v1 - 9)}Q${pt(m, v1 + 5)} ${pt(b, v1 - 9)}L${pt(b, v1)}Z`}
            fill="#dcc3a8"
          />
        );
      })}
      {i < 3 && <path d={quad(TS, 1, v1 - 1.5, v1)} fill="#9b8192" opacity=".5" />}

      {/* columns */}
      {Array.from({ length: BAYS + 1 }, (_, k) => {
        const c = colT(k);
        const top = i === 3 ? v1 : v1 - 8;
        return (
          <g key={`c${k}`}>
            <path d={quad(c - COL_W / 2, c + COL_W / 2, v0, top)} fill="#f4e6d2" />
            <path d={quad(c + COL_W * 0.1, c + COL_W / 2, v0, top)} fill="#c9ad95" opacity=".8" />
            {i === 0 && <path d={quad(c - COL_W / 2, c + COL_W / 2, v0, v0 + 16)} fill="#3d3a50" />}
          </g>
        );
      })}

      {/* lamps */}
      {i < 3 && Array.from({ length: BAYS + 1 }, (_, k) => {
        const c = colT(k);
        const [x, y] = P(c, v1 - 10);
        const s = sc(c);
        return (
          <g key={`l${k}`}>
            <circle cx={x} cy={y} r={6 * s} fill="#ffd37a" opacity=".28" />
            <circle cx={x} cy={y} r={2.1 * s} fill="#fff6d6" />
          </g>
        );
      })}
    </g>
  );
}

function EndBlock() {
  // solid stair/wash block at the near (left) end, plus the visible side wall
  const side = (v, dx, dy) => pt(0, v, dx, dy);
  const SDX = -38;
  const SDY = -12;
  return (
    <g>
      {/* side face (in shade) */}
      <path d={`M${side(0, 0, 0)}L${side(0, SDX, SDY)}L${side(EAVE, SDX, SDY)}L${side(EAVE, 0, 0)}Z`} fill="#b48f78" />
      {BANDS.map(([a, b]) => (
        <path key={a} d={`M${side(a, 0, 0)}L${side(a, SDX, SDY)}L${side(b, SDX, SDY)}L${side(b, 0, 0)}Z`} fill="#dcc0a2" />
      ))}
      {[22, 92, 156, 220].map(v => (
        <path key={v} d={`M${side(v, -12, -4)}L${side(v, -24, -8)}L${side(v + 18, -24, -8)}L${side(v + 18, -12, -4)}Z`} fill="#3a3346" />
      ))}
      {/* front face of the block */}
      <path d={quad(0, TS, 0, EAVE)} fill="#efd6b6" />
      <path d={quad(TS - 0.006, TS, 0, EAVE)} fill="#cfb091" />
      {[18, 88, 152, 216].map(v => (
        <g key={v}>
          <path d={quad(0.018, 0.034, v, v + 22)} fill="#33303f" />
          <path d={quad(0.044, 0.06, v, v + 22)} fill="#33303f" />
          <path d={quad(0.018, 0.06, v + 10.5, v + 11.5)} fill="#efd6b6" />
        </g>
      ))}
    </g>
  );
}

function Roof() {
  const e0 = -0.03;
  const e1 = 1.025;
  const r0 = 0.08;
  const r1 = 0.93;
  const back = -12; // ridge sits further back, so it reads slightly left
  const front = `M${pt(e0, EAVE)}L${pt(e1, EAVE)}L${pt(r1, RIDGE, back)}L${pt(r0, RIDGE, back)}Z`;
  const hip = `M${pt(e0, EAVE)}L${pt(r0, RIDGE, back)}L${pt(0, EAVE, -52, -16)}Z`;
  const tiles = Array.from({ length: 64 }, (_, n) => {
    const u = n / 63;
    const te = e0 + (e1 - e0) * u;
    const tr = r0 + (r1 - r0) * u;
    return `M${pt(te, EAVE)}L${pt(tr, RIDGE, back)}`;
  }).join('');
  const courses = [0.2, 0.4, 0.6, 0.8].map(f => {
    const v = EAVE + (RIDGE - EAVE) * f;
    const ta = e0 + (r0 - e0) * f;
    const tb = e1 + (r1 - e1) * f;
    return `M${pt(ta, v, back * f)}L${pt(tb, v, back * f)}`;
  }).join('');
  return (
    <g>
      <path d={hip} fill="#4e2c31" />
      <path d={front} fill="url(#lp-roof)" />
      <path d={tiles} stroke="#3a2129" strokeWidth=".9" opacity=".45" />
      <path d={courses} stroke="#3a2129" strokeWidth="1.1" opacity=".5" />
      <path d={`M${pt(r0, RIDGE, back)}L${pt(r1, RIDGE, back)}`} stroke="#9a5e4f" strokeWidth="3" strokeLinecap="round" />
      {/* white fascia board along the eave */}
      <path d={`M${pt(e0, EAVE + 1)}L${pt(e1, EAVE + 1)}L${pt(e1, EAVE - 5)}L${pt(e0, EAVE - 5)}Z`} fill="#fbeedb" />
      <path d={`M${pt(e0, EAVE + 1)}L${pt(0, EAVE + 1, -52, -16)}L${pt(0, EAVE - 4, -52, -16)}L${pt(e0, EAVE - 5)}Z`} fill="#d9c2a8" />
      {/* soffit shadow */}
      <path d={quad(TS, 1, EAVE - 9, EAVE - 5)} fill="#7d6272" opacity=".55" />
    </g>
  );
}

function Bands() {
  return (
    <g>
      {BANDS.map(([a, b]) => (
        <g key={a}>
          <path d={quad(-0.004, 1.008, a, b)} fill="#f8e7cd" />
          <path d={quad(-0.004, 1.008, b - 2.5, b)} fill="#fff6e6" />
          <path d={quad(-0.004, 1.008, a, a + 2)} fill="#c9a98a" opacity=".7" />
        </g>
      ))}
      {/* name board on the first-floor parapet */}
      <path d={quad(0.34, 0.455, 60.5, 74)} fill="#2f7d4f" />
      <path d={quad(0.343, 0.452, 62, 72.5)} fill="none" stroke="#e8f3e4" strokeWidth="1" />
      <path d={`M${pt(0.352, 69)}L${pt(0.444, 69)}M${pt(0.36, 65)}L${pt(0.436, 65)}`} stroke="#e8f3e4" strokeWidth="1.3" strokeDasharray="5 2.5" />
      {/* plinth and front steps */}
      <path d={quad(-0.01, 1.01, 0, 6)} fill="#d8bc9c" />
      <path d={quad(-0.015, 1.015, -4, 0)} fill="#b99a7e" />
    </g>
  );
}

function Tree({ x, y, s = 1, tone = '#2b2f4e', light = '#3a3e63' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-5 0l2-60h8l2 60z" fill="#24253f" />
      <g fill={tone}>
        <circle cx="-34" cy="-70" r="34" />
        <circle cx="0" cy="-100" r="44" />
        <circle cx="36" cy="-72" r="32" />
        <circle cx="-14" cy="-50" r="30" />
        <circle cx="20" cy="-44" r="28" />
      </g>
      <g fill={light} opacity=".7">
        <circle cx="-10" cy="-118" r="16" />
        <circle cx="26" cy="-96" r="12" />
        <circle cx="-38" cy="-84" r="12" />
      </g>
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
  const yard = `M${pt(-0.06, -4)}L${pt(1.06, -4)}L1330 468L280 468Z`;
  return (
    <svg className={className} viewBox="0 0 1600 520" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lp-river" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d74a8" />
          <stop offset="1" stopColor="#4b4f88" />
        </linearGradient>
        <linearGradient id="lp-roof" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#6e3d39" />
          <stop offset=".6" stopColor="#7d4840" />
          <stop offset="1" stopColor="#9a5c4c" />
        </linearGradient>
        <linearGradient id="lp-bank" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3d66" />
          <stop offset="1" stopColor="#2c2f52" />
        </linearGradient>
        <linearGradient id="lp-yard-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c2f52" stopOpacity=".55" />
          <stop offset=".35" stopColor="#2c2f52" stopOpacity="0" />
          <stop offset="1" stopColor="#2c2f52" stopOpacity=".35" />
        </linearGradient>
        <pattern id="lp-pave" width="18" height="9" patternUnits="userSpaceOnUse">
          <rect width="18" height="9" fill="#8a4a3e" />
          <path d="M0 .5h18M0 4.5h18M9 .5v4M0 4.5v4.5M18 4.5v4.5" stroke="#6c3530" strokeWidth="1" />
        </pattern>
      </defs>

      {/* Riverbank */}
      <path d="M0 430C200 418 380 440 600 440s520-6 720-14 280 6 280 6V470H0z" fill="url(#lp-bank)" />

      {/* Paved courtyard */}
      <path d={yard} fill="url(#lp-pave)" />
      <path d={yard} fill="url(#lp-yard-fade)" />
      <path d={`M${pt(0.62, -4)}L${pt(0.98, -4)}L1270 468L990 468Z`} fill="#3b3550" opacity=".45" />

      {/* Building */}
      <g className="lp-anim-rise">
        <Roof />
        <EndBlock />
        {FLOORS.map(f => <Corridor key={f.i} f={f} />)}
        <Bands />
        {/* soft shadow at the foot of the building */}
        <path d={quad(-0.02, 1.02, -4, 2)} fill="#2c2f52" opacity=".35" />
      </g>

      {/* Trees, palms and bushes */}
      <g className="lp-anim-rise-2">
        <Tree x={345} y={452} s={1.35} />
        <Tree x={1275} y={430} s={1.05} tone="#2e3254" />
        <Bush x={110} y={430} s={1.1} />
        <Bush x={1400} y={432} s={1} tone="#2b2f52" />
        <Palm x={170} y={446} s={1.25} />
        <Palm x={250} y={452} s={0.95} flip tone="#2b2f50" />
        <Palm x={1360} y={448} s={1.15} flip />
        <Palm x={1480} y={452} s={1.35} />
        <Palm x={60} y={452} s={0.8} flip tone="#30345a" />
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
