import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PageFlip } from 'page-flip';
import './eventfoldStudio.css';
import {
  ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight,
  Copy, Crown, Download, Eye, Globe, ImagePlus, Layers, Link2, Lock, LogOut,
  Music, Pause, Play, Plus, Search, Settings, Share2, Sparkles, Star, Trash2, Trophy,
  Upload, User, Volume2, VolumeX, X, Flame, Gem, Award, Sprout, GripVertical
} from 'lucide-react';

export const ROYAL_STYLES = [
  { id: 'gold', name: 'Champagne Gold', sub: 'Signature Luxury', color: '#e2b86d', glow: 'rgba(226,184,109,0.34)', accent: '#f7dfa8' },
  { id: 'emerald', name: 'Royal Emerald', sub: 'Deep Forest', color: '#10b981', glow: 'rgba(16,185,129,0.32)', accent: '#6ee7b7' },
  { id: 'teal', name: 'Electric Teal', sub: 'Modern Studio', color: '#14b8a6', glow: 'rgba(20,184,166,0.32)', accent: '#5eead4' },
  { id: 'maroon', name: 'Velvet Rose', sub: 'Warm Editorial', color: '#be123c', glow: 'rgba(190,18,60,0.34)', accent: '#fda4af' }
];

export const SHEET_SIZES = [
  { id: '12x36', label: '12 × 36 inch', desc: 'Panoramic 2-Page Spread', ratio: '3/1', leafRatio: '3/2', mode: 'spread', spreadAspect: 3, pageAspect: 1.5, icon: '📐', isDefault: true },
  { id: '12x12', label: '12 × 12 inch', desc: 'Square 2-Page Spread', ratio: '2/1', leafRatio: '1/1', mode: 'spread', spreadAspect: 2, pageAspect: 1, icon: '⬛' },
  { id: '10x10', label: '10 × 10 inch', desc: 'Square Single Page', ratio: '1/1', leafRatio: '1/1', mode: 'single', spreadAspect: 2, pageAspect: 1, icon: '▪' },
  { id: '12x18', label: '12 × 18 inch', desc: 'Portrait 2-Page Spread', ratio: '4/3', leafRatio: '2/3', mode: 'spread', spreadAspect: 4 / 3, pageAspect: 2 / 3, icon: '📜' },
  { id: '8x12', label: '8 × 12 inch', desc: 'Portrait Single Photo', ratio: '2/3', leafRatio: '2/3', mode: 'single', spreadAspect: 4 / 3, pageAspect: 2 / 3, icon: '🖼' },
  { id: 'vertical', label: '9 : 16 Vertical', desc: 'Vertical Single Photo', ratio: '9/16', leafRatio: '9/16', mode: 'single', spreadAspect: 9 / 8, pageAspect: 9 / 16, icon: '📱' },
  { id: '16x9', label: '16 : 9 HD', desc: 'Landscape Spread', ratio: '16/9', leafRatio: '8/9', mode: 'spread', spreadAspect: 16 / 9, pageAspect: 8 / 9, icon: '🎬' }
];

const measureImage = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({
      naturalWidth: img.naturalWidth || 1,
      naturalHeight: img.naturalHeight || 1,
      ratio: (img.naturalWidth || 1) / (img.naturalHeight || 1)
    });
    img.onerror = () => resolve({ naturalWidth: 1, naturalHeight: 1, ratio: 1 });
    img.src = src;
  });

const detectIsSheet = (imgRatio, sizeObj) => {
  // Always split true wide 2-page panoramic sheets (>= 1.55 ratio)
  if (imgRatio >= 1.55) return true;
  // Single/Vertical/Portrait album modes keep single photos intact
  if (sizeObj?.mode === 'single') return false;
  // For Portrait Spread (12×18 -> 4:3) or Square Spread (12×12 -> 2:1), landscape >= 1.2 is a 2-page sheet
  if (sizeObj?.id === '12x18') return imgRatio >= 1.2;
  if (sizeObj?.id === '12x36') return imgRatio >= 1.35;
  return imgRatio >= 1.25;
};

export const SAMPLE_WEDDING_SHEETS = [
  { name: '01-Royal-Ceremony.jpg', src: '/assets/landing/occasion-wedding.jpg' },
  { name: '02-Amalfi-Honeymoon.jpg', src: '/assets/landing/occasion-travel.jpg' },
  { name: '03-Family-Portrait.jpg', src: '/assets/landing/occasion-family.jpg' },
  { name: '04-Evening-Reception.jpg', src: '/assets/landing/occasion-birthday.jpg' },
  { name: '05-Golden-Moments.jpg', src: '/assets/landing/editorial-hero-album.jpg' },
  { name: '06-Celebration-Story.jpg', src: '/assets/landing/occasion-graduation.jpg' }
];

export const SAMPLE_FRONT_COVER = '/assets/landing/stacked-books-banner.jpg';
export const SAMPLE_BACK_COVER = '/assets/landing/hero-photobook-scene.jpg';

const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const estimateDataUrlBytes = (dataUrl = '') => {
  const comma = dataUrl.indexOf(',');
  if (comma === -1) return 0;
  return Math.round(((dataUrl.length - comma - 1) * 3) / 4);
};

// Smart adaptive WebP/JPEG image compressor: caps BOTH width & height, keeps crisp quality, never inflates size
const compressImageFile = (file, maxWidth = 1600, quality = 0.78, maxHeight = 1600) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const dataUrl = reader.result;
      const originalBytes = file?.size || estimateDataUrlBytes(dataUrl);
      if (!file?.type?.startsWith('image/') && !/\.(jpe?g|png|webp|avif|bmp)$/i.test(file?.name || '')) {
        resolve({ src: dataUrl, originalBytes, compressedBytes: originalBytes, savedPct: 0 });
        return;
      }
      if (originalBytes < 150 * 1024) {
        resolve({ src: dataUrl, originalBytes, compressedBytes: originalBytes, savedPct: 0 });
        return;
      }
      const img = new Image();
      img.onerror = () => resolve({ src: dataUrl, originalBytes, compressedBytes: originalBytes, savedPct: 0 });
      img.onload = () => {
        const wScale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
        const hScale = img.naturalHeight > maxHeight ? maxHeight / img.naturalHeight : 1;
        const sc = Math.min(1, wScale, hScale);
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * sc));
        c.height = Math.max(1, Math.round(img.naturalHeight * sc));
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, c.width, c.height);

        // High-detail WebP keeps faces & textures razor-sharp while still shrinking multi-MB originals
        const webpQ = Math.min(0.92, Math.max(0.82, quality));
        const jpegQ = Math.min(0.94, Math.max(0.86, quality + 0.03));
        let out = c.toDataURL('image/webp', webpQ);
        if (!out.startsWith('data:image/webp')) {
          out = c.toDataURL('image/jpeg', jpegQ);
        }
        const compressedBytes = estimateDataUrlBytes(out);
        if (compressedBytes >= originalBytes && sc === 1) {
          resolve({ src: dataUrl, originalBytes, compressedBytes: originalBytes, savedPct: 0 });
          return;
        }
        const savedPct = Math.max(0, Math.round(((originalBytes - compressedBytes) / originalBytes) * 100));
        resolve({ src: out, originalBytes, compressedBytes, savedPct });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });

const isAudioFile = (file) => {
  if (!file) return false;
  if (file.type && (file.type.startsWith('audio/') || file.type === 'video/mp4')) return true;
  return /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|webm|mpeg)$/i.test(file.name || '');
};

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const formatMb = (bytes) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

const readAudioFile = (file) =>
  new Promise((resolve, reject) => {
    if (!isAudioFile(file)) {
      reject(new Error('Please select an audio file (MP3, WAV, M4A, AAC, OGG).'));
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      reject(new Error(`File is ${formatMb(file.size)}. Please choose a song under 20 MB.`));
      return;
    }
    const r = new FileReader();
    r.onerror = () => reject(new Error('Could not read this audio file. Try another MP3/WAV file.'));
    r.onload = () => {
      if (typeof r.result === 'string' && r.result.startsWith('data:')) resolve(r.result);
      else reject(new Error('Unsupported audio format.'));
    };
    r.readAsDataURL(file);
  });

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/* ==========================================================================
   1. DARK OBSIDIAN EVENTFOLD-STYLE DASHBOARD ("My Collections")
   ========================================================================== */
