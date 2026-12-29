import { existsSync, mkdirSync, readdirSync, readFileSync, watch, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const studioDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(studioDir, '..');
const require = createRequire(import.meta.url);
const aiBridge = require('./electron/ai-bridge.cjs') as {
  cancelActiveAiTasks: (jobId?: string | null) => number;
  detectLocalClis: () => unknown[];
  getAiCliJob: (jobId: string) => Record<string, unknown> | null;
  resolveMcpSetup: (wsDir: string, appRoot: string) => unknown;
  runAiCliTask: (opts: {
    cliId: string;
    task: string;
    workspaceDir: string;
    payload: unknown;
    onProgress?: (info: Record<string, unknown>) => void;
  }) => Promise<{ ok: boolean; [k: string]: unknown }>;
  startAiCliJob: (opts: {
    cliId: string;
    task: string;
    workspaceDir: string;
    payload: unknown;
    onProgress?: (info: Record<string, unknown>) => void;
    onComplete?: (done: Record<string, unknown>) => void;
  }) => { ok: boolean; jobId: string; status: string; startedAt: number };
};

function readWorkspaceOverlay() {
  const overlay: {
    compounds: Record<string, unknown>;
    screens: Record<string, unknown>;
    recipes: Record<string, unknown>;
  } = { compounds: {}, screens: {}, recipes: {} };

  const wsDir = resolve(repoRoot, 'gdt-workspace');
  if (!existsSync(wsDir)) return overlay;

  const readKind = (sub: 'compounds' | 'screens' | 'recipes') => {
    const dir = resolve(wsDir, sub);
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.json')) continue;
      try {
        const obj = JSON.parse(readFileSync(resolve(dir, f), 'utf8')) as { id?: string };
        if (obj && typeof obj.id === 'string') {
          overlay[sub][obj.id] = obj;
        }
      } catch {
        // Ignore partial writes
      }
    }
  };

  readKind('compounds');
  readKind('screens');
  readKind('recipes');
  return overlay;
}

