import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, ChevronLeft, ChevronRight, Lock, Mail,
  Menu, Music, Play, QrCode, Send, Share2, ShieldCheck, Sparkles, Star,
  Upload, X
} from 'lucide-react';
import {
  SAMPLE_BACK_COVER, SAMPLE_FRONT_COVER, SAMPLE_WEDDING_SHEETS,
  StudioLivePreviewModal
} from './eventfoldStudio';
import './fliporaLanding.css';

const HERO_FEATURES = [
  { icon: BookOpen, label: 'Drag to Turn Pages' },
  { icon: Sparkles, label: '3D Album View' },
  { icon: QrCode, label: 'QR Print Sharing' },
  { icon: Lock, label: 'Password Protected' }
];

const CRAFT_CARDS = [
  { icon: BookOpen, title: 'Tactile Corner-Fold Physics', desc: 'Smooth curved page bends with live hover curl and spine shadows.' },
  { icon: Lock, title: 'Private Client Access', desc: 'Secure optional password gate before the live album opens.' },
  { icon: Music, title: 'Custom Soundtracks', desc: 'Choose a studio melody or upload your own MP3 / WAV song.' },
  { icon: QrCode, title: 'Print-Ready QR Cards', desc: 'Share your album instantly with a scannable cover QR code.' }
];

const SHOWCASE_SLIDES = [
  { id: 'wed', title: 'Royal Wedding', sub: 'Golden-hour ceremony spread', src: '/assets/landing/occasion-wedding.jpg', pos: 'center 22%' },
  { id: 'trv', title: 'Amalfi Honeymoon', sub: 'Sunset travel memories', src: '/assets/landing/occasion-travel.jpg', pos: 'center 48%' },
  { id: 'fam', title: 'Family Portrait', sub: 'Warm meadow moments', src: '/assets/landing/occasion-family.jpg', pos: 'center 22%' },
  { id: 'grd', title: 'Milestone Day', sub: 'Sunset celebration album', src: '/assets/landing/occasion-graduation.jpg', pos: 'center 20%' },
  { id: 'stk', title: 'Classic Hardcover', sub: 'Foil-stamped keepsake', src: '/assets/landing/stacked-books-banner.jpg', pos: 'center center' },
  { id: 'kid', title: 'Evening Party', sub: 'Candlelight reception', src: '/assets/landing/occasion-birthday.jpg', pos: 'center 36%' }
];

const HOW_STEPS = [
  { num: '1', icon: Upload, title: 'Upload Photos', desc: 'Drop finished 2-page sheets or single portrait photos. Auto-compressed fast.' },
  { num: '2', icon: Music, title: 'Add Music & Lock', desc: 'Attach covers, upload an MP3 song, and set an optional client password.' },
  { num: '3', icon: Share2, title: 'Share Live Link', desc: 'Copy your link, send on WhatsApp, or print the QR code on the cover.' }
];

const REVIEWS = [
  {
    quote: 'Absolutely loved the 3D corner-fold effect! Opening the link on my phone with music playing felt just like holding our real wedding album.',
    name: 'Priya Mehta',
    role: 'Wedding Photographer',
    avatar: '/assets/landing/avatar-priya.jpg'
  },
  {
    quote: 'Simple to use, stunning results. Upload spreads once, lock with a client password, and send one clean live link — clients love it!',
    name: 'Daniel Brooks',
    role: 'Portrait Studio',
    avatar: '/assets/landing/avatar-daniel.jpg'
  },
  {
    quote: 'The smoothest way to share finished memories. On iPad the two-page spread fills the screen cleanly with zero cropped edges.',
    name: 'Emily Carter',
    role: 'Creative Director',
    avatar: '/assets/landing/avatar-emily.jpg'
  },
  {
    quote: 'My wedding clients literally gasped when they heard their song playing while flipping the cover. Best upgrade I made this season.',
    name: 'Rohan Malhotra',
    role: 'Candid Filmmaker',
    initials: 'RM'
  },
  {
    quote: 'Uploading 40 full 12×36 panoramic sheets took seconds with auto-compression, and the QR code prints cleanly right on our box.',
    name: 'Ananya Kulkarni',
    role: 'Event Studio Owner',
    initials: 'AK'
  },
  {
    quote: 'Zero app downloads for families! Relatives opened the password-protected link straight from WhatsApp on both Android and iPhone.',
    name: 'Nikhil Patel',
    role: 'Destination Photographer',
    initials: 'NP'
  }
];

