import { del, get } from '@vercel/blob';
import { getDb } from '../server/db.js';
import { getSession, requireSession } from '../server/auth.js';
import { json, methodNotAllowed, readJson } from '../server/http.js';
import { errorResponse } from '../server/errors.js';

function parsePath(pathname) {
  const parts = String(pathname || '').split('/');
  if (parts.length < 6 || parts[0] !== 'users' || parts[2] !== 'albums') return null;
  return { userId: parts[1], albumId: parts[3] };
}

function decodeDataUrl(dataUrl) {
  const s = String(dataUrl || '');
  const match = s.match(/^data:([^;,]+)?(?:;base64)?,(.*)$/s);
  if (!match) return null;
  const contentType = match[1] || 'application/octet-stream';
  const buf = Buffer.from(match[2], 'base64');
  return { contentType, buf };
}

async function handleDbMedia(request, url) {
  const sql = getDb();

  if (request.method === 'GET') {
    const albumId = url.searchParams.get('albumId');
    const mediaId = url.searchParams.get('id');
    if (!albumId || !mediaId) {
      throw Object.assign(new Error('Missing albumId or id.'), { status: 400 });
    }
    const rows = await sql(
      `SELECT m.user_id, m.content_type, m.data_url, a.share_enabled, a.status
       FROM album_media m
       LEFT JOIN albums a ON a.id = m.album_id
       WHERE m.album_id = $1 AND m.media_id = $2
       LIMIT 1`,
      [albumId, mediaId]
    );
    const row = rows[0];
    if (!row) return new Response('Not found', { status: 404 });

    const isPublic = Boolean(row.share_enabled && row.status === 'completed');
    if (!isPublic) {
      const session = await getSession(request);
      if (!session || session.id !== row.user_id) {
        throw Object.assign(new Error('Media access denied.'), { status: 403 });
      }
    }

    const decoded = decodeDataUrl(row.data_url);
    if (!decoded) return new Response('Invalid media', { status: 500 });

    const mime = row.content_type || decoded.contentType;
    const totalLen = decoded.buf.length;
    const cacheCtrl = isPublic ? 'public, max-age=31536000, immutable' : 'private, max-age=3600';
    const rangeHeader = request.headers.get('range');

    // Support Range requests (206 Partial Content) for smooth MP3/audio streaming on mobile & desktop
    // and automatically cap chunks under Vercel's 4.5 MB response limit for large audio files.
    const MAX_CHUNK = 3_500_000;
    if (rangeHeader || totalLen > MAX_CHUNK) {
      let start = 0;
      let end = Math.min(totalLen - 1, MAX_CHUNK - 1);
      if (rangeHeader) {
        const m = rangeHeader.match(/bytes=(\d*)-(\d*)/);
        if (m) {
          start = m[1] ? Number(m[1]) : 0;
          const reqEnd = m[2] ? Number(m[2]) : totalLen - 1;
          end = Math.min(totalLen - 1, reqEnd, start + MAX_CHUNK - 1);
        }
      }
      if (start >= totalLen || start > end) {
        return new Response(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${totalLen}` },
        });
      }
      const slice = decoded.buf.subarray(start, end + 1);
      return new Response(slice, {
        status: 206,
        headers: {
          'Content-Type': mime,
          'Content-Length': String(slice.length),
          'Content-Range': `bytes ${start}-${end}/${totalLen}`,
          'Accept-Ranges': 'bytes',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': cacheCtrl,
        },
      });
    }

    return new Response(decoded.buf, {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Content-Length': String(totalLen),
        'Accept-Ranges': 'bytes',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': cacheCtrl,
      },
    });
  }

  const session = await requireSession(request);

  if (request.method === 'DELETE') {
    const albumId = url.searchParams.get('albumId');
    if (!albumId) throw Object.assign(new Error('Missing albumId.'), { status: 400 });
    await sql('DELETE FROM album_media WHERE album_id = $1 AND user_id = $2', [albumId, session.id]);
    return json({ ok: true });
  }

  // POST: Idempotent upsert (album_id, media_id) with optional sequential chunking for large MP3s (> 3 MB)
  const body = await readJson(request);
  const albumId = String(body?.albumId || '').trim();
  const mediaId = String(body?.mediaId || '').trim();
  const chunkIndex = Number(body?.chunkIndex || 0);
  const dataUrl = String(body?.dataUrl ?? body?.chunk ?? '');
  if (!albumId || !mediaId || !dataUrl) {
    throw Object.assign(new Error('Invalid media payload.'), { status: 400 });
  }

  if (chunkIndex === 0) {
    if (!dataUrl.startsWith('data:')) {
      throw Object.assign(new Error('Invalid media data URL.'), { status: 400 });
    }
    const contentType = (dataUrl.match(/^data:([^;,]+)/) || [])[1] || 'application/octet-stream';
    await sql(
      `INSERT INTO album_media (album_id, media_id, user_id, content_type, data_url)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (album_id, media_id) DO UPDATE SET
         content_type = EXCLUDED.content_type,
         data_url = EXCLUDED.data_url
       WHERE album_media.user_id = EXCLUDED.user_id`,
      [albumId, mediaId, session.id, contentType, dataUrl]
    );
  } else {
    const updated = await sql(
      `UPDATE album_media
       SET data_url = data_url || $1
       WHERE album_id = $2 AND media_id = $3 AND user_id = $4
       RETURNING media_id`,
      [dataUrl, albumId, mediaId, session.id]
    );
    if (!updated.length) {
      throw Object.assign(new Error('Media chunk upload failed — initial chunk missing.'), { status: 400 });
    }
  }

  const mediaUrl = `/api/media?albumId=${encodeURIComponent(albumId)}&id=${encodeURIComponent(mediaId)}`;
  return json({ ok: true, url: mediaUrl, storagePath: `db:${albumId}:${mediaId}` });
}

async function handler(request) {
  if (!['GET', 'POST', 'DELETE'].includes(request.method)) return methodNotAllowed(['GET', 'POST', 'DELETE']);
  try {
    const url = new URL(request.url);
    if (request.method === 'POST' || url.searchParams.has('albumId')) {
      return await handleDbMedia(request, url);
    }

    const pathname = url.searchParams.get('path');
    const parsed = parsePath(pathname);
    if (!pathname || !parsed) throw Object.assign(new Error('Invalid media path.'), { status: 400 });

    if (request.method === 'DELETE') {
      const session = await requireSession(request);
      if (parsed.userId !== session.id) throw Object.assign(new Error('Media delete unauthorized hai.'), { status: 403 });
      await del(pathname);
      return json({ ok: true });
    }

    let allowed = false;
    const session = await getSession(request);
    if (session && parsed.userId === session.id) allowed = true;
    if (!allowed) {
      const sql = getDb();
      const rows = await sql(
        `SELECT 1 FROM albums
         WHERE id = $1 AND user_id = $2 AND share_enabled = TRUE AND status = 'completed'
         LIMIT 1`,
        [parsed.albumId, parsed.userId]
      );
      allowed = rows.length > 0;
    }
    if (!allowed) throw Object.assign(new Error('Media access denied.'), { status: 403 });

    const result = await get(pathname, {
      access: 'private',
      ifNoneMatch: request.headers.get('if-none-match') || undefined,
    });
    if (!result) return new Response('Not found', { status: 404 });
    if (result.statusCode === 304) {
      return new Response(null, {
        status: 304,
        headers: { ETag: result.blob.etag, 'Cache-Control': 'private, no-cache' },
      });
    }
    return new Response(result.stream, {
      status: 200,
      headers: {
        'Content-Type': result.blob.contentType || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        ETag: result.blob.etag,
        'Cache-Control': allowed && !session ? 'public, max-age=300' : 'private, no-cache',
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export const GET = handler;
export const POST = handler;
export const DELETE = handler;
