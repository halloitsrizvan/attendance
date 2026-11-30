// Background sky: gradient, sun with rotating rays, haze, far hills, clouds, sparkles, birds.
// Original artwork. Decorative only.

function Cloud({ x, y, s = 1, tone = '#fff4e6', className }) {
  return (
    <g className={className}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path
          d="M0 60c0-22 18-38 40-36 6-22 28-36 52-30 14-18 44-20 62-2 26-6 50 12 50 38 18 2 30 16 28 30H0z"
          fill={tone}
          opacity=".92"
        />
        <path d="M6 60h222c-4 8-14 12-26 12H34C20 72 8 68 6 60z" fill="#e7b9a7" opacity=".55" />
      </g>
    </g>
  );
}

function Sparkle({ x, y, r = 10, delay = 0, color = '#fff' }) {
  return (
    <path
      className="lp-anim-twinkle"
      style={{ animationDelay: `${delay}s` }}
      d={`M${x} ${y - r}C${x + r * 0.15} ${y - r * 0.15} ${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y}C${x + r * 0.15} ${y + r * 0.15} ${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r}C${x - r * 0.15} ${y + r * 0.15} ${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y}C${x - r * 0.15} ${y - r * 0.15} ${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r}z`}
      fill={color}
    />
  );
}

function Bird({ x, y, s = 1 }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 0q8-8 16 0q8-8 16 0"
      fill="none"
      stroke="#2b2f55"
      strokeWidth="2.6"
      strokeLinecap="round"
      opacity=".7"
    />
  );
}

export default function SkyScene({ className }) {
  const rays = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg className={className} viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a63cc" />
          <stop offset=".42" stopColor="#5871c6" />
          <stop offset=".72" stopColor="#8b7ba8" />
          <stop offset="1" stopColor="#cf8f7c" />
        </linearGradient>
        <radialGradient id="lp-glow" cx=".5" cy="1.02" r=".6">
          <stop offset="0" stopColor="#ffbf3c" />
          <stop offset=".3" stopColor="#f38a2a" stopOpacity=".85" />
          <stop offset=".75" stopColor="#e5532a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lp-sun" cx=".5" cy=".4" r=".6">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset=".55" stopColor="#ffc845" />
          <stop offset="1" stopColor="#f59a23" />
        </radialGradient>
        <linearGradient id="lp-hill-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a6fa6" />
          <stop offset="1" stopColor="#9a7d9a" />
        </linearGradient>
        <linearGradient id="lp-hill-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d5a92" />
          <stop offset="1" stopColor="#7b6a8e" />
        </linearGradient>
        <filter id="lp-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="40" />
        </filter>
      </defs>

      <rect width="1600" height="1000" fill="url(#lp-sky)" />
      <ellipse cx="1280" cy="170" rx="300" ry="90" fill="#f09aa4" opacity=".3" filter="url(#lp-blur)" />
      <ellipse cx="220" cy="470" rx="260" ry="70" fill="#f39b7c" opacity=".35" filter="url(#lp-blur)" />
      <rect width="1600" height="1000" fill="url(#lp-glow)" className="lp-anim-glow" />

      {/* Sun with slow rotating rays */}
      <g className="lp-anim-spin">
        {rays.map(a => (
          <line
            key={a}
            x1="800" y1="660" x2="800" y2="560"
            transform={`rotate(${a} 800 820)`}
            stroke="#ffd36b" strokeWidth={a % 30 === 0 ? 5 : 3} strokeLinecap="round" opacity=".55"
          />
        ))}
      </g>
      <circle cx="800" cy="820" r="190" fill="#ffcf5a" opacity=".25" />
      <circle cx="800" cy="820" r="150" fill="url(#lp-sun)" />
      <path d="M690 780h220M670 820h260M680 860h240" stroke="#f7a928" strokeWidth="6" strokeLinecap="round" opacity=".35" />

      {/* Sparkles */}
      <Sparkle x={240} y={130} r={12} delay={0} />
      <Sparkle x={1360} y={110} r={9} delay={0.8} />
      <Sparkle x={620} y={210} r={7} delay={1.4} color="#ffe58f" />
      <Sparkle x={1040} y={250} r={11} delay={0.4} color="#ffe58f" />
      <Sparkle x={470} y={360} r={6} delay={2} />
      <Sparkle x={1180} y={420} r={8} delay={1.1} />
      <circle cx="380" cy="80" r="2.5" fill="#fff" opacity=".8" />
      <circle cx="900" cy="140" r="2" fill="#fff" opacity=".7" />
      <circle cx="1500" cy="300" r="2.5" fill="#fff" opacity=".7" />
      <circle cx="120" cy="300" r="2" fill="#fff" opacity=".7" />

      {/* Clouds */}
      <Cloud x={120} y={240} s={1.1} className="lp-anim-sway" />
      <Cloud x={1150} y={300} s={0.9} className="lp-anim-sway-slow" tone="#ffeedd" />
      <Cloud x={560} y={470} s={0.75} className="lp-anim-sway-slow" tone="#ffe7d6" />
      <Cloud x={920} y={120} s={0.6} className="lp-anim-sway" tone="#fff" />

      {/* Birds */}
      <g className="lp-anim-fly">
        <Bird x={0} y={330} s={1} />
        <Bird x={40} y={350} s={0.8} />
        <Bird x={-30} y={360} s={0.7} />
      </g>

      {/* Far hills (Variyamkunn) */}
      <path
        d="M0 820C140 760 240 740 360 770s220-60 360-40 260 70 380 40 220-70 340-40 160 60 160 60V1000H0z"
        fill="url(#lp-hill-far)" opacity=".85"
      />
      <path
        d="M0 880c160-40 300-30 440 0s260 10 360-10 220-40 380-10 260 30 420 10V1000H0z"
        fill="url(#lp-hill-near)" opacity=".9"
      />
    </svg>
  );
}
