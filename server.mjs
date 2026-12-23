import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname);
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

const IGNORED_NAMES = new Set(['node_modules', '.git', 'metadata.json', 'package.json', 'package-lock.json', 'server.mjs']);
const MAX_FILE_BYTES = 256 * 1024;

function isInsideRoot(targetPath) {
  const rel = path.relative(ROOT, targetPath);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

async function listFiles(dir = ROOT, prefix = '') {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => {
    if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const result = [];
  for (const entry of entries) {
    if (IGNORED_NAMES.has(entry.name)) continue;
    const relPath = prefix ? `${prefix}/${entry.name}` : entry.name;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const children = await listFiles(fullPath, relPath);
      result.push({ name: entry.name, path: relPath, type: 'dir', children });
    } else if (entry.isFile()) {
      const stat = await fs.stat(fullPath);
      result.push({ name: entry.name, path: relPath, type: 'file', size: stat.size });
    }
  }
  return result;
}

const HTML_PAGE = `<!doctype html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DataBridge — Struttura Maven Java 21</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #475569;
      --subtle: #64748b;
      --accent: #1d4ed8;
      --accent-soft: #eff6ff;
      --hover: #f1f5f9;
      --mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
      --sans: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: var(--sans);
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 0 24px;
      height: 60px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
    }
    .brand {
      font-size: 17px;
      font-weight: 700;
      letter-spacing: -0.02em;
      white-space: nowrap;
      flex-shrink: 0;
      color: var(--text);
      text-decoration: none;
    }
    .meta-row {
      font-size: 13px;
      color: var(--subtle);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .primary-btn {
      background: var(--accent);
      color: #fff;
      border: 0;
      border-radius: 6px;
      padding: 8px 14px;
      font-family: var(--sans);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background 150ms ease;
    }
    .primary-btn:hover { background: #1e40af; }
    .primary-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .layout {
      max-width: 1200px;
      margin: 0 auto;
      padding: 28px 24px 48px;
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 24px;
      align-items: start;
    }
    @media (max-width: 820px) {
      .layout { grid-template-columns: 1fr; }
      .meta-row { display: none; }
    }
    .intro {
      grid-column: 1 / -1;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
    }
    .intro h1 {
      margin: 0 0 6px;
      font-size: 26px;
      font-weight: 700;
      letter-spacing: -0.025em;
    }
    .intro p {
      margin: 0;
      color: var(--muted);
      font-size: 14px;
      max-width: 65ch;
    }
    .coords {
      font-family: var(--mono);
      font-size: 12px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
    }
    .panel-header {
      padding: 12px 16px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
      font-weight: 600;
    }
    .tree {
      padding: 8px;
      max-height: 520px;
      overflow-y: auto;
    }
    .tree-dir {
      font-size: 13px;
      color: var(--muted);
      font-weight: 600;
      padding: 5px 8px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .tree-file {
      width: 100%;
      border: 0;
      background: transparent;
      text-align: left;
      font-family: var(--mono);
      font-size: 12.5px;
      color: var(--text);
      padding: 6px 8px;
      border-radius: 5px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .tree-file:hover { background: var(--hover); }
    .tree-file.active {
      background: var(--accent-soft);
      color: var(--accent);
      font-weight: 500;
    }
    .tree-file:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
    .file-size {
      font-size: 11px;
      color: var(--subtle);
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
    }
    .right-col {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-width: 0;
    }
    pre.viewer {
      margin: 0;
      padding: 16px;
      font-family: var(--mono);
      font-size: 12.5px;
      line-height: 1.6;
      overflow-x: auto;
      max-height: 460px;
      color: var(--text);
      background: var(--surface);
      tab-size: 2;
      white-space: pre;
    }
    .commands {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 16px;
      padding: 16px;
    }
    .cmd-group h3 {
      margin: 0 0 8px;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--muted);
    }
    .cmd-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 10px;
      font-family: var(--mono);
      font-size: 12px;
      margin-bottom: 8px;
    }
    .cmd-line:last-child { margin-bottom: 0; }
    .copy-btn {
      border: 0;
      background: transparent;
      color: var(--accent);
      font-family: var(--sans);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      padding: 2px 6px;
      border-radius: 4px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .copy-btn:hover { background: var(--accent-soft); }
    .copy-btn:focus-visible { outline: 2px solid var(--accent); }
    .subtle-note {
      font-size: 12.5px;
      color: var(--subtle);
      font-weight: 400;
    }
    .empty-msg {
      padding: 20px 16px;
      font-size: 13px;
      color: var(--subtle);
    }
  </style>
</head>
<body>
  <header>
    <a class="brand" href="/">DataBridge</a>
    <div class="meta-row">Java 21 LTS &middot; Maven 3.9.16 &middot; JUnit 5.14.5 &middot; UTF-8</div>
    <button class="primary-btn" id="openPomBtn" type="button">Apri pom.xml</button>
  </header>

  <main class="layout">
    <section class="intro">
      <div>
        <h1>Scheletro Maven configurato</h1>
        <p>Piattaforma didattica di API Integration e Data Transformation in Java 21 LTS, senza framework backend e senza classi applicative. Seleziona un file nella barra laterale per ispezionarne il contenuto reale.</p>
      </div>
      <div class="coords">com.emanuelcapone:databridge:1.0.0-SNAPSHOT</div>
    </section>

    <aside class="panel" aria-label="File del progetto">
      <div class="panel-header">
        <span>Struttura del repository</span>
        <span class="subtle-note" id="fileCount"></span>
      </div>
      <div class="tree" id="tree">
        <div class="empty-msg">Caricamento struttura...</div>
      </div>
    </aside>

    <div class="right-col">
      <section class="panel" aria-label="Contenuto file">
        <div class="panel-header">
          <span id="currentPath" style="font-family: var(--mono); font-size: 12.5px;">pom.xml</span>
          <button class="copy-btn" id="copyFileBtn" type="button">Copia contenuto</button>
        </div>
        <pre class="viewer" id="viewer">Caricamento...</pre>
      </section>

      <section class="panel" aria-label="Comandi di verifica">
        <div class="panel-header">
          <span>Comandi di verifica (ambiente locale con Java 21 LTS)</span>
        </div>
        <div class="commands">
          <div class="cmd-group">
            <h3>Linux / macOS / Git Bash</h3>
            <div class="cmd-line"><code>./mvnw clean compile</code><button class="copy-btn" data-copy="./mvnw clean compile" type="button">Copia</button></div>
            <div class="cmd-line"><code>./mvnw clean test</code><button class="copy-btn" data-copy="./mvnw clean test" type="button">Copia</button></div>
          </div>
          <div class="cmd-group">
            <h3>Windows (PowerShell / CMD)</h3>
            <div class="cmd-line"><code>.\\mvnw.cmd clean compile</code><button class="copy-btn" data-copy=".\\mvnw.cmd clean compile" type="button">Copia</button></div>
            <div class="cmd-line"><code>.\\mvnw.cmd clean test</code><button class="copy-btn" data-copy=".\\mvnw.cmd clean test" type="button">Copia</button></div>
          </div>
        </div>
      </section>
    </div>
  </main>

  <script>
    const treeEl = document.getElementById('tree');
    const viewerEl = document.getElementById('viewer');
    const currentPathEl = document.getElementById('currentPath');
    const fileCountEl = document.getElementById('fileCount');
    const copyFileBtn = document.getElementById('copyFileBtn');
    const openPomBtn = document.getElementById('openPomBtn');

    let selectedBtn = null;
    let currentContent = '';
    const fileButtons = new Map();

    function formatSize(bytes) {
      if (bytes < 1024) return bytes + ' B';
      return (bytes / 1024).toFixed(1) + ' KB';
    }

    async function copyText(text, btn, originalLabel) {
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Copiato';
        setTimeout(() => { btn.textContent = originalLabel; }, 1400);
      } catch {
        btn.textContent = 'Non copiato';
        setTimeout(() => { btn.textContent = originalLabel; }, 1400);
      }
    }

    async function openFile(filePath) {
      const btn = fileButtons.get(filePath);
      if (selectedBtn) selectedBtn.classList.remove('active');
      if (btn) {
        btn.classList.add('active');
        selectedBtn = btn;
      }
      currentPathEl.textContent = filePath;
      viewerEl.textContent = 'Caricamento...';
      try {
        const res = await fetch('/api/file?path=' + encodeURIComponent(filePath));
        if (!res.ok) {
          currentContent = '';
          viewerEl.textContent = 'Impossibile aprire il file selezionato.';
          return;
        }
        const text = await res.text();
        currentContent = text;
        viewerEl.textContent = text || '(file vuoto)';
      } catch {
        currentContent = '';
        viewerEl.textContent = 'Errore di rete durante il caricamento del file.';
      }
    }

    function renderNodes(nodes, depth, container) {
      let count = 0;
      for (const node of nodes) {
        const pad = (depth * 14 + 8) + 'px';
        if (node.type === 'dir') {
          const dirEl = document.createElement('div');
          dirEl.className = 'tree-dir';
          dirEl.style.paddingLeft = pad;
          dirEl.textContent = node.name + '/';
          container.appendChild(dirEl);
          count += renderNodes(node.children || [], depth + 1, container);
        } else {
          count += 1;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tree-file';
          btn.style.paddingLeft = pad;

          const nameSpan = document.createElement('span');
          nameSpan.textContent = node.name;
          nameSpan.style.overflow = 'hidden';
          nameSpan.style.textOverflow = 'ellipsis';
          nameSpan.style.whiteSpace = 'nowrap';

          const sizeSpan = document.createElement('span');
          sizeSpan.className = 'file-size';
          sizeSpan.textContent = formatSize(node.size || 0);

          btn.appendChild(nameSpan);
          btn.appendChild(sizeSpan);
          btn.addEventListener('click', () => openFile(node.path));
          container.appendChild(btn);
          fileButtons.set(node.path, btn);
        }
      }
      return count;
    }

    async function init() {
      try {
        const res = await fetch('/api/tree');
        const nodes = await res.json();
        treeEl.innerHTML = '';
        const count = renderNodes(nodes, 0, treeEl);
        fileCountEl.textContent = count + ' file';
        if (fileButtons.has('pom.xml')) {
          await openFile('pom.xml');
        } else if (nodes.length > 0) {
          const first = Array.from(fileButtons.keys())[0];
          if (first) await openFile(first);
        }
      } catch {
        treeEl.textContent = 'Errore nel caricamento della struttura.';
      }
    }

    copyFileBtn.addEventListener('click', () => copyText(currentContent, copyFileBtn, 'Copia contenuto'));
    openPomBtn.addEventListener('click', () => openFile('pom.xml'));
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.getAttribute('data-copy') || '', btn, 'Copia'));
    });

    init();
  </script>
</body>
</html>
`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  try {
    if (req.method === 'GET' && url.pathname === '/api/tree') {
      const tree = await listFiles();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(tree));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/file') {
      const requested = url.searchParams.get('path') || '';
      const resolved = path.resolve(ROOT, requested);
      const baseName = path.basename(resolved);
      if (!isInsideRoot(resolved) || IGNORED_NAMES.has(baseName)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Access denied');
        return;
      }
      const real = await fs.realpath(resolved);
      if (!isInsideRoot(real)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Access denied');
        return;
      }
      const stat = await fs.stat(real);
      if (!stat.isFile() || stat.size > MAX_FILE_BYTES) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('File unavailable');
        return;
      }
      const content = await fs.readFile(real, 'utf-8');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(content);
      return;
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(HTML_PAGE);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal server error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`DataBridge preview server listening on http://${HOST}:${PORT}`);
});
