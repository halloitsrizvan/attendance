// Original sticker-style illustrations and small UI icons for the landing page.

const INK = '#26262b';
const s = { stroke: INK, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' };

function Blob({ tone }) {
  return <path d="M40 4c18 0 34 10 36 28s-6 38-26 42S8 72 5 52 18 4 40 4z" fill={tone} />;
}

function Sticker({ tone, children, label }) {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" focusable="false" data-label={label}>
      <Blob tone={tone} />
      <g transform="translate(2 2)">{children}</g>
    </svg>
  );
}

export function AttendanceArt({ tone = '#f2b31c' }) {
  return (
    <Sticker tone={tone}>
      <rect x="16" y="20" width="44" height="40" rx="7" fill="#fff" {...s} />
      <path d="M16 31h44" {...s} />
      <path d="M27 15v10M49 15v10" {...s} />
      <path d="M28 45l7 6 13-14" fill="none" {...s} stroke="#2f9e5a" strokeWidth="4" />
    </Sticker>
  );
}

export function LeaveArt({ tone = '#e5532a' }) {
  return (
    <Sticker tone={tone}>
      <rect x="18" y="30" width="42" height="30" rx="6" fill="#fff" {...s} />
      <path d="M30 30v-7a4 4 0 014-4h10a4 4 0 014 4v7" fill="none" {...s} />
      <path d="M18 42h42" {...s} />
      <rect x="35" y="38" width="8" height="8" rx="2" fill="#f2b31c" {...s} strokeWidth="2.5" />
    </Sticker>
  );
}

export function VivaArt({ tone = '#7bc6f0' }) {
  return (
    <Sticker tone={tone}>
      <rect x="29" y="14" width="20" height="30" rx="10" fill="#fff" {...s} />
      <path d="M22 36a17 17 0 0034 0" fill="none" {...s} />
      <path d="M39 53v8M30 61h18" {...s} />
      <path d="M34 24h10M34 31h10" {...s} strokeWidth="2.5" />
    </Sticker>
  );
}

export function ZehnuthArt({ tone = '#b8e62e' }) {
  return (
    <Sticker tone={tone}>
      <path d="M30 14l-6 18M48 14l6 18" {...s} />
      <circle cx="39" cy="46" r="16" fill="#fff" {...s} />
      <path d="M39 37l3 6 6.5 1-4.7 4.5 1.1 6.5-5.9-3.1-5.9 3.1 1.1-6.5-4.7-4.5 6.5-1z" fill="#f2b31c" {...s} strokeWidth="2" />
    </Sticker>
  );
}

export function LisanArt({ tone = '#c9a7f0' }) {
  return (
    <Sticker tone={tone}>
      <path d="M12 26c8-4 18-4 27 2v32c-9-6-19-6-27-2z" fill="#fff" {...s} />
      <path d="M66 26c-8-4-18-4-27 2v32c9-6 19-6 27-2z" fill="#fff" {...s} />
      <path d="M46 14h18a4 4 0 014 4v8a4 4 0 01-4 4h-8l-6 5v-5h-4a4 4 0 01-4-4v-8a4 4 0 014-4z" fill="#f2b31c" {...s} strokeWidth="2.5" />
    </Sticker>
  );
}

export function CepArt({ tone = '#f7a35c' }) {
  return (
    <Sticker tone={tone}>
      <path d="M26 16h26v14a13 13 0 01-26 0z" fill="#fff" {...s} />
      <path d="M26 20h-7a7 7 0 007 9M52 20h7a7 7 0 01-7 9" fill="none" {...s} />
      <path d="M39 43v8M30 60h18l-2-9H32z" fill="#f2b31c" {...s} />
    </Sticker>
  );
}

export function ProfileArt({ tone = '#f3a6b8' }) {
  return (
    <Sticker tone={tone}>
      <rect x="14" y="20" width="50" height="38" rx="7" fill="#fff" {...s} />
      <circle cx="30" cy="36" r="6" fill="#f2b31c" {...s} strokeWidth="2.5" />
      <path d="M21 51c2-5 6-7 9-7s7 2 9 7" fill="none" {...s} strokeWidth="2.5" />
      <path d="M45 34h12M45 42h9" {...s} strokeWidth="2.5" />
    </Sticker>
  );
}

