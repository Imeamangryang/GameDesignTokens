const { createServer } = require('node:http');
const {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  watch,
  writeFileSync,
} = require('node:fs');
const { dirname, extname, join, normalize, resolve } = require('node:path');
const { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, shell } = require('electron');
const {
  cancelActiveAiTasks,
  detectLocalClis,
  getAiCliJob,
  resolveMcpSetup,
  runAiCliTask,
  setVisualHelpers,
  startAiCliJob,
  syncActiveWorkspacePointer,
} = require('./ai-bridge.cjs');

const electronDir = __dirname;
const studioDir = resolve(electronDir, '..');
const distDir = resolve(studioDir, 'dist');
const defaultRepoRoot = resolve(studioDir, '..');

function resolveInitialWorkspaceDir() {
  if (process.env.GDT_WORKSPACE_DIR) {
    return resolve(process.env.GDT_WORKSPACE_DIR);
  }
  if (!app.isPackaged) {
    return defaultRepoRoot;
  }
  if (process.env.PORTABLE_EXECUTABLE_DIR) {
    return resolve(process.env.PORTABLE_EXECUTABLE_DIR);
  }
  const docsDefault = join(app.getPath('documents'), 'GameDesignTokens');
  try {
    mkdirSync(docsDefault, { recursive: true });
  } catch {
    // Ignore mkdir error
  }
  return docsDefault;
}

let activeWorkspaceDir = defaultRepoRoot;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function readWorkspaceOverlay(wsRoot) {
  const overlay = { compounds: {}, screens: {}, recipes: {} };
  const wsDir = resolve(wsRoot, 'gdt-workspace');
  if (!existsSync(wsDir)) return overlay;

  for (const sub of ['compounds', 'screens', 'recipes']) {
    const dir = resolve(wsDir, sub);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.json')) continue;
      try {
        const obj = JSON.parse(readFileSync(resolve(dir, f), 'utf8'));
        if (obj && typeof obj.id === 'string') {
          overlay[sub][obj.id] = obj;
        }
      } catch {
        // Ignore partial write
      }
    }
  }
  return overlay;
}

const sseClients = new Set();
let watchers = [];
let debounceTimer = null;

