import React, { useState } from 'react';
import {
  Kanban,
  Calendar,
  BookOpen,
  Clock,
  Compass,
  ArrowRight,
  Menu,
  X,
  ShieldCheck,
  FileText,
  ExternalLink,
  Flame,
  Layers,
  Sparkles
} from 'lucide-react';
import type { NavTab } from './Sidebar';

interface WelcomePageProps {
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onContinueAsGuest: (tab?: NavTab) => void;
  onOpenAbout: () => void;
}

export const WelcomePage: React.FC<WelcomePageProps> = ({
  onOpenAuth,
  onContinueAsGuest,
  onOpenAbout
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<'privacy' | 'terms' | null>(null);

  const sidebarNavItems: {
    id: string;
    label: string;
    icon: React.ReactNode;
    color: string;
    badge?: string;
    onClick: () => void;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <Layers size={15} strokeWidth={2} />,
      color: 'var(--text-main)',
      onClick: () => {
        setIsMobileMenuOpen(false);
        onContinueAsGuest('habits');
      }
    },
    {
      id: 'tasks',
      label: 'Tasks',
      icon: <Kanban size={15} strokeWidth={2} />,
      color: 'var(--emerald)',
      badge: 'Kanban',
      onClick: () => {
        setIsMobileMenuOpen(false);
        onContinueAsGuest('kanban');
      }
    },
    {
      id: 'habits',
      label: 'Habits',
      icon: <Flame size={15} strokeWidth={2} />,
      color: 'var(--amber)',
      badge: 'Streaks',
      onClick: () => {
        setIsMobileMenuOpen(false);
        onContinueAsGuest('habits');
      }
    },
    {
      id: 'timetable',
      label: 'Timetable',
      icon: <Calendar size={15} strokeWidth={2} />,
      color: 'var(--sky)',
      badge: 'Schedule',
      onClick: () => {
        setIsMobileMenuOpen(false);
        onContinueAsGuest('timetable');
      }
    },
    {
      id: 'notes',
      label: 'Notes',
      icon: <BookOpen size={15} strokeWidth={2} />,
      color: 'var(--rose)',
      badge: 'Markdown',
      onClick: () => {
        setIsMobileMenuOpen(false);
        onContinueAsGuest('notes');
      }
    },
    {
      id: 'focus',
      label: 'Focus',
      icon: <Clock size={15} strokeWidth={2} />,
      color: 'var(--violet)',
      badge: 'Audio',
      onClick: () => {
        setIsMobileMenuOpen(false);
        onContinueAsGuest('focus');
      }
    },
    {
      id: 'about',
      label: 'About Cadence',
      icon: <Compass size={15} strokeWidth={2} />,
      color: 'var(--text-secondary)',
      onClick: () => {
        setIsMobileMenuOpen(false);
        onOpenAbout();
      }
    }
  ];

  const quickActionCards: {
    tab: NavTab;
    title: string;
    description: string;
    tag: string;
    icon: React.ReactNode;
    color: string;
  }[] = [
    {
      tab: 'habits',
      title: 'Daily Habits & Streaks',
      description: 'Track consistency and build unbreakable study streaks with zero cloud friction.',
      tag: 'Matrix & Flame',
      icon: <Flame size={18} strokeWidth={2} />,
      color: 'var(--amber)'
    },
    {
      tab: 'timetable',
      title: 'Timetable & Routines',
      description: 'Design daily schedule blocks, timebox lectures, and export .ics files.',
      tag: 'Timeblocking',
      icon: <Calendar size={18} strokeWidth={2} />,
      color: 'var(--sky)'
    },
    {
      tab: 'focus',
      title: 'Deep Work Focus Timer',
      description: 'Timed Pomodoro intervals with browser-synthesized brown and white noise.',
      tag: 'Procedural Audio',
      icon: <Clock size={18} strokeWidth={2} />,
      color: 'var(--violet)'
    },
    {
      tab: 'kanban',
      title: 'Tasks & Kanban Board',
      description: 'Organize priorities across backlog, in-progress, and complete with due dates.',
      tag: 'Local Storage',
      icon: <Kanban size={18} strokeWidth={2} />,
      color: 'var(--emerald)'
    }
  ];

  return (
    <div className="welcome-container" style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden', backgroundColor: 'var(--bg-app)' }}>
      {/* Mobile Drawer Overlay */}
      {isMobileMenuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setIsMobileMenuOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            zIndex: 999
          }}
        />
      )}

      {/* Persistent Left Sidebar */}
      <aside
        className={`desktop-sidebar ${isMobileMenuOpen ? 'mobile-open' : ''}`}
        style={{
          width: '240px',
          height: '100vh',
          backgroundColor: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-hairline)',
          display: 'flex',
          flexDirection: 'column',
          padding: '24px 16px',
          flexShrink: 0
        }}
      >
        {/* Brand Header */}
        <div style={{ padding: '0 8px 18px', borderBottom: '1px solid var(--border-hairline)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '3px',
                  backgroundColor: 'var(--emerald)'
                }}
              />
              <span
                style={{
                  fontSize: '15px',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  color: 'var(--text-pure)',
                  textTransform: 'uppercase'
                }}
              >
                Cadence
              </span>
            </div>

            {/* Mobile Close Button */}
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="welcome-sidebar-close"
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '4px'
              }}
              aria-label="Close Navigation"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Navigation Items (Meaningful application actions) */}
        <nav
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
            marginTop: '16px',
            flex: 1,
            overflowY: 'auto'
          }}
        >
          {sidebarNavItems.map(item => (
            <button
              key={item.id}
              onClick={item.onClick}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid transparent',
                backgroundColor: 'transparent',
                color: 'var(--text-main)',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'var(--transition-fast)',
                textAlign: 'left',
                width: '100%'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.04)';
                e.currentTarget.style.color = 'var(--text-pure)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = 'var(--text-main)';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ color: item.color, display: 'flex', alignItems: 'center' }}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </div>

              {item.badge && (
                <span
                  style={{
                    fontSize: '10px',
                    padding: '1px 6px',
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    color: 'var(--text-muted)',
                    letterSpacing: '0.02em'
                  }}
                  className="mono"
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Sidebar Footer Controls */}
        <div
          style={{
            paddingTop: '16px',
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          {/* GitHub Repository Link */}
          <a
            href="https://github.com/Nirvansingh/Cadence"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '7px 10px',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-muted)',
              fontSize: '11.5px',
              textDecoration: 'none',
              transition: 'var(--transition-fast)'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.04)';
              e.currentTarget.style.color = 'var(--text-pure)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                <path d="M9 18c-4.51 2-5-2-7-2" />
              </svg>
              <span>GitHub Repository</span>
            </div>
            <ExternalLink size={12} />
          </a>

          {/* Mode Pill */}
          <div
            style={{
              padding: '6px 10px',
              borderRadius: 'var(--radius-xs)',
              backgroundColor: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--border-hairline)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '10.5px',
              color: 'var(--text-muted)'
            }}
            className="mono"
          >
            <div style={{ width: '5px', height: '5px', borderRadius: '50%', backgroundColor: 'var(--emerald)' }} />
            <span>Local-First Workspace</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        style={{
          flex: 1,
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          position: 'relative',
          backgroundColor: 'var(--bg-app)'
        }}
      >
        {/* Top Header Bar */}
        <header
          style={{
            height: '60px',
            padding: '0 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--border-hairline)',
            flexShrink: 0
          }}
        >
          {/* Mobile Menu Toggle & Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="welcome-mobile-toggle"
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                width: '34px',
                height: '34px',
                borderRadius: 'var(--radius-xs)',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-hairline)',
                color: 'var(--text-pure)',
                cursor: 'pointer'
              }}
              aria-label="Open Navigation Menu"
            >
              <Menu size={17} />
            </button>

            <span
              style={{
                fontSize: '12px',
                color: 'var(--text-muted)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase'
              }}
              className="mono"
            >
              Cadence Workspace
            </span>
          </div>

          {/* Top-Right Authentication Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => onOpenAuth('signin')}
              style={{
                padding: '7px 16px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'transparent',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-pure)',
                fontSize: '12.5px',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'var(--transition-fast)'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.borderColor = 'var(--border-focus)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
              }}
            >
              Log in
            </button>

            <button
              onClick={() => onOpenAuth('signup')}
              style={{
                padding: '7px 18px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--emerald)',
                border: '1px solid var(--emerald)',
                color: '#000000',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'var(--transition-fast)',
                boxShadow: '0 2px 10px rgba(16, 185, 129, 0.25)'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.filter = 'brightness(1.08)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.filter = 'none';
                e.currentTarget.style.transform = 'none';
              }}
            >
              Sign up
            </button>
          </div>
        </header>

        {/* Central Welcome Area */}
        <main
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '40px 24px',
            maxWidth: '820px',
            width: '100%',
            margin: '0 auto',
            textAlign: 'center'
          }}
        >
          {/* Centered App Glyph */}
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid var(--emerald-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--emerald)',
              marginBottom: '20px'
            }}
          >
            <Sparkles size={22} />
          </div>

          {/* Welcoming Heading */}
          <h1
            style={{
              fontSize: 'clamp(28px, 4.5vw, 38px)',
              fontWeight: 700,
              color: 'var(--text-pure)',
              letterSpacing: '-0.025em',
              margin: '0 0 12px',
              lineHeight: 1.2
            }}
          >
            Where should we begin?
          </h1>

          {/* Short Descriptive Paragraph */}
          <p
            style={{
              fontSize: '14.5px',
              color: 'var(--text-secondary)',
              maxWidth: '560px',
              lineHeight: 1.6,
              margin: '0 auto 28px'
            }}
          >
            Cadence is a personal productivity workspace — tracking habits, structuring time, and organizing work with zero telemetry and local-first privacy.
          </p>

          {/* Quick-Start Suggestion Tiles (Interactive Module Launchers) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '12px',
              width: '100%',
              margin: '12px 0 28px',
              textAlign: 'left'
            }}
          >
            {quickActionCards.map(card => (
              <button
                key={card.tab}
                onClick={() => onContinueAsGuest(card.tab)}
                style={{
                  padding: '16px 18px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-hairline)',
                  cursor: 'pointer',
                  transition: 'var(--transition-standard)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  color: 'inherit',
                  textAlign: 'left'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-card-hover)';
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-card)';
                  e.currentTarget.style.borderColor = 'var(--border-hairline)';
                  e.currentTarget.style.transform = 'none';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: card.color }}>{card.icon}</span>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-pure)' }}>
                      {card.title}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: '10px',
                      padding: '2px 6px',
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: 'rgba(255, 255, 255, 0.04)',
                      color: 'var(--text-muted)'
                    }}
                    className="mono"
                  >
                    {card.tag}
                  </span>
                </div>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  {card.description}
                </p>
              </button>
            ))}
          </div>

          {/* Central Continue as Guest Action Button */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => onContinueAsGuest()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 28px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-pure)',
                fontSize: '13.5px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'var(--transition-fast)'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.09)';
                e.currentTarget.style.borderColor = 'var(--border-focus)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
                e.currentTarget.style.transform = 'none';
              }}
            >
              <span>Continue as Guest (Offline Mode)</span>
              <ArrowRight size={15} />
            </button>

            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
              No account required. All data remains stored locally on your device.
            </span>
          </div>
        </main>

        {/* Bottom Public Footer */}
        <footer
          style={{
            padding: '14px 28px',
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            fontSize: '11.5px',
            color: 'var(--text-muted)',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={() => setActiveModal('privacy')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: 0,
                fontSize: 'inherit',
                transition: 'var(--transition-fast)'
              }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-pure)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              Privacy Policy
            </button>

            <button
              onClick={() => setActiveModal('terms')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: 0,
                fontSize: 'inherit',
                transition: 'var(--transition-fast)'
              }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-pure)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              Terms of Service
            </button>

            <button
              onClick={onOpenAbout}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: 0,
                fontSize: 'inherit',
                transition: 'var(--transition-fast)'
              }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-pure)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              About Cadence
            </button>

            <a
              href="https://github.com/Nirvansingh/Cadence"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: 'var(--text-muted)',
                textDecoration: 'none',
                transition: 'var(--transition-fast)'
              }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-pure)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              Open Source (MIT)
            </a>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} className="mono">
            <span>Local-first architecture</span>
            <span>•</span>
            <span>100% on-device execution</span>
          </div>
        </footer>
      </div>

      {/* Privacy Policy Modal */}
      {activeModal === 'privacy' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 9999
          }}
          onClick={() => setActiveModal(null)}
        >
          <div
            style={{
              maxWidth: '560px',
              width: '100%',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '24px',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
              maxHeight: '85vh',
              overflowY: 'auto'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color="var(--emerald)" />
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-pure)', margin: 0 }}>
                  Cadence Privacy Architecture
                </h2>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p>
                <strong>1. Local-First by Default:</strong> Cadence executes 100% in your browser. All habits, tasks, timetable slots, and notes are saved directly to your device's local storage and IndexedDB.
              </p>
              <p>
                <strong>2. Zero Tracking & Telemetry:</strong> We do not load advertising scripts, analytics cookies, session recorders, or third-party behavioral pixels.
              </p>
              <p>
                <strong>3. Optional Encrypted Cloud Sync:</strong> If you choose to create an account, data is synced via Supabase with row-level security (RLS). Only your authenticated session can access your records.
              </p>
              <p>
                <strong>4. Account Data Isolation:</strong> Signing out wipes on-device cached records immediately to protect your privacy on shared computers.
              </p>
            </div>

            <button
              onClick={() => setActiveModal(null)}
              style={{
                marginTop: '20px',
                width: '100%',
                padding: '9px',
                borderRadius: 'var(--radius-xs)',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-hairline)',
                color: 'var(--text-pure)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Terms of Service Modal */}
      {activeModal === 'terms' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 9999
          }}
          onClick={() => setActiveModal(null)}
        >
          <div
            style={{
              maxWidth: '560px',
              width: '100%',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '24px',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
              maxHeight: '85vh',
              overflowY: 'auto'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={18} color="var(--sky)" />
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-pure)', margin: 0 }}>
                  Cadence Terms of Service
                </h2>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p>
                <strong>1. Open-Source MIT License:</strong> Cadence Community Edition is free software licensed under the MIT License. You have complete freedom to inspect, run, and modify the source code.
              </p>
              <p>
                <strong>2. User Content Ownership:</strong> You retain full intellectual property and ownership over all notes, schedules, tasks, and data created within the application.
              </p>
              <p>
                <strong>3. Service Availability:</strong> Cadence is provided "as is", without warranty of any kind. Local offline features will always remain functional even without an internet connection.
              </p>
            </div>

            <button
              onClick={() => setActiveModal(null)}
              style={{
                marginTop: '20px',
                width: '100%',
                padding: '9px',
                borderRadius: 'var(--radius-xs)',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-hairline)',
                color: 'var(--text-pure)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