const PLANS = [
  {
    id: 'single',
    tier: 'SINGLE ALBUM',
    name: 'One Link Pass',
    price: '₹99',
    oldPrice: '₹199',
    period: '/ album',
    savings: 'Pay once when you share an album',
    icon: Sparkles,
    features: [
      '1 Live-Link 3D Digital Album',
      'Background Music (MP3 / Presets)',
      'Optional Password Protection',
      'Print-Ready QR Code & Mobile Fit'
    ],
    cta: 'Get 1 Album Pass',
    popular: false
  },
  {
    id: 'monthly',
    tier: 'MONTHLY PLAN',
    name: 'Creator Monthly',
    price: '₹199',
    oldPrice: '₹499',
    period: '/ mo',
    savings: 'ONLY ~₹20 / ALBUM · SAVE 60%',
    icon: Star,
    features: [
      'Up to 3 Live Album Links / day',
      'Custom MP3 / WAV Soundtracks',
      'Client Password Lock on Every Link',
      'WhatsApp Share & Print-Ready QR'
    ],
    cta: 'Choose Monthly Plan',
    popular: true
  },
  {
    id: 'yearly',
    tier: 'YEARLY PLAN',
    name: 'Creator Yearly',
    price: '₹899',
    oldPrice: '₹3,999',
    period: '/ yr',
    savings: 'ONLY ~₹7 / ALBUM · SAVE 85%',
    icon: ShieldCheck,
    features: [
      'Everything in Monthly (All Year)',
      'Up to 3 Live Album Links / day',
      'Zero-Cut Phone, iPad & Desktop View',
      'Priority Support & Fast Hosting'
    ],
    cta: 'Choose Yearly Plan',
    popular: false
  }
];

const PARTICLES = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 9) % 96) + 2,
  top: ((i * 53 + 11) % 94) + 3,
  size: 3 + (i % 4) * 1.6,
  delay: -((i * 1.4) % 10),
  duration: 7 + (i % 5) * 2.2
}));

/* Original geometric celestial-aperture luxury ring */
function ApertureRing({ className }) {
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);
  const nodes = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg className={className} viewBox="0 0 600 600" fill="none" aria-hidden="true">
      <circle cx="300" cy="300" r="286" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1" strokeDasharray="3 9" />
      <circle cx="300" cy="300" r="248" stroke="currentColor" strokeOpacity="0.48" strokeWidth="1.2" />
      <circle cx="300" cy="300" r="218" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1" strokeDasharray="24 14" />
      <circle cx="300" cy="300" r="170" stroke="currentColor" strokeOpacity="0.36" strokeWidth="1" />
      <circle cx="300" cy="300" r="118" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="2 7" />
      <circle cx="300" cy="300" r="68" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
      {ticks.map((deg) => (
        <line
          key={deg}
          x1="300"
          y1={deg % 30 === 0 ? '44' : '50'}
          x2="300"
          y2="60"
          stroke="currentColor"
          strokeOpacity={deg % 30 === 0 ? '0.68' : '0.28'}
          strokeWidth={deg % 30 === 0 ? '1.6' : '0.9'}
          transform={`rotate(${deg} 300 300)`}
        />
      ))}
      {nodes.map((deg) => (
        <g key={`n-${deg}`} transform={`rotate(${deg} 300 300)`}>
          <path d="M300 130 L318 170 L300 198 L282 170 Z" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1" />
          <circle cx="300" cy="82" r="3" fill="currentColor" fillOpacity="0.58" />
        </g>
      ))}
    </svg>
  );
}

