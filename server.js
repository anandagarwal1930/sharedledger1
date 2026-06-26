/**
 * SharedLedger Cloud — server.js
 * Pure Node.js, zero npm dependencies.
 * Uses Supabase REST API (HTTPS) for all data — no local DB.
 */

const http  = require('http');
const https = require('https');
const fs    = require('fs');
const path  = require('path');
const url   = require('url');

const PORT       = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// ── Supabase config (set these as env vars) ─────────────────────────────────
const SB_URL    = process.env.SUPABASE_URL;    // e.g. https://xxxx.supabase.co
const SB_KEY    = process.env.SUPABASE_ANON_KEY; // anon/public key

if (!SB_URL || !SB_KEY) {
  console.error('\n❌  Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variables.');
  console.error('   Set them in your Railway/Render dashboard and restart.\n');
  process.exit(1);
}

// ── Supabase REST helper ─────────────────────────────────────────────────────
function supabase(method, table, { query = '', body = null } = {}) {
  return new Promise((resolve, reject) => {
    const endpoint = `${SB_URL}/rest/v1/${table}${query ? '?' + query : ''}`;
    const parsed   = new URL(endpoint);
    const payload  = body ? JSON.stringify(body) : null;

    const options = {
      hostname : parsed.hostname,
      path     : parsed.pathname + parsed.search,
      method,
      headers  : {
        'apikey'        : SB_KEY,
        'Authorization' : `Bearer ${SB_KEY}`,
        'Content-Type'  : 'application/json',
        'Prefer'        : method === 'POST' ? 'return=representation' : 'return=minimal',
      }
    };
    if (payload) options.headers['Content-Length'] = Buffer.byteLength(payload);

    const req = https.request(options, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        if (res.statusCode >= 400) return reject(new Error(`Supabase ${res.statusCode}: ${data}`));
        try { resolve(data ? JSON.parse(data) : []); }
        catch { resolve(data); }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// ── Read request body ────────────────────────────────────────────────────────
function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', c => d += c);
    req.on('end', () => { try { resolve(d ? JSON.parse(d) : {}); } catch(e) { reject(e); } });
    req.on('error', reject);
  });
}

// ── Response helpers ─────────────────────────────────────────────────────────
const CORS = {
  'Access-Control-Allow-Origin'  : '*',
  'Access-Control-Allow-Methods' : 'GET,POST,DELETE,OPTIONS',
  'Access-Control-Allow-Headers' : 'Content-Type',
};

function json(res, code, data) {
  const body = JSON.stringify(data);
  res.writeHead(code, { 'Content-Type': 'application/json', ...CORS });
  res.end(body);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js'  : 'application/javascript',
  '.css' : 'text/css',
  '.json': 'application/json',
  '.png' : 'image/png',
  '.ico' : 'image/x-icon',
  '.svg' : 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};

function serveFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain', ...CORS });
    res.end(data);
  });
}

