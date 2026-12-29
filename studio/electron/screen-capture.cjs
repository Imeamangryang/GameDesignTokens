/**
 * @gdt/studio — Offscreen 1600x900 capture of a Stage 04 screen, with basic runtime checks.
 * The document runs in the same kind of sandboxed iframe the Studio uses, in a session that can only
 * reach font hosts and, when the caller names the studio's local server, that server's asset files.
 */

const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const WIDTH = 1600;
const HEIGHT = 900;
/** A page captured at its own height comes as pictures of this height, so its text stays readable, up to a limit */
const PAGE_HEIGHT = 1200;
const MAX_HEIGHT = 8 * PAGE_HEIGHT;
const BACKDROP = '#5b5f66';
const FONT_HOSTS = new Set([
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.jsdelivr.net',
  'fastly.jsdelivr.net',
]);

const LOOPBACK_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\]):\d{1,5}$/;
const ASSET_FILE_PATH = /^\/api\/assets\/file\/[a-z0-9][a-z0-9-]*$/;

/** @param assetOrigin origin of the studio's local server, or undefined when the screen may use no assets */
function isAllowedRequest(details, assetOrigin) {
  const url = new URL(details.url);
  if (['data:', 'blob:', 'about:', 'devtools:'].includes(url.protocol)) return true;
  if (url.protocol === 'https:') return FONT_HOSTS.has(url.hostname);
  return (
    details.method === 'GET' &&
    LOOPBACK_ORIGIN.test(String(assetOrigin)) &&
    url.origin === assetOrigin &&
    ASSET_FILE_PATH.test(url.pathname)
  );
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

/** Runs inside the screen iframe: text cut off by its box, or controls outside the stage */
function findLayoutIssues(width, height) {
  const out = [];
  const label = (el) =>
    el.closest('[data-node-id]')?.getAttribute('data-node-id') || el.className?.toString().slice(0, 40) || el.tagName;
  const inScroller = (el) => {
    for (let p = el.parentElement; p && p.id !== 'gdt-stage-root'; p = p.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(p).overflow)) return true;
    }
    return false;
  };
  for (const el of document.querySelectorAll('#gdt-stage-root *')) {
    if (out.length >= 10) break;
    if (!(el instanceof HTMLElement) || el.closest('[data-gdt-backdrop]')) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
    if (!text) continue;
    const style = getComputedStyle(el);
    const clips = (overflow) => overflow === 'hidden' || overflow === 'clip';
    const cutSideways =
      clips(style.overflowX) && style.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2;
    const clamped = style.webkitLineClamp !== 'none';
    const cutBelow = clips(style.overflowY) && !clamped && el.scrollHeight > el.clientHeight + 4;
    if (cutSideways || cutBelow) {
      out.push(`글자가 잘립니다: "${text.slice(0, 24)}" (${label(el)})`);
      continue;
    }
    const r = el.getBoundingClientRect();
    if ((r.right > width + 2 || r.bottom > height + 2 || r.left < -2 || r.top < -2) && !inScroller(el)) {
      out.push(`화면 밖으로 나갑니다: "${text.slice(0, 24)}" (${label(el)})`);
    }
  }
  return out;
}

