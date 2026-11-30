"use client";
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandMark, MenuOrb } from './art/Brand';

export default function SiteNav({ items, loggedIn, onLogout }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const orbRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    const focusables = () => Array.from(panel?.querySelectorAll('a,button') || []);
    focusables()[1]?.focus();
    const onKey = e => {
      if (e.key === 'Escape') { setOpen(false); return; }
      if (e.key !== 'Tab') return;
      const list = focusables();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
      orbRef.current?.focus();
    };
  }, [open]);

  return (
    <>
      <header className={`lp-nav${scrolled ? ' scrolled' : ''}`}>
        <Link href="/students-portal" className="lp-brand" aria-label="Darul Irfan Student Portal home">
          <BrandMark />
          <span className="lp-brand-text">
            <strong className="lp-display">DARUL IRFAN</strong>
            <span className="lp-brush">Student Portal</span>
          </span>
        </Link>
        <button
          ref={orbRef}
          type="button"
          className="lp-orb"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="lp-menu"
          onClick={() => setOpen(true)}
        >
          <MenuOrb />
        </button>
      </header>

      <div
        id="lp-menu"
        className={`lp-menu${open ? ' open' : ''}`}
        aria-hidden={!open}
        onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
      >
        <nav ref={panelRef} className="lp-menu-panel" aria-label="Student portal">
          <button type="button" className="lp-orb lp-menu-close" aria-label="Close menu" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
            <MenuOrb open />
          </button>
          {items.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              className="lp-menu-item lp-hand"
              style={{ '--i': i }}
              tabIndex={open ? 0 : -1}
              aria-current={pathname === item.href ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              <span>{item.label}</span>
            </Link>
          ))}
          {loggedIn && (
            <div className="lp-menu-foot">
              <button type="button" tabIndex={open ? 0 : -1} onClick={() => { setOpen(false); onLogout(); }}>Log out</button>
            </div>
          )}
        </nav>
      </div>
    </>
  );
}