function gdtLocalWorkspacePlugin(): Plugin {
  const projectPath = resolve(repoRoot, 'gdt.project.json');
  const feedbackPath = resolve(repoRoot, 'ui-feedback.json');
  const workspaceCustomDir = resolve(repoRoot, 'gdt-workspace');
  const handoffDir = resolve(repoRoot, 'design-handoff');

  return {
    name: 'gdt-local-workspace-sync',
    configureServer(server) {
      const clients = new Set<import('node:http').ServerResponse>();

      const broadcast = (event: string, payload: unknown) => {
        const msg = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
        for (const res of clients) {
          res.write(msg);
        }
      };

      let debounceTimer: ReturnType<typeof setTimeout> | null = null;
      const notifyChange = (filename: string | null) => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          broadcast('workspace-updated', { file: filename ?? 'workspace', at: Date.now() });
        }, 65);
      };

      try {
        watch(repoRoot, { persistent: false }, (_eventType, filename) => {
          if (
            filename === 'gdt.project.json' ||
            filename === 'ui-feedback.json' ||
            (filename && filename.startsWith('gdt-workspace'))
          ) {
            notifyChange(filename);
          }
        });
      } catch {
        // Ignore watch unsupported errors
      }

      try {
        mkdirSync(workspaceCustomDir, { recursive: true });
        watch(workspaceCustomDir, { persistent: false, recursive: true }, (_evt, filename) => {
          notifyChange(filename ? `gdt-workspace/${filename}` : 'gdt-workspace');
        });
      } catch {
        // Ignore recursive watch unsupported errors
      }

      server.middlewares.use('/api/events', (req, res) => {
        req.setTimeout(0);
        res.setTimeout(0);
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        });
        res.write(`event: connected\ndata: {"ok":true}\n\n`);
        clients.add(res);
        const keepAlive = setInterval(() => {
          try {
            res.write(': keepalive\n\n');
          } catch {
            clearInterval(keepAlive);
          }
        }, 15000);
        req.on('close', () => {
          clearInterval(keepAlive);
          clients.delete(res);
        });
      });

      server.middlewares.use('/api/ai/status', (req, res) => {
        if (req.method !== 'GET') {
          res.writeHead(405);
          res.end();
          return;
        }
        const clis = aiBridge.detectLocalClis();
        const mcp = aiBridge.resolveMcpSetup(repoRoot, repoRoot);
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, clis, mcp }));
      });

      server.middlewares.use('/api/ai/start', (req, res) => {
        if (req.method !== 'POST') {
          res.writeHead(405);
          res.end();
          return;
        }
        let body = '';
        req.on('data', (chunk) => {
          body += String(chunk);
        });
        req.on('end', () => {
          try {
            const parsed = JSON.parse(body) as {
              cliId: string;
              task: string;
              payload: unknown;
            };
            const started = aiBridge.startAiCliJob({
              cliId: parsed.cliId,
              task: parsed.task,
              workspaceDir: repoRoot,
              payload: parsed.payload,
              onProgress: (info: Record<string, unknown>) => {
                broadcast('ai-progress', { ...info, at: Date.now() });
              },
              onComplete: (done: Record<string, unknown>) => {
                broadcast('ai-job-done', { ...done, at: Date.now() });
              },
            });
            res.writeHead(202, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify(started));
          } catch (err) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
      });

      server.middlewares.use('/api/ai/job', (req, res) => {
        if (req.method !== 'GET') {
          res.writeHead(405);
          res.end();
          return;
        }
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        const jobId = reqUrl.searchParams.get('id') || '';
        const job = aiBridge.getAiCliJob(jobId);
        if (!job) {
          res.writeHead(404, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify({ ok: false, error: '작업을 찾을 수 없습니다.' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(job));
      });

      server.middlewares.use('/api/ai/run', (req, res) => {
        if (req.method !== 'POST') {
          res.writeHead(405);
          res.end();
          return;
        }
        req.setTimeout(0);
        res.setTimeout(0);
        let body = '';
        req.on('data', (chunk) => {
          body += String(chunk);
        });
        req.on('end', () => {
          void (async () => {
            try {
              const parsed = JSON.parse(body) as {
                cliId: string;
                task: string;
                payload: unknown;
              };
              const result = await aiBridge.runAiCliTask({
                cliId: parsed.cliId,
                task: parsed.task,
                workspaceDir: repoRoot,
                payload: parsed.payload,
                onProgress: (info: Record<string, unknown>) => {
                  broadcast('ai-progress', { ...info, at: Date.now() });
                },
              });
              res.writeHead(result.ok ? 200 : 500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify(result));
            } catch (err) {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: false, error: String(err) }));
            }
          })();
        });
      });

      server.middlewares.use('/api/ai/cancel', (req, res) => {
        if (req.method !== 'POST') {
          res.writeHead(405);
          res.end();
          return;
        }
        let body = '';
        req.on('data', (chunk) => {
          body += String(chunk);
        });
        req.on('end', () => {
          let jobId: string | null = null;
          try {
            const parsed = body ? (JSON.parse(body) as { jobId?: string }) : null;
            if (parsed && typeof parsed.jobId === 'string') jobId = parsed.jobId;
          } catch {
            // Ignore malformed cancel body
          }
          const canceledCount = aiBridge.cancelActiveAiTasks(jobId);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, canceledCount }));
        });
      });

      server.middlewares.use('/api/references/', (req, res) => {
        const raw = (req.url ?? '').split('?')[0] ?? '';
        const refName = decodeURIComponent(raw.replace(/^\/+/, '')).replace(/[^a-zA-Z0-9._-]/g, '');
        const refFile = resolve(workspaceCustomDir, 'references', refName);
        if (!refName || !existsSync(refFile)) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const lower = refName.toLowerCase();
        const refMime =
          lower.endsWith('.jpg') || lower.endsWith('.jpeg')
            ? 'image/jpeg'
            : lower.endsWith('.webp')
              ? 'image/webp'
              : lower.endsWith('.gif')
                ? 'image/gif'
                : 'image/png';
        res.writeHead(200, { 'Content-Type': refMime, 'Cache-Control': 'no-store' });
        res.end(readFileSync(refFile));
      });

      const draftSessionPath = resolve(workspaceCustomDir, 'draft-session.json');

      server.middlewares.use('/api/workspace', (req, res) => {
        if (req.method === 'GET') {
          const hasExistingProject = existsSync(projectPath);
          const project = hasExistingProject
            ? JSON.parse(readFileSync(projectPath, 'utf8'))
            : null;
          const feedback = existsSync(feedbackPath)
            ? JSON.parse(readFileSync(feedbackPath, 'utf8'))
            : null;
          let draftSession: unknown = null;
          if (existsSync(draftSessionPath)) {
            try {
              draftSession = JSON.parse(readFileSync(draftSessionPath, 'utf8'));
            } catch {
              draftSession = null;
            }
          }
          const overlay = readWorkspaceOverlay();
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              localMode: true,
              hasExistingProject,
              workspaceDir: repoRoot,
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
              const parsed = JSON.parse(body) as {
                project?: unknown;
                feedback?: unknown;
                draftSession?: unknown;
                referenceUpload?: { fileName: string; dataBase64: string };
                handoffFiles?: Record<string, string>;
                customArtifact?: {
                  kind: 'compounds' | 'screens' | 'recipes';
                  id: string;
                  spec: unknown;
                };
              };
              let referencePath: string | undefined;
              let previewUrl: string | undefined;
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
              if (parsed.referenceUpload?.fileName && parsed.referenceUpload?.dataBase64) {
                const safeName = parsed.referenceUpload.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
                const refsDir = resolve(workspaceCustomDir, 'references');
                mkdirSync(refsDir, { recursive: true });
                writeFileSync(
                  resolve(refsDir, safeName),
                  Buffer.from(parsed.referenceUpload.dataBase64, 'base64')
                );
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
                writeFileSync(targetFile, JSON.stringify(parsed.customArtifact.spec, null, 2) + '\n', 'utf8');
              }
              if (parsed.handoffFiles) {
                mkdirSync(handoffDir, { recursive: true });
                for (const [name, content] of Object.entries(parsed.handoffFiles)) {
                  const dest = resolve(handoffDir, name);
                  mkdirSync(dirname(dest), { recursive: true });
                  writeFileSync(dest, content, 'utf8');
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

        res.writeHead(405);
        res.end();
      });
    },
  };
}

export default defineConfig({
  root: studioDir,
  base: './',
  plugins: [gdtLocalWorkspacePlugin()],
  resolve: {
    alias: {
      '@gdt/schema': resolve(repoRoot, 'packages/schema/src/index.ts'),
      '@gdt/core': resolve(repoRoot, 'packages/core/src/index.ts'),
      '@gdt/director': resolve(repoRoot, 'packages/director/src/index.ts'),
      '@gdt/renderer-web': resolve(repoRoot, 'packages/renderer-web/src/index.ts'),
      '@gdt/handoff': resolve(repoRoot, 'packages/handoff/src/index.ts'),
    },
  },
  server: {
    port: 5177,
    strictPort: false,
  },
  build: {
    outDir: resolve(studioDir, 'dist'),
    emptyOutDir: true,
  },
});
