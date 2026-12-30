import { getDb } from '../server/db.js';
import { getSession, requireSession } from '../server/auth.js';
import { json, methodNotAllowed, readJson } from '../server/http.js';
import { errorResponse } from '../server/errors.js';

function decodeDataUrl(dataUrl) {
  const s = String(dataUrl || '');
  const match = s.match(/^data:([^;,]+)?(?:;base64)?,(.*)$/s);
  if (!match) return null;
  const contentType = match[1] || 'application/octet-stream';
  const buf = Buffer.from(match[2], 'base64');
  return { contentType, buf };
}

async function handler(request) {
  if (!['GET', 'POST', 'DELETE'].includes(request.method)) {
    return methodNotAllowed(['GET', 'POST', 'DELETE']);
  }

  try {
    const url = new URL(request.url);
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

      return new Response(decoded.buf, {
        status: 200,
        headers: {
          'Content-Type': row.content_type || decoded.contentType,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': isPublic ? 'public, max-age=31536000, immutable' : 'private, max-age=3600',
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

    // POST: Idempotent upsert (album_id, media_id) — impossible to create duplicate blobs!
    const body = await readJson(request);
    const albumId = String(body?.albumId || '').trim();
    const mediaId = String(body?.mediaId || '').trim();
    const dataUrl = String(body?.dataUrl || '');
    if (!albumId || !mediaId || !dataUrl.startsWith('data:')) {
      throw Object.assign(new Error('Invalid media payload.'), { status: 400 });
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

    const mediaUrl = `/api/media-db?albumId=${encodeURIComponent(albumId)}&id=${encodeURIComponent(mediaId)}`;
    return json({ ok: true, url: mediaUrl, storagePath: `db:${albumId}:${mediaId}` });
  } catch (error) {
    return errorResponse(error);
  }
}

export const GET = handler;
export const POST = handler;
export const DELETE = handler;
