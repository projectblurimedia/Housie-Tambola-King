import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faBars,
  faBug,
  faChartPie,
  faClockRotateLeft,
  faDice,
  faFlag,
  faCrown,
  faGem,
  faReceipt,
  faTag,
  faTrophy,
  faRectangleAd,
  faRightFromBracket,
  faSliders,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { supabase } from '@/lib/supabase';
import { useAuth } from './Auth';
import { TopbarSlot, useTopbarSlotRef } from './Topbar';

interface NavItem {
  to: string;
  label: string;
  sub: string;
  icon: IconDefinition;
  gradient: string;
}

const SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [{ to: '/', label: 'Dashboard', sub: 'Players, rooms and games at a glance', icon: faChartPie, gradient: 'linear-gradient(135deg,#4c1d95,#7c3aed)' }],
  },
  {
    title: 'Game',
    items: [
      { to: '/players', label: 'Players', sub: 'Search, ban and manage players', icon: faUsers, gradient: 'linear-gradient(135deg,#db2777,#f472b6)' },
      { to: '/reports', label: 'Reports', sub: 'Chat and player reports — warn, mute or ban', icon: faFlag, gradient: 'linear-gradient(135deg,#b91c1c,#f87171)' },
      { to: '/rooms', label: 'Rooms', sub: 'Normal and series rooms', icon: faDice, gradient: 'linear-gradient(135deg,#ea580c,#f5b700)' },
    ],
  },
  {
    title: 'Store',
    items: [
      { to: '/payments', label: 'Payments', sub: 'Aurex bought with ₹ and every Aurex spend', icon: faReceipt, gradient: 'linear-gradient(135deg,#047857,#34d399)' },
      { to: '/store', label: 'Store', sub: 'Looks, packs, passes, times and prices', icon: faGem, gradient: 'linear-gradient(135deg,#b45309,#facc15)' },
      { to: '/offers', label: 'Offers', sub: 'Today\'s offer pop-up and Profile → Offers', icon: faTag, gradient: 'linear-gradient(135deg,#be123c,#fb7185)' },
      { to: '/challenges', label: 'Challenges', sub: 'Daily streak tasks and their rewards', icon: faTrophy, gradient: 'linear-gradient(135deg,#a16207,#fde047)' },
      { to: '/plans', label: 'Plans', sub: 'Premium membership', icon: faCrown, gradient: 'linear-gradient(135deg,#7c3aed,#f5b700)' },
      { to: '/ads', label: 'Ads', sub: 'AdMob, daily bonus and limits', icon: faRectangleAd, gradient: 'linear-gradient(135deg,#0f766e,#22d3ee)' },
    ],
  },
  {
    title: 'App setup',
    items: [
      { to: '/settings', label: 'Settings', sub: 'Home-screen notice and app version', icon: faSliders, gradient: 'linear-gradient(135deg,#0891b2,#7c3aed)' },
      { to: '/crashes', label: 'Crashes', sub: 'App errors sent from player phones', icon: faBug, gradient: 'linear-gradient(135deg,#dc2626,#f97316)' },
      { to: '/audit', label: 'Audit Log', sub: 'Every admin action, append-only', icon: faClockRotateLeft, gradient: 'linear-gradient(135deg,#334155,#64748b)' },
    ],
  },
];

const ALL = SECTIONS.flatMap((s) => s.items);
const MOBILE = '(max-width: 900px)';
const COLLAPSE_KEY = 'housie-admin-sidebar-collapsed';

function itemFor(pathname: string): NavItem {
  return ALL.filter((i) => i.to !== '/' && pathname.startsWith(i.to)).sort((a, b) => b.to.length - a.to.length)[0] ?? ALL[0];
}

/** The app's icon: purple tile, gold edge, shiny crown and the 7 · 31 · 65 balls. */
export function BrandMark({ size = 30 }: { size?: number }) {
  return <img src="/brand.svg" width={size} height={size} alt="" style={{ display: 'block' }} />;
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Every admin page, like the NearbyU admin: a frosted-glass sidebar beside the page. The ☰
 * button folds it to icons only and back on a wide screen (remembered); on a phone it opens a
 * drawer that closes on the dimmed backdrop, Esc, or choosing a page.
 */
export function Layout() {
  const { me } = useAuth();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const current = itemFor(location.pathname);

  useEffect(() => setDrawerOpen(false), [location.pathname]);

  // A soft light follows the cursor over panels (CSS reads --mx / --my).
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.('.panel') as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // The page behind an open drawer doesn't scroll.
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const toggle = () => {
    if (window.matchMedia(MOBILE).matches) {
      setDrawerOpen((o) => !o);
      return;
    }
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      } catch {
        // Private mode: just don't remember it.
      }
      return !c;
    });
  };

  const [slot, setSlot] = useTopbarSlotRef();
  return (
    <div className={`shell${drawerOpen ? ' nav-open' : ''}${collapsed ? ' collapsed' : ''}`}>
      <div className="sky" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <div className="scrim" onClick={() => setDrawerOpen(false)} aria-hidden />
      <aside className="sidebar" aria-label="Menu">
        <div className="sidebar-panel glass">
          <div className="sidebar-brand">
            <span className="brand-mark">
              <BrandMark size={44} />
            </span>
            <div className="brand-text">
              <div className="brand-name">Housie King</div>
              <div className="brand-sub">Admin control centre</div>
            </div>
          </div>
          <nav className="nav">
            {SECTIONS.map((section) => (
              <div key={section.title}>
                <div className="nav-section">{section.title}</div>
                {section.items.map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.to === '/'} title={item.label} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
                    <span className="nav-icon" style={{ background: item.gradient }}>
                      <FontAwesomeIcon icon={item.icon} />
                    </span>
                    <span className="nav-label">{item.label}</span>
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
          <div className="sidebar-footer">
            <span className="avatar">{(me?.displayName ?? 'A').slice(0, 1).toUpperCase()}</span>
            <div className="who">
              <strong>{me?.displayName ?? 'Admin'}</strong>
              <span>{me?.phone ? `+${me.phone.slice(0, 2)} ${me.phone.slice(2)}` : 'Administrator'}</span>
            </div>
            <button className="icon-btn" title="Sign out" onClick={() => supabase.auth.signOut()}>
              <FontAwesomeIcon icon={faRightFromBracket} />
            </button>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar glass">
          <button className="icon-btn" onClick={toggle} aria-label="Show or hide the menu" title="Show or hide the menu">
            <FontAwesomeIcon icon={faBars} />
          </button>
          <span className="nav-icon topbar-icon" style={{ background: current.gradient }}>
            <FontAwesomeIcon icon={current.icon} />
          </span>
          <div className="topbar-title">
            <h1>{current.label}</h1>
            <p>{current.sub}</p>
          </div>
          <div className="topbar-actions" ref={setSlot} />
        </header>
        <div className="content">
          <TopbarSlot value={slot}>
            <Outlet />
          </TopbarSlot>
        </div>
      </main>
    </div>
  );
}