// ── HTTP Server ──────────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const { pathname, query: qs } = url.parse(req.url, true);
  const method = req.method;

  if (method === 'OPTIONS') {
    res.writeHead(204, CORS); res.end(); return;
  }

  try {

    // ── /api/health ──────────────────────────────────────────────────────────
    if (pathname === '/api/health') {
      return json(res, 200, { ok: true, ts: new Date().toISOString() });
    }

    // ── /api/people ──────────────────────────────────────────────────────────
    if (pathname === '/api/people') {
      if (method === 'GET') {
        const rows = await supabase('GET', 'people', { query: 'select=name&order=created_at.asc' });
        return json(res, 200, rows.map(r => r.name));
      }
      if (method === 'POST') {
        const { name } = await readBody(req);
        if (!name?.trim()) return json(res, 400, { error: 'Name required' });
        const row = await supabase('POST', 'people', { body: { name: name.trim() } });
        return json(res, 200, { ok: true, name: (Array.isArray(row) ? row[0] : row)?.name });
      }
    }

    if (pathname.startsWith('/api/people/') && method === 'DELETE') {
      const name = decodeURIComponent(pathname.slice('/api/people/'.length));
      await supabase('DELETE', 'people', { query: `name=eq.${encodeURIComponent(name)}` });
      return json(res, 200, { ok: true });
    }

    // ── /api/transactions ────────────────────────────────────────────────────
    if (pathname === '/api/transactions') {
      if (method === 'GET') {
        let q = 'order=created_at.desc';
        if (qs.person && qs.person !== 'All') q += `&person=eq.${encodeURIComponent(qs.person)}`;
        if (qs.type   && qs.type   !== 'all') q += `&type=eq.${qs.type}`;
        const rows = await supabase('GET', 'transactions', { query: q });
        return json(res, 200, rows);
      }
      if (method === 'POST') {
        const b = await readBody(req);
        const { type, person, category, amount, date, note } = b;
        if (!type || !person || !category || !amount || Number(amount) <= 0)
          return json(res, 400, { error: 'Missing fields' });
        const row = await supabase('POST', 'transactions', {
          body: { type, person, category, amount: Number(amount), date, note: note || '' }
        });
        return json(res, 200, { ok: true, transaction: Array.isArray(row) ? row[0] : row });
      }
    }

    if (pathname.startsWith('/api/transactions/') && method === 'DELETE') {
      const id = pathname.slice('/api/transactions/'.length);
      await supabase('DELETE', 'transactions', { query: `id=eq.${id}` });
      return json(res, 200, { ok: true });
    }

    // ── /api/summary ─────────────────────────────────────────────────────────
    if (pathname === '/api/summary' && method === 'GET') {
      const [people, txs] = await Promise.all([
        supabase('GET', 'people',       { query: 'select=name&order=created_at.asc' }),
        supabase('GET', 'transactions', { query: 'select=person,type,amount' }),
      ]);
      const summary = people.map(p => {
        const ptxs    = txs.filter(t => t.person === p.name);
        const income  = ptxs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
        const expense = ptxs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
        return { person: p.name, income, expense, balance: income - expense, count: ptxs.length };
      });
      const totalIncome  = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
      const totalExpense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
      return json(res, 200, { summary, totalIncome, totalExpense, netBalance: totalIncome - totalExpense });
    }

    // ── /api/export/csv ──────────────────────────────────────────────────────
    if (pathname === '/api/export/csv' && method === 'GET') {
      const rows = await supabase('GET', 'transactions', { query: 'order=created_at.desc' });
      const cols = ['id','type','person','category','amount','date','note','created_at'];
      const csv  = [cols, ...rows.map(r => cols.map(c => r[c] ?? ''))].map(r =>
        r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')
      ).join('\r\n');
      res.writeHead(200, { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="sharedledger.csv"', ...CORS });
      res.end(csv); return;
    }

    // ── /api/backup ──────────────────────────────────────────────────────────
    if (pathname === '/api/backup' && method === 'GET') {
      const [people, transactions] = await Promise.all([
        supabase('GET', 'people',       { query: 'select=name&order=created_at.asc' }),
        supabase('GET', 'transactions', { query: 'order=created_at.desc' }),
      ]);
      const body = JSON.stringify({ people: people.map(p => p.name), transactions }, null, 2);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="sharedledger-backup.json"', ...CORS });
      res.end(body); return;
    }


    // ── /api/restore ─────────────────────────────────────────────────────────
    if (pathname === '/api/restore' && method === 'POST') {
      const body = await readBody(req);
      const { people = [], transactions = [] } = body;
      // Wipe existing data then re-insert
      await supabase('DELETE', 'transactions', { query: 'id=neq.00000000-0000-0000-0000-000000000000' });
      await supabase('DELETE', 'people', { query: 'name=neq.__never__' });
      for (const name of people) {
        try { await supabase('POST', 'people', { body: { name } }); } catch {}
      }
      for (const t of transactions) {
        const { id, type, person, category, amount, date, note, createdAt, created_at } = t;
        try {
          await supabase('POST', 'transactions', {
            body: { type, person, category, amount: Number(amount), date, note: note || '',
                    created_at: createdAt || created_at || new Date().toISOString() }
          });
        } catch {}
      }
      return json(res, 200, { ok: true });
    }

    // ── Static PWA files ─────────────────────────────────────────────────────
    if (pathname === '/' || pathname === '/index.html') {
      return serveFile(res, path.join(PUBLIC_DIR, 'index.html'));
    }
    const staticPath = path.join(PUBLIC_DIR, pathname.replace(/^\//, ''));
    if (fs.existsSync(staticPath) && fs.statSync(staticPath).isFile()) {
      return serveFile(res, staticPath);
    }

    // SPA fallback
    serveFile(res, path.join(PUBLIC_DIR, 'index.html'));

  } catch (e) {
    console.error('Server error:', e.message);
    json(res, 500, { error: e.message });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n💰 SharedLedger Cloud running on port ${PORT}`);
  console.log(`   Supabase: ${SB_URL}\n`);
});