function createScreenCapture({ app, BrowserWindow, session }) {
  let queue = Promise.resolve();
  let captureSession = null;
  /** Captures run one at a time, so this belongs to the one in progress */
  let currentAssetOrigin;

  const getSession = () => {
    if (captureSession) return captureSession;
    captureSession = session.fromPartition('gdt-screen-capture');
    captureSession.webRequest.onBeforeRequest((details, done) => {
      done({ cancel: !isAllowedRequest(details, currentAssetOrigin) });
    });
    captureSession.setPermissionRequestHandler((_wc, _permission, done) => done(false));
    return captureSession;
  };

  /**
   * `fitHeight` captures the page at its own height, for pages that are not a fixed stage.
   * `uncapturedHeight` in the result is what was left out below the limit.
   */
  const run = async ({ documentHtml, outDir, actIds, assetOrigin, width = WIDTH, fitHeight = false }) => {
    let height = HEIGHT;
    let contentHeight = HEIGHT;
    if (!app.isReady()) return { ok: false, error: 'Electron app not ready' };
    mkdirSync(outDir, { recursive: true });
    currentAssetOrigin = assetOrigin;
    const win = new BrowserWindow({
      width,
      height,
      show: false,
      frame: false,
      useContentSize: true,
      enableLargerThanScreen: true,
      backgroundColor: BACKDROP,
      webPreferences: {
        offscreen: true,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        session: getSession(),
      },
    });
    const contents = win.webContents;
    contents.setAudioMuted(true);
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));

    const issues = [];
    const seen = new Set();
    const addIssue = (kind, message) => {
      if (seen.has(message)) return;
      seen.add(message);
      issues.push({ kind, message });
    };
    contents.on('console-message', (event) => {
      const text = String(event.message || '');
      if (/^Uncaught|^\[GDT Screen JS\]/.test(text)) addIssue('error', `스크립트 오류: ${text.slice(0, 300)}`);
    });

    const capture = async () => {
      await win.loadURL(
        `data:text/html;charset=utf-8,${encodeURIComponent(
          `<!DOCTYPE html><style>html,body{margin:0;overflow:hidden;background:${BACKDROP}}iframe{border:0;display:block}</style>`
        )}`
      );
      await contents.executeJavaScript(
        `new Promise((done) => {
          const f = document.createElement('iframe');
          f.setAttribute('sandbox', 'allow-scripts');
          f.width = ${width}; f.height = ${height};
          f.onload = () => done(true);
          f.srcdoc = ${JSON.stringify(documentHtml)};
          document.body.appendChild(f);
        })`
      );
      const shots = [];
      for (const actId of actIds) {
        if (actId !== 'default') {
          await contents.executeJavaScript(
            `document.querySelector('iframe').contentWindow.postMessage(${JSON.stringify({
              __gdtParent: true,
              type: 'gdt:set-act',
              actId,
            })}, '*')`
          );
        }
        // Let web fonts and entry animations settle
        await delay(1800);
        const frame = contents.mainFrame.frames[0];
        if (frame && fitHeight) {
          contentHeight = Math.max(HEIGHT, await frame.executeJavaScript('document.documentElement.scrollHeight'));
          height = Math.min(contentHeight, MAX_HEIGHT);
          win.setContentSize(width, height);
          await contents.executeJavaScript(`document.querySelector('iframe').height = ${height}`);
          await frame.executeJavaScript('new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))');
        }
        if (frame) {
          const found = await frame.executeJavaScript(`(${findLayoutIssues})(${width}, ${contentHeight})`);
          for (const message of found) addIssue('layout', message);
        }
        const pageHeight = fitHeight ? PAGE_HEIGHT : height;
        for (let y = 0; y < height; y += pageHeight) {
          const size = { width, height: Math.min(pageHeight, height - y) };
          const image = await contents.capturePage({ x: 0, y, ...size });
          if (image.isEmpty()) throw new Error('Captured image is empty');
          const path = join(outDir, `render-${shots.length + 1}.png`);
          writeFileSync(path, image.resize(size).toPNG());
          shots.push({ actId, path });
        }
      }
      return { ok: true, shots, issues, uncapturedHeight: contentHeight - height };
    };

    let timer;
    try {
      return await Promise.race([
        capture(),
        new Promise((_resolve, reject) => {
          timer = setTimeout(() => reject(new Error('화면 렌더링 시간이 초과되었습니다')), 30000 + actIds.length * 3000);
        }),
      ]);
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    } finally {
      clearTimeout(timer);
      if (!win.isDestroyed()) win.destroy();
    }
  };

  return (options) => {
    const next = queue.then(() => run(options));
    queue = next.catch(() => {});
    return next;
  };
}

module.exports = { createScreenCapture, isAllowedRequest };
