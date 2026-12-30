import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Dev-only LAN sync so localhost:5174 and http://<LAN-IP>:5174 share users, albums, music & live links
function fliporaLanSyncPlugin() {
  const storeDir = path.resolve(process.cwd(), '.flipora-local-store');
  const usersFile = path.join(storeDir, 'users.json');

  const ensureDir = () => {
    if (!fs.existsSync(storeDir)) fs.mkdirSync(storeDir, { recursive: true });
  };
  const keyToFile = (key) => {
    const hash = crypto.createHash('sha1').update(String(key)).digest('hex');
    return path.join(storeDir, `kv-${hash}.json`);
  };
  const readBody = (req) => new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
  const sendJson = (res, status, data) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(data));
  };

  return {
    name: 'flipora-lan-sync',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const urlObj = new URL(req.url || '/', 'http://localhost');
        if (!urlObj.pathname.startsWith('/__flipora_sync/')) return next();

        try {
          ensureDir();

          if (urlObj.pathname === '/__flipora_sync/users') {
            if (req.method === 'GET') {
              const raw = fs.existsSync(usersFile) ? fs.readFileSync(usersFile, 'utf8') : '[]';
              return sendJson(res, 200, JSON.parse(raw || '[]'));
            }
            if (req.method === 'POST') {
              const body = JSON.parse((await readBody(req)) || '[]');
              const incoming = Array.isArray(body) ? body : [];
              const existing = fs.existsSync(usersFile) ? JSON.parse(fs.readFileSync(usersFile, 'utf8') || '[]') : [];
              // Merge by email so neither localhost nor IP overwrites the other
              const byEmail = new Map();
              for (const u of existing) if (u?.email) byEmail.set(String(u.email).toLowerCase(), u);
              for (const u of incoming) {
                if (!u?.email) continue;
                const k = String(u.email).toLowerCase();
                const prev = byEmail.get(k);
                if (!prev || (u.passwordUpdatedAt || u.updatedAt || 0) >= (prev.passwordUpdatedAt || prev.updatedAt || 0)) {
                  byEmail.set(k, u);
                }
              }
              const merged = Array.from(byEmail.values());
              fs.writeFileSync(usersFile, JSON.stringify(merged), 'utf8');
              return sendJson(res, 200, merged);
            }
          }

          if (urlObj.pathname === '/__flipora_sync/kv') {
            if (req.method === 'GET') {
              const key = urlObj.searchParams.get('key') || '';
              if (!key) return sendJson(res, 400, { error: 'missing key' });
              const fp = keyToFile(key);
              if (!fs.existsSync(fp)) return sendJson(res, 200, { value: null });
              const payload = JSON.parse(fs.readFileSync(fp, 'utf8') || '{}');
              return sendJson(res, 200, { value: payload.value ?? null });
            }
            if (req.method === 'POST') {
              const body = JSON.parse((await readBody(req)) || '{}');
              if (!body.key) return sendJson(res, 400, { error: 'missing key' });
              const fp = keyToFile(body.key);
              fs.writeFileSync(fp, JSON.stringify({ key: body.key, updatedAt: Date.now(), value: body.value }), 'utf8');
              return sendJson(res, 200, { ok: true });
            }
          }

          return sendJson(res, 404, { error: 'unknown route' });
        } catch (err) {
          return sendJson(res, 500, { error: err?.message || 'sync failed' });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), fliporaLanSyncPlugin()],
});