export function EventFoldDashboard({
  albums, activePlan, user, presetTracks = [], savedTracks = [],
  onSaveCustomTrack, onDeleteCustomTrack,
  onOpenStudioPreview, onEditAlbum, onUpdateMusic, onUpdateSecurity, onEnsureShareLink, onDelete, onStartCreate, onTrySample,
  onUpgrade, onSettings, onGoHome, onLogout
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [publicProfile, setPublicProfile] = useState(() => {
    try { return localStorage.getItem(`flipora_public_profile:${user?.id || 'default'}`) === 'true'; } catch { return false; }
  });
  const togglePublicProfile = () => {
    setPublicProfile((prev) => {
      const next = !prev;
      try { localStorage.setItem(`flipora_public_profile:${user?.id || 'default'}`, String(next)); } catch {}
      return next;
    });
  };
  const [copiedId, setCopiedId] = useState('');
  const [musicAlbumId, setMusicAlbumId] = useState('');
  const [shareAlbumId, setShareAlbumId] = useState('');
  const [pwDraft, setPwDraft] = useState('');
  const [shareBusy, setShareBusy] = useState(false);
  const [previewTrackId, setPreviewTrackId] = useState('');
  const [musicStatus, setMusicStatus] = useState({ type: '', text: '' });
  const [musicUploading, setMusicUploading] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const modalAudioRef = useRef(null);
  const modalMusicInputRef = useRef(null);

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    const onDocClick = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) setProfileMenuOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setProfileMenuOpen(false); };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [profileMenuOpen]);

  const musicAlbum = albums.find((a) => a.id === musicAlbumId) || null;
  const shareAlbum = albums.find((a) => a.id === shareAlbumId) || null;

  const openShareModal = (album) => {
    setShareAlbumId(album.id);
    setPwDraft(album.clientPassword || '');
  };
  const handleEnsureAndCopy = async (album) => {
    setShareBusy(true);
    try {
      const slug = album.shareSlug || await onEnsureShareLink?.(album.id);
      if (slug) {
        await copyLink(`${location.origin}/share/${slug}`, album.id);
      }
    } finally {
      setShareBusy(false);
    }
  };
  const handleSavePassword = async (e) => {
    e?.preventDefault();
    if (!shareAlbum) return;
    setShareBusy(true);
    try {
      await onUpdateSecurity?.(shareAlbum.id, pwDraft.trim());
    } finally {
      setShareBusy(false);
    }
  };
  const stopModalAudio = () => {
    try { modalAudioRef.current?.pause(); } catch { /* noop */ }
    setPreviewTrackId('');
  };
  const toggleModalTrack = (track) => {
    const el = modalAudioRef.current;
    if (!el || !track?.src) return;
    if (previewTrackId === track.id) { stopModalAudio(); return; }
    el.src = track.src;
    el.play().then(() => setPreviewTrackId(track.id)).catch(() => {});
  };
  const modalCustomTracks = useMemo(() => {
    const presetIds = new Set(presetTracks.map((p) => p.id));
    const seen = new Set();
    const list = [];
    const push = (t) => {
      if (!t || !t.id || !t.src || presetIds.has(t.id) || seen.has(t.id)) return;
      seen.add(t.id);
      list.push(t);
    };
    (musicAlbum?.musicLibrary || []).forEach(push);
    (savedTracks || []).forEach(push);
    return list;
  }, [musicAlbum, savedTracks, presetTracks]);

  const handleCustomMusicUpload = async (file, albumId) => {
    if (!file) return;
    setMusicUploading(true);
    setMusicStatus({ type: 'info', text: `Loading ${file.name}...` });
    try {
      const src = await readAudioFile(file);
      const track = { id: `custom-${makeId()}`, name: file.name, tag: `Custom Audio · ${formatMb(file.size)}`, src, isCustom: true };
      await onSaveCustomTrack?.(track);
      await onUpdateMusic?.(albumId, track);
      stopModalAudio();
      setMusicStatus({ type: 'ok', text: `Saved: ${file.name} (${formatMb(file.size)})` });
    } catch (err) {
      setMusicStatus({ type: 'err', text: err?.message || 'Upload failed.' });
    } finally {
      setMusicUploading(false);
    }
  };
  useEffect(() => () => stopModalAudio(), []);

  const firstName = (user?.name || 'Creator').split(/\s+/)[0];
  const handle = String(user?.name || 'studio').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'studio';
  const count = albums.length;

  const achievements = [
    { id: 'steps', label: 'FIRST STEPS', sub: 'Unlocked', icon: <Sprout size={18} />, unlocked: true },
    { id: 'first', label: 'FIRST ALBUM', sub: count >= 1 ? 'Unlocked' : '1 more to unlock', icon: <Trophy size={18} />, unlocked: count >= 1 },
    { id: 'rising', label: 'RISING CREATOR', sub: count >= 3 ? 'Unlocked' : `${3 - count} more to unlock`, icon: <Star size={18} />, unlocked: count >= 3 },
    { id: 'fire', label: 'ON FIRE', sub: count >= 5 ? 'Unlocked' : `${5 - count} more to unlock`, icon: <Flame size={18} />, unlocked: count >= 5 },
    { id: 'legend', label: 'STUDIO LEGEND', sub: count >= 10 ? 'Unlocked' : `${10 - count} more to unlock`, icon: <Crown size={18} />, unlocked: count >= 10 },
    { id: 'diamond', label: 'DIAMOND TIER', sub: count >= 20 ? 'Unlocked' : `${20 - count} more to unlock`, icon: <Gem size={18} />, unlocked: count >= 20 }
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return albums.filter((a) => {
      if (filter === 'PUBLISHED' && !a.shareSlug) return false;
      if (filter === 'WEDDING' && !String(a.eventType || '').toLowerCase().includes('wed')) return false;
      if (!q) return true;
      return `${a.title || ''} ${a.eventType || ''} ${a.sizeStyle || ''}`.toLowerCase().includes(q);
    });
  }, [albums, filter, search]);

  const copyLink = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      window.prompt('Copy link:', text);
    }
  };

  return (
    <div className="efs-shell">
      {/* Slim Dark Studio Topbar */}
      <header className="efs-topbar">
        <div className="efs-top-left">
          <button className="efs-brand" onClick={onGoHome} title="Back to Home" aria-label="Flipora Home">
            <img src="/assets/brand/flipora-logo.png" alt="Flipora" className="efs-brand-logo" />
          </button>
          <span className="efs-cloud-pill"><i /> CLOUD</span>
        </div>

        <div className="efs-mode-switch">
          <button className="active"><Layers size={13} /> 3D Digital Albums</button>
          <button onClick={onStartCreate}><ImagePlus size={13} /> Upload Sheets <em className="efs-new-tag">PRO</em></button>
        </div>

        <div className="efs-top-right">
          <button className="efs-btn-purple" onClick={onStartCreate}><Plus size={15} /> New Album</button>

          {/* Profile Photo Avatar Dropdown */}
          <div className="efs-profile-wrap" ref={profileMenuRef}>
            <button
              type="button"
              className={`efs-avatar-btn ${profileMenuOpen ? 'open' : ''}`}
              onClick={() => setProfileMenuOpen((v) => !v)}
              aria-expanded={profileMenuOpen}
              aria-label="Account menu"
            >
              <span className="efs-avatar-circle">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name || 'Profile'} />
                ) : (
                  (user?.name || 'C')[0].toUpperCase()
                )}
              </span>
              <ChevronDown size={13} className="efs-avatar-chev" />
            </button>

            {profileMenuOpen && (
              <div className="efs-profile-menu" role="menu">
                <div className="efs-pm-head">
                  <span className="efs-avatar-circle lg">
                    {user?.avatar ? (
                      <img src={user.avatar} alt={user.name || 'Profile'} />
                    ) : (
                      (user?.name || 'C')[0].toUpperCase()
                    )}
                  </span>
                  <div className="efs-pm-meta">
                    <b>{user?.name || 'Creator'}</b>
                    <small>{user?.email || ''}</small>
                  </div>
                </div>
                <div className="efs-pm-sep" />
                <button type="button" role="menuitem" onClick={() => { setProfileMenuOpen(false); onSettings?.('settings'); }}>
                  <Settings size={15} /> <span>Settings</span>
                </button>
                <div className="efs-pm-sep" />
                <button type="button" role="menuitem" className="danger" onClick={() => { setProfileMenuOpen(false); onLogout?.(); }}>
                  <LogOut size={15} /> <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="efs-main">
        {/* Welcome Row */}
        <div className="efs-welcome-row">
          <h1>Welcome back, <span>{firstName}</span></h1>
          <div className="efs-quick-pills">
            <button className="efs-pill-credit" onClick={onUpgrade}>
              <Crown size={13} /> {activePlan?.name || 'Trial'} · Upgrade
            </button>
            <button className="efs-pill-gold" onClick={onTrySample}>
              <Sparkles size={13} /> Try Sample Wedding
            </button>
            <button className="efs-pill-ghost" onClick={onSettings}>Support</button>
          </div>
        </div>

        {/* My Collections + Public Profile Bar */}
        <div className="efs-collections-row">
          <div>
            <h2>My Collections</h2>
            <p>Manage and share your 3D cinematic digital albums.</p>
          </div>

          <div className="efs-public-bar">
            <Globe size={16} className={publicProfile ? 'is-on' : ''} />
            <div className="efs-pub-meta">
              <small>PUBLIC PROFILE · {publicProfile ? 'LIVE' : 'OFF (PRIVATE)'}</small>
              <b>/studio/{handle}</b>
            </div>
            <button
              type="button"
              className={`efs-toggle-pill ${publicProfile ? 'is-on' : ''}`}
              onClick={togglePublicProfile}
            >
              {publicProfile ? 'LIVE ON' : 'PRIVATE OFF'} <i />
            </button>
            <button
              type="button"
              className="efs-pub-btn"
              onClick={() => copyLink(`${location.origin}/studio/${handle}`, 'profile')}
            >
              <Copy size={13} /> {copiedId === 'profile' ? 'Copied' : 'Copy Link'}
            </button>
          </div>
        </div>

        {/* Filter + Search Bar */}
        <div className="efs-filter-bar">
          <div className="efs-filter-pills">
            {['ALL', 'WEDDING', 'PUBLISHED'].map((f) => (
              <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>
          <label className="efs-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="SEARCH GALLERIES..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && <button type="button" onClick={() => setSearch('')}><X size={12} /></button>}
          </label>
        </div>

        {/* Achievements Strip */}
        <section className="efs-ach-section">
          <div className="efs-ach-label"><Trophy size={13} /> YOUR ACHIEVEMENTS</div>
          <div className="efs-ach-grid">
            {achievements.map((a) => (
              <div key={a.id} className={`efs-ach-card ${a.unlocked ? 'is-unlocked' : ''}`}>
                {a.unlocked && <span className="efs-ach-check"><Check size={10} /></span>}
                <div className="efs-ach-icon">{a.icon}</div>
                <b>{a.label}</b>
                <small>{a.sub}</small>
              </div>
            ))}
          </div>
        </section>

        {/* Empty State or Dark Studio Album Cards */}
        {filtered.length === 0 ? (
          <section className="efs-empty-hero">
            <div className="efs-empty-orb"><Sparkles size={26} /></div>
            <h3>{search ? `No galleries match "${search}"` : 'Create Your First 3D Album'}</h3>
            <p>
              Upload your Front Cover, Back Cover, and panoramic 12×36&quot; spreads — or test-drive our pre-loaded Sample Wedding Album locally right now.
            </p>
            <div className="efs-empty-actions">
              <button className="efs-btn-purple lg" onClick={onStartCreate}><Plus size={16} /> Create First Album</button>
              <button className="efs-btn-outline lg" onClick={onTrySample}><Sparkles size={15} /> Try Sample Wedding</button>
            </div>
          </section>
        ) : (
          <section className="efs-album-grid">
            {filtered.map((a) => {
              const style = ROYAL_STYLES.find((r) => r.id === a.royalStyle) || ROYAL_STYLES[0];
              const coverSrc = a.cover || a.photos?.[0]?.src || SAMPLE_FRONT_COVER;
              const pageCount = a.pages?.length || 0;
              const isLive = Boolean(a.shareSlug);
              return (
                <article key={a.id} className="efs-album-card" style={{ '--efs-accent': style.color }}>
                  <div
                    className="efs-ac-media"
                    onClick={() => onOpenStudioPreview(a.id)}
                  >
                    <img
                      src={coverSrc}
                      alt={a.title}
                      className="efs-ac-fg"
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        if (img.naturalWidth && img.naturalHeight) {
                          const raw = img.naturalWidth / img.naturalHeight;
                          const clamped = Math.max(0.66, Math.min(1.85, raw));
                          if (img.parentElement) img.parentElement.style.aspectRatio = clamped.toFixed(3);
                        }
                      }}
                    />
                    <div className="efs-ac-badges">
                      <span className="efs-ac-size">{a.sizeStyle || '12×36'}</span>
                      <span className={`efs-ac-status ${isLive ? 'live' : ''}`}>{isLive ? '● LIVE' : 'DRAFT'}</span>
                    </div>
                    <div className="efs-ac-hover">
                      <span><Play size={14} fill="currentColor" /> Open 3D Preview</span>
                    </div>
                  </div>
                  <div className="efs-ac-body">
                    <div
                      className="efs-ac-info-click"
                      onClick={() => onEditAlbum?.(a.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEditAlbum?.(a.id); } }}
                      title="Click to manage or delete uploaded photos"
                    >
                      <div className="efs-ac-head">
                        <div>
                          <small style={{ color: style.accent }}>{style.name}</small>
                          <h3>{a.title || 'Untitled Album'}</h3>
                        </div>
                        {a.clientPassword && <span className="efs-lock-tag" title="Password Protected"><Lock size={12} /></span>}
                      </div>
                      <div className="efs-ac-meta">
                        <span>{pageCount} spread{pageCount === 1 ? '' : 's'}</span>
                        {a.backCover && <span>• Back cover ✓</span>}
                        {a.musicId && <span className="efs-ac-music-tag"><Music size={10} /> Music</span>}
                        {a.productionDate && <span>• {a.productionDate}</span>}
                      </div>
                    </div>
                    <div className="efs-ac-actions">
                      <button className="primary" onClick={() => onOpenStudioPreview(a.id)}><Eye size={13} /> 3D Preview</button>
                      <button
                        title="Manage / Add / Delete Uploaded Photos"
                        onClick={() => onEditAlbum?.(a.id)}
                      >
                        <ImagePlus size={13} />
                      </button>
                      <button
                        title={a.musicId ? 'Change Background Music' : 'Add Background Music'}
                        onClick={() => { stopModalAudio(); setMusicStatus({ type: '', text: '' }); setMusicAlbumId(a.id); }}
                      >
                        <Music size={13} />
                      </button>
                      <button
                        title={isLive ? 'Share Link & Password' : 'Publish Live Link & Set Password'}
                        onClick={() => openShareModal(a)}
                      >
                        {copiedId === a.id ? <Check size={13} /> : a.clientPassword ? <Lock size={13} /> : <Link2 size={13} />}
                      </button>
                      <button
                        className="danger"
                        title="Delete Album"
                        onClick={() => { if (window.confirm(`Delete "${a.title}"?`)) onDelete(a.id); }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Dark Obsidian Background Music Picker Modal */}
      {musicAlbum && (
        <div className="efs-modal-backdrop" onClick={() => { stopModalAudio(); setMusicAlbumId(''); }}>
          <audio ref={modalAudioRef} loop onEnded={() => setPreviewTrackId('')} />
          <div className="efs-music-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="efs-mm-head">
              <div>
                <small>BACKGROUND MUSIC</small>
                <h3>{musicAlbum.title || 'Album Soundtrack'}</h3>
              </div>
              <button type="button" onClick={() => { stopModalAudio(); setMusicAlbumId(''); }} aria-label="Close"><X size={18} /></button>
            </div>

            <input
              ref={modalMusicInputRef}
              type="file"
              accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,audio/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleCustomMusicUpload(f, musicAlbum.id);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              className="efs-mm-upload"
              disabled={musicUploading}
              onClick={() => modalMusicInputRef.current?.click()}
            >
              <Upload size={18} />
              <div>
                <b>{musicUploading ? 'Uploading Song...' : 'Upload Your Own Song (MP3 / WAV / M4A)'}</b>
                <small>Max 20 MB · Saved inside album &amp; plays on shared links</small>
              </div>
            </button>

            {musicStatus.text && (
              <div className={`efs-mm-status ${musicStatus.type}`}>{musicStatus.text}</div>
            )}

            {/* Show all permanently saved custom uploaded tracks (stay saved until deleted) */}
            {modalCustomTracks.length > 0 && (
              <div className="efs-mm-list">
                <span className="efs-block-label">YOUR SAVED SONGS ({modalCustomTracks.length})</span>
                {modalCustomTracks.map((t) => {
                  const isActive = musicAlbum.musicId === t.id;
                  const isPlaying = previewTrackId === t.id;
                  return (
                    <div key={t.id} className={`efs-mm-row ${isActive ? 'active' : ''}`}>
                      <button type="button" className="efs-mm-play" onClick={() => toggleModalTrack(t)} title={isPlaying ? 'Pause' : 'Preview'}>
                        {isPlaying ? <Pause size={13} /> : <Play size={13} fill="currentColor" />}
                      </button>
                      <div className="efs-mm-info">
                        <b>{t.name}</b>
                        <small>{t.tag || 'Saved custom audio'}</small>
                      </div>
                      <button type="button" className="efs-mm-use" onClick={() => { onUpdateMusic?.(musicAlbum.id, t); stopModalAudio(); }}>
                        {isActive ? <><Check size={12} /> Active</> : 'Use'}
                      </button>
                      <button
                        type="button"
                        className="efs-mm-del"
                        title="Delete song permanently"
                        onClick={() => {
                          if (window.confirm(`Delete "${t.name}" permanently from your saved songs?`)) {
                            stopModalAudio();
                            onDeleteCustomTrack?.(t.id);
                          }
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {presetTracks.length > 0 && (
              <div className="efs-mm-list">
                <span className="efs-block-label">OR PICK A BUILT-IN SAMPLE TRACK</span>
                {presetTracks.map((t) => {
                  const isActive = musicAlbum.musicId === t.id;
                  const isPlaying = previewTrackId === t.id;
                  return (
                    <div key={t.id} className={`efs-mm-row ${isActive ? 'active' : ''}`}>
                      <button type="button" className="efs-mm-play" onClick={() => toggleModalTrack(t)} title={isPlaying ? 'Pause' : 'Preview'}>
                        {isPlaying ? <Pause size={13} /> : <Play size={13} fill="currentColor" />}
                      </button>
                      <div className="efs-mm-info">
                        <b>{t.name}</b>
                        <small>{t.tag || 'Built-in melody'}</small>
                      </div>
                      <button type="button" className="efs-mm-use" onClick={() => { onUpdateMusic?.(musicAlbum.id, t); stopModalAudio(); }}>
                        {isActive ? <><Check size={12} /> Active</> : 'Use'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="efs-mm-foot">
              <button type="button" className="efs-clear-link" onClick={() => { onUpdateMusic?.(musicAlbum.id, null); stopModalAudio(); }}>
                Remove Music
              </button>
              <button type="button" className="efs-btn-purple" onClick={() => { stopModalAudio(); setMusicAlbumId(''); }}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dark Obsidian Live Share Link & Client Password Modal */}
      {shareAlbum && (
        <div className="efs-modal-backdrop" onClick={() => setShareAlbumId('')}>
          <div className="efs-music-modal efs-share-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="efs-mm-head">
              <div>
                <small>LIVE SHARE LINK &amp; PASSWORD</small>
                <h3>{shareAlbum.title || 'Album Share Settings'}</h3>
              </div>
              <button type="button" onClick={() => setShareAlbumId('')} aria-label="Close"><X size={18} /></button>
            </div>

            <div className="efs-sm-status">
              <span className={shareAlbum.shareSlug ? 'ok' : ''}>{shareAlbum.shareSlug ? '● Live Link Ready' : 'Draft — not published yet'}</span>
              <span className={shareAlbum.clientPassword ? 'lock' : ''}>{shareAlbum.clientPassword ? '🔒 Password Protected' : 'Public Link'}</span>
              <span className={shareAlbum.musicId ? 'ok' : ''}>{shareAlbum.musicId ? '♪ Music Added' : 'No Music'}</span>
            </div>

            <div className="efs-sm-link-box">
              <input
                readOnly
                value={shareAlbum.shareSlug ? `${location.origin}/share/${shareAlbum.shareSlug}` : 'Click below to generate Live Link'}
              />
              <button type="button" className="efs-btn-purple" disabled={shareBusy} onClick={() => handleEnsureAndCopy(shareAlbum)}>
                {copiedId === shareAlbum.id ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> {shareAlbum.shareSlug ? 'Copy' : 'Publish & Copy'}</>}
              </button>
            </div>

            {shareAlbum.shareSlug && (
              <a
                className="efs-sm-open"
                href={`${location.origin}/share/${shareAlbum.shareSlug}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Eye size={13} /> Open Live Link Preview (Test Password &amp; Music)
              </a>
            )}

            <form onSubmit={handleSavePassword} className="efs-sm-pw-form" autoComplete="off">
              <span className="efs-block-label">CLIENT ACCESS CODE (OPTIONAL)</span>
              <div className="efs-sm-pw-row">
                <input
                  type="text"
                  name="album-share-code"
                  autoComplete="new-password"
                  spellCheck={false}
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-form-type="other"
                  placeholder="Enter code (e.g. 2026)"
                  value={pwDraft}
                  onChange={(e) => setPwDraft(e.target.value)}
                />
                <button type="submit" className="efs-btn-purple" disabled={shareBusy}>
                  <Lock size={13} /> Save
                </button>
              </div>
              <small className="efs-sm-hint">
                Password lagane par link kholte hi lock screen aayegi. Sahi password daalne ke baad 3D album music ke sath mobile, iPad aur desktop par fit khulega.
              </small>
            </form>

            <div className="efs-mm-foot">
              <button
                type="button"
                className="efs-clear-link"
                disabled={!shareAlbum.clientPassword || shareBusy}
                onClick={async () => {
                  setPwDraft('');
                  await onUpdateSecurity?.(shareAlbum.id, '');
                }}
              >
                Remove Password
              </button>
              <button type="button" className="efs-btn-outline" onClick={() => setShareAlbumId('')}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   2. 2-STEP DARK OBSIDIAN CREATOR: PROJECT IDENTITY + CONTENT SPREADS
   ========================================================================== */
const buildInitialSheets = (album) => {
  if (!album) return [];
  const photosById = new Map((album.photos || []).map((p) => [p.id, p]));
  const orderedIds = [];
  (album.pages || []).forEach((pg) => {
    (pg.slots || []).forEach((id) => {
      if (id && photosById.has(id) && !orderedIds.includes(id)) orderedIds.push(id);
    });
  });
  (album.photos || []).forEach((p) => {
    if (p?.id && !orderedIds.includes(p.id)) orderedIds.push(p.id);
  });
  return orderedIds.map((id) => {
    const p = photosById.get(id);
    return {
      id: p.id,
      name: p.name || 'Photo',
      src: p.src,
      width: p.width || 0,
      height: p.height || 0,
      imgRatio: p.imgRatio || 0,
      isSheet: p.isSheet !== false
    };
  });
};

export function EventFoldCreator({
  presetTracks = [],
  savedTracks = [],
  onSaveCustomTrack,
  onDeleteCustomTrack,
  onCancel,
  onPublishAlbum,
  onOpenSamplePreview,
  initialUseSample = false,
  editingAlbum = null
}) {
  const initMusic = useMemo(() => {
    if (!editingAlbum) return { mode: 'sample', track: presetTracks[0] || null };
    if (!editingAlbum.musicId) return { mode: 'none', track: presetTracks[0] || null };
    const fromLib = (editingAlbum.musicLibrary || []).find((m) => m.id === editingAlbum.musicId);
    if (fromLib) return { mode: fromLib.isCustom ? 'custom' : 'sample', track: fromLib };
    const fromPreset = presetTracks.find((m) => m.id === editingAlbum.musicId);
    if (fromPreset) return { mode: 'sample', track: fromPreset };
    return { mode: 'sample', track: presetTracks[0] || null };
  }, [editingAlbum, presetTracks]);

  const [step, setStep] = useState(editingAlbum ? 2 : 1); // Open directly on Manage/Upload Photos when editing
  const [title, setTitle] = useState(editingAlbum ? (editingAlbum.title || '') : (initialUseSample ? 'Royal Wedding Showcase' : ''));
  const [productionDate, setProductionDate] = useState(() => editingAlbum?.productionDate || new Date().toISOString().slice(0, 10));
  const [clientPassword, setClientPassword] = useState(editingAlbum?.clientPassword || '');
  const [sheetSize, setSheetSize] = useState(editingAlbum?.sizeStyle || '12x36');
  const [showOtherSizes, setShowOtherSizes] = useState(false);
  const [musicMode, setMusicMode] = useState(initMusic.mode); // 'sample' | 'custom' | 'none'
  const [selectedMusic, setSelectedMusic] = useState(initMusic.track);
  const [isPlayingSample, setIsPlayingSample] = useState(false);
  const [royalStyle, setRoyalStyle] = useState(editingAlbum?.royalStyle || 'gold');
  const [frontCover, setFrontCover] = useState(editingAlbum ? (editingAlbum.cover || '') : (initialUseSample ? SAMPLE_FRONT_COVER : ''));
  const [backCover, setBackCover] = useState(editingAlbum ? (editingAlbum.backCover || '') : (initialUseSample ? SAMPLE_BACK_COVER : ''));
  const [sheets, setSheets] = useState(() =>
    editingAlbum
      ? buildInitialSheets(editingAlbum)
      : (initialUseSample ? SAMPLE_WEDDING_SHEETS.map((s) => ({ id: makeId(), ...s, isSheet: true })) : [])
  );
  const [autoCompress, setAutoCompress] = useState(true);
  const [featurePublic, setFeaturePublic] = useState(Boolean(editingAlbum?.isPublicFeatured));
  const [uploading, setUploading] = useState(false);
  const [compressStats, setCompressStats] = useState(null); // { count, orig, comp, savedPct }
  const [coverInfo, setCoverInfo] = useState({ front: '', back: '' });
  const [musicUploading, setMusicUploading] = useState(false);
  const [musicStatus, setMusicStatus] = useState({ type: '', text: '' });
  const [dragIdx, setDragIdx] = useState(null);
  const [livePreviewOpen, setLivePreviewOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishText, setPublishText] = useState('');
  const [publishError, setPublishError] = useState('');

  const handlePublishClick = async () => {
    if (publishing || !canPublish) return;
    setPublishing(true);
    setPublishError('');
    setPublishText(`Preparing ${sheets.length} sheet(s)...`);
    try {
      await onPublishAlbum(buildDraftAlbum(), (done, total, label) => {
        if (total > 0 && label !== 'Publishing live link') {
          setPublishText(`${label || 'Uploading'} (${done}/${total})...`);
        } else {
          setPublishText(label || 'Publishing live link...');
        }
      });
    } catch (err) {
      console.error('Publish failed:', err);
      setPublishError(err?.message || 'Could not publish album. Please try again.');
    } finally {
      setPublishing(false);
      setPublishText('');
    }
  };
  const audioRef = useRef(null);
  const creatorMusicInputRef = useRef(null);

  const activeStyle = ROYAL_STYLES.find((r) => r.id === royalStyle) || ROYAL_STYLES[0];
  const activeSizeObj = SHEET_SIZES.find((s) => s.id === sheetSize) || SHEET_SIZES[0];

  const loadSampleWedding = () => {
    setTitle((t) => t || 'Royal Wedding Showcase');
    setFrontCover(SAMPLE_FRONT_COVER);
    setBackCover(SAMPLE_BACK_COVER);
    setSheets(SAMPLE_WEDDING_SHEETS.map((s) => ({ id: makeId(), ...s, isSheet: true })));
  };

  const handleCoverUpload = async (file, which) => {
    if (!file || (!file.type?.startsWith('image/') && !/\.(jpe?g|png|webp|avif)$/i.test(file.name || ''))) return;
    const res = await compressImageFile(file, 1920, 0.88, 2200);
    if (which === 'front') setFrontCover(res.src);
    else setBackCover(res.src);
    const label = res.savedPct > 0
      ? `${formatBytes(res.compressedBytes)} (−${res.savedPct}%)`
      : formatBytes(res.compressedBytes);
    setCoverInfo((prev) => ({ ...prev, [which]: label }));
  };

  const handleSheetsUpload = async (fileList) => {
    const files = Array.from(fileList || []).filter(
      (f) => f.type?.startsWith('image/') || /\.(jpe?g|png|webp|avif)$/i.test(f.name || '')
    );
    if (!files.length) return;
    setUploading(true);
    try {
      const next = [];
      let totalOrig = 0;
      let totalComp = 0;
      for (const f of files) {
        const res = autoCompress
          ? await compressImageFile(f, activeSizeObj.mode === 'single' ? 1800 : 2560, 0.86, activeSizeObj.mode === 'single' ? 2200 : 1800)
          : await new Promise((resolve, reject) => {
              const r = new FileReader();
              r.onerror = reject;
              r.onload = () => resolve({ src: r.result, originalBytes: f.size, compressedBytes: f.size, savedPct: 0 });
              r.readAsDataURL(f);
            });
        totalOrig += res.originalBytes;
        totalComp += res.compressedBytes;
        const meta = await measureImage(res.src);
        const isSheet = detectIsSheet(meta.ratio, activeSizeObj);
        next.push({
          id: makeId(),
          name: f.name,
          src: res.src,
          width: meta.naturalWidth,
          height: meta.naturalHeight,
          imgRatio: meta.ratio,
          sizeBytes: res.compressedBytes,
          savedPct: res.savedPct,
          isSheet
        });
      }
      setSheets((prev) => [...prev, ...next]);
      if (autoCompress && totalOrig > 0) {
        const savedPct = Math.max(0, Math.round(((totalOrig - totalComp) / totalOrig) * 100));
        setCompressStats({ count: files.length, orig: totalOrig, comp: totalComp, savedPct });
      }
    } finally {
      setUploading(false);
    }
  };

  const toggleItemMode = (id) => {
    setSheets((prev) => prev.map((s) => (s.id === id ? { ...s, isSheet: !s.isSheet } : s)));
  };

  const handleMusicUpload = async (file) => {
    if (!file) return;
    setMusicUploading(true);
    setMusicStatus({ type: 'info', text: `Loading ${file.name}...` });
    try {
      const src = await readAudioFile(file);
      const track = { id: `custom-${makeId()}`, name: file.name, tag: `Custom Audio · ${formatMb(file.size)}`, src, isCustom: true };
      await onSaveCustomTrack?.(track);
      audioRef.current?.pause();
      setIsPlayingSample(false);
      setSelectedMusic(track);
      setMusicMode('custom');
      if (audioRef.current) audioRef.current.src = src;
      setMusicStatus({ type: 'ok', text: `Saved: ${file.name} (${formatMb(file.size)})` });
    } catch (err) {
      setMusicStatus({ type: 'err', text: err?.message || 'Could not upload audio file.' });
    } finally {
      setMusicUploading(false);
    }
  };

  const toggleAudioPreview = () => {
    const el = audioRef.current;
    if (!el || !selectedMusic?.src) return;
    if (isPlayingSample) { el.pause(); setIsPlayingSample(false); }
    else {
      el.src = selectedMusic.src;
      el.play().then(() => setIsPlayingSample(true)).catch(() => {});
    }
  };

  useEffect(() => () => { audioRef.current?.pause(); }, []);

  const moveSheet = (from, to) => {
    if (from === to || from === null || to < 0 || to >= sheets.length) return;
    setSheets((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy;
    });
  };

  const buildDraftAlbum = () => ({
    id: editingAlbum?.id || makeId(),
    shareSlug: editingAlbum?.shareSlug || '',
    publishedAt: editingAlbum?.publishedAt,
    completedAt: editingAlbum?.completedAt,
    status: editingAlbum?.status,
    title: title.trim() || 'Untitled Wedding Album',
    subtitle: `${activeStyle.name} · ${activeSizeObj.label}`,
    eventType: 'Wedding',
    sizeStyle: sheetSize,
    sizeName: activeSizeObj.label,
    aspectRatio: activeSizeObj.ratio,
    royalStyle,
    productionDate,
    clientPassword: clientPassword.trim(),
    isPublicFeatured: featurePublic,
    cover: frontCover || sheets[0]?.src || '',
    backCover: backCover || '',
    musicId: musicMode !== 'none' && selectedMusic ? selectedMusic.id : '',
    musicScope: 'album',
    musicLibrary: (() => {
      const seen = new Set();
      const lib = [];
      const add = (t) => {
        if (!t || !t.id || seen.has(t.id)) return;
        seen.add(t.id);
        lib.push(t);
      };
      if (musicMode !== 'none' && selectedMusic) add(selectedMusic);
      (editingAlbum?.musicLibrary || []).forEach(add);
      return lib;
    })(),
    photos: sheets.map((s) => ({
      id: s.id,
      name: s.name,
      src: s.src,
      width: s.width || 0,
      height: s.height || 0,
      imgRatio: s.imgRatio || 0,
      isSheet: s.isSheet !== false,
      createdAt: Date.now()
    })),
    pages: sheets.map((s) => ({
      id: makeId(),
      layout: 'fullbleed',
      slots: [s.id],
      text: '',
      textBoxes: [],
      isPanoramicSheet: s.isSheet !== false,
      musicId: musicMode !== 'none' && selectedMusic ? selectedMusic.id : ''
    })),
    createdAt: editingAlbum?.createdAt || Date.now()
  });

  const canNext = Boolean(title.trim() && frontCover && backCover);
  const canPublish = Boolean(sheets.length > 0 && frontCover);

  return (
    <div className="efs-creator-shell" style={{ '--efs-accent': activeStyle.color, '--efs-glow': activeStyle.glow }}>
      <audio ref={audioRef} loop onEnded={() => setIsPlayingSample(false)} />

      {/* Top Creator Bar */}
      <div className="efs-creator-topbar">
        <button type="button" className="efs-back-pill" onClick={step === 1 ? onCancel : () => setStep(1)}>
          <ArrowLeft size={14} /> {step === 1 ? 'Back to Gallery' : 'Project Identity'}
        </button>
        <div className="efs-step-dots">
          <span className={step === 1 ? 'active' : 'done'} />
          <span className={step === 2 ? 'active' : ''} />
        </div>
      </div>

      {step === 1 ? (
        /* ---------------- STEP 1: PROJECT IDENTITY ---------------- */
        <section className="efs-card-panel">
          <div className="efs-panel-head">
            <div>
              <h1>Project Identity</h1>
              <p>Define the metadata, covers, theme &amp; soundtrack for your cinematic collection.</p>
            </div>
            <button type="button" className="efs-sample-btn" onClick={loadSampleWedding}>
              <Sparkles size={13} /> Try With Sample Wedding Sheets
            </button>
          </div>

          <div className="efs-tip-banner">
            <span><b>First time here?</b> Try the Sample Wedding Sheets to test-drive the 3D flipbook locally — nothing is published until you confirm.</span>
            <button type="button" onClick={() => { loadSampleWedding(); setStep(2); }}>Load Sample Wedding</button>
          </div>

          {/* 2×2 Metadata Grid */}
          <div className="efs-meta-grid">
            <label className="efs-field">
              <span>ALBUM TITLE</span>
              <input type="text" placeholder="e.g. Aarav &amp; Diya Wedding 2026" value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>

            <label className="efs-field">
              <span>PRODUCTION DATE</span>
              <input type="date" value={productionDate} onChange={(e) => setProductionDate(e.target.value)} />
            </label>

            <label className="efs-field">
              <span>CLIENT ACCESS CODE (OPTIONAL)</span>
              <input
                type="text"
                name="album-access-code"
                autoComplete="new-password"
                spellCheck={false}
                data-lpignore="true"
                data-1p-ignore="true"
                data-form-type="other"
                placeholder="e.g. 1234"
                value={clientPassword}
                onChange={(e) => setClientPassword(e.target.value)}
              />
            </label>

            <div className="efs-field">
              <span>ALBUM SHEET SIZE</span>
              <button type="button" className="efs-size-active" onClick={() => setShowOtherSizes((v) => !v)}>
                <span className="efs-sz-ico">{activeSizeObj.icon}</span>
                <b>{activeSizeObj.label}</b>
                <small>({activeSizeObj.desc})</small>
                <em>Default ✓</em>
              </button>
              <button type="button" className="efs-size-toggle" onClick={() => setShowOtherSizes((v) => !v)}>
                {showOtherSizes ? '▲ HIDE OTHER SIZES' : '▼ OTHER SIZES'}
              </button>
              {showOtherSizes && (
                <div className="efs-size-list">
                  {SHEET_SIZES.filter((s) => s.id !== sheetSize).map((sz) => (
                    <button key={sz.id} type="button" onClick={() => { setSheetSize(sz.id); setShowOtherSizes(false); }}>
                      <span>{sz.icon}</span>
                      <b>{sz.label}</b>
                      <small>{sz.desc}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Background Music Selector */}
          <div className="efs-block">
            <span className="efs-block-label">BACKGROUND MUSIC</span>
            <input
              ref={creatorMusicInputRef}
              type="file"
              accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,audio/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleMusicUpload(f);
                e.target.value = '';
              }}
            />
            <div className="efs-music-tabs">
              <button type="button" className={musicMode === 'sample' ? 'active' : ''} onClick={() => { setMusicStatus({ type: '', text: '' }); setMusicMode('sample'); if (!selectedMusic && presetTracks[0]) setSelectedMusic(presetTracks[0]); }}>
                🎵 Sample Track
              </button>
              <button
                type="button"
                className={musicMode === 'custom' ? 'active' : ''}
                disabled={musicUploading}
                onClick={() => creatorMusicInputRef.current?.click()}
              >
                {musicUploading ? '⏳ Loading...' : '⬆ Upload Custom'}
              </button>
              <button type="button" className={musicMode === 'none' ? 'active' : ''} onClick={() => { setMusicStatus({ type: '', text: '' }); setMusicMode('none'); audioRef.current?.pause(); setIsPlayingSample(false); }}>
                🔇 No Music
              </button>
            </div>
            {musicStatus.text && (
              <div className={`efs-mm-status ${musicStatus.type}`}>{musicStatus.text}</div>
            )}

            {musicMode === 'sample' && presetTracks.length > 0 && (
              <div className="efs-sample-tracks">
                {presetTracks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`efs-st-pill ${selectedMusic?.id === t.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedMusic(t);
                      if (isPlayingSample && audioRef.current) {
                        audioRef.current.src = t.src;
                        audioRef.current.play().catch(() => {});
                      }
                    }}
                  >
                    <Music size={12} />
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            )}

            {musicMode !== 'none' && selectedMusic && (
              <div className="efs-track-preview">
                <span><Music size={13} /> {selectedMusic.name}</span>
                <button type="button" onClick={toggleAudioPreview}>
                  {isPlayingSample ? <><Pause size={12} /> PAUSE</> : <><Play size={12} fill="currentColor" /> PREVIEW</>}
                </button>
              </div>
            )}

            {savedTracks.length > 0 && (
              <div className="efs-mm-list" style={{ marginTop: 10 }}>
                <span className="efs-block-label">YOUR SAVED SONGS ({savedTracks.length})</span>
                {savedTracks.map((t) => {
                  const isActive = musicMode !== 'none' && selectedMusic?.id === t.id;
                  return (
                    <div key={t.id} className={`efs-mm-row ${isActive ? 'active' : ''}`}>
                      <div className="efs-mm-info">
                        <b>{t.name}</b>
                        <small>{t.tag || 'Saved custom audio'}</small>
                      </div>
                      <button
                        type="button"
                        className="efs-mm-use"
                        onClick={() => {
                          setSelectedMusic(t);
                          setMusicMode('custom');
                          setMusicStatus({ type: 'ok', text: `Selected: ${t.name}` });
                        }}
                      >
                        {isActive ? <><Check size={12} /> Selected</> : 'Use'}
                      </button>
                      <button
                        type="button"
                        className="efs-mm-del"
                        title="Delete song permanently"
                        onClick={() => {
                          if (window.confirm(`Delete "${t.name}" permanently from your saved songs?`)) {
                            if (selectedMusic?.id === t.id) {
                              audioRef.current?.pause();
                              setIsPlayingSample(false);
                              setSelectedMusic(presetTracks[0] || null);
                              setMusicMode('none');
                            }
                            onDeleteCustomTrack?.(t.id);
                          }
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4 Indian Royal Styles */}
          <div className="efs-block">
            <span className="efs-block-label">SELECT INDIAN ROYAL STYLE</span>
            <div className="efs-royal-grid">
              {ROYAL_STYLES.map((rs) => (
                <button
                  key={rs.id}
                  type="button"
                  className={`efs-royal-card ${royalStyle === rs.id ? 'active' : ''}`}
                  style={{ '--rs-col': rs.color, '--rs-glow': rs.glow }}
                  onClick={() => setRoyalStyle(rs.id)}
                >
                  {royalStyle === rs.id && <span className="efs-royal-check"><Check size={10} /></span>}
                  <i style={{ background: rs.color }} />
                  <b>{rs.name}</b>
                  <small>{rs.sub}</small>
                </button>
              ))}
            </div>
          </div>

          {/* Cover Architecture: 1. Front Aspect + 2. Back Aspect */}
          <div className="efs-block">
            <span className="efs-block-label">COVER ARCHITECTURE</span>
            <p className="efs-block-sub">Upload the Front and Back cover visuals for your 3D physical album mockup.</p>
            <div className="efs-cover-arch">
              <label className={`efs-cover-drop ${frontCover ? 'has-img' : ''}`}>
                <span className="efs-aspect-label">1. FRONT ASPECT</span>
                {coverInfo.front && <span className="efs-size-pill">{coverInfo.front}</span>}
                {frontCover ? (
                  <>
                    <img src={frontCover} alt="Front cover" />
                    <span className="efs-cover-change-pill"><Upload size={11} /> Change Front Cover</span>
                  </>
                ) : (
                  <div className="efs-drop-inner">
                    <ImagePlus size={26} />
                    <b>UPLOAD YOUR FRONT COVER</b>
                    <small>REQUIRED</small>
                  </div>
                )}
                <input hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleCoverUpload(f, 'front'); e.target.value = ''; }} />
              </label>

              <label className={`efs-cover-drop ${backCover ? 'has-img' : ''}`}>
                <span className="efs-aspect-label">2. BACK ASPECT</span>
                {coverInfo.back && <span className="efs-size-pill">{coverInfo.back}</span>}
                {backCover ? (
                  <>
                    <img src={backCover} alt="Back cover" />
                    <span className="efs-cover-change-pill"><Upload size={11} /> Change Back Cover</span>
                  </>
                ) : (
                  <div className="efs-drop-inner">
                    <ImagePlus size={26} />
                    <b>UPLOAD YOUR BACK COVER</b>
                    <small>REQUIRED</small>
                  </div>
                )}
                <input hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleCoverUpload(f, 'back'); e.target.value = ''; }} />
              </label>
            </div>
          </div>

          <div className="efs-card-footer">
            <span className="efs-req-hint">
              {!title.trim() ? 'Add album title · ' : ''}{!frontCover ? 'Upload front cover · ' : ''}{!backCover ? 'Upload back cover' : ''}{canNext ? 'All set — continue to sheets!' : ''}
            </span>
            <button type="button" className="efs-btn-purple lg" disabled={!canNext} onClick={() => setStep(2)}>
              Asset Ingestion <ArrowRight size={15} />
            </button>
          </div>
        </section>
      ) : (
        /* ---------------- STEP 2: CONTENT SPREADS ---------------- */
        <section className="efs-card-panel">
          <div className="efs-panel-head">
            <div>
              <h1>Content Spreads</h1>
              <p>Upload your high-fidelity panoramic sheets ({activeSizeObj.label}). Drag to reorder.</p>
            </div>
            <button type="button" className="efs-sample-btn" onClick={() => setLivePreviewOpen(true)} disabled={!sheets.length && !frontCover}>
              <Eye size={13} /> Preview 3D Album
            </button>
          </div>

          {/* Quick Front & Back Cover Changer right inside Step 2 */}
          <div className="efs-quick-covers">
            <div className="efs-qc-card">
              <div className="efs-qc-thumb">
                {frontCover ? <img src={frontCover} alt="Front cover" /> : <ImagePlus size={18} />}
              </div>
              <div className="efs-qc-info">
                <small>FRONT COVER</small>
                <b>{coverInfo.front || (frontCover ? 'Uploaded' : 'Not set')}</b>
              </div>
              <div className="efs-qc-btns">
                <label className="efs-qc-btn">
                  <Upload size={12} /> {frontCover ? 'Change' : 'Upload'}
                  <input hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleCoverUpload(f, 'front'); e.target.value = ''; }} />
                </label>
              </div>
            </div>

            <div className="efs-qc-card">
              <div className="efs-qc-thumb">
                {backCover ? <img src={backCover} alt="Back cover" /> : <ImagePlus size={18} />}
              </div>
              <div className="efs-qc-info">
                <small>BACK COVER</small>
                <b>{coverInfo.back || (backCover ? 'Uploaded' : 'Optional')}</b>
              </div>
              <div className="efs-qc-btns">
                <label className="efs-qc-btn">
                  <Upload size={12} /> {backCover ? 'Change' : 'Upload'}
                  <input hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleCoverUpload(f, 'back'); e.target.value = ''; }} />
                </label>
                {backCover && (
                  <button
                    type="button"
                    className="efs-qc-btn danger"
                    title="Remove Back Cover"
                    onClick={() => { setBackCover(''); setCoverInfo((p) => ({ ...p, back: '' })); }}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Massive Sheet / Photo Dropzone */}
          <label
            className="efs-sheet-dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); handleSheetsUpload(e.dataTransfer.files); }}
          >
            <div className="efs-drop-cloud"><Upload size={28} /></div>
            <b>{uploading ? 'Processing & Adding...' : activeSizeObj.mode === 'single' ? `Drop ${activeSizeObj.label} Photos or 2-Page Sheets` : 'Drop Project Sheets or Single Photos'}</b>
            <span>
              {activeSizeObj.mode === 'single'
                ? `Single photos stay full-page in ${activeSizeObj.label} · Wide 2-photo sheets auto-split across spine`
                : `Selected: ${activeSizeObj.label} (${activeSizeObj.desc}) · Single & 2-photo sheets auto-detected`}
            </span>
            <input hidden type="file" accept="image/*" multiple onChange={(e) => { handleSheetsUpload(e.target.files); e.target.value = ''; }} />
          </label>

          {compressStats && (
            <div className="efs-compress-banner">
              <Check size={14} />
              <span>
                Compressed {compressStats.count} photo{compressStats.count === 1 ? '' : 's'}:{' '}
                <b>{formatBytes(compressStats.orig)} → {formatBytes(compressStats.comp)}</b>
                {compressStats.savedPct > 0 ? ` (${compressStats.savedPct}% smaller · faster mobile loading)` : ' (already optimized)'}
              </span>
            </div>
          )}

          {/* Queue Header */}
          <div className="efs-queue-head">
            <span className="efs-queue-label">QUEUE ({sheets.length})</span>
            <div className="efs-queue-tools">
              <button type="button" className="efs-preview-pill" onClick={() => setLivePreviewOpen(true)} disabled={!sheets.length && !frontCover}>
                <Eye size={13} /> Preview Album
              </button>
              <label className="efs-compress-toggle">
                <input type="checkbox" checked={autoCompress} onChange={(e) => setAutoCompress(e.target.checked)} />
                <span>AUTO-COMPRESS</span>
              </label>
              {sheets.length > 0 && (
                <button type="button" className="efs-clear-link" onClick={() => { setSheets([]); setCompressStats(null); }}>Clear</button>
              )}
            </div>
          </div>

          {/* Draggable Sheet / Single Photo Queue Grid (#1, #2, #3...) */}
          {sheets.length > 0 && (
            <div className={`efs-sheet-grid ${activeSizeObj.pageAspect < 0.9 ? 'is-portrait-grid' : ''}`}>
              {sheets.map((s, idx) => {
                const tileAspect = s.isSheet ? activeSizeObj.spreadAspect : activeSizeObj.pageAspect;
                return (
                  <div
                    key={s.id}
                    className={`efs-sheet-tile ${dragIdx === idx ? 'is-dragging' : ''} ${s.isSheet ? 'is-sheet' : 'is-single'}`}
                    style={{ aspectRatio: String(tileAspect || 1.5) }}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => { moveSheet(dragIdx, idx); setDragIdx(null); }}
                    onDragEnd={() => setDragIdx(null)}
                  >
                    <img src={s.src} alt={s.name} style={{ objectFit: s.isSheet ? 'cover' : 'contain' }} />
                    <span className="efs-sheet-num">#{idx + 1}{s.sizeBytes ? ` · ${formatBytes(s.sizeBytes)}` : ''}</span>
                    <button
                      type="button"
                      className={`efs-sheet-mode-badge ${s.isSheet ? 'sheet' : 'single'}`}
                      title="Click to toggle Single Page vs 2-Page Split Sheet"
                      onClick={(e) => { e.stopPropagation(); toggleItemMode(s.id); }}
                    >
                      {s.isSheet ? '2-PG SHEET' : 'SINGLE'}
                    </button>
                    {s.isSheet && <div className="efs-sheet-spine" aria-hidden="true" />}
                    <div className="efs-sheet-actions">
                      <button type="button" disabled={idx === 0} onClick={() => moveSheet(idx, idx - 1)} title="Move Left">←</button>
                      <button type="button" disabled={idx === sheets.length - 1} onClick={() => moveSheet(idx, idx + 1)} title="Move Right">→</button>
                      <button type="button" className="danger" onClick={() => setSheets((prev) => prev.filter((x) => x.id !== s.id))} title="Delete Item"><Trash2 size={11} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Public Directory Toggle */}
          <label className="efs-feature-bar">
            <input type="checkbox" checked={featurePublic} onChange={(e) => setFeaturePublic(e.target.checked)} />
            <div>
              <b><Globe size={13} /> Feature on my Public Profile &amp; Directory</b>
              <small>Showcase this album on your public studio page. Your client password protection will still stay active.</small>
            </div>
          </label>

          {publishError && (
            <div className="efs-mm-status err" style={{ marginBottom: 12 }}>{publishError}</div>
          )}

          <div className="efs-card-footer">
            <span className="efs-req-hint">
              {publishing
                ? (publishText || 'Uploading & publishing...')
                : (sheets.length === 0 ? 'Add at least 1 sheet to save' : `${sheets.length} sheet(s) ready${backCover ? ' + Front & Back cover' : ' + Front cover'}`)}
            </span>
            <button
              type="button"
              className="efs-btn-purple lg"
              disabled={!canPublish || publishing}
              onClick={handlePublishClick}
            >
              {publishing
                ? (publishText || 'Publishing...')
                : (editingAlbum ? 'Save Changes' : 'Stream to Showcase')}
              {!publishing && <ArrowRight size={15} />}
            </button>
          </div>
        </section>
      )}

      {/* Full-Screen Cinematic 3D Studio Live Preview Modal */}
      {livePreviewOpen && (
        <StudioLivePreviewModal
          album={buildDraftAlbum()}
          onClose={() => setLivePreviewOpen(false)}
        />
      )}
    </div>
  );
}

/* Subtle synthesized soft paper-turn rustle (zero external audio file needed) */
const playPaperFlipSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!playPaperFlipSound._ctx) playPaperFlipSound._ctx = new AudioCtx();
    const ctx = playPaperFlipSound._ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const dur = 0.22;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.22;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + dur);
    filter.Q.value = 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  } catch { /* ignore autoplay restrictions */ }
};

/* ==========================================================================
   3. PUBLUU-GRADE REAL PHYSICS FLIPBOOK PREVIEW (Powered by StPageFlip)
   - True curved corner-peel & drag physics (hover corner curl + mouse/touch drag)
   - Retina-sharp split 2-page spreads from 12×36" panoramic wedding sheets
   - Hardcover Front & Back boards + soft flexible inner pages (toggleable!)
   - Real-time dynamic outer & inner curved shadows + optional soft paper sound
   ========================================================================== */
export function StudioLivePreviewModal({ album, presetTracks = [], onClose }) {
  const sizeObj = useMemo(
    () => SHEET_SIZES.find((s) => s.id === album?.sizeStyle) || SHEET_SIZES[0],
    [album?.sizeStyle]
  );

  // Build ordered inner items respecting each item's exact mode: 2-page split SHEET vs intact SINGLE page!
  const mediaItems = useMemo(() => {
    const map = Object.fromEntries((album?.photos || []).map((p) => [p.id, p]));
    return (album?.pages || [])
      .map((pg, i) => {
        const sid = pg.slots?.[0];
        const ph = sid ? map[sid] : null;
        if (!ph) return null;
        const explicitSheet = typeof ph.isSheet === 'boolean'
          ? ph.isSheet
          : (typeof pg.isPanoramicSheet === 'boolean' ? pg.isPanoramicSheet : sizeObj.mode === 'spread');
        return {
          id: pg.id || i,
          src: ph.src,
          name: ph.name,
          isSheet: explicitSheet,
          imgRatio: ph.imgRatio || 0
        };
      })
      .filter(Boolean);
  }, [album, sizeObj.mode]);

  // Expand into individual StPageFlip inner pages (keep even count so Back Cover pairs cleanly!)
  const innerPageSpecs = useMemo(() => {
    const out = [];
    mediaItems.forEach((item, idx) => {
      if (item.isSheet) {
        out.push({ kind: 'half', side: 'left', src: item.src, alt: `${item.name || `Sheet ${idx + 1}`} (Left)` });
        out.push({ kind: 'half', side: 'right', src: item.src, alt: `${item.name || `Sheet ${idx + 1}`} (Right)` });
      } else {
        out.push({ kind: 'single', src: item.src, alt: item.name || `Page ${idx + 1}`, imgRatio: item.imgRatio });
      }
    });
    if (out.length % 2 === 1) {
      out.push({ kind: 'endpaper', alt: 'End page' });
    }
    return out;
  }, [mediaItems]);

  const totalPages = innerPageSpecs.length + 2; // Front Cover + even inner pages + Back Cover
  const totalSpreadCount = Math.max(1, innerPageSpecs.length / 2);
  const totalViews = totalSpreadCount + 2; // 0 = Front, 1..S = Spreads, S+1 = Back

  const [currentPage, setCurrentPage] = useState(0);
  const [flipMode, setFlipMode] = useState('soft');
  const [muted, setMuted] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  // Honor selected album orientation (Portrait 2:3, Vertical 9:16, Square 1:1, Panoramic 3:1)!
  const [pageAspect, setPageAspect] = useState(() => sizeObj.pageAspect || 1.5);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900
  }));

  const mountRef = useRef(null);
  const flipRef = useRef(null);
  const audioRef = useRef(null);
  const mutedRef = useRef(muted);
  const currentPageRef = useRef(0);
  mutedRef.current = muted;
  currentPageRef.current = currentPage;

  const style = ROYAL_STYLES.find((r) => r.id === album?.royalStyle) || ROYAL_STYLES[0];
  // Resolve built-in preset tracks fresh by ID (fixes dead blob: URLs on reload/share links!)
  const musicTrack = useMemo(() => {
    const presetMatch = presetTracks.find((t) => t.id === album?.musicId);
    if (presetMatch) return presetMatch;
    const libMatch = album?.musicLibrary?.find((m) => m.id === album?.musicId) || album?.musicLibrary?.[0];
    if (libMatch?.src && !String(libMatch.src).startsWith('blob:')) return libMatch;
    return presetMatch || libMatch || null;
  }, [album, presetTracks]);

  const frontCoverSrc = album?.cover || mediaItems[0]?.src || SAMPLE_FRONT_COVER;
  const backCoverSrc = album?.backCover || SAMPLE_BACK_COVER;

  // Attempt audio playback cleanly on mount & on first user gesture (iOS Safari / mobile Chrome fix)
  const ensureMusicPlaying = () => {
    const el = audioRef.current;
    if (!el || !musicTrack?.src || mutedRef.current) return;
    if (el.paused) {
      el.play()
        .then(() => setAudioBlocked(false))
        .catch(() => setAudioBlocked(true));
    }
  };

  useEffect(() => {
    if (!musicTrack?.src || muted) {
      audioRef.current?.pause();
      setAudioBlocked(false);
      return;
    }
    const timer = setTimeout(() => ensureMusicPlaying(), 80);
    return () => clearTimeout(timer);
  }, [musicTrack?.src, muted]);

  // Track viewport resize & mobile/iPad orientation changes cleanly
  useEffect(() => {
    const onResize = () => {
      const w = window.visualViewport?.width || window.innerWidth;
      const h = window.visualViewport?.height || window.innerHeight;
      setViewport({ w: Math.round(w), h: Math.round(h) });
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  // Keep selected orientation authoritative; only refine wide 12x36/16x9 sheet ratio from image natural ratio
  useEffect(() => {
    setPageAspect(sizeObj.pageAspect || 1.5);
    const firstSheet = mediaItems.find((m) => m.isSheet);
    if (!firstSheet?.src || sizeObj.mode === 'single' || sizeObj.pageAspect < 1) return;
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (!alive || !img.naturalWidth || !img.naturalHeight) return;
      const fullRatio = img.naturalWidth / img.naturalHeight;
      if (fullRatio >= 1.55) {
        setPageAspect(Math.min(1.65, Math.max(0.9, fullRatio / 2)));
      }
    };
    img.src = firstSheet.src;
    return () => { alive = false; };
  }, [sizeObj, mediaItems]);

  // Portrait single-page mode on narrow phones (< 680px); full 2-page spread on iPad & desktop!
  const isSinglePortrait = viewport.w < 680;
  const isTablet = viewport.w >= 680 && viewport.w < 1024;

  // Compute exact book pixel dimensions honoring Portrait (2:3), Vertical (9:16), Square (1:1), Panoramic (3:1)!
  const bookDims = useMemo(() => {
    const spreadAspect = pageAspect * 2;
    if (isSinglePortrait) {
      const maxW = Math.max(220, viewport.w - 32);
      const maxH = Math.max(240, viewport.h - 210);
      let pageW = maxW;
      let pageH = pageW / pageAspect;
      if (pageH > maxH) {
        pageH = maxH;
        pageW = pageH * pageAspect;
      }
      pageW = Math.round(pageW);
      pageH = Math.round(pageH);
      return { w: pageW, h: pageH, pageW, pageH };
    }
    const sidePad = isTablet ? 96 : 148;
    const vertPad = isTablet ? 176 : 184;
    const maxW = Math.max(340, Math.min(viewport.w - sidePad, 1340));
    const maxH = Math.max(220, viewport.h - vertPad);
    let w = maxW;
    let h = w / spreadAspect;
    if (h > maxH) {
      h = maxH;
      w = h * spreadAspect;
    }
    const pageW = Math.max(150, Math.round(w / 2));
    const pageH = Math.max(150, Math.round(h));
    return { w: pageW * 2, h: pageH, pageW, pageH };
  }, [viewport, pageAspect, isSinglePortrait, isTablet]);

  // Imperatively mount StPageFlip so DOM cloning/removal never conflicts with React
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;
    container.innerHTML = '';

    const bookHost = document.createElement('div');
    bookHost.className = 'efs-pf-host';
    container.appendChild(bookHost);

    const makeCoverEl = (src, alt, side) => {
      const page = document.createElement('div');
      page.className = 'efs-pf-page is-cover';
      page.setAttribute('data-density', 'hard');
      const img = document.createElement('img');
      img.src = src; img.alt = alt; img.draggable = false; img.decoding = 'sync';
      page.appendChild(img);
      const edge = document.createElement('div');
      edge.className = side === 'front' ? 'efs-pf-cover-spine-left' : 'efs-pf-cover-spine-right';
      page.appendChild(edge);
      return page;
    };

    const makeInnerEl = (spec, index) => {
      const isLeftPos = index % 2 === 0;
      const page = document.createElement('div');
      page.setAttribute('data-density', flipMode);

      if (spec.kind === 'endpaper') {
        page.className = 'efs-pf-page is-endpaper';
        const mark = document.createElement('div');
        mark.className = 'efs-pf-end-mark';
        mark.textContent = album?.title || 'Flipora';
        page.appendChild(mark);
      } else if (spec.kind === 'single') {
        page.className = 'efs-pf-page is-single';
        const img = document.createElement('img');
        img.src = spec.src; img.alt = spec.alt; img.draggable = false; img.decoding = 'sync';
        // Never crop single portrait/vertical photos if their ratio differs from the album frame!
        if (spec.imgRatio && Math.abs(spec.imgRatio - pageAspect) > 0.35) {
          img.className = 'fit-contain';
        }
        page.appendChild(img);
      } else {
        page.className = `efs-pf-page is-half-${spec.side}`;
        const img = document.createElement('img');
        img.src = spec.src; img.alt = spec.alt; img.draggable = false; img.decoding = 'sync';
        page.appendChild(img);
      }

      const gutter = document.createElement('div');
      gutter.className = isLeftPos ? 'efs-pf-gutter-right' : 'efs-pf-gutter-left';
      page.appendChild(gutter);
      return page;
    };

    const pageNodes = [
      makeCoverEl(frontCoverSrc, 'Front Cover', 'front'),
      ...innerPageSpecs.map((spec, idx) => makeInnerEl(spec, idx)),
      makeCoverEl(backCoverSrc, 'Back Cover', 'back')
    ];

    pageNodes.forEach((el) => bookHost.appendChild(el));

    const startAt = Math.min(currentPageRef.current, pageNodes.length - 1);
    const pf = new PageFlip(bookHost, {
      width: bookDims.pageW,
      height: bookDims.pageH,
      size: 'fixed',
      minWidth: bookDims.pageW,
      maxWidth: bookDims.pageW,
      minHeight: bookDims.pageH,
      maxHeight: bookDims.pageH,
      startPage: startAt,
      showCover: true,
      usePortrait: isSinglePortrait,
      drawShadow: true,
      maxShadowOpacity: 0.56,
      flippingTime: flipMode === 'soft' ? 1050 : 820,
      useMouseEvents: true,
      showPageCorners: true,
      swipeDistance: 20,
      mobileScrollSupport: false,
      autoSize: true,
      disableFlipByClick: false
    });

    pf.on('flip', (e) => {
      setCurrentPage(e.data);
      ensureMusicPlaying();
      if (!mutedRef.current) playPaperFlipSound();
    });

    pf.loadFromHTML(pageNodes);
    flipRef.current = pf;

    return () => {
      flipRef.current = null;
      try { pf.destroy(); } catch { /* ignore unmount race */ }
      container.innerHTML = '';
    };
  }, [bookDims.pageW, bookDims.pageH, frontCoverSrc, backCoverSrc, innerPageSpecs, flipMode, isSinglePortrait, pageAspect, album?.title]);

  const flipPrev = () => {
    ensureMusicPlaying();
    try { flipRef.current?.flipPrev('bottom'); } catch { /* noop */ }
  };
  const flipNext = () => {
    ensureMusicPlaying();
    try { flipRef.current?.flipNext('bottom'); } catch { /* noop */ }
  };
  const jumpToView = (vIdx) => {
    ensureMusicPlaying();
    if (!flipRef.current) return;
    const targetPage = vIdx === 0 ? 0 : vIdx >= totalViews - 1 ? totalPages - 1 : vIdx * 2 - 1;
    try { flipRef.current.flip(targetPage, 'bottom'); } catch { /* noop */ }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); flipNext(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); flipPrev(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isClosedFront = currentPage === 0;
  const isClosedBack = currentPage >= totalPages - 1;
  const activeViewIdx = isClosedFront ? 0 : isClosedBack ? totalViews - 1 : Math.ceil(currentPage / 2);

  // Subtle tilt ONLY on wide desktop screens so iPad/mobile edges NEVER clip!
  const allowTilt = !isSinglePortrait && !isTablet;
  const leftThickness = !allowTilt || isClosedFront ? 0 : Math.min(10, Math.round((activeViewIdx / Math.max(1, totalSpreadCount)) * 10));
  const rightThickness = !allowTilt || isClosedBack ? 0 : Math.min(10, Math.round(((totalViews - 1 - activeViewIdx) / Math.max(1, totalSpreadCount)) * 10));

  return (
    <div
      className={`efs-preview-overlay ${isSinglePortrait ? 'is-mobile' : isTablet ? 'is-tablet' : 'is-desktop'}`}
      style={{ '--efs-glow': style.glow, '--efs-accent': style.accent }}
      role="dialog"
      aria-modal="true"
      onPointerDown={() => ensureMusicPlaying()}
    >
      {musicTrack?.src && <audio ref={audioRef} src={musicTrack.src} autoPlay loop playsInline muted={muted} />}

      <header className="efs-pv-head">
        <div className="efs-pv-title">
          <h2>{album?.title || 'Studio Live Preview'}</h2>
          <span>{isSinglePortrait ? `PAGE ${currentPage + 1} / ${totalPages}` : `PUBLUU 3D FLIP ENGINE · ${album?.sizeStyle || '12×36'}`}</span>
        </div>
        <div className="efs-pv-tools">
          {musicTrack && audioBlocked && !muted && (
            <button type="button" className="efs-pv-music-cue" onClick={ensureMusicPlaying}>
              <Music size={12} /> Play Music
            </button>
          )}
          <div className="efs-pv-mode-pills" role="group" aria-label="Flip physics">
            <button type="button" className={flipMode === 'soft' ? 'active' : ''} onClick={() => setFlipMode('soft')}>
              Soft
            </button>
            <button type="button" className={flipMode === 'hard' ? 'active' : ''} onClick={() => setFlipMode('hard')}>
              Hard
            </button>
          </div>
          <button type="button" onClick={() => setMuted((m) => !m)} title={muted ? 'Unmute audio & flip sound' : 'Mute audio & flip sound'}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button type="button" onClick={onClose} aria-label="Close preview"><X size={20} /></button>
        </div>
      </header>

      <div className="efs-pv-stage">
        {!isSinglePortrait && (
          <button type="button" className="efs-pv-arrow left" disabled={isClosedFront} onClick={flipPrev} aria-label="Previous spread">
            <ChevronLeft size={24} />
          </button>
        )}

        {/* Camera gives closed Front/Back cover the subtle studio tilt on desktop, zero clipping on iPad/Mobile */}
        <div
          className={`efs-pf-camera ${allowTilt ? (isClosedFront ? 'cam-front' : isClosedBack ? 'cam-back' : 'cam-open') : 'cam-flat'}`}
          style={{ width: `${bookDims.w}px`, height: `${bookDims.h}px` }}
        >
          {/* Ambient studio floor shadow */}
          <div className={`efs-pv-shadow ${isSinglePortrait ? 'sh-full' : isClosedFront ? 'sh-right' : isClosedBack ? 'sh-left' : 'sh-full'}`} aria-hidden="true" />

          {/* Stacked page-thickness edges (desktop) */}
          {leftThickness > 0 && !isClosedBack && (
            <div className="efs-pf-stack left" style={{ width: `${leftThickness}px` }} aria-hidden="true" />
          )}
          {rightThickness > 0 && !isClosedFront && (
            <div className="efs-pf-stack right" style={{ width: `${rightThickness}px` }} aria-hidden="true" />
          )}

          {/* Live StPageFlip Physics Mount */}
          <div ref={mountRef} className="efs-pf-mount" />
        </div>

        {!isSinglePortrait && (
          <button type="button" className="efs-pv-arrow right" disabled={isClosedBack} onClick={flipNext} aria-label="Next spread">
            <ChevronRight size={24} />
          </button>
        )}
      </div>

      <footer className="efs-pv-foot">
        <div className="efs-pv-foot-row">
          {isSinglePortrait && (
            <button type="button" className="efs-pv-mob-btn" disabled={isClosedFront} onClick={flipPrev} aria-label="Previous page">
              <ChevronLeft size={18} />
            </button>
          )}
          <div className="efs-pv-dots" role="tablist" aria-label="Album pages">
            {Array.from({ length: totalViews }).map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={activeViewIdx === i}
                className={activeViewIdx === i ? 'active' : ''}
                title={i === 0 ? 'Front Cover' : i === totalViews - 1 ? 'Back Cover' : `Spread ${i}`}
                onClick={() => jumpToView(i)}
              />
            ))}
          </div>
          {isSinglePortrait && (
            <button type="button" className="efs-pv-mob-btn" disabled={isClosedBack} onClick={flipNext} aria-label="Next page">
              <ChevronRight size={18} />
            </button>
          )}
        </div>
        <span>
          {isClosedFront
            ? 'FRONT COVER · SWIPE OR TAP TO OPEN'
            : isClosedBack
              ? 'BACK COVER · SWIPE TO FLIP BACK'
              : isSinglePortrait
                ? `PAGE ${currentPage + 1} OF ${totalPages} · SWIPE TO TURN`
                : `SPREAD ${activeViewIdx} OF ${totalSpreadCount} · DRAG ANY CORNER TO FLIP`}
        </span>
      </footer>
    </div>
  );
}
