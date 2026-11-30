"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import './landing.css';
import { fontVars } from './fonts';
import SiteNav from './SiteNav';
import SkyScene from './art/SkyScene';
import CampusScene from './art/CampusScene';
import { Wave } from './art/Brand';
import {
  AttendanceArt, LeaveArt, VivaArt, ZehnuthArt, LisanArt, CepArt, ProfileArt, DashboardArt,
  CapIcon, TeacherIcon, ClassIcon, BookIcon,
  ArrowCircle, Sparkle, BrushUnderline, ChevronDown, LoginIcon,
  Facebook, Instagram, Youtube, Whatsapp,
} from './art/Icons';

const FEATURES = [
  { href: '/students-portal/dashboard', title: 'Dashboard', text: 'Your attendance rate, leaves, minus points and Zehnuth points at a glance.', Art: DashboardArt, tone: '#2f9e7a' },
  { href: '/students-portal/attendance', title: 'Attendance', text: 'Check every period you were marked present or absent, day by day.', Art: AttendanceArt, tone: '#d99a00' },
  { href: '/students-portal/leave', title: 'Leave', text: 'Follow your leave requests, return times and pending recoveries.', Art: LeaveArt, tone: '#e5532a' },
  { href: '/students-portal/daily-viva', title: 'Daily Viva', text: 'See your daily viva records and how you are progressing.', Art: VivaArt, tone: '#2b7de9' },
  { href: '/students-portal/zehnuth', title: 'Zehnuth', text: 'Track the points you earn and climb the leaderboard.', Art: ZehnuthArt, tone: '#5f8f00' },
  { href: '/students-portal/cep', title: 'CEP', text: 'Your co-curricular programme entries and results.', Art: CepArt, tone: '#d96a1c' },
];

const LISAN = { href: '/students-portal/lisan', title: 'Lisan', text: 'Language club programmes and reports.', Art: LisanArt, tone: '#7d4fc4' };
const PROFILE = { href: '/students-portal/profile', title: 'Profile', text: 'Your personal and academic details.', Art: ProfileArt, tone: '#c0466a' };

const STATS = [
  { key: 'students', label: 'Students', Icon: CapIcon },
  { key: 'teachers', label: 'Teachers', Icon: TeacherIcon },
  { key: 'classes', label: 'Classes', Icon: ClassIcon },
  { key: 'subjects', label: 'Subjects', Icon: BookIcon, fixed: 100, suffix: '+' },
];

function readStudent() {
  try {
    const token = localStorage.getItem('studentToken');
    const data = JSON.parse(localStorage.getItem('studentData') || 'null');
    return { token, data };
  } catch {
    return { token: null, data: null };
  }
}

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.lp-reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function CountUp({ value }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (value == null) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setShown(value); return; }
    let raf;
    let done;
    const run = () => {
      const start = performance.now();
      const tick = now => {
        const t = Math.min(1, (now - start) / 1400);
        setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      // Guarantee the final value even if animation frames are throttled (background tab).
      done = setTimeout(() => setShown(value), 1600);
    };
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { run(); return () => { cancelAnimationFrame(raf); clearTimeout(done); }; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); clearTimeout(done); };
  }, [value]);
  return <span ref={ref}>{value == null ? <i className="lp-stat-skel" /> : shown.toLocaleString('en-IN')}</span>;
}