export function DashboardArt({ tone = '#8fd3b4' }) {
  return (
    <Sticker tone={tone}>
      <rect x="14" y="18" width="50" height="42" rx="7" fill="#fff" {...s} />
      <path d="M24 50V40M34 50V32M44 50V36M54 50V26" {...s} stroke="#e5532a" strokeWidth="4" />
    </Sticker>
  );
}

/* Stat icons (light strokes for dark band) */
const w = { stroke: '#fff3d6', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };

export function CapIcon() {
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true"><path d="M4 20l22-10 22 10-22 10z" {...w} fill="#f2b31c33" /><path d="M13 25v10c4 4 9 6 13 6s9-2 13-6V25M46 21v12" {...w} /></svg>
  );
}
export function TeacherIcon() {
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true"><rect x="20" y="8" width="26" height="18" rx="3" {...w} fill="#e5532a33" /><circle cx="14" cy="22" r="6" {...w} /><path d="M4 44c1-8 5-12 10-12s9 4 10 12M24 26l8 6" {...w} /></svg>
  );
}
export function ClassIcon() {
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true"><path d="M6 20L26 8l20 12" {...w} /><rect x="10" y="20" width="32" height="24" {...w} fill="#b8e62e33" /><path d="M22 44V32h8v12M15 27h4M33 27h4" {...w} /></svg>
  );
}
export function BookIcon() {
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true"><path d="M6 12c7-3 14-3 20 2v28c-6-5-13-5-20-2z" {...w} fill="#f2b31c33" /><path d="M46 12c-7-3-14-3-20 2v28c6-5 13-5 20-2z" {...w} fill="#e5532a33" /><path d="M11 20h9M11 26h9M32 20h9M32 26h9" {...w} strokeWidth="2" /></svg>
  );
}
export function CheckIcon() {
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="19" {...w} fill="#7bc6f033" /><path d="M17 27l6 6 12-13" {...w} strokeWidth="3.4" /></svg>
  );
}

/* Small UI icons */
export function ArrowCircle() {
  return (
    <svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="11" fill="currentColor" /><path d="M6 11h9M11.5 7l4 4-4 4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );
}
export function Sparkle({ color = '#f2b31c' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1c1 6 5 10 11 11-6 1-10 5-11 11-1-6-5-10-11-11 6-1 10-5 11-11z" fill={color} /></svg>
  );
}
export function BrushUnderline() {
  return (
    <svg className="lp-tagline-line" viewBox="0 0 260 14" preserveAspectRatio="none" aria-hidden="true">
      <path d="M4 9C60 3 140 2 256 6" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M30 12C90 8 160 8 230 10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}
export function ChevronDown() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );
}
export function LoginIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4M10 16l4-4-4-4M14 12H4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
  );
}

/* Social glyphs */
export function Facebook() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V8.8c0-.5.3-.8.5-.8z" /></svg>;
}
export function Instagram() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h10a5 5 0 015 5v10a5 5 0 01-5 5H7a5 5 0 01-5-5V7a5 5 0 015-5zm0 2a3 3 0 00-3 3v10a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3zm5 4a4 4 0 110 8 4 4 0 010-8zm0 2a2 2 0 100 4 2 2 0 000-4zm5.2-3.4a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z" /></svg>;
}
export function Youtube() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7.5a3 3 0 00-2.1-2.1C19 5 12 5 12 5s-7 0-8.9.4A3 3 0 001 7.5 31 31 0 00.6 12c0 1.5.1 3 .4 4.5a3 3 0 002.1 2.1C5 19 12 19 12 19s7 0 8.9-.4a3 3 0 002.1-2.1c.3-1.5.4-3 .4-4.5s-.1-3-.4-4.5zM9.8 15.1V8.9L15.2 12z" /></svg>;
}
export function Whatsapp() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18a8 8 0 01-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1112 20zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 01-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 00-.6.3 2.7 2.7 0 00-.9 2 4.6 4.6 0 001 2.5 10.6 10.6 0 004 3.6c1.5.6 2.1.7 2.9.6a2.4 2.4 0 001.6-1.1 2 2 0 00.1-1.1c0-.2-.2-.3-.4-.4z" /></svg>;
}
