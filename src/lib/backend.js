import { upload } from '@vercel/blob/client';

export const isBackendConfigured = String(import.meta.env.VITE_LOCAL_ONLY || '').toLowerCase() !== 'true';

async function api(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeout || 15000);
  try {
    const response = await fetch(path, {
      credentials: 'same-origin',
      signal: options.signal || controller.signal,
      ...options,
      headers: {
        ...(options.body ? { 'content-type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
    clearTimeout(timeoutId);
    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await response.json().catch(() => ({})) : {};
    if (!response.ok) throw new Error(payload?.error || `Request failed (${response.status}).`);
    return payload;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

function cleanFileName(name = 'file') {
  return name
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(-100) || 'file';
}

export async function getCurrentBackendUser() {
  const data = await api('/api/auth-session');
  return data.user || null;
}

export async function signInBackend(email, password) {
  const data = await api('/api/auth-login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return data.user;
}

export async function signUpBackend({ name, email, password, plan = 'free' }) {
  return api('/api/auth-register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, plan }),
  });
}

export async function signOutBackend() {
  await api('/api/auth-logout', { method: 'POST', body: JSON.stringify({}) });
}

export async function sendPasswordResetBackend(email) {
  return api('/api/auth-reset-request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function updatePasswordBackend(password, token) {
  return api('/api/auth-reset-complete', {
    method: 'POST',
    body: JSON.stringify({ password, token }),
  });
}

export async function updatePlanBackend(_userId, plan) {
  const planAliases = { trial: 'free', single: 'starter', quarterly: 'plus', yearly: 'unlimited' };
  const data = await api('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({ plan: planAliases[plan] || plan }),
  });
  return data.user;
}

export async function updateProfileBackend(patch = {}) {
  const data = await api('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return data.user;
}

export async function loadAlbumsBackend() {
  const data = await api('/api/albums');
  return data.albums || [];
}

export async function saveAlbumBackend(_userId, album) {
  await api('/api/albums', {
    method: 'POST',
    body: JSON.stringify({ album }),
  });
}

async function uploadDataUrlToDb(albumId, mediaId, dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
    return { src: dataUrl, storagePath: '' };
  }
  // Safety cap: ~20 MB raw (~27M base64 chars)
  if (dataUrl.length > 28_000_000) {
    throw new Error('This file is larger than 20 MB. Please use a smaller audio/image file.');
  }
  // Chunk large files (> 2.5 MB base64) to stay well under Vercel's 4.5 MB request body limit
  const CHUNK_SIZE = 2_500_000;
  if (dataUrl.length <= CHUNK_SIZE) {
    const data = await api('/api/media', {
      method: 'POST',
      body: JSON.stringify({ albumId, mediaId, chunkIndex: 0, dataUrl }),
      timeout: 30000,
    });
    return { src: data.url, storagePath: data.storagePath };
  }

  let lastData = null;
  const totalChunks = Math.ceil(dataUrl.length / CHUNK_SIZE);
  for (let i = 0; i < totalChunks; i += 1) {
    const chunk = dataUrl.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    lastData = await api('/api/media', {
      method: 'POST',
      body: JSON.stringify({ albumId, mediaId, chunkIndex: i, chunk }),
      timeout: 30000,
    });
  }
  return { src: lastData.url, storagePath: lastData.storagePath };
}

async function hydrateAlbumMediaToDb(album, onProgress) {
  if (!album?.id) return album;
  const tasks = [];
  const srcToUrl = new Map();

  const photoItems = (album.photos || []).map((p, i) => ({ idx: i, p }));
  const dataPhotos = photoItems.filter(({ p }) => p?.src && p.src.startsWith('data:'));
  const uniqueCover = album.cover && album.cover.startsWith('data:') && !dataPhotos.some(({ p }) => p.src === album.cover);
  const uniqueBack = album.backCover && album.backCover.startsWith('data:') && album.backCover !== album.cover && !dataPhotos.some(({ p }) => p.src === album.backCover);
  const dataMusic = (album.musicLibrary || []).map((m, i) => ({ idx: i, m })).filter(({ m }) => m?.src && m.src.startsWith('data:'));

  const total = dataPhotos.length + (uniqueCover ? 1 : 0) + (uniqueBack ? 1 : 0) + dataMusic.length;
  let done = 0;
  const tick = (label) => {
    done += 1;
    onProgress?.(done, total, label);
  };
  if (total > 0) onProgress?.(0, total, 'Starting upload');

  const photos = [...(album.photos || [])];
  dataPhotos.forEach(({ idx, p }) => {
    tasks.push(async () => {
      const mediaId = cleanFileName(p.id || `photo-${idx + 1}`);
      const up = await uploadDataUrlToDb(album.id, mediaId, p.src);
      srcToUrl.set(p.src, up.src);
      photos[idx] = { ...p, src: up.src, storagePath: up.storagePath };
      tick('Uploading photos');
    });
  });

  let cover = album.cover || '';
  if (uniqueCover) {
    tasks.push(async () => {
      const up = await uploadDataUrlToDb(album.id, 'front-cover', cover);
      srcToUrl.set(cover, up.src);
      cover = up.src;
      tick('Uploading front cover');
    });
  }

  let backCover = album.backCover || '';
  if (uniqueBack) {
    tasks.push(async () => {
      const up = await uploadDataUrlToDb(album.id, 'back-cover', backCover);
      srcToUrl.set(backCover, up.src);
      backCover = up.src;
      tick('Uploading back cover');
    });
  }

  const musicLibrary = [...(album.musicLibrary || [])];
  dataMusic.forEach(({ idx, m }) => {
    tasks.push(async () => {
      const mediaId = cleanFileName(m.id || `track-${idx + 1}`);
      const up = await uploadDataUrlToDb(album.id, mediaId, m.src);
      musicLibrary[idx] = { ...m, src: up.src, storagePath: up.storagePath };
      tick('Uploading music');
    });
  });

  // Upload up to 4 items in parallel (idempotent upsert, ZERO duplicates!)
  const CONCURRENCY = 4;
  let cursor = 0;
  const workers = Array.from({ length: Math.min(CONCURRENCY, tasks.length) }, async () => {
    while (cursor < tasks.length) {
      const myIdx = cursor;
      cursor += 1;
      await tasks[myIdx]();
    }
  });
  await Promise.all(workers);

  if (cover.startsWith('data:') && srcToUrl.has(cover)) cover = srcToUrl.get(cover);
  if (backCover.startsWith('data:') && srcToUrl.has(backCover)) backCover = srcToUrl.get(backCover);

  return { ...album, cover, backCover, photos, musicLibrary };
}

export async function saveAlbumsBackend(_userId, albums) {
  if (!albums?.length) return;
  // NEVER upload raw multi-MB base64 blobs inside background autosave (prevents duplicate storage bloat!).
  // Only save lightweight albums that are already hydrated (no giant base64 strings).
  const lightweight = albums.filter((a) => {
    const hasBigPhoto = (a?.photos || []).some((p) => typeof p?.src === 'string' && p.src.startsWith('data:'));
    const hasBigCover = typeof a?.cover === 'string' && a.cover.startsWith('data:');
    const hasBigBack = typeof a?.backCover === 'string' && a.backCover.startsWith('data:');
    const hasBigMusic = (a?.musicLibrary || []).some((m) => typeof m?.src === 'string' && m.src.startsWith('data:'));
    return !hasBigPhoto && !hasBigCover && !hasBigBack && !hasBigMusic;
  });
  if (!lightweight.length) return;
  await api('/api/albums', {
    method: 'POST',
    body: JSON.stringify({ albums: lightweight }),
  });
}

export async function deleteAlbumBackend(_userId, albumId) {
  await api(`/api/albums?id=${encodeURIComponent(albumId)}`, { method: 'DELETE' });
}

export async function publishAlbumBackend(_userId, album, onProgress) {
  const prepared = await hydrateAlbumMediaToDb(album, onProgress);
  onProgress?.(1, 1, 'Publishing live link');
  await api('/api/publish', {
    method: 'POST',
    body: JSON.stringify({ album: prepared }),
    timeout: 30000,
  });
  return prepared;
}

export async function loadPublicAlbumBackend(slug) {
  const data = await api(`/api/public-album?slug=${encodeURIComponent(slug)}`);
  return data.album || null;
}

export async function uploadAlbumMediaBackend({ userId, albumId, file, kind = 'photos' }) {
  const safeName = cleanFileName(file?.name || (kind === 'audio' ? 'audio' : 'photo'));
  const pathname = `users/${userId}/albums/${albumId}/${kind}/${Date.now()}-${safeName}`;
  const blob = await upload(pathname, file, {
    access: 'private',
    handleUploadUrl: '/api/upload',
    clientPayload: JSON.stringify({ albumId, kind }),
    multipart: Number(file?.size || 0) > 4 * 1024 * 1024,
  });
  return {
    path: blob.pathname,
    blobUrl: blob.url,
    publicUrl: `/api/media?path=${encodeURIComponent(blob.pathname)}`,
  };
}

export async function removeAlbumMediaBackend(path) {
  if (!path) return;
  await api(`/api/media?path=${encodeURIComponent(path)}`, { method: 'DELETE' });
}