function broadcastAiProgress(info) {
  const msg = `event: ai-progress\ndata: ${JSON.stringify({ ...info, at: Date.now() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(msg);
    } catch {
      // Ignore closed client
    }
  }
}

function broadcastAiJobDone(payload) {
  const msg = `event: ai-job-done\ndata: ${JSON.stringify({ ...payload, at: Date.now() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(msg);
    } catch {
      // Ignore closed client
    }
  }
}

function broadcastWorkspaceUpdate(file = 'workspace') {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    const msg = `event: workspace-updated\ndata: ${JSON.stringify({
      file,
      dir: activeWorkspaceDir,
      at: Date.now(),
    })}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(msg);
      } catch {
        // Ignore closed client
      }
    }
  }, 65);
}

function attachWatchers(dir) {
  for (const w of watchers) {
    try {
      w.close();
    } catch {
      // Ignore close error
    }
  }
  watchers = [];

  try {
    const rootWatcher = watch(dir, { persistent: false }, (_evt, filename) => {
      if (
        filename === 'gdt.project.json' ||
        filename === 'ui-feedback.json' ||
        (filename && filename.startsWith('gdt-workspace'))
      ) {
        broadcastWorkspaceUpdate(filename);
      }
    });
    watchers.push(rootWatcher);
  } catch {
    // Ignore watch unsupported
  }

  try {
    const customDir = resolve(dir, 'gdt-workspace');
    mkdirSync(customDir, { recursive: true });
    const subWatcher = watch(customDir, { persistent: false, recursive: true }, (_evt, filename) => {
      broadcastWorkspaceUpdate(filename ? `gdt-workspace/${filename}` : 'gdt-workspace');
    });
    watchers.push(subWatcher);
  } catch {
    // Ignore recursive watch unsupported
  }
}

function startEmbeddedServer() {
  attachWatchers(activeWorkspaceDir);

  return new Promise((resolvePort) => {
    const server = createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');

      if (reqUrl.pathname === '/api/events') {
        req.setTimeout(0);
        res.setTimeout(0);
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        });
        res.write(`event: connected\ndata: {"ok":true}\n\n`);
        sseClients.add(res);
        const keepAlive = setInterval(() => {
          try {
            res.write(': keepalive\n\n');
          } catch {
            clearInterval(keepAlive);
          }
        }, 15000);
        req.on('close', () => {
          clearInterval(keepAlive);
          sseClients.delete(res);
        });
        return;
      }

      if (reqUrl.pathname === '/api/ai/status' && req.method === 'GET') {
        const clis = detectLocalClis();
        const mcp = resolveMcpSetup(
          activeWorkspaceDir,
          app.isPackaged ? studioDir : defaultRepoRoot,
          app.getPath('userData')
        );
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, clis, mcp }));
        return;
      }

      if (reqUrl.pathname === '/api/ai/start' && req.method === 'POST') {
        let body = '';
        req.on('data', (chunk) => {
          body += String(chunk);
        });
        req.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            const started = startAiCliJob({
              cliId: parsed.cliId,
              task: parsed.task,
              workspaceDir: activeWorkspaceDir,
              payload: parsed.payload,
              onProgress: (info) => broadcastAiProgress(info),
              onComplete: (done) => broadcastAiJobDone(done),
            });
            res.writeHead(202, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify(started));
          } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
        return;
      }

      if (reqUrl.pathname === '/api/ai/job' && req.method === 'GET') {
        const jobId = reqUrl.searchParams.get('id') || '';
        const job = getAiCliJob(jobId);
        if (!job) {
          res.writeHead(404, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify({ ok: false, error: '작업을 찾을 수 없습니다.' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(job));
        return;
      }

      if (reqUrl.pathname === '/api/ai/run' && req.method === 'POST') {
        req.setTimeout(0);
        res.setTimeout(0);
        let body = '';
        req.on('data', (chunk) => {
          body += String(chunk);
        });
        req.on('end', async () => {
          try {
            const parsed = JSON.parse(body);
            const result = await runAiCliTask({
              cliId: parsed.cliId,
              task: parsed.task,
              workspaceDir: activeWorkspaceDir,
              payload: parsed.payload,
              onProgress: (info) => broadcastAiProgress(info),
            });
            res.writeHead(result.ok ? 200 : 500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(result));
          } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
        return;
      }

      if (reqUrl.pathname === '/api/ai/cancel' && req.method === 'POST') {
        let body = '';
        req.on('data', (chunk) => {
          body += String(chunk);
        });
        req.on('end', () => {
          let jobId = null;
          try {
            const parsed = body ? JSON.parse(body) : null;
            if (parsed && typeof parsed.jobId === 'string') jobId = parsed.jobId;
          } catch {
            // Ignore malformed cancel body
          }
          const canceledCount = cancelActiveAiTasks(jobId);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, canceledCount }));
        });
        return;
      }

      if (reqUrl.pathname.startsWith('/api/references/')) {
        const refName = decodeURIComponent(reqUrl.pathname.slice('/api/references/'.length)).replace(
          /[^a-zA-Z0-9._-]/g,
          ''
        );
        const refFile = resolve(activeWorkspaceDir, 'gdt-workspace', 'references', refName);
        if (!refName || !existsSync(refFile)) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = extname(refFile).toLowerCase();
        const refMime =
          ext === '.jpg' || ext === '.jpeg'
            ? 'image/jpeg'
            : ext === '.webp'
              ? 'image/webp'
              : ext === '.gif'
                ? 'image/gif'
                : 'image/png';
        res.writeHead(200, { 'Content-Type': refMime, 'Cache-Control': 'no-store' });
        res.end(readFileSync(refFile));
        return;
      }

      if (reqUrl.pathname === '/api/workspace') {
        const projectPath = resolve(activeWorkspaceDir, 'gdt.project.json');
        const feedbackPath = resolve(activeWorkspaceDir, 'ui-feedback.json');
        const workspaceCustomDir = resolve(activeWorkspaceDir, 'gdt-workspace');
        const draftSessionPath = resolve(workspaceCustomDir, 'draft-session.json');
        const handoffDir = resolve(activeWorkspaceDir, 'design-handoff');

        if (req.method === 'GET') {
          const hasExistingProject = existsSync(projectPath);
          const project = hasExistingProject
            ? JSON.parse(readFileSync(projectPath, 'utf8'))
            : null;
          const feedback = existsSync(feedbackPath)
            ? JSON.parse(readFileSync(feedbackPath, 'utf8'))
            : null;
          let draftSession = null;
          if (existsSync(draftSessionPath)) {
            try {
              draftSession = JSON.parse(readFileSync(draftSessionPath, 'utf8'));
            } catch {
              draftSession = null;
            }
          }
          const overlay = readWorkspaceOverlay(activeWorkspaceDir);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              localMode: true,
              hasExistingProject,
              workspaceDir: activeWorkspaceDir,
              project,
              feedback,
              draftSession,
              overlay,
            })
          );
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += String(chunk);
          });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              let referencePath;
              let previewUrl;
              if (parsed.project) {
                writeFileSync(projectPath, JSON.stringify(parsed.project, null, 2) + '\n', 'utf8');
              }
              if (parsed.feedback) {
                writeFileSync(feedbackPath, JSON.stringify(parsed.feedback, null, 2) + '\n', 'utf8');
              }
              if (parsed.draftSession) {
                mkdirSync(workspaceCustomDir, { recursive: true });
                writeFileSync(
                  draftSessionPath,
                  JSON.stringify(parsed.draftSession, null, 2) + '\n',
                  'utf8'
                );
              }
              if (parsed.referenceUpload && parsed.referenceUpload.fileName && parsed.referenceUpload.dataBase64) {
                const safeName = String(parsed.referenceUpload.fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
                const refsDir = resolve(workspaceCustomDir, 'references');
                mkdirSync(refsDir, { recursive: true });
                const destFile = resolve(refsDir, safeName);
                writeFileSync(destFile, Buffer.from(String(parsed.referenceUpload.dataBase64), 'base64'));
                referencePath = `gdt-workspace/references/${safeName}`;
                previewUrl = `/api/references/${encodeURIComponent(safeName)}`;
              }
              if (parsed.customArtifact && parsed.customArtifact.id) {
                const targetFile = resolve(
                  workspaceCustomDir,
                  parsed.customArtifact.kind,
                  `${parsed.customArtifact.id}.json`
                );
                mkdirSync(dirname(targetFile), { recursive: true });
                writeFileSync(
                  targetFile,
                  JSON.stringify(parsed.customArtifact.spec, null, 2) + '\n',
                  'utf8'
                );
              }
              if (parsed.handoffFiles) {
                mkdirSync(handoffDir, { recursive: true });
                for (const [name, content] of Object.entries(parsed.handoffFiles)) {
                  const dest = resolve(handoffDir, name);
                  mkdirSync(dirname(dest), { recursive: true });
                  writeFileSync(dest, String(content), 'utf8');
                }
              }
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: true, handoffDir, referencePath, previewUrl }));
            } catch (err) {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: false, error: String(err) }));
            }
          });
          return;
        }
      }

      const cleanPath = normalize(decodeURIComponent(reqUrl.pathname)).replace(
        /^(\.\.(\/|\\|$))+/,
        ''
      );
      let filePath = join(
        distDir,
        cleanPath === '/' || cleanPath === '\\' ? 'index.html' : cleanPath
      );
      if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
        filePath = join(distDir, 'index.html');
      }
      try {
        const data = readFileSync(filePath);
        const mime = MIME_TYPES[extname(filePath).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, {
          'Content-Type': mime,
          'Cache-Control': 'no-store',
        });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });

    server.requestTimeout = 0;
    server.headersTimeout = 0;

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolvePort(typeof addr === 'object' && addr ? addr.port : 5177);
    });
  });
}

const DEFAULT_CAPTURE_NOTO_FONT =
  'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&display=swap';

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function cropReferenceRegions(imagePaths, uiRegions, outDir) {
  if (!Array.isArray(imagePaths) || imagePaths.length === 0) return [];
  if (!Array.isArray(uiRegions) || uiRegions.length === 0) return [];
  try {
    mkdirSync(outDir, { recursive: true });
  } catch {
    return [];
  }

  const results = [];
  const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

  for (let i = 0; i < Math.min(3, uiRegions.length); i++) {
    const r = uiRegions[i];
    if (!r || typeof r !== 'object') continue;
    const rawIdx = Number.isFinite(Number(r.refIndex)) ? Math.floor(Number(r.refIndex)) : 0;
    const refIndex = Math.max(0, Math.min(imagePaths.length - 1, rawIdx));
    const srcPath = imagePaths[refIndex];
    if (!srcPath || !existsSync(srcPath)) continue;

    try {
      const img = nativeImage.createFromPath(srcPath);
      if (img.isEmpty()) continue;
      const { width, height } = img.getSize();
      if (width < 64 || height < 64) continue;

      const x0 = clamp01(r.x);
      const y0 = clamp01(r.y);
      const w0 = clamp01(r.w);
      const h0 = clamp01(r.h);
      if (w0 < 0.05 || h0 < 0.05) continue;

      const pad = 0.02;
      const nx = Math.max(0, x0 - pad);
      const ny = Math.max(0, y0 - pad);
      const nx2 = Math.min(1, x0 + w0 + pad);
      const ny2 = Math.min(1, y0 + h0 + pad);

      const rx = Math.max(0, Math.min(width - 1, Math.floor(nx * width)));
      const ry = Math.max(0, Math.min(height - 1, Math.floor(ny * height)));
      const rw = Math.max(1, Math.min(width - rx, Math.round((nx2 - nx) * width)));
      const rh = Math.max(1, Math.min(height - ry, Math.round((ny2 - ny) * height)));
      if (rw < 40 || rh < 40) continue;
      if (rw >= width * 0.94 && rh >= height * 0.94) continue;

      let cropped = img.crop({ x: rx, y: ry, width: rw, height: rh });
      if (cropped.isEmpty()) continue;

      // Mildly upscale tiny UI crops so 1-2px borders & bevel highlights remain legible to VLMs
      const maxSide = Math.max(rw, rh);
      if (maxSide < 360) {
        const scale = Math.min(2, 520 / maxSide);
        cropped = cropped.resize({
          width: Math.max(1, Math.round(rw * scale)),
          height: Math.max(1, Math.round(rh * scale)),
          quality: 'good',
        });
      }

      const outFile = join(outDir, `ui-crop-${results.length + 1}.png`);
      writeFileSync(outFile, cropped.toPNG());
      results.push({
        path: outFile,
        label: String(r.label || `UI 크롬 영역 ${results.length + 1}`).slice(0, 60),
        refIndex,
      });
    } catch {
      // Ignore individual crop failure
    }
  }
  return results;
}

let captureQueue = Promise.resolve();

function captureSpecimenPng({ html, css, fontImports = [], outPath, backdropColor = '#1c1c1e' }) {
  const run = async () => {
    if (!app.isReady()) return { ok: false, error: 'Electron app not ready' };
    mkdirSync(dirname(outPath), { recursive: true });

    const urls = new Set([DEFAULT_CAPTURE_NOTO_FONT]);
    for (const rawUrl of Array.isArray(fontImports) ? fontImports : []) {
      const u = String(rawUrl || '').trim();
      if (/^https:\/\/(fonts\.googleapis\.com|cdn\.jsdelivr\.net|fastly\.jsdelivr\.net|unpkg\.com)\//i.test(u)) {
        urls.add(u);
      }
    }
    const fontLinks = [...urls]
      .map((u) => `<link rel="stylesheet" href="${escapeHtmlAttr(u)}" />`)
      .join('\n');

    const safeHtml = String(html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    const safeCss = String(css || '').replace(/<\/style>/gi, '');

    const doc = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net https://fastly.jsdelivr.net https://unpkg.com; font-src https://fonts.gstatic.com https://cdn.jsdelivr.net https://fastly.jsdelivr.net https://unpkg.com data:; img-src data:;" />
${fontLinks}
<style>
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  width: 640px;
  height: 400px;
  overflow: hidden;
  background: ${backdropColor};
  font-family: 'Noto Sans KR', 'Malgun Gothic', sans-serif;
  -webkit-font-smoothing: antialiased;
}
${safeCss}
</style>
</head>
<body>${safeHtml}</body>
</html>`;

    const htmlPath = `${outPath}.render.html`;
    writeFileSync(htmlPath, doc, 'utf8');

    const win = new BrowserWindow({
      width: 640,
      height: 400,
      show: false,
      frame: false,
      useContentSize: true,
      enableLargerThanScreen: true,
      backgroundColor: backdropColor,
      webPreferences: {
        offscreen: true,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    let latestPaint = null;
    try {
      win.webContents.setFrameRate(30);
      win.webContents.on('paint', (_evt, _dirty, image) => {
        if (image && !image.isEmpty()) latestPaint = image;
      });

      await Promise.race([
        win.loadFile(htmlPath),
        new Promise((_resolve, reject) =>
          setTimeout(() => reject(new Error('Offscreen specimen load timed out')), 6000)
        ),
      ]);

      // Wait briefly for webfont paint stabilization
      await new Promise((r) => setTimeout(r, 450));

      let captured = null;
      try {
        captured = await win.webContents.capturePage({ x: 0, y: 0, width: 640, height: 400 });
      } catch {
        captured = null;
      }
      const finalImg = captured && !captured.isEmpty() ? captured : latestPaint;
      if (!finalImg || finalImg.isEmpty()) {
        return { ok: false, error: 'Captured image is empty' };
      }
      writeFileSync(outPath, finalImg.toPNG());
      return { ok: true, path: outPath };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      try {
        if (!win.isDestroyed()) win.destroy();
      } catch {
        // Ignore window destroy error
      }
      try {
        if (existsSync(htmlPath)) require('node:fs').rmSync(htmlPath, { force: true });
      } catch {
        // Ignore temp html cleanup error
      }
    }
  };

  const next = captureQueue.then(run, run);
  captureQueue = next.catch(() => {});
  return next;
}

let mainWindow = null;

async function createDesktopWindow() {
  activeWorkspaceDir = resolveInitialWorkspaceDir();
  syncActiveWorkspacePointer(activeWorkspaceDir, app.getPath('userData'));
  setVisualHelpers({ cropReferenceRegions, captureSpecimenPng });
  Menu.setApplicationMenu(null);

  const port = await startEmbeddedServer();
  const appUrl = process.env.GDT_DEV_SERVER_URL || `http://127.0.0.1:${port}`;

  mainWindow = new BrowserWindow({
    width: 1520,
    height: 940,
    minWidth: 1080,
    minHeight: 700,
    title: 'Game Design Tokens Studio',
    backgroundColor: '#f1f5f9',
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#ffffff',
      symbolColor: '#0f172a',
      height: 40,
    },
    webPreferences: {
      preload: resolve(electronDir, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  await mainWindow.loadURL(appUrl);
  console.log(`[gdt-desktop] Native window opened (${appUrl})`);
}

ipcMain.handle('gdt:get-workspace-info', () => ({
  dir: activeWorkspaceDir,
}));

ipcMain.handle('gdt:pick-workspace-folder', async () => {
  if (!mainWindow) return { canceled: true, dir: activeWorkspaceDir };
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '게임 프로젝트 워크스페이스 폴더 선택',
    defaultPath: activeWorkspaceDir,
    properties: ['openDirectory', 'createDirectory'],
  });
  if (result.canceled || !result.filePaths[0]) {
    return { canceled: true, dir: activeWorkspaceDir };
  }
  activeWorkspaceDir = resolve(result.filePaths[0]);
  syncActiveWorkspacePointer(activeWorkspaceDir, app.getPath('userData'));
  attachWatchers(activeWorkspaceDir);
  broadcastWorkspaceUpdate('workspace-switched');
  return { canceled: false, dir: activeWorkspaceDir };
});

ipcMain.handle('gdt:save-export-file', async (_evt, payload) => {
  if (!mainWindow) return { saved: false };
  const defaultName = String((payload && payload.defaultName) || 'GDTStyleTokens.h');
  const content = String((payload && payload.content) || '');
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '디자인 토큰 코드 파일 저장',
    defaultPath: resolve(activeWorkspaceDir, defaultName),
  });
  if (result.canceled || !result.filePath) return { saved: false };
  writeFileSync(result.filePath, content, 'utf8');
  return { saved: true, filePath: result.filePath };
});

ipcMain.handle('gdt:open-handoff-folder', async () => {
  const handoffDir = resolve(activeWorkspaceDir, 'design-handoff');
  mkdirSync(handoffDir, { recursive: true });
  await shell.openPath(handoffDir);
  return { ok: true, dir: handoffDir };
});

app.whenReady().then(createDesktopWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
