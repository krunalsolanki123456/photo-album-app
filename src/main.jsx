import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowLeft, ArrowRight, BookOpen, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Copy, Crown,
  FileText, Gift, GripVertical, ImagePlus, LayoutGrid, LogOut, Music, Pause, Play,
  Plus, Save, Share2, Trash2, Type, Upload, User, Volume2, VolumeX, Heart, X, ZoomIn, ZoomOut, Move, RotateCcw, Eye, EyeOff, Sparkles,
  Undo2, Redo2, Maximize2, Edit3, Image as ImageIcon, Sliders, Palette, Sticker, Layers, Search,
  Calendar, Clock, Grid, List, SlidersHorizontal, ArrowUpRight, CheckCircle2, MoreHorizontal,
  Star, Truck, Send, Instagram, Facebook, Youtube, SkipBack, SkipForward,
  Menu, ShieldCheck, Download, Link2, HelpCircle, Lock, Unlock, RotateCw, FlipHorizontal2, FlipVertical2, Sun
} from 'lucide-react';
import './styles.css';
import FliporaLanding from './fliporaLanding';
import {
  EventFoldDashboard,
  EventFoldCreator,
  StudioLivePreviewModal,
  ROYAL_STYLES
} from './eventfoldStudio';
import './fliporaTheme.css';
import {
  isBackendConfigured,
  deleteAlbumBackend,
  getCurrentBackendUser,
  loadAlbumsBackend,
  loadPublicAlbumBackend,
  publishAlbumBackend,
  removeAlbumMediaBackend,
  saveAlbumsBackend,
  sendPasswordResetBackend,
  signInBackend,
  signOutBackend,
  signUpBackend,
  updatePasswordBackend,
  updatePlanBackend,
  updateProfileBackend,
  uploadAlbumMediaBackend
} from './lib/backend';

const DB_NAME = 'clickflip-photo-album';
const STORE = 'album';
const AUTH_USERS_KEY = 'clickflip_users_v1';
const AUTH_SESSION_KEY = 'clickflip_session_v1';
const REMEMBER_LOGIN_KEY = 'clickflip_saved_login_v1';
const USER_ALBUMS_PREFIX = 'albums_v4:';
const PUBLIC_PREFIX = 'public_album_v1:';

const PLANS = [
  {
    id: "single",
    name: "One Link Pass",
    tagline: "1 Live-Link 3D Album · Music & QR",
    duration: "/ album",
    durationDays: 365,
    price: 99,
    oldPrice: "₹199",
    priceLabel: "₹99",
    albums: 1,
    photos: 100,
    pages: 60,
    watermark: false,
    hdDownload: true,
    badge: "Single Album",
    description: "1 live-link 3D album with music, password & QR",
    features: [
      "1 Live-Link 3D Digital Album",
      "Background Music (MP3 / Presets)",
      "Optional Password Protection",
      "Print-Ready QR Code & Mobile Fit"
    ]
  },
  {
    id: "monthly",
    name: "Creator Monthly",
    tagline: "Up to 3 Live Links / day · Custom MP3",
    duration: "/ mo",
    durationDays: 30,
    price: 199,
    oldPrice: "₹499",
    priceLabel: "₹199",
    popular: true,
    albums: 90,
    photos: 3000,
    pages: Infinity,
    watermark: false,
    hdDownload: true,
    badge: "Most Popular",
    description: "Only ~₹20 / album · Save 60% vs. single pass",
    features: [
      "Up to 3 Live Album Links / day",
      "Custom MP3 / WAV Soundtracks",
      "Client Password Lock on Every Link",
      "WhatsApp Share & Print-Ready QR"
    ]
  },
  {
    id: "yearly",
    name: "Creator Yearly",
    tagline: "All Year · Up to 3 Live Links / day",
    duration: "/ yr",
    durationDays: 365,
    price: 899,
    oldPrice: "₹3,999",
    priceLabel: "₹899",
    popular: false,
    vip: true,
    albums: 1000,
    photos: 30000,
    pages: Infinity,
    watermark: false,
    hdDownload: true,
    badge: "Save 85%",
    description: "Only ~₹7 / album · Save 85% vs. single pass",
    features: [
      "Everything in Monthly (All Year)",
      "Up to 3 Live Album Links / day",
      "Zero-Cut Phone, iPad & Desktop View",
      "Priority Support & Fast Hosting"
    ]
  }
];
const PLAN_MAP = Object.fromEntries(PLANS.map((p) => [p.id, p]));
// Compatibility aliases for existing sessions & old links:
PLAN_MAP.free = PLAN_MAP.single;
PLAN_MAP.trial = PLAN_MAP.single;
PLAN_MAP.starter = PLAN_MAP.single;
PLAN_MAP.pro = PLAN_MAP.monthly;
PLAN_MAP.plus = PLAN_MAP.monthly;
PLAN_MAP.quarterly = PLAN_MAP.monthly;
PLAN_MAP.business = PLAN_MAP.yearly;
PLAN_MAP.unlimited = PLAN_MAP.yearly;

const LAYOUTS = [
  // 12 Professional Wedding Album Layouts from Reference:
  { id: 'fullbleed', name: '1. Full Bleed', slots: 1, hint: 'One big photo across the page' },
  { id: 'classic_spread', name: '2. Classic', slots: 3, hint: 'Clean & simple with border' },
  { id: 'modern_minimal', name: '3. Modern Minimal', slots: 2, hint: 'Elegant & airy with space' },
  { id: 'collage_grid', name: '4. Collage Grid', slots: 5, hint: 'Multiple photos in clean grid' },
  { id: 'magazine_style', name: '5. Magazine Style', slots: 3, hint: 'Stylish & trendy editorial' },
  { id: 'storytelling', name: '6. Storytelling', slots: 3, hint: 'Sequence of timeline moments' },
  { id: 'overlapping_frames', name: '7. Overlapping Frames', slots: 3, hint: 'Creative overlapping polaroids' },
  { id: 'bw_mix', name: '8. Black & White Mix', slots: 4, hint: 'Color & B&W mix layout' },
  { id: 'artistic', name: '9. Artistic / Creative', slots: 2, hint: 'Shapes, brush strokes & script' },
  { id: 'panoramic', name: '10. Panoramic', slots: 1, hint: 'Wide panoramic landscape hero' },
  { id: 'photo_text', name: '11. Photo with Text', slots: 1, hint: 'Hero photo + romantic quote card' },
  { id: 'mixed_layout', name: '12. Mixed Layout', slots: 5, hint: 'Combination of different styles' },

  // Standard classic presets:
  { id: 'single', name: 'Single Photo', slots: 1, hint: 'Standard centered' },
  { id: 'split', name: '50 / 50 Split', slots: 2, hint: 'Two equal vertical columns' },
  { id: 'trio', name: 'Hero + 2 Stack', slots: 3, hint: 'Left hero, right two stacked' },
  { id: 'grid4', name: '4 Photos Grid', slots: 4, hint: '2 × 2 even grid' },
  { id: 'collage5', name: '5 Photos Collage', slots: 5, hint: 'Editorial collage' }
];
const LAYOUT_MAP = Object.fromEntries(LAYOUTS.map((l) => [l.id, l]));

const FONTS = [
  { value: 'Great Vibes', label: 'Great Vibes (Wedding Calligraphy)' },
  { value: 'Playfair Display', label: 'Playfair Display (Luxury Serif)' },
  { value: 'Dancing Script', label: 'Dancing Script (Romantic Cursive)' },
  { value: 'Alex Brush', label: 'Alex Brush (Royal Calligraphy)' },
  { value: 'DM Sans', label: 'DM Sans (Modern Clean)' },
  { value: 'Georgia', label: 'Georgia (Classic Book)' },
  { value: 'Brush Script MT', label: 'Brush Script (Handwritten)' },
  { value: 'Courier New', label: 'Courier (Typewriter)' }
];

const FRAME_SHAPES = [
  { id: 'rect', label: 'Rect', radius: '0px', clip: 'none' },
  { id: 'rounded', label: 'Rounded', radius: '16px', clip: 'none' },
  { id: 'circle', label: 'Circle', radius: '50%', clip: 'none' },
  { id: 'arch', label: 'Arch', radius: '999px 999px 6px 6px', clip: 'none' },
  { id: 'pill', label: 'Pill', radius: '999px', clip: 'none' },
  { id: 'heart', label: 'Heart', radius: '0px', clip: 'polygon(50% 92%, 12% 58%, 4% 38%, 10% 18%, 26% 10%, 42% 16%, 50% 28%, 58% 16%, 74% 10%, 90% 18%, 96% 38%, 88% 58%)' }
];
const FRAME_SHAPE_MAP = Object.fromEntries(FRAME_SHAPES.map((s) => [s.id, s]));

const WEDDING_QUOTE_PRESETS = [
  { title: 'Together Always', text: 'Together Always ♡', font: 'Dancing Script', fontSize: 32, style: 'gold' },
  { title: 'Our Story', text: 'OUR WEDDING STORY\nTwo hearts, One beautiful journey', font: 'Playfair Display', fontSize: 22, style: 'clean' },
  { title: 'Moments That Matter', text: 'Moments that matter ♡', font: 'Alex Brush', fontSize: 34, style: 'clean' },
  { title: 'Story Complete', text: 'You Make My Story Complete ♡', font: 'Dancing Script', fontSize: 28, style: 'gold' },
  { title: 'A Beautiful Chaos', text: 'A Beautiful Chaos ♡', font: 'Alex Brush', fontSize: 34, style: 'clean' },
  { title: 'Forever Together', text: 'To Love, Cherish & Hold\nForever Together', font: 'Playfair Display', fontSize: 22, style: 'clean' }
];

const SCRAPBOOK_THEMES = [
  { id: 'kraft', name: 'Kraft Story', icon: '📜' },
  { id: 'travel', name: 'Travel Diary', icon: '✈️' },
  { id: 'love', name: 'Love Story', icon: '❤' },
  { id: 'birthday', name: 'Celebration', icon: '🎂' },
  { id: 'baby', name: 'Little Moments', icon: '🧸' },
  { id: 'vintage', name: 'Vintage Notes', icon: '📷' }
];
const ALBUM_TEMPLATES = [
  { id: 'wedding', name: 'Wedding (16:9 HD)', eventType: 'Wedding', storyMode: true, theme: 'love', coverStyle: 'photo', icon: '💍', sizeStyle: '16x9', aspectRatio: '16/9', hint: '16:9 HD Widescreen Spread' },
  { id: 'general', name: 'Classic Album', eventType: 'General', storyMode: false, theme: 'kraft', coverStyle: 'photo', icon: '📖', sizeStyle: '16x9', aspectRatio: '16/9', hint: '16:9 Standard Widescreen' },
  { id: 'birthday', name: 'Birthday', eventType: 'Birthday', storyMode: true, theme: 'birthday', coverStyle: 'photo', icon: '🎂', sizeStyle: '16x9', aspectRatio: '16/9' },
  { id: 'baby', name: 'Baby First Year', eventType: 'Baby', storyMode: true, theme: 'baby', coverStyle: 'minimal', icon: '🧸', sizeStyle: '16x9', aspectRatio: '16/9' },
  { id: 'travel', name: 'Travel Story', eventType: 'Travel', storyMode: true, theme: 'travel', coverStyle: 'photo', icon: '✈️', sizeStyle: '16x9', aspectRatio: '16/9' },
  { id: 'family', name: 'Family Heritage', eventType: 'Family', storyMode: true, theme: 'kraft', coverStyle: 'photo', icon: '❤', sizeStyle: '16x9', aspectRatio: '16/9' }
];

const ALBUM_SIZES = [
  {
    id: '16x9',
    name: '16 : 9 Widescreen',
    title: '16 : 9 HD Widescreen Spread',
    spread: '16 : 9 Widescreen HD Spread',
    leaf: '16 : 9 HD Leaf',
    aspectRatio: '16/9',
    ratioValue: 16 / 9,
    resolution: '1920 × 1080 px (16:9 HD)',
    badge: '★ 16:9 HD Recommended',
    recommended: true,
    hint: 'Ultra-wide cinematic 16:9 HD digital & print format'
  },
  {
    id: '12x36',
    name: '12 × 36 inch (16:9 Widescreen)',
    title: '12 × 36" HD Wedding Spread',
    spread: '36 × 12" Spread',
    leaf: '18 × 12" Leaf',
    aspectRatio: '16/9',
    ratioValue: 16 / 9,
    resolution: '1920 × 1080 px (16:9 HD)',
    badge: 'Classic Wedding',
    recommended: false,
    hint: 'Karizma & Canvera standard Indian wedding format'
  },
  {
    id: '12x30',
    name: '12 × 30 inch',
    title: '12 × 30" Medium Spread',
    spread: '30 × 12" Spread',
    leaf: '15 × 12" Leaf',
    aspectRatio: '16/9',
    ratioValue: 16 / 9,
    resolution: '1600 × 900 px (16:9 Spread)',
    badge: 'Compact Wedding',
    recommended: false,
    hint: 'Ideal for reception, sangeet & ring ceremony'
  },
  {
    id: '12x12',
    name: '12 × 12 inch',
    title: '12 × 12" Square Book',
    spread: '24 × 12" Spread',
    leaf: '12 × 12" Square',
    aspectRatio: '1/1',
    ratioValue: 1.0,
    resolution: '1200 × 1200 px (1:1 Square)',
    badge: 'Coffee Table Book',
    recommended: false,
    hint: 'Modern square candid & luxury coffee table book'
  },
  {
    id: '10x14',
    name: '10 × 14 inch',
    title: '10 × 14" Classic Landscape',
    spread: '28 × 10" Spread',
    leaf: '14 × 10" Leaf',
    aspectRatio: '16/9',
    ratioValue: 16 / 9,
    resolution: '1600 × 900 px (16:9 Landscape)',
    badge: 'Classic Storybook',
    recommended: false,
    hint: 'Pre-wedding, family heritage & portrait albums'
  },
  {
    id: '8x12',
    name: '8 × 12 inch',
    title: '8 × 12" Pocket / Mini',
    spread: '16 × 12" Spread',
    leaf: '12 × 8" Pocket',
    aspectRatio: '16/9',
    ratioValue: 16 / 9,
    resolution: '1280 × 720 px (16:9 720p HD)',
    badge: 'Mini Gift Book',
    recommended: false,
    hint: 'Gift copy for parents, bridesmaids & travel'
  }
];
const ALBUM_SIZE_MAP = Object.fromEntries(ALBUM_SIZES.map((s) => [s.id, s]));
const SCRAPBOOK_STICKERS = ['✨', '❤', '★', '📍', '🌿', '🎈', '✈️', '📷'];
const FRAME_STYLES = [
  { id: 'polaroid', name: 'Polaroid' },
  { id: 'tape', name: 'Tape' },
  { id: 'torn', name: 'Torn Paper' },
  { id: 'soft', name: 'Soft Frame' }
];

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function dbGet(key) {
  let localVal = null;
  try {
    const db = await openDb();
    localVal = await new Promise((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch { /* fallback to dev sync */ }

  if (import.meta.env.DEV && !isBackendConfigured) {
    try {
      const isPublic = String(key).startsWith(PUBLIC_PREFIX);
      if (isPublic || !localVal) {
        const res = await fetch(`/__flipora_sync/kv?key=${encodeURIComponent(key)}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data?.value != null) {
            try {
              const db = await openDb();
              await new Promise((resolve, reject) => {
                const tx = db.transaction(STORE, 'readwrite');
                tx.objectStore(STORE).put(data.value, key);
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
              });
            } catch { /* ignore cache write errors */ }
            return data.value;
          }
        }
      }
      // If local IndexedDB already has albums created earlier on localhost, push once to LAN store
      if (localVal && !isPublic) {
        fetch('/__flipora_sync/kv', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, value: localVal })
        }).catch(() => {});
      }
    } catch { /* ignore offline sync errors */ }
  }
  return localVal;
}
async function dbSet(key, value) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch { /* still mirror to dev sync */ }

  if (import.meta.env.DEV && !isBackendConfigured) {
    fetch('/__flipora_sync/kv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value })
    }).catch(() => {});
  }
}

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const photoAdjust = (photo) => {
  const legacyX = Number(photo?.focusX);
  const legacyY = Number(photo?.focusY);
  const defaultPanX = Number.isFinite(photo?.panX) ? Number(photo.panX) : (Number.isFinite(legacyX) ? (legacyX - 50) : 0);
  const defaultPanY = Number.isFinite(photo?.panY) ? Number(photo.panY) : (Number.isFinite(legacyY) ? (legacyY - 50) : 0);
  return {
    zoom: clamp(Number(photo?.zoom) || 1, 0.3, 3.5),
    panX: clamp(defaultPanX, -150, 150),
    panY: clamp(defaultPanY, -150, 150),
    focusX: clamp(Number.isFinite(legacyX) ? legacyX : 50, 0, 100),
    focusY: clamp(Number.isFinite(legacyY) ? legacyY : 50, 0, 100),
    rotation: ((Number(photo?.rotation) || 0) % 360 + 360) % 360,
    flipX: Boolean(photo?.flipX),
    flipY: Boolean(photo?.flipY),
    brightness: clamp(Number.isFinite(Number(photo?.brightness)) ? Number(photo.brightness) : 100, 50, 150),
    contrast: clamp(Number.isFinite(Number(photo?.contrast)) ? Number(photo.contrast) : 100, 50, 150),
    saturation: clamp(Number.isFinite(Number(photo?.saturation)) ? Number(photo.saturation) : 100, 0, 200),
    sepia: clamp(Number.isFinite(Number(photo?.sepia)) ? Number(photo.sepia) : 0, 0, 100),
    grayscale: clamp(Number.isFinite(Number(photo?.grayscale)) ? Number(photo.grayscale) : 0, 0, 100),
    opacity: clamp(Number.isFinite(Number(photo?.opacity)) ? Number(photo.opacity) : 100, 10, 100),
    borderWidth: clamp(Number.isFinite(Number(photo?.borderWidth)) ? Number(photo.borderWidth) : 0, 0, 24),
    borderColor: photo?.borderColor || '#ffffff',
    radius: clamp(Number.isFinite(Number(photo?.radius)) ? Number(photo.radius) : 0, 0, 120),
    shadow: Boolean(photo?.shadow),
    framePreset: photo?.framePreset || 'none',
    filterPreset: photo?.filterPreset || 'original',
    fitMode: photo?.fitMode === 'contain' ? 'contain' : 'cover'
  };
};

const PHOTO_FILTER_PRESETS = [
  { id: 'original', label: 'Original', values: { brightness: 100, contrast: 100, saturation: 100, sepia: 0, grayscale: 0 } },
  { id: 'warm', label: 'Warm', values: { brightness: 104, contrast: 105, saturation: 118, sepia: 22, grayscale: 0 } },
  { id: 'cool', label: 'Cool', values: { brightness: 102, contrast: 106, saturation: 88, sepia: 0, grayscale: 0 } },
  { id: 'bw', label: 'B&W', values: { brightness: 104, contrast: 118, saturation: 0, sepia: 0, grayscale: 100 } },
  { id: 'sepia', label: 'Sepia', values: { brightness: 102, contrast: 104, saturation: 70, sepia: 72, grayscale: 0 } },
  { id: 'vintage', label: 'Vintage', values: { brightness: 96, contrast: 92, saturation: 78, sepia: 36, grayscale: 0 } },
  { id: 'vivid', label: 'Vivid', values: { brightness: 104, contrast: 114, saturation: 138, sepia: 0, grayscale: 0 } },
  { id: 'matte', label: 'Matte', values: { brightness: 108, contrast: 84, saturation: 86, sepia: 10, grayscale: 0 } }
];

const PHOTO_FRAME_PRESETS = [
  { id: 'none', label: 'Clean', values: { framePreset: 'none', borderWidth: 0, borderColor: '#ffffff', radius: 0, shadow: false } },
  { id: 'white', label: 'Matte', values: { framePreset: 'white', borderWidth: 8, borderColor: '#ffffff', radius: 2, shadow: true } },
  { id: 'polaroid', label: 'Polaroid', values: { framePreset: 'polaroid', borderWidth: 8, borderColor: '#fffdf9', radius: 4, shadow: true } },
  { id: 'rounded', label: 'Rounded', values: { framePreset: 'rounded', borderWidth: 0, borderColor: '#ffffff', radius: 18, shadow: true } },
  { id: 'circle', label: 'Oval', values: { framePreset: 'circle', borderWidth: 4, borderColor: '#ffffff', radius: 120, shadow: true } },
  { id: 'gold', label: 'Gold', values: { framePreset: 'gold', borderWidth: 7, borderColor: '#c9a252', radius: 2, shadow: true } },
  { id: 'dark', label: 'Studio', values: { framePreset: 'dark', borderWidth: 8, borderColor: '#1e1916', radius: 2, shadow: true } }
];

const buildPhotoFilter = (adjust) => {
  const parts = [];
  if (adjust.brightness !== 100) parts.push(`brightness(${adjust.brightness}%)`);
  if (adjust.contrast !== 100) parts.push(`contrast(${adjust.contrast}%)`);
  if (adjust.saturation !== 100) parts.push(`saturate(${adjust.saturation}%)`);
  if (adjust.sepia > 0) parts.push(`sepia(${adjust.sepia}%)`);
  if (adjust.grayscale > 0) parts.push(`grayscale(${adjust.grayscale}%)`);
  return parts.length ? parts.join(' ') : undefined;
};
const fileSignature = (file) => `${file.name}::${file.size}::${file.lastModified}`;
const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});
const imageDimensions = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve({ width: img.naturalWidth || 0, height: img.naturalHeight || 0 });
  img.onerror = () => resolve({ width: 0, height: 0 });
  img.src = src;
});

// Lightweight Ambient Audio Melody Synthesizer using Web Audio API
function generateMelodyWav(notes, sampleRate = 22050, noteDuration = 0.55) {
  const numSamples = Math.floor(sampleRate * noteDuration * notes.length);
  const buffer = new Float32Array(numSamples);
  notes.forEach((freq, noteIdx) => {
    const startSample = Math.floor(noteIdx * noteDuration * sampleRate);
    const endSample = Math.min(numSamples, Math.floor((noteIdx + 1) * noteDuration * sampleRate));
    for (let i = startSample; i < endSample; i++) {
      const t = (i - startSample) / sampleRate;
      const env = Math.exp(-t * 3.8);
      const sample = (Math.sin(2 * Math.PI * freq * t) * 0.7 + Math.sin(4 * Math.PI * freq * t) * 0.3) * env * 0.45;
      buffer[i] = sample;
    }
  });

  const wavHeader = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(wavHeader);
  const writeStr = (offset, str) => { for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, buffer[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    offset += 2;
  }
  const blob = new Blob([view], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

let _presetTracksCache = null;
function getPresetAudioTracks() {
  if (_presetTracksCache) return _presetTracksCache;
  try {
    const romanticPiano = generateMelodyWav([261.63, 329.63, 392.00, 493.88, 523.25, 392.00, 329.63, 261.63, 293.66, 349.23, 440.00, 523.25, 440.00, 349.23, 293.66, 261.63]);
    const acousticMemories = generateMelodyWav([329.63, 392.00, 440.00, 523.25, 587.33, 523.25, 440.00, 392.00, 329.63, 261.63, 293.66, 329.63, 392.00, 329.63, 293.66, 261.63]);
    const celebrationJoy = generateMelodyWav([523.25, 587.33, 659.25, 783.99, 659.25, 783.99, 880.00, 1046.50, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 523.25, 523.25], 22050, 0.4);
    const sweetLullaby = generateMelodyWav([392.00, 329.63, 261.63, 329.63, 392.00, 440.00, 392.00, 329.63, 261.63, 293.66, 329.63, 293.66, 261.63], 22050, 0.65);

    _presetTracksCache = [
      { id: 'preset-romantic-piano', name: 'Romantic Piano Harmony', tag: 'Wedding & Love • Gentle Piano', src: romanticPiano },
      { id: 'preset-acoustic-memories', name: 'Acoustic Memories', tag: 'Family & Travel • Warm Guitar', src: acousticMemories },
      { id: 'preset-celebration-joy', name: 'Celebration & Joy', tag: 'Birthday & Party • Upbeat Melody', src: celebrationJoy },
      { id: 'preset-sweet-lullaby', name: 'Peaceful Music Box', tag: 'Baby & Kids • Sweet Chimes', src: sweetLullaby }
    ];
  } catch (err) {
    console.error('Audio presets generation failed:', err);
    _presetTracksCache = [];
  }
  return _presetTracksCache;
}

function readUsers() {
  try { return JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || '[]'); } catch { return []; }
}
function writeUsers(users) {
  localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
  if (import.meta.env.DEV && !isBackendConfigured) {
    fetch('/__flipora_sync/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(users)
    }).catch(() => {});
  }
}
async function syncUsersWithDevServer() {
  const local = readUsers();
  if (!import.meta.env.DEV || isBackendConfigured) return local;
  try {
    const res = await fetch('/__flipora_sync/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(local)
    });
    if (res.ok) {
      const merged = await res.json();
      if (Array.isArray(merged)) {
        localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(merged));
        return merged;
      }
    }
  } catch { /* ignore */ }
  return local;
}
// Pure-JS SHA-256 fallback so http://<LAN-IP>:5174 produces the EXACT same hash as localhost!
function sha256HexFallback(str) {
  const utf8 = unescape(encodeURIComponent(str));
  const bytes = [];
  for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 0x100000000);
  const lo = bitLen >>> 0;
  bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
  bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const R = (n, x) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < bytes.length; i += 64) {
    const W = new Array(64);
    for (let t = 0; t < 16; t++) {
      W[t] = (bytes[i + t*4] << 24) | (bytes[i + t*4 + 1] << 16) | (bytes[i + t*4 + 2] << 8) | bytes[i + t*4 + 3];
    }
    for (let t = 16; t < 64; t++) {
      const s0 = R(7, W[t-15]) ^ R(18, W[t-15]) ^ (W[t-15] >>> 3);
      const s1 = R(17, W[t-2]) ^ R(19, W[t-2]) ^ (W[t-2] >>> 10);
      W[t] = (W[t-16] + s0 + W[t-7] + s1) | 0;
    }
    let [a,b,c,d,e,f,g,h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = R(6, e) ^ R(11, e) ^ R(25, e);
      const ch = (e & f) ^ (~e & g);
      const T1 = (h + S1 + ch + K[t] + W[t]) | 0;
      const S0 = R(2, a) ^ R(13, a) ^ R(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const T2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + T1) | 0; d = c; c = b; b = a; a = (T1 + T2) | 0;
    }
    H = [(H[0]+a)|0,(H[1]+b)|0,(H[2]+c)|0,(H[3]+d)|0,(H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+h)|0];
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
async function hashPassword(value) {
  if (globalThis.crypto?.subtle) {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return sha256HexFallback(value);
}
function planPrice(plan) {
  if (!plan || plan.price === 0) return 'Free';
  return `₹${plan.price.toLocaleString('en-IN')}`;
}

function blankPage() {
  return {
    id: makeId(), layout: 'fullbleed', slots: [null],
    text: '', font: 'Playfair Display', fontSize: 26, textAlign: 'center', textPosition: 'free', textX: 50, textY: 86,
    textColor: '#2b211a', textStyle: 'clean',
    textBoxes: [],
    musicId: '',
    pageBgColor: '#fffdf9', pageBgImage: '', pageBgBlur: 0, pageBgDim: 20, pageTexture: 'none', pageEffect: 'none', showPageNumber: true, pageNumberPos: 'bottom-right',
    storyMode: false, scrapbookTheme: 'kraft', frameStyle: 'polaroid',
    storyTitle: '', storyDate: '', storyLocation: '', storyNote: '', stickers: [], scrapbookFrames: {}, decorPanels: []
  };
}

function normalizeAlbum(album) {
  const sizeObj = ALBUM_SIZE_MAP[album.sizeStyle] || ALBUM_SIZES[0];
  const sizeStyle = album.sizeStyle || sizeObj.id;
  const sizeName = album.sizeName || sizeObj.name;
  const sizeDimensions = album.sizeDimensions || sizeObj.resolution;
  const aspectRatio = album.aspectRatio || sizeObj.aspectRatio;

  const photos = (album.photos || []).map((p) => ({
    ...p,
    id: p.id || makeId(), src: p.src, name: p.name || 'Photo', createdAt: p.createdAt || Date.now(),
    fileKey: p.fileKey || '', originalSize: Number(p.originalSize) || 0, originalType: p.originalType || '', width: Number(p.width) || 0, height: Number(p.height) || 0,
    ...photoAdjust(p)
  }));
  let musicLibrary = Array.isArray(album.musicLibrary) ? album.musicLibrary : [];
  if (album.audio?.src && !musicLibrary.some((m) => m.src === album.audio.src)) {
    musicLibrary = [{ id: makeId(), name: album.audio.name || 'Album Music', src: album.audio.src }, ...musicLibrary];
  }
  const musicId = album.musicId || musicLibrary[0]?.id || '';
  const musicScope = album.musicScope || 'album';
  if (Array.isArray(album.pages) && album.pages.length) {
    return {
      ...album, sizeStyle, sizeName, sizeDimensions, aspectRatio, photos, musicLibrary, musicId, musicScope,
      pages: album.pages.map((p) => {
        const layout = LAYOUT_MAP[p.layout] ? p.layout : 'fullbleed';
        const baseLen = LAYOUT_MAP[layout].slots;
        const slotCount = p.storyMode && Array.isArray(p.slots) ? p.slots.length : Math.max(baseLen, Array.isArray(p.slots) ? p.slots.length : 0);
        const slots = Array.from({ length: slotCount }, (_, i) => p.slots?.[i] || null);
        let textBoxes = Array.isArray(p.textBoxes) ? p.textBoxes : [];
        if (!textBoxes.length && p.text && p.text.trim()) {
          textBoxes = [{
            id: makeId(),
            text: p.text,
            x: clamp(Number(p.textX) || 50, 4, 96),
            y: clamp(Number(p.textY) || 86, 4, 96),
            font: p.font || 'Playfair Display',
            fontSize: Number(p.fontSize) || 26,
            textAlign: p.textAlign || 'center',
            color: p.textColor || '#2b211a',
            style: p.textStyle || 'clean'
          }];
        }
        return {
          ...blankPage(), ...p, id: p.id || makeId(), layout, slots, textBoxes,
          musicId: p.musicId || (musicScope === 'album' ? musicId : ''),
          text: p.text || (textBoxes[0]?.text || ''),
          textPosition: 'free',
          textX: clamp(Number.isFinite(Number(p.textX)) ? Number(p.textX) : 50, 4, 96),
          textY: clamp(Number.isFinite(Number(p.textY)) ? Number(p.textY) : 86, 4, 96),
          scrapbookFrames: p.scrapbookFrames && typeof p.scrapbookFrames === 'object' ? p.scrapbookFrames : {},
          decorPanels: Array.isArray(p.decorPanels) ? p.decorPanels : []
        };
      })
    };
  }
  const legacyCount = Math.max(1, Number(album.layout) || 1);
  const legacyLayout = legacyCount === 4 ? 'grid4' : legacyCount === 2 ? 'split' : 'single';
  const slotCount = LAYOUT_MAP[legacyLayout].slots;
  const pages = [];
  for (let i = 0; i < photos.length; i += slotCount) {
    pages.push({ ...blankPage(), layout: legacyLayout, musicId, slots: photos.slice(i, i + slotCount).map((p) => p.id) });
  }
  if (!pages.length) pages.push({ ...blankPage(), musicId });
  return { ...album, sizeStyle, sizeName, sizeDimensions, aspectRatio, photos, pages, musicLibrary, musicId, musicScope, cover: album.cover || photos[0]?.src || '', backCover: album.backCover || '', royalStyle: album.royalStyle || 'gold', productionDate: album.productionDate || '', clientPassword: album.clientPassword || '', isPublicFeatured: Boolean(album.isPublicFeatured), shareSlug: album.shareSlug || '' };
}


function LandingPage({ user, onGoDashboard, onLogin, onRegister, onLogout }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeBeat, setActiveBeat] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [shareCode, setShareCode] = useState("");
  const [shareError, setShareError] = useState("");
  const [openFaq, setOpenFaq] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSaved, setNewsletterSaved] = useState(false);
  const [infoModal, setInfoModal] = useState(null);
  const [favCards, setFavCards] = useState({});

  const movieTrackRef = useRef(null);
  const stageRef = useRef(null);
  const autoRafRef = useRef(0);

  const albumCards = [
    { id: "wedding", side: "left", depth: "far", title: "Wedding", sub: "12 Editorial Layouts", img: "/assets/landing/occasion-wedding.jpg", plan: "quarterly" },
    { id: "travel", side: "left", depth: "near", title: "Travel", sub: "16:9 Widescreen", img: "/assets/landing/occasion-travel.jpg", plan: "single" },
    { id: "baby", side: "right", depth: "near", title: "Baby & Kids", sub: "Soft Scrapbook", img: "/assets/landing/occasion-baby.jpg", plan: "trial" },
    { id: "family", side: "right", depth: "far", title: "Family", sub: "Golden Hour Classic", img: "/assets/landing/occasion-family.jpg", plan: "quarterly" }
  ];

  const fallingPhotos = [
    { src: "/assets/landing/occasion-wedding.jpg", id: 1, x: "-14%", delay: 0.0, rot: -16, sz: "74px" },
    { src: "/assets/landing/occasion-travel.jpg", id: 2, x: "10%", delay: 0.08, rot: 14, sz: "68px" },
    { src: "/assets/landing/occasion-baby.jpg", id: 3, x: "-3%", delay: 0.14, rot: -8, sz: "62px" },
    { src: "/assets/landing/occasion-family.jpg", id: 4, x: "20%", delay: 0.2, rot: 22, sz: "58px" },
    { src: "/assets/landing/occasion-birthday.jpg", id: 5, x: "-22%", delay: 0.24, rot: -24, sz: "64px" },
    { src: "/assets/landing/occasion-graduation.jpg", id: 6, x: "4%", delay: 0.3, rot: 11, sz: "60px" },
    { src: "/assets/landing/kids-birthday-cover.jpg", id: 7, x: "-9%", delay: 0.36, rot: -12, sz: "56px" }
  ];

  const faqItems = [
    {
      q: "Can I try Flipora for free?",
      a: "Yes! Our 7-Day Trial is completely free — create 1 album with up to 30 photos, build Canva-style custom frames, add music, and preview in 3D."
    },
    {
      q: "Can I edit frames like Photoshop & Canva?",
      a: "Yes! Resize from all 8 handles, rotate freely with the top knob, switch shapes (Arch, Circle, Heart, Pill, Rounded), upload blurred BG images, and adjust z-index layers."
    },
    {
      q: "Does every page support music?",
      a: "Yes — pick built-in preset melodies or upload your own MP3/audio tracks for the full album or individual pages."
    },
    {
      q: "How do guests open my shared album?",
      a: "Publish once to get a private share link & code. Anyone with the link opens the 3D flipbook directly in their browser — no login required."
    }
  ];

  // Smooth range normalizer [a, b] -> [0, 1]
  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // One continuous 60fps GPU-driven scroll-movie timeline (0.00 -> 1.00)
  useEffect(() => {
    const stage = stageRef.current;
    const track = movieTrackRef.current;
    if (!stage || !track) return undefined;

    let rafId = 0;

    const applyProgress = () => {
      rafId = 0;
      const rect = track.getBoundingClientRect();
      const maxScroll = Math.max(1, rect.height - window.innerHeight);
      const p = clamp(-rect.top / maxScroll, 0, 1);
      setIsScrolled(window.scrollY > 28);

      // Compute eased sub-phase variables
      const explode = easeInOut(seg(p, 0.14, 0.38));         // Album splits apart in 3D!
      const explodeExit = easeInOut(seg(p, 0.42, 0.56));     // Exploded parts slide up/out
      const stream = seg(p, 0.02, 0.58);                     // Photos cascading downward
      const assemble = easeInOut(seg(p, 0.46, 0.68));        // Photos snap into live Wedding Spread
      const assembleExit = easeInOut(seg(p, 0.68, 0.78));    // Spread lifts as curtain wipes
      const curtain = easeInOut(seg(p, 0.69, 0.81));         // Espresso silk curtain wipe
      const reveal = easeInOut(seg(p, 0.79, 0.96));          // Final FIND YOUR ALBUM reveal

      const s = stage.style;
      s.setProperty("--p", p.toFixed(4));
      s.setProperty("--explode", explode.toFixed(4));
      s.setProperty("--explode-exit", explodeExit.toFixed(4));
      s.setProperty("--stream", stream.toFixed(4));
      s.setProperty("--assemble", assemble.toFixed(4));
      s.setProperty("--assemble-exit", assembleExit.toFixed(4));
      s.setProperty("--curtain", curtain.toFixed(4));
      s.setProperty("--reveal", reveal.toFixed(4));

      // Individual photo snap-in progress (staggered like pouring water/building spread!)
      s.setProperty("--snap1", easeOut(seg(p, 0.44, 0.56)).toFixed(4));
      s.setProperty("--snap2", easeOut(seg(p, 0.49, 0.60)).toFixed(4));
      s.setProperty("--snap3", easeOut(seg(p, 0.53, 0.64)).toFixed(4));
      s.setProperty("--snap4", easeOut(seg(p, 0.57, 0.67)).toFixed(4));
      s.setProperty("--title-in", easeOut(seg(p, 0.58, 0.69)).toFixed(4));

      // Active beat indicator
      const beat = p < 0.16 ? 0 : p < 0.44 ? 1 : p < 0.69 ? 2 : p < 0.80 ? 3 : 4;
      setActiveBeat((prev) => (prev === beat ? prev : beat));
      stage.classList.toggle("is-past-intro", p >= 0.38);
      stage.classList.toggle("is-assemble-active", p >= 0.48 && p < 0.72);
      stage.classList.toggle("is-reveal-active", p >= 0.80);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyProgress);
    };

    applyProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Stop auto-play on manual wheel/touch
  useEffect(() => {
    if (!isAutoPlaying) return undefined;
    const stop = () => {
      if (autoRafRef.current) window.cancelAnimationFrame(autoRafRef.current);
      setIsAutoPlaying(false);
    };
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    return () => {
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
    };
  }, [isAutoPlaying]);

  const jumpToBeat = (beatIdx) => {
    const track = movieTrackRef.current;
    if (!track) return;
    const stops = [0, 0.30, 0.60, 0.76, 0.96];
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    window.scrollTo({ top: track.offsetTop + maxScroll * (stops[beatIdx] || 0), behavior: "smooth" });
  };

  // Smooth 1-Click 9-Second Auto-Play Movie Tour (feels just like watching the video!)
  const playMovieTour = () => {
    if (isAutoPlaying) {
      if (autoRafRef.current) window.cancelAnimationFrame(autoRafRef.current);
      setIsAutoPlaying(false);
      return;
    }
    const track = movieTrackRef.current;
    if (!track) return;
    const startTop = track.offsetTop;
    const endTop = startTop + Math.max(1, track.offsetHeight - window.innerHeight);
    const duration = 9200;
    const t0 = performance.now();
    setIsAutoPlaying(true);

    const step = (now) => {
      const t = clamp((now - t0) / duration, 0, 1);
      window.scrollTo(0, startTop + (endTop - startTop) * t);
      if (t < 1) {
        autoRafRef.current = window.requestAnimationFrame(step);
      } else {
        setIsAutoPlaying(false);
      }
    };
    autoRafRef.current = window.requestAnimationFrame(step);
  };

  const scrollTo = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleOpenSharedAlbum = (e) => {
    e.preventDefault();
    const raw = shareCode.trim();
    if (!raw) { setShareError("Paste a share link or code first."); return; }
    let slug = raw;
    if (raw.includes("#/share/")) slug = raw.split("#/share/").pop().split(/[?#]/)[0];
    else if (raw.includes("/share/")) slug = raw.split("/share/").pop().split(/[?#]/)[0];
    slug = slug.replace(/^\/+|\/+$/g, "").trim();
    if (!slug) { setShareError("Invalid share code."); return; }
    setShareError("");
    location.hash = `#/share/${encodeURIComponent(slug)}`;
  };

  const beatLabels = ["Intro", "Explode 3D", "Assemble", "Flip", "Explore"];

  const infoContent = {
    privacy: { title: "Privacy Policy", body: "Your albums stay private by default. Shared links only open for people with your unique URL or code, and we never sell your photos." },
    terms: { title: "Terms of Use", body: "You retain 100% ownership of every photo and caption. Test freely on Trial and upgrade anytime for watermark-free HD PDF export." },
    support: { title: "Help & Support", body: "Need help with custom frames, background blur, music, or sharing? Check the FAQ above or sign in to your studio." }
  };

  return (
    <main className="smv-root">
      {/* Minimal Glass Header (exact POUR / PLAY feel) */}
      <header className={`smv-header ${isScrolled ? "is-scrolled" : ""}`}>
        <div className="smv-header-inner">
          <button className="smv-brand" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Flipora Home">
            <img src="/assets/brand/flipora-logo.png" alt="Flipora" />
          </button>

          <nav className="smv-nav">
            <button onClick={() => jumpToBeat(1)}>3D Layers</button>
            <button onClick={() => jumpToBeat(2)}>Assembly</button>
            <button onClick={() => jumpToBeat(4)}>Albums</button>
            <button onClick={() => scrollTo("smv-pricing")}>Pricing</button>
            <button onClick={() => scrollTo("smv-faq")}>FAQ</button>
          </nav>

          <div className="smv-head-actions">
            <button className={`smv-play-tour ${isAutoPlaying ? "active" : ""}`} onClick={playMovieTour} title="Auto-play scroll animation">
              {isAutoPlaying ? <Pause size={12} /> : <Play size={12} fill="currentColor" />}
              <span>{isAutoPlaying ? "Pause" : "Watch Tour"}</span>
            </button>
            {user ? (
              <button className="smv-pill-dark" onClick={onGoDashboard}>My Studio <ArrowRight size={13} /></button>
            ) : (
              <>
                <button className="smv-link-btn smv-desk" onClick={onLogin}>Log in</button>
                <button className="smv-pill-dark smv-desk" onClick={() => onRegister("trial")}>Sign up</button>
              </>
            )}
            <button className="smv-burger" onClick={() => setMobileMenuOpen((v) => !v)} aria-label="Menu">
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="smv-mobile-menu">
            <button onClick={() => { setMobileMenuOpen(false); jumpToBeat(1); }}>3D Exploded Album</button>
            <button onClick={() => { setMobileMenuOpen(false); jumpToBeat(2); }}>Live Page Assembly</button>
            <button onClick={() => { setMobileMenuOpen(false); jumpToBeat(4); }}>Album Styles</button>
            <button onClick={() => scrollTo("smv-pricing")}>Pricing</button>
            <button onClick={() => scrollTo("smv-faq")}>FAQ</button>
            <div className="smv-mobile-ctas">
              {user ? (
                <button className="smv-pill-dark" onClick={onGoDashboard}>My Studio</button>
              ) : (
                <>
                  <button className="smv-pill-outline" onClick={onLogin}>Log in</button>
                  <button className="smv-pill-dark" onClick={() => onRegister("trial")}>Sign up</button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ===================================================================
          THE CONTINUOUS PINNED 3D SCROLL MOVIE (420vh track -> 1 sticky stage)
          =================================================================== */}
      <section ref={movieTrackRef} className="smv-movie-track" aria-label="Interactive Flipora Scroll Experience">
        <div ref={stageRef} className="smv-sticky-stage">

          {/* Floating Chapter Dot Rail */}
          <div className="smv-beat-rail" aria-label="Scroll chapters">
            {beatLabels.map((lbl, idx) => (
              <button
                key={lbl}
                type="button"
                className={activeBeat === idx ? "active" : ""}
                onClick={() => jumpToBeat(idx)}
                title={lbl}
              >
                <span />
                <em>{lbl}</em>
              </button>
            ))}
          </div>

          {/* ---------------------------------------------------------------
              SCENE 1 & 2: GIANT "FRAME / STORY" + EXPLODED 3D ALBUM ANATOMY
              (Exact mechanical homage to the grinder disassembly at 00:00–00:03!)
              --------------------------------------------------------------- */}
          <div className="smv-scene-12">
            {/* Layer A: Hero words (FRAME / STORY) parting outward */}
            <div className="smv-hero-words" aria-hidden="true">
              <span className="smv-word-left">FRAME</span>
              <span className="smv-word-right">STORY</span>
            </div>

            {/* Layer B: Giant terracotta word ("Craft") revealed behind exploded book */}
            <div className="smv-craft-word" aria-hidden="true">Craft</div>

            {/* Layer C: Cascading glossy photos falling from top into & out of album */}
            <div className="smv-photo-stream" aria-hidden="true">
              {fallingPhotos.map((fp) => (
                <div
                  key={fp.id}
                  className="smv-stream-card"
                  style={{
                    "--fx": fp.x,
                    "--fd": fp.delay,
                    "--frot": `${fp.rot}deg`,
                    "--fsz": fp.sz
                  }}
                >
                  <img src={fp.src} alt="" />
                </div>
              ))}
            </div>

            {/* Layer D: THE 3D EXPLODING FLIPORA HARDCOVER ALBUM */}
            <div className="smv-exploded-book" aria-hidden="true">
              {/* Top Gold Spine Binding Cap (lifts UP!) */}
              <div className="smv-part smv-part-spine">
                <span>FLIPORA · HANDCRAFTED</span>
              </div>

              {/* Left Leather Hardcover Door (slides & swings LEFT!) */}
              <div className="smv-part smv-part-cover-left">
                <div className="smv-cover-window">
                  <img src="/assets/landing/occasion-wedding.jpg" alt="" />
                </div>
                <div className="smv-cover-foil">
                  <small>VOLUME 01</small>
                  <b>Memories</b>
                </div>
                <span className="smv-corner-brass tl" /><span className="smv-corner-brass bl" />
              </div>

              {/* Right Leather Hardcover Door (slides & swings RIGHT!) */}
              <div className="smv-part smv-part-cover-right">
                <div className="smv-cover-window">
                  <img src="/assets/landing/occasion-travel.jpg" alt="" />
                </div>
                <div className="smv-cover-foil">
                  <small>EDITION</small>
                  <b>2026</b>
                </div>
                <span className="smv-corner-brass tr" /><span className="smv-corner-brass br" />
              </div>

              {/* Bottom Cream Page-Stack Depth Block (drops DOWN!) */}
              <div className="smv-part smv-part-stack">
                <span>30+ SILK LAY-FLAT PAGES</span>
              </div>

              {/* 3 Inner Silk Photo Pages (fan out in 3D depth in the center!) */}
              <div className="smv-part smv-part-page-1">
                <img src="/assets/landing/occasion-wedding.jpg" alt="" />
              </div>
              <div className="smv-part smv-part-page-2">
                <img src="/assets/landing/occasion-travel.jpg" alt="" />
              </div>
              <div className="smv-part smv-part-page-3">
                <img src="/assets/landing/occasion-family.jpg" alt="" />
                <div className="smv-core-badge">16:9 HD · 3D</div>
              </div>

              {/* Architectural Exploded Callout Labels */}
              <div className="smv-callout c-spine">GOLD FOIL SPINE</div>
              <div className="smv-callout c-left">LINEN HARDCOVER</div>
              <div className="smv-callout c-right">CANVA FRAMES</div>
              <div className="smv-callout c-bottom">PER-PAGE MUSIC</div>
            </div>

            {/* Layer E: Hero Intro Bottom Copy */}
            <div className="smv-intro-footer">
              <div className="smv-intro-copy">
                <span className="smv-eyebrow">PREMIUM · 3D ALBUMS</span>
                <p>Watch your memories unfold — custom frames, silky 3D page turns, blur backgrounds &amp; music in one effortless studio.</p>
                <div className="smv-intro-btns">
                  <button className="smv-pill-dark lg" onClick={user ? onGoDashboard : () => onRegister("trial")}>
                    {user ? "Open Studio" : "Create Album"} <ArrowRight size={14} />
                  </button>
                  <button className="smv-pill-outline lg" onClick={playMovieTour}>
                    <Play size={12} fill="currentColor" /> Play Animation
                  </button>
                </div>
              </div>
              <button className="smv-scroll-arrow" onClick={() => jumpToBeat(1)} aria-label="Scroll to see explosion">
                <span>Scroll</span>
                <ArrowRight size={18} />
              </button>
            </div>
          </div>

          {/* ---------------------------------------------------------------
              SCENE 3: LIVE SPREAD ASSEMBLY (photos snap into Wedding Strip!)
              (Homage to pouring coffee into dripper at 00:04–00:06!)
              --------------------------------------------------------------- */}
          <div className="smv-scene-3">
            <div className="smv-s3-bg-word" aria-hidden="true">Design</div>
            <div className="smv-s3-header">
              <span className="smv-eyebrow">FEATURE · LIVE BUILD</span>
              <h2>ASSEMBLE <ArrowRight size={22} /></h2>
            </div>

            <div className="smv-assembly-board">
              {/* Left Full-bleed Hero snaps in */}
              <div className="smv-asm-slot smv-asm-hero">
                <img src="/assets/landing/occasion-wedding.jpg" alt="Hero photo" />
                <div className="smv-asm-vignette" />
                <div className="smv-asm-title">
                  <b>Happy Wedding</b>
                  <small>OLIVIA &amp; DANIEL · 2026</small>
                </div>
              </div>

              {/* Right Stone Strip Panel + 3 photos snap in one-by-one! */}
              <div className="smv-asm-strip">
                <span className="smv-asm-strip-head">HAPPY WEDDING</span>
                <div className="smv-asm-tile t1"><img src="/assets/landing/occasion-family.jpg" alt="" /></div>
                <div className="smv-asm-tile t2"><img src="/assets/landing/occasion-travel.jpg" alt="" /></div>
                <div className="smv-asm-tile t3"><img src="/assets/landing/occasion-baby.jpg" alt="" /></div>
                <span className="smv-asm-strip-foot">Forever begins today.</span>
              </div>
            </div>

            <div className="smv-asm-legend">
              <span className="s1">01 Hero Cover</span>
              <span className="s2">02 Strip Panel</span>
              <span className="s3">03 Stacked Photos</span>
              <span className="s4">04 Calligraphy Title</span>
              <button type="button" className="smv-asm-try" onClick={user ? onGoDashboard : () => onRegister("trial")}>
                Build This Layout <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* ---------------------------------------------------------------
              SCENE 4: DEEP ESPRESSO SILK CURTAIN WIPE ("FLIP")
              (Homage to liquid espresso transition at 00:07!)
              --------------------------------------------------------------- */}
          <div className="smv-scene-4">
            <div className="smv-curtain-ribbon" aria-hidden="true" />
            <div className="smv-curtain-sheen" aria-hidden="true" />
            <div className="smv-s4-content">
              <span className="smv-eyebrow light">3D EXPERIENCE</span>
              <h2 className="smv-s4-word">FLIP</h2>
              <p>Smooth silk page turns, ambient soundtracks, and private share links.</p>
              <div className="smv-s4-strip">
                <img src="/assets/landing/occasion-wedding.jpg" alt="" />
                <img src="/assets/landing/occasion-family.jpg" alt="" />
                <img src="/assets/landing/occasion-travel.jpg" alt="" />
                <img src="/assets/landing/occasion-baby.jpg" alt="" />
              </div>
              <div className="smv-s4-pills">
                <span><BookOpen size={13} /> 3D Page Curl</span>
                <span><Music size={13} /> Music Studio</span>
                <span><Link2 size={13} /> Share Links</span>
              </div>
            </div>
          </div>

          {/* ---------------------------------------------------------------
              SCENE 5: "FIND YOUR PERFECT ALBUM" — CLEAN SYMMETRICAL REVEAL
              (Exact visual match to 00:08–00:09 of the reference video!)
              --------------------------------------------------------------- */}
          <div className="smv-scene-5">
            <div className="smv-sunbeam" aria-hidden="true" />
            <div className="smv-s5-top">
              <h2>
                FIND<br />
                YOUR <em>PERFECT</em><br />
                ALBUM
              </h2>
              <button className="smv-pill-dark lg" onClick={user ? onGoDashboard : () => onRegister("trial")}>
                Create Now <ArrowRight size={14} />
              </button>
            </div>

            <div className="smv-s5-stage">
              {/* Left 2 Clean Floating Cards (far + near, NO ugly pile-up!) */}
              <div className="smv-s5-wing left">
                {albumCards.filter((c) => c.side === "left").map((card) => (
                  <article key={card.id} className={`smv-s5-card ${card.depth}`}>
                    <button
                      type="button"
                      className={`smv-fav ${favCards[card.id] ? "on" : ""}`}
                      onClick={() => setFavCards((p) => ({ ...p, [card.id]: !p[card.id] }))}
                      aria-label="Favorite"
                    >
                      <Heart size={12} fill={favCards[card.id] ? "currentColor" : "none"} />
                    </button>
                    <img src={card.img} alt={card.title} />
                    <strong>{card.title}</strong>
                    <small>{card.sub}</small>
                    <button className="smv-card-cta" onClick={user ? onGoDashboard : () => onRegister(card.plan)}>
                      Create
                    </button>
                  </article>
                ))}
              </div>

              {/* Center Sunlit Stacked Hardcover Albums (matches ceramic cup at 00:09!) */}
              <div className="smv-s5-center">
                <img src="/assets/landing/stacked-books-banner.jpg" alt="Luxury stacked photo albums" />
              </div>

              {/* Right 2 Clean Floating Cards */}
              <div className="smv-s5-wing right">
                {albumCards.filter((c) => c.side === "right").map((card) => (
                  <article key={card.id} className={`smv-s5-card ${card.depth}`}>
                    <button
                      type="button"
                      className={`smv-fav ${favCards[card.id] ? "on" : ""}`}
                      onClick={() => setFavCards((p) => ({ ...p, [card.id]: !p[card.id] }))}
                      aria-label="Favorite"
                    >
                      <Heart size={12} fill={favCards[card.id] ? "currentColor" : "none"} />
                    </button>
                    <img src={card.img} alt={card.title} />
                    <strong>{card.title}</strong>
                    <small>{card.sub}</small>
                    <button className="smv-card-cta" onClick={user ? onGoDashboard : () => onRegister(card.plan)}>
                      Create
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ===================================================================
          CLEAN BELOW-THE-FOLD: GUEST SHARE, REAL INR PRICING, FAQ, FOOTER
          =================================================================== */}
      <section className="fp3-share-section">
        <div className="fp3-share-card">
          <div>
            <span className="fp3-micro-label"><Link2 size={12} /> GUEST ACCESS</span>
            <h3>Have a Share Code? Open It Instantly</h3>
            <p>Paste a Flipora link or code — opens the 3D flipbook with zero sign-up needed.</p>
          </div>
          <form className="fp3-share-form" onSubmit={handleOpenSharedAlbum}>
            <input
              type="text"
              value={shareCode}
              onChange={(e) => { setShareCode(e.target.value); if (shareError) setShareError(""); }}
              placeholder="Paste share link or code..."
              aria-label="Share link or code"
            />
            <button type="submit" className="fp3-pill-dark">Open <ArrowRight size={14} /></button>
          </form>
          {shareError && <p className="fp3-share-err">{shareError}</p>}
        </div>
      </section>

      <section id="smv-pricing" className="fp3-pricing-section">
        <div className="fp3-section-head">
          <span className="fp3-micro-label">SIMPLE &amp; TRANSPARENT</span>
          <h2>Choose Your Studio Plan</h2>
          <p>Start free with our 7-day trial — upgrade anytime for watermark-free HD PDF export.</p>
        </div>

        <div className="fp3-price-grid">
          {PLANS.map((plan) => (
            <article key={plan.id} className={`fp3-price-card ${plan.popular ? "is-popular" : ""} ${plan.vip ? "is-vip" : ""}`}>
              {plan.badge && <span className={`fp3-plan-badge ${plan.popular ? "popular" : plan.vip ? "vip" : ""}`}>{plan.badge}</span>}
              <h3>{plan.name}</h3>
              <p className="fp3-plan-tag">{plan.tagline}</p>
              <div className="fp3-price-row">
                <strong>{plan.priceLabel}</strong>
                <span>/ {plan.duration}</span>
              </div>
              <div className="fp3-limit-chip">
                {plan.albums} {plan.albums === 1 ? "Album" : "Albums"} · {plan.photos} Photos · {plan.pages === Infinity ? "Unlimited pages" : `${plan.pages} pages`}
              </div>
              <ul>
                {plan.features.map((f) => (
                  <li key={f}><Check size={14} /> {f}</li>
                ))}
              </ul>
              <button
                className={plan.popular ? "fp3-pill-accent full" : "fp3-pill-outline full"}
                onClick={() => (user ? onGoDashboard() : onRegister(plan.id))}
              >
                {plan.price === 0 ? "Start Free Trial" : `Choose ${plan.name}`}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section id="smv-faq" className="fp3-faq-section">
        <div className="fp3-faq-grid">
          <div>
            <span className="fp3-micro-label">FAQ</span>
            <h2>Quick Answers</h2>
            <p>Everything you need before crafting your first Flipora album.</p>
          </div>
          <div className="fp3-faq-list">
            {faqItems.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className={`fp3-faq-item ${isOpen ? "is-open" : ""}`}>
                  <button type="button" onClick={() => setOpenFaq(isOpen ? -1 : idx)} aria-expanded={isOpen}>
                    <span>{item.q}</span>
                    <ChevronDown size={17} />
                  </button>
                  {isOpen && <div className="fp3-faq-ans">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="fp3-footer">
        <div className="fp3-footer-top">
          <div className="fp3-foot-brand">
            <img src="/assets/brand/flipora-logo.png" alt="Flipora" />
            <p>Digital 3D photo albums crafted with Canva &amp; Photoshop precision.</p>
          </div>
          <div className="fp3-foot-col">
            <h5>Experience</h5>
            <button onClick={() => jumpToBeat(1)}>3D Exploded Album</button>
            <button onClick={() => jumpToBeat(2)}>Live Assembly</button>
            <button onClick={() => jumpToBeat(4)}>Album Styles</button>
            <button onClick={playMovieTour}>Watch Tour</button>
          </div>
          <div className="fp3-foot-col">
            <h5>Account</h5>
            <button onClick={user ? onGoDashboard : onLogin}>{user ? "My Studio" : "Log in"}</button>
            <button onClick={user ? onGoDashboard : () => onRegister("trial")}>Sign up</button>
            <button onClick={() => scrollTo("smv-pricing")}>Pricing</button>
            <button onClick={() => setInfoModal("support")}>Support</button>
          </div>
          <div className="fp3-foot-news">
            <h5>Template Drops</h5>
            <p>New wedding &amp; storybook themes right in your inbox.</p>
            {newsletterSaved ? (
              <div className="fp3-news-ok"><CheckCircle2 size={15} /> Subscribed!</div>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); if (newsletterEmail.trim()) { setNewsletterSaved(true); setNewsletterEmail(""); } }}>
                <input type="email" value={newsletterEmail} onChange={(e) => setNewsletterEmail(e.target.value)} placeholder="Your email" required />
                <button type="submit" aria-label="Subscribe"><Send size={14} /></button>
              </form>
            )}
          </div>
        </div>
        <div className="fp3-footer-bottom">
          <span>© 2026 Flipora. All rights reserved.</span>
          <div className="fp3-legal">
            <button onClick={() => setInfoModal("privacy")}>Privacy</button>
            <span>·</span>
            <button onClick={() => setInfoModal("terms")}>Terms</button>
            <span>·</span>
            <button onClick={() => setInfoModal("support")}>Support</button>
          </div>
        </div>
      </footer>

      {infoModal && infoContent[infoModal] && (
        <div className="lp2-modal-backdrop" onMouseDown={() => setInfoModal(null)} role="dialog" aria-modal="true">
          <div className="lp2-info-modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="lp2-demo-head">
              <h3>{infoContent[infoModal].title}</h3>
              <button className="lp2-modal-close" onClick={() => setInfoModal(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <p className="lp2-info-body">{infoContent[infoModal].body}</p>
            <div className="lp2-info-actions">
              <button className="fp3-pill-dark" onClick={() => setInfoModal(null)}>Got it</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function AuthScreen({ onAuthenticated, initialMode = 'login', initialPlan = 'free', resetToken = '', onRecoveryComplete, onBack }) {
  const savedLogin = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(REMEMBER_LOGIN_KEY) || 'null'); } catch { return null; }
  }, []);
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState(savedLogin?.email || '');
  const [password, setPassword] = useState(isBackendConfigured ? '' : (savedLogin?.password || ''));
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [rememberLogin, setRememberLogin] = useState(Boolean(savedLogin?.email));
  const [plan, setPlan] = useState(initialPlan);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { setMode(initialMode); }, [initialMode]);

  const resetMessages = () => { setError(''); setMessage(''); };

  const submit = async (e) => {
    e.preventDefault(); resetMessages(); setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();

      if (isBackendConfigured) {
        if (mode === 'forgot') {
          if (!cleanEmail) throw new Error('Please enter your email.');
          const result = await sendPasswordResetBackend(cleanEmail);
          if (result?.debugResetUrl) setMessage(`Development reset link: ${result.debugResetUrl}`);
          else setMessage(result?.message || 'Password reset link has been sent to your email. Open the link to set a new password.');
          return;
        }
        if (mode === 'recovery') {
          if (password.length < 6) throw new Error('New password must be at least 6 characters.');
          if (password !== confirm) throw new Error('Passwords do not match.');
          if (!resetToken) throw new Error('Reset link is invalid. Please request a new link from Forgot Password.');
          await updatePasswordBackend(password, resetToken);
          await signOutBackend().catch(() => { });
          setPassword(''); setConfirm(''); setMode('login');
          setMessage('Password updated successfully. Please log in with your new password.');
          onRecoveryComplete?.();
          return;
        }
        if (!cleanEmail || !password) throw new Error('Please enter your email and password.');
        if (mode === 'login') {
          const user = await signInBackend(cleanEmail, password);
          if (rememberLogin) localStorage.setItem(REMEMBER_LOGIN_KEY, JSON.stringify({ email: cleanEmail }));
          else localStorage.removeItem(REMEMBER_LOGIN_KEY);
          onAuthenticated(user);
          return;
        }
        if (!name.trim()) throw new Error('Please enter your name.');
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        if (password !== confirm) throw new Error('Passwords do not match.');
        const result = await signUpBackend({ name: name.trim(), email: cleanEmail, password, plan });
        if (result.emailConfirmationRequired) {
          setMode('login'); setPassword(''); setConfirm('');
          setMessage('Account created successfully. Please check your confirmation email to verify, then log in.');
          return;
        }
        onAuthenticated(result.user);
        return;
      }

      // Local prototype fallback when VITE_LOCAL_ONLY=true (auto-synced across localhost & LAN IP!).
      if (!cleanEmail || !password) throw new Error('Please enter your email and password.');
      const users = await syncUsersWithDevServer();
      if (mode === 'forgot') {
        if (password.length < 6) throw new Error('New password must be at least 6 characters.');
        if (password !== confirm) throw new Error('Passwords do not match.');
        const index = users.findIndex((u) => u.email === cleanEmail);
        if (index < 0) throw new Error('No account found with this email.');
        const passwordHash = await hashPassword(password);
        const next = [...users]; next[index] = { ...next[index], passwordHash, passwordUpdatedAt: Date.now() };
        writeUsers(next); setMode('login'); setPassword(''); setConfirm(''); setShowPassword(false); setShowConfirm(false);
        setMessage('Password reset successfully. Please log in with your new password.');
        return;
      }
      const passwordHash = await hashPassword(password);
      if (mode === 'login') {
        const found = users.find((u) => u.email === cleanEmail && u.passwordHash === passwordHash);
        if (!found) throw new Error('Incorrect email or password.');
        if (rememberLogin) localStorage.setItem(REMEMBER_LOGIN_KEY, JSON.stringify({ email: cleanEmail, password }));
        else localStorage.removeItem(REMEMBER_LOGIN_KEY);
        onAuthenticated(found); return;
      }
      if (!name.trim()) throw new Error('Please enter your name.');
      if (password.length < 6) throw new Error('Password must be at least 6 characters.');
      if (password !== confirm) throw new Error('Passwords do not match.');
      if (users.some((u) => u.email === cleanEmail)) throw new Error('An account is already registered with this email.');
      const user = { id: makeId(), name: name.trim(), email: cleanEmail, passwordHash, plan, createdAt: Date.now() };
      writeUsers([...users, user]); onAuthenticated(user);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally { setBusy(false); }
  };

  const title = mode === 'login' ? 'Welcome back' : mode === 'forgot' ? 'Reset your password' : mode === 'recovery' ? 'Choose a new password' : 'Create your account';
  const subtitle = mode === 'login'
    ? 'Continue creating your albums.'
    : mode === 'forgot'
      ? (isBackendConfigured ? 'Enter your registered email. We will send you a secure reset link.' : 'Enter your registered email and choose a new password.')
      : mode === 'recovery'
        ? 'Enter and confirm your new password.'
        : 'Choose a plan and start designing.';
  const showNameField = mode === 'register';
  const showPasswordField = !(isBackendConfigured && mode === 'forgot');
  const showConfirmField = mode === 'register' || mode === 'recovery' || (!isBackendConfigured && mode === 'forgot');
  const buttonLabel = mode === 'login' ? 'Log In' : mode === 'forgot' ? (isBackendConfigured ? 'Send Reset Link' : 'Reset Password') : mode === 'recovery' ? 'Update Password' : 'Create Account';

  return <div className="auth-page-wrapper fa-shell">
    <div className="fa-bg-grid" aria-hidden="true" />
    <div className="fa-bg-orb one" aria-hidden="true" />
    <div className="fa-bg-orb two" aria-hidden="true" />

    <main className="fa-container">
      {/* Left Luxury Editorial Showcase */}
      <section className="fa-showcase">
        <div className="fa-brand-row">
          <button type="button" className="fa-logo-pill" onClick={onBack}>
            <img src="/assets/brand/flipora-logo.png" alt="Flipora" />
          </button>
          {onBack && (
            <button type="button" className="fa-back-pill" onClick={onBack}>
              <ArrowLeft size={14} /> Home
            </button>
          )}
        </div>

        <div className="fa-copy">
          <span className="fa-eyebrow"><Share2 size={12} /> LIVE-LINK 3D ALBUMS</span>
          <h1>One Link.<br />Every Page in <em>3D Motion.</em></h1>
          <p>Upload your ready album sheets, add music and a client password, and share one smooth live link across phone, iPad, and desktop.</p>
        </div>

        <div className="fa-preview-card">
          <img src="/assets/landing/occasion-wedding.jpg" alt="Flipora 3D wedding album preview" />
          <div className="fa-preview-spine" aria-hidden="true" />
          <div className="fa-preview-bar">
            <span><Check size={13} /> 3D Corner Flip</span>
            <span><Music size={13} /> Synced Music</span>
            <span><Lock size={13} /> Password Gate</span>
          </div>
        </div>
      </section>

      {/* Right Glass Auth Card */}
      <section className="fa-form-col">
        <div className="fa-card">
          <div className="fa-mobile-top">
            <span className="fa-logo-pill sm">
              <img src="/assets/brand/flipora-logo.png" alt="Flipora" />
            </span>
            {onBack && (
              <button type="button" className="fa-back-pill" onClick={onBack}>
                <ArrowLeft size={13} /> Home
              </button>
            )}
          </div>

          {mode !== 'recovery' && (
            <div className="fa-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); resetMessages(); }}>
                Login
              </button>
              <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); resetMessages(); }}>
                Register
              </button>
            </div>
          )}

          <div className="fa-card-head">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>

          <form onSubmit={submit} className="fa-form">
            {mode === 'register' && (
              <label className="fa-field">
                <span>FULL NAME</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoFocus required />
              </label>
            )}
            {mode !== 'recovery' && (
              <label className="fa-field">
                <span>EMAIL ADDRESS</span>
                <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
              </label>
            )}
            {showPasswordField && (
              <label className="fa-field">
                <span>{mode === 'recovery' ? 'NEW PASSWORD' : 'PASSWORD'}</span>
                <div className="fa-pw-wrap">
                  <input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 6 characters" required />
                  <button type="button" className="fa-pw-eye" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>
            )}
            {showConfirmField && (
              <label className="fa-field">
                <span>CONFIRM PASSWORD</span>
                <div className="fa-pw-wrap">
                  <input type={showConfirm ? 'text' : 'password'} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat password" />
                  <button type="button" className="fa-pw-eye" onClick={() => setShowConfirm((v) => !v)} aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}>
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>
            )}

            {mode === 'login' && (
              <div className="fa-meta-row">
                <label className="fa-remember">
                  <input type="checkbox" checked={rememberLogin} onChange={(e) => {
                    const checked = e.target.checked; setRememberLogin(checked);
                    if (!checked) localStorage.removeItem(REMEMBER_LOGIN_KEY);
                  }} />
                  <span>{isBackendConfigured ? 'Remember email' : 'Save login'}</span>
                </label>
                <button type="button" className="fa-forgot" onClick={() => { setMode('forgot'); resetMessages(); setPassword(''); setConfirm(''); }}>
                  Forgot password?
                </button>
              </div>
            )}

            {mode === 'register' && (
              <div className="fa-plans">
                <span className="fa-field-label">SELECT PLAN</span>
                <div className="fa-plan-list">
                  {PLANS.map((p) => {
                    const isSel = plan === p.id || (plan === 'free' && p.id === 'single') || (plan === 'trial' && p.id === 'single') || (plan === 'pro' && p.id === 'monthly') || (plan === 'business' && p.id === 'yearly');
                    return (
                      <button
                        type="button"
                        key={p.id}
                        className={`fa-plan-row ${isSel ? 'selected' : ''} ${p.popular ? 'is-popular' : ''}`}
                        onClick={() => setPlan(p.id)}
                      >
                        <i className="fa-plan-radio" />
                        <div className="fa-plan-info">
                          <b>
                            {p.name}
                            {p.popular && <em className="fa-plan-tag">POPULAR</em>}
                          </b>
                          <small>{p.tagline}</small>
                        </div>
                        <div className="fa-plan-price-col">
                          <span className="fa-plan-price">{planPrice(p)}</span>
                          {p.oldPrice && <s>{p.oldPrice}</s>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error && <div className="fa-alert error">{error}</div>}
            {message && <div className="fa-alert ok">{message}</div>}

            <button type="submit" className="fa-submit" disabled={busy}>
              {busy ? 'Please wait...' : buttonLabel}
            </button>

            {(mode === 'forgot' || mode === 'recovery') && (
              <button type="button" className="fa-inline-back" onClick={() => { setMode('login'); resetMessages(); }}>
                ← Back to Login
              </button>
            )}
          </form>

          <p className="fa-secure-note">
            <ShieldCheck size={13} /> Encrypted local login synced across your Wi-Fi devices.
          </p>
        </div>
      </section>
    </main>
  </div>;
}

const getShareSlugFromUrl = () => {
  const hash = location.hash || '';
  if (hash.startsWith('#/share/')) return decodeURIComponent(hash.replace('#/share/', '').split(/[?#]/)[0]);
  const p = location.pathname || '';
  if (p.startsWith('/share/')) return decodeURIComponent(p.replace('/share/', '').split('/')[0]);
  return '';
};
const getStudioHandleFromUrl = () => {
  const hash = location.hash || '';
  if (hash.startsWith('#/studio/')) return decodeURIComponent(hash.replace('#/studio/', '').split(/[?#]/)[0]);
  const p = location.pathname || '';
  if (p.startsWith('/studio/')) return decodeURIComponent(p.replace('/studio/', '').split('/')[0]);
  return '';
};

function App() {
  const initialResetToken = location.hash.startsWith('#/reset/') ? decodeURIComponent(location.hash.replace('#/reset/', '')) : '';
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem(AUTH_SESSION_KEY) || 'null'); } catch { return null; }
  });
  const [authReady, setAuthReady] = useState(false);
  const [publicView, setPublicView] = useState(() => {
    if (initialResetToken) return 'recovery';
    const hash = location.hash || '';
    if (hash === '#/dashboard' || hash.startsWith('#/workspace')) return 'dashboard';
    if (hash === '#/login') return 'login';
    if (hash.startsWith('#/register')) return 'register';
    return 'home';
  });
  const [authPlan, setAuthPlan] = useState('monthly');
  const [resetToken, setResetToken] = useState(initialResetToken);
  const [shareSlug, setShareSlug] = useState(getShareSlugFromUrl);
  const [studioHandle, setStudioHandle] = useState(getStudioHandleFromUrl);

  useEffect(() => {
    if (import.meta.env.DEV && !isBackendConfigured) {
      syncUsersWithDevServer().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const h = () => {
      const hash = location.hash || '';
      const shared = getShareSlugFromUrl();
      const studio = getStudioHandleFromUrl();
      const reset = hash.startsWith('#/reset/') ? decodeURIComponent(hash.replace('#/reset/', '')) : '';
      setShareSlug(shared);
      setStudioHandle(studio);
      setResetToken(reset);
      if (reset) {
        setSession(null);
        setPublicView('recovery');
        setAuthReady(true);
      } else if (hash === '#/login') {
        setPublicView('login');
      } else if (hash.startsWith('#/register')) {
        const parts = hash.split('/');
        if (parts[2]) setAuthPlan(parts[2]);
        setPublicView('register');
      } else if (hash === '#/dashboard' || hash.startsWith('#/workspace')) {
        setPublicView('dashboard');
      } else if (!shared && !studio && (hash === '' || hash === '#/' || hash === '#/home')) {
        setPublicView('home');
      }
    };
    window.addEventListener('hashchange', h);
    window.addEventListener('popstate', h);
    return () => {
      window.removeEventListener('hashchange', h);
      window.removeEventListener('popstate', h);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const safetyTimer = setTimeout(() => {
      if (active) setAuthReady(true);
    }, 1500);

    (async () => {
      try {
        if (isBackendConfigured) {
          const user = await getCurrentBackendUser();
          if (active && !resetToken && user) {
            setSession(user);
          }
        }
      } catch (err) {
        console.warn('Backend session restore skipped or failed, using local session:', err);
      } finally {
        clearTimeout(safetyTimer);
        if (active) setAuthReady(true);
      }
    })();
    return () => {
      active = false;
      clearTimeout(safetyTimer);
    };
  }, [resetToken]);

  const exitPublicRoute = () => {
    if (location.pathname !== '/') history.replaceState(null, '', '/');
    location.hash = '';
    setShareSlug('');
    setStudioHandle('');
    setPublicView('home');
  };

  if (shareSlug) return <PublicShareView slug={shareSlug} currentUser={session} onExit={exitPublicRoute} />;
  if (studioHandle) return <PublicStudioView handle={studioHandle} currentUser={session} onExit={exitPublicRoute} />;
  if (!authReady) return <div className="loading">Connecting Flipora…</div>;

  const onAuthenticated = (user) => {
    if (!isBackendConfigured) localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
    setSession(user);
    setPublicView('dashboard');
    location.hash = '#/dashboard';
  };
  const logout = async () => {
    if (isBackendConfigured) await signOutBackend().catch(console.error);
    else localStorage.removeItem(AUTH_SESSION_KEY);
    setSession(null); setPublicView('home');
    location.hash = '';
  };
  const changePlan = async (planId) => {
    let updated;
    if (isBackendConfigured) {
      const backendUser = await updatePlanBackend(session.id, planId);
      updated = backendUser || { ...session, plan: planId };
    } else {
      const users = readUsers().map((u) => u.id === session.id ? { ...u, plan: planId } : u); writeUsers(users);
      updated = { ...session, plan: planId };
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(updated));
    }
    setSession(updated);
  };
  const openAuth = (mode, planId = 'trial') => {
    setAuthPlan(planId);
    setPublicView(mode);
    location.hash = mode === 'register' ? `#/register/${planId}` : `#/login`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const recoveryComplete = () => {
    if (location.hash.startsWith('#/reset/')) history.replaceState(null, '', `${location.pathname}${location.search}`);
    setResetToken('');
    setPublicView('login');
  };

  if (publicView === 'home' || (!session && publicView !== 'login' && publicView !== 'register' && publicView !== 'recovery')) {
    return <FliporaLanding
      user={session}
      onGoDashboard={() => { location.hash = '#/dashboard'; setPublicView('dashboard'); }}
      onLogin={() => openAuth('login')}
      onRegister={(planId) => openAuth('register', planId)}
      onLogout={logout}
    />;
  }

  if (session && publicView === 'dashboard' && !resetToken) {
    return <Workspace
      user={session}
      onGoHome={() => { location.hash = ''; setPublicView('home'); }}
      onLogout={logout}
      onPlanChange={changePlan}
      onUserUpdate={(updated) => {
        if (!updated) return;
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(updated));
        setSession(updated);
      }}
    />;
  }

  return <AuthScreen
    key={`${publicView}-${authPlan}-${resetToken ? 'reset' : 'normal'}`}
    initialMode={publicView}
    initialPlan={authPlan}
    resetToken={resetToken}
    onRecoveryComplete={recoveryComplete}
    onAuthenticated={onAuthenticated}
    onBack={() => { location.hash = ''; setPublicView('home'); }}
  />;
}

function Workspace({ user, onLogout, onPlanChange, onUserUpdate, onGoHome }) {
  const [albums, setAlbums] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [screen, setScreen] = useState('dashboard');
  const [editorPage, setEditorPage] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState('');
  const [planOpen, setPlanOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ total: 0, done: 0, skipped: 0 });
  const [failedUploads, setFailedUploads] = useState([]);
  const [photoSearch, setPhotoSearch] = useState('');
  const [newEventType, setNewEventType] = useState('Wedding');
  const [newCoverStyle, setNewCoverStyle] = useState('photo');
  const [newTemplate, setNewTemplate] = useState('wedding');
  const [newSize, setNewSize] = useState('12x36');
  const [studioPreviewAlbum, setStudioPreviewAlbum] = useState(null);
  const [editingAlbum, setEditingAlbum] = useState(null);
  const [savedTracks, setSavedTracks] = useState([]);
  const [createWithSample, setCreateWithSample] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const historyRef = useRef({ past: [], future: [], lastAt: 0 });
  const inputPhotosRef = useRef(null);

  const storageKey = `${USER_ALBUMS_PREFIX}${user.id}`;
  const savedMusicKey = `saved_music_v1:${user.id}`;
  const activePlan = PLAN_MAP[user.plan] || PLAN_MAP.free;

  useEffect(() => {
    const onDocClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let saved = [];
      let backendFailed = false;
      if (isBackendConfigured) {
        try {
          saved = await loadAlbumsBackend(user.id);
        } catch (err) {
          backendFailed = true;
          console.error('Backend album load failed:', err);
          setNotice('Unable to connect to backend. Loaded from local storage.');
        }
      }
      if (!saved?.length) {
        saved = await dbGet(storageKey);
        if (!saved && !isBackendConfigured) {
          const older = await dbGet(`albums_v2:${user.id}`) || await dbGet('albums_v2');
          saved = Array.isArray(older) && older.length ? older : [];
        }
      }
      if (!saved?.length) {
        saved = [
          {
            id: makeId(),
            title: 'Kids albums',
            subtitle: 'A beautiful memory book',
            eventType: 'Baby',
            cover: '/assets/landing/kids-birthday-cover.jpg',
            createdAt: Date.parse('2026-09-11T12:00:00Z') || Date.now(),
            status: 'draft',
            photos: Array.from({ length: 15 }, (_, i) => ({
              id: makeId(),
              src: i === 0 ? '/assets/landing/kids-birthday-cover.jpg' : '/assets/landing/story-birthday.jpg',
              name: `Birthday Photo ${i + 1}`,
              createdAt: Date.parse('2026-09-11T12:00:00Z') || Date.now()
            })),
            pages: [
              {
                id: makeId(),
                layout: 'fullbleed',
                slots: ['/assets/landing/kids-birthday-cover.jpg'],
                textBoxes: []
              }
            ]
          }
        ];
      }
      if (cancelled) return;
      const normalized = saved.map(normalizeAlbum);
      if (import.meta.env.DEV && !isBackendConfigured) {
        normalized.forEach((a) => {
          if (a.shareSlug) {
            fetch('/__flipora_sync/kv', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ key: `${PUBLIC_PREFIX}${a.shareSlug}`, value: a })
            }).catch(() => {});
          }
        });
      }
      setAlbums(normalized);
      setActiveId(normalized[0]?.id || '');

      // Load permanent saved music library & seed with any custom songs already stored in albums
      const presetIds = new Set(getPresetAudioTracks().map((p) => p.id));
      const storedLib = (await dbGet(savedMusicKey).catch(() => [])) || [];
      const seen = new Set();
      const mergedLib = [];
      const addIfCustom = (t) => {
        if (!t || !t.id || !t.src || presetIds.has(t.id) || seen.has(t.id)) return;
        if (String(t.src).startsWith('blob:')) return;
        seen.add(t.id);
        mergedLib.push(t);
      };
      (Array.isArray(storedLib) ? storedLib : []).forEach(addIfCustom);
      normalized.forEach((a) => (a.musicLibrary || []).forEach(addIfCustom));
      setSavedTracks(mergedLib);
      if (mergedLib.length && mergedLib.length !== (Array.isArray(storedLib) ? storedLib.length : 0)) {
        dbSet(savedMusicKey, mergedLib).catch(() => {});
      }

      setLoaded(true);
      if (backendFailed) window.setTimeout(() => setNotice(''), 4200);
    })().catch((err) => {
      console.error(err);
      if (!cancelled) setLoaded(true);
    });
    return () => { cancelled = true; };
  }, [storageKey, savedMusicKey, user.id]);

  const saveCustomTrack = async (track) => {
    if (!track || !track.id || !track.src) return;
    const presetIds = new Set(getPresetAudioTracks().map((p) => p.id));
    if (presetIds.has(track.id)) return;
    const next = [track, ...savedTracks.filter((t) => t.id !== track.id)];
    setSavedTracks(next);
    await dbSet(savedMusicKey, next).catch(console.error);
  };

  const deleteCustomTrack = async (trackId) => {
    if (!trackId) return;
    const nextLib = savedTracks.filter((t) => t.id !== trackId);
    setSavedTracks(nextLib);
    await dbSet(savedMusicKey, nextLib).catch(console.error);

    let changedAny = false;
    const nextAlbums = albums.map((a) => {
      const hadActive = a.musicId === trackId;
      const hadInLib = (a.musicLibrary || []).some((m) => m.id === trackId);
      if (!hadActive && !hadInLib) return a;
      changedAny = true;
      return {
        ...a,
        musicId: hadActive ? '' : a.musicId,
        musicLibrary: (a.musicLibrary || []).filter((m) => m.id !== trackId)
      };
    });
    if (changedAny) {
      setAlbums(nextAlbums);
      await dbSet(storageKey, nextAlbums).catch(console.error);
      for (const a of nextAlbums) {
        if (a.shareSlug && albums.find((old) => old.id === a.id && (old.musicId === trackId || (old.musicLibrary || []).some((m) => m.id === trackId)))) {
          await dbSet(`${PUBLIC_PREFIX}${a.shareSlug}`, a).catch(console.error);
          if (isBackendConfigured) await publishAlbumBackend(user.id, a).catch(console.error);
        }
      }
    }
    setToast('Saved song deleted.');
  };

  useEffect(() => {
    if (!loaded) return undefined;
    const dbTimer = window.setTimeout(() => {
      dbSet(storageKey, albums).catch(console.error);
    }, 550);
    if (!isBackendConfigured) return () => window.clearTimeout(dbTimer);
    const timer = window.setTimeout(() => {
      saveAlbumsBackend(user.id, albums).catch((err) => {
        console.error('Backend autosave failed:', err);
        setNotice('Cloud autosave failed. Local copy safe hai.');
      });
    }, 900);
    return () => {
      window.clearTimeout(dbTimer);
      window.clearTimeout(timer);
    };
  }, [albums, loaded, storageKey, user.id]);

  const currentAlbum = useMemo(() => albums.find((a) => a.id === activeId) || albums[0] || null, [albums, activeId]);
  const usedPages = useMemo(() => albums.reduce((sum, a) => sum + (a.pages?.length || 0), 0), [albums]);
  const remainingPages = activePlan.pages === Infinity ? Infinity : Math.max(0, activePlan.pages - usedPages);

  const snapshotEditorState = () => currentAlbum ? {
    albumId: currentAlbum.id,
    pages: (currentAlbum.pages || []).map((p) => ({
      ...p,
      slots: Array.isArray(p.slots) ? [...p.slots] : [],
      stickers: Array.isArray(p.stickers) ? [...p.stickers] : [],
      textBoxes: Array.isArray(p.textBoxes) ? p.textBoxes.map((tb) => ({ ...tb })) : [],
      decorPanels: Array.isArray(p.decorPanels) ? p.decorPanels.map((pn) => ({ ...pn })) : [],
      scrapbookFrames: p.scrapbookFrames ? Object.fromEntries(Object.entries(p.scrapbookFrames).map(([k, v]) => [k, { ...v }])) : {}
    })),
    // Store lightweight adjustments only (NEVER clone multi-MB base64 photos into undo history!)
    photoAdjustments: (currentAlbum.photos || []).map((p) => ({ id: p.id, ...photoAdjust(p) })),
    cover: currentAlbum.cover,
    coverStyle: currentAlbum.coverStyle,
    eventType: currentAlbum.eventType
  } : null;
  const recordHistory = (force = false) => {
    const snap = snapshotEditorState(); if (!snap) return;
    const now = Date.now(); if (!force && now - historyRef.current.lastAt < 450) return;
    historyRef.current.past.push(snap); if (historyRef.current.past.length > 25) historyRef.current.past.shift();
    historyRef.current.future = []; historyRef.current.lastAt = now;
  };
  const restoreSnapshot = (snap) => {
    if (!snap) return;
    setAlbums((prev) => prev.map((a) => a.id !== snap.albumId ? a : {
      ...a,
      pages: (snap.pages || []).map((p) => ({
        ...p,
        slots: Array.isArray(p.slots) ? [...p.slots] : [],
        stickers: Array.isArray(p.stickers) ? [...p.stickers] : [],
        textBoxes: Array.isArray(p.textBoxes) ? p.textBoxes.map((tb) => ({ ...tb })) : [],
        decorPanels: Array.isArray(p.decorPanels) ? p.decorPanels.map((pn) => ({ ...pn })) : [],
        scrapbookFrames: p.scrapbookFrames ? Object.fromEntries(Object.entries(p.scrapbookFrames).map(([k, v]) => [k, { ...v }])) : {}
      })),
      photos: a.photos.map((p) => { const ad = snap.photoAdjustments?.find((x) => x.id === p.id); return ad ? { ...p, ...ad } : p; }),
      cover: snap.cover,
      coverStyle: snap.coverStyle,
      eventType: snap.eventType
    }));
  };
  const undo = () => { const h = historyRef.current; const snap = h.past.pop(); if (!snap || !currentAlbum) return; h.future.push(snapshotEditorState()); restoreSnapshot(snap); setEditorPage((i) => Math.min(i, snap.pages.length - 1)); setToast('Undo applied.'); };
  const redo = () => { const h = historyRef.current; const snap = h.future.pop(); if (!snap || !currentAlbum) return; h.past.push(snapshotEditorState()); restoreSnapshot(snap); setEditorPage((i) => Math.min(i, snap.pages.length - 1)); setToast('Redo applied.'); };
  const updateAlbum = (updater, record = false) => { if (record) recordHistory(); setAlbums((prev) => prev.map((a) => a.id !== activeId ? a : (typeof updater === 'function' ? updater(a) : { ...a, ...updater }))); };
  const setToast = (msg) => { setNotice(msg); window.clearTimeout(window.__cfToast); window.__cfToast = setTimeout(() => setNotice(''), 3200); };
  const saveNow = async () => {
    await dbSet(storageKey, albums);
    if (isBackendConfigured) await saveAlbumsBackend(user.id, albums);
    setToast(isBackendConfigured ? 'Album saved to cloud.' : 'Album manually saved.');
  };

  const [settingsTab, setSettingsTab] = useState('profile');
  const saveProfileName = async (name, avatarPatch) => {
    const clean = String(name || user.name || '').trim();
    if (!clean) throw new Error('Name is required.');
    const nextAvatar = avatarPatch !== undefined ? avatarPatch : (user.avatar || '');
    let updated = { ...user, name: clean, avatar: nextAvatar };
    if (isBackendConfigured) {
      updated = { ...(await updateProfileBackend({ name: clean })), avatar: nextAvatar };
    } else {
      const users = readUsers().map((u) => u.id === user.id ? { ...u, name: clean, avatar: nextAvatar, updatedAt: Date.now() } : u);
      writeUsers(users);
    }
    onUserUpdate?.(updated);
    setToast('Profile updated.');
    return updated;
  };

  const startCreateFlow = (target = 'create', preset = {}) => {
    if (activePlan.albums && albums.length >= activePlan.albums) {
      setPlanOpen(true);
      setToast(`Your ${activePlan.name} plan allows up to ${activePlan.albums} album(s). Please upgrade your plan.`);
      return;
    }
    setNewTitle('');
    setNewSubtitle('');
    setNewEventType(preset.eventType || 'Wedding');
    setNewCoverStyle('photo');
    setNewTemplate(preset.template || 'wedding');
    setNewSize(preset.size || '12x36');
    setScreen(target);
  };

  const createAlbum = (targetScreen = 'dashboard') => {
    if (activePlan.albums && albums.length >= activePlan.albums) {
      setPlanOpen(true);
      setToast(`Your ${activePlan.name} plan allows up to ${activePlan.albums} album(s). Please upgrade your plan.`);
      return;
    }
    if (activePlan.pages !== Infinity && usedPages >= activePlan.pages) { setPlanOpen(true); setToast('Page limit complete. Upgrade plan to create another page.'); return; }
    const preset = ALBUM_TEMPLATES.find((t) => t.id === newTemplate) || ALBUM_TEMPLATES[0];
    const sizeObj = ALBUM_SIZE_MAP[newSize] || ALBUM_SIZES[0];
    const firstPage = { ...blankPage(), storyMode: preset.storyMode, scrapbookTheme: preset.theme, storyTitle: newTitle.trim() || '' };
    const defaultTitle = preset.id === 'wedding' ? `Wedding Album ${albums.length + 1}` : `My Album ${albums.length + 1}`;
    const defaultSubtitle = preset.id === 'wedding' ? `Our ${sizeObj.name} Wedding Story` : 'A beautiful memory book';
    const album = normalizeAlbum({
      id: makeId(),
      title: newTitle.trim() || defaultTitle,
      subtitle: newSubtitle.trim() || defaultSubtitle,
      eventType: newEventType || preset.eventType,
      templateId: preset.id,
      sizeStyle: sizeObj.id,
      sizeName: sizeObj.name,
      sizeDimensions: sizeObj.resolution,
      aspectRatio: sizeObj.aspectRatio,
      coverStyle: newCoverStyle || preset.coverStyle,
      cover: '', photos: [], pages: [firstPage], musicLibrary: [], shareSlug: '', status: 'draft', createdAt: Date.now()
    });
    setAlbums((p) => [...p, album]); setActiveId(album.id); setEditorPage(0); setScreen(targetScreen); setCreateOpen(false); setNewTitle(''); setNewSubtitle(''); setNewEventType('Birthday'); setNewCoverStyle('photo'); setNewTemplate('birthday'); setNewSize('12x36'); return album;
  };

  const deletePhoto = (photoIdOrIds) => {
    if (!currentAlbum) return;
    const ids = Array.isArray(photoIdOrIds) ? photoIdOrIds : [photoIdOrIds];
    if (!ids.length) return;
    const idSet = new Set(ids);
    const removedList = currentAlbum.photos.filter((p) => idSet.has(p.id));
    recordHistory(true);
    updateAlbum((a) => {
      const photos = a.photos.filter((p) => !idSet.has(p.id));
      const pages = a.pages.map((pg) => ({
        ...pg,
        slots: pg.slots.map((sId) => (idSet.has(sId) ? null : sId))
      }));
      const deletedCovers = new Set(removedList.map((p) => p.src));
      const cover = deletedCovers.has(a.cover) ? (photos[0]?.src || '') : a.cover;
      return { ...a, photos, pages, cover };
    }, true);
    if (isBackendConfigured) {
      removedList.forEach((removed) => {
        if (removed.storagePath) removeAlbumMediaBackend(removed.storagePath).catch(console.error);
      });
    }
    setToast(ids.length > 1 ? `${ids.length} photos removed from library.` : 'Photo removed from library.');
  };

  const deleteAlbum = async (id) => {
    if (!confirm('Delete this album?')) return;
    const next = albums.filter((a) => a.id !== id); setAlbums(next); if (activeId === id) setActiveId(next[0]?.id || '');
    if (isBackendConfigured) {
      try { await deleteAlbumBackend(user.id, id); }
      catch (err) { console.error(err); setToast('Album deleted locally. Retry to delete from cloud.'); }
    }
  };

  const uploadPhotos = async (files) => {
    if (!currentAlbum || !files?.length) return;
    if (activePlan.photos && currentAlbum.photos.length >= activePlan.photos) {
      setPlanOpen(true);
      setToast(`Your ${activePlan.name} plan allows up to ${activePlan.photos} photos. Please upgrade your plan.`);
      return;
    }
    const imgs = Array.from(files).filter((f) => f.type.startsWith('image/')); if (!imgs.length) return;
    const existing = new Set(currentAlbum.photos.map((p) => p.fileKey).filter(Boolean));
    const unique = []; let skipped = 0;
    for (const f of imgs) { const key = fileSignature(f); if (existing.has(key)) { skipped++; continue; } existing.add(key); unique.push(f); }
    const remainingPhotoSlots = activePlan.photos ? Math.max(0, activePlan.photos - currentAlbum.photos.length) : unique.length;
    const accepted = unique.slice(0, remainingPhotoSlots);
    const overLimit = Math.max(0, unique.length - accepted.length);
    if (!accepted.length) { setPlanOpen(true); setToast(`Your ${activePlan.name} plan allows up to ${activePlan.photos} photos. Please upgrade your plan.`); return; }
    setUploading(true); setFailedUploads([]); setUploadProgress({ total: accepted.length, done: 0, skipped: skipped + overLimit });
    const next = []; const failed = [];
    for (let i = 0; i < accepted.length; i++) {
      const f = accepted[i];
      try {
        let src; let storagePath = '';
        if (isBackendConfigured) {
          const uploaded = await uploadAlbumMediaBackend({ userId: user.id, albumId: currentAlbum.id, file: f, kind: 'photos' });
          src = uploaded.publicUrl; storagePath = uploaded.path;
        } else {
          src = await fileToDataUrl(f);
        }
        const dim = await imageDimensions(src);
        next.push({ id: makeId(), name: f.name, src, storagePath, createdAt: Date.now(), fileKey: fileSignature(f), originalSize: f.size, originalType: f.type, width: dim.width, height: dim.height, zoom: 1, focusX: 50, focusY: 50, rotation: 0 });
      } catch (err) { console.error('Upload failed:', err); failed.push(f); }
      setUploadProgress({ total: accepted.length, done: i + 1, skipped: skipped + overLimit });
    }
    if (next.length) updateAlbum((a) => ({ ...a, photos: [...a.photos, ...next], cover: a.cover || (a.coverStyle !== 'minimal' ? next[0]?.src : '') || a.cover }), true);
    setFailedUploads(failed); setUploading(false);
    const parts = [`${next.length} uploaded`]; if (skipped) parts.push(`${skipped} duplicates skipped`); if (overLimit) parts.push(`${overLimit} over plan limit skipped`); if (failed.length) parts.push(`${failed.length} failed`);
    setToast(parts.join(' · '));
  };
  const retryFailedUploads = async () => { const files = [...failedUploads]; setFailedUploads([]); if (files.length) await uploadPhotos(files); };


  const updatePage = (pageIndex, patch) => updateAlbum((a) => ({ ...a, pages: a.pages.map((p, i) => i === pageIndex ? { ...p, ...patch } : p) }), true);
  const updatePhotoAdjust = (photoId, patch) => updateAlbum((a) => ({ ...a, photos: a.photos.map((p) => p.id === photoId ? { ...p, ...photoAdjust({ ...p, ...patch }) } : p) }), true);
  const replacePhoto = async (photoId, file) => {
    if (!file || !file.type?.startsWith('image/')) return;
    const oldPhoto = currentAlbum?.photos.find((p) => p.id === photoId);
    try {
      let src; let storagePath = '';
      if (isBackendConfigured) {
        const uploaded = await uploadAlbumMediaBackend({ userId: user.id, albumId: currentAlbum.id, file, kind: 'photos' });
        src = uploaded.publicUrl; storagePath = uploaded.path;
      } else {
        src = await fileToDataUrl(file);
      }
      const dim = await imageDimensions(src); recordHistory(true);
      updateAlbum((a) => ({ ...a, photos: a.photos.map((p) => p.id === photoId ? { ...p, name: file.name, src, storagePath, fileKey: fileSignature(file), originalSize: file.size, originalType: file.type, width: dim.width, height: dim.height, zoom: 1, focusX: 50, focusY: 50, rotation: 0 } : p), cover: a.cover === a.photos.find((p) => p.id === photoId)?.src ? src : a.cover }));
      if (isBackendConfigured && oldPhoto?.storagePath) removeAlbumMediaBackend(oldPhoto.storagePath).catch(console.error);
      setToast('Photo replaced.');
    } catch (err) { console.error(err); setToast('Photo replace failed.'); }
  };
  const setCoverPhoto = (photoId) => { const photo = currentAlbum?.photos.find((p) => p.id === photoId); if (!photo) return; updateAlbum({ cover: photo.src, coverStyle: 'photo' }, true); setToast('Front banner / cover updated.'); };
  const setBackCoverPhoto = (photoId) => { const photo = currentAlbum?.photos.find((p) => p.id === photoId); if (!photo) return; updateAlbum({ backCover: photo.src }, true); setToast('Back page updated.'); };

  const uploadCoverImage = async (file, kind = 'cover') => {
    if (!currentAlbum || !file || !file.type?.startsWith('image/')) return;
    try {
      let src; let storagePath = '';
      if (isBackendConfigured) {
        const uploaded = await uploadAlbumMediaBackend({ userId: user.id, albumId: currentAlbum.id, file, kind: 'photos' });
        src = uploaded.publicUrl; storagePath = uploaded.path;
      } else {
        const raw = await fileToDataUrl(file);
        src = raw;
        if (file.size > 700 * 1024) {
          const img = await new Promise((res, rej) => { const el = new Image(); el.onload = () => res(el); el.onerror = rej; el.src = raw; });
          const maxW = 1920;
          const sc = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * sc));
          c.height = Math.max(1, Math.round(img.naturalHeight * sc));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          src = c.toDataURL('image/jpeg', 0.88);
        }
      }
      if (kind === 'backCover') {
        updateAlbum({ backCover: src }, true);
        setToast('Back page uploaded.');
      } else {
        updateAlbum({ cover: src, coverStyle: 'photo' }, true);
        setToast('Front banner / cover uploaded.');
      }
    } catch (err) {
      console.error('Cover upload failed:', err);
      setToast('Cover upload failed. Please try again.');
    }
  };

  // Upload complete pre-designed album sheets (e.g. 12×36" wedding spreads) -> auto-creates 1 full-bleed page per sheet!
  const uploadFullSheets = async (fileList) => {
    if (!currentAlbum) return;
    const files = Array.from(fileList || []).filter((f) => f.type?.startsWith('image/'));
    if (!files.length) return;
    const remainingPhotos = activePlan.photos ? Math.max(0, activePlan.photos - currentAlbum.photos.length) : files.length;
    const accepted = files.slice(0, remainingPhotos);
    if (!accepted.length) { setPlanOpen(true); setToast(`Your ${activePlan.name} plan allows up to ${activePlan.photos} photos.`); return; }

    setUploading(true); setFailedUploads([]); setUploadProgress({ total: accepted.length, done: 0, skipped: files.length - accepted.length });
    const uploadedPhotos = []; const failed = [];
    for (let i = 0; i < accepted.length; i++) {
      const f = accepted[i];
      try {
        let src; let storagePath = '';
        if (isBackendConfigured) {
          const uploaded = await uploadAlbumMediaBackend({ userId: user.id, albumId: currentAlbum.id, file: f, kind: 'photos' });
          src = uploaded.publicUrl; storagePath = uploaded.path;
        } else {
          src = await fileToDataUrl(f);
        }
        const dim = await imageDimensions(src);
        uploadedPhotos.push({ id: makeId(), name: f.name, src, storagePath, isSheet: true, createdAt: Date.now(), fileKey: fileSignature(f), originalSize: f.size, originalType: f.type, width: dim.width, height: dim.height, zoom: 1, focusX: 50, focusY: 50, rotation: 0 });
      } catch (err) { console.error('Sheet upload failed:', err); failed.push(f); }
      setUploadProgress({ total: accepted.length, done: i + 1, skipped: files.length - accepted.length });
    }
    if (uploadedPhotos.length) {
      updateAlbum((a) => {
        const onlyEmptyFirst = a.pages.length === 1 && !(a.pages[0].slots || []).some(Boolean);
        const newPages = uploadedPhotos.map((p) => ({
          ...blankPage(),
          layout: 'fullbleed',
          slots: [p.id],
          musicId: a.musicScope === 'album' ? (a.musicId || '') : ''
        }));
        const nextPages = onlyEmptyFirst ? newPages : [...a.pages, ...newPages];
        return {
          ...a,
          photos: [...a.photos, ...uploadedPhotos],
          pages: nextPages,
          cover: a.cover || uploadedPhotos[0]?.src || ''
        };
      }, true);
    }
    setFailedUploads(failed); setUploading(false);
    setToast(`${uploadedPhotos.length} full sheet(s) uploaded & added as pages!`);
  };

  const changePageLayout = (layoutId) => {
    if (!currentAlbum) return;
    const count = LAYOUT_MAP[layoutId].slots;
    const old = currentAlbum.pages[editorPage];
    updatePage(editorPage, { layout: layoutId, slots: Array.from({ length: count }, (_, i) => old.slots?.[i] || null) });
  };

  const assignPhoto = (photoId, slotIndex) => {
    recordHistory(true); updateAlbum((a) => {
      const pages = a.pages.map((p) => ({ ...p, slots: p.slots.map((id) => id === photoId ? null : id) }));
      const page = { ...pages[editorPage], slots: [...pages[editorPage].slots] };
      page.slots[slotIndex] = photoId; pages[editorPage] = page;
      return { ...a, pages };
    });
  };
  const removeFromSlot = (slotIndex) => {
    const page = currentAlbum.pages[editorPage]; const slots = [...page.slots]; slots[slotIndex] = null; updatePage(editorPage, { slots });
  };

  const addNextPage = () => {
    if (editorPage < currentAlbum.pages.length - 1) { setEditorPage(editorPage + 1); return; }
    if (activePlan.pages !== Infinity && usedPages >= activePlan.pages) { setPlanOpen(true); setToast(`Page limit reached for ${activePlan.name} plan.`); return; }
    recordHistory(true); updateAlbum((a) => ({ ...a, pages: [...a.pages, blankPage()] })); setEditorPage(editorPage + 1);
  };
  const addBlankPage = () => {
    if (activePlan.pages !== Infinity && usedPages >= activePlan.pages) { setPlanOpen(true); return; }
    recordHistory(true); updateAlbum((a) => ({ ...a, pages: [...a.pages, blankPage()] })); setEditorPage(currentAlbum.pages.length);
  };
  const deletePage = () => {
    if (currentAlbum.pages.length <= 1) { setToast('An album must have at least 1 page.'); return; }
    recordHistory(true); updateAlbum((a) => ({ ...a, pages: a.pages.filter((_, i) => i !== editorPage) })); setEditorPage(Math.max(0, editorPage - 1));
  };
  const duplicatePage = () => {
    if (activePlan.pages !== Infinity && usedPages >= activePlan.pages) { setPlanOpen(true); setToast('Page limit complete.'); return; }
    recordHistory(true); const copy = { ...structuredClone(currentAlbum.pages[editorPage]), id: makeId() };
    updateAlbum((a) => { const pages = [...a.pages]; pages.splice(editorPage + 1, 0, copy); return { ...a, pages }; }); setEditorPage(editorPage + 1);
  };
  const movePage = (dir) => {
    const to = editorPage + dir; if (to < 0 || to >= currentAlbum.pages.length) return; recordHistory(true);
    updateAlbum((a) => { const pages = [...a.pages]; const [p] = pages.splice(editorPage, 1); pages.splice(to, 0, p); return { ...a, pages }; }); setEditorPage(to);
  };
  const reorderPage = (from, to) => {
    if (from === to || from < 0 || to < 0 || from >= currentAlbum.pages.length || to >= currentAlbum.pages.length) return; recordHistory(true);
    updateAlbum((a) => { const pages = [...a.pages]; const [p] = pages.splice(from, 1); pages.splice(to, 0, p); return { ...a, pages }; }); setEditorPage(to);
  };

  const uploadMusic = async (file) => {
    if (!file) return;
    try {
      let src; let storagePath = '';
      if (isBackendConfigured) {
        const uploaded = await uploadAlbumMediaBackend({ userId: user.id, albumId: currentAlbum.id, file, kind: 'audio' });
        src = uploaded.publicUrl; storagePath = uploaded.path;
      } else {
        src = await fileToDataUrl(file);
      }
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      const track = { id: makeId(), name: cleanName, src, storagePath, size: file.size, createdAt: Date.now() };
      recordHistory(true);
      updateAlbum((a) => {
        const library = [...(a.musicLibrary || []).filter((m) => m.name !== cleanName), track];
        return {
          ...a,
          musicId: track.id,
          musicScope: 'album',
          musicLibrary: library,
          pages: a.pages.map((p) => ({ ...p, musicId: track.id }))
        };
      }, true);
      setToast(`🎵 "${cleanName}" uploaded and set as album background music!`);
    } catch (err) { console.error(err); setToast('Music upload failed.'); }
  };

  const deleteMusic = (trackId) => {
    if (!currentAlbum) return;
    recordHistory(true);
    updateAlbum((a) => {
      const musicLibrary = (a.musicLibrary || []).filter((m) => m.id !== trackId);
      const musicId = a.musicId === trackId ? (musicLibrary[0]?.id || '') : a.musicId;
      const pages = a.pages.map((p) => p.musicId === trackId ? { ...p, musicId: '' } : p);
      return { ...a, musicId, musicLibrary, pages };
    }, true);
    setToast('Music removed from library.');
  };

  const setActiveMusic = (trackId, scope = 'album') => {
    if (!currentAlbum) return;
    recordHistory(true);
    updateAlbum((a) => {
      if (scope === 'album') {
        return {
          ...a,
          musicId: trackId,
          musicScope: 'album',
          pages: a.pages.map((p) => ({ ...p, musicId: trackId }))
        };
      } else {
        return {
          ...a,
          musicScope: 'page',
          pages: a.pages.map((p, i) => i === editorPage ? { ...p, musicId: trackId } : p)
        };
      }
    }, true);
    const track = currentAlbum.musicLibrary?.find((m) => m.id === trackId);
    setToast(track ? `🎵 "${track.name}" active (${scope === 'album' ? 'Whole album' : 'This page'}).` : 'Background music updated.');
  };

  const selectPresetMusic = (preset) => {
    if (!currentAlbum) return;
    const cleanName = preset.name;
    const track = { id: preset.id || makeId(), name: cleanName, src: preset.src, isPreset: true, createdAt: Date.now() };
    recordHistory(true);
    updateAlbum((a) => {
      const musicLibrary = [...(a.musicLibrary || []).filter((m) => m.id !== track.id && m.name !== cleanName), track];
      return {
        ...a,
        musicId: track.id,
        musicScope: 'album',
        musicLibrary,
        pages: a.pages.map((p) => ({ ...p, musicId: track.id }))
      };
    }, true);
    setToast(`🎵 "${cleanName}" set as album background music!`);
  };

  const removeActiveMusic = () => {
    if (!currentAlbum) return;
    recordHistory(true);
    updateAlbum((a) => ({
      ...a,
      musicId: '',
      pages: a.pages.map((p) => ({ ...p, musicId: '' }))
    }), true);
    setToast('Background music turned off.');
  };

  const publishAlbum = async () => {
    if (!currentAlbum) return;
    const slug = currentAlbum.shareSlug || `${currentAlbum.id.slice(-7)}-${Math.random().toString(36).slice(2, 6)}`;
    const published = { ...currentAlbum, shareSlug: slug, publishedAt: Date.now(), completedAt: Date.now(), status: 'completed' };
    await dbSet(`${PUBLIC_PREFIX}${slug}`, published);
    if (isBackendConfigured) await publishAlbumBackend(user.id, published);
    updateAlbum({ shareSlug: slug, publishedAt: Date.now(), completedAt: Date.now(), status: 'completed' });
    const link = `${location.origin}${location.pathname}#/share/${slug}`;
    try { await navigator.clipboard.writeText(link); setToast(isBackendConfigured ? 'Album published. Public share link copied.' : 'Album published. Demo share link copied.'); }
    catch { setToast(`Album published: ${link}`); }
  };

  if (!loaded) return <div className="loading">Loading Flipora…</div>;

  const openPublishedShare = async () => {
    try {
      await publishAlbum();
      setScreen('publish');
    } catch (err) {
      console.error(err);
      setToast('Could not publish album. Please try again.');
    }
  };

  return <div className="app-shell ux-shell">
    {!['dashboard', 'ef-create'].includes(screen) && (
      <header className="app-header ux-app-header">
        <button className="brand-btn" onClick={onGoHome || (() => setScreen('dashboard'))} aria-label="Flipora Home" title="Flipora Home"><img src="/assets/brand/flipora-logo.png" alt="Flipora" className="brand-logo-img" /></button>
        <nav>
          {onGoHome && <button type="button" onClick={onGoHome} title="View Home Landing Page">Home Page</button>}
          <button className={screen === 'dashboard' ? 'active' : ''} onClick={() => setScreen('dashboard')}>My Albums</button>
          <button className={['create', 'template', 'setup-upload'].includes(screen) ? 'active' : ''} type="button" onClick={() => startCreateFlow('template')}>Templates</button>
        </nav>
        <div className="header-actions">
          <div className="profile-menu-wrap" ref={profileRef}>
            <button className={`user-pill ${profileOpen ? 'active' : ''}`} onClick={() => setProfileOpen((o) => !o)} aria-label="User profile and menu" aria-expanded={profileOpen}>
              <span>{(user.name || 'K')[0].toUpperCase()}</span><b>{user.name || 'Krunal Solanki'}</b><ChevronDown size={14} />
            </button>
            {profileOpen && <div className="profile-dropdown">
              <div className="profile-dropdown-user"><div className="user-avatar">{(user.name || 'K')[0].toUpperCase()}</div><div className="user-details"><strong>{user.name || 'Krunal Solanki'}</strong><small>{user.email || 'Member'}</small></div></div>
              <div className="profile-dropdown-divider" />
              <button className="profile-dropdown-item" onClick={() => { setProfileOpen(false); setScreen('settings'); }}><User size={15} /><span>Profile & Settings</span></button>
              <button className="profile-dropdown-item danger" onClick={() => { setProfileOpen(false); onLogout(); }}><LogOut size={15} /><span>Logout</span></button>
            </div>}
          </div>
        </div>
      </header>
    )}

    {screen === 'dashboard' && (
      <EventFoldDashboard
        albums={albums}
        activePlan={activePlan}
        user={user}
        presetTracks={getPresetAudioTracks()}
        savedTracks={savedTracks}
        onSaveCustomTrack={saveCustomTrack}
        onDeleteCustomTrack={deleteCustomTrack}
        onOpenStudioPreview={(id) => {
          const found = albums.find((x) => x.id === id);
          if (found) setStudioPreviewAlbum(found);
        }}
        onEditAlbum={(id) => {
          const found = albums.find((x) => x.id === id);
          if (found) {
            setEditingAlbum(found);
            setCreateWithSample(false);
            setScreen('ef-create');
          }
        }}
        onUpdateMusic={async (albumId, track) => {
          const target = albums.find((a) => a.id === albumId);
          if (!target) return;
          if (track) await saveCustomTrack(track);
          const rest = (target.musicLibrary || []).filter((m) => !track || m.id !== track.id);
          const updatedAlbum = track
            ? { ...target, musicId: track.id, musicScope: 'album', musicLibrary: [track, ...rest] }
            : { ...target, musicId: '', musicLibrary: target.musicLibrary || [] };
          const nextAlbums = albums.map((a) => (a.id === albumId ? updatedAlbum : a));
          setAlbums(nextAlbums);
          await dbSet(storageKey, nextAlbums).catch(console.error);
          if (updatedAlbum.shareSlug) {
            await dbSet(`${PUBLIC_PREFIX}${updatedAlbum.shareSlug}`, updatedAlbum).catch(console.error);
            if (isBackendConfigured) await publishAlbumBackend(user.id, updatedAlbum).catch(console.error);
          }
          setToast(track ? `Music saved: ${track.name}` : 'Music turned off for this album (song kept in Saved Songs).');
        }}
        onEnsureShareLink={async (albumId) => {
          const target = albums.find((a) => a.id === albumId);
          if (!target) return '';
          if (target.shareSlug) {
            await dbSet(`${PUBLIC_PREFIX}${target.shareSlug}`, target).catch(console.error);
            if (isBackendConfigured) await publishAlbumBackend(user.id, target).catch(console.error);
            return target.shareSlug;
          }
          const slug = `${target.id.slice(-7)}-${Math.random().toString(36).slice(2, 6)}`;
          const published = { ...target, shareSlug: slug, publishedAt: Date.now(), completedAt: Date.now(), status: 'completed' };
          const nextAlbums = albums.map((a) => (a.id === albumId ? published : a));
          setAlbums(nextAlbums);
          await dbSet(storageKey, nextAlbums).catch(console.error);
          await dbSet(`${PUBLIC_PREFIX}${slug}`, published).catch(console.error);
          if (isBackendConfigured) await publishAlbumBackend(user.id, published).catch(console.error);
          setToast('Live share link published & copied!');
          return slug;
        }}
        onUpdateSecurity={async (albumId, password) => {
          const target = albums.find((a) => a.id === albumId);
          if (!target) return;
          const updatedAlbum = { ...target, clientPassword: password };
          const nextAlbums = albums.map((a) => (a.id === albumId ? updatedAlbum : a));
          setAlbums(nextAlbums);
          await dbSet(storageKey, nextAlbums).catch(console.error);
          if (updatedAlbum.shareSlug) {
            await dbSet(`${PUBLIC_PREFIX}${updatedAlbum.shareSlug}`, updatedAlbum).catch(console.error);
            if (isBackendConfigured) await publishAlbumBackend(user.id, updatedAlbum).catch(console.error);
          }
          setToast(password ? 'Client password saved & synced to live link!' : 'Client password removed.');
        }}
        onDelete={deleteAlbum}
        onStartCreate={() => { setEditingAlbum(null); setCreateWithSample(false); setScreen('ef-create'); }}
        onTrySample={() => { setEditingAlbum(null); setCreateWithSample(true); setScreen('ef-create'); }}
        onUpgrade={() => setScreen('pricing')}
        onSettings={(tab = 'profile') => { setSettingsTab(tab === 'settings' ? 'storage' : 'profile'); setScreen('settings'); }}
        onGoHome={onGoHome || (() => setScreen('dashboard'))}
        onLogout={onLogout}
      />
    )}

    {screen === 'ef-create' && (
      <EventFoldCreator
        key={editingAlbum ? `edit-${editingAlbum.id}` : (createWithSample ? 'sample' : 'fresh')}
        presetTracks={getPresetAudioTracks()}
        savedTracks={savedTracks}
        onSaveCustomTrack={saveCustomTrack}
        onDeleteCustomTrack={deleteCustomTrack}
        initialUseSample={createWithSample}
        editingAlbum={editingAlbum}
        onCancel={() => { setEditingAlbum(null); setScreen('dashboard'); }}
        onPublishAlbum={async (draft, onProgress) => {
          const norm = normalizeAlbum(draft);
          if (editingAlbum) {
            const slug = editingAlbum.shareSlug || norm.shareSlug || '';
            let updated = {
              ...norm,
              id: editingAlbum.id,
              shareSlug: slug,
              publishedAt: editingAlbum.publishedAt || Date.now(),
              completedAt: editingAlbum.completedAt || Date.now(),
              status: editingAlbum.status || 'completed'
            };
            if (slug && isBackendConfigured) {
              updated = (await publishAlbumBackend(user.id, updated, onProgress)) || updated;
            }
            const nextAlbums = albums.map((a) => (a.id === editingAlbum.id ? updated : a));
            setAlbums(nextAlbums);
            setActiveId(updated.id);
            await dbSet(storageKey, nextAlbums).catch(console.error);
            if (slug) await dbSet(`${PUBLIC_PREFIX}${slug}`, updated).catch(console.error);
            setEditingAlbum(null);
            setScreen('dashboard');
            setToast('Album updated & synced to live link!');
            return;
          }
          const slug = `${norm.id.slice(-7)}-${Math.random().toString(36).slice(2, 6)}`;
          let published = { ...norm, shareSlug: slug, publishedAt: Date.now(), completedAt: Date.now(), status: 'completed' };
          if (isBackendConfigured) {
            published = (await publishAlbumBackend(user.id, published, onProgress)) || published;
          }
          const nextAlbums = [published, ...albums];
          setAlbums(nextAlbums);
          setActiveId(published.id);
          await dbSet(storageKey, nextAlbums).catch(console.error);
          await dbSet(`${PUBLIC_PREFIX}${slug}`, published).catch(console.error);
          setScreen('publish');
          setToast('Album streamed to showcase! Share link & QR ready.');
        }}
      />
    )}

    {studioPreviewAlbum && (
      <StudioLivePreviewModal
        album={studioPreviewAlbum}
        presetTracks={getPresetAudioTracks()}
        onClose={() => setStudioPreviewAlbum(null)}
      />
    )}

    {screen === 'create' && <CreateAlbumSetup
      title={newTitle} setTitle={setNewTitle} subtitle={newSubtitle} setSubtitle={setNewSubtitle}
      eventType={newEventType} setEventType={setNewEventType} size={newSize} setSize={setNewSize}
      onBack={() => setScreen('dashboard')} onNext={() => setScreen('template')} />}

    {screen === 'template' && <TemplateSelectionPage
      selected={newTemplate}
      onSelect={(id) => { const preset = ALBUM_TEMPLATES.find((t) => t.id === id); setNewTemplate(id); if (preset) { setNewEventType(preset.eventType); setNewCoverStyle(preset.coverStyle); } }}
      onBack={() => setScreen('create')}
      onNext={() => createAlbum('setup-upload')} />}

    {screen === 'setup-upload' && currentAlbum && <PhotoUploadSetup
      album={currentAlbum} uploading={uploading} uploadProgress={uploadProgress} failedUploads={failedUploads}
      inputPhotosRef={inputPhotosRef} onUploadPhotos={uploadPhotos} onUploadSheets={uploadFullSheets} onRetryFailed={retryFailedUploads}
      onDeletePhoto={deletePhoto} onSetCover={setCoverPhoto} onSetBackCover={setBackCoverPhoto}
      onUploadCover={(f) => uploadCoverImage(f, 'cover')} onUploadBackCover={(f) => uploadCoverImage(f, 'backCover')}
      onClearCover={() => updateAlbum({ cover: '' }, true)} onClearBackCover={() => updateAlbum({ backCover: '' }, true)}
      onBack={() => setScreen('dashboard')} onContinue={() => setScreen('preview')} />}

    {screen === 'preview' && currentAlbum && <Preview album={currentAlbum} plan={activePlan} onBack={() => setScreen('dashboard')} onPublish={openPublishedShare} />}

    {screen === 'publish' && currentAlbum && <PublishSharePage album={currentAlbum} onBack={() => setScreen('dashboard')} onPreview={() => setStudioPreviewAlbum(currentAlbum)} onRepublish={publishAlbum} />}

    {screen === 'pricing' && <PricingPage current={activePlan} albums={albums} usedPages={usedPages} onBack={() => setScreen('dashboard')} onSelect={async (id) => {
      const p = PLAN_MAP[id];
      if (p.pages !== Infinity && usedPages > p.pages) { setToast('Please reduce the number of pages first.'); return; }
      await onPlanChange(id); setToast(`${p.name} plan selected.`);
    }} />}

    {screen === 'settings' && <ProfileSettingsPage user={user} plan={activePlan} albums={albums} initialTab={settingsTab} onBack={() => setScreen('dashboard')} onSaveName={saveProfileName} onPricing={() => setScreen('pricing')} onLogout={onLogout} />}

    {planOpen && <PlanModal current={activePlan} usedPages={usedPages} onClose={() => setPlanOpen(false)} onSelect={(id) => { const p = PLAN_MAP[id]; if (p.pages !== Infinity && usedPages > p.pages) { setToast('Please reduce the number of pages first.'); return; } onPlanChange(id); setPlanOpen(false); setToast(`${p.name} plan selected.`) }} />}
    {notice && <div className="toast">{notice}</div>}
  </div>;
}

function Dashboard({ albums, activePlan, user, usedPages = 0, remainingPages = 0, onOpen, onPreview, onDelete, onCreate, onQuickCreatePreset, onUpgrade, onSettings, onTemplates }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const handleClose = () => setMenuOpenId(null);
    window.addEventListener('click', handleClose);
    return () => window.removeEventListener('click', handleClose);
  }, []);

  const fallbackByEvent = (eventType = '') => {
    const key = String(eventType).toLowerCase();
    if (key.includes('wed')) return '/assets/landing/occasion-wedding.jpg';
    if (key.includes('baby') || key.includes('kid')) return '/assets/landing/occasion-baby.jpg';
    if (key.includes('travel') || key.includes('pre')) return '/assets/landing/occasion-travel.jpg';
    if (key.includes('family')) return '/assets/landing/occasion-family.jpg';
    if (key.includes('grad')) return '/assets/landing/occasion-graduation.jpg';
    return '/assets/landing/occasion-birthday.jpg';
  };

  const countFor = (catId) => {
    if (catId === 'all') return albums.length;
    if (catId === 'published') return albums.filter((a) => Boolean(a.shareSlug)).length;
    if (catId === 'draft') return albums.filter((a) => !a.shareSlug).length;
    return albums.filter((a) => String(a.eventType || '').toLowerCase().includes(catId.toLowerCase())).length;
  };

  const categories = [
    { id: 'all', label: 'All Projects', icon: <LayoutGrid size={15} /> },
    { id: 'Wedding', label: 'Weddings', icon: <Heart size={15} /> },
    { id: 'Travel', label: 'Travel & Pre-Wed', icon: <Camera size={15} /> },
    { id: 'Birthday', label: 'Birthdays', icon: <Gift size={15} /> },
    { id: 'Family', label: 'Family', icon: <User size={15} /> },
    { id: 'Baby', label: 'Baby & Kids', icon: <Sparkles size={15} /> },
    { id: 'published', label: 'Published Links', icon: <Share2 size={15} /> },
    { id: 'draft', label: 'In Progress', icon: <Clock size={15} /> },
  ];

  const studioPresets = [
    { id: '12x36', title: '12 × 36"', subtitle: 'Karizma Wedding Spread', ratioClass: 'ratio-wide', tag: 'Most Used', eventType: 'Wedding', template: 'wedding' },
    { id: '16x9', title: '16 : 9 HD', subtitle: 'Cinematic Digital Book', ratioClass: 'ratio-hd', tag: 'Digital', eventType: 'Travel', template: 'travel' },
    { id: '12x12', title: '12 × 12"', subtitle: 'Coffee Table Square', ratioClass: 'ratio-sq', tag: 'Luxury', eventType: 'Family', template: 'family' },
    { id: '10x14', title: '10 × 14"', subtitle: 'Classic Storybook', ratioClass: 'ratio-land', tag: 'Portrait', eventType: 'Baby', template: 'baby' },
    { id: '8x12', title: '8 × 12"', subtitle: 'Mini Parent Gift Copy', ratioClass: 'ratio-mini', tag: 'Gift', eventType: 'Birthday', template: 'birthday' },
  ];

  const totalPhotos = albums.reduce((sum, a) => sum + (a.photos?.length || 0), 0);
  const publishedCount = albums.filter((a) => Boolean(a.shareSlug)).length;
  const maxAlbums = activePlan?.albums || 1;
  const maxPhotos = activePlan?.photos || 30;
  const maxPages = activePlan?.pages === Infinity ? null : (activePlan?.pages || 10);

  const albumPct = Math.min(100, Math.round((albums.length / Math.max(1, maxAlbums)) * 100));
  const photoPct = Math.min(100, Math.round((totalPhotos / Math.max(1, maxPhotos)) * 100));
  const pagePct = maxPages ? Math.min(100, Math.round((usedPages / Math.max(1, maxPages)) * 100)) : 28;

  const list = albums
    .filter((a) => {
      if (filter === 'all') return true;
      if (filter === 'published') return Boolean(a.shareSlug);
      if (filter === 'draft') return !a.shareSlug;
      return String(a.eventType || '').toLowerCase().includes(filter.toLowerCase());
    })
    .filter((a) => `${a.title || ''} ${a.subtitle || ''} ${a.eventType || ''} ${a.sizeStyle || ''} ${a.sizeName || ''}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sort === 'oldest') return (a.createdAt || 0) - (b.createdAt || 0);
      if (sort === 'photos') return (b.photos?.length || 0) - (a.photos?.length || 0);
      if (sort === 'pages') return (b.pages?.length || 0) - (a.pages?.length || 0);
      if (sort === 'title') return (a.title || '').localeCompare(b.title || '');
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

  const formatDate = (ts) => {
    if (!ts) return 'Draft';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return 'Draft';
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const formatSizeChip = (album) => {
    const id = album.sizeStyle || '16x9';
    if (id === '12x36') return '12×36"';
    if (id === '12x30') return '12×30"';
    if (id === '12x12') return '12×12"';
    if (id === '10x14') return '10×14"';
    if (id === '8x12') return '8×12"';
    return '16:9 HD';
  };

  const handleCopyShare = async (e, album) => {
    e.stopPropagation();
    if (!album.shareSlug) return;
    const url = `${window.location.origin}${window.location.pathname}#/share/${encodeURIComponent(album.shareSlug)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(album.id);
      setTimeout(() => setCopiedId((prev) => (prev === album.id ? null : prev)), 2200);
    } catch {
      window.prompt('Copy share link:', url);
    }
  };

  const activeCategoryLabel = categories.find((c) => c.id === filter)?.label || 'All Projects';

  return (
    <main className="ps-dashboard-shell">
      {/* Left Photographer Studio Sidebar */}
      <aside className={`ps-sidebar ${mobileFiltersOpen ? 'is-open' : ''}`} aria-label="Studio navigation">
        <div className="ps-sidebar-top">
          <div className="ps-studio-identity">
            <div className="ps-studio-monogram">{(user?.name || 'S')[0].toUpperCase()}</div>
            <div className="ps-studio-id-meta">
              <span className="ps-studio-eyebrow">ALBUM STUDIO</span>
              <strong title={user?.name || 'Studio Workspace'}>{user?.name || 'Creator Studio'}</strong>
            </div>
            <button className="ps-sidebar-close" onClick={() => setMobileFiltersOpen(false)} aria-label="Close sidebar">
              <X size={16} />
            </button>
          </div>

          <button className="ps-new-album-btn" onClick={onCreate}>
            <Plus size={16} />
            <span>New Client Album</span>
          </button>
        </div>

        <div className="ps-sidebar-section">
          <div className="ps-sidebar-heading">COLLECTIONS</div>
          <nav className="ps-collection-nav">
            {categories.map((c) => {
              const count = countFor(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`ps-collection-item ${filter === c.id ? 'active' : ''}`}
                  onClick={() => { setFilter(c.id); setMobileFiltersOpen(false); }}
                >
                  <span className="ps-col-icon">{c.icon}</span>
                  <span className="ps-col-label">{c.label}</span>
                  <span className="ps-col-count">{count}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="ps-sidebar-section">
          <div className="ps-sidebar-heading">STUDIO TOOLS</div>
          <div className="ps-tool-links">
            <button type="button" onClick={onTemplates}>
              <Layers size={15} />
              <span>Template Gallery</span>
              <ChevronRight size={13} className="ps-tool-arrow" />
            </button>
            <button type="button" onClick={onSettings}>
              <User size={15} />
              <span>Studio Profile</span>
              <ChevronRight size={13} className="ps-tool-arrow" />
            </button>
          </div>
        </div>

        {/* Plan / Storage Usage Card */}
        <div className="ps-quota-card">
          <div className="ps-quota-head">
            <span className="ps-plan-chip">
              <Crown size={12} /> {activePlan?.name || 'Trial'}
            </span>
            <small>{activePlan?.duration || 'Active'}</small>
          </div>

          <div className="ps-meter">
            <div className="ps-meter-label">
              <span>Albums</span>
              <b>{albums.length} / {maxAlbums}</b>
            </div>
            <div className="ps-meter-track"><i style={{ width: `${albumPct}%` }} /></div>
          </div>

          <div className="ps-meter">
            <div className="ps-meter-label">
              <span>Spreads / Pages</span>
              <b>{usedPages} / {maxPages ?? '∞'}</b>
            </div>
            <div className="ps-meter-track"><i style={{ width: `${pagePct}%` }} /></div>
          </div>

          <div className="ps-meter">
            <div className="ps-meter-label">
              <span>Photos</span>
              <b>{totalPhotos} / {maxPhotos}</b>
            </div>
            <div className="ps-meter-track"><i style={{ width: `${photoPct}%` }} /></div>
          </div>

          <button type="button" className="ps-upgrade-btn" onClick={onUpgrade}>
            Manage / Upgrade Plan
          </button>
        </div>
      </aside>

      {mobileFiltersOpen && <div className="ps-sidebar-backdrop" onClick={() => setMobileFiltersOpen(false)} />}

      {/* Main Photographer Canvas */}
      <section className="ps-main-workspace">
        {/* Top Studio Workspace Bar */}
        <header className="ps-workspace-header">
          <div className="ps-title-group">
            <button className="ps-mobile-filter-btn" onClick={() => setMobileFiltersOpen(true)} aria-label="Open studio collections">
              <Menu size={18} />
            </button>
            <div>
              <div className="ps-breadcrumb">
                <span>Studio</span>
                <ChevronRight size={13} />
                <b>{activeCategoryLabel}</b>
              </div>
              <h1 className="ps-workspace-title">Photographer Album Studio</h1>
            </div>
          </div>

          <div className="ps-header-controls">
            <div className="ps-search-wrap">
              <Search size={15} />
              <input
                type="text"
                placeholder="Search client, event, or size..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search albums"
              />
              {search && (
                <button type="button" className="ps-search-clear" onClick={() => setSearch('')} aria-label="Clear search">
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="ps-sort-wrap">
              <SlidersHorizontal size={14} />
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort albums">
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="photos">Most Photos</option>
                <option value="pages">Most Pages</option>
                <option value="title">Title (A–Z)</option>
              </select>
              <ChevronDown size={13} />
            </div>

            <div className="ps-view-toggle" role="group" aria-label="View layout">
              <button type="button" className={viewMode === 'grid' ? 'active' : ''} onClick={() => setViewMode('grid')} title="Spread Grid View">
                <LayoutGrid size={15} />
              </button>
              <button type="button" className={viewMode === 'list' ? 'active' : ''} onClick={() => setViewMode('list')} title="Proofing Sheet List">
                <List size={15} />
              </button>
            </div>
          </div>
        </header>

        {/* Studio Telemetry KPI Strip */}
        <div className="ps-kpi-grid">
          <div className="ps-kpi-card">
            <div className="ps-kpi-icon"><BookOpen size={17} /></div>
            <div className="ps-kpi-data">
              <span>Client Albums</span>
              <strong>{albums.length}</strong>
              <small>{Math.max(0, maxAlbums - albums.length)} slot(s) available</small>
            </div>
          </div>
          <div className="ps-kpi-card">
            <div className="ps-kpi-icon"><ImageIcon size={17} /></div>
            <div className="ps-kpi-data">
              <span>Total Photos</span>
              <strong>{totalPhotos}</strong>
              <small>Across all album trays</small>
            </div>
          </div>
          <div className="ps-kpi-card">
            <div className="ps-kpi-icon"><Layers size={17} /></div>
            <div className="ps-kpi-data">
              <span>Designed Pages</span>
              <strong>{usedPages}</strong>
              <small>{activePlan?.pages === Infinity ? 'Unlimited remaining' : `${remainingPages} remaining`}</small>
            </div>
          </div>
          <div className="ps-kpi-card">
            <div className="ps-kpi-icon is-live"><Share2 size={17} /></div>
            <div className="ps-kpi-data">
              <span>Published Links</span>
              <strong>{publishedCount}</strong>
              <small>{publishedCount > 0 ? 'Ready for client viewing' : 'No live links yet'}</small>
            </div>
          </div>
        </div>

        {/* Studio Album Formats / Quick-Start Presets */}
        <section className="ps-presets-section">
          <div className="ps-section-head">
            <div>
              <h2>Start by Album Size &amp; Spread Format</h2>
              <p>Standard studio print &amp; HD digital dimensions — click any spread to start designing.</p>
            </div>
            <button type="button" className="ps-text-action" onClick={onTemplates}>
              Browse Templates <ArrowRight size={14} />
            </button>
          </div>

          <div className="ps-presets-grid">
            {studioPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="ps-preset-card"
                onClick={() => (onQuickCreatePreset ? onQuickCreatePreset(preset.id, preset.eventType, preset.template) : onCreate())}
              >
                <div className="ps-preset-visual">
                  <div className={`ps-spread-diagram ${preset.ratioClass}`}>
                    <span className="ps-diagram-leaf" />
                    <span className="ps-diagram-spine" />
                    <span className="ps-diagram-leaf" />
                  </div>
                  <span className="ps-preset-tag">{preset.tag}</span>
                </div>
                <div className="ps-preset-info">
                  <strong>{preset.title}</strong>
                  <small>{preset.subtitle}</small>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Client Album Projects */}
        <section className="ps-projects-section">
          <div className="ps-section-head">
            <div>
              <h2>{activeCategoryLabel} <span className="ps-count-badge">{list.length}</span></h2>
              <p>Click any cover to launch the page-by-page designer, or open its 3D flipbook preview.</p>
            </div>
            {filter !== 'all' && (
              <button type="button" className="ps-text-action" onClick={() => setFilter('all')}>
                Clear Filter
              </button>
            )}
          </div>

          {list.length === 0 ? (
            <div className="ps-empty-studio">
              <div className="ps-empty-spread-icon"><Camera size={28} /></div>
              <h3>{search ? `No albums match "${search}"` : 'Your Studio Shelf is Ready'}</h3>
              <p>
                {search
                  ? 'Try a different client name, event category, or reset your active filters.'
                  : 'Create your first wedding, family, or travel album with 12+ pro layouts, music, and 3D flip viewing.'}
              </p>
              <div className="ps-empty-actions">
                {search || filter !== 'all' ? (
                  <button type="button" className="ps-btn-secondary" onClick={() => { setSearch(''); setFilter('all'); }}>
                    Reset Filters
                  </button>
                ) : null}
                <button type="button" className="ps-btn-primary" onClick={onCreate}>
                  <Plus size={16} /> Create New Album
                </button>
              </div>
            </div>
          ) : viewMode === 'list' ? (
            /* Proofing / Production Sheet Table View */
            <div className="ps-sheet-table-wrap">
              <table className="ps-sheet-table">
                <thead>
                  <tr>
                    <th>Album / Client</th>
                    <th>Format</th>
                    <th>Content</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th className="is-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((a) => {
                    const photoCount = a.photos?.length || 0;
                    const pageCount = a.pages?.length || 0;
                    const musicCount = a.musicLibrary?.length || 0;
                    const isPublished = Boolean(a.shareSlug);
                    const coverImg = a.cover || a.photos?.[0]?.src || fallbackByEvent(a.eventType);

                    return (
                      <tr key={a.id} onClick={() => onOpen(a.id)}>
                        <td>
                          <div className="ps-row-album">
                            <div className="ps-row-thumb">
                              <img src={coverImg} alt={a.title} />
                              <span className="ps-thumb-spine" aria-hidden="true" />
                            </div>
                            <div className="ps-row-title-meta">
                              <strong>{a.title || 'Untitled Album'}</strong>
                              <small>{a.eventType || 'Custom'} · {a.subtitle || 'Memory Album'}</small>
                            </div>
                          </div>
                        </td>
                        <td><span className="ps-mono-chip">{formatSizeChip(a)}</span></td>
                        <td>
                          <span className="ps-content-stats">
                            {photoCount} photos · {pageCount} pg{musicCount > 0 ? ` · ${musicCount} ♪` : ''}
                          </span>
                        </td>
                        <td>
                          <span className={`ps-status-pill ${isPublished ? 'is-live' : 'is-draft'}`}>
                            <i /> {isPublished ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td className="ps-muted-cell">{formatDate(a.createdAt)}</td>
                        <td className="is-right" onClick={(e) => e.stopPropagation()}>
                          <div className="ps-row-actions">
                            <button type="button" className="ps-row-btn primary" onClick={() => onOpen(a.id)}>
                              <Edit3 size={13} /> Design
                            </button>
                            <button type="button" className="ps-row-btn" onClick={() => onPreview(a.id)} title="3D Preview">
                              <Eye size={13} />
                            </button>
                            {isPublished && (
                              <button type="button" className="ps-row-btn" onClick={(e) => handleCopyShare(e, a)} title="Copy Share Link">
                                {copiedId === a.id ? <Check size={13} /> : <Link2 size={13} />}
                              </button>
                            )}
                            <button
                              type="button"
                              className="ps-row-btn danger"
                              title="Delete Album"
                              onClick={() => {
                                if (window.confirm(`Delete "${a.title}"?`)) onDelete(a.id);
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* Photographer Spread Card Grid View */
            <div className="ps-album-grid">
              {/* New Project Studio Card */}
              <button type="button" className="ps-create-tile" onClick={onCreate}>
                <div className="ps-create-tile-frame">
                  <div className="ps-create-icon-circle"><Plus size={22} /></div>
                  <strong>New Client Album</strong>
                  <span>12+ pro layouts, scrapbook canvas, music &amp; 3D flip preview.</span>
                  <div className="ps-create-specs">
                    <span>12×36"</span>
                    <span>16:9 HD</span>
                    <span>12×12"</span>
                  </div>
                </div>
              </button>

              {list.map((a) => {
                const photoCount = a.photos?.length || 0;
                const pageCount = a.pages?.length || 0;
                const musicCount = a.musicLibrary?.length || 0;
                const isPublished = Boolean(a.shareSlug);
                const coverImg = a.cover || a.photos?.[0]?.src || fallbackByEvent(a.eventType);
                const filmstrip = (a.photos || []).slice(0, 4);

                return (
                  <article key={a.id} className="ps-album-card">
                    {/* Mounted Album Spread Cover */}
                    <div className="ps-card-media" onClick={() => onOpen(a.id)}>
                      <img src={coverImg} alt={a.title} className="ps-card-cover" />
                      <div className="ps-card-spine-crease" aria-hidden="true" />
                      <div className="ps-card-top-badges">
                        <span className="ps-format-pill">{formatSizeChip(a)}</span>
                        <span className={`ps-status-pill ${isPublished ? 'is-live' : 'is-draft'}`}>
                          <i /> {isPublished ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <div className="ps-card-hover-veil">
                        <span className="ps-hover-chip"><Edit3 size={13} /> Open Designer</span>
                        <button
                          type="button"
                          className="ps-hover-chip ghost"
                          onClick={(e) => { e.stopPropagation(); onPreview(a.id); }}
                        >
                          <Eye size={13} /> 3D Preview
                        </button>
                      </div>
                    </div>

                    {/* Contact-Sheet Mini Filmstrip */}
                    {filmstrip.length > 0 && (
                      <div className="ps-filmstrip" onClick={() => onOpen(a.id)}>
                        {filmstrip.map((p) => (
                          <img key={p.id} src={p.src} alt="" loading="lazy" />
                        ))}
                        {photoCount > 4 && <span className="ps-filmstrip-more">+{photoCount - 4}</span>}
                      </div>
                    )}

                    {/* Studio Card Details */}
                    <div className="ps-card-body">
                      <div className="ps-card-title-row">
                        <div className="ps-card-title-stack">
                          <span className="ps-event-kicker">{a.eventType || 'Custom Album'}</span>
                          <h3 title={a.title}>{a.title || 'Untitled Album'}</h3>
                        </div>
                        <div className="album-card-menu-container" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="ps-menu-btn"
                            onClick={() => setMenuOpenId(menuOpenId === a.id ? null : a.id)}
                            aria-label="More options"
                          >
                            <MoreHorizontal size={17} />
                          </button>
                          {menuOpenId === a.id && (
                            <div className="album-card-menu-dropdown">
                              <button onClick={() => { setMenuOpenId(null); onOpen(a.id); }}>
                                <Edit3 size={14} /> Open Designer
                              </button>
                              <button onClick={() => { setMenuOpenId(null); onPreview(a.id); }}>
                                <Eye size={14} /> 3D Flip Preview
                              </button>
                              {isPublished && (
                                <button onClick={(e) => { setMenuOpenId(null); handleCopyShare(e, a); }}>
                                  <Copy size={14} /> Copy Share Link
                                </button>
                              )}
                              <button className="menu-delete-item" onClick={() => {
                                setMenuOpenId(null);
                                if (window.confirm(`Delete "${a.title}"?`)) onDelete(a.id);
                              }}>
                                <Trash2 size={14} /> Delete Album
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <p className="ps-card-subtitle">{a.subtitle || 'Handcrafted album project'}</p>

                      <div className="ps-card-specs-bar">
                        <span><ImageIcon size={12} /> {photoCount}</span>
                        <span><FileText size={12} /> {pageCount} pg</span>
                        {musicCount > 0 && <span><Music size={12} /> {musicCount}</span>}
                        <span className="ps-spec-date"><Calendar size={12} /> {formatDate(a.createdAt)}</span>
                      </div>

                      <div className="ps-card-actions">
                        <button type="button" className="ps-btn-primary sm" onClick={() => onOpen(a.id)}>
                          <Edit3 size={13} /> Design Spreads
                        </button>
                        <button type="button" className="ps-btn-secondary sm" onClick={() => onPreview(a.id)}>
                          <Eye size={13} /> Preview
                        </button>
                        {isPublished && (
                          <button type="button" className="ps-btn-icon sm" onClick={(e) => handleCopyShare(e, a)} title="Copy share link">
                            {copiedId === a.id ? <Check size={14} /> : <Link2 size={14} />}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function SetupStepper({ active = 1 }) {
  const steps = ['Basic Info', 'Choose Template', 'Add Photos', 'Customize', 'Save & Share'];
  return <aside className="ux-setup-steps">{steps.map((s, i) => <div className={`${active === i + 1 ? 'active' : ''} ${active > i + 1 ? 'done' : ''}`} key={s}><span>{active > i + 1 ? <Check size={14} /> : i + 1}</span><b>{s}</b></div>)}</aside>;
}

function CreateAlbumSetup({ title, setTitle, subtitle, setSubtitle, eventType, setEventType, size, setSize, onBack, onNext }) {
  const occasions = ['Birthday', 'Wedding', 'Baby', 'Family', 'Travel', 'Festival', 'School', 'Other'];
  const selectedSize = ALBUM_SIZE_MAP[size] || ALBUM_SIZES[0];
  return <main className="ux-setup-page"><button className="ux-back-link" onClick={onBack}><ArrowLeft size={16} /> Back to Albums</button><div className="ux-setup-shell"><SetupStepper active={1} /><section className="ux-setup-content"><div className="ux-setup-head"><small>STEP 1 OF 5</small><h1>Let's Create Your Album</h1><p>Give your album a name and choose what it is for.</p></div><div className="ux-setup-card"><label>Album Name<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Aadhya's Birthday" /></label><label>Short Description <span>(Optional)</span><textarea value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="A special album for our happiest memories" /></label><label>Occasion<div className="ux-occasion-pills">{occasions.map((o) => <button type="button" key={o} className={eventType === o ? 'active' : ''} onClick={() => setEventType(o)}>{o}</button>)}</div></label><label>Album Size<select value={size} onChange={(e) => setSize(e.target.value)}>{ALBUM_SIZES.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.aspectRatio.replace('/', ':')}</option>)}</select><small className="ux-field-note">{selectedSize.resolution} · {selectedSize.hint}</small></label><div className="ux-setup-actions"><button className="secondary" onClick={onBack}>Cancel</button><button className="primary" disabled={!title.trim()} onClick={onNext}>Next Step <ChevronRight size={16} /></button></div></div></section><aside className="ux-setup-art"><img src="/assets/landing/story-birthday.jpg" alt="Album inspiration" /><div className="ux-paper-note">Every photo<br />tells a story ♡</div><small>Everything can be edited later.</small></aside></div></main>;
}

const TEMPLATE_VISUALS = { wedding: '/assets/landing/template-classic.jpg', general: '/assets/landing/template-minimal.jpg', birthday: '/assets/landing/template-kids.jpg', baby: '/assets/landing/story-baby.jpg', travel: '/assets/landing/template-travel.jpg', family: '/assets/landing/story-family.jpg' };
function TemplateSelectionPage({ selected, onSelect, onBack, onNext }) {
  const [filter, setFilter] = useState('All');
  const extras = [
    { id: 'classic', name: 'Classic', img: '/assets/landing/template-classic.jpg', category: 'General' },
    { id: 'modern', name: 'Modern', img: '/assets/landing/template-modern.jpg', category: 'General' },
    { id: 'scrapbook', name: 'Scrapbook', img: '/assets/landing/template-scrapbook.jpg', category: 'Family' },
    { id: 'magazine', name: 'Magazine', img: '/assets/landing/template-love.jpg', category: 'Wedding' }
  ];
  const cards = [
    ...ALBUM_TEMPLATES.map((t) => ({ id: t.id, name: t.name, img: TEMPLATE_VISUALS[t.id], category: t.eventType || 'General' })),
    ...extras
  ];
  const visible = filter === 'All' ? cards : cards.filter((c) => String(c.category).toLowerCase() === filter.toLowerCase());
  const choose = (t) => onSelect(ALBUM_TEMPLATES.some((x) => x.id === t.id) ? t.id : (t.category === 'Wedding' ? 'wedding' : t.category === 'Family' ? 'family' : 'general'));
  return <main className="ux-setup-page">
    <button className="ux-back-link" onClick={onBack}><ArrowLeft size={16} /> Back</button>
    <div className="ux-setup-shell ux-template-shell"><SetupStepper active={2} /><section className="ux-setup-content">
      <div className="ux-setup-head"><small>STEP 2 OF 5</small><h1>Choose a Template</h1><p>Start with a beautiful design. You can customize every detail later.</p></div>
      <div className="ux-template-filter">{['All','Wedding','Birthday','Baby','Family','Travel'].map((x) => <button key={x} className={filter === x ? 'active' : ''} onClick={() => setFilter(x)}>{x}</button>)}</div>
      <div className="ux-template-grid">{visible.map((t) => <button key={t.id} className={selected === t.id ? 'active' : ''} onClick={() => choose(t)}><img src={t.img} alt="" /><div><b>{t.name}</b><span>{t.id === 'scrapbook' ? 'Creative & fun' : `${t.category} layout`}</span></div>{selected === t.id && <i><Check size={14} /></i>}</button>)}</div>
      {!visible.length && <div className="ux-no-photos">No templates in this category yet.</div>}
      <div className="ux-setup-actions"><button className="secondary" onClick={onBack}><ArrowLeft size={15} /> Back</button><button className="primary" onClick={onNext}>Next: Add Photos <ChevronRight size={16} /></button></div>
    </section></div>
  </main>;
}

function PhotoUploadSetup({
  album, uploading, uploadProgress, failedUploads, inputPhotosRef,
  onUploadPhotos, onUploadSheets, onRetryFailed, onDeletePhoto,
  onSetCover, onSetBackCover, onUploadCover, onUploadBackCover,
  onClearCover, onClearBackCover, onBack, onContinue
}) {
  const sheetCount = (album.photos || []).filter((p) => p.isSheet).length;
  return (
    <main className="ux-setup-page">
      <button className="ux-back-link" onClick={onBack}><ArrowLeft size={16} /> Back to Albums</button>
      <div className="ux-setup-shell ux-upload-shell">
        <SetupStepper active={3} />
        <section className="ux-setup-content">
          <div className="ux-setup-head">
            <small>STEP 3 OF 5</small>
            <h1>Upload Sheets, Photos &amp; Covers</h1>
            <p>Upload individual photos for collage layouts, or upload complete pre-designed 12×36&quot; full sheets directly — plus set your Front Banner &amp; Back Page.</p>
          </div>

          {/* Dual Upload Zones: Photos vs Full Album Sheets */}
          <div className="ef-up-dual">
            <label className="ux-upload-zone ef-up-zone">
              <Upload size={28} />
              <b>{uploading ? 'Uploading...' : 'Upload Individual Photos'}</b>
              <span>For collage &amp; Canva custom spreads</span>
              <span className="ux-upload-choose">Choose Photos</span>
              <input ref={inputPhotosRef} type="file" accept="image/*" multiple onChange={(e) => { onUploadPhotos(e.target.files); e.target.value = ''; }} />
            </label>

            <label className="ux-upload-zone ef-up-zone is-sheet">
              <BookOpen size={28} />
              <b>{uploading ? 'Uploading sheets...' : 'Upload Full Album Sheets'}</b>
              <span>12×36&quot; / 16:9 spreads — auto-creates pages!</span>
              <span className="ux-upload-choose">Choose Full Sheets</span>
              <input type="file" accept="image/*" multiple onChange={(e) => { onUploadSheets?.(e.target.files); e.target.value = ''; }} />
            </label>
          </div>

          {uploading && (
            <div className="ux-upload-progress">
              <div><i style={{ width: `${Math.round((uploadProgress.done / Math.max(1, uploadProgress.total)) * 100)}%` }} /></div>
              <span>{uploadProgress.done}/{uploadProgress.total} uploaded</span>
            </div>
          )}
          {failedUploads.length > 0 && <button className="secondary" onClick={onRetryFailed}>Retry {failedUploads.length} failed upload(s)</button>}

          {/* Front Banner / Cover & Back Page Selectors */}
          <div className="ef-covers-grid">
            <div className="ef-cover-slot">
              <div className="ef-cover-slot-head">
                <div>
                  <span className="ef-cs-badge">FRONT BANNER / COVER</span>
                  <small>Shown on Dashboard &amp; opening cover</small>
                </div>
                {album.cover && <button type="button" className="ef-cs-clear" onClick={onClearCover}>Clear</button>}
              </div>
              <div className="ef-cover-preview">
                {album.cover ? (
                  <img src={album.cover} alt="Front cover preview" />
                ) : (
                  <div className="ef-cover-empty"><ImagePlus size={22} /><span>No Front Banner set</span></div>
                )}
              </div>
              <label className="ef-cover-upload-btn">
                <Upload size={14} /> {album.cover ? 'Change Front Banner' : 'Upload Front Banner'}
                <input hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) onUploadCover?.(f); e.target.value = ''; }} />
              </label>
            </div>

            <div className="ef-cover-slot">
              <div className="ef-cover-slot-head">
                <div>
                  <span className="ef-cs-badge is-back">BACK PAGE / COVER</span>
                  <small>Closing page inside the 3D flipbook</small>
                </div>
                {album.backCover && <button type="button" className="ef-cs-clear" onClick={onClearBackCover}>Clear</button>}
              </div>
              <div className="ef-cover-preview">
                {album.backCover ? (
                  <img src={album.backCover} alt="Back page preview" />
                ) : (
                  <div className="ef-cover-empty"><ImagePlus size={22} /><span>No Back Page set</span></div>
                )}
              </div>
              <label className="ef-cover-upload-btn">
                <Upload size={14} /> {album.backCover ? 'Change Back Page' : 'Upload Back Page'}
                <input hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) onUploadBackCover?.(f); e.target.value = ''; }} />
              </label>
            </div>
          </div>

          <div className="ef-gallery-summary">
            <b>Uploaded Media ({album.photos.length})</b>
            <span>{sheetCount > 0 ? `${sheetCount} full sheet page(s) ready · ` : ''}{album.pages.length} page(s) in album</span>
          </div>

          <div className="ux-upload-gallery ef-upload-gallery">
            {album.photos.map((p) => (
              <article key={p.id}>
                <img src={p.src} alt="" />
                {p.isSheet && <em className="ef-sheet-tag">SHEET</em>}
                <div className="ef-cover-pickers">
                  <button type="button" className={`ux-cover-mark ${album.cover === p.src ? 'active' : ''}`} onClick={() => onSetCover(p.id)}>
                    {album.cover === p.src ? 'Banner ✓' : 'Set Banner'}
                  </button>
                  <button type="button" className={`ux-cover-mark back ${album.backCover === p.src ? 'active' : ''}`} onClick={() => onSetBackCover?.(p.id)}>
                    {album.backCover === p.src ? 'Back ✓' : 'Set Back'}
                  </button>
                </div>
                <button className="ux-photo-remove" onClick={() => onDeletePhoto(p.id)} aria-label="Remove"><X size={13} /></button>
                <span>{p.name}</span>
              </article>
            ))}
            {!album.photos.length && <div className="ux-no-photos">No photos or sheets uploaded yet.</div>}
          </div>

          <div className="ux-setup-actions">
            <button className="secondary" onClick={onBack}>Save &amp; Exit</button>
            <button className="primary" onClick={onContinue}>Continue to Editor <ChevronRight size={16} /></button>
          </div>
        </section>
      </div>
    </main>
  );
}


function ChoosePlanContent({ current, onSelect, onClose, isModal = false }) {
  const getIconForPlan = (id) => {
    switch (id) {
      case "trial":
        return <Gift size={22} className="fcp-icon-svg" />;
      case "single":
        return <ImageIcon size={22} className="fcp-icon-svg" />;
      case "quarterly":
        return <Layers size={22} className="fcp-icon-svg" />;
      case "yearly":
        return <Crown size={22} className="fcp-icon-svg" />;
      default:
        return <Gift size={22} className="fcp-icon-svg" />;
    }
  };

  return (
    <div className={`fcp-wrapper ${isModal ? "fcp-in-modal" : "fcp-standalone"}`}>
      {/* Top Header Area */}
      <div className="fcp-header-area">
        {/* Left Hand-drawn Accent */}
        <div className="fcp-hand-note">
          <span>Turn your<br />memories into<br />beautiful albums ♡</span>
          <svg className="fcp-arrow-svg" viewBox="0 0 54 36" fill="none">
            <path d="M4 6 C16 32 32 22 46 28" stroke="#a49386" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M38 28 L46 28 L44 20" stroke="#a49386" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        {/* Center Title */}
        <div className="fcp-title-group">
          <div className="fcp-brand-tag">
            <span className="fcp-tag-line" />
            <span className="fcp-tag-name">Flipora</span>
            <span className="fcp-tag-line" />
          </div>
          <h1 className="fcp-main-heading">Choose Your Plan</h1>
          <p className="fcp-sub-heading">Preserve your precious moments beautifully</p>
        </div>

        {/* Right Polaroid Stack */}
        <div className="fcp-polaroid-stack">
          <div className="fcp-doodle-rays">
            <span>\</span><span>|</span><span>/</span>
          </div>
          <div className="fcp-polaroid-card p-back">
            <img src="/assets/landing/kids-birthday-cover.jpg" alt="Memories" />
          </div>
          <div className="fcp-polaroid-card p-front">
            <img src="/assets/landing/hero-photobook-scene.jpg" alt="Photobook" />
          </div>
        </div>

        {/* Modal Close Button */}
        {onClose && (
          <button className="fcp-modal-close" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        )}
      </div>

      {/* 4 Cards Grid */}
      <div className="fcp-grid">
        {PLANS.map((p) => {
          const isCurrent = current?.id === p.id;
          const isQuarterly = p.id === "quarterly";
          const isYearly = p.id === "yearly";

          return (
            <article
              key={p.id}
              className={`fcp-card fcp-card-${p.id} ${isCurrent ? "is-current" : ""} ${isQuarterly ? "is-popular" : ""} ${isYearly ? "is-vip" : ""}`}
            >
              {p.popular && (
                <div className="fcp-badge-pill badge-popular">
                  ★ Most Popular
                </div>
              )}
              {p.vip && (
                <div className="fcp-badge-pill badge-vip">
                  ★ Best Value
                </div>
              )}

              {/* Card Header */}
              <div className="fcp-card-header">
                <div className={`fcp-icon-box fcp-icon-${p.id}`}>
                  {getIconForPlan(p.id)}
                </div>
                <h3 className="fcp-plan-title">{p.name}</h3>
                <p className="fcp-plan-tagline">{p.tagline || p.badge}</p>
              </div>

              {/* Duration Pill */}
              <div className={`fcp-duration-pill fcp-pill-${p.id}`}>
                <Clock size={13} />
                <span>Duration: <b>{p.duration}</b></span>
              </div>

              {/* Price & Short Desc */}
              <div className="fcp-price-section">
                <div className="fcp-price-amount">{planPrice(p)}</div>
                <div className="fcp-price-desc">{p.description}</div>
              </div>

              <div className="fcp-divider" />

              {/* Features List */}
              <ul className={`fcp-features-list fcp-features-${p.id}`}>
                {p.features.map((feat, idx) => (
                  <li key={idx}>
                    <span className="fcp-check-icon">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span className="fcp-feat-text">{feat}</span>
                  </li>
                ))}
              </ul>

              {/* Action Button */}
              <div className="fcp-action-wrap">
                {isCurrent ? (
                  <button className="fcp-btn-current" disabled>
                    Current Plan
                  </button>
                ) : (
                  <button className="fcp-btn-select" onClick={() => onSelect(p.id)}>
                    Select Plan <ArrowRight size={15} />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom Footer Note with Corner Botanical Leaves */}
      <div className="fcp-footer-row">
        <svg className="fcp-leaf-left" viewBox="0 0 100 45" fill="none">
          <path d="M5 40 C25 35 45 25 75 10 M75 10 C60 12 40 22 25 30 M45 25 C52 18 62 16 70 17 M25 30 C30 22 38 20 46 22 M15 35 C20 28 26 27 32 30" stroke="#d5c8be" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <p className="fcp-disclaimer-text">
          Selecting a plan will immediately update your album and photo limits.
        </p>
        <svg className="fcp-leaf-right" viewBox="0 0 100 45" fill="none">
          <path d="M95 40 C75 35 55 25 25 10 M25 10 C40 12 60 22 75 30 M55 25 C48 18 38 16 30 17 M75 30 C70 22 62 20 54 22 M85 35 C80 28 74 27 68 30" stroke="#d5c8be" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}


function PricingPage({ current, albums, usedPages, onBack, onSelect }) {
  return (
    <main className="ux-pricing-page-wrapper">
      <div className="ux-pricing-top-bar">
        <button className="ux-back-link" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Albums
        </button>
      </div>
      <div className="flipora-plan-page-container">
        <ChoosePlanContent
          current={current}
          usedPages={usedPages}
          onSelect={onSelect}
          onClose={null}
          isModal={false}
        />
      </div>
    </main>
  );
}


function ProfileSettingsPage({ user, plan, albums, initialTab = 'profile', onBack, onSaveName, onPricing, onLogout }) {
  const [name, setName] = useState(user.name || '');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState(initialTab);
  const [language, setLanguage] = useState(() => localStorage.getItem('flipora_language') || 'English');
  const avatarInputRef = useRef(null);

  useEffect(() => { setTab(initialTab); }, [initialTab]);

  const totalPhotos = albums.reduce((n, a) => n + (a.photos?.length || 0), 0);
  const liveCount = albums.filter((a) => Boolean(a.shareSlug)).length;
  const maxPhotos = plan?.photos || 100;
  const usagePct = Math.min(100, Math.round((totalPhotos / Math.max(1, maxPhotos)) * 100));

  const pickAvatar = (file) => {
    if (!file || !file.type?.startsWith('image/')) return;
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const sz = 240;
        const c = document.createElement('canvas');
        c.width = sz; c.height = sz;
        const ctx = c.getContext('2d');
        const minSide = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - minSide) / 2;
        const sy = (img.naturalHeight - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, sz, sz);
        setAvatar(c.toDataURL('image/jpeg', 0.85));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  };

  const save = async () => {
    setSaving(true);
    try {
      await onSaveName(name, avatar);
      localStorage.setItem('flipora_language', language);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="fst-page">
      <div className="fst-wrap">
        <div className="fst-topbar">
          <button type="button" className="fst-back-pill" onClick={onBack}>
            <ArrowLeft size={15} /> Back to My Collections
          </button>
          <span className="fst-kicker">ACCOUNT &amp; WORKSPACE</span>
        </div>

        <div className="fst-shell">
          <aside className="fst-side">
            <div className="fst-user-card">
              <div className="fst-mini-avatar">
                {avatar ? <img src={avatar} alt={user.name || 'Profile'} /> : (user.name || 'C')[0].toUpperCase()}
              </div>
              <div>
                <b>{user.name || 'Creator'}</b>
                <small>{user.email || ''}</small>
              </div>
            </div>

            <nav className="fst-nav">
              <button type="button" className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>
                <User size={15} /> <span>Profile</span>
              </button>
              <button type="button" className={tab === 'storage' ? 'active' : ''} onClick={() => setTab('storage')}>
                <Crown size={15} /> <span>Settings &amp; Storage</span>
              </button>
              <button type="button" className={tab === 'privacy' ? 'active' : ''} onClick={() => setTab('privacy')}>
                <ShieldCheck size={15} /> <span>Privacy &amp; Security</span>
              </button>
            </nav>

            <button type="button" className="fst-signout" onClick={onLogout}>
              <LogOut size={15} /> <span>Sign Out</span>
            </button>
          </aside>

          <section className="fst-panel">
            {tab === 'profile' && (
              <>
                <div className="fst-head">
                  <h1>Profile</h1>
                  <p>Manage your display photo, name, and language preferences.</p>
                </div>

                <div className="fst-avatar-row">
                  <div className="fst-avatar-lg">
                    {avatar ? <img src={avatar} alt={user.name || 'Profile'} /> : (user.name || 'C')[0].toUpperCase()}
                  </div>
                  <div className="fst-avatar-copy">
                    <b>Profile Photo</b>
                    <small>Shown in your dashboard header dropdown. Square JPG/PNG works best.</small>
                    <div className="fst-avatar-btns">
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) pickAvatar(f); e.target.value = ''; }}
                      />
                      <button type="button" className="fst-btn-outline" onClick={() => avatarInputRef.current?.click()}>
                        <ImagePlus size={14} /> {avatar ? 'Change Photo' : 'Upload Photo'}
                      </button>
                      {avatar && (
                        <button type="button" className="fst-btn-ghost danger" onClick={() => setAvatar('')}>
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="fst-form">
                  <div className="fst-form-grid">
                    <label className="fst-field">
                      <span>FULL NAME</span>
                      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
                    </label>
                    <label className="fst-field">
                      <span>LANGUAGE</span>
                      <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                        <option>English</option>
                        <option>Hindi</option>
                        <option>Gujarati</option>
                      </select>
                    </label>
                  </div>
                  <label className="fst-field">
                    <span>EMAIL ADDRESS</span>
                    <input value={user.email || ''} readOnly className="is-readonly" />
                  </label>
                  <div className="fst-form-foot">
                    <button type="button" className="fst-btn-gold" disabled={saving || !name.trim()} onClick={save}>
                      <Check size={15} /> {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </>
            )}

            {tab === 'storage' && (
              <>
                <div className="fst-head">
                  <h1>Settings &amp; Storage</h1>
                  <p>Track your albums, uploaded sheets, live links, and active plan.</p>
                </div>

                <div className="fst-stats-grid">
                  <div className="fst-stat-card">
                    <span className="fst-stat-ico"><BookOpen size={17} /></span>
                    <strong>{albums.length}</strong>
                    <small>Total Albums</small>
                  </div>
                  <div className="fst-stat-card">
                    <span className="fst-stat-ico teal"><ImagePlus size={17} /></span>
                    <strong>{totalPhotos}</strong>
                    <small>Photos / Sheets</small>
                  </div>
                  <div className="fst-stat-card">
                    <span className="fst-stat-ico"><Link2 size={17} /></span>
                    <strong>{liveCount}</strong>
                    <small>Active Live Links</small>
                  </div>
                </div>

                <div className="fst-plan-banner">
                  <div>
                    <small>CURRENT PLAN</small>
                    <h2>{plan?.name || 'One Link Pass'} <em>{plan?.priceLabel || '₹99'}</em></h2>
                    <p>{plan?.tagline || '1 Live-Link 3D Album · Music & QR'}</p>
                  </div>
                  <button type="button" className="fst-btn-gold" onClick={onPricing}>
                    View Plans <ArrowRight size={15} />
                  </button>
                </div>

                <div className="fst-meter-card">
                  <div className="fst-meter-top">
                    <b>Library Usage</b>
                    <span>{totalPhotos} / {maxPhotos} items ({usagePct}%)</span>
                  </div>
                  <div className="fst-meter-track">
                    <i style={{ width: `${usagePct}%` }} />
                  </div>
                  <small>Uploaded albums, covers, passwords, and custom music sync across your local Wi-Fi devices automatically.</small>
                </div>
              </>
            )}

            {tab === 'privacy' && (
              <>
                <div className="fst-head">
                  <h1>Privacy &amp; Security</h1>
                  <p>How your albums, client passwords, and live links stay protected.</p>
                </div>

                <div className="fst-privacy-list">
                  <div className="fst-privacy-item">
                    <span><Lock size={17} /></span>
                    <div>
                      <b>Client Password Gate</b>
                      <small>Set or change a password anytime from the Link / Lock button on any Dashboard album card.</small>
                    </div>
                  </div>
                  <div className="fst-privacy-item">
                    <span><EyeOff size={17} /></span>
                    <div>
                      <b>Private Until Shared</b>
                      <small>Draft albums stay inside your account and are never visible until you generate a Live Link.</small>
                    </div>
                  </div>
                  <div className="fst-privacy-item">
                    <span><ShieldCheck size={17} /></span>
                    <div>
                      <b>Encrypted Account Login</b>
                      <small>Passwords are hashed with SHA-256 identically across localhost and Wi-Fi IP links.</small>
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function PublishSharePage({ album, onBack, onPreview, onRepublish }) {
  const [copied, setCopied] = useState(false);
  const link = album.shareSlug ? `${location.origin}/share/${album.shareSlug}` : '';
  const ensureLink = async () => { if (link) return link; await onRepublish(); return ''; };
  const copy = async () => { if (!link) { await onRepublish(); return; } try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { window.prompt('Copy this link', link); } };
  const shareText = `${album.title} — view our Flipora album`;
  const whatsapp = async () => { const url = link || await ensureLink(); if (url) window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${url}`)}`, '_blank', 'noopener,noreferrer'); };
  const facebook = async () => { const url = link || await ensureLink(); if (url) window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer'); };
  const email = async () => { const url = link || await ensureLink(); if (!url) return; const body = encodeURIComponent(shareText + '\n\n' + url); location.href = `mailto:?subject=${encodeURIComponent(album.title)}&body=${body}`; };
  const systemShare = async () => { const url = link || await ensureLink(); if (!url) return; if (navigator.share) { try { await navigator.share({ title: album.title, text: shareText, url }); } catch { } } else { await copy(); } };
  const qrUrl = link ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(link)}` : '';
  const coverSrc = album.cover || album.photos?.[0]?.src || '/assets/landing/occasion-wedding.jpg';
  const itemCount = album.pages?.length || 0;

  return (
    <main className="fpb-page">
      <div className="fpb-wrap">
        <div className="fpb-topbar">
          <button type="button" className="fst-back-pill" onClick={onBack}>
            <ArrowLeft size={15} /> Back to My Collections
          </button>
          <span className="fst-kicker">READY TO SHARE</span>
        </div>

        <div className="fpb-grid">
          {/* Left Main Share Card */}
          <section className="fpb-card">
            <div className="fpb-hero">
              <div className="fpb-check-orb"><Check size={24} /></div>
              <div>
                <small className="fpb-eyebrow">PUBLISHED SUCCESSFULLY</small>
                <h1>Your Album is Ready!</h1>
                <p>Share one smooth live link, send on WhatsApp, or print the QR code right onto your album cover.</p>
              </div>
            </div>

            <div className="fpb-status-row">
              <span className="ok"><i /> Live Link Active</span>
              {album.clientPassword ? (
                <span className="gold"><Lock size={11} /> Password Protected</span>
              ) : (
                <span>Public Access</span>
              )}
              {album.musicId && (
                <span className="teal"><Music size={11} /> Music Included</span>
              )}
            </div>

            <div className="fpb-link-box">
              <input readOnly value={link || 'Publish once to generate your share link'} aria-label="Live album share link" />
              <button type="button" className="fst-btn-gold" onClick={copy}>
                {copied ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy Link</>}
              </button>
            </div>

            <div className="fpb-social-grid">
              <button type="button" onClick={whatsapp}>
                <i className="wa">WA</i>
                <span>WhatsApp</span>
              </button>
              <button type="button" onClick={facebook}>
                <i className="fb">f</i>
                <span>Facebook</span>
              </button>
              <button type="button" onClick={email}>
                <i className="em">@</i>
                <span>Email</span>
              </button>
              <button type="button" onClick={systemShare}>
                <i className="sh"><Share2 size={14} /></i>
                <span>More</span>
              </button>
            </div>

            {qrUrl && (
              <div className="fpb-qr-card">
                <div className="fpb-qr-img">
                  <img src={qrUrl} alt="Album QR Code" />
                </div>
                <div className="fpb-qr-copy">
                  <b>Print-Ready QR Code</b>
                  <span>Scan from any phone camera to open this 3D album instantly.</span>
                  <a
                    href={qrUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={`${(album.title || 'flipora-album').replace(/\s+/g, '-').toLowerCase()}-qr.png`}
                  >
                    <Download size={13} /> Open / Download QR
                  </a>
                </div>
              </div>
            )}

            <div className="fpb-note">
              <Share2 size={16} />
              <div>
                <b>{album.clientPassword ? 'Password lock is active on this link.' : 'Anyone with this link can view the album.'}</b>
                <span>No Flipora login required. Fits smoothly on phones, iPads, and desktops.</span>
              </div>
            </div>

            <div className="fpb-actions">
              <button type="button" className="fst-btn-outline lg" onClick={onBack}>My Collections</button>
              <button type="button" className="fst-btn-gold lg" onClick={onPreview}>
                <Eye size={15} /> View 3D Album
              </button>
            </div>
          </section>

          {/* Right Luxury Album Cover Showcase */}
          <aside className="fpb-showcase" onClick={onPreview} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onPreview()}>
            <div className="fpb-cover-frame">
              <img src={coverSrc} alt={album.title || 'Album cover'} />
              <div className="fpb-cover-overlay">
                <span className="fpb-cover-size">{album.sizeName || album.sizeStyle || '12 × 36 inch'}</span>
                <h3>{album.title || 'Untitled Album'}</h3>
                <small>{itemCount} item{itemCount === 1 ? '' : 's'} · {album.musicId ? 'With Music' : 'Ready to Share'}</small>
                <span className="fpb-cover-cta"><Eye size={13} /> Open 3D Preview</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Editor({ album, pageIndex, plan, usedPages, remainingPages, uploading, uploadProgress, failedUploads, onRetryFailed, photoSearch, setPhotoSearch, inputPhotosRef, onUploadPhotos, onDeletePhoto, onLayout, onAssign, onRemoveSlot, onPageChange, onNextPage, onAddPage, onDeletePage, onDuplicatePage, onMovePage, onReorderPage, onUpdatePage, onUpdatePhoto, onReplacePhoto, onSetCover, onUploadMusic, onDeleteMusic, onSetActiveMusic, onSelectPresetMusic, onRemoveActiveMusic, onUpdateAlbum, onPreview, onPublish, onSave, onUndo, onRedo, canUndo, canRedo, onBack }) {
  const page = album.pages[pageIndex] || album.pages[0];
  const [sourcePhotoId, setSourcePhotoId] = useState('');
  const [canvasPhotoId, setCanvasPhotoId] = useState('');
  const [canvasZoom, setCanvasZoom] = useState(100);
  const [activeTextId, setActiveTextId] = useState(null);
  const [leftTab, setLeftTab] = useState('layouts');
  const [rightTab, setRightTab] = useState('page');
  const [layoutCategory, setLayoutCategory] = useState('all');
  const [photoView, setPhotoView] = useState('all');
  const [photoSort, setPhotoSort] = useState('newest');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [bgMode, setBgMode] = useState(page.pageBgImage ? 'image' : page.pageTexture && page.pageTexture !== 'none' ? 'texture' : 'color');
  const [showSafeArea, setShowSafeArea] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(album.title);
  const [editorPlaying, setEditorPlaying] = useState(false);
  const [editorAudioVolume, setEditorAudioVolume] = useState(0.85);
  const [editorAudioTrackId, setEditorAudioTrackId] = useState(null);
  const editorAudioRef = useRef(null);

  const photosById = useMemo(() => Object.fromEntries((album.photos || []).map((p) => [p.id, p])), [album.photos]);
  const usedIds = useMemo(() => new Set((album.pages || []).flatMap((p) => (p.slots || []).filter(Boolean))), [album.pages]);
  const selectedCanvasPhoto = canvasPhotoId ? photosById[canvasPhotoId] : null;
  const selectedCanvasSlot = canvasPhotoId ? (page.slots || []).findIndex((id) => id === canvasPhotoId) : -1;
  const selectedSize = ALBUM_SIZE_MAP[album.sizeStyle] || ALBUM_SIZES[0];
  const resolution = String(selectedSize.resolution || '').match(/(\d+)\s*×\s*(\d+)/);
  const pageWidth = resolution?.[1] || '—';
  const pageHeight = resolution?.[2] || '—';

  useEffect(() => {
    setSourcePhotoId('');
    setCanvasPhotoId('');
    setActiveTextId(null);
    setBgMode(page.pageBgImage ? 'image' : page.pageTexture && page.pageTexture !== 'none' ? 'texture' : 'color');
  }, [page.id]);

  useEffect(() => setTitleDraft(album.title), [album.title]);

  const currentActiveTrack = useMemo(() => {
    const trackId = page.musicId || album.musicId || album.musicLibrary?.[0]?.id;
    return (album.musicLibrary || []).find((m) => m.id === trackId) || null;
  }, [page.musicId, album.musicId, album.musicLibrary]);

  const pageHasOwnTrack = Boolean(page.musicId && page.musicId !== album.musicId);

  const toggleEditorMusic = (trackToPlay = currentActiveTrack) => {
    if (!trackToPlay?.src || !editorAudioRef.current) return;
    if (editorPlaying && editorAudioTrackId === trackToPlay.id) {
      editorAudioRef.current.pause();
      setEditorPlaying(false);
      return;
    }
    editorAudioRef.current.src = trackToPlay.src;
    editorAudioRef.current.volume = editorAudioVolume;
    editorAudioRef.current.play().then(() => {
      setEditorPlaying(true);
      setEditorAudioTrackId(trackToPlay.id);
    }).catch(() => setEditorPlaying(false));
  };

  const textBoxes = useMemo(() => {
    if (Array.isArray(page.textBoxes) && page.textBoxes.length) return page.textBoxes;
    if (!page.text?.trim()) return [];
    return [{
      id: 'legacy-text', text: page.text, x: clamp(Number(page.textX) || 50, 4, 96), y: clamp(Number(page.textY) || 84, 4, 96),
      font: page.font || 'Playfair Display', fontSize: Number(page.fontSize) || 26, textAlign: page.textAlign || 'center',
      color: page.textColor || '#2b211a', style: page.textStyle || 'clean'
    }];
  }, [page.textBoxes, page.text, page.textX, page.textY, page.font, page.fontSize, page.textAlign, page.textColor, page.textStyle]);

  const activeTextBox = textBoxes.find((t) => t.id === activeTextId) || null;
  const updateTextBox = (id, patch) => {
    const next = textBoxes.map((tb) => tb.id === id ? { ...tb, ...patch } : tb);
    onUpdatePage({ textBoxes: next, text: next[0]?.text || '' });
  };
  const addTextBox = (preset = null) => {
    const box = {
      id: makeId(), text: preset?.text || 'Your story starts here…', font: preset?.font || 'Dancing Script',
      fontSize: preset?.fontSize || 32, textAlign: 'center', color: preset?.color || '#2b211a', style: preset?.style || 'clean',
      x: 50, y: Math.min(84, 34 + textBoxes.length * 13), width: 60, padding: 12
    };
    const next = [...textBoxes, box];
    onUpdatePage({ textBoxes: next, text: next[0]?.text || '' });
    setActiveTextId(box.id);
    setRightTab('text');
  };
  const deleteTextBox = (id) => {
    const next = textBoxes.filter((tb) => tb.id !== id);
    onUpdatePage({ textBoxes: next, text: next[0]?.text || '' });
    setActiveTextId(null);
  };

  const filteredLayouts = useMemo(() => {
    if (layoutCategory === 'all') return LAYOUTS;
    const groups = {
      classic: ['fullbleed', 'classic_spread', 'single', 'split'],
      modern: ['modern_minimal', 'trio', 'photo_text'],
      collage: ['collage_grid', 'grid4', 'collage5', 'mixed_layout'],
      magazine: ['magazine_style', 'storytelling', 'artistic', 'overlapping_frames']
    };
    return LAYOUTS.filter((l) => (groups[layoutCategory] || []).includes(l.id));
  }, [layoutCategory]);

  const filteredPhotos = useMemo(() => {
    let list = (album.photos || []).filter((p) => (p.name || '').toLowerCase().includes(photoSearch.toLowerCase()));
    if (photoView === 'unused') list = list.filter((p) => !usedIds.has(p.id));
    if (photoView === 'favorites') list = list.filter((p) => p.favorite);
    if (photoSort === 'name') list = [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    else list = [...list].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return list;
  }, [album.photos, photoSearch, photoView, photoSort, usedIds]);

  const handleTitleSubmit = () => {
    setIsEditingTitle(false);
    const next = titleDraft.trim();
    if (next && next !== album.title) onUpdateAlbum((a) => ({ ...a, title: next }));
  };

  const dragStart = (e, id) => {
    e.dataTransfer.setData('text/photo-id', id);
    e.dataTransfer.effectAllowed = 'move';
  };
  const placePhoto = (id, idx) => {
    if (!id) return;
    onAssign(id, idx);
    setSourcePhotoId('');
    setCanvasPhotoId(id);
    setRightTab('photo');
  };
  const drop = (e, idx) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/photo-id');
    if (id) placePhoto(id, idx);
  };
  const addPhotoToFirstEmpty = (id) => {
    const idx = (page.slots || []).findIndex((slot) => !slot);
    if (idx >= 0) placePhoto(id, idx);
    else setSourcePhotoId(id);
  };

  const removePhotoFromPage = () => {
    if (selectedCanvasSlot < 0) return;
    onRemoveSlot(selectedCanvasSlot);
    setCanvasPhotoId('');
  };

  const resetSelectedPhoto = () => {
    if (!selectedCanvasPhoto) return;
    onUpdatePhoto(selectedCanvasPhoto.id, { zoom: 1, panX: 0, panY: 0, focusX: 50, focusY: 50, rotation: 0 });
  };

  // --- Canva-Style Custom Frame & Overlay Panel Builder ---
  const [activePanelId, setActivePanelId] = useState(null);
  const [selectedFrameIdx, setSelectedFrameIdx] = useState(null);

  const ensureScrapbookFrames = (p) => {
    const map = { ...(p.scrapbookFrames || {}) };
    (p.slots || []).forEach((_, i) => {
      if (!map[i]) map[i] = { ...defaultScrapbookFrame(p, i), shape: 'rect', zIndex: i + 2 };
    });
    return map;
  };

  const addCustomFrame = (shape = 'rect', dims = null) => {
    const currentSlots = Array.isArray(page.slots) ? page.slots : [];
    const nextIdx = currentSlots.length;
    const frames = ensureScrapbookFrames(page);
    const w = shape === 'circle' || shape === 'heart' ? 22 : shape === 'arch' ? 22 : shape === 'wide' ? 42 : shape === 'portrait' ? 20 : shape === 'pill' ? 30 : 26;
    const h = shape === 'circle' || shape === 'heart' ? 38 : shape === 'arch' ? 42 : shape === 'wide' ? 26 : shape === 'portrait' ? 38 : shape === 'pill' ? 24 : 30;
    const defaults = dims || {
      x: Math.round(((100 - w) / 2) * 10) / 10,
      y: Math.round(((100 - h) / 2) * 10) / 10,
      w,
      h
    };
    const actualShape = shape === 'wide' || shape === 'portrait' ? 'rect' : shape;
    frames[nextIdx] = { ...defaults, shape: actualShape, zIndex: nextIdx + 10 };
    onUpdatePage({
      storyMode: true,
      slots: [...currentSlots, null],
      scrapbookFrames: frames
    });
    setSelectedFrameIdx(nextIdx);
    setCanvasPhotoId('');
    setActivePanelId(null);
  };

  const duplicateCustomFrame = (idx) => {
    const currentSlots = Array.isArray(page.slots) ? page.slots : [];
    if (idx < 0 || idx >= currentSlots.length) return;
    const frames = ensureScrapbookFrames(page);
    const src = frames[idx] || defaultScrapbookFrame(page, idx);
    const nextIdx = currentSlots.length;
    frames[nextIdx] = {
      ...src,
      x: clamp((Number(src.x) || 10) + 4, 0, 100 - (Number(src.w) || 26)),
      y: clamp((Number(src.y) || 10) + 4, 0, 100 - (Number(src.h) || 28)),
      zIndex: (Number(src.zIndex) || 5) + 1
    };
    onUpdatePage({
      storyMode: true,
      slots: [...currentSlots, null],
      scrapbookFrames: frames
    });
    setSelectedFrameIdx(nextIdx);
  };

  const deleteCustomFrame = (idx) => {
    const currentSlots = Array.isArray(page.slots) ? page.slots : [];
    if (idx < 0 || idx >= currentSlots.length) return;
    const frames = ensureScrapbookFrames(page);
    const nextSlots = [];
    const nextFrames = {};
    currentSlots.forEach((slotId, i) => {
      if (i === idx) return;
      nextFrames[nextSlots.length] = frames[i] || defaultScrapbookFrame(page, i);
      nextSlots.push(slotId);
    });
    onUpdatePage({ storyMode: true, slots: nextSlots, scrapbookFrames: nextFrames });
    setSelectedFrameIdx(null);
    setCanvasPhotoId('');
  };

  const clearAllFrames = () => {
    onUpdatePage({ storyMode: true, slots: [], scrapbookFrames: {} });
    setSelectedFrameIdx(null);
    setCanvasPhotoId('');
  };

  const updateFrameMeta = (idx, patch) => {
    const frames = ensureScrapbookFrames(page);
    frames[idx] = { ...(frames[idx] || defaultScrapbookFrame(page, idx)), ...patch };
    onUpdatePage({ storyMode: true, scrapbookFrames: frames });
  };

  const addDecorPanel = (preset = 'strip-light') => {
    const existing = Array.isArray(page.decorPanels) ? page.decorPanels : [];
    const configs = {
      'strip-light': { type: 'solid', label: 'Light Strip', x: 72, y: 0, w: 23, h: 100, color: '#dbd9d7', opacity: 96, zIndex: 4 },
      'strip-cream': { type: 'solid', label: 'Cream Card', x: 5, y: 12, w: 28, h: 76, color: '#f6efe6', opacity: 94, zIndex: 4 },
      'vignette-left': { type: 'gradient-left', label: 'Dark Vignette', x: 0, y: 0, w: 58, h: 100, color: '#0d0b0a', opacity: 78, zIndex: 3 },
      'glass-bar': { type: 'solid', label: 'Glass Strip', x: 10, y: 74, w: 80, h: 18, color: '#ffffff', opacity: 72, zIndex: 5 }
    };
    const cfg = configs[preset] || configs['strip-light'];
    const panel = { id: makeId(), ...cfg };
    onUpdatePage({ storyMode: true, decorPanels: [...existing, panel] });
    setActivePanelId(panel.id);
    setCanvasPhotoId('');
    setSelectedFrameIdx(null);
  };

  const updateDecorPanel = (id, patch) => {
    const next = (page.decorPanels || []).map((pn) => (pn.id === id ? { ...pn, ...patch } : pn));
    onUpdatePage({ decorPanels: next });
  };

  const deleteDecorPanel = (id) => {
    onUpdatePage({ decorPanels: (page.decorPanels || []).filter((pn) => pn.id !== id) });
    if (activePanelId === id) setActivePanelId(null);
  };

  // 1-Click Canva Spread Templates Gallery (auto-fills album photos!)
  const applyCanvaTemplate = (templateId) => {
    const available = (album.photos || []).map((p) => p.id);
    const pick = (i) => available[i] || null;
    let patch = null;

    if (templateId === 'wedding-strip') {
      const newTextBoxes = [
        { id: makeId(), text: 'Happy Wedding', x: 24, y: 51, width: 42, font: 'Great Vibes', fontSize: 54, textAlign: 'center', color: '#ffffff', style: 'clean' },
        { id: makeId(), text: 'OLIVIA & DANIEL', x: 24, y: 62, width: 36, font: 'DM Sans', fontSize: 15, textAlign: 'center', color: '#f3eee8', style: 'clean' },
        { id: makeId(), text: '10.10.2025', x: 24, y: 68, width: 26, font: 'DM Sans', fontSize: 13, textAlign: 'center', color: '#e6dfd8', style: 'clean' },
        { id: makeId(), text: 'HAPPY WEDDING', x: 84, y: 7, width: 22, font: 'Playfair Display', fontSize: 12, textAlign: 'center', color: '#2b2420', style: 'clean' },
        { id: makeId(), text: 'Forever begins today.', x: 84, y: 93, width: 22, font: 'Playfair Display', fontSize: 11, textAlign: 'center', color: '#2b2420', style: 'clean' }
      ];
      patch = {
        storyMode: true,
        layout: 'collage_grid',
        pageBgColor: '#1b1816',
        pageBgImage: '',
        slots: [pick(0), pick(1), pick(2), pick(3)],
        scrapbookFrames: {
          0: { x: 0, y: 0, w: 100, h: 100, shape: 'rect', zIndex: 1, locked: true },
          1: { x: 74, y: 12, w: 20, h: 24, shape: 'rect', zIndex: 8 },
          2: { x: 74, y: 38.5, w: 20, h: 24, shape: 'rect', zIndex: 8 },
          3: { x: 74, y: 65, w: 20, h: 24, shape: 'rect', zIndex: 8 }
        },
        decorPanels: [
          { id: makeId(), type: 'gradient-left', label: 'Dark Vignette', x: 0, y: 0, w: 58, h: 100, color: '#0b0908', opacity: 82, zIndex: 3, locked: true },
          { id: makeId(), type: 'solid', label: 'Wedding Strip', x: 72, y: 0, w: 24, h: 100, color: '#dad8d6', opacity: 96, zIndex: 6, locked: false }
        ],
        textBoxes: newTextBoxes,
        text: newTextBoxes[0].text
      };
    } else if (templateId === 'editorial-split') {
      const newTextBoxes = [
        { id: makeId(), text: 'SPECIAL EDITION', x: 20, y: 24, width: 28, font: 'DM Sans', fontSize: 12, textAlign: 'left', color: '#9f6b47', style: 'clean' },
        { id: makeId(), text: 'Our Love\nStory', x: 20, y: 45, width: 30, font: 'Playfair Display', fontSize: 42, textAlign: 'left', color: '#1f1712', style: 'clean' },
        { id: makeId(), text: 'Every frame captures a promise we will treasure forever.', x: 20, y: 66, width: 28, font: 'DM Sans', fontSize: 14, textAlign: 'left', color: '#5f4e42', style: 'clean' },
        { id: makeId(), text: 'CHAPTER 01 · 2026', x: 20, y: 84, width: 28, font: 'DM Sans', fontSize: 11, textAlign: 'left', color: '#8a7665', style: 'clean' }
      ];
      patch = {
        storyMode: true,
        layout: 'split',
        pageBgColor: '#f6efe6',
        pageBgImage: '',
        slots: [pick(0), pick(1)],
        scrapbookFrames: {
          0: { x: 40, y: 0, w: 60, h: 100, shape: 'rect', zIndex: 4 },
          1: { x: 6, y: 74, w: 18, h: 20, shape: 'rounded', zIndex: 9 }
        },
        decorPanels: [
          { id: makeId(), type: 'solid', label: 'Editorial Column', x: 0, y: 0, w: 40, h: 100, color: '#f6efe6', opacity: 100, zIndex: 2, locked: true }
        ],
        textBoxes: newTextBoxes,
        text: newTextBoxes[1].text
      };
    } else if (templateId === 'arch-trio') {
      const newTextBoxes = [
        { id: makeId(), text: 'Timeless Moments', x: 50, y: 11, width: 52, font: 'Great Vibes', fontSize: 42, textAlign: 'center', color: '#3f2e22', style: 'clean' },
        { id: makeId(), text: 'FOREVER & ALWAYS', x: 50, y: 92, width: 40, font: 'DM Sans', fontSize: 12, textAlign: 'center', color: '#876d59', style: 'clean' }
      ];
      patch = {
        storyMode: true,
        layout: 'trio',
        pageBgColor: '#fbf5ee',
        pageBgImage: '',
        slots: [pick(0), pick(1), pick(2)],
        scrapbookFrames: {
          0: { x: 8, y: 24, w: 25, h: 58, shape: 'arch', zIndex: 5 },
          1: { x: 37.5, y: 19, w: 25, h: 66, shape: 'arch', zIndex: 6 },
          2: { x: 67, y: 24, w: 25, h: 58, shape: 'arch', zIndex: 5 }
        },
        decorPanels: [],
        textBoxes: newTextBoxes,
        text: newTextBoxes[0].text
      };
    } else if (templateId === 'polaroid-trio') {
      const newTextBoxes = [
        { id: makeId(), text: 'Golden Hour Memories', x: 50, y: 11, width: 56, font: 'Great Vibes', fontSize: 40, textAlign: 'center', color: '#f8efe5', style: 'clean' },
        { id: makeId(), text: 'CAPTURED WITH LOVE', x: 50, y: 92, width: 42, font: 'DM Sans', fontSize: 11, textAlign: 'center', color: '#cab8a8', style: 'clean' }
      ];
      patch = {
        storyMode: true,
        layout: 'trio',
        pageBgColor: '#211c19',
        pageBgImage: '',
        slots: [pick(0), pick(1), pick(2)],
        scrapbookFrames: {
          0: { x: 7, y: 22, w: 27, h: 56, shape: 'rounded', zIndex: 5 },
          1: { x: 36.5, y: 26, w: 27, h: 56, shape: 'rounded', zIndex: 6 },
          2: { x: 66, y: 21, w: 27, h: 56, shape: 'rounded', zIndex: 5 }
        },
        decorPanels: [],
        textBoxes: newTextBoxes,
        text: newTextBoxes[0].text
      };
    } else if (templateId === 'circle-story') {
      const newTextBoxes = [
        { id: makeId(), text: 'Moments\nThat Matter', x: 24, y: 46, width: 32, font: 'Playfair Display', fontSize: 34, textAlign: 'left', color: '#241a13', style: 'clean' },
        { id: makeId(), text: 'Simple, warm, and unforgettable.', x: 24, y: 66, width: 30, font: 'DM Sans', fontSize: 13, textAlign: 'left', color: '#786354', style: 'clean' }
      ];
      patch = {
        storyMode: true,
        layout: 'trio',
        pageBgColor: '#f7f2eb',
        pageBgImage: '',
        slots: [pick(0), pick(1), pick(2)],
        scrapbookFrames: {
          0: { x: 42, y: 12, w: 34, h: 60, shape: 'circle', zIndex: 5 },
          1: { x: 71, y: 50, w: 19, h: 34, shape: 'circle', zIndex: 8 },
          2: { x: 68, y: 10, w: 14, h: 25, shape: 'circle', zIndex: 7 }
        },
        decorPanels: [],
        textBoxes: newTextBoxes,
        text: newTextBoxes[0].text
      };
    } else if (templateId === 'gallery-duo') {
      const newTextBoxes = [
        { id: makeId(), text: 'THE COLLECTION · 2026', x: 50, y: 89, width: 46, font: 'Playfair Display', fontSize: 14, textAlign: 'center', color: '#3b3028', style: 'clean' }
      ];
      patch = {
        storyMode: true,
        layout: 'split',
        pageBgColor: '#ffffff',
        pageBgImage: '',
        slots: [pick(0), pick(1)],
        scrapbookFrames: {
          0: { x: 8, y: 13, w: 40, h: 68, shape: 'rect', zIndex: 4 },
          1: { x: 52, y: 13, w: 40, h: 68, shape: 'rect', zIndex: 4 }
        },
        decorPanels: [],
        textBoxes: newTextBoxes,
        text: newTextBoxes[0].text
      };
    }

    if (patch) {
      onUpdatePage(patch);
      setCanvasPhotoId('');
      setActivePanelId(null);
      setSelectedFrameIdx(null);
    }
  };

  const applyCanvaWeddingStrip = () => applyCanvaTemplate('wedding-strip');

  // Canva-style Keyboard Shortcuts (Undo/Redo, Escape, Arrow Nudge)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) onRedo?.();
        else onUndo?.();
        return;
      }
      if (e.key === 'Escape') {
        setCanvasPhotoId('');
        setSelectedFrameIdx(null);
        setActivePanelId(null);
        setActiveTextId(null);
        return;
      }
      if (page.storyMode && selectedFrameIdx !== null && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const meta = page.scrapbookFrames?.[selectedFrameIdx] || defaultScrapbookFrame(page, selectedFrameIdx);
        if (meta?.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 5 : 1;
        const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
        const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
        updateFrameMeta(selectedFrameIdx, {
          x: clamp((Number(meta.x) || 0) + dx, 0, 100 - (Number(meta.w) || 20)),
          y: clamp((Number(meta.y) || 0) + dy, 0, 100 - (Number(meta.h) || 20))
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [page, selectedFrameIdx, onUndo, onRedo]);

  const setBackgroundColor = (color) => {
    setBgMode('color');
    onUpdatePage({ pageBgColor: color, pageBgImage: '', pageTexture: 'none' });
  };
  const setBackgroundImage = (src) => {
    setBgMode('image');
    onUpdatePage({ pageBgImage: src, pageTexture: 'none' });
  };
  const uploadBackgroundImage = async (file) => {
    if (!file || !file.type?.startsWith('image/')) return;
    try {
      const rawUrl = await fileToDataUrl(file);
      let finalUrl = rawUrl;
      if (file.size > 700 * 1024) {
        const img = await new Promise((res, rej) => {
          const el = new Image();
          el.onload = () => res(el);
          el.onerror = rej;
          el.src = rawUrl;
        });
        const maxW = 1920;
        const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * scale));
        c.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, c.width, c.height);
        finalUrl = c.toDataURL('image/jpeg', 0.86);
      }
      setBgMode('image');
      onUpdatePage({ pageBgImage: finalUrl, pageTexture: 'none' });
    } catch (err) {
      console.error('Background upload failed:', err);
    }
  };
  const setTexture = (texture) => {
    setBgMode('texture');
    onUpdatePage({ pageTexture: texture, pageBgImage: '' });
  };

  const textureOptions = [
    ['paper', 'Soft Paper'], ['linen', 'Linen'], ['dots', 'Dots'], ['grid', 'Grid'], ['warm', 'Warm Grain']
  ];

  return <main className="ed2-page">
    <audio ref={editorAudioRef} loop />

    <header className="ed2-topbar">
      <div className="ed2-top-left">
        <button className="ed2-icon-btn" onClick={onBack} title="Back to albums"><ArrowLeft size={18} /></button>
        <div className="ed2-album-title">
          {isEditingTitle ? <input autoFocus value={titleDraft} onChange={(e) => setTitleDraft(e.target.value)} onBlur={handleTitleSubmit} onKeyDown={(e) => e.key === 'Enter' && handleTitleSubmit()} /> :
            <button className="ed2-title-button" onClick={() => setIsEditingTitle(true)}>{album.title}<Edit3 size={13} /></button>}
          <span>{album.sizeName || selectedSize.name} · {album.pages.length} pages · {album.photos.length} photos</span>
        </div>
      </div>
      <div className="ed2-top-actions">
        <span className="ed2-save-state"><Check size={13} /> Auto-save on</span>
        <button className="ed2-icon-btn" disabled={!canUndo} onClick={onUndo} title="Undo"><Undo2 size={17} /></button>
        <button className="ed2-icon-btn" disabled={!canRedo} onClick={onRedo} title="Redo"><Redo2 size={17} /></button>
        <button className="ed2-secondary-btn" onClick={onSave}><Save size={15} /> Save</button>
        <button className="ed2-secondary-btn" onClick={onPreview}><Eye size={15} /> Preview</button>
        <button className="ed2-primary-btn" onClick={onPublish}><Share2 size={15} /> Publish</button>
      </div>
    </header>

    <div className="ed2-workspace">
      <aside className="ed2-left">
        <nav className="ed2-tool-rail">
          {[
            ['layouts', <LayoutGrid size={18} />, 'Layouts'],
            ['frames', <Layers size={18} />, 'Frames'],
            ['uploads', <Upload size={18} />, 'Uploads'],
            ['design', <Palette size={18} />, 'Design'],
            ['text', <Type size={18} />, 'Text'],
            ['music', <Music size={18} />, 'Music']
          ].map(([id, icon, label]) => <button key={id} className={leftTab === id ? 'active' : ''} onClick={() => setLeftTab(id)}>{icon}<span>{label}</span></button>)}
        </nav>

        <section className="ed2-left-panel">
          {leftTab === 'layouts' && <>
            <div className="ed2-panel-heading"><div><small>PAGE</small><h3>Layouts</h3></div><span>{LAYOUT_MAP[page.layout]?.slots || 1} slots</span></div>
            <div className="ed2-chip-row">{['all', 'classic', 'modern', 'collage', 'magazine'].map((cat) => <button key={cat} className={layoutCategory === cat ? 'active' : ''} onClick={() => setLayoutCategory(cat)}>{cat}</button>)}</div>
            <div className="ed2-layout-grid">{filteredLayouts.map((l) => <button key={l.id} className={page.layout === l.id ? 'active' : ''} onClick={() => onLayout(l.id)}><LayoutIcon id={l.id} /><b>{l.name.replace(/^\d+\.\s*/, '')}</b><small>{l.slots} photo{l.slots > 1 ? 's' : ''}</small>{page.layout === l.id && <i><Check size={11} /></i>}</button>)}</div>
          </>}

          {leftTab === 'frames' && <>
            <div className="ed2-panel-heading"><div><small>CANVA MODE</small><h3>Custom Frames</h3></div><span>{(page.slots || []).length} frames</span></div>

            {/* 1-Click Canva Spread Templates Gallery */}
            <div className="ed2-section">
              <label>Canva Spread Templates</label>
              <div className="cnv-tpl-grid">
                {[
                  { id: 'wedding-strip', name: 'Wedding Strip', sub: 'Hero + 3 strip', cls: 'tpl-strip' },
                  { id: 'editorial-split', name: 'Editorial Split', sub: 'Magazine duo', cls: 'tpl-split' },
                  { id: 'arch-trio', name: 'Arch Trio', sub: '3 curved arches', cls: 'tpl-arch' },
                  { id: 'polaroid-trio', name: 'Dark Polaroid', sub: 'Moody 3-card', cls: 'tpl-pol' },
                  { id: 'circle-story', name: 'Circle Story', sub: '3 circle masks', cls: 'tpl-circle' },
                  { id: 'gallery-duo', name: 'Gallery Duo', sub: 'Clean diptych', cls: 'tpl-duo' }
                ].map((tpl) => (
                  <button key={tpl.id} type="button" className="cnv-tpl-card" onClick={() => applyCanvaTemplate(tpl.id)}>
                    <div className={`cnv-tpl-thumb ${tpl.cls}`} aria-hidden="true">
                      <i /><i /><i />
                    </div>
                    <b>{tpl.name}</b>
                    <small>{tpl.sub}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="ed2-section">
              <label>Add Custom Photo Frame</label>
              <div className="cnv-shape-grid">
                {[
                  ['rect', 'Rect', 'r-rect'],
                  ['rounded', 'Rounded', 'r-round'],
                  ['circle', 'Circle', 'r-circle'],
                  ['arch', 'Arch', 'r-arch'],
                  ['pill', 'Pill', 'r-pill'],
                  ['heart', 'Heart', 'r-heart']
                ].map(([shape, label, cls]) => (
                  <button key={shape} type="button" className="cnv-shape-btn" onClick={() => addCustomFrame(shape)}>
                    <i className={`cnv-shape-ico ${cls}`} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="ed2-section">
              <label>Add Strip / Overlay Panel</label>
              <div className="cnv-panel-grid">
                <button type="button" onClick={() => addDecorPanel('strip-light')}><span className="cnv-dot light" /> Light Strip</button>
                <button type="button" onClick={() => addDecorPanel('strip-cream')}><span className="cnv-dot cream" /> Cream Card</button>
                <button type="button" onClick={() => addDecorPanel('vignette-left')}><span className="cnv-dot dark" /> Vignette Fade</button>
                <button type="button" onClick={() => addDecorPanel('glass-bar')}><span className="cnv-dot glass" /> Glass Bar</button>
              </div>
            </div>

            {(page.decorPanels || []).length > 0 && (
              <div className="ed2-section">
                <label>Overlay Panels ({page.decorPanels.length})</label>
                <div className="cnv-layer-list">
                  {page.decorPanels.map((pn) => (
                    <div key={pn.id} className={`cnv-layer-item ${activePanelId === pn.id ? 'active' : ''}`} onClick={() => { setActivePanelId(pn.id); setCanvasPhotoId(''); }}>
                      <span className="cnv-layer-swatch" style={{ background: pn.color }} />
                      <b>{pn.label || 'Panel'}</b>
                      <input type="color" value={pn.color || '#dad8d6'} onChange={(e) => updateDecorPanel(pn.id, { color: e.target.value })} onClick={(e) => e.stopPropagation()} title="Panel color" />
                      <button type="button" className="danger" onClick={(e) => { e.stopPropagation(); deleteDecorPanel(pn.id); }} title="Delete panel"><Trash2 size={12} /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activePanelId && (page.decorPanels || []).find((pn) => pn.id === activePanelId) && (() => {
              const ap = page.decorPanels.find((pn) => pn.id === activePanelId);
              return (
                <div className="ed2-section cnv-panel-controls">
                  <label className="ed2-range-field"><span>Panel opacity <b>{ap.opacity ?? 95}%</b></span><input type="range" min="10" max="100" value={ap.opacity ?? 95} onChange={(e) => updateDecorPanel(ap.id, { opacity: Number(e.target.value) })} /></label>
                  <label className="ed2-range-field"><span>Layer order <b>{ap.zIndex ?? 4}</b></span><input type="range" min="1" max="20" value={ap.zIndex ?? 4} onChange={(e) => updateDecorPanel(ap.id, { zIndex: Number(e.target.value) })} /></label>
                </div>
              );
            })()}

            <div className="ed2-section">
              <div className="cnv-list-header">
                <label>Photo Frames ({(page.slots || []).length})</label>
                {(page.slots || []).length > 0 && (
                  <button type="button" className="cnv-clear-all-btn" onClick={clearAllFrames}>Clear all</button>
                )}
              </div>
              {(page.slots || []).length === 0 ? (
                <div className="cnv-empty-frames-box">
                  <ImagePlus size={18} />
                  <span>No frames yet — tap any shape above to add one in the center.</span>
                </div>
              ) : (
                <div className="cnv-frame-cards">
                  {(page.slots || []).map((sid, idx) => {
                    const p = sid ? photosById[sid] : null;
                    const meta = page.scrapbookFrames?.[idx];
                    const shapeLabel = (FRAME_SHAPE_MAP[meta?.shape] || FRAME_SHAPES[0]).label;
                    const isActive = selectedFrameIdx === idx || Boolean(sid && sid === canvasPhotoId);
                    return (
                      <div
                        key={idx}
                        className={`cnv-frame-card ${isActive ? 'active' : ''}`}
                        onClick={() => {
                          setSelectedFrameIdx(idx);
                          setActivePanelId(null);
                          if (p) { setCanvasPhotoId(p.id); setRightTab('photo'); }
                          else { setCanvasPhotoId(''); }
                        }}
                      >
                        <div className="cnv-fc-top">
                          {p ? <img src={p.src} alt="" className="cnv-fc-thumb" /> : <span className="cnv-fc-num">{idx + 1}</span>}
                          <div className="cnv-fc-meta">
                            <b title={p ? p.name : `Frame ${idx + 1}`}>{p ? (p.name || `Frame ${idx + 1}`) : `Frame ${idx + 1}`}</b>
                            <small>
                              <span className="cnv-fc-pill">{shapeLabel}</span>
                              <span className="cnv-fc-zbadge">z:{Number(meta?.zIndex) || idx + 2}</span>
                              <span className={`cnv-fc-status ${p ? 'filled' : ''}`}>{p ? 'Photo' : 'Empty'}</span>
                            </small>
                          </div>
                        </div>
                        <div className="cnv-fc-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => updateFrameMeta(idx, { zIndex: Math.max(1, (Number(meta?.zIndex) || idx + 2) - 1) })}
                            title="Send backward (decrease z-index)"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => updateFrameMeta(idx, { zIndex: (Number(meta?.zIndex) || idx + 2) + 2 })}
                            title="Bring forward (increase z-index)"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateCustomFrame(idx)}
                            title="Duplicate frame"
                          >
                            <Copy size={11} />
                          </button>
                          <button
                            type="button"
                            className="danger"
                            onClick={() => deleteCustomFrame(idx)}
                            title="Delete frame"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>}

          {leftTab === 'uploads' && <>
            <div className="ed2-panel-heading"><div><small>CANVA UPLOADS</small><h3>Your Photos</h3></div><span>{(album.photos || []).length}</span></div>
            <label className="cnv-upload-btn">
              <Upload size={15} /> Upload Photos
              <input hidden multiple type="file" accept="image/*" onChange={(e) => { onUploadPhotos(e.target.files); e.target.value = ''; }} />
            </label>
            <p className="cnv-upload-hint">Drag any photo directly onto a frame, or click to select &amp; tap a frame.</p>
            <div className="cnv-uploads-grid">
              {(album.photos || []).map((p) => {
                const isSrc = sourcePhotoId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`cnv-upload-tile ${isSrc ? 'active' : ''}`}
                    draggable
                    onDragStart={(e) => dragStart(e, p.id)}
                    onClick={() => setSourcePhotoId(isSrc ? '' : p.id)}
                    title={p.name || 'Drag to frame'}
                  >
                    <img src={p.src} alt={p.name || ''} loading="lazy" />
                    {usedIds.has(p.id) && <span className="cnv-used-dot">In use</span>}
                  </button>
                );
              })}
              {!(album.photos || []).length && (
                <div className="cnv-empty-frames-box" style={{ gridColumn: '1 / -1' }}>
                  <ImagePlus size={18} />
                  <span>Upload your photos to drag them into frames.</span>
                </div>
              )}
            </div>
          </>}

          {leftTab === 'design' && <>
            <div className="ed2-panel-heading"><div><small>PAGE</small><h3>Design</h3></div><button className={`ed2-mini-toggle ${page.storyMode ? 'active' : ''}`} onClick={() => onUpdatePage({ storyMode: !page.storyMode })}>{page.storyMode ? 'Scrapbook On' : 'Scrapbook Off'}</button></div>
            <div className="ed2-section">
              <label>Background</label>
              <div className="ed2-segmented"><button className={bgMode === 'color' ? 'active' : ''} onClick={() => setBgMode('color')}>Color</button><button className={bgMode === 'image' ? 'active' : ''} onClick={() => setBgMode('image')}>Photo</button><button className={bgMode === 'texture' ? 'active' : ''} onClick={() => setBgMode('texture')}>Texture</button></div>
              {bgMode === 'color' && <div className="ed2-color-grid">{['#fffdf9', '#ffffff', '#fbf0e7', '#fae4d2', '#e9efe8', '#e9eef7', '#f6e8ee', '#2b2521'].map((c) => <button key={c} className={(page.pageBgColor || '#fffdf9') === c && !page.pageBgImage ? 'active' : ''} style={{ background: c }} onClick={() => setBackgroundColor(c)} />)}<label className="ed2-color-picker"><input type="color" value={page.pageBgColor || '#fffdf9'} onChange={(e) => setBackgroundColor(e.target.value)} /><span>+</span></label></div>}
              {bgMode === 'image' && (
                <div className="cnv-bg-photo-panel">
                  <label className="cnv-upload-btn">
                    <Upload size={14} /> Upload BG Image
                    <input hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadBackgroundImage(f); e.target.value = ''; }} />
                  </label>
                  {page.pageBgImage && (
                    <div className="cnv-bg-adjust-box">
                      <label className="ed2-range-field"><span>Blur <b>{page.pageBgBlur || 0}px</b></span><input type="range" min="0" max="20" step="1" value={page.pageBgBlur || 0} onChange={(e) => onUpdatePage({ pageBgBlur: Number(e.target.value) })} /></label>
                      <label className="ed2-range-field"><span>Dark overlay <b>{page.pageBgDim ?? 20}%</b></span><input type="range" min="0" max="80" step="2" value={page.pageBgDim ?? 20} onChange={(e) => onUpdatePage({ pageBgDim: Number(e.target.value) })} /></label>
                      <button type="button" className="cnv-remove-bg-btn" onClick={() => onUpdatePage({ pageBgImage: '', pageBgBlur: 0, pageBgDim: 0 })}><Trash2 size={12} /> Remove BG Image</button>
                    </div>
                  )}
                  <div className="ed2-bg-photo-grid"><button className={!page.pageBgImage ? 'active ed2-no-bg' : 'ed2-no-bg'} onClick={() => onUpdatePage({ pageBgImage: '' })}>None</button>{album.photos.slice(0, 18).map((p) => <button key={p.id} className={page.pageBgImage === p.src ? 'active' : ''} onClick={() => setBackgroundImage(p.src)}><img src={p.src} alt="" /></button>)}</div>
                </div>
              )}
              {bgMode === 'texture' && <div className="ed2-texture-grid">{textureOptions.map(([id, label]) => <button key={id} className={(page.pageTexture || 'none') === id ? 'active' : ''} onClick={() => setTexture(id)}><i className={`texture-${id}`} /><span>{label}</span></button>)}</div>}
            </div>
            <div className="ed2-section"><label>Photo Frames</label><div className="ed2-frame-grid">{FRAME_STYLES.map((f) => <button key={f.id} className={page.frameStyle === f.id ? 'active' : ''} onClick={() => onUpdatePage({ storyMode: true, frameStyle: f.id })}>{f.name}</button>)}</div></div>
            <div className="ed2-section"><label>Stickers</label><div className="ed2-stickers">{SCRAPBOOK_STICKERS.map((st) => { const active = (page.stickers || []).includes(st); return <button key={st} className={active ? 'active' : ''} onClick={() => onUpdatePage({ storyMode: true, stickers: active ? (page.stickers || []).filter((x) => x !== st) : [...(page.stickers || []), st] })}>{st}</button> })}</div></div>
          </>}

          {leftTab === 'text' && <>
            <div className="ed2-panel-heading"><div><small>CONTENT</small><h3>Text</h3></div><span>{textBoxes.length} boxes</span></div>
            <button className="ed2-wide-primary" onClick={() => addTextBox()}><Plus size={15} /> Add Text Box</button>
            <div className="ed2-section"><label>Quick Quotes</label><div className="ed2-quote-list">{WEDDING_QUOTE_PRESETS.map((q, i) => <button key={i} onClick={() => addTextBox(q)}><span style={{ fontFamily: q.font }}>{q.title}</span><Plus size={13} /></button>)}</div></div>
          </>}

          {leftTab === 'music' && <>
            <div className="ed2-panel-heading"><div><small>AUDIO</small><h3>Background Music</h3></div></div>
            {currentActiveTrack ? <div className="ed2-now-playing"><button onClick={() => toggleEditorMusic(currentActiveTrack)}>{editorPlaying && editorAudioTrackId === currentActiveTrack.id ? <Pause size={18} /> : <Play size={18} />}</button><div><small>{pageHasOwnTrack ? `PAGE ${pageIndex + 1}` : 'WHOLE ALBUM'}</small><b>{currentActiveTrack.name}</b></div><button className="ed2-remove-track" onClick={() => { editorAudioRef.current?.pause(); setEditorPlaying(false); onRemoveActiveMusic?.(); }}><X size={14} /></button></div> : <div className="ed2-empty-card"><Music size={24} /><b>No music selected</b><span>Upload a song or use a built-in melody.</span></div>}
            {currentActiveTrack && <div className="ed2-music-controls"><Volume2 size={14} /><input type="range" min="0" max="1" step="0.05" value={editorAudioVolume} onChange={(e) => { const v = Number(e.target.value); setEditorAudioVolume(v); if (editorAudioRef.current) editorAudioRef.current.volume = v; }} /><span>{Math.round(editorAudioVolume * 100)}%</span></div>}
            <label className="ed2-upload-audio"><Upload size={16} /><div><b>Upload song</b><span>MP3, WAV, OGG</span></div><input type="file" accept="audio/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) onUploadMusic(f); e.target.value = ''; }} /></label>
            {(album.musicLibrary || []).length > 0 && <div className="ed2-section"><label>Your Music</label><div className="ed2-track-list">{album.musicLibrary.map((m) => <div key={m.id} className={currentActiveTrack?.id === m.id ? 'active' : ''}><button className="play" onClick={() => toggleEditorMusic(m)}>{editorPlaying && editorAudioTrackId === m.id ? <Pause size={13} /> : <Play size={13} />}</button><b>{m.name}</b><button onClick={() => onSetActiveMusic?.(m.id, 'album')}>Album</button><button onClick={() => onSetActiveMusic?.(m.id, 'page')}>Page</button><button className="danger" onClick={() => onDeleteMusic?.(m.id)}><Trash2 size={12} /></button></div>)}</div></div>}
            <div className="ed2-section"><label>Built-in Melodies</label><div className="ed2-preset-list">{getPresetAudioTracks().map((p) => <button key={p.id} onClick={() => onSelectPresetMusic?.(p)}><Music size={14} /><span><b>{p.name}</b><small>{p.tag}</small></span><Plus size={13} /></button>)}</div></div>
          </>}
        </section>
      </aside>

      <section className="ed2-center">
        <div className="ed2-canvas-toolbar">
          <div className="ed2-page-nav"><button disabled={pageIndex === 0} onClick={() => onPageChange(pageIndex - 1)}><ChevronLeft size={16} /></button><span>Page <b>{pageIndex + 1}</b> / {album.pages.length}</span><button disabled={pageIndex >= album.pages.length - 1} onClick={() => onPageChange(pageIndex + 1)}><ChevronRight size={16} /></button><button className="add" onClick={onAddPage}><Plus size={14} /> Add page</button></div>
          <div className="ed2-canvas-actions"><button onClick={() => onMovePage(-1)} disabled={pageIndex === 0} title="Move page left"><ChevronLeft size={14} /> Move</button><button onClick={() => onMovePage(1)} disabled={pageIndex === album.pages.length - 1} title="Move page right">Move <ChevronRight size={14} /></button><button onClick={onDuplicatePage} title="Duplicate page"><Copy size={15} /></button><button className="danger" onClick={onDeletePage} title="Delete page"><Trash2 size={15} /></button><div className="ed2-zoom"><button onClick={() => setCanvasZoom((z) => clamp(z - 10, 50, 150))}>−</button><span>{canvasZoom}%</span><button onClick={() => setCanvasZoom((z) => clamp(z + 10, 50, 150))}>+</button><button onClick={() => setCanvasZoom(100)} title="Fit"><Maximize2 size={14} /></button></div></div>
        </div>

        {/* Canva-Style Top Contextual Action Bar */}
        <div className="cnv-top-context-bar" role="toolbar" aria-label="Selection tools">
          {selectedCanvasPhoto ? (() => {
            const adj = photoAdjust(selectedCanvasPhoto);
            const sIdx = selectedCanvasSlot >= 0 ? selectedCanvasSlot : selectedFrameIdx;
            const meta = sIdx !== null && sIdx >= 0 ? (page.scrapbookFrames?.[sIdx] || defaultScrapbookFrame(page, sIdx)) : null;
            const isLocked = Boolean(meta?.locked);
            const curZ = Number(meta?.zIndex) || (sIdx !== null ? sIdx + 2 : 5);
            return (
              <>
                <span className="cnv-ctx-label">PHOTO</span>
                <button type="button" className={adj.fitMode === 'contain' ? 'active' : ''} onClick={() => onUpdatePhoto(selectedCanvasPhoto.id, { fitMode: adj.fitMode === 'contain' ? 'cover' : 'contain', panX: 0, panY: 0, zoom: 1 })} title="Toggle full uncropped photo vs fill frame">
                  {adj.fitMode === 'contain' ? 'Fit: Full Photo' : 'Fill Frame'}
                </button>
                <button type="button" onClick={() => {
                  const cur = PHOTO_FILTER_PRESETS.findIndex((f) => f.id === adj.filterPreset);
                  const nxt = PHOTO_FILTER_PRESETS[(cur + 1) % PHOTO_FILTER_PRESETS.length];
                  onUpdatePhoto(selectedCanvasPhoto.id, { ...nxt.values, filterPreset: nxt.id });
                }}>Filter: {PHOTO_FILTER_PRESETS.find((f) => f.id === adj.filterPreset)?.label || 'Custom'}</button>
                <button type="button" className={adj.flipX ? 'active' : ''} onClick={() => onUpdatePhoto(selectedCanvasPhoto.id, { flipX: !adj.flipX })} title="Flip Horizontal"><FlipHorizontal2 size={13} /> Flip</button>
                {page.storyMode && sIdx !== null && sIdx >= 0 && (
                  <>
                    <span className="cnv-ctx-sep" />
                    <button type="button" onClick={() => {
                      const cur = FRAME_SHAPES.findIndex((s) => s.id === (meta?.shape || 'rect'));
                      const nxt = FRAME_SHAPES[(cur + 1) % FRAME_SHAPES.length];
                      updateFrameMeta(sIdx, { shape: nxt.id });
                    }}>Shape: {(FRAME_SHAPE_MAP[meta?.shape] || FRAME_SHAPES[0]).label}</button>
                    <button type="button" onClick={() => updateFrameMeta(sIdx, { x: Math.round(((100 - (Number(meta?.w) || 26)) / 2) * 10) / 10 })} title="Align Horizontal Center">Center H</button>
                    <button type="button" onClick={() => updateFrameMeta(sIdx, { y: Math.round(((100 - (Number(meta?.h) || 28)) / 2) * 10) / 10 })} title="Align Vertical Middle">Middle V</button>
                    <span className="cnv-ctx-sep" />
                    <button type="button" onClick={() => updateFrameMeta(sIdx, { zIndex: Math.max(1, curZ - 1) })} title="Send Backward">↓ Back</button>
                    <button type="button" onClick={() => updateFrameMeta(sIdx, { zIndex: curZ + 2 })} title="Bring Forward">↑ Front</button>
                    <button type="button" className={isLocked ? 'active' : ''} onClick={() => updateFrameMeta(sIdx, { locked: !isLocked })} title={isLocked ? 'Unlock frame' : 'Lock frame'}>
                      {isLocked ? <Lock size={13} /> : <Unlock size={13} />} {isLocked ? 'Locked' : 'Lock'}
                    </button>
                    <button type="button" onClick={() => duplicateCustomFrame(sIdx)} title="Duplicate Frame"><Copy size={13} /></button>
                  </>
                )}
                <button type="button" className="danger" onClick={removePhotoFromPage} title="Remove Photo"><Trash2 size={13} /></button>
              </>
            );
          })() : activeTextBox ? (
            <>
              <span className="cnv-ctx-label">TEXT</span>
              <select className="cnv-ctx-select" value={activeTextBox.font || 'Playfair Display'} onChange={(e) => updateTextBox(activeTextBox.id, { font: e.target.value })}>
                {FONTS.map((f) => <option key={f.value} value={f.value}>{f.value}</option>)}
              </select>
              <button type="button" onClick={() => updateTextBox(activeTextBox.id, { fontSize: clamp((activeTextBox.fontSize || 26) - 2, 10, 96) })}>−</button>
              <span className="cnv-ctx-val">{activeTextBox.fontSize || 26}</span>
              <button type="button" onClick={() => updateTextBox(activeTextBox.id, { fontSize: clamp((activeTextBox.fontSize || 26) + 2, 10, 96) })}>+</button>
              <input type="color" className="cnv-ctx-color" value={activeTextBox.color || '#2b211a'} onChange={(e) => updateTextBox(activeTextBox.id, { color: e.target.value })} title="Text color" />
              <span className="cnv-ctx-sep" />
              <button type="button" onClick={() => updateTextBox(activeTextBox.id, { x: 50 })} title="Center Horizontally">Center H</button>
              <button type="button" onClick={() => updateTextBox(activeTextBox.id, { textAlign: activeTextBox.textAlign === 'left' ? 'center' : activeTextBox.textAlign === 'center' ? 'right' : 'left' })}>Align: {activeTextBox.textAlign || 'center'}</button>
              <button type="button" className="danger" onClick={() => deleteTextBox(activeTextBox.id)} title="Delete text"><Trash2 size={13} /></button>
            </>
          ) : activePanelId && (page.decorPanels || []).find((pn) => pn.id === activePanelId) ? (() => {
            const ap = page.decorPanels.find((pn) => pn.id === activePanelId);
            return (
              <>
                <span className="cnv-ctx-label">PANEL</span>
                <input type="color" className="cnv-ctx-color" value={ap.color || '#dad8d6'} onChange={(e) => updateDecorPanel(ap.id, { color: e.target.value })} title="Panel color" />
                <label className="cnv-ctx-range">Opacity <input type="range" min="10" max="100" value={ap.opacity ?? 95} onChange={(e) => updateDecorPanel(ap.id, { opacity: Number(e.target.value) })} /> <b>{ap.opacity ?? 95}%</b></label>
                <span className="cnv-ctx-sep" />
                <button type="button" onClick={() => updateDecorPanel(ap.id, { zIndex: Math.max(1, (Number(ap.zIndex) || 4) - 1) })}>↓ Back</button>
                <button type="button" onClick={() => updateDecorPanel(ap.id, { zIndex: (Number(ap.zIndex) || 4) + 2 })}>↑ Front</button>
                <button type="button" className={ap.locked ? 'active' : ''} onClick={() => updateDecorPanel(ap.id, { locked: !ap.locked })}>
                  {ap.locked ? <Lock size={13} /> : <Unlock size={13} />} {ap.locked ? 'Locked' : 'Lock'}
                </button>
                <button type="button" className="danger" onClick={() => deleteDecorPanel(ap.id)}><Trash2 size={13} /></button>
              </>
            );
          })() : selectedFrameIdx !== null && page.storyMode ? (() => {
            const meta = page.scrapbookFrames?.[selectedFrameIdx] || defaultScrapbookFrame(page, selectedFrameIdx);
            const curZ = Number(meta?.zIndex) || selectedFrameIdx + 2;
            return (
              <>
                <span className="cnv-ctx-label">FRAME {selectedFrameIdx + 1}</span>
                <button type="button" onClick={() => {
                  const cur = FRAME_SHAPES.findIndex((s) => s.id === (meta?.shape || 'rect'));
                  updateFrameMeta(selectedFrameIdx, { shape: FRAME_SHAPES[(cur + 1) % FRAME_SHAPES.length].id });
                }}>Shape: {(FRAME_SHAPE_MAP[meta?.shape] || FRAME_SHAPES[0]).label}</button>
                <button type="button" onClick={() => updateFrameMeta(selectedFrameIdx, { x: Math.round(((100 - (Number(meta?.w) || 26)) / 2) * 10) / 10 })}>Center H</button>
                <button type="button" onClick={() => updateFrameMeta(selectedFrameIdx, { y: Math.round(((100 - (Number(meta?.h) || 28)) / 2) * 10) / 10 })}>Middle V</button>
                <span className="cnv-ctx-sep" />
                <button type="button" onClick={() => updateFrameMeta(selectedFrameIdx, { zIndex: Math.max(1, curZ - 1) })}>↓ Back</button>
                <button type="button" onClick={() => updateFrameMeta(selectedFrameIdx, { zIndex: curZ + 2 })}>↑ Front</button>
                <button type="button" className={meta?.locked ? 'active' : ''} onClick={() => updateFrameMeta(selectedFrameIdx, { locked: !meta?.locked })}>
                  {meta?.locked ? <Lock size={13} /> : <Unlock size={13} />} {meta?.locked ? 'Locked' : 'Lock'}
                </button>
                <button type="button" onClick={() => duplicateCustomFrame(selectedFrameIdx)}><Copy size={13} /></button>
                <button type="button" className="danger" onClick={() => deleteCustomFrame(selectedFrameIdx)}><Trash2 size={13} /></button>
              </>
            );
          })() : (
            <>
              <span className="cnv-ctx-label">QUICK ADD</span>
              <button type="button" onClick={() => addCustomFrame('rect')}><Plus size={12} /> Frame</button>
              <button type="button" onClick={() => addCustomFrame('circle')}><Plus size={12} /> Circle</button>
              <button type="button" onClick={() => addTextBox()}><Plus size={12} /> Text</button>
              <button type="button" onClick={() => { setLeftTab('design'); setBgMode('image'); }}><ImagePlus size={12} /> BG Image</button>
              <button type="button" onClick={() => setLeftTab('frames')}><Layers size={12} /> Templates</button>
              <button type="button" onClick={() => setLeftTab('uploads')}><Upload size={12} /> Uploads</button>
            </>
          )}
        </div>

        <div className="ed2-canvas-area">
          <div className="ed2-canvas-scale" style={{ transform: `scale(${canvasZoom / 100})` }}>
            <PageCanvas
              page={page}
              pageNumber={pageIndex + 1}
              photosById={photosById}
              albumAspectRatio={album.aspectRatio}
              editor
              showSafeArea={showSafeArea}
              onDragStart={dragStart}
              onDrop={drop}
              onRemove={onRemoveSlot}
              onUpdatePhoto={onUpdatePhoto}
              onReplacePhoto={onReplacePhoto}
              onUpdatePage={onUpdatePage}
              selectedPhoto={sourcePhotoId}
              selectedCanvasPhotoId={canvasPhotoId}
              onSelectPhoto={(id) => { setCanvasPhotoId(id); setSourcePhotoId(''); setRightTab('photo'); }}
              onTapSlot={(idx) => placePhoto(sourcePhotoId, idx)}
              activeTextId={activeTextId}
              onSelectText={(id) => { setActiveTextId(id); setCanvasPhotoId(''); setActivePanelId(null); setSelectedFrameIdx(null); setRightTab('text'); }}
              onUpdateTextBox={updateTextBox}
              onDeleteTextBox={deleteTextBox}
              activePanelId={activePanelId}
              onSelectPanel={(id) => { setActivePanelId(id); setCanvasPhotoId(''); setSelectedFrameIdx(null); }}
              onUpdatePanel={updateDecorPanel}
              selectedFrameIdx={selectedFrameIdx}
              onSelectFrameIdx={(idx) => { setSelectedFrameIdx(idx); setActivePanelId(null); }}
              onDeleteFrame={deleteCustomFrame}
              onDuplicateFrame={duplicateCustomFrame}
              onUpdateFrameMeta={updateFrameMeta}
            />
          </div>
        </div>
        <div className="ed2-canvas-hint">{sourcePhotoId ? <><ImagePlus size={14} /> Photo selected — tap an empty slot or drag it onto the page.</> : canvasPhotoId ? <><Sliders size={14} /> Photoshop transform active — drag corners to resize, top knob to rotate, or use the bar below the frame.</> : <><Move size={14} /> Click any photo to open Photoshop-style transform frame, resize handles &amp; filters.</>}</div>
      </section>

      <aside className="ed2-right">
        <div className="ed2-inspector-tabs"><button className={rightTab === 'page' ? 'active' : ''} onClick={() => setRightTab('page')}>Page</button><button className={rightTab === 'photo' ? 'active' : ''} onClick={() => setRightTab('photo')}>Photo</button><button className={rightTab === 'text' ? 'active' : ''} onClick={() => setRightTab('text')}>Text</button></div>
        <div className="ed2-inspector-body">
          {rightTab === 'page' && <>
            <div className="ed2-inspector-title"><b>Page settings</b><span>Page {pageIndex + 1}</span></div>
            <label className="ed2-field">Album size<select value={album.sizeStyle || '12x36'} onChange={(e) => { const sz = ALBUM_SIZE_MAP[e.target.value]; if (sz) onUpdateAlbum((a) => ({ ...a, sizeStyle: sz.id, sizeName: sz.name, sizeDimensions: sz.resolution, aspectRatio: sz.aspectRatio })); }}>{ALBUM_SIZES.map((sz) => <option key={sz.id} value={sz.id}>{sz.name}</option>)}</select></label>
            <div className="ed2-dimension"><span><b>{pageWidth}</b>px</span><i>×</i><span><b>{pageHeight}</b>px</span></div>
            <div className="ed2-field">
              <span className="ed2-label">Page background image</span>
              <label className="cnv-upload-btn" style={{ marginBottom: 6 }}>
                <Upload size={14} /> {page.pageBgImage ? 'Change BG Image' : 'Upload BG Image'}
                <input hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadBackgroundImage(f); e.target.value = ''; }} />
              </label>
              {page.pageBgImage && (
                <div className="cnv-bg-adjust-box">
                  <label className="ed2-range-field"><span>Blur <b>{page.pageBgBlur || 0}px</b></span><input type="range" min="0" max="20" step="1" value={page.pageBgBlur || 0} onChange={(e) => onUpdatePage({ pageBgBlur: Number(e.target.value) })} /></label>
                  <label className="ed2-range-field"><span>Dark overlay <b>{page.pageBgDim ?? 20}%</b></span><input type="range" min="0" max="80" step="2" value={page.pageBgDim ?? 20} onChange={(e) => onUpdatePage({ pageBgDim: Number(e.target.value) })} /></label>
                  <button type="button" className="cnv-remove-bg-btn" onClick={() => onUpdatePage({ pageBgImage: '', pageBgBlur: 0, pageBgDim: 0 })}><Trash2 size={12} /> Remove BG Image</button>
                </div>
              )}
            </div>
            <div className="ed2-field"><span className="ed2-label">Page effect</span><div className="ed2-effect-grid">{['none', 'shadow', 'frame', 'paper', 'texture'].map((eff) => <button key={eff} className={(page.pageEffect || 'none') === eff ? 'active' : ''} onClick={() => onUpdatePage({ pageEffect: eff })}><i className={`effect-${eff}`} /><span>{eff}</span></button>)}</div></div>
            <label className="ed2-toggle-row"><span><b>Print safe area</b><small>Editor guide only</small></span><input type="checkbox" checked={showSafeArea} onChange={(e) => setShowSafeArea(e.target.checked)} /></label>
            <label className="ed2-toggle-row"><span><b>Page number</b><small>Show in preview and PDF</small></span><input type="checkbox" checked={page.showPageNumber !== false} onChange={(e) => onUpdatePage({ showPageNumber: e.target.checked })} /></label>
            {page.showPageNumber !== false && <label className="ed2-field">Page number position<select value={page.pageNumberPos || 'bottom-right'} onChange={(e) => onUpdatePage({ pageNumberPos: e.target.value })}><option value="bottom-left">Bottom left</option><option value="bottom-center">Bottom center</option><option value="bottom-right">Bottom right</option></select></label>}
            <button className="ed2-outline-wide" onClick={() => onUpdateAlbum((a) => ({ ...a, pages: a.pages.map((p) => ({ ...p, pageBgColor: page.pageBgColor, pageBgImage: page.pageBgImage, pageTexture: page.pageTexture, pageEffect: page.pageEffect, showPageNumber: page.showPageNumber, pageNumberPos: page.pageNumberPos })) }))}>Apply page style to all pages</button>
          </>}

          {rightTab === 'photo' && (selectedCanvasPhoto ? (() => {
            const adj = photoAdjust(selectedCanvasPhoto);
            const updateAdj = (patch) => onUpdatePhoto(selectedCanvasPhoto.id, patch);
            const slotMeta = selectedCanvasSlot >= 0 ? (page.scrapbookFrames?.[selectedCanvasSlot] || null) : null;
            const currentZ = Number(slotMeta?.zIndex) || (selectedCanvasSlot >= 0 ? selectedCanvasSlot + 2 : 5);
            return <>
              <div className="ed2-inspector-title"><b>Photo Studio</b><span>Slot {selectedCanvasSlot + 1}</span></div>
              <div className="ed2-selected-photo"><img src={selectedCanvasPhoto.src} alt="" style={{ filter: buildPhotoFilter(adj), transform: `scaleX(${adj.flipX ? -1 : 1}) scaleY(${adj.flipY ? -1 : 1})` }} /><div><b>{selectedCanvasPhoto.name || 'Photo'}</b><span>{selectedCanvasPhoto.width || '?'} × {selectedCanvasPhoto.height || '?'} px</span></div></div>

              {/* Layer / Z-Index Control (Canva/Freeform Mode) */}
              {page.storyMode && selectedCanvasSlot >= 0 && (
                <div className="psx-ins-group">
                  <div className="psx-ins-head">LAYER ORDER (Z-INDEX)</div>
                  <label className="ed2-range-field"><span>Layer <b>z:{currentZ}</b></span><input type="range" min="1" max="24" step="1" value={clamp(currentZ, 1, 24)} onChange={(e) => updateFrameMeta(selectedCanvasSlot, { zIndex: Number(e.target.value) })} /></label>
                  <div className="psx-quick-row">
                    <button type="button" onClick={() => updateFrameMeta(selectedCanvasSlot, { zIndex: 1 })} title="Send to very back">Back</button>
                    <button type="button" onClick={() => updateFrameMeta(selectedCanvasSlot, { zIndex: Math.max(1, currentZ - 1) })} title="Move 1 layer back">↓</button>
                    <button type="button" onClick={() => updateFrameMeta(selectedCanvasSlot, { zIndex: currentZ + 1 })} title="Move 1 layer forward">↑</button>
                    <button type="button" onClick={() => updateFrameMeta(selectedCanvasSlot, { zIndex: 20 })} title="Bring to very front">Front</button>
                  </div>
                </div>
              )}

              {/* Transform */}
              <div className="psx-ins-group">
                <div className="psx-ins-head">TRANSFORM</div>
                <div className="ed2-segmented" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <button type="button" className={adj.fitMode === 'cover' ? 'active' : ''} onClick={() => updateAdj({ fitMode: 'cover', panX: 0, panY: 0 })}>Fill Frame</button>
                  <button type="button" className={adj.fitMode === 'contain' ? 'active' : ''} onClick={() => updateAdj({ fitMode: 'contain', panX: 0, panY: 0, zoom: 1 })}>Fit Full Photo</button>
                </div>
                <label className="ed2-range-field"><span>Zoom / Scale <b>{Math.round(adj.zoom * 100)}%</b></span><input type="range" min="0.3" max="3.5" step="0.02" value={adj.zoom} onChange={(e) => updateAdj({ zoom: Number(e.target.value) })} /></label>
                <label className="ed2-range-field"><span>Rotation <b>{Math.round(adj.rotation)}°</b></span><input type="range" min="0" max="359" step="1" value={Math.round(adj.rotation)} onChange={(e) => updateAdj({ rotation: Number(e.target.value) })} /></label>
                <div className="psx-quick-row">
                  <button type="button" onClick={() => updateAdj({ rotation: (adj.rotation + 270) % 360 })} title="Rotate -90°"><RotateCcw size={13} /> -90°</button>
                  <button type="button" onClick={() => updateAdj({ rotation: (adj.rotation + 90) % 360 })} title="Rotate +90°"><RotateCw size={13} /> +90°</button>
                  <button type="button" className={adj.flipX ? 'active' : ''} onClick={() => updateAdj({ flipX: !adj.flipX })} title="Flip Horizontal"><FlipHorizontal2 size={13} /> H</button>
                  <button type="button" className={adj.flipY ? 'active' : ''} onClick={() => updateAdj({ flipY: !adj.flipY })} title="Flip Vertical"><FlipVertical2 size={13} /> V</button>
                </div>
                <label className="ed2-range-field"><span>Pan X <b>{Math.round(adj.panX)}</b></span><input type="range" min="-100" max="100" step="1" value={adj.panX} onChange={(e) => { const v = Number(e.target.value); updateAdj({ panX: v, focusX: clamp(50 + v, 0, 100) }); }} /></label>
                <label className="ed2-range-field"><span>Pan Y <b>{Math.round(adj.panY)}</b></span><input type="range" min="-100" max="100" step="1" value={adj.panY} onChange={(e) => { const v = Number(e.target.value); updateAdj({ panY: v, focusY: clamp(50 + v, 0, 100) }); }} /></label>
              </div>

              {/* Frame & Border */}
              <div className="psx-ins-group">
                <div className="psx-ins-head">FRAME &amp; BORDER</div>
                <div className="psx-preset-chips">
                  {PHOTO_FRAME_PRESETS.map((fp) => (
                    <button key={fp.id} type="button" className={adj.framePreset === fp.id ? 'active' : ''} onClick={() => updateAdj(fp.values)}>{fp.label}</button>
                  ))}
                </div>
                <label className="ed2-range-field"><span>Border width <b>{adj.borderWidth}px</b></span><input type="range" min="0" max="24" step="1" value={adj.borderWidth} onChange={(e) => updateAdj({ borderWidth: Number(e.target.value) })} /></label>
                <div className="psx-color-row">
                  <span>Border color</span>
                  <div className="psx-swatches">
                    {['#ffffff', '#faf3e8', '#1e1916', '#c9a252'].map((sw) => (
                      <button key={sw} type="button" className={`psx-swatch ${adj.borderColor === sw ? 'active' : ''}`} style={{ background: sw }} onClick={() => updateAdj({ borderColor: sw })} title={sw} />
                    ))}
                    <input type="color" value={adj.borderColor} onChange={(e) => updateAdj({ borderColor: e.target.value })} aria-label="Custom border color" />
                  </div>
                </div>
                <label className="ed2-range-field"><span>Corner radius <b>{adj.radius}px</b></span><input type="range" min="0" max="120" step="1" value={adj.radius} onChange={(e) => updateAdj({ radius: Number(e.target.value) })} /></label>
                <label className="ed2-range-field"><span>Opacity <b>{adj.opacity}%</b></span><input type="range" min="10" max="100" step="1" value={adj.opacity} onChange={(e) => updateAdj({ opacity: Number(e.target.value) })} /></label>
                <label className="ed2-toggle-row"><span><b>Drop shadow</b><small>Soft studio depth</small></span><input type="checkbox" checked={adj.shadow} onChange={(e) => updateAdj({ shadow: e.target.checked })} /></label>
              </div>

              {/* Color Filters & Tone */}
              <div className="psx-ins-group">
                <div className="psx-ins-head">FILTERS &amp; TONE <Sun size={12} /></div>
                <div className="psx-preset-chips">
                  {PHOTO_FILTER_PRESETS.map((fp) => (
                    <button key={fp.id} type="button" className={adj.filterPreset === fp.id ? 'active' : ''} onClick={() => updateAdj({ ...fp.values, filterPreset: fp.id })}>{fp.label}</button>
                  ))}
                </div>
                <label className="ed2-range-field"><span>Brightness <b>{adj.brightness}%</b></span><input type="range" min="50" max="150" step="1" value={adj.brightness} onChange={(e) => updateAdj({ brightness: Number(e.target.value), filterPreset: 'custom' })} /></label>
                <label className="ed2-range-field"><span>Contrast <b>{adj.contrast}%</b></span><input type="range" min="50" max="150" step="1" value={adj.contrast} onChange={(e) => updateAdj({ contrast: Number(e.target.value), filterPreset: 'custom' })} /></label>
                <label className="ed2-range-field"><span>Saturation <b>{adj.saturation}%</b></span><input type="range" min="0" max="200" step="1" value={adj.saturation} onChange={(e) => updateAdj({ saturation: Number(e.target.value), filterPreset: 'custom' })} /></label>
                <label className="ed2-range-field"><span>Warmth / Sepia <b>{adj.sepia}%</b></span><input type="range" min="0" max="100" step="1" value={adj.sepia} onChange={(e) => updateAdj({ sepia: Number(e.target.value), filterPreset: 'custom' })} /></label>
              </div>

              <div className="ed2-photo-actions">
                <button onClick={resetSelectedPhoto}><Maximize2 size={14} /> Reset Crop</button>
                <button onClick={() => updateAdj({ ...PHOTO_FILTER_PRESETS[0].values, ...PHOTO_FRAME_PRESETS[0].values, opacity: 100, flipX: false, flipY: false, filterPreset: 'original' })}><RotateCcw size={14} /> Reset Style</button>
              </div>
              <label className="ed2-file-replace"><ImagePlus size={14} /> Replace photo<input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) onReplacePhoto(selectedCanvasPhoto.id, f); e.target.value = ''; }} /></label>
              <button className="ed2-outline-wide" onClick={() => onSetCover(selectedCanvasPhoto.id)}><Heart size={14} /> Set as album cover</button>
              <button className="ed2-danger-wide" onClick={removePhotoFromPage}><Trash2 size={14} /> Remove from this page</button>
            </>;
          })() : <div className="ed2-inspector-empty"><ImageIcon size={28} /><b>Select a photo on the page</b><span>Click any placed photo to open its Photoshop-style transform frame, border, shadow and filters.</span></div>)}

          {rightTab === 'text' && (activeTextBox ? <>
            <div className="ed2-inspector-title"><b>Text settings</b><span>Selected text</span></div>
            <label className="ed2-field">Text<textarea rows="4" value={activeTextBox.text || ''} onChange={(e) => updateTextBox(activeTextBox.id, { text: e.target.value })} /></label>
            <label className="ed2-field">Font<select value={activeTextBox.font || 'Playfair Display'} onChange={(e) => updateTextBox(activeTextBox.id, { font: e.target.value })}>{FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</select></label>
            <label className="ed2-range-field"><span>Font size <b>{activeTextBox.fontSize || 26}px</b></span><input type="range" min="14" max="72" value={activeTextBox.fontSize || 26} onChange={(e) => updateTextBox(activeTextBox.id, { fontSize: Number(e.target.value) })} /></label>
            <label className="ed2-range-field"><span>Box width <b>{activeTextBox.width || 60}%</b></span><input type="range" min="20" max="96" value={activeTextBox.width || 60} onChange={(e) => updateTextBox(activeTextBox.id, { width: Number(e.target.value) })} /></label>
            <div className="ed2-field"><span className="ed2-label">Alignment</span><div className="ed2-segmented">{['left', 'center', 'right'].map((a) => <button key={a} className={(activeTextBox.textAlign || 'center') === a ? 'active' : ''} onClick={() => updateTextBox(activeTextBox.id, { textAlign: a })}>{a}</button>)}</div></div>
            <label className="ed2-color-line"><span>Text color</span><input type="color" value={activeTextBox.color || '#2b211a'} onChange={(e) => updateTextBox(activeTextBox.id, { color: e.target.value })} /></label>
            <div className="ed2-field"><span className="ed2-label">Text style</span><div className="ed2-style-grid">{[['clean','Clean'],['frosted','Frosted'],['gold','Gold'],['banner','Ribbon']].map(([v,l]) => <button key={v} className={(activeTextBox.style || 'clean') === v ? 'active' : ''} onClick={() => updateTextBox(activeTextBox.id, { style: v })}>{l}</button>)}</div></div>
            <button className="ed2-danger-wide" onClick={() => deleteTextBox(activeTextBox.id)}><Trash2 size={14} /> Delete text box</button>
          </> : <div className="ed2-inspector-empty"><Type size={28} /><b>No text selected</b><span>Click text on the page or add a new text box.</span><button className="ed2-wide-primary" onClick={() => addTextBox()}><Plus size={14} /> Add text</button></div>)}
        </div>
      </aside>
    </div>

    <section className={`ed2-photo-drawer ${drawerOpen ? 'open' : 'closed'}`}>
      <div className="ed2-drawer-head">
        <div className="ed2-photo-tabs"><button className={photoView === 'all' ? 'active' : ''} onClick={() => setPhotoView('all')}>All Photos <span>{album.photos.length}</span></button><button className={photoView === 'unused' ? 'active' : ''} onClick={() => setPhotoView('unused')}>Unused <span>{album.photos.filter((p) => !usedIds.has(p.id)).length}</span></button><button className={photoView === 'favorites' ? 'active' : ''} onClick={() => setPhotoView('favorites')}>Favorites <span>{album.photos.filter((p) => p.favorite).length}</span></button></div>
        <div className="ed2-drawer-tools"><label className="ed2-search"><Search size={14} /><input value={photoSearch} onChange={(e) => setPhotoSearch(e.target.value)} placeholder="Search photos" />{photoSearch && <button onClick={() => setPhotoSearch('')}><X size={12} /></button>}</label><select value={photoSort} onChange={(e) => setPhotoSort(e.target.value)}><option value="newest">Newest</option><option value="name">Name</option></select><button className="ed2-collapse" onClick={() => setDrawerOpen((v) => !v)}>{drawerOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}</button></div>
      </div>
      {drawerOpen && <div className="ed2-photo-strip">
        <label className="ed2-upload-card"><Upload size={20} /><b>Upload Photos</b><span>JPG, PNG, WebP</span><input ref={inputPhotosRef} hidden multiple type="file" accept="image/*" onChange={(e) => { onUploadPhotos(e.target.files); e.target.value = ''; }} /></label>
        {uploading && <div className="ed2-upload-progress"><div className="ed-spinner" /><b>{uploadProgress.done}/{uploadProgress.total}</b><span>Uploading</span></div>}
        {failedUploads.length > 0 && <button className="ed2-retry-card" onClick={onRetryFailed}><RotateCcw size={18} /><b>Retry {failedUploads.length}</b><span>failed upload(s)</span></button>}
        {filteredPhotos.map((p) => { const used = usedIds.has(p.id); const active = sourcePhotoId === p.id; return <article key={p.id} className={`ed2-photo-card ${active ? 'active' : ''}`} draggable onDragStart={(e) => dragStart(e, p.id)} onClick={() => setSourcePhotoId(active ? '' : p.id)}><img src={p.src} alt={p.name || ''} /><div className="ed2-photo-overlay"><button className={p.favorite ? 'favorite' : ''} onClick={(e) => { e.stopPropagation(); onUpdatePhoto(p.id, { favorite: !p.favorite }); }}><Heart size={13} fill={p.favorite ? 'currentColor' : 'none'} /></button><button className="danger" onClick={(e) => { e.stopPropagation(); if (confirm(`Delete \"${p.name || 'photo'}\" from album?`)) { onDeletePhoto(p.id); if (sourcePhotoId === p.id) setSourcePhotoId(''); if (canvasPhotoId === p.id) setCanvasPhotoId(''); } }}><Trash2 size={13} /></button></div><div className="ed2-photo-meta"><span>{used ? 'Used' : 'Unused'}</span><b title={p.name}>{p.name || 'Photo'}</b></div><button className="ed2-photo-add" onClick={(e) => { e.stopPropagation(); addPhotoToFirstEmpty(p.id); }}><Plus size={13} /> Add</button></article> })}
        {!filteredPhotos.length && <div className="ed2-empty-photos"><ImagePlus size={22} /><b>No photos here</b><span>Upload photos or change the current filter.</span></div>}
      </div>}
    </section>
  </main>;
}

function LayoutIcon({ id }) {
  const n = LAYOUT_MAP[id]?.slots || 1;
  return (
    <div className={`mini-layout mini-${id}`}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} />
      ))}
      {id === 'photo_text' && <span>T</span>}
    </div>
  );
}

function defaultScrapbookFrame(page, idx) {
  const count = Math.max(1, page.slots?.length || 1);
  const presets = {
    1: [{ x: 10, y: 22, w: 58, h: 58 }],
    2: [{ x: 6, y: 22, w: 42, h: 52 }, { x: 52, y: 30, w: 42, h: 52 }],
    3: [{ x: 5, y: 22, w: 48, h: 56 }, { x: 57, y: 22, w: 37, h: 30 }, { x: 55, y: 56, w: 39, h: 30 }],
    4: [{ x: 5, y: 23, w: 40, h: 34 }, { x: 51, y: 19, w: 42, h: 36 }, { x: 8, y: 61, w: 38, h: 30 }, { x: 52, y: 59, w: 40, h: 31 }],
    5: [{ x: 5, y: 23, w: 38, h: 46 }, { x: 47, y: 20, w: 24, h: 31 }, { x: 73, y: 26, w: 22, h: 29 }, { x: 47, y: 56, w: 25, h: 31 }, { x: 75, y: 60, w: 20, h: 26 }]
  };
  const arr = presets[count] || presets[5];
  return arr[idx] || { x: 8 + (idx % 3) * 29, y: 24 + Math.floor(idx / 3) * 34, w: 26, h: 28 };
}

function PageCanvas({ page, pageNumber = null, photosById, albumAspectRatio = '3/2', editor = false, showSafeArea = false, onDragStart, onDrop, onRemove, onUpdatePhoto = () => { }, onReplacePhoto = () => { }, onUpdatePage = () => { }, selectedPhoto = '', selectedCanvasPhotoId = '', onSelectPhoto = () => { }, onTapSlot = () => { }, activeTextId = null, onSelectText = () => { }, onUpdateTextBox = () => { }, onDeleteTextBox = () => { }, activePanelId = null, onSelectPanel = () => { }, onUpdatePanel = () => { }, selectedFrameIdx = null, onSelectFrameIdx = () => { }, onDeleteFrame = () => { }, onDuplicateFrame = () => { }, onUpdateFrameMeta = () => { } }) {
  const [activeSlot, setActiveSlot] = useState(null);
  const panRef = useRef(null);
  const textDragRef = useRef(null);
  const textResizeRef = useRef(null);
  const frameDragRef = useRef(null);
  const frameResizeRef = useRef(null);
  const photoScaleRef = useRef(null);
  const photoRotateRef = useRef(null);
  const panelDragRef = useRef(null);
  const panelResizeRef = useRef(null);
  const [hudLabel, setHudLabel] = useState(null);
  const [snapGuides, setSnapGuides] = useState({ v: false, h: false });
  useEffect(() => setActiveSlot(null), [page.id]);

  const textBoxes = useMemo(() => {
    if (Array.isArray(page.textBoxes) && page.textBoxes.length > 0) return page.textBoxes;
    if (page.text && page.text.trim()) {
      return [{
        id: 'legacy-text',
        text: page.text,
        x: clamp(Number(page.textX) || 50, 4, 96),
        y: clamp(Number(page.textY) || 84, 4, 96),
        font: page.font || 'Playfair Display',
        fontSize: Number(page.fontSize) || 26,
        textAlign: page.textAlign || 'center',
        color: page.textColor || '#2b211a',
        style: page.textStyle || 'clean'
      }];
    }
    return [];
  }, [page.textBoxes, page.text, page.textX, page.textY, page.font, page.fontSize, page.textAlign, page.textColor, page.textStyle]);

  const scrapbookFrame = (idx) => {
    const raw = page.scrapbookFrames?.[idx] || defaultScrapbookFrame(page, idx);
    return {
      x: clamp(Number(raw.x) || 0, 0, 96), y: clamp(Number(raw.y) || 0, 0, 96),
      w: clamp(Number(raw.w) || 30, 8, 100), h: clamp(Number(raw.h) || 30, 8, 100),
      shape: raw.shape || 'rect',
      zIndex: Number.isFinite(Number(raw.zIndex)) ? Number(raw.zIndex) : idx + 2,
      locked: Boolean(raw.locked)
    };
  };
  const updateScrapbookFrame = (idx, patch) => {
    const next = { ...(page.scrapbookFrames || {}), [idx]: { ...scrapbookFrame(idx), ...patch } };
    onUpdatePage({ scrapbookFrames: next });
  };

  // Overlay Panel Drag & Resize (Canva Strip / Vignette)
  const startPanelDrag = (e, pn) => {
    if (!editor || pn.locked) { if (editor) onSelectPanel(pn.id); return; }
    e.preventDefault(); e.stopPropagation();
    onSelectPanel(pn.id);
    const paper = e.currentTarget.closest('.album-paper');
    const rect = paper?.getBoundingClientRect(); if (!rect) return;
    panelDragRef.current = { id: pn.id, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, start: { x: pn.x, y: pn.y, w: pn.w, h: pn.h }, width: Math.max(1, rect.width), height: Math.max(1, rect.height) };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const movePanelDrag = (e) => {
    const d = panelDragRef.current; if (!d || d.pointerId !== e.pointerId) return;
    e.preventDefault();
    const dx = ((e.clientX - d.startX) / d.width) * 100;
    const dy = ((e.clientY - d.startY) / d.height) * 100;
    onUpdatePanel(d.id, { x: clamp(d.start.x + dx, 0, 100 - d.start.w), y: clamp(d.start.y + dy, 0, 100 - d.start.h) });
  };
  const endPanelDrag = (e) => { if (panelDragRef.current?.pointerId === e.pointerId) panelDragRef.current = null; };
  const startPanelResize = (e, pn) => {
    if (!editor) return;
    e.preventDefault(); e.stopPropagation();
    onSelectPanel(pn.id);
    const paper = e.currentTarget.closest('.album-paper');
    const rect = paper?.getBoundingClientRect(); if (!rect) return;
    panelResizeRef.current = { id: pn.id, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, start: { x: pn.x, y: pn.y, w: pn.w, h: pn.h }, width: Math.max(1, rect.width), height: Math.max(1, rect.height) };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const movePanelResize = (e) => {
    const d = panelResizeRef.current; if (!d || d.pointerId !== e.pointerId) return;
    e.preventDefault();
    const dw = ((e.clientX - d.startX) / d.width) * 100;
    const dh = ((e.clientY - d.startY) / d.height) * 100;
    onUpdatePanel(d.id, { w: clamp(d.start.w + dw, 6, 100 - d.start.x), h: clamp(d.start.h + dh, 6, 100 - d.start.y) });
  };
  const endPanelResize = (e) => { if (panelResizeRef.current?.pointerId === e.pointerId) panelResizeRef.current = null; };

  const startFrameMove = (e, idx) => {
    if (!editor || !page.storyMode) return;
    const frame = scrapbookFrame(idx);
    if (frame.locked) return;
    e.preventDefault(); e.stopPropagation(); setActiveSlot(idx);
    const paper = e.currentTarget.closest('.album-paper'); const rect = paper?.getBoundingClientRect(); if (!rect) return;
    frameDragRef.current = { idx, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, startFrame: frame, width: Math.max(1, rect.width), height: Math.max(1, rect.height) };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const moveFrame = (e) => {
    const drag = frameDragRef.current; if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();
    const dx = ((e.clientX - drag.startX) / drag.width) * 100, dy = ((e.clientY - drag.startY) / drag.height) * 100;
    let nextX = clamp(drag.startFrame.x + dx, 0, 100 - drag.startFrame.w);
    let nextY = clamp(drag.startFrame.y + dy, 0, 100 - drag.startFrame.h);
    const centerX = nextX + drag.startFrame.w / 2;
    const centerY = nextY + drag.startFrame.h / 2;
    let snapV = false;
    let snapH = false;
    if (Math.abs(centerX - 50) < 1.6) { nextX = 50 - drag.startFrame.w / 2; snapV = true; }
    if (Math.abs(centerY - 50) < 1.6) { nextY = 50 - drag.startFrame.h / 2; snapH = true; }
    setSnapGuides({ v: snapV, h: snapH });
    setHudLabel(`X ${Math.round(nextX)}% · Y ${Math.round(nextY)}%`);
    updateScrapbookFrame(drag.idx, { x: nextX, y: nextY });
  };
  const endFrameMove = (e) => {
    if (frameDragRef.current?.pointerId === e.pointerId) {
      frameDragRef.current = null;
      setSnapGuides({ v: false, h: false });
      setHudLabel(null);
    }
  };
  const startFrameResize = (e, idx, dir = 'se') => {
    if (!editor || !page.storyMode) return;
    const frame = scrapbookFrame(idx);
    if (frame.locked) return;
    e.preventDefault(); e.stopPropagation(); setActiveSlot(idx);
    const paper = e.currentTarget.closest('.album-paper'); const rect = paper?.getBoundingClientRect(); if (!rect) return;
    frameResizeRef.current = { idx, dir, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, startFrame: frame, width: Math.max(1, rect.width), height: Math.max(1, rect.height) };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const resizeFrame = (e) => {
    const drag = frameResizeRef.current; if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();
    const dx = ((e.clientX - drag.startX) / drag.width) * 100;
    const dy = ((e.clientY - drag.startY) / drag.height) * 100;
    const sf = drag.startFrame;
    const d = drag.dir;
    let x = sf.x, y = sf.y, w = sf.w, h = sf.h;
    if (d.includes('e')) w = clamp(sf.w + dx, 14, 100 - sf.x);
    if (d.includes('s')) h = clamp(sf.h + dy, 14, 100 - sf.y);
    if (d.includes('w')) {
      const nextX = clamp(sf.x + dx, 0, sf.x + sf.w - 14);
      w = sf.w + (sf.x - nextX);
      x = nextX;
    }
    if (d.includes('n')) {
      const nextY = clamp(sf.y + dy, 0, sf.y + sf.h - 14);
      h = sf.h + (sf.y - nextY);
      y = nextY;
    }
    setHudLabel(`W ${Math.round(w)}% · H ${Math.round(h)}%`);
    updateScrapbookFrame(drag.idx, { x, y, w, h });
  };
  const endFrameResize = (e) => {
    if (frameResizeRef.current?.pointerId === e.pointerId) {
      frameResizeRef.current = null;
      setHudLabel(null);
    }
  };

  // Photoshop-style Free-Transform Scale (Classic slot resize handles)
  const startPhotoScale = (e, photo, idx, dir) => {
    if (!editor || !photo) return;
    e.preventDefault(); e.stopPropagation(); setActiveSlot(idx); onSelectPhoto(photo.id);
    const slotEl = e.currentTarget.closest('.photo-slot');
    const rect = slotEl?.getBoundingClientRect(); if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startDist = Math.max(12, Math.hypot(e.clientX - cx, e.clientY - cy));
    photoScaleRef.current = { photoId: photo.id, pointerId: e.pointerId, cx, cy, startDist, startZoom: photoAdjust(photo).zoom, dir };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const movePhotoScale = (e) => {
    const drag = photoScaleRef.current; if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();
    const dist = Math.max(12, Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy));
    const nextZoom = clamp(drag.startZoom * (dist / drag.startDist), 0.3, 3.5);
    setHudLabel(`Scale ${Math.round(nextZoom * 100)}%`);
    onUpdatePhoto(drag.photoId, { zoom: nextZoom });
  };
  const endPhotoScale = (e) => {
    if (photoScaleRef.current?.pointerId === e.pointerId) {
      photoScaleRef.current = null;
      setHudLabel(null);
    }
  };

  // Photoshop-style Rotation Knob (works in BOTH Classic & Scrapbook!)
  const startPhotoRotate = (e, photo, idx) => {
    if (!editor || !photo) return;
    e.preventDefault(); e.stopPropagation(); setActiveSlot(idx); onSelectPhoto(photo.id);
    const slotEl = e.currentTarget.closest('.photo-slot');
    const rect = slotEl?.getBoundingClientRect(); if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    photoRotateRef.current = { photoId: photo.id, pointerId: e.pointerId, cx, cy, startAngle, startRot: photoAdjust(photo).rotation };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const movePhotoRotate = (e) => {
    const drag = photoRotateRef.current; if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();
    const angle = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx) * (180 / Math.PI);
    let rot = ((drag.startRot + (angle - drag.startAngle)) % 360 + 360) % 360;
    for (const snap of [0, 90, 180, 270, 360]) {
      if (Math.abs(rot - snap) < 4) { rot = snap % 360; break; }
    }
    setHudLabel(`${Math.round(rot)}°`);
    onUpdatePhoto(drag.photoId, { rotation: rot });
  };
  const endPhotoRotate = (e) => {
    if (photoRotateRef.current?.pointerId === e.pointerId) {
      photoRotateRef.current = null;
      setHudLabel(null);
    }
  };

  const [isPanning, setIsPanning] = useState(false);

  const startPan = (e, photo, idx) => {
    if (!editor || selectedPhoto) return;
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault(); e.stopPropagation(); setActiveSlot(idx); setIsPanning(true);
    const paper = e.currentTarget.closest('.photo-slot') || e.currentTarget;
    const rect = paper.getBoundingClientRect();
    const adjust = photoAdjust(photo);
    panRef.current = {
      photoId: photo.id,
      button: e.button,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: adjust.panX,
      startPanY: adjust.panY,
      startFocusX: adjust.focusX,
      startFocusY: adjust.focusY,
      zoom: adjust.zoom,
      fitMode: adjust.fitMode,
      width: Math.max(1, rect.width),
      height: Math.max(1, rect.height)
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const movePan = (e) => {
    const pan = panRef.current; if (!pan || pan.pointerId !== e.pointerId) return;
    e.preventDefault();
    const dx = ((e.clientX - pan.startX) / pan.width) * 100;
    const dy = ((e.clientY - pan.startY) / pan.height) * 100;
    // Slide object-position naturally (drag right reveals left side of photo, drag down reveals top/head!)
    const focusX = clamp(pan.startFocusX - dx, 0, 100);
    const focusY = clamp(pan.startFocusY - dy, 0, 100);
    if (pan.fitMode === 'cover' && pan.zoom <= 1.01) {
      // Zero blank gap mode: smoothly pan across the entire hidden photo!
      setHudLabel(`Focus ${Math.round(focusX)}% · ${Math.round(focusY)}%`);
      onUpdatePhoto(pan.photoId, { panX: 0, panY: 0, focusX, focusY });
    } else if (pan.fitMode === 'cover') {
      // Zoomed-in mode: clamp pan within scaled edges so photo always fills frame edge-to-edge!
      const maxPan = Math.max(0, ((pan.zoom - 1) / (2 * pan.zoom)) * 100);
      const panX = clamp(pan.startPanX + dx / pan.zoom, -maxPan, maxPan);
      const panY = clamp(pan.startPanY + dy / pan.zoom, -maxPan, maxPan);
      setHudLabel(`Focus ${Math.round(focusX)}% · ${Math.round(focusY)}%`);
      onUpdatePhoto(pan.photoId, { panX, panY, focusX, focusY });
    } else {
      // Contain / Fit full photo mode: free gentle shift inside frame
      const panX = clamp(pan.startPanX + dx, -60, 60);
      const panY = clamp(pan.startPanY + dy, -60, 60);
      setHudLabel(`Move ${Math.round(panX)}% · ${Math.round(panY)}%`);
      onUpdatePhoto(pan.photoId, { panX, panY, focusX: 50, focusY: 50 });
    }
  };
  const endPan = (e) => {
    if (panRef.current?.pointerId === e.pointerId) {
      panRef.current = null;
      setIsPanning(false);
      setHudLabel(null);
    }
  };
  const setZoom = (photo, value) => {
    const z = clamp(Number(value), 0.3, 3.5);
    const maxPan = z > 1 ? ((z - 1) / (2 * z)) * 100 : 0;
    const adj = photoAdjust(photo);
    onUpdatePhoto(photo.id, { zoom: z, panX: clamp(adj.panX, -maxPan, maxPan), panY: clamp(adj.panY, -maxPan, maxPan) });
  };
  const resetPhoto = (photo) => onUpdatePhoto(photo.id, { zoom: 1, panX: 0, panY: 0, focusX: 50, focusY: 50, rotation: 0, fitMode: 'cover' });

  // Text Anywhere Draggable Handler
  const startTextBoxDrag = (e, tbId) => {
    if (!editor) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target.closest('.tb-resize-handle') || e.target.closest('button')) return;
    e.preventDefault(); e.stopPropagation();
    onSelectText(tbId);
    const paper = e.currentTarget.closest('.album-paper');
    const rect = paper?.getBoundingClientRect(); if (!rect) return;
    const currentTb = textBoxes.find((t) => t.id === tbId);
    textDragRef.current = {
      tbId,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: currentTb ? Number(currentTb.x) || 50 : 50,
      origY: currentTb ? Number(currentTb.y) || 84 : 84,
      width: Math.max(1, rect.width),
      height: Math.max(1, rect.height)
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const moveTextBoxDrag = (e) => {
    const drag = textDragRef.current; if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();
    const dx = ((e.clientX - drag.startX) / drag.width) * 100;
    const dy = ((e.clientY - drag.startY) / drag.height) * 100;
    const nextX = clamp(drag.origX + dx, 4, 96);
    const nextY = clamp(drag.origY + dy, 4, 96);
    onUpdateTextBox(drag.tbId, { x: nextX, y: nextY });
  };
  const endTextBoxDrag = (e) => {
    if (textDragRef.current?.pointerId === e.pointerId) {
      textDragRef.current = null;
    }
  };

  // Text Anywhere Interactive Resize Handler
  const startTextBoxResize = (e, tbId, direction) => {
    if (!editor) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault(); e.stopPropagation();
    onSelectText(tbId);
    const paper = e.currentTarget.closest('.album-paper');
    const rect = paper?.getBoundingClientRect(); if (!rect) return;
    const tbElement = e.currentTarget.closest('.draggable-text-box');
    const tbRect = tbElement?.getBoundingClientRect();
    const currentTb = textBoxes.find((t) => t.id === tbId);

    const currentW = currentTb?.width
      ? Number(currentTb.width)
      : (tbRect && rect.width ? clamp(Math.round((tbRect.width / rect.width) * 100), 18, 96) : 60);

    const currentPad = currentTb?.padding != null ? Number(currentTb.padding) : 12;

    textResizeRef.current = {
      tbId,
      direction,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origW: currentW,
      origPad: currentPad,
      origX: currentTb ? Number(currentTb.x) || 50 : 50,
      origY: currentTb ? Number(currentTb.y) || 50 : 50,
      paperW: Math.max(1, rect.width),
      paperH: Math.max(1, rect.height)
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const moveTextBoxResize = (e) => {
    const resize = textResizeRef.current; if (!resize || resize.pointerId !== e.pointerId) return;
    e.preventDefault();
    const dx = e.clientX - resize.startX;
    const dy = e.clientY - resize.startY;
    const dxPercent = (dx / resize.paperW) * 100;
    const patch = {};

    if (resize.direction === 'e') {
      const newW = clamp(resize.origW + dxPercent, 18, 96);
      const deltaW = newW - resize.origW;
      const newX = clamp(resize.origX + deltaW / 2, newW / 2 + 1, 99 - newW / 2);
      patch.width = Math.round(newW);
      patch.x = Math.round(newX * 10) / 10;
    } else if (resize.direction === 'w') {
      const newW = clamp(resize.origW - dxPercent, 18, 96);
      const deltaW = newW - resize.origW;
      const newX = clamp(resize.origX - deltaW / 2, newW / 2 + 1, 99 - newW / 2);
      patch.width = Math.round(newW);
      patch.x = Math.round(newX * 10) / 10;
    } else if (resize.direction === 'se') {
      const newW = clamp(resize.origW + dxPercent, 18, 96);
      const deltaW = newW - resize.origW;
      const newX = clamp(resize.origX + deltaW / 2, newW / 2 + 1, 99 - newW / 2);
      patch.width = Math.round(newW);
      patch.x = Math.round(newX * 10) / 10;
      if (Math.abs(dy) > 6) {
        patch.padding = clamp(Math.round(resize.origPad + dy * 0.15), 4, 38);
      }
    } else if (resize.direction === 'sw') {
      const newW = clamp(resize.origW - dxPercent, 18, 96);
      const deltaW = newW - resize.origW;
      const newX = clamp(resize.origX - deltaW / 2, newW / 2 + 1, 99 - newW / 2);
      patch.width = Math.round(newW);
      patch.x = Math.round(newX * 10) / 10;
      if (Math.abs(dy) > 6) {
        patch.padding = clamp(Math.round(resize.origPad + dy * 0.15), 4, 38);
      }
    } else if (resize.direction === 's') {
      patch.padding = clamp(Math.round(resize.origPad + dy * 0.2), 4, 48);
    }

    onUpdateTextBox(resize.tbId, patch);
  };

  const endTextBoxResize = (e) => {
    if (textResizeRef.current?.pointerId === e.pointerId) {
      textResizeRef.current = null;
    }
  };

  const textureBackgrounds = {
    paper: 'radial-gradient(circle at 20% 20%, rgba(120,90,60,.045) 0 1px, transparent 1.4px), radial-gradient(circle at 70% 65%, rgba(120,90,60,.035) 0 1px, transparent 1.3px)',
    linen: 'repeating-linear-gradient(0deg, rgba(120,90,60,.035) 0 1px, transparent 1px 4px), repeating-linear-gradient(90deg, rgba(120,90,60,.025) 0 1px, transparent 1px 5px)',
    dots: 'radial-gradient(circle, rgba(120,90,60,.11) 1px, transparent 1.4px)',
    grid: 'linear-gradient(rgba(120,90,60,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(120,90,60,.07) 1px, transparent 1px)',
    warm: 'linear-gradient(135deg, rgba(237,184,140,.16), rgba(255,255,255,.15)), radial-gradient(circle at 20% 30%, rgba(150,105,70,.06) 0 1px, transparent 1.6px)'
  };
  const textureSizes = { paper: '18px 18px, 23px 23px', linen: 'auto, auto', dots: '14px 14px', grid: '22px 22px, 22px 22px', warm: 'auto, 19px 19px' };
  const effect = page.pageEffect || 'none';
  const effectTexture = effect === 'paper' ? textureBackgrounds.paper : effect === 'texture' ? textureBackgrounds.linen : undefined;
  const effectTextureSize = effect === 'paper' ? textureSizes.paper : effect === 'texture' ? textureSizes.linen : undefined;
  const canvasStyle = {
    aspectRatio: albumAspectRatio || '16/9',
    backgroundColor: page.pageBgColor || '#fffdf9',
    backgroundImage: !page.pageBgImage ? (textureBackgrounds[page.pageTexture] || effectTexture) : undefined,
    backgroundSize: !page.pageBgImage ? (textureSizes[page.pageTexture] || effectTextureSize) : undefined,
    boxShadow: effect === 'shadow' ? 'inset 0 0 28px rgba(65,43,27,.2)' : undefined,
    border: effect === 'frame' ? '9px double rgba(132,91,59,.34)' : undefined
  };
  const bgBlur = clamp(Number(page.pageBgBlur) || 0, 0, 20);
  const bgDim = clamp(Number.isFinite(Number(page.pageBgDim)) ? Number(page.pageBgDim) : 20, 0, 80);

  return <div
    className={`album-paper layout-${page.layout} page-effect-${effect} page-texture-${page.pageTexture || 'none'} ${page.storyMode ? `scrapbook scrapbook-${page.scrapbookTheme || 'kraft'} frame-${page.frameStyle || 'polaroid'}` : ''}`}
    style={canvasStyle}
    onClick={editor ? (e) => { if (e.target === e.currentTarget || e.target.classList?.contains('paper-photo-area')) { setActiveSlot(null); onSelectPhoto(''); onSelectPanel(''); onSelectFrameIdx(null); } } : undefined}
  >
    {/* Dedicated Clipped Background Image Layer (supports Blur + Darken without blurring foreground!) */}
    {page.pageBgImage && (
      <div className="cnv-page-bg-layer" aria-hidden="true">
        <div
          className="cnv-page-bg-img"
          style={{
            backgroundImage: `url(${page.pageBgImage})`,
            filter: bgBlur > 0 ? `blur(${bgBlur}px)` : undefined,
            transform: bgBlur > 0 ? 'scale(1.08)' : undefined
          }}
        />
        {bgDim > 0 && (
          <div className="cnv-page-bg-dim" style={{ background: `rgba(14, 10, 8, ${bgDim / 100})` }} />
        )}
      </div>
    )}
    {editor && showSafeArea && <div className="print-safe-guide"><span>PRINT SAFE AREA</span></div>}
    {editor && snapGuides.v && <div className="psx-snap-guide vertical" aria-hidden="true" />}
    {editor && snapGuides.h && <div className="psx-snap-guide horizontal" aria-hidden="true" />}

    {/* Canva Overlay Strips & Vignette Panels */}
    {(page.decorPanels || []).map((pn) => {
      const isActive = editor && activePanelId === pn.id;
      const opacityNorm = clamp(Number(pn.opacity ?? 95) / 100, 0.05, 1);
      const hex = pn.color || '#dad8d6';
      const bg = pn.type === 'gradient-left'
        ? `linear-gradient(90deg, ${hex} 0%, ${hex}cc 35%, transparent 100%)`
        : hex;
      return (
        <div
          key={pn.id}
          className={`cnv-decor-panel ${isActive ? 'is-selected' : ''} ${editor ? 'is-editor' : ''}`}
          style={{
            left: `${pn.x}%`,
            top: `${pn.y}%`,
            width: `${pn.w}%`,
            height: `${pn.h}%`,
            background: bg,
            opacity: opacityNorm,
            zIndex: Number(pn.zIndex) || 4
          }}
          onPointerDown={editor ? (e) => startPanelDrag(e, pn) : undefined}
          onPointerMove={editor ? movePanelDrag : undefined}
          onPointerUp={editor ? endPanelDrag : undefined}
          onPointerCancel={editor ? endPanelDrag : undefined}
          onClick={editor ? (e) => { e.stopPropagation(); onSelectPanel(pn.id); } : undefined}
        >
          {isActive && (
            <>
              <span className="cnv-panel-tag">{pn.label || 'Panel'}</span>
              <button
                type="button"
                className="cnv-panel-resize"
                title="Resize panel"
                onPointerDown={(e) => startPanelResize(e, pn)}
                onPointerMove={movePanelResize}
                onPointerUp={endPanelResize}
                onPointerCancel={endPanelResize}
              >↘</button>
            </>
          )}
        </div>
      );
    })}
    {page.storyMode && <ScrapbookDecor page={page} />}
    {page.storyMode && (page.storyTitle || page.storyDate || page.storyLocation) && <div className="scrapbook-story-head">
      {page.storyTitle && <h3>{page.storyTitle}</h3>}
      {(page.storyDate || page.storyLocation) && <div className="scrapbook-meta">{page.storyDate && <span>{page.storyDate}</span>}{page.storyLocation && <span>📍 {page.storyLocation}</span>}</div>}
    </div>}

    {page.layout === 'storytelling' && (
      <div className="storytelling-timeline-bar" aria-hidden="true">
        <span>I. The Beginning</span>
        <span>II. The Promise</span>
        <span>III. Forever Together</span>
      </div>
    )}

    <div className="paper-photo-area">
      {page.layout === 'magazine_style' && (
        <div className="magazine-editorial-strip">
          <span className="mag-issue">THE WEDDING CHRONICLE</span>
          <b className="mag-title">SPECIAL ISSUE</b>
          <div className="mag-bar" />
          <p className="mag-quote">Two souls, one sacred promise</p>
        </div>
      )}

      {page.slots.map((id, idx) => {
        const photo = id ? photosById[id] : null;
        const adjust = photoAdjust(photo);
        const frame = page.storyMode ? scrapbookFrame(idx) : null;
        const shapeObj = frame ? (FRAME_SHAPE_MAP[frame.shape] || FRAME_SHAPES[0]) : null;
        const isSelected = Boolean(editor && photo && selectedCanvasPhotoId === photo.id);
        const isEmptyFrameSelected = Boolean(editor && page.storyMode && !photo && selectedFrameIdx === idx);
        const frameStyle = page.storyMode ? {
          left: `${frame.x}%`,
          top: `${frame.y}%`,
          width: `${frame.w}%`,
          height: `${frame.h}%`,
          zIndex: isSelected || isEmptyFrameSelected ? 40 : (frame.zIndex || idx + 2)
        } : (isSelected ? { zIndex: 40 } : undefined);
        const clipStyle = {
          borderRadius: adjust.radius > 0 ? (adjust.radius >= 110 ? '50%' : `${adjust.radius}px`) : (shapeObj && shapeObj.radius !== '0px' ? shapeObj.radius : undefined),
          clipPath: shapeObj && shapeObj.clip !== 'none' ? shapeObj.clip : undefined,
          border: photo && adjust.borderWidth > 0 ? `${adjust.borderWidth}px solid ${adjust.borderColor}` : undefined,
          paddingBottom: photo && adjust.framePreset === 'polaroid' ? '26px' : undefined,
          backgroundColor: photo && adjust.framePreset === 'polaroid' ? adjust.borderColor : undefined,
          boxShadow: photo && adjust.shadow ? '0 14px 32px rgba(24,16,10,0.22)' : undefined,
          opacity: photo ? adjust.opacity / 100 : undefined
        };
        const imgStyle = photo ? {
          objectFit: adjust.fitMode === 'contain' ? 'contain' : 'cover',
          transform: `translate(${adjust.fitMode === 'cover' && adjust.zoom <= 1.01 ? 0 : adjust.panX}%, ${adjust.fitMode === 'cover' && adjust.zoom <= 1.01 ? 0 : adjust.panY}%) scale(${adjust.zoom}) rotate(${adjust.rotation}deg) scaleX(${adjust.flipX ? -1 : 1}) scaleY(${adjust.flipY ? -1 : 1})`,
          transformOrigin: 'center center',
          objectPosition: `${adjust.focusX}% ${adjust.focusY}%`,
          filter: buildPhotoFilter(adjust)
        } : undefined;
        const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
        const cycleFramePreset = (e) => {
          e.stopPropagation();
          const curIdx = PHOTO_FRAME_PRESETS.findIndex((fp) => fp.id === adjust.framePreset);
          const next = PHOTO_FRAME_PRESETS[(curIdx + 1) % PHOTO_FRAME_PRESETS.length];
          onUpdatePhoto(photo.id, next.values);
        };
        const cycleShape = (e) => {
          e.stopPropagation();
          const cur = FRAME_SHAPES.findIndex((s) => s.id === (frame?.shape || 'rect'));
          const next = FRAME_SHAPES[(cur + 1) % FRAME_SHAPES.length];
          onUpdateFrameMeta(idx, { shape: next.id });
        };
        const frameCenterX = frame ? (frame.x + frame.w / 2) : (page.slots.length <= 1 ? 50 : (idx === 0 ? 35 : 70));
        const frameBottomY = frame ? (frame.y + frame.h) : (idx === 0 ? 80 : 60);
        const barAlignClass = [
          frameCenterX > 60 ? 'align-right' : frameCenterX < 40 ? 'align-left' : '',
          frameBottomY > 82 ? 'align-top' : ''
        ].filter(Boolean).join(' ');

        return <div
          key={idx}
          style={frameStyle}
          className={`photo-slot slot-${idx} ${editor ? 'editor-slot' : ''} ${editor && selectedPhoto ? 'tap-ready' : ''} ${activeSlot === idx ? 'adjusting' : ''} ${isSelected || isEmptyFrameSelected ? 'canvas-photo-selected psx-selected-slot' : ''} ${isPanning && activeSlot === idx ? 'panning' : ''} ${page.storyMode ? 'free-scrap-photo' : ''}`}
          onDragOver={editor ? (e) => e.preventDefault() : undefined}
          onDrop={editor ? (e) => onDrop(e, idx) : undefined}
          onContextMenu={editor ? (e) => { e.preventDefault(); e.stopPropagation(); } : undefined}
          onClick={editor ? (e) => {
            if (selectedPhoto) { onTapSlot(idx); return; }
            if (!photo && page.storyMode) { e.stopPropagation(); onSelectFrameIdx(idx); onSelectPhoto(''); }
          } : undefined}
        >
          {photo ? <>
            <div className="psx-frame-clip" style={clipStyle}>
              <img
                src={photo.src}
                alt=""
                draggable={false}
                style={imgStyle}
                onPointerDown={editor ? (e) => { onSelectPhoto(photo.id); onSelectFrameIdx(idx); startPan(e, photo, idx); } : undefined}
                onPointerMove={editor ? movePan : undefined}
                onPointerUp={editor ? endPan : undefined}
                onPointerCancel={editor ? endPan : undefined}
                onContextMenu={editor ? (e) => { e.preventDefault(); e.stopPropagation(); } : undefined}
                onClick={editor && !selectedPhoto ? (e) => { e.stopPropagation(); setActiveSlot(idx); onSelectPhoto(photo.id); onSelectFrameIdx(idx); } : undefined}
              />
            </div>

            {/* Photoshop-Style Free-Transform Frame & Handles Overlay */}
            {isSelected && (
              <div className="psx-transform-box" onClick={(e) => e.stopPropagation()}>
                <div className="psx-rotate-stem" />
                <button
                  type="button"
                  className="psx-rotate-knob"
                  title="Drag to rotate (snaps to 90°)"
                  onPointerDown={(e) => startPhotoRotate(e, photo, idx)}
                  onPointerMove={movePhotoRotate}
                  onPointerUp={endPhotoRotate}
                  onPointerCancel={endPhotoRotate}
                >
                  <RotateCw size={11} />
                </button>

                {handles.map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    className={`psx-handle h-${dir}`}
                    aria-label={`Resize ${dir}`}
                    title={page.storyMode ? 'Drag to resize frame' : 'Drag to scale photo'}
                    onPointerDown={(e) => (page.storyMode ? startFrameResize(e, idx, dir) : startPhotoScale(e, photo, idx, dir))}
                    onPointerMove={page.storyMode ? resizeFrame : movePhotoScale}
                    onPointerUp={page.storyMode ? endFrameResize : endPhotoScale}
                    onPointerCancel={page.storyMode ? endFrameResize : endPhotoScale}
                  />
                ))}

                {page.storyMode && (
                  <button
                    type="button"
                    className="psx-move-pill"
                    title="Drag to move frame anywhere"
                    onPointerDown={(e) => startFrameMove(e, idx)}
                    onPointerMove={moveFrame}
                    onPointerUp={endFrameMove}
                    onPointerCancel={endFrameMove}
                  >
                    <Move size={11} /> Move
                  </button>
                )}

                {hudLabel && activeSlot === idx && <div className="psx-hud-pill">{hudLabel}</div>}

                {/* Photoshop Contextual Task Bar */}
                <div className={`psx-context-bar ${barAlignClass}`} onPointerDown={(e) => e.stopPropagation()}>
                  <button type="button" onClick={() => setZoom(photo, adjust.zoom - 0.12)} title="Zoom out"><ZoomOut size={13} /></button>
                  <button type="button" onClick={() => setZoom(photo, adjust.zoom + 0.12)} title="Zoom in"><ZoomIn size={13} /></button>
                  <button type="button" className={adjust.fitMode === 'contain' ? 'active' : ''} onClick={() => onUpdatePhoto(photo.id, { fitMode: adjust.fitMode === 'contain' ? 'cover' : 'contain', panX: 0, panY: 0, zoom: 1 })} title="Fit full photo without crop">{adjust.fitMode === 'contain' ? 'Fit' : 'Fill'}</button>
                  <span className="psx-bar-sep" />
                  <button type="button" onClick={() => onUpdatePhoto(photo.id, { rotation: (adjust.rotation + 270) % 360 })} title="Rotate -90°"><RotateCcw size={13} /></button>
                  <button type="button" onClick={() => onUpdatePhoto(photo.id, { rotation: (adjust.rotation + 90) % 360 })} title="Rotate +90°"><RotateCw size={13} /></button>
                  <button type="button" className={adjust.flipX ? 'active' : ''} onClick={() => onUpdatePhoto(photo.id, { flipX: !adjust.flipX })} title="Flip horizontal"><FlipHorizontal2 size={13} /></button>
                  <span className="psx-bar-sep" />
                  {page.storyMode && (
                    <>
                      <button type="button" onClick={() => onUpdateFrameMeta(idx, { zIndex: Math.max(1, (frame?.zIndex || idx + 2) - 1) })} title="Send backward">↓</button>
                      <button type="button" onClick={() => onUpdateFrameMeta(idx, { zIndex: (frame?.zIndex || idx + 2) + 2 })} title="Bring forward">↑</button>
                      <button type="button" className="psx-bar-text" onClick={cycleShape} title="Change frame shape">Shape</button>
                    </>
                  )}
                  <button type="button" className="psx-bar-text" onClick={cycleFramePreset} title="Cycle frame style">Frame</button>
                  <button type="button" onClick={() => resetPhoto(photo)} title="Reset crop & rotation"><Maximize2 size={12} /></button>
                  <button type="button" className="danger" onClick={() => { onRemove(idx); onSelectPhoto(''); }} title="Remove photo"><Trash2 size={12} /></button>
                </div>
              </div>
            )}
          </> : editor ? (
            <>
              <div
                className={`psx-frame-clip cnv-empty-clip ${page.storyMode ? 'is-draggable' : ''}`}
                style={clipStyle}
                onPointerDown={page.storyMode && !selectedPhoto ? (e) => {
                  onSelectFrameIdx(idx);
                  onSelectPhoto('');
                  startFrameMove(e, idx);
                } : undefined}
                onPointerMove={page.storyMode ? moveFrame : undefined}
                onPointerUp={page.storyMode ? endFrameMove : undefined}
                onPointerCancel={page.storyMode ? endFrameMove : undefined}
              >
                <div className="slot-placeholder"><ImagePlus size={22} /><b>{selectedPhoto ? 'Tap to place photo' : 'Drop photo here'}</b><span>{page.storyMode ? 'Drag to move' : `Frame ${idx + 1}`}</span></div>
              </div>
              {isEmptyFrameSelected && page.storyMode && (
                <div className="psx-transform-box" onClick={(e) => e.stopPropagation()}>
                  {handles.map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      className={`psx-handle h-${dir}`}
                      onPointerDown={(e) => startFrameResize(e, idx, dir)}
                      onPointerMove={resizeFrame}
                      onPointerUp={endFrameResize}
                      onPointerCancel={endFrameResize}
                    />
                  ))}
                  <button
                    type="button"
                    className="psx-move-pill"
                    onPointerDown={(e) => startFrameMove(e, idx)}
                    onPointerMove={moveFrame}
                    onPointerUp={endFrameMove}
                    onPointerCancel={endFrameMove}
                  >
                    <Move size={11} /> Move
                  </button>
                  <div className={`psx-context-bar ${barAlignClass}`} onPointerDown={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => onUpdateFrameMeta(idx, { zIndex: Math.max(1, (frame?.zIndex || idx + 2) - 1) })} title="Send back">↓</button>
                    <button type="button" onClick={() => onUpdateFrameMeta(idx, { zIndex: (frame?.zIndex || idx + 2) + 2 })} title="Bring forward">↑</button>
                    <span className="psx-bar-sep" />
                    <button type="button" className="psx-bar-text" onClick={cycleShape}>Shape</button>
                    <button type="button" onClick={() => onDuplicateFrame(idx)} title="Duplicate frame"><Copy size={12} /></button>
                    <button type="button" className="danger" onClick={() => onDeleteFrame(idx)} title="Delete frame"><Trash2 size={12} /></button>
                  </div>
                </div>
              )}
            </>
          ) : <div className="empty-preview-slot" />}
        </div>
      })}

      {page.layout === 'photo_text' && (
        <div className="photo-text-card">
          <small className="ptc-eyebrow">TWO HEARTS · ONE DESTINY</small>
          <div className="ptc-quote">You Make My Story Complete ♡</div>
          <div className="ptc-divider"><i /><span>❦</span><i /></div>
          <p className="ptc-sub">Forever & Always</p>
        </div>
      )}

      {page.layout === 'overlapping_frames' && (
        <div className="overlapping-script-tag">
          <span>Moments that matter ♡</span>
        </div>
      )}

      {page.layout === 'artistic' && (
        <div className="artistic-script-tag">
          <span>A Beautiful Chaos ♡</span>
        </div>
      )}
    </div>

    {page.storyMode && page.storyNote && <div className="scrapbook-memory-note">{page.storyNote}</div>}
    {pageNumber && page.showPageNumber !== false && <div className={`page-number page-number-${page.pageNumberPos || 'bottom-right'}`}>{pageNumber}</div>}

    {/* Draggable & Resizable Text Anywhere layer */}
    {textBoxes.map((tb) => (
      <div
        key={tb.id}
        className={`draggable-text-box text-style-${tb.style || 'clean'} ${editor ? 'editable' : ''} ${activeTextId === tb.id ? 'is-active' : ''}`}
        style={{
          left: `${tb.x}%`,
          top: `${tb.y}%`,
          width: tb.width ? `${tb.width}%` : 'auto',
          maxWidth: '96%',
          minWidth: '70px',
          boxSizing: 'border-box',
          fontFamily: tb.font || 'Playfair Display',
          fontSize: `${tb.fontSize || 26}px`,
          color: tb.color || '#2b211a',
          textAlign: tb.textAlign || 'center',
          padding: tb.padding != null ? `${tb.padding}px` : undefined,
          lineHeight: tb.lineHeight || 1.35
        }}
        onPointerDown={editor ? (e) => startTextBoxDrag(e, tb.id) : undefined}
        onPointerMove={editor ? moveTextBoxDrag : undefined}
        onPointerUp={editor ? endTextBoxDrag : undefined}
        onPointerCancel={editor ? endTextBoxDrag : undefined}
        onClick={editor ? (e) => { e.stopPropagation(); onSelectText?.(tb.id); } : undefined}
      >
        {editor && (
          <div className="tb-action-bar" onPointerDown={(e) => e.stopPropagation()}>
            <span className="tb-handle" title="Drag to move text box" onPointerDown={(e) => startTextBoxDrag(e, tb.id)}>
              <Move size={12} />
            </span>
            <span className="tb-size-pill" title="Box Width">
              {tb.width ? `${tb.width}%` : 'Auto'}
            </span>
            <button
              type="button"
              className="tb-delete-btn"
              title="Delete text box"
              onClick={(e) => { e.stopPropagation(); onDeleteTextBox?.(tb.id); }}
            >
              <X size={12} />
            </button>
          </div>
        )}

        {editor && activeTextId === tb.id && (
          <>
            {/* Left Edge Resize Handle */}
            <div
              className="tb-resize-handle tb-resize-w"
              title="Drag left edge to resize width"
              onPointerDown={(e) => startTextBoxResize(e, tb.id, 'w')}
              onPointerMove={moveTextBoxResize}
              onPointerUp={endTextBoxResize}
              onPointerCancel={endTextBoxResize}
            >
              <span className="tb-handle-bar" />
            </div>

            {/* Right Edge Resize Handle */}
            <div
              className="tb-resize-handle tb-resize-e"
              title="Drag right edge to resize width"
              onPointerDown={(e) => startTextBoxResize(e, tb.id, 'e')}
              onPointerMove={moveTextBoxResize}
              onPointerUp={endTextBoxResize}
              onPointerCancel={endTextBoxResize}
            >
              <span className="tb-handle-bar" />
            </div>

            {/* Bottom Spacing Handle */}
            <div
              className="tb-resize-handle tb-resize-s"
              title="Drag bottom edge to adjust spacing / padding"
              onPointerDown={(e) => startTextBoxResize(e, tb.id, 's')}
              onPointerMove={moveTextBoxResize}
              onPointerUp={endTextBoxResize}
              onPointerCancel={endTextBoxResize}
            >
              <span className="tb-handle-bar-h" />
            </div>

            {/* Bottom-Right Corner Handle */}
            <div
              className="tb-resize-handle tb-resize-se"
              title="Drag corner to resize box & spacing"
              onPointerDown={(e) => startTextBoxResize(e, tb.id, 'se')}
              onPointerMove={moveTextBoxResize}
              onPointerUp={endTextBoxResize}
              onPointerCancel={endTextBoxResize}
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M8 2L8 8L2 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            {/* Bottom-Left Corner Handle */}
            <div
              className="tb-resize-handle tb-resize-sw"
              title="Drag corner to resize box & spacing"
              onPointerDown={(e) => startTextBoxResize(e, tb.id, 'sw')}
              onPointerMove={moveTextBoxResize}
              onPointerUp={endTextBoxResize}
              onPointerCancel={endTextBoxResize}
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M2 2L2 8L8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            {/* Live Size & Spacing Badge */}
            <div className="tb-size-badge" aria-hidden="true">
              {tb.width ? `${tb.width}% W` : 'Auto'} {tb.padding != null ? `· ${tb.padding}px pad` : ''}
            </div>
          </>
        )}

        <div
          className="tb-inner-text"
          contentEditable={editor}
          suppressContentEditableWarning
          onPointerDown={(e) => { e.stopPropagation(); onSelectText?.(tb.id); }}
          onBlur={(e) => {
            if (!editor) return;
            onUpdateTextBox?.(tb.id, { text: e.currentTarget.innerText });
          }}
        >
          {tb.text}
        </div>
      </div>
    ))}
  </div>;
}
function ScrapbookDecor({ page }) {
  const stickers = (page.stickers || []).slice(0, 8);
  return <div className="scrapbook-decor" aria-hidden="true"><i className="tape tape-a" /><i className="tape tape-b" />{stickers.map((st, i) => <span key={`${st}-${i}`} className={`scrap-sticker sticker-${i % 8}`}>{st}</span>)}</div>;
}
function PageText({ page }) { return <div className="page-text" style={{ fontFamily: page.font, fontSize: `${page.fontSize}px`, textAlign: page.textAlign }}>{page.text}</div>; }

function playPageFlipAudio() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const duration = 0.35;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      const pink = (lastOut + 0.025 * white) / 1.025;
      lastOut = pink;
      const t = i / bufferSize;
      const env1 = Math.sin(t * Math.PI) * Math.pow(1 - t, 0.75);
      const env2 = t > 0.72 ? Math.sin((t - 0.72) * 3.5 * Math.PI) * 0.35 : 0;
      data[i] = (pink * env1 * 0.28) + (Math.sin(2 * Math.PI * 70 * t) * env2 * 0.1);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + duration);
    filter.Q.value = 1.1;
    noise.connect(filter);
    filter.connect(ctx.destination);
    noise.start();
  } catch (e) { }
}

function renderPhotobookLeafContent(page, pageNum, photosById, album, side, isWatermark = false) {
  if (page) {
    return (
      <div className="photobook-leaf-canvas-wrap" style={{ position: 'relative', width: '100%', height: '100%' }}>
        <PageCanvas page={page} pageNumber={pageNum} photosById={photosById} albumAspectRatio={album.aspectRatio} />
        {isWatermark && (
          <div className="photobook-watermark-stamp" aria-hidden="true">
            <span>Flipora Trial Preview</span>
          </div>
        )}
      </div>
    );
  }
  if (side === 'right' && album?.backCover) {
    return (
      <div className="photobook-custom-backcover">
        <img src={album.backCover} alt="Back Page" />
      </div>
    );
  }
  if (side === 'left' && album?.cover && pageNum === 'FRONT') {
    return (
      <div className="photobook-custom-backcover">
        <img src={album.cover} alt="Front Banner" />
      </div>
    );
  }
  return (
    <div className={`photobook-endpaper endpaper-${side}`}>
      <div className="endpaper-ornament">
        <Heart size={32} className="endpaper-heart" />
        <div className="endpaper-divider" />
        <h3>{album.title}</h3>
        <p>{album.subtitle || 'Our Cherished Moments'}</p>
        <span className="endpaper-tag">THE END · FOREVER TOGETHER ♡</span>
        <small className="endpaper-credit">Flipora Premium Wedding Photobook</small>
      </div>
    </div>
  );
}

function Preview({ album, onBack, onPublish, publicMode = false, plan = null }) {
  const isWatermark = false;
  const photosById = useMemo(() => Object.fromEntries(album.photos.map((p) => [p.id, p])), [album.photos]);

  // Compute 2-page facing spreads
  const spreads = useMemo(() => {
    const pages = album.pages || [];
    if (pages.length === 0) return [];
    const list = [];
    for (let i = 0; i < pages.length; i += 2) {
      list.push({
        spreadIndex: list.length,
        leftPage: pages[i] || null,
        leftNum: i + 1,
        rightPage: pages[i + 1] || null,
        rightNum: i + 2 <= pages.length ? i + 2 : null
      });
    }
    if (album.backCover && pages.length % 2 === 0) {
      list.push({
        spreadIndex: list.length,
        leftPage: null,
        leftNum: null,
        rightPage: null,
        rightNum: 'BACK'
      });
    }
    return list;
  }, [album.pages, album.backCover]);

  const [spreadIndex, setSpreadIndex] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipState, setFlipState] = useState(null); // { direction: 'next'|'prev', fromSpread: number, toSpread: number }
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const audioRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const [dragFlip, setDragFlip] = useState(null); // { direction, targetIndex, progress, settling? }

  const currentSpread = spreads[spreadIndex] || spreads[0];

  // Preview + PDF must use the album's real leaf/spread ratio.
  const albumSizeDef = ALBUM_SIZE_MAP[album.sizeStyle] || ALBUM_SIZES[0];
  const leafRatio = Number(albumSizeDef?.ratioValue) || (() => {
    const [w, h] = String(album.aspectRatio || '3/2').split('/').map(Number);
    return w > 0 && h > 0 ? w / h : 1.5;
  })();
  const spreadRatio = leafRatio * 2;
  const leafPhysicalMatch = String(albumSizeDef?.leaf || '').match(/([\d.]+)\s*×\s*([\d.]+)/);
  const printLeafWidthIn = leafPhysicalMatch ? Number(leafPhysicalMatch[1]) : 18;
  const printLeafHeightIn = leafPhysicalMatch ? Number(leafPhysicalMatch[2]) : 12;
  const printSpreadWidthIn = printLeafWidthIn * 2;
  const printSpreadHeightIn = printLeafHeightIn;

  const activeMusicId =
    (album.musicScope === 'page' ? (currentSpread?.leftPage?.musicId || currentSpread?.rightPage?.musicId) : null)
    || album.musicId
    || currentSpread?.leftPage?.musicId
    || currentSpread?.rightPage?.musicId
    || album.musicLibrary?.[0]?.id;

  const track = (album.musicLibrary || []).find((m) => m.id === activeMusicId);

  useEffect(() => {
    if (!audioRef.current) return;
    if (track?.src) {
      if (audioRef.current.dataset.trackId !== track.id) {
        audioRef.current.dataset.trackId = track.id;
        const wasPlaying = playing;
        audioRef.current.src = track.src;
        if (wasPlaying) {
          audioRef.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        }
      }
    } else {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      delete audioRef.current.dataset.trackId;
      setPlaying(false);
    }
  }, [track?.id, track?.src]);

  const toggleMusic = () => {
    if (!audioRef.current || !track) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play().then(() => setPlaying(true)).catch(() => { });
    }
  };

  const goToNextSpread = () => {
    if (isFlipping || dragFlip || spreadIndex >= spreads.length - 1) return;
    if (soundEnabled) playPageFlipAudio();
    setIsFlipping(true);
    setFlipState({
      direction: 'next',
      fromSpread: spreadIndex,
      toSpread: spreadIndex + 1
    });
    setTimeout(() => {
      setSpreadIndex((i) => i + 1);
      setIsFlipping(false);
      setFlipState(null);
    }, 780);
  };

  const goToPrevSpread = () => {
    if (isFlipping || dragFlip || spreadIndex <= 0) return;
    if (soundEnabled) playPageFlipAudio();
    setIsFlipping(true);
    setFlipState({
      direction: 'prev',
      fromSpread: spreadIndex,
      toSpread: spreadIndex - 1
    });
    setTimeout(() => {
      setSpreadIndex((i) => i - 1);
      setIsFlipping(false);
      setFlipState(null);
    }, 780);
  };

  const goToSpread = (targetIdx) => {
    if (isFlipping || dragFlip || targetIdx === spreadIndex || targetIdx < 0 || targetIdx >= spreads.length) return;
    const dir = targetIdx > spreadIndex ? 'next' : 'prev';
    if (soundEnabled) playPageFlipAudio();
    setIsFlipping(true);
    setFlipState({
      direction: dir,
      fromSpread: spreadIndex,
      toSpread: targetIdx
    });
    setTimeout(() => {
      setSpreadIndex(targetIdx);
      setIsFlipping(false);
      setFlipState(null);
    }, 780);
  };

  // Autoplay Slideshow Effect
  useEffect(() => {
    if (!isAutoPlay) return;
    const interval = setInterval(() => {
      if (spreadIndex >= spreads.length - 1) {
        goToSpread(0);
      } else {
        goToNextSpread();
      }
    }, 3800);
    return () => clearInterval(interval);
  }, [isAutoPlay, spreadIndex, spreads.length]);

  // Fullscreen Handlers
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => { });
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => { });
    }
  };

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Keyboard Shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') goToPrevSpread();
      if (e.key === 'ArrowRight' || e.key === ' ') goToNextSpread();
      if (e.key === 'Home') goToSpread(0);
      if (e.key === 'End') goToSpread(spreads.length - 1);
      if (e.key === '+' || e.key === '=') setZoomLevel((z) => Math.min(2, +(z + 0.25).toFixed(2)));
      if (e.key === '-' || e.key === '_') setZoomLevel((z) => Math.max(0.75, +(z - 0.25).toFixed(2)));
      if (e.key === '0') setZoomLevel(1);
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
      if (e.key === 'a' || e.key === 'A') setIsAutoPlay((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spreadIndex, spreads.length, isFlipping]);

  const onBookClick = (e) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (zoomLevel > 1 || isFlipping || dragFlip) return; // Allow pan when zoomed
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX > rect.width * 0.5) {
      goToNextSpread();
    } else {
      goToPrevSpread();
    }
  };

  // Realistic pointer-driven page turn. The page follows the mouse/finger,
  // then either completes or springs back depending on drag distance.
  const startPageDrag = (e) => {
    if (zoomLevel > 1 || isFlipping || dragFlip || spreads.length <= 1) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const direction = localX >= rect.width / 2 ? 'next' : 'prev';
    if (direction === 'next' && spreadIndex >= spreads.length - 1) return;
    if (direction === 'prev' && spreadIndex <= 0) return;

    const targetIndex = direction === 'next' ? spreadIndex + 1 : spreadIndex - 1;
    if (isAutoPlay) setIsAutoPlay(false);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      startTime: performance.now(),
      width: Math.max(1, rect.width),
      direction,
      targetIndex,
      moved: false
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragFlip({ direction, targetIndex, progress: 0, settling: false });
  };

  const movePageDrag = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const rawDistance = drag.direction === 'next'
      ? drag.startX - e.clientX
      : e.clientX - drag.startX;
    if (Math.abs(e.clientX - drag.startX) > 4) drag.moved = true;
    drag.lastX = e.clientX;
    const progress = clamp(rawDistance / (drag.width * 0.44), 0, 1);
    if (drag.moved) e.preventDefault();
    setDragFlip((prev) => prev ? { ...prev, progress } : prev);
  };

  const finishPageDrag = (e, cancelled = false) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const elapsed = Math.max(16, performance.now() - drag.startTime);
    const signedDistance = drag.direction === 'next'
      ? drag.startX - drag.lastX
      : drag.lastX - drag.startX;
    const velocity = signedDistance / elapsed;
    const progress = clamp(signedDistance / (drag.width * 0.44), 0, 1);
    const shouldCommit = !cancelled && (progress >= 0.28 || (progress >= 0.12 && velocity > 0.55));

    // A simple tap/click should keep the existing click-to-turn behavior.
    if (!drag.moved || progress < 0.015) {
      dragRef.current = null;
      setDragFlip(null);
      return;
    }

    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => { suppressClickRef.current = false; }, 180);
    }

    if (shouldCommit && soundEnabled) playPageFlipAudio();
    setDragFlip({
      direction: drag.direction,
      targetIndex: drag.targetIndex,
      progress: shouldCommit ? 1 : 0,
      settling: true
    });
    dragRef.current = null;

    window.setTimeout(() => {
      if (shouldCommit) setSpreadIndex(drag.targetIndex);
      setDragFlip(null);
    }, 300);
  };

  const cancelPageDrag = (e) => finishPageDrag(e, true);

  const zoomIn = () => setZoomLevel((z) => Math.min(2, +(z + 0.25).toFixed(2)));
  const zoomOut = () => setZoomLevel((z) => Math.max(0.75, +(z - 0.25).toFixed(2)));
  const resetZoom = () => setZoomLevel(1);

  const activeFlipState = dragFlip
    ? { direction: dragFlip.direction, fromSpread: spreadIndex, toSpread: dragFlip.targetIndex }
    : flipState;
  const flipActive = isFlipping || !!dragFlip;
  const fromSpreadObj = activeFlipState ? spreads[activeFlipState.fromSpread] : currentSpread;
  const toSpreadObj = activeFlipState ? spreads[activeFlipState.toSpread] : currentSpread;
  const dragWave = dragFlip ? Math.sin(Math.PI * dragFlip.progress) : 0;
  const dragTurningStyle = dragFlip ? {
    transform: `translateX(${(dragFlip.direction === 'next' ? -26 : 26) * dragFlip.progress}px) rotateY(${(dragFlip.direction === 'next' ? -180 : 180) * dragFlip.progress}deg) translateZ(${52 * dragWave}px) scale(${1 + 0.025 * dragWave}) skewY(${(dragFlip.direction === 'next' ? -1 : 1) * dragWave}deg)`,
    animation: 'none',
    transition: dragFlip.settling ? 'transform .28s cubic-bezier(.22,.78,.2,1), box-shadow .28s ease' : 'none',
    boxShadow: `${(dragFlip.direction === 'next' ? -18 : 18) * dragWave}px ${10 + 26 * dragWave}px ${20 + 48 * dragWave}px rgba(0,0,0,${0.14 + 0.34 * dragWave})`
  } : undefined;

  const totalSpreads = spreads.length;
  const leftStackCount = Math.min(8, spreadIndex + 1);
  const rightStackCount = Math.min(8, totalSpreads - spreadIndex);

  return (
    <main className={`preview-page photobook-mode ${isFullscreen ? 'is-fullscreen' : ''}`}>
      <audio ref={audioRef} loop />
      <header className="preview-header">
        <div>
          <button className="preview-back-btn" onClick={onBack}>
            <ArrowLeft size={18} />
            <span>{publicMode ? 'Back to Flipora' : 'Back to Dashboard'}</span>
          </button>
          <div className="preview-album-title">
            <small>{publicMode ? 'REAL 3D DIGITAL PHOTOBOOK' : 'REAL 3D PHOTOBOOK PREVIEW'}</small>
            <b>{album.title}</b>
          </div>
          <span className="photobook-size-tag">📐 {album.sizeName || '12 × 36 inch'}</span>
        </div>
        <div>
          <button
            type="button"
            className="photobook-sound-toggle"
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? 'Mute page flip sound' : 'Enable realistic page flip sound'}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
          {track && (
            <button
              className={`music-control ${playing ? 'playing' : ''}`}
              onClick={toggleMusic}
              title={playing ? `Pause background music (${track.name})` : `Play background music (${track.name})`}
            >
              {playing ? <Pause size={16} /> : <Play size={16} />}
              <span className="music-control-name">{track.name}</span>
              {playing && (
                <span className="music-waves" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              )}
            </button>
          )}
          {!publicMode && (
            <button className="secondary" onClick={() => window.print()}>
              <FileText size={15} /> Print / Save PDF
            </button>
          )}
          {!publicMode && (
            <button className="primary" onClick={onPublish}>
              <Share2 size={15} /> Publish & Copy Link
            </button>
          )}
        </div>
      </header>

      {/* 2-Page Real 3D Photobook Stage */}
      <section className="photobook-stage">
        <button
          className="viewer-arrow arrow-left"
          disabled={spreadIndex === 0 || flipActive}
          onClick={goToPrevSpread}
          title="Previous Spread (←)"
          aria-label="Previous Spread"
        >
          <ChevronLeft size={24} />
        </button>

        <div
          className="photobook-wrapper"
        >
          {/* Spread Top Header Meta */}
          <div className="photobook-spread-meta">
            <div className="meta-left">
              <span className="spread-badge">
                SPREAD {spreadIndex + 1} OF {totalSpreads}
              </span>
              <span className="spread-pages-label">
                Pages {currentSpread?.leftNum} {currentSpread?.rightNum ? `& ${currentSpread.rightNum}` : ''} of {album.pages.length}
              </span>
            </div>
            {isAutoPlay && (
              <span className="real3d-autoplay-pill">
                <span className="autoplay-pulse" /> Auto-playing
              </span>
            )}
          </div>

          {/* Hardcover Bound Casing with 2 Facing Pages with Zoom transform */}
          <div
            className={`photobook-casing ${isFlipping ? `is-flipping flip-${activeFlipState?.direction}` : ''} ${dragFlip ? `is-dragging drag-${dragFlip.direction}` : ''}`}
            style={{
              '--leaf-ratio': leafRatio,
              '--spread-ratio': spreadRatio,
              '--drag-shadow': dragWave,
              transform: zoomLevel !== 1 ? `scale(${zoomLevel})` : undefined,
              transformOrigin: 'center center',
              transition: isFlipping ? 'none' : 'transform 0.22s ease'
            }}
            onClick={onBookClick}
            onPointerDown={startPageDrag}
            onPointerMove={movePageDrag}
            onPointerUp={finishPageDrag}
            onPointerCancel={cancelPageDrag}
          >
            {/* Paper stack depth on left edge */}
            <div
              className="photobook-stack stack-left"
              style={{ width: `${Math.max(4, leftStackCount * 2.5)}px` }}
              aria-hidden="true"
            />

            {/* Left Page Side */}
            <div className="photobook-half half-left" title="Click to flip back">
              <div className="photobook-leaf leaf-left">
                {renderPhotobookLeafContent(
                  (flipActive && activeFlipState?.direction === 'prev') ? toSpreadObj?.leftPage : fromSpreadObj?.leftPage,
                  (flipActive && activeFlipState?.direction === 'prev') ? toSpreadObj?.leftNum : fromSpreadObj?.leftNum,
                  photosById,
                  album,
                  'left',
                  isWatermark
                )}
                <div className="gutter-fold-shadow fold-left" aria-hidden="true" />
                <div className="leaf-footer footer-left">
                  <span>Page {(flipActive && activeFlipState?.direction === 'prev') ? toSpreadObj?.leftNum : fromSpreadObj?.leftNum}</span>
                </div>
                {spreadIndex > 0 && !flipActive && (
                  <div className="page-curl-corner corner-left" title="Click to flip back">
                    <span className="curl-icon">‹</span>
                  </div>
                )}
              </div>
            </div>

            {/* Central Book Spine & Binding Crease */}
            <div className="photobook-spine" aria-hidden="true">
              <div className="spine-stitch" />
              <div className="spine-crease" />
            </div>

            {/* Right Page Side */}
            <div className="photobook-half half-right" title="Click to flip forward">
              <div className="photobook-leaf leaf-right">
                {renderPhotobookLeafContent(
                  (flipActive && activeFlipState?.direction === 'next') ? toSpreadObj?.rightPage : fromSpreadObj?.rightPage,
                  (flipActive && activeFlipState?.direction === 'next') ? toSpreadObj?.rightNum : fromSpreadObj?.rightNum,
                  photosById,
                  album,
                  'right',
                  isWatermark
                )}
                <div className="gutter-fold-shadow fold-right" aria-hidden="true" />
                {((flipActive && activeFlipState?.direction === 'next') ? toSpreadObj?.rightNum : fromSpreadObj?.rightNum) && (
                  <div className="leaf-footer footer-right">
                    <span>Page {(flipActive && activeFlipState?.direction === 'next') ? toSpreadObj?.rightNum : fromSpreadObj?.rightNum}</span>
                  </div>
                )}
                {spreadIndex < totalSpreads - 1 && !flipActive && (
                  <div className="page-curl-corner corner-right" title="Click to flip forward">
                    <span className="curl-icon">›</span>
                  </div>
                )}
              </div>
            </div>

            {/* Paper stack depth on right edge */}
            <div
              className="photobook-stack stack-right"
              style={{ width: `${Math.max(4, rightStackCount * 2.5)}px` }}
              aria-hidden="true"
            />

            {/* 3D Dynamic Turning Leaf (Flips like physical Real3D book) */}
            {flipActive && activeFlipState && (
              <div
                className={`photobook-turning-leaf turning-${activeFlipState.direction} ${dragFlip ? 'is-dragging' : ''}`}
                style={dragTurningStyle}
              >
                {/* Front Face */}
                <div className="turning-face face-front">
                  {activeFlipState.direction === 'next' ? (
                    renderPhotobookLeafContent(fromSpreadObj?.rightPage, fromSpreadObj?.rightNum, photosById, album, 'right', isWatermark)
                  ) : (
                    renderPhotobookLeafContent(fromSpreadObj?.leftPage, fromSpreadObj?.leftNum, photosById, album, 'left', isWatermark)
                  )}
                  <div className="turning-dynamic-shadow" style={dragFlip ? { opacity: Math.min(.82, .16 + dragWave * .72) } : undefined} />
                </div>

                {/* Back Face */}
                <div className="turning-face face-back">
                  {activeFlipState.direction === 'next' ? (
                    renderPhotobookLeafContent(toSpreadObj?.leftPage, toSpreadObj?.leftNum, photosById, album, 'left', isWatermark)
                  ) : (
                    renderPhotobookLeafContent(toSpreadObj?.rightPage, toSpreadObj?.rightNum, photosById, album, 'right', isWatermark)
                  )}
                  <div className="turning-dynamic-highlight" style={dragFlip ? { opacity: Math.min(.78, .12 + dragWave * .66) } : undefined} />
                </div>
              </div>
            )}
          </div>
        </div>

        <button
          className="viewer-arrow arrow-right"
          disabled={spreadIndex >= totalSpreads - 1 || flipActive}
          onClick={goToNextSpread}
          title="Next Spread (→)"
          aria-label="Next Spread"
        >
          <ChevronRight size={24} />
        </button>
      </section>

      {/* Real 3D FlipBook Floating Toolbar Dock */}
      <div className="real3d-dock">
        {/* Navigation buttons */}
        <div className="real3d-group">
          <button
            type="button"
            className="real3d-btn"
            disabled={spreadIndex === 0 || flipActive}
            onClick={() => goToSpread(0)}
            title="First Spread (Home)"
            aria-label="First Spread"
          >
            <SkipBack size={16} />
          </button>
          <button
            type="button"
            className="real3d-btn"
            disabled={spreadIndex === 0 || flipActive}
            onClick={goToPrevSpread}
            title="Previous Spread (Left Arrow)"
            aria-label="Previous Spread"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="real3d-counter">
            <span>Spread</span>
            <input
              type="number"
              min={1}
              max={totalSpreads}
              value={spreadIndex + 1}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (!isNaN(val) && val >= 1 && val <= totalSpreads) {
                  goToSpread(val - 1);
                }
              }}
              title="Jump to Spread Number"
            />
            <span>/ {totalSpreads}</span>
          </div>
          <button
            type="button"
            className="real3d-btn"
            disabled={spreadIndex >= totalSpreads - 1 || flipActive}
            onClick={goToNextSpread}
            title="Next Spread (Right Arrow)"
            aria-label="Next Spread"
          >
            <ChevronRight size={18} />
          </button>
          <button
            type="button"
            className="real3d-btn"
            disabled={spreadIndex >= totalSpreads - 1 || flipActive}
            onClick={() => goToSpread(totalSpreads - 1)}
            title="Last Spread (End)"
            aria-label="Last Spread"
          >
            <SkipForward size={16} />
          </button>
        </div>

        <div className="real3d-divider" />

        {/* Feature toggles: Slideshow & Thumbnails */}
        <div className="real3d-group">
          <button
            type="button"
            className={`real3d-btn ${isAutoPlay ? 'active' : ''}`}
            onClick={() => setIsAutoPlay((v) => !v)}
            title={isAutoPlay ? 'Pause Autoplay' : 'Start Autoplay Slideshow'}
          >
            {isAutoPlay ? <Pause size={16} /> : <Play size={16} />}
            <span className="real3d-btn-label">{isAutoPlay ? 'Playing' : 'Autoplay'}</span>
          </button>
          <button
            type="button"
            className={`real3d-btn ${showThumbnails ? 'active' : ''}`}
            onClick={() => setShowThumbnails((v) => !v)}
            title="Toggle Thumbnails Strip"
          >
            <LayoutGrid size={16} />
            <span className="real3d-btn-label">Thumbnails</span>
          </button>
        </div>

        <div className="real3d-divider" />

        {/* Zoom, Audio & Fullscreen */}
        <div className="real3d-group">
          <button
            type="button"
            className="real3d-btn"
            onClick={zoomOut}
            disabled={zoomLevel <= 0.75}
            title="Zoom Out (-)"
          >
            <ZoomOut size={16} />
          </button>
          <button
            type="button"
            className="real3d-btn real3d-zoom-badge"
            onClick={resetZoom}
            title={`Reset Zoom (${Math.round(zoomLevel * 100)}%)`}
          >
            {Math.round(zoomLevel * 100)}%
          </button>
          <button
            type="button"
            className="real3d-btn"
            onClick={zoomIn}
            disabled={zoomLevel >= 2}
            title="Zoom In (+)"
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            className={`real3d-btn ${soundEnabled ? 'active' : ''}`}
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? 'Mute Flip Audio' : 'Unmute Flip Audio'}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button
            type="button"
            className="real3d-btn"
            onClick={toggleFullscreen}
            title="Toggle Fullscreen (F)"
          >
            <Maximize2 size={16} />
          </button>
        </div>
      </div>

      {/* Real 3D Thumbnails Drawer */}
      {showThumbnails && (
        <aside className="real3d-thumbnails-tray" aria-label="Spread Thumbnails">
          <div className="real3d-thumbnails-header">
            <span>Spread Thumbnails ({totalSpreads} Spreads)</span>
            <button
              type="button"
              className="real3d-thumbnails-close"
              onClick={() => setShowThumbnails(false)}
              title="Close Thumbnails"
            >
              <X size={16} />
            </button>
          </div>
          <div className="real3d-thumbnails-scroll">
            {spreads.map((s, idx) => (
              <button
                type="button"
                key={idx}
                className={`real3d-thumb-card ${idx === spreadIndex ? 'active' : ''}`}
                onClick={() => goToSpread(idx)}
                title={`Go to Spread ${idx + 1}`}
              >
                <div className="real3d-thumb-preview">
                  <div className="thumb-mini-leaf">
                    {s.leftPage?.slots?.[0] && photosById[s.leftPage.slots[0]] ? (
                      <img src={photosById[s.leftPage.slots[0]].src} alt="" />
                    ) : (
                      <div className="thumb-mini-placeholder">P.{s.leftNum}</div>
                    )}
                  </div>
                  <div className="thumb-mini-leaf">
                    {s.rightPage?.slots?.[0] && photosById[s.rightPage.slots[0]] ? (
                      <img src={photosById[s.rightPage.slots[0]].src} alt="" />
                    ) : (
                      <div className="thumb-mini-placeholder">{s.rightNum ? `P.${s.rightNum}` : 'End'}</div>
                    )}
                  </div>
                </div>
                <div className="real3d-thumb-meta">
                  <b>Spread {idx + 1}</b>
                  <small>Pages {s.leftNum}{s.rightNum ? `-${s.rightNum}` : ''}</small>
                </div>
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Spread dots navigation (subtle indicator) */}
      <div className="photobook-spread-dots">
        {spreads.map((s, idx) => (
          <button
            key={idx}
            type="button"
            className={idx === spreadIndex ? 'active' : ''}
            onClick={() => goToSpread(idx)}
            title={`Go to Spread ${idx + 1} (Pages ${s.leftNum}${s.rightNum ? `-${s.rightNum}` : ''})`}
          >
            <span>{idx + 1}</span>
          </button>
        ))}
      </div>


      {/* Browser PDF page size follows the selected physical album size. */}
      <style>{`@media print { @page { size: ${printSpreadWidthIn}in ${printSpreadHeightIn}in; margin: 0; } }`}</style>

      {/* Hidden Print Section for PDF Export
          IMPORTANT: one PDF page = one landscape photobook spread, matching Preview. */}
      <section className="print-album" aria-hidden="true">
        {spreads.map((spread, i) => (
          <div className="print-spread-sheet" key={`print-spread-${i}`}>
            <div className="print-spread-book" style={{ '--leaf-ratio': leafRatio, '--spread-ratio': spreadRatio }}>
              <div className="print-spread-page print-spread-left">
                {renderPhotobookLeafContent(
                  spread.leftPage,
                  spread.leftNum,
                  photosById,
                  album,
                  'left',
                  isWatermark
                )}
              </div>

              <div className="print-spread-spine" aria-hidden="true" />

              <div className="print-spread-page print-spread-right">
                {renderPhotobookLeafContent(
                  spread.rightPage,
                  spread.rightNum,
                  photosById,
                  album,
                  'right',
                  isWatermark
                )}
              </div>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}

function PublicShareView({ slug, currentUser, onExit }) {
  const [album, setAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pwInput, setPwInput] = useState('');
  const [pwError, setPwError] = useState('');
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // 1. Check local IndexedDB first so creator's device opens instantaneously (0ms) even if API is offline
      let found = await dbGet(`${PUBLIC_PREFIX}${slug}`).catch(() => null);
      if (!found && currentUser?.id) {
        const userAlbums = await dbGet(`${USER_ALBUMS_PREFIX}${currentUser.id}`).catch(() => []);
        if (Array.isArray(userAlbums)) {
          found = userAlbums.find((a) => a?.shareSlug === slug) || null;
        }
      }
      // 2. Fallback to backend API for cross-device / client browsers
      if (!found && isBackendConfigured) {
        try { found = await loadPublicAlbumBackend(slug); }
        catch (err) { console.error('Public album backend lookup failed:', err); }
      }
      if (!cancelled) setAlbum(found ? normalizeAlbum(found) : null);
    })().finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug, currentUser?.id]);

  if (loading) return <div className="loading">Opening shared album…</div>;
  if (!album) return <main className="share-not-found"><BookOpen size={52} /><h1>Album not found</h1><p>This share link is either invalid/unpublished, or the album is only stored in the creator’s browser (cloud database is required for sharing across different phones &amp; browsers).</p><button className="primary" onClick={onExit}>Back to Flipora</button></main>;

  if (album.clientPassword && !unlocked) {
    return (
      <main className="efs-pw-gate">
        <form className="efs-pw-card" autoComplete="off" onSubmit={(e) => {
          e.preventDefault();
          if (pwInput.trim() === album.clientPassword) { setUnlocked(true); setPwError(''); }
          else setPwError('Incorrect code. Please try again.');
        }}>
          <div className="efs-pw-ico"><Lock size={24} /></div>
          <h1>{album.title || 'Private Album'}</h1>
          <p>Enter the access code shared by your studio to unlock this 3D album.</p>
          <input
            type="text"
            name="album-unlock-code"
            autoComplete="one-time-code"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore="true"
            data-form-type="other"
            value={pwInput}
            onChange={(e) => { setPwInput(e.target.value); setPwError(''); }}
            placeholder="Enter access code"
            autoFocus
          />
          {pwError && <small className="efs-pw-err">{pwError}</small>}
          <button type="submit" className="efs-btn-purple lg" style={{ width: '100%' }}>Unlock 3D Album</button>
          <button type="button" className="efs-pw-back" onClick={onExit}>Back to Flipora</button>
        </form>
      </main>
    );
  }

  return <StudioLivePreviewModal album={album} presetTracks={getPresetAudioTracks()} onClose={onExit} />;
}

function PublicStudioView({ handle, currentUser, onExit }) {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studioName, setStudioName] = useState(handle);
  const [activeAlbum, setActiveAlbum] = useState(null);
  const [pwInput, setPwInput] = useState('');
  const [pwError, setPwError] = useState('');
  const [unlockedId, setUnlockedId] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const targetHandle = String(handle || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const slugify = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14);
      const users = readUsers();
      const matchedUser =
        users.find((u) => slugify(u?.name) === targetHandle) ||
        (currentUser && slugify(currentUser.name) === targetHandle ? currentUser : null);

      let list = [];
      if (matchedUser) {
        if (!cancelled) setStudioName(matchedUser.name || handle);
        const saved = await dbGet(`${USER_ALBUMS_PREFIX}${matchedUser.id}`).catch(() => []);
        if (Array.isArray(saved)) {
          list = saved.map(normalizeAlbum).filter((a) => a.shareSlug || a.isPublicFeatured);
        }
      }
      if (!cancelled) {
        setAlbums(list);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [handle, currentUser]);

  if (loading) return <div className="loading">Opening studio showcase…</div>;

  if (activeAlbum) {
    if (activeAlbum.clientPassword && unlockedId !== activeAlbum.id) {
      return (
        <main className="efs-pw-gate">
          <form className="efs-pw-card" autoComplete="off" onSubmit={(e) => {
            e.preventDefault();
            if (pwInput.trim() === activeAlbum.clientPassword) { setUnlockedId(activeAlbum.id); setPwError(''); }
            else setPwError('Incorrect code. Please try again.');
          }}>
            <div className="efs-pw-ico"><Lock size={24} /></div>
            <h1>{activeAlbum.title || 'Private Album'}</h1>
            <p>Enter the access code shared by this studio to unlock this 3D album.</p>
            <input
              type="text"
              name="studio-album-unlock-code"
              autoComplete="one-time-code"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              data-form-type="other"
              value={pwInput}
              onChange={(e) => { setPwInput(e.target.value); setPwError(''); }}
              placeholder="Enter access code"
              autoFocus
            />
            {pwError && <small className="efs-pw-err">{pwError}</small>}
            <button type="submit" className="efs-btn-purple lg" style={{ width: '100%' }}>Unlock 3D Album</button>
            <button type="button" className="efs-pw-back" onClick={() => { setActiveAlbum(null); setPwInput(''); setPwError(''); }}>Back to Studio</button>
          </form>
        </main>
      );
    }
    return <StudioLivePreviewModal album={activeAlbum} presetTracks={getPresetAudioTracks()} onClose={() => { setActiveAlbum(null); setPwInput(''); setPwError(''); }} />;
  }

  return (
    <div className="efs-shell" style={{ minHeight: '100vh' }}>
      <header className="efs-topbar">
        <div className="efs-top-left">
          <button type="button" className="efs-brand" onClick={onExit} aria-label="Flipora Home">
            <img src="/assets/brand/flipora-logo.png" alt="Flipora" className="efs-brand-logo" />
          </button>
        </div>
        <div className="efs-top-right">
          <button type="button" className="efs-btn-outline" onClick={onExit}>
            <ArrowLeft size={14} /> Home
          </button>
        </div>
      </header>

      <main className="efs-main" style={{ maxWidth: 1120, margin: '0 auto' }}>
        <div className="efs-welcome-row" style={{ marginBottom: 26 }}>
          <small style={{ color: '#e2b86d', fontWeight: 800, letterSpacing: '0.16em', fontSize: 11 }}>STUDIO SHOWCASE · /studio/{handle}</small>
          <h1 style={{ marginTop: 6 }}>{studioName}</h1>
          <p style={{ color: '#9aa4b6', margin: '6px 0 0', fontSize: 15 }}>
            Browse live 3D digital photo albums. Click any cover to flip through with music.
          </p>
        </div>

        {albums.length === 0 ? (
          <section className="efs-empty-hero">
            <div className="efs-empty-orb"><BookOpen size={24} /></div>
            <h3>No public albums found on this device yet</h3>
            <p>
              To show <b>/studio/{handle}</b> live on every phone &amp; visitor browser, make sure your albums are published with a Live Link (and Vercel backend database is connected for cross-device sharing).
            </p>
            <div className="efs-empty-actions">
              <button type="button" className="efs-btn-purple lg" onClick={onExit}>Back to Flipora Home</button>
            </div>
          </section>
        ) : (
          <section className="efs-album-grid">
            {albums.map((a) => {
              const coverSrc = a.cover || a.photos?.[0]?.src || '';
              return (
                <article key={a.id} className="efs-album-card" onClick={() => setActiveAlbum(a)} style={{ cursor: 'pointer' }}>
                  <div className="efs-ac-media">
                    {coverSrc && (
                      <img
                        src={coverSrc}
                        alt={a.title}
                        className="efs-ac-fg"
                        onLoad={(e) => {
                          const img = e.currentTarget;
                          if (img.naturalWidth && img.naturalHeight && img.parentElement) {
                            img.parentElement.style.aspectRatio = Math.max(0.66, Math.min(1.85, img.naturalWidth / img.naturalHeight)).toFixed(3);
                          }
                        }}
                      />
                    )}
                    <div className="efs-ac-badges">
                      <span className="efs-ac-size">{a.sizeStyle || '12×36'}</span>
                      <span className="efs-ac-status live">{a.clientPassword ? '🔒 PRIVATE' : '● LIVE'}</span>
                    </div>
                  </div>
                  <div className="efs-ac-body">
                    <div className="efs-ac-head">
                      <div>
                        <small style={{ color: '#e2b86d' }}>{a.eventType || 'ALBUM'}</small>
                        <h3>{a.title || 'Untitled Album'}</h3>
                      </div>
                    </div>
                    <div className="efs-ac-actions">
                      <button type="button" className="primary"><Eye size={13} /> Open 3D Album</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}


function PlanModal({ current, usedPages, onClose, onSelect }) {
  return (
    <div className="flipora-modal-backdrop" onClick={onClose}>
      <div className="flipora-plan-modal-container" onClick={(e) => e.stopPropagation()}>
        <ChoosePlanContent
          current={current}
          usedPages={usedPages}
          onClose={onClose}
          onSelect={onSelect}
          isModal={true}
        />
      </div>
    </div>
  );
}


function Modal({ title, onClose, children, wide = false }) { return <div className="modal-backdrop" onMouseDown={onClose}><section className={`modal ${wide ? 'wide' : ''}`} onMouseDown={(e) => e.stopPropagation()}><div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose}><X /></button></div>{children}</section></div>; }

createRoot(document.getElementById('root')).render(<App />);
