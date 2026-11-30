// Brand mark, menu orb and footer wave. Original artwork.

export function BrandMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="lp-mark" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#ffd56b" />
          <stop offset=".6" stopColor="#f2b31c" />
          <stop offset="1" stopColor="#e5532a" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="23" fill="url(#lp-mark)" />
      <circle cx="24" cy="24" r="19.5" fill="none" stroke="#fff" strokeWidth="1.2" opacity=".6" />
      {/* crescent */}
      <path d="M27 9a10 10 0 100 14 8 8 0 110-14z" fill="#fff" transform="translate(-6 1)" />
      {/* open book */}
      <path d="M11 31c4-2 9-2 13 1 4-3 9-3 13-1v8c-4-2-9-2-13 1-4-3-9-3-13-1z" fill="#26262b" />
      <path d="M24 32v8" stroke="#f2b31c" strokeWidth="1.4" />
      {/* star */}
      <path d="M32 11l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.4z" fill="#fff" />
    </svg>
  );
}

export function MenuOrb({ open = false }) {
  return (
    <svg viewBox="0 0 58 58" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="lp-orb" cx=".35" cy=".3" r=".75">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset=".45" stopColor="#f7a928" />
          <stop offset="1" stopColor="#e5532a" />
        </radialGradient>
      </defs>
      <circle cx="29" cy="29" r="28" fill="url(#lp-orb)" />
      <ellipse cx="21" cy="15" rx="10" ry="5" fill="#fff" opacity=".45" transform="rotate(-25 21 15)" />
      <circle cx="29" cy="29" r="27" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />
      {open ? (
        <g stroke="#fff" strokeWidth="3.4" strokeLinecap="round">
          <path d="M20 20l18 18M38 20L20 38" />
        </g>
      ) : (
        <g stroke="#fff" strokeWidth="3.4" strokeLinecap="round">
          <path d="M18 22h22M18 29h22M18 36h14" />
        </g>
      )}
    </svg>
  );
}

export function Wave() {
  return (
    <svg className="lp-wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 40C120 10 240 10 360 34s240 44 360 20 240-50 360-36 240 52 360 32V80H0z" fill="currentColor" />
      <path d="M0 52C140 30 260 34 380 50s250 22 370 4 240-30 360-18 220 34 330 20" fill="none" stroke="#f2b31c" strokeWidth="3" opacity=".7" />
    </svg>
  );
}
