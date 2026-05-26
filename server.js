/* ============================================================
   שרת מקומי קטן ל"בלשי הבעיות"
   - מגיש את כל הקבצים הסטטיים (HTML/CSS/JS/תמונות)
   - חושף POST /api/hotspots שמעדכן את MISSION.steps[*].hotspot
     ישירות בתוך game.js כך שעריכה ויזואלית = שינוי קבוע בקוד
   הרצה:  node server.js
   ============================================================ */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8000;
const ROOT = __dirname;
const GAME_JS = path.join(ROOT, 'game.js');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.webp': 'image/webp',
  '.md':   'text/markdown; charset=utf-8',
};

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type });
  res.end(body);
}

function readJSON(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => {
      body += c;
      if (body.length > 1e6) {
        req.destroy();
        reject(new Error('payload too large'));
      }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

/* ---------- כתיבת hotspots חזרה לקובץ ---------- */
function updateGameJs(hotspots) {
  if (!Array.isArray(hotspots)) throw new Error('hotspots must be an array');
  for (const h of hotspots) {
    if (typeof h?.x !== 'number' || typeof h?.y !== 'number') {
      throw new Error('each hotspot must have numeric x and y');
    }
  }

  const original = fs.readFileSync(GAME_JS, 'utf8');
  const re = /hotspot:\s*\{\s*x:\s*-?[\d.]+\s*,\s*y:\s*-?[\d.]+\s*\}/g;
  const matches = original.match(re) || [];

  if (matches.length !== hotspots.length) {
    throw new Error(`mismatch: found ${matches.length} hotspots in game.js but received ${hotspots.length}`);
  }

  let i = 0;
  const updated = original.replace(re, () => {
    const h = hotspots[i++];
    return `hotspot: { x: ${h.x.toFixed(2)}, y: ${h.y.toFixed(2)} }`;
  });

  // גיבוי בטיחותי (קובץ אחד שדורס את עצמו)
  fs.writeFileSync(GAME_JS + '.bak', original, 'utf8');
  fs.writeFileSync(GAME_JS, updated, 'utf8');
  return matches.length;
}

/* ---------- ראוטינג ---------- */
const server = http.createServer(async (req, res) => {
  // CORS פתוח לטובת dev מקומי
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const urlPath = req.url.split('?')[0];

  // ----- API -----
  if (urlPath === '/api/hotspots' && req.method === 'POST') {
    try {
      const data = await readJSON(req);
      const count = updateGameJs(data.hotspots);
      console.log(`[hotspots] updated ${count} entries in game.js`);
      send(res, 200, JSON.stringify({ ok: true, updated: count }), 'application/json');
    } catch (e) {
      console.error('[hotspots] error:', e.message);
      send(res, 400, JSON.stringify({ ok: false, error: e.message }), 'application/json');
    }
    return;
  }

  if (urlPath === '/api/ping' && req.method === 'GET') {
    send(res, 200, JSON.stringify({ ok: true }), 'application/json');
    return;
  }

  // ----- סטטי -----
  if (req.method !== 'GET') return send(res, 405, 'method not allowed');

  let rel = decodeURIComponent(urlPath);
  if (rel === '/') rel = '/index.html';
  const filePath = path.normalize(path.join(ROOT, rel));
  if (!filePath.startsWith(ROOT)) return send(res, 403, 'forbidden');

  fs.readFile(filePath, (err, data) => {
    if (err) return send(res, 404, 'not found');
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`\n  בלשי הבעיות — שרת רץ`);
  console.log(`  → http://localhost:${PORT}`);
  console.log(`  עריכת hotspots נשמרת אוטומטית ל-game.js\n`);
});