/* Sleek Gold Open-Book Brand Mark matching the dark luxury header & footer */
function FliporaMark({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16 7.5C12.5 5 7.5 4.8 4 6.4V24.5C7.5 23 12.5 23.2 16 25.8C19.5 23.2 24.5 23 28 24.5V6.4C24.5 4.8 19.5 5 16 7.5Z" stroke="url(#flpMarkG)" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M16 7.5V25.8" stroke="url(#flpMarkG)" strokeWidth="2" />
      <path d="M16 11C13 9.2 9.5 9.1 7 10.2" stroke="url(#flpMarkG)" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
      <defs>
        <linearGradient id="flpMarkG" x1="4" y1="5" x2="28" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f7dfa8" />
          <stop offset="1" stopColor="#d49e47" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/* Flowing champagne-gold silk wave divider SVG */
function GoldRibbon({ className = '' }) {
  return (
    <svg className={`fl2-ribbon ${className}`} viewBox="0 0 1440 160" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path d="M-40 120 C260 18, 520 156, 860 66 C1120 -2, 1300 96, 1480 42" stroke="url(#fl2Rib1)" strokeWidth="1.6" />
      <path d="M-40 138 C280 56, 560 168, 900 84 C1150 22, 1320 112, 1480 68" stroke="url(#fl2Rib2)" strokeWidth="1" opacity="0.55" />
      <defs>
        <linearGradient id="fl2Rib1" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e2b86d" stopOpacity="0" />
          <stop offset="0.3" stopColor="#f7dfa8" stopOpacity="0.45" />
          <stop offset="0.68" stopColor="#d4a24e" stopOpacity="0.35" />
          <stop offset="1" stopColor="#e2b86d" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="fl2Rib2" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e2b86d" stopOpacity="0" />
          <stop offset="0.5" stopColor="#f7dfa8" stopOpacity="0.3" />
          <stop offset="1" stopColor="#e2b86d" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/* Weight Swell letter-by-letter heading animation (from letter-cascade-variants.html) */
function WeightSwellTitle({ as: Tag = 'h2', lines, stagger = 0.045, immediate = false, className = '' }) {
  const fullText = lines
    .map((line) => line.map((seg) => seg.text).join(''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  let charIdx = 0;

  return (
    <Tag
      className={`fl2-ws ${className}`.trim()}
      aria-label={fullText}
      data-ws-immediate={immediate ? 'true' : undefined}
    >
      {lines.map((line, li) => (
        <span key={li} className="fl2-ws-line" aria-hidden="true">
          {line.map((seg, si) => {
            const parts = seg.text.split(/(\s+)/);
            const content = parts.map((part, pi) => {
              if (!part) return null;
              if (/^\s+$/.test(part)) return ' ';
              return (
                <span key={pi} className={`fl2-ws-wd${seg.italic ? ' fl2-ws-serif' : ''}`}>
                  {Array.from(part).map((ch, ci) => {
                    const delay = `${(charIdx * stagger).toFixed(3)}s`;
                    charIdx += 1;
                    return (
                      <span key={ci} className="fl2-ws-ch" style={{ '--d': delay }}>
                        {ch}
                      </span>
                    );
                  })}
                </span>
              );
            });
            return seg.italic ? <em key={si}>{content}</em> : <span key={si}>{content}</span>;
          })}
          {li < lines.length - 1 && <br />}
        </span>
      ))}
    </Tag>
  );
}

/* Weight/Flip title animation keeps headings kinetic; body subtitles render immediately as crisp static text */

export default function FliporaLanding({ user, onGoDashboard, onLogin, onRegister, onLogout }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [reviewOffset, setReviewOffset] = useState(0);
  const [demoOpen, setDemoOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const userMenuRef = useRef(null);
  const pageRef = useRef(null);
  const topBtnRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (y / max) * 100));
      if (topBtnRef.current) topBtnRef.current.style.setProperty('--sp', `${pct.toFixed(1)}%`);
      setShowTop(y > 360);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeSlide = SHOWCASE_SLIDES[slideIdx] || SHOWCASE_SLIDES[0];

  const sampleAlbum = useMemo(() => ({
    id: 'flipora-landing-demo',
    title: 'Signature Wedding Showcase',
    sizeStyle: '12x36',
    royalStyle: 'gold',
    cover: SAMPLE_FRONT_COVER,
    backCover: SAMPLE_BACK_COVER,
    photos: SAMPLE_WEDDING_SHEETS.map((s, i) => ({
      id: `demo-ph-${i}`,
      name: s.name,
      src: s.src,
      isSheet: true
    })),
    pages: SAMPLE_WEDDING_SHEETS.map((_, i) => ({
      id: `demo-pg-${i}`,
      layout: 'fullbleed',
      slots: [`demo-ph-${i}`],
      isPanoramicSheet: true
    })),
    musicLibrary: []
  }), []);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const onDoc = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [userMenuOpen]);

  useEffect(() => {
    if (!mobileMenu) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileMenu(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileMenu]);

  useEffect(() => {
    const el = pageRef.current;
    if (!el) return undefined;
    const onMove = (e) => {
      el.style.setProperty('--mx', `${e.clientX}px`);
      el.style.setProperty('--my', `${e.clientY}px`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.fl2-reveal'));
    if (!els.length || typeof IntersectionObserver === 'undefined') {
      els.forEach((n) => n.classList.add('is-visible'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    els.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const titles = Array.from(document.querySelectorAll('.fl2-ws'));
    if (!titles.length) return undefined;

    const immediate = titles.filter((t) => t.dataset.wsImmediate === 'true');
    const observed = titles.filter((t) => t.dataset.wsImmediate !== 'true');

    let raf1 = 0;
    let raf2 = 0;
    if (immediate.length) {
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          immediate.forEach((n) => n.classList.add('is-swelled'));
        });
      });
    }

    if (!observed.length || typeof IntersectionObserver === 'undefined') {
      observed.forEach((n) => n.classList.add('is-swelled'));
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-swelled');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -24px 0px' }
    );
    observed.forEach((n) => io.observe(n));

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      io.disconnect();
    };
  }, []);

  const primaryCta = () => {
    if (user) onGoDashboard?.();
    else onRegister?.('single');
  };

  const scrollTo = (id) => {
    setMobileMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submitContact = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;
    setSent(true);
    setForm({ name: '', email: '', message: '' });
  };

  const [reviewPerView, setReviewPerView] = useState(() => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth <= 640) return 1;
    if (window.innerWidth <= 1024) return 2;
    return 3;
  });
  const [reviewPaused, setReviewPaused] = useState(false);
  const reviewTouchX = useRef(null);

  useEffect(() => {
    const onResize = () => {
      const next = window.innerWidth <= 640 ? 1 : window.innerWidth <= 1024 ? 2 : 3;
      setReviewPerView(next);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const reviewMax = Math.max(0, REVIEWS.length - reviewPerView);
  const reviewIdx = Math.min(reviewOffset, reviewMax);

  useEffect(() => {
    if (reviewOffset > reviewMax) setReviewOffset(reviewMax);
  }, [reviewOffset, reviewMax]);

  useEffect(() => {
    if (reviewPaused || reviewMax <= 0) return undefined;
    const t = window.setInterval(() => {
      setReviewOffset((o) => (o >= reviewMax ? 0 : o + 1));
    }, 5200);
    return () => window.clearInterval(t);
  }, [reviewPaused, reviewMax]);

  const prevReview = () => setReviewOffset((o) => (o <= 0 ? reviewMax : o - 1));
  const nextReview = () => setReviewOffset((o) => (o >= reviewMax ? 0 : o + 1));

  const onReviewTouchStart = (e) => {
    setReviewPaused(true);
    reviewTouchX.current = e.touches?.[0]?.clientX ?? null;
  };
  const onReviewTouchEnd = (e) => {
    const startX = reviewTouchX.current;
    const endX = e.changedTouches?.[0]?.clientX ?? null;
    reviewTouchX.current = null;
    if (startX != null && endX != null) {
      const dx = endX - startX;
      if (dx <= -40) nextReview();
      else if (dx >= 40) prevReview();
    }
    window.setTimeout(() => setReviewPaused(false), 3000);
  };

  return (
    <div ref={pageRef} className="fl2-page">
      {/* Live Subtle Obsidian Ambient Layer */}
      {/* Clean Minimal Background — ONLY delicate rotating Left & Right rings */}
      <div className="fl2-ambient" aria-hidden="true">
        <div className="fl2-bg-grid" />
        <div className="fl2-cursor-glow" />
        <div className="fl2-orb o1" />
        <div className="fl2-orb o2" />
        <div className="fl2-orb o3" />

        {/* Slow counter-rotating geometric Champagne Gold rings */}
        <ApertureRing className="fl2-ring r-top-left" />
        <ApertureRing className="fl2-ring r-mid-right" />
        <ApertureRing className="fl2-ring r-low-left" />
        <ApertureRing className="fl2-ring r-bot-right" />

        {/* Breathing orbital sweep arcs */}
        <div className="fl2-orbit orb-a" />
        <div className="fl2-orbit orb-b" />

        <div className="fl2-particles">
          {PARTICLES.map((p) => (
            <span
              key={p.id}
              style={{
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`
              }}
            />
          ))}
        </div>
      </div>

      {/* HEADER */}
      <header className="fl2-nav-wrap">
        <div className="fl2-nav">
          <button type="button" className="fl2-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Flipora Home">
            <img src="/assets/brand/flipora-logo.png" alt="Flipora" className="fl2-brand-logo" />
          </button>

          <nav className="fl2-links" aria-label="Main navigation">
            <button type="button" onClick={() => scrollTo('how')}>How It Works</button>
            <button type="button" onClick={() => scrollTo('features')}>Features</button>
            <button type="button" onClick={() => scrollTo('showcase')}>Showcase</button>
            <button type="button" onClick={() => scrollTo('reviews')}>Reviews</button>
            <button type="button" onClick={() => scrollTo('pricing')}>Pricing</button>
            <button type="button" onClick={() => scrollTo('contact')}>Contact</button>
          </nav>

          <div className="fl2-nav-right">
            {user ? (
              <>
                <button type="button" className="fl2-btn-gold sm fl2-nav-albums" onClick={onGoDashboard}>
                  My Albums <ArrowRight size={13} />
                </button>
                <div className="efs-profile-wrap" ref={userMenuRef}>
                  <button
                    type="button"
                    className={`efs-avatar-btn ${userMenuOpen ? 'open' : ''}`}
                    onClick={() => setUserMenuOpen((v) => !v)}
                    aria-expanded={userMenuOpen}
                    aria-label="Account menu"
                  >
                    <span className="efs-avatar-circle">
                      {user?.avatar ? <img src={user.avatar} alt={user.name || 'Profile'} /> : (user?.name || 'C')[0].toUpperCase()}
                    </span>
                  </button>
                  {userMenuOpen && (
                    <div className="efs-profile-menu" role="menu">
                      <div className="efs-pm-head">
                        <span className="efs-avatar-circle lg">
                          {user?.avatar ? <img src={user.avatar} alt={user.name || 'Profile'} /> : (user?.name || 'C')[0].toUpperCase()}
                        </span>
                        <div className="efs-pm-meta">
                          <b>{user?.name || 'Creator'}</b>
                          <small>{user?.email || ''}</small>
                        </div>
                      </div>
                      <div className="efs-pm-sep" />
                      <button type="button" role="menuitem" onClick={() => { setUserMenuOpen(false); onGoDashboard?.(); }}>
                        <QrCode size={15} /> <span>Settings</span>
                      </button>
                      <div className="efs-pm-sep" />
                      <button type="button" role="menuitem" className="danger" onClick={() => { setUserMenuOpen(false); onLogout?.(); }}>
                        <X size={15} /> <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <button type="button" className="fl2-signin-link" onClick={onLogin}>Sign In</button>
                <button type="button" className="fl2-btn-gold sm" onClick={primaryCta}>
                  Create Album <ArrowRight size={13} />
                </button>
              </>
            )}
            <button
              type="button"
              className="fl2-burger"
              onClick={() => setMobileMenu((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={mobileMenu}
              aria-controls="fl2-mobile-drawer"
            >
              {mobileMenu ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* LEFT-SIDE RESPONSIVE DRAWER */}
      <div
        className={`fl2-drawer-backdrop ${mobileMenu ? 'open' : ''}`}
        onClick={() => setMobileMenu(false)}
        aria-hidden={!mobileMenu}
      />
      <aside
        id="fl2-mobile-drawer"
        className={`fl2-drawer ${mobileMenu ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        aria-hidden={!mobileMenu}
      >
        <div className="fl2-drawer-head">
          <button
            type="button"
            className="fl2-brand"
            onClick={() => { setMobileMenu(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            aria-label="Flipora Home"
          >
            <img src="/assets/brand/flipora-logo.png" alt="Flipora" className="fl2-brand-logo sm" />
          </button>
          <button
            type="button"
            className="fl2-drawer-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="fl2-drawer-nav" aria-label="Mobile navigation">
          <button type="button" onClick={() => scrollTo('how')}>How It Works <ArrowRight size={14} /></button>
          <button type="button" onClick={() => scrollTo('features')}>Features <ArrowRight size={14} /></button>
          <button type="button" onClick={() => scrollTo('showcase')}>Showcase <ArrowRight size={14} /></button>
          <button type="button" onClick={() => scrollTo('reviews')}>Reviews <ArrowRight size={14} /></button>
          <button type="button" onClick={() => scrollTo('pricing')}>Pricing <ArrowRight size={14} /></button>
          <button type="button" onClick={() => scrollTo('contact')}>Contact <ArrowRight size={14} /></button>
        </nav>

        <div className="fl2-drawer-foot">
          {user ? (
            <>
              <div className="fl2-drawer-user">
                <span className="efs-avatar-circle">
                  {user?.avatar ? <img src={user.avatar} alt={user.name || 'Profile'} /> : (user?.name || 'C')[0].toUpperCase()}
                </span>
                <div className="fl2-drawer-user-meta">
                  <b>{user?.name || 'Creator'}</b>
                  {user?.email && <small>{user.email}</small>}
                </div>
              </div>
              <button type="button" className="fl2-btn-gold full" onClick={() => { setMobileMenu(false); onGoDashboard?.(); }}>
                My Albums <ArrowRight size={14} />
              </button>
              <button type="button" className="fl2-btn-glass full fl2-drawer-signout" onClick={() => { setMobileMenu(false); onLogout?.(); }}>
                <X size={14} /> Sign Out
              </button>
            </>
          ) : (
            <>
              <button type="button" className="fl2-btn-glass full" onClick={() => { setMobileMenu(false); onLogin?.(); }}>
                Sign In
              </button>
            </>
          )}
        </div>
      </aside>

      {/* 1. SPLIT HERO (Left Copy + Right Dramatic 3D Fanning Open Album) */}
      <section className="fl2-hero">
        <div className="fl2-hero-inner">
          <div className="fl2-hero-copy">
            <span className="fl2-eyebrow-pill">
              <Sparkles size={11} /> LIVE-LINK 3D ALBUM SHARING
            </span>
            <WeightSwellTitle
              as="h1"
              immediate
              stagger={0.04}
              lines={[
                [{ text: 'Timeless Stories,' }],
                [{ text: 'Turned in ' }, { text: '3D Motion.', italic: true }]
              ]}
            />
            <p>
              Upload your ready album spreads, add a cover, background music, and an optional password — then share one smooth live link or QR code that opens like a real book on phone, iPad, and desktop.
            </p>
            <div className="fl2-hero-ctas">
              <button type="button" className="fl2-btn-gold lg" onClick={primaryCta}>
                {user ? 'Open My Albums' : 'Start Your Free Album'} <ArrowRight size={15} />
              </button>
              <button type="button" className="fl2-btn-glass lg" onClick={() => setDemoOpen(true)}>
                <Play size={13} fill="currentColor" /> Try Live 3D Demo
              </button>
            </div>
            <div className="fl2-hero-mini-icons" aria-hidden="true">
              <span><BookOpen size={13} /></span>
              <span><Music size={13} /></span>
              <span><Lock size={13} /></span>
              <span><QrCode size={13} /></span>
              <i />
            </div>
          </div>

          <div
            className="fl2-hero-visual"
            onClick={() => setDemoOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && setDemoOpen(true)}
            aria-label="Open interactive 3D album demo"
          >
            <div className="fl2-hero-spotlight" aria-hidden="true" />
            <img
              src="/assets/landing/hero-fanning-album.png"
              alt="Open 3D luxury wedding photo album with fanning pages"
              className="fl2-hero-art"
            />
          </div>
        </div>

        <button type="button" className="fl2-scroll-cue" onClick={() => scrollTo('features')}>
          <span className="fl2-mouse"><i /></span>
          <small>Scroll Down</small>
        </button>

        <GoldRibbon className="rib-hero" />
      </section>

      {/* 2. 4-COLUMN HORIZONTAL FEATURE STRIP */}
      <div className="fl2-strip-wrap">
        <div className="fl2-strip">
          {HERO_FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.label} className="fl2-strip-item">
                <span><Icon size={16} /></span>
                <b>{f.label}</b>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. SPLIT CRAFT SECTION ("Crafted to Feel Like a Real Print Album.") */}
      <section id="features" className="fl2-section fl2-reveal">
        <div className="fl2-craft-grid">
          <div className="fl2-craft-art" onClick={() => setDemoOpen(true)}>
            <div className="fl2-ca-glow" aria-hidden="true" />
            <img src="/assets/landing/occasion-family.jpg" alt="" className="fl2-ca-peek left" aria-hidden="true" />
            <img src="/assets/landing/occasion-travel.jpg" alt="" className="fl2-ca-peek right" aria-hidden="true" />
            <div className="fl2-ca-book">
              <img src="/assets/landing/occasion-wedding.jpg" alt="Open wedding print album" />
              <div className="fl2-ca-spine" aria-hidden="true" />
            </div>
          </div>

          <div className="fl2-craft-copy">
            <span className="fl2-kicker">INTERACTIVE LIVE-LINK VIEWER</span>
            <WeightSwellTitle
              stagger={0.038}
              lines={[
                [{ text: 'Crafted to Feel Like' }],
                [{ text: 'a Real ' }, { text: 'Print Album.', italic: true }]
              ]}
            />
            <p>
              With smooth corner-fold physics, background music, and private password protection — it’s not just a shared link, it’s a tactile keepsake on every screen.
            </p>
            <div className="fl2-craft-cards">
              {CRAFT_CARDS.map((c) => {
                const Icon = c.icon;
                return (
                  <article key={c.title} className="fl2-mini-card">
                    <span><Icon size={16} /></span>
                    <div>
                      <b>{c.title}</b>
                      <small>{c.desc}</small>
                    </div>
                  </article>
                );
              })}
            </div>
            <button type="button" className="fl2-btn-outline" onClick={() => setDemoOpen(true)}>
              Explore Features <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* 4. OUR SHOWCASE CAROUSEL ("Beautiful Albums for Every Occasion.") */}
      <section id="showcase" className="fl2-section fl2-reveal">
        <div className="fl2-showcase-grid">
          <div className="fl2-sc-copy">
            <span className="fl2-kicker">OUR SHOWCASE</span>
            <WeightSwellTitle
              stagger={0.04}
              lines={[
                [{ text: 'Beautiful Albums' }],
                [{ text: 'for Every ' }, { text: 'Occasion.', italic: true }]
              ]}
            />
            <p>
              From weddings and portraits to travel and family milestones — share any ready album as one crisp 3D live link.
            </p>
            <button type="button" className="fl2-btn-outline" onClick={() => setDemoOpen(true)}>
              Open Live Demo <ArrowRight size={14} />
            </button>
          </div>

          <div className="fl2-carousel">
            <div className="fl2-car-main">
              <button
                type="button"
                className="fl2-car-arrow prev"
                onClick={() => setSlideIdx((i) => (i - 1 + SHOWCASE_SLIDES.length) % SHOWCASE_SLIDES.length)}
                aria-label="Previous album"
              >
                <ChevronLeft size={18} />
              </button>

              <div className="fl2-car-frame" onClick={() => setDemoOpen(true)}>
                <img
                  src={activeSlide.src}
                  alt={activeSlide.title}
                  style={{ objectPosition: activeSlide.pos }}
                />
                <div className="fl2-car-caption">
                  <b>{activeSlide.title}</b>
                  <small>{activeSlide.sub}</small>
                </div>
              </div>

              <button
                type="button"
                className="fl2-car-arrow next"
                onClick={() => setSlideIdx((i) => (i + 1) % SHOWCASE_SLIDES.length)}
                aria-label="Next album"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="fl2-car-thumbs" onClick={(e) => e.stopPropagation()}>
              {SHOWCASE_SLIDES.map((sl, idx) => (
                <button
                  key={sl.id}
                  type="button"
                  className={idx === slideIdx ? 'active' : ''}
                  onClick={() => setSlideIdx(idx)}
                  aria-label={sl.title}
                >
                  <img src={sl.src} alt={sl.title} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS (Laptop Mockup + 3 Numbered Gold Steps) */}
      <section id="how" className="fl2-section fl2-reveal">
        <div className="fl2-sec-head">
          <span className="fl2-kicker">HOW IT WORKS</span>
          <WeightSwellTitle
            stagger={0.032}
            lines={[[{ text: 'Create Your 3D Album in 3 Simple Steps' }]]}
          />
        </div>

        <div className="fl2-how-grid">
          <div className="fl2-laptop">
            <div className="fl2-lap-screen" onClick={() => setDemoOpen(true)}>
              <img src="/assets/landing/occasion-wedding.jpg" alt="Flipora album on laptop" />
              <div className="fl2-lap-spine" aria-hidden="true" />
              <span className="fl2-lap-play"><Play size={14} fill="currentColor" /></span>
            </div>
            <div className="fl2-lap-base" aria-hidden="true" />
          </div>

          <div className="fl2-steps-row">
            <div className="fl2-steps-line" aria-hidden="true" />
            {HOW_STEPS.map((st) => {
              const Icon = st.icon;
              return (
                <div key={st.num} className="fl2-step-col">
                  <span className="fl2-step-badge">{st.num}</span>
                  <div className="fl2-step-icon"><Icon size={18} /></div>
                  <h3>{st.title}</h3>
                  <p>{st.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. REVIEWS ("Real Feedback. Real Happiness.") */}
      <section id="reviews" className="fl2-section fl2-reveal">
        <div className="fl2-sec-head">
          <span className="fl2-kicker">LOVED BY OUR CUSTOMERS</span>
          <WeightSwellTitle
            stagger={0.038}
            lines={[[{ text: 'Real Feedback. Real Happiness.' }]]}
          />
        </div>

        <div
          className="fl2-review-carousel"
          onMouseEnter={() => setReviewPaused(true)}
          onMouseLeave={() => setReviewPaused(false)}
        >
          <div className="fl2-review-shell">
            <button
              type="button"
              className="fl2-car-arrow fl2-rev-arrow side"
              onClick={prevReview}
              aria-label="Previous review"
            >
              <ChevronLeft size={18} />
            </button>

            <div
              className="fl2-review-viewport"
              onTouchStart={onReviewTouchStart}
              onTouchEnd={onReviewTouchEnd}
            >
              <div
                className="fl2-review-track"
                style={{
                  '--rv-per': reviewPerView,
                  transform: `translateX(calc(-${reviewIdx} * ((100% + 16px) / ${reviewPerView})))`
                }}
              >
                {REVIEWS.map((r) => (
                  <article key={r.name} className="fl2-review-card">
                    <div className="fl2-stars">
                      {Array.from({ length: 5 }).map((_, i) => <Star key={i} size={13} fill="currentColor" />)}
                    </div>
                    <p>“{r.quote}”</p>
                    <div className="fl2-reviewer">
                      {r.avatar ? (
                        <img src={r.avatar} alt={r.name} />
                      ) : (
                        <span className="fl2-rev-initials" aria-hidden="true">{r.initials}</span>
                      )}
                      <div>
                        <b>{r.name}</b>
                        <small>{r.role}</small>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="fl2-car-arrow fl2-rev-arrow side"
              onClick={nextReview}
              aria-label="Next review"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="fl2-review-controls">
            <button type="button" className="fl2-car-arrow fl2-rev-arrow mobile" onClick={prevReview} aria-label="Previous review">
              <ChevronLeft size={16} />
            </button>
            <div className="fl2-review-dots" role="tablist" aria-label="Review slides">
              {Array.from({ length: reviewMax + 1 }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === reviewIdx}
                  aria-label={`Show reviews slide ${idx + 1}`}
                  className={idx === reviewIdx ? 'active' : ''}
                  onClick={() => setReviewOffset(idx)}
                />
              ))}
            </div>
            <button type="button" className="fl2-car-arrow fl2-rev-arrow mobile" onClick={nextReview} aria-label="Next review">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* 7. PRICING (Exact INR ₹99 / ₹199 / ₹899 + Floating Side Polaroids) */}
      <section id="pricing" className="fl2-section fl2-pricing-sec fl2-reveal">
        <img src="/assets/landing/occasion-travel.jpg" alt="" className="fl2-pr-peek left" aria-hidden="true" />
        <img src="/assets/landing/occasion-family.jpg" alt="" className="fl2-pr-peek right" aria-hidden="true" />

        <div className="fl2-sec-head">
          <span className="fl2-kicker">SIMPLE PRICING</span>
          <WeightSwellTitle
            stagger={0.048}
            lines={[[{ text: 'Choose Your Plan' }]]}
          />
          <p>Start with a single live link, or save big with Monthly and Yearly plans.</p>
        </div>

        <div className="fl2-price-grid">
          {PLANS.map((p) => {
            const Icon = p.icon;
            return (
              <article key={p.id} className={`fl2-price-card ${p.popular ? 'is-popular' : ''}`}>
                {p.popular && <span className="fl2-pop-pill">Most Popular</span>}
                <div className="fl2-pc-head">
                  <span className="fl2-pc-ico"><Icon size={17} /></span>
                  <div>
                    <small>{p.tier}</small>
                    <h3>{p.name}</h3>
                  </div>
                </div>
                <div className="fl2-pc-price">
                  <strong>{p.price}</strong>
                  <s>{p.oldPrice}</s>
                  <span>{p.period}</span>
                </div>
                <p className={`fl2-pc-save ${p.popular ? 'gold' : ''}`}>{p.savings}</p>
                <ul>
                  {p.features.map((f) => (
                    <li key={f}><Check size={14} /> <span>{f}</span></li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={p.popular ? 'fl2-btn-gold full' : 'fl2-btn-outline full'}
                  onClick={() => (user ? onGoDashboard?.() : onRegister?.(p.id))}
                >
                  {p.cta}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* 8. REDESIGNED CONTACT SECTION */}
      <section id="contact" className="fl2-section fl2-reveal">
        <div className="fl2-ct2-shell">
          <div className="fl2-ct2-info">
            <span className="fl2-eyebrow-pill">
              <Mail size={11} /> GET IN TOUCH
            </span>
            <WeightSwellTitle
              stagger={0.048}
              lines={[
                [{ text: 'Questions?' }],
                [{ text: 'Let’s Talk.', italic: true }]
              ]}
            />
            <p>
              Need help setting up your live link, adding custom MP3 music, or locking your album with a client password? We’re happy to help.
            </p>

            <div className="fl2-ct2-points">
              <div className="fl2-ct2-pt">
                <span><Mail size={16} /></span>
                <div>
                  <b>hello@flipora.app</b>
                  <small>Direct support for creators &amp; studios</small>
                </div>
              </div>
              <div className="fl2-ct2-pt">
                <span><QrCode size={16} /></span>
                <div>
                  <b>Live-Link &amp; QR Setup</b>
                  <small>Works smoothly on phone, iPad &amp; desktop</small>
                </div>
              </div>
              <div className="fl2-ct2-pt">
                <span><ShieldCheck size={16} /></span>
                <div>
                  <b>Password-Protected Delivery</b>
                  <small>Keep private wedding &amp; family albums safe</small>
                </div>
              </div>
            </div>
          </div>

          <div className="fl2-ct2-form-card">
            {sent ? (
              <div className="fl2-ct-done">
                <span><Check size={22} /></span>
                <b>Message received!</b>
                <p>Thanks for reaching out — we’ll get back to you soon.</p>
                <button type="button" className="fl2-btn-outline" onClick={() => setSent(false)}>Send Another</button>
              </div>
            ) : (
              <form onSubmit={submitContact} className="fl2-ct2-form">
                <div className="fl2-ct2-row">
                  <label>
                    <span>YOUR NAME</span>
                    <input type="text" placeholder="Rohan Patel" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                  </label>
                  <label>
                    <span>EMAIL ADDRESS</span>
                    <input type="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                  </label>
                </div>
                <label>
                  <span>MESSAGE</span>
                  <textarea rows={4} placeholder="Tell us what you need help with..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
                </label>
                <button type="submit" className="fl2-btn-gold lg full">
                  <Send size={14} /> Send Message <ArrowRight size={14} />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 9. REDESIGNED LUXURY FOOTER WITH CTA BAND */}
      <footer className="fl2-ft2">
        <div className="fl2-ft2-wrap">
          <div className="fl2-ft2-cta">
            <div>
              <WeightSwellTitle
                as="h3"
                stagger={0.032}
                lines={[[{ text: 'Ready to share your next ' }, { text: '3D album?', italic: true }]]}
              />
              <p>Upload your spreads, add music &amp; password, and get one smooth live link in seconds.</p>
            </div>
            <div className="fl2-ft2-cta-btns">
              <button type="button" className="fl2-btn-glass" onClick={() => setDemoOpen(true)}>
                <Play size={12} fill="currentColor" /> Open Demo
              </button>
              <button type="button" className="fl2-btn-gold" onClick={primaryCta}>
                {user ? 'My Albums' : 'Create Live Link'} <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="fl2-ft2-grid">
            <div className="fl2-ft2-brand">
              <div className="fl2-brand">
                <img src="/assets/brand/flipora-logo.png" alt="Flipora" className="fl2-brand-logo lg" />
              </div>
              <p>One live link for every finished album — smooth 3D page flips, custom music, client password lock, and print-ready QR codes.</p>
              <a href="mailto:hello@flipora.app" className="fl2-ft2-mail">
                <Mail size={13} /> hello@flipora.app
              </a>
            </div>

            <div className="fl2-ft2-col">
              <h4>PRODUCT</h4>
              <button type="button" onClick={() => scrollTo('how')}>How It Works</button>
              <button type="button" onClick={() => scrollTo('features')}>Features</button>
              <button type="button" onClick={() => scrollTo('showcase')}>Showcase</button>
              <button type="button" onClick={() => scrollTo('pricing')}>Pricing</button>
            </div>

            <div className="fl2-ft2-col">
              <h4>SUPPORT</h4>
              <button type="button" onClick={() => setDemoOpen(true)}>Live 3D Demo</button>
              <button type="button" onClick={() => scrollTo('reviews')}>Reviews</button>
              <button type="button" onClick={() => scrollTo('contact')}>Contact</button>
              <button type="button" onClick={primaryCta}>{user ? 'My Collections' : 'Create Account'}</button>
            </div>

            <div className="fl2-ft2-col">
              <h4>CONNECT</h4>
              <div className="fl2-ft-social">
                <a href="#contact" onClick={(e) => { e.preventDefault(); scrollTo('contact'); }} aria-label="Email"><Mail size={14} /></a>
                <a href="#showcase" onClick={(e) => { e.preventDefault(); scrollTo('showcase'); }} aria-label="Share"><Share2 size={14} /></a>
                <a href="#showcase" onClick={(e) => { e.preventDefault(); setDemoOpen(true); }} aria-label="Preview"><Play size={13} fill="currentColor" /></a>
                <a href="#pricing" onClick={(e) => { e.preventDefault(); scrollTo('pricing'); }} aria-label="QR"><QrCode size={14} /></a>
              </div>
              <small className="fl2-ft2-note">Create. Relive. Share.</small>
            </div>
          </div>

          <div className="fl2-ft2-bottom">
            <span>© 2026 Flipora. All rights reserved.</span>
            <span>Phone · iPad · Desktop Ready</span>
          </div>
        </div>
      </footer>

      {/* Floating Bottom-to-Top Button with live Champagne Gold progress ring */}
      <button
        ref={topBtnRef}
        type="button"
        className={`fl2-to-top ${showTop && !mobileMenu && !demoOpen ? 'show' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll back to top"
        title="Back to top"
      >
        <span className="fl2-to-top-inner">
          <ArrowUp size={18} strokeWidth={2.4} />
        </span>
      </button>

      {/* Real Interactive Publuu Curved Corner-Fold 3D Demo Modal */}
      {demoOpen && (
        <StudioLivePreviewModal album={sampleAlbum} onClose={() => setDemoOpen(false)} />
      )}
    </div>
  );
}