export default function StudentLanding() {
  const router = useRouter();
  const [student, setStudent] = useState({ token: null, data: null });
  const [ready, setReady] = useState(false);
  const [stats, setStats] = useState(null);
  const [loaderDone, setLoaderDone] = useState(false);

  useEffect(() => {
    setStudent(readStudent());
    setReady(true);
    let seen = false;
    try { seen = sessionStorage.getItem('lp-loader-seen') === '1'; sessionStorage.setItem('lp-loader-seen', '1'); } catch {}
    const t = setTimeout(() => setLoaderDone(true), seen ? 0 : 1100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let alive = true;
    fetch('/api/portal-stats')
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(d => { if (alive) setStats(d); })
      .catch(() => { if (alive) setStats({ failed: true }); });
    return () => { alive = false; };
  }, []);

  useReveal();

  const roles = useMemo(() => {
    const r = student.data?.role;
    return (Array.isArray(r) ? r : [r]).map(x => String(x || '').toLowerCase());
  }, [student.data]);

  const loggedIn = Boolean(student.token);
  const features = useMemo(() => {
    const list = [...FEATURES];
    if (roles.includes('lisan')) list.push(LISAN);
    list.push(PROFILE);
    return list;
  }, [roles]);

  // Logged-out visitors only get Home + Login; portal pages appear after login.
  const navItems = useMemo(() => loggedIn ? [
    { href: '/students-portal', label: 'Home' },
    ...features.map(f => ({ href: f.href, label: f.title })),
    ...(roles.includes('studentadmin') ? [{ href: '/students-portal/controls', label: 'Controls' }] : []),
  ] : [
    { href: '/students-portal', label: 'Home' },
    { href: '/students-login', label: 'Login' },
  ], [loggedIn, features, roles]);

  const logout = () => {
    try {
      localStorage.removeItem('studentToken');
      localStorage.removeItem('vivaToken');
    } catch {}
    setStudent({ token: null, data: null });
    router.push('/students-login');
  };

  const firstName = (student.data?.['SHORT NAME'] || student.data?.['FULL NAME'] || '').toString().trim().split(' ')[0];

  return (
    <div className={`lp ${fontVars}`}>
      <div className={`lp-loader${loaderDone ? ' done' : ''}`} aria-hidden="true">
        <div className="lp-loader-card">
          <p className="lp-loader-title lp-display">DARUL <b>IRFAN</b> STUDENT PORTAL</p>
          <div className="lp-loader-bar"><i /></div>
        </div>
      </div>

      <SiteNav items={navItems} loggedIn={loggedIn} onLogout={logout} />

      <main>
        {/* HERO */}
        <section className="lp-hero" aria-labelledby="lp-title">
          <SkyScene className="lp-scene" />
          <div className="lp-hero-copy">
            <span className="lp-kicker">
              {ready && loggedIn && firstName ? `Assalamu alaikum, ${firstName}` : 'Darul Irfan Islamic Academy · Pandikkad'}
            </span>
            <h1 id="lp-title" className="lp-title lp-display">Student <em>Portal</em></h1>
            <p className="lp-tagline lp-brush">Seek knowledge. Shape character.</p>
            <BrushUnderline />
            <div className="lp-cta">
              {loggedIn ? (
                <Link className="lp-btn lp-btn-primary" href="/students-portal/dashboard">
                  Open my dashboard <ArrowCircleSmall />
                </Link>
              ) : (
                <Link className="lp-btn lp-btn-primary" href="/students-login">
                  <LoginIcon /> Student login
                </Link>
              )}
              <a className="lp-btn lp-btn-ghost" href="#lp-features">Explore portal</a>
            </div>
          </div>
          <div className="lp-ground" aria-hidden="true" />
          <CampusScene className="lp-campus" />
          <a className="lp-scroll-cue" href="#lp-stats" aria-label="Scroll to statistics"><ChevronDown /></a>
        </section>

        {/* STATS (live from database) */}
        <section id="lp-stats" className="lp-stats-band" aria-label="Darul Irfan in numbers">
          <div className="lp-wrap lp-stats">
            {STATS.map(({ key, label, Icon, fixed, suffix }) => (
              <div className="lp-stat" key={key}>
                <div className="lp-stat-ic"><Icon /></div>
                <div className="lp-stat-num lp-display">
                  {fixed != null
                    ? <><CountUp value={fixed} />{suffix}</>
                    : stats?.failed ? '—' : <CountUp value={stats ? stats[key] : null} />}
                </div>
                <div className="lp-stat-label lp-brush">{label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* FEATURES */}
        <section id="lp-features" className="lp-section" aria-labelledby="lp-features-title">
          <div className="lp-wrap">
            <div className="lp-reveal">
              <span className="lp-eyebrow lp-hand"><Sparkle /> Everything in one place</span>
              <h2 id="lp-features-title" className="lp-h2 lp-display">Your day at <em>Darul Irfan</em></h2>
              <p className="lp-lead">Attendance, leave, viva, Zehnuth points and programmes. Open any section to see your own records.</p>
            </div>
            <div className="lp-features" data-count={features.length}>
              {features.map(({ href, title, text, Art, tone }, i) => (
                <Link key={href} href={loggedIn ? href : '/students-login'} className="lp-card lp-reveal" style={{ '--card-tone': tone, transitionDelay: `${(i % 3) * 80}ms` }}>
                  <div className="lp-card-ic"><Art /></div>
                  <h3 className="lp-display">{title}</h3>
                  <p>{text}</p>
                  <span className="lp-card-go">{loggedIn ? 'Open' : 'Log in to open'} <ArrowCircle /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ABOUT */}
        <section className="lp-section lp-about" aria-labelledby="lp-about-title">
          <div className="lp-wrap lp-about-grid">
            <div className="lp-photo lp-reveal">
              <div className="lp-photo-spark"><Sparkle color="#e5532a" /></div>
              <div className="lp-photo-frame">
                <Image src="/college/campus.png" alt="Darul Irfan academic block at sunset" width={556} height={303} sizes="(max-width: 900px) 100vw, 540px" />
              </div>
              <span className="lp-photo-tag lp-hand">Since 2014</span>
            </div>
            <div className="lp-reveal">
              <span className="lp-eyebrow lp-hand"><Sparkle /> Our academy</span>
              <h2 id="lp-about-title" className="lp-h2 lp-display">By the hill, <em>beside the river</em></h2>
              <p className="lp-lead">
                Darul Irfan Islamic Academy sits on Variyamkunn hill at Velluvangad, Pandikkad, near the Kadalundi river.
                It is affiliated with Darul Huda Islamic University, Chemmad, and follows its integrated programme of Islamic and modern studies.
              </p>
              <div className="lp-facts">
                <div className="lp-fact"><b className="lp-display">5 yr</b><span>Secondary</span></div>
                <div className="lp-fact"><b className="lp-display">2 yr</b><span>Senior Secondary</span></div>
                <div className="lp-fact"><b className="lp-display">3 yr</b><span>Degree</span></div>
              </div>
              <div className="lp-values">
                <span className="lp-value lp-brush">Ikhlas</span>
                <span className="lp-value lp-brush">Naseeha</span>
                <span className="lp-value lp-brush">Itqan</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="lp-footer">
        <Wave />
        <div className="lp-wrap lp-foot-grid">
          <div>
            <h4 className="lp-hand">Darul Irfan Islamic Academy</h4>
            <p>Velluvangad South P.O, Pandikkad,<br />Malappuram, Kerala 676 521</p>
            <div className="lp-social">
              <a href="https://www.facebook.com/profile.php?id=61552263635010" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Facebook /></a>
              <a href="https://www.instagram.com/daru_lirfan/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram /></a>
              <a href="https://www.youtube.com/@darulirfan8161" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><Youtube /></a>
              <a href="https://whatsapp.com/channel/0029Va8uXSD9RZAXMrkoD43l" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp channel"><Whatsapp /></a>
            </div>
          </div>
          <div>
            <h4 className="lp-hand">Portal</h4>
            <ul>
              {navItems.slice(1, 6).map(i => <li key={i.href}><Link href={i.href}>{i.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <h4 className="lp-hand">Contact</h4>
            <ul>
              <li><a href="tel:+914832082814">+91 483 208 2814</a></li>
              <li><a href="tel:+919847371253">+91 98473 71253</a></li>
              <li><a href="mailto:diiapandikkad@gmail.com">diiapandikkad@gmail.com</a></li>
              <li><a href="https://darulirfan.co.in/" target="_blank" rel="noopener noreferrer">darulirfan.co.in</a></li>
            </ul>
          </div>
        </div>
        <div className="lp-wrap lp-copy">
          <span>© {new Date().getFullYear()} Darul Irfan Islamic Academy</span>
          <span>Student Portal</span>
        </div>
      </footer>
    </div>
  );
}

function ArrowCircleSmall() {
  return <span style={{ width: 20, height: 20, display: 'inline-flex', color: '#26262b' }}><ArrowCircle /></span>;
}
