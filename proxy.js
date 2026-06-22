/**
 * MySQL Query Tool — Proxy Server
 * Bridges the browser UI with MySQL via HTTP
 * 
 * Usage: node proxy.js [port]
 * Default port: 3388
 */

const http    = require('http');
const mysql   = require('mysql2/promise');

const PORT = parseInt(process.argv[2]) || 3388;

// ANSI colors
const c = {
  reset:  '\x1b[0m',
  green:  '\x1b[32m',
  red:    '\x1b[31m',
  yellow: '\x1b[33m',
  cyan:   '\x1b[36m',
  dim:    '\x1b[2m',
};

function log(type, msg) {
  const ts  = new Date().toLocaleTimeString('de-DE', { hour12: false });
  const col = { info: c.cyan, ok: c.green, err: c.red, warn: c.yellow }[type] || c.dim;
  console.log(`${c.dim}[${ts}]${c.reset} ${col}${msg}${c.reset}`);
}

// ─── CORS helper ─────────────────────────────────────────────────────────────
function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function json(res, code, data) {
  setCors(res);
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try { resolve(JSON.parse(body)); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

// ─── Request router ───────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  setCors(res);

  // Preflight
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  // Health check
  if (req.url === '/ping' && req.method === 'GET') {
    return json(res, 200, { ok: true });
  }

  // ── POST /connect — test connection and return server version ──
  if (req.url === '/connect' && req.method === 'POST') {
    try {
      const { host, port, user, password, database } = await readBody(req);
      const conn = await mysql.createConnection({
        host, port: port || 3306, user, password,
        database: database || undefined,
        connectTimeout: 10000,
      });
      const [rows] = await conn.execute('SELECT VERSION() AS v');
      const version = rows[0]?.v;
      await conn.end();
      log('ok', `Connected: ${user}@${host}:${port}  (MySQL ${version})`);
      return json(res, 200, { ok: true, version });
    } catch (e) {
      log('err', `Connect failed: ${e.message}`);
      return json(res, 200, { error: e.message });
    }
  }

  // ── POST /query — run a query ──────────────────────────────────
  if (req.url === '/query' && req.method === 'POST') {
    try {
      const { host, port, user, password, database, query } = await readBody(req);
      if (!query || !query.trim()) return json(res, 200, { error: 'Empty query' });

      const conn = await mysql.createConnection({
        host, port: port || 3306, user, password,
        database: database || undefined,
        connectTimeout: 10000,
        multipleStatements: false,
      });

      const t0 = Date.now();
      try {
        const [result, fields] = await conn.query(query);
        const time = Date.now() - t0;

        if (Array.isArray(result)) {
          // SELECT-style
          const columns = fields ? fields.map(f => f.name) : [];
          log('ok', `Query OK — ${result.length} rows  ${time}ms`);
          return json(res, 200, { rows: result, columns, time });
        } else {
          // DML / DDL
          log('ok', `Query OK — ${result.affectedRows} affected  ${time}ms`);
          return json(res, 200, {
            affectedRows: result.affectedRows,
            insertId: result.insertId,
            time
          });
        }
      } finally {
        await conn.end();
      }
    } catch (e) {
      log('err', `Query error: ${e.message}`);
      return json(res, 200, { error: e.message });
    }
  }

  // 404
  res.writeHead(404); res.end('Not found');
});

// ─── Start ────────────────────────────────────────────────────────────────────
server.listen(PORT, '127.0.0.1', () => {
  console.log('');
  console.log(`${c.green}┌─────────────────────────────────────┐${c.reset}`);
  console.log(`${c.green}│  MySQL Query Tool — Proxy Server    │${c.reset}`);
  console.log(`${c.green}└─────────────────────────────────────┘${c.reset}`);
  console.log(`${c.cyan}  URL:   ${c.reset}http://localhost:${PORT}`);
  console.log(`${c.cyan}  Logs:  ${c.reset}zeigt alle Queries`);
  console.log(`${c.dim}  Strg+C zum Beenden${c.reset}`);
  console.log('');
  log('info', `Proxy ready on port ${PORT}`);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    log('err', `Port ${PORT} ist bereits belegt. Versuche: node proxy.js 3389`);
  } else {
    log('err', e.message);
  }
  process.exit(1);
});
