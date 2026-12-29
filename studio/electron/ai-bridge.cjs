/**
 * @gdt/studio — Shared Local AI CLI Runner & External MCP Setup Bridge
 * Used by both Electron desktop main.cjs and Vite dev server so local AI CLIs
 * (claude, codex, gemini) and external MCP agents work identically in dev and .exe.
 */

const { execFileSync, spawn } = require('node:child_process');
const {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} = require('node:fs');
const { homedir, tmpdir } = require('node:os');
const { basename, dirname, extname, join, resolve } = require('node:path');

let visualHelpers = {
  cropReferenceRegions: null,
  captureSpecimenPng: null,
};

function setVisualHelpers(helpers) {
  if (!helpers || typeof helpers !== 'object') return;
  if (typeof helpers.cropReferenceRegions === 'function') {
    visualHelpers.cropReferenceRegions = helpers.cropReferenceRegions;
  }
  if (typeof helpers.captureSpecimenPng === 'function') {
    visualHelpers.captureSpecimenPng = helpers.captureSpecimenPng;
  }
}

const CLI_DEFS = [
  {
    id: 'claude',
    label: 'Claude Code CLI',
    bin: 'claude',
    winFallbacks: [join(homedir(), '.local', 'bin', 'claude.exe')],
  },
  {
    id: 'codex',
    label: 'OpenAI Codex CLI',
    bin: 'codex',
    winFallbacks: [
      join(process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'Programs', 'OpenAI', 'Codex', 'bin', 'codex.exe'),
    ],
  },
  {
    id: 'gemini',
    label: 'Gemini CLI',
    bin: 'gemini',
    winFallbacks: [],
  },
];

function findExecutable(bin, winFallbacks = []) {
  const isWin = process.platform === 'win32';
  try {
    const out = execFileSync(isWin ? 'where' : 'which', [bin], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
    });
    const lines = out
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length > 0) {
      // On Windows, prefer .exe or .cmd over extensionless POSIX shims
      const preferred =
        lines.find((l) => /\.(exe|cmd|bat)$/i.test(l)) || lines[0];
      return preferred;
    }
  } catch {
    // Not in PATH; try known user install paths
  }
  if (isWin) {
    for (const candidate of winFallbacks) {
      if (candidate && existsSync(candidate)) return candidate;
    }
  }
  return null;
}

function detectLocalClis() {
  return CLI_DEFS.map((def) => {
    const commandPath = findExecutable(def.bin, def.winFallbacks);
    return {
      id: def.id,
      label: def.label,
      available: Boolean(commandPath),
      commandPath: commandPath || undefined,
    };
  });
}

function getAppConfigDir(explicitUserDataDir) {
  if (explicitUserDataDir) return explicitUserDataDir;
  if (process.platform === 'win32' && process.env.APPDATA) {
    return join(process.env.APPDATA, 'GameDesignTokensStudio');
  }
  if (process.platform === 'darwin') {
    return join(homedir(), 'Library', 'Application Support', 'GameDesignTokensStudio');
  }
  return join(homedir(), '.config', 'GameDesignTokensStudio');
}

function syncActiveWorkspacePointer(workspaceDir, userDataDir) {
  try {
    const cfgDir = getAppConfigDir(userDataDir);
    mkdirSync(cfgDir, { recursive: true });
    writeFileSync(
      join(cfgDir, 'active-workspace.json'),
      JSON.stringify({ workspaceDir: resolve(workspaceDir), updatedAt: new Date().toISOString() }, null, 2) + '\n',
      'utf8'
    );
  } catch {
    // Non-fatal
  }
}

function resolveMcpSetup(workspaceDir, appRootDir, userDataDir) {
  syncActiveWorkspacePointer(workspaceDir, userDataDir);
  const cfgDir = getAppConfigDir(userDataDir);

  // 1. Packaged .exe bundled single-file MCP server -> copy to persistent userData path
  const bundledMcp = resolve(appRootDir, 'mcp', 'gdt-mcp.cjs');
  const devMcp = resolve(appRootDir, 'packages', 'mcp', 'dist', 'server.js');
  const parentDevMcp = resolve(appRootDir, '..', 'packages', 'mcp', 'dist', 'server.js');

  let mcpServerPath = devMcp;
  if (existsSync(bundledMcp)) {
    const persistentMcp = join(cfgDir, 'mcp', 'gdt-mcp.cjs');
    try {
      mkdirSync(dirname(persistentMcp), { recursive: true });
      const shouldCopy =
        !existsSync(persistentMcp) ||
        statSync(bundledMcp).mtimeMs > statSync(persistentMcp).mtimeMs ||
        statSync(bundledMcp).size !== statSync(persistentMcp).size;
      if (shouldCopy) copyFileSync(bundledMcp, persistentMcp);
      mcpServerPath = persistentMcp;
    } catch {
      mcpServerPath = bundledMcp;
    }
  } else if (existsSync(devMcp)) {
    mcpServerPath = devMcp;
  } else if (existsSync(parentDevMcp)) {
    mcpServerPath = parentDevMcp;
  }

  const normalizedMcp = mcpServerPath.replace(/\\/g, '/');
  const normalizedWs = resolve(workspaceDir).replace(/\\/g, '/');
  const claudeAddCommand = `claude mcp add gdt -- node "${normalizedMcp}" --workspace "${normalizedWs}"`;
  const mcpJsonConfig = JSON.stringify(
    {
      mcpServers: {
        gdt: {
          command: 'node',
          args: [normalizedMcp, '--workspace', normalizedWs],
        },
      },
    },
    null,
    2
  );

  return {
    workspaceDir: resolve(workspaceDir),
    workspaceName: basename(resolve(workspaceDir)),
    mcpServerPath: normalizedMcp,
    mcpAvailable: existsSync(mcpServerPath),
    claudeAddCommand,
    mcpJsonConfig,
  };
}

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();
  const candidates = [];

  // 1. Direct JSON
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    candidates.push(trimmed);
  }
  // 2. Fenced ```json ... ``` blocks
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
  let match;
  while ((match = fenceRegex.exec(trimmed)) !== null) {
    if (match[1]) candidates.push(match[1].trim());
  }
  // 3. Outermost { ... }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }

  for (const cand of candidates) {
    try {
      return JSON.parse(cand);
    } catch {
      // Try next candidate
    }
  }
  return null;
}

const activeChildren = new Set();
const canceledJobIds = new Set();

function killChildProcess(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32' && child.pid) {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
        windowsHide: true,
        stdio: 'ignore',
      });
    }
  } catch {
    // Fallback to direct kill below
  }
  try {
    child.kill();
  } catch {
    // Ignore kill error
  }
}

function cancelActiveAiTasks(jobId = null) {
  if (jobId) canceledJobIds.add(jobId);
  let count = 0;
  for (const entry of activeChildren) {
    if (jobId && entry.jobId && entry.jobId !== jobId) continue;
    entry.canceled = true;
    killChildProcess(entry.child);
    count += 1;
  }
  return count;
}

function formatElapsedKo(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return min > 0 ? `${min}분 ${sec}초` : `${sec}초`;
}

function detectStreamSectionLabel(text) {
  if (!text) return null;
  if (text.includes('<<<JS>>>')) return 'JS 인터랙션 작성 중';
  if (text.includes('<<<CSS>>>')) return 'CSS 스타일 작성 중';
  if (text.includes('<<<HTML>>>')) return 'HTML 구조 작성 중';
  if (text.includes('<<<META>>>')) return '화면 메타 작성 중';
  return null;
}

function spawnCliCommand(
  cliId,
  commandPath,
  promptText,
  workspaceDir,
  imagePaths = [],
  timeoutMs = 240000,
  effort = null,
  onProgress = null,
  jobId = null
) {
  return new Promise((resolvePromise) => {
    const startMs = Date.now();
    const isCmd = /\.(cmd|bat)$/i.test(commandPath);
    // Run inside an isolated empty temp directory so Claude/Codex never spend time
    // loading project CLAUDE.md, git history, or exploring workspace files.
    const tempDir = mkdtempSync(join(tmpdir(), `gdt-${cliId}-`));
    let codexOutFile = null;

    const validImages = (Array.isArray(imagePaths) ? imagePaths : []).filter(
      (p) => typeof p === 'string' && p.length > 0 && existsSync(p)
    );

    let args = [];
    if (cliId === 'claude') {
      args = [
        '-p',
        '--output-format',
        'stream-json',
        '--verbose',
        '--include-partial-messages',
        '--no-session-persistence',
        '--strict-mcp-config',
      ];
      if (effort) {
        args.push('--effort', effort);
      }
      if (validImages.length > 0) {
        args.push('--tools', 'Read', '--allowedTools', 'Read');
        const readDirs = new Set();
        const wsCustomDir = resolve(workspaceDir, 'gdt-workspace');
        if (existsSync(wsCustomDir)) readDirs.add(wsCustomDir);
        for (const img of validImages) {
          const d = dirname(resolve(img));
          if (existsSync(d)) readDirs.add(d);
        }
        for (const d of readDirs) {
          args.push('--add-dir', d);
        }
      } else {
        // Pure single-turn generation: zero tool boot, zero multi-turn latency
        args.push('--tools', '');
      }
    } else if (cliId === 'codex') {
      codexOutFile = join(tempDir, 'last-message.txt');
      args = [
        'exec',
        '--ignore-user-config',
        '--ignore-rules',
        '--skip-git-repo-check',
        '--ephemeral',
        '--sandbox',
        'read-only',
        '--json',
        '-c',
        'approval_policy="never"',
        '-o',
        codexOutFile,
      ];
      if (effort) {
        args.push('-c', `model_reasoning_effort="${effort}"`);
      }
      for (const img of validImages) {
        args.push('-i', img);
      }
      args.push('-');
    } else if (cliId === 'gemini') {
      if (validImages.length > 0) {
        const atRefs = [];
        for (let i = 0; i < validImages.length; i++) {
          const ext = extname(validImages[i]).toLowerCase() || '.png';
          const localName = `img-${i + 1}${ext}`;
          try {
            copyFileSync(validImages[i], join(tempDir, localName));
            atRefs.push(`@${localName}`);
          } catch {
            // Skip unreadable image
          }
        }
        const promptArg = atRefs.length > 0
          ? `Inspect ${atRefs.join(' ')} carefully in exact order, then follow all instructions provided on stdin and output ONLY the requested format.`
          : 'Follow the instructions provided on stdin and output only the requested format.';
        args = ['-p', promptArg];
      } else {
        args = ['-p', 'Follow the instructions provided on stdin and output only the requested format.'];
      }
    } else {
      try {
        rmSync(tempDir, { recursive: true, force: true });
      } catch {
        // Ignore
      }
      resolvePromise({ ok: false, error: `지원하지 않는 CLI: ${cliId}`, durationMs: 0 });
      return;
    }

    const child = spawn(commandPath, args, {
      cwd: tempDir,
      shell: isCmd,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env },
    });

    const tracker = { child, canceled: false, jobId };
    activeChildren.add(tracker);

    let stdout = '';
    let stderr = '';
    let settled = false;
    let jsonLineBuf = '';
    let codexLastMessage = '';
    let codexErrorText = '';
    let claudeStreamedText = '';
    let claudeAssistantText = '';
    let claudeResultText = '';
    let claudeErrorText = '';
    let lastProgressAt = 0;
    let latestDetail = 'AI 세션 시작 중';

    // Idle watchdog resets whenever CLI streams output/events; safety ceiling prevents infinite zombies
    const idleTimeoutMs = Math.max(180000, timeoutMs);
    const maxTotalTimeoutMs = Math.max(1200000, idleTimeoutMs * 2);
    let idleTimer = null;

    const cleanup = () => {
      activeChildren.delete(tracker);
      if (tempDir) {
        try {
          rmSync(tempDir, { recursive: true, force: true });
        } catch {
          // Ignore temp cleanup
        }
      }
    };

    const emitProgress = (detail, force = false) => {
      if (detail) latestDetail = detail;
      if (typeof onProgress !== 'function') return;
      const now = Date.now();
      if (!force && now - lastProgressAt < 750) return;
      lastProgressAt = now;
      const elapsedMs = now - startMs;
      const textBytes =
        cliId === 'claude'
          ? claudeStreamedText.length || claudeResultText.length
          : cliId === 'codex'
            ? codexLastMessage.length
            : stdout.length;
      try {
        onProgress({
          detail: `${latestDetail} · ${formatElapsedKo(elapsedMs)}`,
          rawDetail: latestDetail,
          elapsedMs,
          bytes: textBytes,
        });
      } catch {
        // Ignore progress listener error
      }
    };

    const heartbeatTimer = setInterval(() => {
      if (settled) return;
      emitProgress(latestDetail, true);
    }, 5000);

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearInterval(heartbeatTimer);
      if (idleTimer) clearTimeout(idleTimer);
      clearTimeout(maxTimer);
      cleanup();
      resolvePromise({ ...result, durationMs: Date.now() - startMs });
    };

    const resetIdleWatchdog = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        killChildProcess(child);
        finish({
          ok: false,
          error: `${cliId} CLI가 ${Math.round(idleTimeoutMs / 1000)}초 동안 응답 신호가 없어 중단되었습니다.`,
        });
      }, idleTimeoutMs);
    };

    const maxTimer = setTimeout(() => {
      killChildProcess(child);
      finish({
        ok: false,
        error: `${cliId} CLI 전체 작업 시간이 한도(${Math.round(maxTotalTimeoutMs / 1000)}초)를 초과했습니다.`,
      });
    }, maxTotalTimeoutMs);

    resetIdleWatchdog();

    const handleClaudeJsonLine = (trimmed) => {
      if (!trimmed.startsWith('{')) return;
      try {
        const ev = JSON.parse(trimmed);
        if (ev.type === 'system') {
          emitProgress('AI 세션 연결됨', true);
        } else if (ev.type === 'stream_event' && ev.event) {
          const se = ev.event;
          if (se.type === 'content_block_start') {
            if (se.content_block?.type === 'thinking') {
              emitProgress('AI 추론 중', true);
            } else if (se.content_block?.type === 'text') {
              emitProgress('응답 작성 시작', true);
            }
          } else if (se.type === 'content_block_delta' && se.delta) {
            if (se.delta.type === 'thinking_delta') {
              emitProgress('AI 추론 중');
            } else if (se.delta.type === 'text_delta' && typeof se.delta.text === 'string') {
              claudeStreamedText += se.delta.text;
              const secLabel = detectStreamSectionLabel(claudeStreamedText) || '응답 작성 중';
              const kb = Math.max(1, Math.round(Buffer.byteLength(claudeStreamedText, 'utf8') / 1024));
              emitProgress(`${secLabel} (${kb}KB)`);
            }
          }
        } else if (ev.type === 'assistant' && Array.isArray(ev.message?.content)) {
          const joined = ev.message.content
            .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
            .map((b) => b.text)
            .join('');
          if (joined) {
            claudeAssistantText = joined;
            const secLabel = detectStreamSectionLabel(joined) || '응답 수신 중';
            const kb = Math.max(1, Math.round(Buffer.byteLength(joined, 'utf8') / 1024));
            emitProgress(`${secLabel} (${kb}KB)`);
          }
        } else if (ev.type === 'result') {
          if (typeof ev.result === 'string' && ev.result.trim()) {
            claudeResultText = ev.result;
          }
          if (ev.is_error) {
            claudeErrorText =
              typeof ev.result === 'string' && ev.result.trim()
                ? ev.result.trim()
                : 'Claude CLI가 오류를 반환했습니다.';
          } else {
            emitProgress('응답 수신 완료', true);
          }
        }
      } catch {
        // Ignore non-JSON stdout lines
      }
    };

    const handleCodexJsonLine = (trimmed) => {
      if (!trimmed.startsWith('{')) return;
      try {
        const ev = JSON.parse(trimmed);
        if (ev.type === 'thread.started') {
          emitProgress('AI 세션 연결됨', true);
        } else if (ev.type === 'turn.started') {
          emitProgress('AI 추론 및 작성 중', true);
        } else if (ev.type === 'item.started' || ev.type === 'item.updated' || ev.type === 'item.completed') {
          const item = ev.item;
          if (item?.type === 'reasoning') {
            emitProgress('AI 추론 중');
          } else if (item?.type === 'agent_message' && typeof item.text === 'string') {
            codexLastMessage = item.text;
            const secLabel = detectStreamSectionLabel(item.text);
            if (ev.type === 'item.completed') {
              emitProgress('응답 수신 완료', true);
            } else {
              const kb = Math.max(1, Math.round(Buffer.byteLength(item.text, 'utf8') / 1024));
              emitProgress(`${secLabel || '응답 작성 중'} (${kb}KB)`);
            }
          }
        } else if (ev.type === 'error' || ev.type === 'turn.failed') {
          const msg = ev.error?.message || ev.message || '';
          if (msg) codexErrorText = String(msg);
        }
      } catch {
        // Ignore non-JSON stdout lines
      }
    };

    child.stdout.on('data', (chunk) => {
      const str = String(chunk);
      stdout += str;
      resetIdleWatchdog();

      if (cliId === 'claude' || cliId === 'codex') {
        jsonLineBuf += str;
        const lines = jsonLineBuf.split(/\r?\n/);
        jsonLineBuf = lines.pop() || '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          if (cliId === 'claude') handleClaudeJsonLine(trimmed);
          else handleCodexJsonLine(trimmed);
        }
      } else {
        const secLabel = detectStreamSectionLabel(stdout) || '응답 수신 중';
        emitProgress(`${secLabel} (${Math.max(1, Math.round(stdout.length / 1024))}KB)`);
      }
    });
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
      resetIdleWatchdog();
    });
    child.on('error', (err) => {
      finish({ ok: false, error: `${cliId} 실행 실패: ${err.message}` });
    });
    child.on('close', (code) => {
      if (tracker.canceled) {
        finish({ ok: false, canceled: true, error: 'AI 요청이 사용자에 의해 취소되었습니다.' });
        return;
      }
      if ((cliId === 'claude' || cliId === 'codex') && jsonLineBuf.trim()) {
        if (cliId === 'claude') handleClaudeJsonLine(jsonLineBuf.trim());
        else handleCodexJsonLine(jsonLineBuf.trim());
      }
      let outputText = stdout.trim();
      if (cliId === 'claude') {
        outputText = (claudeResultText || claudeAssistantText || claudeStreamedText || stdout).trim();
      } else if (cliId === 'codex') {
        if (codexLastMessage) outputText = codexLastMessage.trim();
        if (codexOutFile && existsSync(codexOutFile)) {
          try {
            const fromFile = readFileSync(codexOutFile, 'utf8').trim();
            if (fromFile) outputText = fromFile;
          } catch {
            // Keep parsed stdout
          }
        }
      }
      if (code !== 0 || (cliId === 'claude' && claudeErrorText && !outputText)) {
        finish({
          ok: false,
          error:
            claudeErrorText ||
            codexErrorText ||
            stderr.trim() ||
            outputText.replace(/\s+/g, ' ').slice(0, 220) ||
            `${cliId} CLI가 종료 코드 ${code}로 실패했습니다. 터미널에서 로그인 상태를 확인해 주세요.`,
        });
        return;
      }
      finish({ ok: true, rawText: outputText, stderr: stderr.trim() });
    });

    try {
      child.stdin.write(promptText, 'utf8');
      child.stdin.end();
    } catch (err) {
      finish({ ok: false, error: `stdin 전송 실패: ${err.message}` });
    }
  });
}

const DRAFT_SLOTS = [
  {
    letter: 'A',
    idSuffix: 'a',
    role: 'canonical',
    criticMode: 'canonical',
    angle:
      '정통 기준안 — UI 스타일 계약서와 레퍼런스 크롬의 색감·테두리 적층·광택·실루엣·타이포 문법을 가장 충실하게 1:1 구현한 대표 시안',
    keepRule:
      'uiPalette, frameStack, materialAndLight, componentRecipes를 레퍼런스 원형에 가장 가깝게 정통 1:1로 구현합니다.',
    divergeRules: [
      '색상·명도: 계약서의 기본 uiPalette 명도 극성(라이트/다크)과 주강조·보조강조 비율을 원형 그대로 유지합니다.',
      '형태·장식: 계약서에 정의된 코너 곡률/챔퍼, 외곽 키라인, 코너 장식, 하단 베벨 립을 정석 비율로 구현합니다.',
      '재질·깊이: 레퍼런스 특유의 광택/질감/그림자 깊이를 과장하거나 생략하지 않고 정직하게 재현합니다.',
    ],
    layoutBlueprint:
      '클래식 균형 윈도우 구도 — 상단 타이틀바 + 가로 탭 스트립 + 좌측(게이지 2종 + 컴팩트 정보 카드) / 우측(2x2 슬롯 그리드 + 토글 + 하단 액션 버튼 행) 2컬럼 대칭 배치.',
  },
  {
    letter: 'B',
    idSuffix: 'b',
    role: 'refined',
    criticMode: 'preserve-variation',
    angle:
      '경량 · 고밀도 모던 정제안 — 핵심 키라인·색상 DNA는 유지하되 과한 장식과 베벨 부피를 덜어내고 고대비·컴팩트 정보 밀도로 현대화한 시안',
    keepRule:
      '핵심 키라인 언어, 서체 정체성, 주강조 색상 계열 및 forbiddenAntiPatterns 금지 원칙은 유지합니다.',
    divergeRules: [
      '색상·명도: A안 대비 표면 채도를 한 톤 정제(더 깔끔한 중립 톤)하고 경계선·텍스트·활성 포인트의 명도 대비를 뚜렷하게 높입니다.',
      '형태·장식: A안보다 코너 반경/테두리 두께/하단 립을 슬림하게 줄이고(장식 최소 또는 정밀 미세 마커만 유지), 샤프하고 현대적인 실루엣으로 정제합니다.',
      '재질·깊이: 무거운 광택·두꺼운 그림자를 절반 이하로 절제하고 플랫~로우베벨의 산뜻한 레이어 분리와 고시인성 상태 구분에 집중합니다.',
    ],
    layoutBlueprint:
      '컴팩트 모던 HUD/인스펙터 구도 — 상단 슬림 통합 헤더(좌측 타이틀 + 우측 인라인 세그먼트 탭·카운터 배지) + 중간 가로 4슬롯 스트립과 조밀한 2단 게이지/정보 바 + 하단 슬림 액션 푸터.',
  },
  {
    letter: 'C',
    idSuffix: 'c',
    role: 'crafted',
    criticMode: 'preserve-variation',
    angle:
      '장식 · 재질 · 입체감 극대화안 — 핵심 조형 문법 위에서 다중 림·베벨 깊이·표면 질감·광택·코너 장식과 손맛을 최고 수준으로 끌어올린 시안',
    keepRule:
      '핵심 스타일 패밀리와 서체 성격, forbiddenAntiPatterns 금지 원칙을 지키면서 조형 밀도와 재질 공예를 극대화합니다.',
    divergeRules: [
      '색상·명도: A안과 같은 계열이지만 명암 스펙트럼을 더 풍부하게(더 깊은 인셋 웰 음영 + 더 밝은 림 하이라이트 + 보조 메탈/글로우 포인트) 확장합니다.',
      '형태·장식: A안보다 뚜렷한 이중/삼중 보더 적층, 굵은 하단 베벨 립(또는 깊은 하드 섀도우), 눈에 띄는 인라인 SVG 코너 장식과 장식 구분선을 적극 구현합니다.',
      '재질·깊이: 표면 패턴/텍스처, 선명한 그라데이션 광택 브레이크, 깊게 파인 슬롯 소켓과 촉각적인 버튼 입체감을 한눈에 확연히 다르게 끌어올립니다.',
    ],
    layoutBlueprint:
      '여유로운 쇼케이스 · 공예 프레임 구도 — 존재감 큰 장식형 상단 크레스트 헤더 + 돌출/베벨 탭 + 넉넉한 여백 속에 좌측 히어로 정보 카드·굵은 게이지, 우측 깊게 파인 4슬롯 소켓 박스 + 묵직한 주 액션 CTA 강조.',
  },
  {
    letter: 'D',
    idSuffix: 'd',
    role: 'contrast',
    criticMode: 'preserve-variation',
    angle:
      '명도/배색 반전 · 대담한 실루엣 변주안 — 핵심 프레임 문법과 타이포 정체성은 계승하되 표면 명도 극성(라이트↔다크) 또는 주/보조 강조 배색을 과감히 반전하고 비대칭 구도로 변주한 시안',
    keepRule:
      '이 게임만의 프레임 적층 문법(키라인/실루엣 캐릭터), 서체 보이스, forbiddenAntiPatterns 금지 원칙을 유지해 같은 패밀리임을 증명합니다.',
    divergeRules: [
      '색상·명도: A안이 밝은(라이트) 톤이면 깊은 다크/옵시디언 표면으로, A안이 어두운(다크) 톤이면 산뜻한 라이트/아이보리 표면으로 명도 극성을 과감히 반전하고 주강조·보조강조 역할을 대담하게 재배치합니다.',
      '형태·장식: 외곽 키라인 대비를 강하게 세우고, 챔퍼/노치/각도 또는 굵은 아웃라인 포인트를 강조해 A/B/C와 실루엣부터 즉시 구분되게 만듭니다.',
      '재질·깊이: 반전된 표면 위에서 선명하게 빛나는 고대비 액센트·선택 글로우·명확한 인셋 대비로 시선을 끄는 개성 있는 톤을 만듭니다.',
    ],
    layoutBlueprint:
      '비대칭 스플릿 · 사이드 탭 레일 구도 — 좌측 세로 탭/상태 레일(탭 01~03 + 배지 + 카운터) + 우측 메인 패널(상단 헤더 + 대형 주 게이지 포컬 카드 + 가로 슬롯 4개 + 우하단 강조 액션 버튼).',
  },
];

function buildCliImageInstruction(cliId, imageCount) {
  if (imageCount <= 0) {
    return 'TOOL RULE: Do NOT run any tools or shell commands; respond immediately in a single turn.';
  }
  if (cliId === 'claude') {
    return 'CRITICAL TOOL RULE: You MUST call the Read tool on EVERY filePath listed under IMAGES above BEFORE writing your answer so you directly inspect the actual UI pixels. Do NOT skip Read and do NOT call any other tool.';
  }
  if (cliId === 'gemini') {
    return 'VISION RULE: The attached images (@img-1, @img-2, ...) match the exact order listed under IMAGES above. Directly inspect the actual UI chrome pixels in every image before answering.';
  }
  return 'VISION RULE: The attached images match the exact order listed under IMAGES above. Directly inspect the actual UI chrome pixels in every image before answering.';
}

function formatContractForPrompt(styleContract) {
  if (!styleContract || typeof styleContract !== 'object') return '(none)';
  const { uiRegions: _omitRegions, variationBriefs: _omitVariations, ...clean } = styleContract;
  return JSON.stringify(clean, null, 2);
}

function buildSlotVariationBlock(slot, styleContract) {
  const customBrief = styleContract?.variationBriefs?.[slot.letter];
  const briefLines = [];
  if (customBrief && typeof customBrief === 'object') {
    if (customBrief.label) briefLines.push(`- Variation Title: ${customBrief.label}`);
    if (customBrief.keepInvariants) briefLines.push(`- Keep Invariants: ${customBrief.keepInvariants}`);
    if (customBrief.paletteShift) briefLines.push(`- Palette / Polarity Shift: ${customBrief.paletteShift}`);
    if (customBrief.geometryAndOrnament) briefLines.push(`- Geometry & Ornament Delta: ${customBrief.geometryAndOrnament}`);
    if (customBrief.surfaceAndDepth) briefLines.push(`- Surface & Depth Delta: ${customBrief.surfaceAndDepth}`);
    if (customBrief.layoutAndDensity) briefLines.push(`- Layout & Density Delta: ${customBrief.layoutAndDensity}`);
    if (customBrief.mustDifferFrom) briefLines.push(`- Mandatory Visual Separation: ${customBrief.mustDifferFrom}`);
  }

  const otherSlotsSummary = DRAFT_SLOTS.filter((s) => s.letter !== slot.letter)
    .map((s) => {
      const otherBrief = styleContract?.variationBriefs?.[s.letter];
      const tag = otherBrief?.label || s.angle.split('—')[0].trim();
      const delta = [otherBrief?.paletteShift, otherBrief?.geometryAndOrnament, otherBrief?.layoutAndDensity]
        .filter(Boolean)
        .join(' | ');
      return `- Option ${s.letter} (${tag}): ${delta || s.angle}`;
    })
    .join('\n');

  return [
    `OPTION ${slot.letter} ROLE: ${slot.angle}`,
    `KEEP INVARIANTS (SHARED STYLE FAMILY): ${slot.keepRule}`,
    `MANDATORY STRUCTURAL DIVERGENCE FOR OPTION ${slot.letter}:`,
    ...slot.divergeRules.map((r) => `- ${r}`),
    `- 640x400 Board Composition: ${slot.layoutBlueprint}`,
    ...(briefLines.length > 0
      ? ['', `STYLE-SPECIFIC VARIATION BRIEF FOR OPTION ${slot.letter} (EXPLICIT DELTAS FROM STEP 1):`, ...briefLines]
      : []),
    '',
    `CONTRAST MATRIX — OTHER 3 OPTIONS (OPTION ${slot.letter} MUST LOOK CLEARLY DISTINCT FROM ALL THREE AT THUMBNAIL SIZE):`,
    otherSlotsSummary,
  ].join('\n');
}

function buildStyleContractPrompt(payload, workspaceDir, cliId, resolvedImageRefs = []) {
  const { prompt, feedback = '', styleContract: prevContract = null, round = 1 } = payload || {};
  const imageLines = resolvedImageRefs.map(
    (img, i) =>
      `- Image ${i + 1}: "${img.name}" | userFocus=${img.intent || 'all'}${img.note ? ` | note="${img.note}"` : ''} | filePath="${img.absPath}"`
  );
  const hasImages = imageLines.length > 0;

  return `You are a Principal Game UI Art Director & Visual Grammar Reverse-Engineer.
Your sole job is to extract a razor-sharp, CSS/SVG-implementable **Game UI Style Contract** from the user's reference image(s) and/or named game brief — capturing BOTH the EXACT shared UI craft grammar AND a mutually distinct 4-option variation matrix (A/B/C/D) within that same style family!

USER BRIEF:
${prompt || '(No text provided; reverse-engineer directly from the attached reference UI screenshots)'}

IMAGES (UI reference screenshots):
${hasImages ? imageLines.join('\n') : '(none — derive from the named game/genre brief above)'}

${buildCliImageInstruction(cliId, resolvedImageRefs.length)}

ROUND: ${round}
PREVIOUS ROUND CONTRACT (refine if user gave follow-up feedback):
${prevContract ? formatContractForPrompt(prevContract) : '(initial extraction)'}

USER FOLLOW-UP FEEDBACK:
${feedback || '(Initial round)'}

EXTRACTION RULES (CRITICAL):
1. **IGNORE GAME-WORLD BACKGROUNDS — INSPECT PURE UI CHROME ONLY**:
   - In game screenshots, 70-85% of pixels are scenery, sky, characters, or illustrations. NEVER sample or mimic background scenery colors or illustration palettes!
   - Focus 100% on the actual **UI chrome**: window frames, title bars, tabs, buttons, gauges/bars, inventory/skill slots, badges, dividers, and UI typography.
   - If multiple screenshots are provided, extract the **invariant UI grammar** shared across screens while ignoring screen-specific content.
   - If NO image is provided and a specific game/franchise is named, reverse-engineer that game's **real in-game menus, panels, HUD, buttons, gauges, and frames** at exact CSS/SVG implementation detail (NOT its box-art/logo colors alone).
2. **ZERO IP CONTENT COPYING**:
   - NEVER include proper nouns, character names, lore, currencies, town/shop names, or IP-specific icon motifs in the contract. Describe ONLY pure visual craft, geometry, materiality, and CSS/SVG construction rules.
3. **CONCRETE CSS-LEVEL SPECIFICITY (NO VAGUE ADJECTIVES)**:
   - Bad: "nice blue glossy button with clean border"
   - Good: "outer 1.5px #1f3c68 keyline + top-half glossy gradient (#6ecbff 0% -> #2c88e0 48%, sharp sheen break at 50% -> #1f6fc4 100%) + inset 0 1px 0 rgba(255,255,255,0.75) + 3px bottom lip #184b8c + 1px dark text outline"
   - Explicitly inspect and specify multi-layer borders (outer keyline / rim / inner highlight / recessed well), corner geometry (exact px radius, chamfer cut, skew deg, pixel steps), corner ornaments (SVG bracket/filigree/rivet/notch/none), shadow model (hard offset vs soft elevation vs bevel lip vs glow), gloss stops, surface texture, and typography (weight, letter-spacing, uppercase/tabular numbers, text-stroke/text-shadow).
4. **EXPLICIT FORBIDDEN ANTI-PATTERNS**:
   - List 4-6 generic web/SaaS CSS habits that would DESTROY this game's authentic UI feel (e.g., "single 1px flat gray border", "wide diffuse SaaS drop-shadow", "flat unstyled matte buttons without top sheen/lip", "generic pill rounded corners").
5. **SEPARATE OBSERVED VS. INFERRED**:
   - Put pixel-verified visual facts under "observed" and extrapolated rules (e.g., disabled state or webfont closest match) under "inferred".
6. **UI REGION BOUNDING BOXES ("uiRegions")**:
   - ${hasImages ? 'Return 1 to 3 normalized bounding boxes (0.0..1.0) tightly cropping the MOST characteristic UI chrome regions (e.g., panel frame + header, button/tab bar, gauge/slot cluster) while excluding game-world scenery. Use 0-based "refIndex".' : 'Return an empty array [] because no reference image is attached.'}
7. **4-WAY VARIATION MATRIX ("variationBriefs") — PREVENT 4 IDENTICAL DRAFTS (CRITICAL)**:
   - Four downstream workers will build Options A, B, C, and D in parallel. If you only give them one rigid palette and one rigid recipe, all 4 drafts will collapse into clones!
   - Define concrete, style-authentic **variationBriefs** for A, B, C, and D that ALL unmistakably belong to this exact game UI style family (same core craft identity & anti-patterns) while looking **immediately distinct at thumbnail size**:
     * **A (정통 기준안)**: 1:1 faithful canonical implementation of \`uiPalette\`, \`frameStack\`, and \`materialAndLight\`.
     * **B (경량 · 고밀도 모던 정제)**: Same core style DNA, but specify concrete slimmer border/radius px, cleaner desaturated neutral surface Hexes, stripped secondary ornaments, reduced bevel depth, and tighter compact HUD density.
     * **C (장식 · 재질 · 입체감 극대화)**: Same core style DNA, but specify concrete richer highlight/shadow Hex range, deeper multi-rim bevel/lip px, heightened gloss/texture/metallic stops, explicit SVG corner ornaments/dividers, and airier showcase framing.
     * **D (명도/배색 반전 · 대담한 실루엣 변주)**: Keep the iconic border/typography grammar, but explicitly **invert lightness polarity** (light frame -> deep dark/obsidian Hexes, OR dark frame -> crisp light/ivory Hexes) and pivot accent hierarchy + stronger silhouette/keyline emphasis + asymmetric side-rail composition.

OUTPUT:
Return ONLY a single valid JSON object (no surrounding prose) matching:
{
  "sourceSummary": "참고 UI 크롬 조형 언어 한 줄 요약 (한국어, IP 고유명사 제외)",
  "designThesis": "이 UI를 한눈에 알아볼 수 있게 만드는 핵심 조형 공식 1-2문장 (한국어)",
  "uiPalette": {
    "outerKeyline": "#...",
    "frameFill": "#...",
    "innerHighlight": "#...",
    "insetWell": "#...",
    "cardFill": "#...",
    "activeAccent": "#...",
    "secondaryAccent": "#...",
    "mutedFill": "#...",
    "textPrimary": "#...",
    "textSecondary": "#...",
    "textStroke": "#... or none"
  },
  "frameStack": {
    "borderLayers": "외곽선 -> 본체 림 -> 내부 하이라이트 -> 인셋 웰 적층 두께·색상·순서",
    "cornerGeometry": "정확한 라운드 px / 챔퍼 컷 px / 스큐 각도 deg / 픽셀 계단 규격",
    "cornerOrnament": "코너 장식 형태 (SVG 브래킷/리벳/필리그리/다이아몬드/노치/없음) 및 크기·색상",
    "shadowAndBevel": "그림자·입체감 공식 (하드 섀도우 px / 하단 베벨 립 px / 내부 음영 / 글로우)",
    "dividerStyle": "구분선 구조 (실선/이중선/엠보스 홈/점선/중앙 장식 등)"
  },
  "materialAndLight": {
    "materiality": "표면 재질 (글로시 플라스틱/브러시드 메탈/양피지/반투명 글래스/매트 페이퍼/픽셀 등)",
    "lightDirection": "광원 방향 및 명암 대비 방식",
    "glossOrGradient": "정확한 그라데이션 방향·색상 스톱·광택 끊김 위치(%)",
    "surfaceTexture": "미세 패턴/노이즈/스캔라인/하프톤/리넨/없음",
    "transparency": "불투명/반투명 알파 및 블러 px"
  },
  "componentRecipes": {
    "header": "타이틀바/헤더 영역의 배경·테두리·하이라이트·닫기 버튼 조형 레시피",
    "tabs": "활성 탭 vs 비활성 탭의 형태·겹침·하이라이트·구분 방식",
    "primaryButton": "주 액션 버튼의 다중 테두리·광택·하단 립·텍스트 스타일",
    "secondaryButton": "보조/비활성 버튼의 표면·테두리·대비 처리",
    "gauges": "게이지 트랙(인셋 홈)·채움(그라데이션/분절 눈금/하이라이트)·수치 표시 방식",
    "slots": "슬롯 소켓(인셋 깊이/코너/내부 그라데이션) 및 선택 상태(글로우/이중 프레임/코너 마커)",
    "badgeAndCounter": "배지·레벨 태그·수치 카운터 캡슐의 형태·테두리·배경",
    "typography": "추천 Google Font/서체 분류, 굵기, 자간, 숫자 표기(tabular/mono), 텍스트 외곽선/그림자 공식"
  },
  "forbiddenAntiPatterns": [
    "금지할 범용 웹 습관 1",
    "금지할 범용 웹 습관 2",
    "금지할 범용 웹 습관 3",
    "금지할 범용 웹 습관 4"
  ],
  "observedVsInferred": {
    "observed": ["이미지/실제 UI에서 직접 확인된 핵심 시각 사실 3-5개"],
    "inferred": ["보완 추론한 서체/비활성 상태/여백 규칙 1-3개"]
  },
  "uiRegions": [
    { "refIndex": 0, "label": "UI 프레임·헤더 영역", "x": 0.1, "y": 0.1, "w": 0.5, "h": 0.6 }
  ],
  "variationBriefs": {
    "A": {
      "label": "정통 기준안 짧은 스타일명",
      "keepInvariants": "A안이 1:1 충실히 유지할 핵심 문법",
      "paletteShift": "원본 uiPalette 그대로 (구체 Hex 요약)",
      "geometryAndOrnament": "원본 코너/테두리/장식 정석 규격",
      "surfaceAndDepth": "원본 광택/재질/입체감 정석 규격",
      "layoutAndDensity": "균형 잡힌 클래식 2컬럼 윈도우 구성",
      "mustDifferFrom": "B/C/D의 기준점이 되는 정통 원형"
    },
    "B": {
      "label": "경량 · 고밀도 정제안 짧은 스타일명",
      "keepInvariants": "유지할 스타일 패밀리 핵심 요소",
      "paletteShift": "정제된 중립 표면 + 고대비 키라인/강조 구체 Hex 제안",
      "geometryAndOrnament": "슬림 테두리·축소 코너/장식 절제 구체 px",
      "surfaceAndDepth": "광택·베벨 부피 축소, 선명한 플랫/로우베벨 깊이",
      "layoutAndDensity": "컴팩트 인라인 헤더 + 가로 4슬롯 스트립 + 촘촘한 HUD 밀도",
      "mustDifferFrom": "A보다 훨씬 가볍고 촘촘하며, C보다 장식이 절제되고, D와 명도 극성이 다름"
    },
    "C": {
      "label": "장식 · 재질 극대화안 짧은 스타일명",
      "keepInvariants": "유지할 스타일 패밀리 핵심 요소",
      "paletteShift": "깊은 인셋 음영 + 풍부한 하이라이트/보조광 구체 Hex 제안",
      "geometryAndOrnament": "이중/삼중 림 + 두꺼운 하단 립 + 인라인 SVG 코너 장식·구분선",
      "surfaceAndDepth": "극대화된 재질 텍스처·광택 브레이크·깊은 소켓/입체 섀도우",
      "layoutAndDensity": "장식형 크레스트 헤더 + 여유로운 공예 쇼케이스 배치",
      "mustDifferFrom": "A보다 확연히 입체·장식적이고, B와 정반대의 촉각적 무게감"
    },
    "D": {
      "label": "명도 반전 · 대담한 실루엣 변주안 짧은 스타일명",
      "keepInvariants": "유지할 스타일 패밀리 핵심 프레임/서체 문법",
      "paletteShift": "A안과 반대 명도 극성(라이트↔다크 반전) 및 주/보조 강조 스왑 구체 Hex 제안",
      "geometryAndOrnament": "강한 키라인 대비 + 실루엣/코너 각도 강조",
      "surfaceAndDepth": "반전 표면 위 고대비 발광/인셋 깊이 처리",
      "layoutAndDensity": "좌측 세로 탭 레일 + 우측 비대칭 스플릿 메인 패널",
      "mustDifferFrom": "A/B/C와 한눈에 명도·배색·구도가 완전히 다른 대담한 대안"
    }
  }
}`;
}

function buildSingleDraftPrompt(payload, workspaceDir, slot, opts = {}) {
  const { prompt, feedback = '', pinnedDrafts = [], round = 1 } = payload || {};
  const { cliId = 'claude', styleContract = null, visualRefs = [] } = opts;
  const isCanonical = slot.criticMode === 'canonical';

  const imageLines = visualRefs.map(
    (img, i) => `- Image ${i + 1}: "${img.label || img.name || `UI Reference ${i + 1}`}" | filePath="${img.path}"`
  );

  const pinnedSummary = pinnedDrafts.length
    ? pinnedDrafts
        .map((d) => {
          const htmlSnippet = d.previewHtml ? String(d.previewHtml).slice(0, 4000) : '';
          const cssSnippet = d.previewCss ? String(d.previewCss).slice(0, 4000) : '';
          return [
            `- PINNED "${d.title}" (${d.branchTag}): ${d.rationale || ''}`,
            htmlSnippet ? `  HTML:\n${htmlSnippet}` : '',
            cssSnippet ? `  CSS:\n${cssSnippet}` : '',
          ]
            .filter(Boolean)
            .join('\n');
        })
        .join('\n\n')
    : '(none)';

  const contractHeading = isCanonical
    ? 'CANONICAL UI STYLE CONTRACT (OPTION A — 1:1 FAITHFUL ANCHOR; OBEY EVERY RECIPE):'
    : `SHARED UI STYLE DNA (CORE GAME UI FAMILY GRAMMAR — PRESERVE CRAFT QUALITY & ANTI-PATTERNS, THEN APPLY OPTION ${slot.letter}'S MANDATORY VARIATION DELTAS BELOW):`;

  return `You are a Principal Game UI Art Director & CSS Craft Specialist building Option ${slot.letter} — ONE shipped-game-quality 640x400px **Pure Game UI Component Specimen Board**.

USER BRIEF:
${prompt || '(Derive strictly from the UI Style Contract & attached UI chrome crops)'}

IMAGES (Cropped UI chrome references — inspect border layers, bevels, gloss, shadows, typography directly):
${imageLines.length ? imageLines.join('\n') : '(none)'}

${buildCliImageInstruction(cliId, visualRefs.length)}

${contractHeading}
${formatContractForPrompt(styleContract)}

ROUND: ${round}
${buildSlotVariationBlock(slot, styleContract)}

PINNED DRAFTS TO BUILD UPON:
${pinnedSummary}

USER FOLLOW-UP FEEDBACK:
${feedback || '(Initial round)'}

CRAFT & FIDELITY STANDARDS (CRITICAL):
1. **STYLE FAMILY FIDELITY + UNMISTAKABLE OPTION ${slot.letter} SEPARATION**:
   - ${
     isCanonical
       ? 'Option A is the canonical anchor: faithfully implement every border layer, palette color, gloss stop, bevel lip, corner geometry, ornament, and typography rule from the Style Contract.'
       : `Option ${slot.letter} MUST feel unmistakably like the same game's UI family (obeying its core craft grammar and ALL \`forbiddenAntiPatterns\`), YET look immediately distinguishable from Option A and the other 2 options at thumbnail size! Whenever OPTION ${slot.letter}'s Variation Contract specifies a shifted/inverted palette, lighter or heavier ornament/bevel depth, or a different 640x400 board layout, **OPTION ${slot.letter}'s VARIATION CONTRACT TAKES PRECEDENCE** over literal copying of the base palette/values.`
   }
   - Implement real multi-layer border craft (outer keyline + rim + inner highlight + recessed well via nested borders, \`box-shadow\` stacks, \`::before\`/\`::after\`, and inline SVG ornaments matched to Option ${slot.letter}'s ornament level).
   - Implement real surface materiality & typography craft (matching Google Fonts in \`fontImports\`, heading weight, tracking, tabular numbers, text-stroke/text-shadow outlines when called for).
   - **ZERO ANTI-PATTERN VIOLATIONS**: Strictly obey every entry in \`forbiddenAntiPatterns\`. Never fall back to flat 1px gray SaaS borders or generic unstyled web cards.
2. **STYLE ONLY, ZERO IP CONTENT COPYING (CONTENT LOCK) + DISTINCT BOARD COMPOSITION**:
   - NEVER invent a game scene (no fake character story, shop, workshop, or lore) and NEVER copy IP-specific names, lore, currencies, icons, motifs, or screenshot text from any referenced game or image.
   - Compose the **640x400px UI Component Specimen Board** strictly following **Option ${slot.letter}'s 640x400 Board Composition** above (fit cleanly within 640x400 with zero clipping/overflow), showcasing these reusable neutral UI parts:
     * Framed panel with styled title header ("타이틀 헤더" + close SVG button styled per contract)
     * Tab navigation ("탭 01" active, "탭 02", "탭 03") — horizontal strip, inline segmented bar, beveled tabs, or vertical rail according to Option ${slot.letter}'s layout
     * Button hierarchy (Primary "확인", Secondary "취소", Disabled/Ghost "비활성")
     * Progress / stat gauges ("게이지 A 82%", "게이지 B 58%")
     * 4 reusable slots ("슬롯 01"-"04", one selected state, using clean neutral geometric SVG symbols — NOT IP motifs)
     * Compact info card, status badge ("NEW" / "LV. 10"), toggle or slider, and neutral counter ("12,400")
3. **ACHROMATIC BACKDROP / ZERO SCENIC BACKGROUND (CRITICAL)**:
   - Keep \`html, body\` and the outermost 640x400 root wrapper strictly \`background: transparent\` — Studio places a neutral achromatic backdrop behind your UI.
   - NEVER draw game-world scenes, skies, dungeons, colored full-bleed backdrop gradients, spotlights, lens flares, vignettes, or floating background particles.
4. **RAW DELIMITED OUTPUT (NO JSON-ESCAPED HTML/CSS)**:
   - Write full, uncompromised CSS and HTML/inline-SVG in the raw <<<HTML>>> and <<<CSS>>> blocks below. No \`<script>\`, no external image URLs.
   - Name "title" and "branchTag" strictly after Option ${slot.letter}'s **distinct visual UI style** (e.g., "${slot.letter}. 글로시 라운드 베벨"), NOT fake game/place names, and ensure \`pillars\` Hex palette / shape / surface / spacing values accurately reflect Option ${slot.letter}'s actual CSS!

OUTPUT FORMAT (STRICT — emit ONLY these 3 raw blocks in exact order, no prose before or after, no markdown fences around the blocks):
<<<META>>>
{
  "id": "r${round}-${slot.idSuffix}",
  "title": "${slot.letter}. 짧은 한국어 스타일명 (시각 방향 중심)",
  "branchTag": "짧은 시각 스타일 태그",
  "rationale": "한국어 1문장 시각 스타일 설명 (다른 시안 대비 차별점 포함)",
  "borrowedTraits": ["시각 특징 1", "시각 특징 2", "시각 특징 3"],
  "fontImports": ["https://fonts.googleapis.com/css2?family=..."],
  "pillars": {
    "color": {
      "palette": {
        "canvas": "#...", "panel": "#...", "card": "#...", "border": "#...",
        "text": "#...", "secondaryText": "#...", "accent": "#...", "secondaryAccent": "#..."
      },
      "semantic": { "positive": "#...", "warning": "#...", "danger": "#..." },
      "summaryLabel": "한국어 팔레트 요약"
    },
    "typography": {
      "displayFamily": ["..."], "bodyFamily": ["..."], "monoFamily": ["..."],
      "scale": 1.0, "headingWeight": 800, "summaryLabel": "한국어 타이포 요약"
    },
    "shape": {
      "containerStyle": "solid" | "outlined" | "glass" | "beveled" | "hardShadow" | "minimal",
      "silhouette": "rect" | "rounded" | "chamfer" | "notch" | "octagon" | "skew",
      "corners": 12, "strokeWidth": 2, "innerStrokeStyle": "none" | "solid" | "dashed" | "double" | "stitch",
      "ornamentKind": "none" | "bracket" | "diamond" | "tack" | "filigree" | "rune" | "stepped" | "crosshair",
      "dividerStyle": "line" | "perforated" | "diamondRule" | "techTick" | "ornateCrest",
      "bottomLipDepth": 3, "summaryLabel": "한국어 형태 요약"
    },
    "surface": {
      "patternKind": "none" | "diagonalHatch" | "scanline" | "linen" | "noise" | "halftone" | "arcaneGrid",
      "patternOpacity": 0.05, "glassBlurPx": 0, "sheenIntensity": 0.35, "depth": 0.5, "shadowOpacity": 0.25,
      "summaryLabel": "한국어 표면 요약"
    },
    "spacing": {
      "density": "compact" | "balanced" | "airy", "spacingScale": 1.0, "summaryLabel": "한국어 간격 요약"
    }
  }
}
<<<HTML>>>
<div class="...">...raw 640x400 pure UI specimen HTML + inline SVG on transparent root...</div>
<<<CSS>>>
/* raw high-craft CSS faithfully implementing Option ${slot.letter}'s variation contract & shared style DNA */
<<<END>>>`;
}

function buildVisualCriticPrompt({
  cliId,
  slot,
  styleContract,
  visualRefs = [],
  renderedPngPath,
  currentHtml,
  currentCss,
}) {
  const isCanonical = slot.criticMode === 'canonical';
  const imageLines = [];
  visualRefs.forEach((img, i) => {
    const refTag = isCanonical
      ? 'REFERENCE UI CHROME — MATCH CLOSELY'
      : `REFERENCE UI CHROME — SHARED CRAFT DNA ONLY (DO NOT REVERT OPTION ${slot.letter}'S VARIATION BACK TO THIS)`;
    imageLines.push(
      `- Image ${i + 1} [${refTag}]: "${img.label || img.name || `Ref ${i + 1}`}" | filePath="${img.path}"`
    );
  });
  imageLines.push(
    `- Image ${visualRefs.length + 1} [CURRENT RENDERED DRAFT 640x400 — INSPECT & POLISH THIS]: "${slot.letter} Rendered Preview" | filePath="${renderedPngPath}"`
  );

  const rubricBlock = isCanonical
    ? `VISUAL CRITIQUE & REPAIR RUBRIC (OPTION A CANONICAL FIDELITY — COMPARE RENDERED DRAFT AGAINST REFERENCE UI CHROME + STYLE CONTRACT):
1. **Frame & Border Stack Fidelity**: Did borders collapse into generic thin 1px web lines? Restore authentic outer keyline, rim thickness, inner top highlight, recessed well depth, corner geometry (radius/chamfer/skew/pixel), and corner ornaments.
2. **Materiality, Gloss & Depth**: Does the rendered preview match the reference's gloss breaks, bevel bottom lips, hard offset shadows, metallic/parchment gradients, or glass translucency? Eliminate flat/generic SaaS feel.
3. **Component Craft Parity**: Compare header bar, active vs. inactive tabs, primary/secondary/disabled buttons, gauge track/fill/segments, and selected vs. default slots against the reference chrome.
4. **Typography, Legibility & Anti-Patterns**: Check font weight, outline/text-shadow legibility, contrast, 640x400 overflow/clipping, and eliminate ANY violation of \`forbiddenAntiPatterns\`. Keep the outermost 640x400 root \`background: transparent\` and keep all text neutral (zero IP content).`
    : `VISUAL CRITIQUE & REPAIR RUBRIC (OPTION ${slot.letter} VARIATION-PRESERVING CRAFT POLISH):
0. **ANTI-CONVERGENCE GUARDRAIL (HIGHEST PRIORITY — NEVER REVERT TO OPTION A / ORIGINAL REFERENCE)**:
   - DO NOT overwrite Option ${slot.letter}'s intended palette/lightness polarity, ornament reduction or amplification, flatter or deeper bevel weight, or 640x400 board layout back to match the original reference screenshot!
   - If the rendered preview drifted TOO CLOSE to the original reference and failed to clearly express Option ${slot.letter}'s variation deltas (e.g., D did not actually invert polarity/palette, B is still too heavy/ornate, C is not noticeably richer/more dimensional than a baseline), **AMPLIFY Option ${slot.letter}'s intended variation** while keeping authentic game UI craft!
1. **Game UI Craft Quality (Within Option ${slot.letter}'s Variation)**: Eliminate generic thin 1px gray SaaS borders, unstyled flat controls, or sloppy alignment. Ensure Option ${slot.letter}'s keylines, highlights, recessed wells, and component states look like a shipped game UI.
2. **Style Family Cohesion & Anti-Patterns**: Verify the draft still clearly belongs to the same game UI family (shared border vocabulary & typography voice) and has ZERO violations of \`forbiddenAntiPatterns\`.
3. **Typography, Contrast & 640x400 Fit**: Verify strong text contrast on Option ${slot.letter}'s surfaces, crisp tabular numbers, zero clipping/overflow inside 640x400, strictly \`background: transparent\` on the outermost root, and strictly neutral Korean UI labels (zero IP content).`;

  return `You are a Principal Game UI Visual QA Critic performing a surgical **Render-and-Compare** polish pass on Option ${slot.letter}.

IMAGES:
${imageLines.join('\n')}

${buildCliImageInstruction(cliId, imageLines.length)}

${isCanonical ? 'TARGET UI STYLE CONTRACT:' : 'SHARED UI STYLE DNA (REFERENCE GRAMMAR & ANTI-PATTERNS):'}
${formatContractForPrompt(styleContract)}

${buildSlotVariationBlock(slot, styleContract)}

CURRENT HTML:
${String(currentHtml || '').slice(0, 14000)}

CURRENT CSS:
${String(currentCss || '').slice(0, 16000)}

${rubricBlock}

OUTPUT FORMAT (STRICT — emit ONLY the refined raw blocks, no commentary, no markdown fences):
<<<CSS>>>
/* COMPLETE refined CSS replacing CURRENT CSS */
<<<HTML>>>
<!-- OPTIONAL: emit complete updated HTML ONLY if SVG ornaments, layout structure, or markup wrappers need adjustment; otherwise omit <<<HTML>>> entirely -->
<<<END>>>`;
}

function buildDraftsPrompt(payload, workspaceDir) {
  return buildSingleDraftPrompt(payload, workspaceDir, DRAFT_SLOTS[0]);
}

function buildMaterializePrompt(payload) {
  const { prompt, mixedPillars, conceptStyleReference } = payload || {};

  return `You are a Principal Game UI Systems Designer materializing a confirmed Stage 01 Game UI concept into a polished W3C DTCG Game Design Token spec.
Respond immediately in a SINGLE turn with compact valid JSON only (no tools, no markdown outside JSON).

CONCEPT BRIEF:
${prompt || '(Not specified)'}

CONFIRMED 5-PILLAR DIRECTION:
${JSON.stringify(mixedPillars)}
${
  conceptStyleReference?.styleContract
    ? `\nCONFIRMED UI STYLE CONTRACT:\n${formatContractForPrompt(conceptStyleReference.styleContract).slice(0, 3000)}\n`
    : ''
}${
  conceptStyleReference?.previewCss
    ? `\nCONFIRMED CONCEPT VISUAL CSS REFERENCE:\n${String(conceptStyleReference.previewCss).slice(0, 3000)}\n`
    : ''
}
NOTE: The token engine automatically derives all visual and UX choreography tokens (color, opacity, typography, shape, surface, spacing, layer, elevation, scrim, interaction states, motion In/Loop/Out, audio) from "pillars".
Your job is ONLY to:
1. Refine "pillars" so they faithfully preserve the confirmed concept's visual palette, typography, container styling, surface feel, and readable text contrast.
2. Add 5 to 10 high-impact "tokenOverrides" matching the confirmed visual concept's tactile & UX feel (choose from:
   - Visual: "color.surface.inset", "color.surface.elevated", "color.surface.hudBackplate", "color.border.subtle", "color.border.focus", "sizing.control.md"
   - Layer/Elevation/Scrim: "elevation.2" ({ offsetY, blurPx, spreadPx, opacity, hardEdge }), "scrim.medium" ({ dimOpacity, blurPx })
   - Interaction State Deltas: "interaction.hover" / "interaction.pressed" ({ lightnessDelta, scale, offsetYPx, borderBoost, ringWidthPx, ringOffsetPx, glowIntensity, opacity, saturationScale })
   - Animation In/Loop/Out: "motion.in.panel" / "motion.out.panel" ({ durationMs, easing: [x1,y1,x2,y2], offsetYPx, scaleFrom, staggerMs }), "motion.loop.focus" / "motion.loop.attention" ({ periodMs, restIntervalMs, amplitude, waveform: "sine"|"pulse"|"sweep"|"stepped", phaseOffsetMs, reducedMotionFallback: "static"|"opacityOnly"|"borderOnly" })
).
Color values may be hex strings ("#1A2438") or { "l": number, "c": number, "h": number, "alpha"?: number }. Dimension overrides MUST be { "value": number, "unit": "px" }.

Return ONLY valid JSON:
{
  "summary": "구체화 요약 (한국어 1문장)",
  "pillars": { ...refined DraftPillars... },
  "tokenOverrides": {
    "color.surface.hudBackplate": "#1A2438",
    "scrim.medium": { "dimOpacity": 0.54, "blurPx": 6 }
  }
}`;
}

function buildScreenMockupPrompt(payload) {
  const {
    screenPlan,
    plannedScreens = [],
    conceptStyleReference = null,
    existingScreen = null,
    openFeedback = [],
    overallNote = '',
    dsTokenSummary = {},
  } = payload || {};

  const styleRefBlock = conceptStyleReference
    ? [
        `Title: ${conceptStyleReference.title || '(Stage 01 Confirmed Draft)'}`,
        conceptStyleReference.rationale ? `Rationale: ${conceptStyleReference.rationale}` : '',
        conceptStyleReference.fontImports?.length
          ? `Font Imports: ${JSON.stringify(conceptStyleReference.fontImports)}`
          : '',
        conceptStyleReference.styleContract
          ? `Stage 01 Confirmed UI Style Contract (OBEY border stacks, materiality, component recipes, and forbiddenAntiPatterns):\n${formatContractForPrompt(conceptStyleReference.styleContract).slice(0, 3500)}`
          : '',
        conceptStyleReference.previewHtml
          ? `Stage 01 Component Specimen HTML (carry forward ONLY the visual framing, borders, bevels, gloss, button/tab/gauge styling — compose layout strictly for TARGET SCREEN):\n${String(conceptStyleReference.previewHtml).slice(0, 3500)}`
          : '',
        conceptStyleReference.previewCss
          ? `Stage 01 Component Specimen CSS:\n${String(conceptStyleReference.previewCss).slice(0, 3500)}`
          : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '(No Stage 01 HTML reference; derive visual craft from the Game Concept & Design System Tokens below)';

  const existingBlock = existingScreen
    ? existingScreen.customHtml
      ? [
          `Existing Screen ID: ${existingScreen.id} (${existingScreen.name})`,
          `Existing Acts: ${JSON.stringify(existingScreen.acts || [])}`,
          `Existing FontImports: ${JSON.stringify(existingScreen.fontImports || [])}`,
          `--- EXISTING HTML ---\n${String(existingScreen.customHtml).slice(0, 24000)}`,
          `--- EXISTING CSS ---\n${String(existingScreen.customCss || '').slice(0, 20000)}`,
          existingScreen.customJs
            ? `--- EXISTING JS ---\n${String(existingScreen.customJs).slice(0, 20000)}`
            : '--- EXISTING JS ---\n(none)',
        ].join('\n')
      : '(Existing screen uses legacy layout; upgrade it cleanly to a rich 1600x900 HTML/CSS/SVG/JS mockup)'
    : '(New screen from scratch)';

  return `You are a Principal Game UI Art Director & Front-End Engineer building a shipped-game-quality, fully interactive 16:9 (1600x900px) Game UI screen mockup that renders inside an isolated 1600x900 sandboxed iframe.
Do NOT run any tools or shell commands; respond immediately in a SINGLE turn using the exact delimited raw block format below (NO JSON string escaping for HTML/CSS/JS!).

TARGET SCREEN:
${JSON.stringify(screenPlan, null, 2)}

OTHER PLANNED SCREENS (use their exact "id" in data-nav-target="..." ONLY on buttons meant to navigate to another screen):
${plannedScreens.length ? JSON.stringify(plannedScreens) : '(none)'}

STAGE 01 CONFIRMED VISUAL STYLE DNA:
${styleRefBlock}

LIVE DESIGN SYSTEM TOKENS (bind these via CSS var(--gdt-...) so Stage 02/03 token edits re-theme this screen live):
${JSON.stringify(dsTokenSummary, null, 2)}

CSS CUSTOM PROPERTIES & REUSABLE CHOREOGRAPHY AVAILABLE ON :root (1600x900 viewport):
- Colors & Opacity: var(--gdt-color-surface-canvas), var(--gdt-color-surface-panel), var(--gdt-color-surface-panel-glass), var(--gdt-color-surface-card), var(--gdt-color-surface-elevated), var(--gdt-color-surface-inset), var(--gdt-color-surface-hud-backplate), var(--gdt-color-accent-primary), var(--gdt-color-accent-secondary), var(--gdt-color-accent-positive), var(--gdt-color-accent-warning), var(--gdt-color-accent-danger), var(--gdt-color-text-primary), var(--gdt-color-text-secondary), var(--gdt-color-text-on-accent), var(--gdt-color-border-subtle), var(--gdt-color-border-default), var(--gdt-color-border-focus), var(--gdt-opacity-disabled), var(--gdt-opacity-muted), var(--gdt-opacity-subtle), var(--gdt-opacity-overlay)
- Typography & Ergonomics: var(--gdt-font-display), var(--gdt-font-ui), var(--gdt-font-mono), var(--gdt-font-size-xs..2xl), var(--gdt-font-weight-heading), var(--gdt-font-weight-body), var(--gdt-line-height-tight|normal|relaxed), var(--gdt-letter-spacing-tight|normal|wide), var(--gdt-safe-margin-top|end|bottom|start), var(--gdt-min-hit-target)
- Shape, Surface & Spacing: var(--gdt-radius-panel), var(--gdt-radius-card), var(--gdt-radius-button), var(--gdt-radius-badge), var(--gdt-stroke-width), var(--gdt-bottom-lip), var(--gdt-glass-blur), var(--gdt-sheen-intensity), var(--gdt-spacing-xs..xl), var(--gdt-control-sm|md|lg)
- Layer, Elevation & Scrim: var(--gdt-layer-hud|panel|floating|modal|toast|tooltip|critical), var(--gdt-elevation-0..4), var(--gdt-scrim-light|medium|heavy-bg), var(--gdt-scrim-light|medium|heavy-blur)
- Interaction 5-State Deltas: var(--gdt-interaction-{hover|pressed|focused|selected|disabled}-{scale|offset-y|opacity|brightness|saturation|ring-width|ring-offset|glow})
- Motion (In / Out / Loop / Springs / Micro-Clips): var(--gdt-duration-instant|fast|normal|deliberate|dramatic), var(--gdt-easing-smooth|snappy|overshoot|exit-in), var(--gdt-motion-spring-{spatial-fast|spatial-default|spatial-slow|effects-fast|effects-default|productive|expressive}-{settling-ms|curve}), var(--gdt-motion-{in|out}-{panel|modal|item}-{duration|easing|offset-y|scale|stagger}), var(--gdt-motion-loop-{ambient|focus|attention}-{period|cycle|amplitude|easing}), var(--gdt-motion-transition-{lateral-peer|hierarchical-push|shared-container|overlay-modal}-{overlap|travel|scale-delta})
- Pre-injected Token-Compiled CSS Utility Classes (Engine-Agnostic): .gdt-anim-in-panel, .gdt-anim-in-modal, .gdt-anim-in-item, .gdt-anim-loop-ambient, .gdt-anim-loop-focus, .gdt-anim-loop-attention, .gdt-clip-hover-lift, .gdt-clip-press-recoil, .gdt-clip-reject-shake, .gdt-clip-attention-pop, .gdt-clip-sheen-sweep, .gdt-clip-float-idle, .gdt-clip-glow-breath, .gdt-clip-focus-pulse

EXISTING SCREEN (if revising, refine surgically while preserving strong visual craft):
${existingBlock}

OPEN COMPONENT & CHOREOGRAPHY FEEDBACK TO RESOLVE:
${openFeedback.length ? JSON.stringify(openFeedback, null, 2) : '(none)'}

OVERALL SCREEN REVISION NOTE:
${overallNote || '(none)'}

SHIPPED-GAME CRAFT, UX CHOREOGRAPHY & FUNCTIONAL COMPLETENESS STANDARDS:
1. **PURE UI ON ACHROMATIC BACKDROP — ZERO GAME-WORLD BACKGROUNDS (CRITICAL)**:
   - The Studio renders a clean neutral achromatic backdrop behind the 1600x900 viewport so designers can inspect the UI itself with zero visual noise.
   - Keep \`html, body, #gdt-stage-root\` and any outermost 1600x900 stage wrapper strictly \`background: transparent\`!
   - NEVER draw scenic game-world backgrounds, skies, landscapes, starfields, colored full-screen gradient backdrops, spotlights, vignettes, or floating atmospheric particles.
   - Put 100% of your craft into the **actual UI windows, panels, frames, HUD clusters, controls, cards, typography, and inline SVG icons** seated cleanly over the transparent canvas.
2. **Role-Driven Composition & Control Craft (NO Fixed Layout Blueprints)**:
   - Choose the composition, proportions, and hierarchy freely to fit TARGET SCREEN's exact role, summary, notes, and layer (NEVER force a cookie-cutter template across different screens).
   - If layer is "hud" or "overlay", arrange crisp perimeter HUD clusters respecting \`var(--gdt-safe-margin-*)\` over the transparent central viewport.
   - If layer is "menu", "modal", or "dialogue", compose cohesive windows/panels with balanced hierarchy, \`var(--gdt-elevation-*)\` depth, \`var(--gdt-layer-*)\` z-ordering, and diverse tactile controls matched to the screen's functions (custom sliders with filled tracks, toggles, \`< value >\` steppers, floating dropdowns, segmented tabs, selectable cards/slots, custom scrollbars, keycap hints, live status/inspector readouts where functionally useful).
3. **Token-Driven UX Choreography (\`In / Loop / Out\`, \`motion.clip.*\`, & Zero Hardcoded CSS Motion)**:
   - Bind interactive controls' \`:hover\`, \`:active\`, \`:focus-visible\`, selected, and \`:disabled\` states directly to \`var(--gdt-interaction-*)\` and \`var(--gdt-opacity-disabled)\`, and ALWAYS drive CSS \`transition\` / \`animation\` timings with \`var(--gdt-duration-*)\` or \`var(--gdt-motion-spring-*-settling-ms)\` + \`var(--gdt-motion-spring-*-curve)\` (NEVER hardcode raw \`0.2s\`/\`180ms\` literals or unregistered raw \`@keyframes\`).
   - Use the pre-injected engine-agnostic utility classes (\`.gdt-anim-in-*\`, \`.gdt-anim-loop-*\`, \`.gdt-clip-hover-lift\`, \`.gdt-clip-press-recoil\`, \`.gdt-clip-reject-shake\`, \`.gdt-clip-attention-pop\`, \`.gdt-clip-sheen-sweep\`, \`.gdt-clip-float-idle\`, \`.gdt-clip-glow-breath\`, \`.gdt-clip-focus-pulse\`) so every micro-animation stays synced with Design Tokens, Reduced Motion, and Unreal/Unity/Godot export:
     * **In**: Entry transitions on main panels/modals and staggered list/grid items (\`animation-delay: calc(var(--idx) * var(--gdt-motion-in-item-stagger, 36ms))\`).
     * **Loop (Autonomous)**: Subtle continuous motion where functionally meaningful — e.g., active selection focus halo (\`loop.focus\` / \`.gdt-clip-focus-pulse\`), unread/pending attention (\`loop.attention\` / \`.gdt-clip-attention-pop\`), or gentle ambient sheen/breathing (\`.gdt-clip-sheen-sweep\` / \`.gdt-clip-glow-breath\`) — strictly <= 3Hz (XAG 118) and respecting \`prefers-reduced-motion\`.
     * **Out / Modal Scrim**: Any overlay/dialog uses \`var(--gdt-scrim-medium-bg)\`, \`backdrop-filter: blur(var(--gdt-scrim-medium-blur))\`, and \`var(--gdt-layer-modal)\`.
   - These real token-driven animations are inspected and frame-scrubbed directly by Studio's Feedback Mode!
4. **100% Populated Interactive Experience via <<<JS>>> (ZERO EMPTY TABS, ZERO DEAD CONTROLS)**:
   - Write clean, self-contained vanilla JavaScript in <<<JS>>> (runs inside an isolated IIFE after DOM load) using compact structured JS data + DOM rendering/event delegation.
   - EVERY tab, category, filter, selectable item/row, slider, stepper, toggle, dropdown, search/sort control, and in-screen dialog MUST be 100% populated and genuinely interactive!
   - Switching ANY tab MUST render a full, functional set of items/controls for that tab (NEVER leave secondary tabs empty or stubbed).
   - Interactions should live-update detail/inspector views, dirty/unsaved/apply/reset state, counters, or in-screen toast/confirmation overlays (NEVER use browser alert()/confirm()/prompt() or external network fetch()).
5. **Style-Only Reference + Genre-Neutral Functional Korean UI (CRITICAL)**:
   - Carry forward ONLY the visual art direction (palette, framing, bevels, gloss, gradients, typography, corner silhouettes, shadows, micro-ornaments) from Stage 01 & conceptPrompt.
   - Use clear, realistic **genre-neutral functional Korean UI terminology** appropriate to TARGET SCREEN's role without assuming any unrelated game genre or copying any existing IP's proper nouns, character names, world/town names, or lore terms.
6. **Live Design Token Binding & Studio Feedback Hooks**:
   - Drive main UI surfaces, borders, text, accents, semantic states, fonts, radii, elevations, scrims, interaction states, and motion timings with \`var(--gdt-...)\` (with sensible fallbacks).
   - Place \`data-node-id="kebab-id" data-node-kind="Panel|Header|Footer|Sidebar|Button|Tabs|Slot|Card|StatGauge|Slider|Toggle|Badge|Text|List|Modal" data-node-label="짧은 한국어명" data-token-refs="color.surface.panel,color.accent.primary,shape.panel"\` on 12-28 major UI regions and interactive controls (both static HTML and dynamically rendered sections).
   - If you define multiple acts in META.acts (e.g., default + confirmation modal), listen to \`window.addEventListener('gdt:act-change', (e) => { ... e.detail.actId ... })\` or use \`data-act-only="<actId>"\` / \`data-act-trigger="<actId>"\`.
   - No \`<script>\` tags inside <<<HTML>>> (put all JS strictly in <<<JS>>>). No external image URLs (use inline SVG and CSS shapes).

OUTPUT FORMAT (STRICT — emit ONLY these 4 raw blocks in exact order, no prose before or after, no markdown code fences):
<<<META>>>
{
  "summary": "화면 구성/수정 요약 (한국어 1문장)",
  "name": "${screenPlan?.name || '게임 화면'}",
  "description": "화면 기능 및 구성 설명 (한국어 1문장)",
  "defaultBackdrop": "neutral",
  "fontImports": ["https://fonts.googleapis.com/css2?family=..."],
  "acts": [
    { "id": "default", "label": "기본 상태", "description": "기본 화면 상태" }
  ]
}
<<<HTML>>>
<div class="...">...raw 1600x900 UI HTML & inline SVG on transparent root without <script>...</div>
<<<CSS>>>
/* raw CSS driving UI layout, Stage 01 visual craft & In/Loop/Out choreography via var(--gdt-...) with transparent root */
<<<JS>>>
// raw vanilla JS populating all tabs/states & wiring 100% live interactions
<<<END>>>`;
}

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function hexStringToOklch(hexStr) {
  if (typeof hexStr !== 'string') return null;
  const cleaned = hexStr.trim().replace(/^#/, '');
  let r, g, b, alpha;
  if (/^[0-9a-f]{3}$/i.test(cleaned)) {
    r = parseInt(cleaned[0] + cleaned[0], 16) / 255;
    g = parseInt(cleaned[1] + cleaned[1], 16) / 255;
    b = parseInt(cleaned[2] + cleaned[2], 16) / 255;
  } else if (/^[0-9a-f]{6}$/i.test(cleaned)) {
    r = parseInt(cleaned.slice(0, 2), 16) / 255;
    g = parseInt(cleaned.slice(2, 4), 16) / 255;
    b = parseInt(cleaned.slice(4, 6), 16) / 255;
  } else if (/^[0-9a-f]{8}$/i.test(cleaned)) {
    r = parseInt(cleaned.slice(0, 2), 16) / 255;
    g = parseInt(cleaned.slice(2, 4), 16) / 255;
    b = parseInt(cleaned.slice(4, 6), 16) / 255;
    alpha = parseInt(cleaned.slice(6, 8), 16) / 255;
  } else {
    return null;
  }

  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bLab = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.sqrt(a * a + bLab * bLab);
  let h = (Math.atan2(bLab, a) * 180) / Math.PI;
  if (h < 0) h += 360;

  const out = {
    l: Math.max(0.02, Math.min(0.99, Number(L.toFixed(3)))),
    c: Math.max(0, Math.min(0.35, Number(C.toFixed(3)))),
    h: Number((C < 0.0005 ? 0 : h).toFixed(1)),
  };
  if (alpha !== undefined && alpha < 0.995) {
    out.alpha = Math.max(0.05, Math.min(1, Number(alpha.toFixed(2))));
  }
  return out;
}

function normalizeOklch(v, fallback) {
  if (typeof v === 'string') {
    const converted = hexStringToOklch(v);
    if (converted) return converted;
    return fallback;
  }
  if (!v || typeof v !== 'object') return fallback;
  if (typeof v.hex === 'string') {
    const converted = hexStringToOklch(v.hex);
    if (converted) return converted;
  }
  const l = Number(v.l);
  const c = Number(v.c);
  const h = Number(v.h);
  if (!Number.isFinite(l) || !Number.isFinite(c) || !Number.isFinite(h)) return fallback;
  const out = {
    l: Math.max(0.03, Math.min(0.985, Number(l.toFixed(3)))),
    c: Math.max(0, Math.min(0.32, Number(c.toFixed(3)))),
    h: Number((((h % 360) + 360) % 360).toFixed(1)),
  };
  if (v.alpha !== undefined && Number.isFinite(Number(v.alpha))) {
    out.alpha = Math.max(0.05, Math.min(1, Number(Number(v.alpha).toFixed(2))));
  }
  return out;
}

function sanitizeDraftHtml(html) {
  if (typeof html !== 'string' || !html.trim()) return undefined;
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<(object|embed|meta|link|base)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim()
    .slice(0, 32000);
}

function sanitizeDraftCss(css) {
  if (typeof css !== 'string' || !css.trim()) return undefined;
  return css
    .replace(/<\/style>/gi, '')
    .replace(/@import\s+(?:url\()?\s*['"]?(?!https:\/\/fonts\.googleapis\.com|https:\/\/cdn\.jsdelivr\.net|https:\/\/fastly\.jsdelivr\.net)[^;'")]+['"]?\)?[^;]*;/gi, '')
    .replace(/expression\s*\(/gi, '')
    .replace(/javascript:/gi, '')
    .trim()
    .slice(0, 32000);
}

function sanitizeFontImports(urls) {
  if (!Array.isArray(urls)) return undefined;
  const safe = urls
    .map((u) => String(u || '').trim())
    .filter((u) =>
      /^https:\/\/(fonts\.googleapis\.com|cdn\.jsdelivr\.net|fastly\.jsdelivr\.net|unpkg\.com)\//i.test(u)
    )
    .slice(0, 6);
  return safe.length > 0 ? safe : undefined;
}

function sanitizeScreenHtml(html) {
  if (typeof html !== 'string' || !html.trim()) return undefined;
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?(?:script|iframe|object|embed|meta|link|base|style)\b[^>]*>/gi, '')
    .replace(/(?:href|src|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, '')
    .trim()
    .slice(0, 100000);
}

function sanitizeScreenCss(css) {
  if (typeof css !== 'string' || !css.trim()) return undefined;
  return css
    .replace(/<\/style>/gi, '')
    .replace(/@import\b[^;]+;?/gi, '')
    .replace(/expression\s*\(/gi, 'blocked(')
    .replace(/javascript\s*:/gi, '')
    .trim()
    .slice(0, 80000);
}

function sanitizeScreenJs(js) {
  if (typeof js !== 'string' || !js.trim()) return undefined;
  return js
    .replace(/<\/script/gi, '<\\/script')
    .trim()
    .slice(0, 60000);
}

function stripOuterCodeFence(str) {
  const trimmed = String(str || '').trim();
  const match = trimmed.match(/^```[a-z0-9_-]*\s*\r?\n([\s\S]*?)\r?\n```\s*$/i);
  return match ? match[1].trim() : trimmed;
}

function parseDelimitedScreenResponse(rawText) {
  const text = String(rawText || '');
  const markerRe = /<<<(META|HTML|CSS|JS|END)>>>/gi;
  const markers = [];
  let m;
  while ((m = markerRe.exec(text)) !== null) {
    markers.push({
      tag: m[1].toUpperCase(),
      index: m.index,
      endIndex: m.index + m[0].length,
    });
  }

  if (markers.length > 0 && markers.some((x) => x.tag === 'HTML')) {
    const blocks = {};
    for (let i = 0; i < markers.length; i++) {
      const cur = markers[i];
      if (cur.tag === 'END') break;
      const next = markers[i + 1];
      const slice = text.slice(cur.endIndex, next ? next.index : text.length);
      blocks[cur.tag] = stripOuterCodeFence(slice);
    }

    const metaObj = blocks.META ? extractJsonObject(blocks.META) || {} : {};
    const htmlStr = blocks.HTML || '';
    const cssStr = blocks.CSS || '';
    const jsStr = blocks.JS || '';

    if (htmlStr.trim().length > 0) {
      return {
        summary: metaObj.summary,
        screen: {
          ...metaObj,
          customHtml: htmlStr,
          customCss: cssStr,
          customJs: jsStr,
        },
      };
    }
  }

  // Fallback: model responded with legacy single JSON object
  const jsonFallback = extractJsonObject(text);
  if (jsonFallback) return jsonFallback;
  return null;
}

function pickCleanStringRecord(obj, allowedKeys, maxLen = 420) {
  if (!obj || typeof obj !== 'object') return {};
  const out = {};
  for (const key of allowedKeys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) {
      out[key] = val.trim().slice(0, maxLen);
    }
  }
  return out;
}

function normalizeStyleContract(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const sourceSummary = typeof raw.sourceSummary === 'string' ? raw.sourceSummary.trim().slice(0, 320) : '';
  const designThesis = typeof raw.designThesis === 'string' ? raw.designThesis.trim().slice(0, 500) : '';

  const uiPalette = pickCleanStringRecord(
    raw.uiPalette,
    [
      'outerKeyline',
      'frameFill',
      'innerHighlight',
      'insetWell',
      'cardFill',
      'activeAccent',
      'secondaryAccent',
      'mutedFill',
      'textPrimary',
      'textSecondary',
      'textStroke',
    ],
    120
  );

  const frameStack = pickCleanStringRecord(
    raw.frameStack,
    ['borderLayers', 'cornerGeometry', 'cornerOrnament', 'shadowAndBevel', 'dividerStyle'],
    420
  );

  const materialAndLight = pickCleanStringRecord(
    raw.materialAndLight,
    ['materiality', 'lightDirection', 'glossOrGradient', 'surfaceTexture', 'transparency'],
    420
  );

  const componentRecipes = pickCleanStringRecord(
    raw.componentRecipes,
    ['header', 'tabs', 'primaryButton', 'secondaryButton', 'gauges', 'slots', 'badgeAndCounter', 'typography'],
    460
  );

  const forbiddenAntiPatterns = Array.isArray(raw.forbiddenAntiPatterns)
    ? raw.forbiddenAntiPatterns
        .map((s) => (typeof s === 'string' ? s.trim().slice(0, 220) : ''))
        .filter(Boolean)
        .slice(0, 8)
    : [];

  const observed = Array.isArray(raw.observedVsInferred?.observed)
    ? raw.observedVsInferred.observed
        .map((s) => (typeof s === 'string' ? s.trim().slice(0, 240) : ''))
        .filter(Boolean)
        .slice(0, 6)
    : [];

  const inferred = Array.isArray(raw.observedVsInferred?.inferred)
    ? raw.observedVsInferred.inferred
        .map((s) => (typeof s === 'string' ? s.trim().slice(0, 240) : ''))
        .filter(Boolean)
        .slice(0, 4)
    : [];

  const uiRegions = [];
  if (Array.isArray(raw.uiRegions)) {
    for (const region of raw.uiRegions) {
      if (!region || typeof region !== 'object') continue;
      const refIndex = Math.max(0, Math.floor(Number(region.refIndex) || 0));
      const x = Number(region.x);
      const y = Number(region.y);
      const w = Number(region.w);
      const h = Number(region.h);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) continue;
      const cx = Math.max(0, Math.min(0.96, x));
      const cy = Math.max(0, Math.min(0.96, y));
      const cw = Math.max(0, Math.min(1 - cx, w));
      const ch = Math.max(0, Math.min(1 - cy, h));
      if (cw < 0.04 || ch < 0.04) continue;
      uiRegions.push({
        refIndex,
        label: typeof region.label === 'string' && region.label.trim() ? region.label.trim().slice(0, 80) : `UI 영역 ${uiRegions.length + 1}`,
        x: Number(cx.toFixed(4)),
        y: Number(cy.toFixed(4)),
        w: Number(cw.toFixed(4)),
        h: Number(ch.toFixed(4)),
      });
      if (uiRegions.length >= 3) break;
    }
  }

  const variationBriefs = {};
  if (raw.variationBriefs && typeof raw.variationBriefs === 'object') {
    for (const letter of ['A', 'B', 'C', 'D']) {
      const candidate = raw.variationBriefs[letter] ?? raw.variationBriefs[letter.toLowerCase()];
      const cleaned = pickCleanStringRecord(
        candidate,
        [
          'label',
          'keepInvariants',
          'paletteShift',
          'geometryAndOrnament',
          'surfaceAndDepth',
          'layoutAndDensity',
          'mustDifferFrom',
        ],
        320
      );
      if (Object.keys(cleaned).length > 0) {
        variationBriefs[letter] = cleaned;
      }
    }
  }

  const hasSubstance =
    Boolean(sourceSummary) ||
    Boolean(designThesis) ||
    Object.keys(uiPalette).length >= 2 ||
    Object.keys(frameStack).length >= 2 ||
    Object.keys(componentRecipes).length >= 2;
  if (!hasSubstance) return null;

  return {
    sourceSummary: sourceSummary || '레퍼런스 UI 조형 문법',
    designThesis: designThesis || sourceSummary || '레퍼런스 UI 크롬의 테두리 적층과 재질 문법을 재현합니다.',
    uiPalette,
    frameStack,
    materialAndLight,
    componentRecipes,
    forbiddenAntiPatterns,
    ...(observed.length > 0 || inferred.length > 0 ? { observedVsInferred: { observed, inferred } } : {}),
    ...(uiRegions.length > 0 ? { uiRegions } : {}),
    ...(Object.keys(variationBriefs).length > 0 ? { variationBriefs } : {}),
  };
}

function parseDelimitedDraftResponse(rawText) {
  const text = String(rawText || '');
  const markerRe = /<<<(META|HTML|CSS|END)>>>/gi;
  const markers = [];
  let m;
  while ((m = markerRe.exec(text)) !== null) {
    markers.push({
      tag: m[1].toUpperCase(),
      index: m.index,
      endIndex: m.index + m[0].length,
    });
  }

  if (markers.length > 0 && markers.some((x) => x.tag === 'META' || x.tag === 'HTML')) {
    const blocks = {};
    for (let i = 0; i < markers.length; i++) {
      const cur = markers[i];
      if (cur.tag === 'END') break;
      const next = markers[i + 1];
      const slice = text.slice(cur.endIndex, next ? next.index : text.length);
      blocks[cur.tag] = stripOuterCodeFence(slice);
    }

    const metaObj = blocks.META ? extractJsonObject(blocks.META) || {} : {};
    const htmlStr = blocks.HTML || metaObj.previewHtml || '';
    const cssStr = blocks.CSS || metaObj.previewCss || '';

    if (htmlStr.trim().length > 0 || metaObj.pillars || metaObj.title) {
      return {
        ...metaObj,
        ...(htmlStr.trim().length > 0 ? { previewHtml: htmlStr } : {}),
        ...(cssStr.trim().length > 0 ? { previewCss: cssStr } : {}),
      };
    }
  }

  // Fallback: model responded with legacy single JSON object
  const jsonFallback = extractJsonObject(text);
  if (jsonFallback) return jsonFallback;
  return null;
}

function parseCriticPatchResponse(rawText) {
  const text = String(rawText || '');
  const markerRe = /<<<(CSS|HTML|END)>>>/gi;
  const markers = [];
  let m;
  while ((m = markerRe.exec(text)) !== null) {
    markers.push({
      tag: m[1].toUpperCase(),
      index: m.index,
      endIndex: m.index + m[0].length,
    });
  }

  if (markers.length > 0 && markers.some((x) => x.tag === 'CSS')) {
    const blocks = {};
    for (let i = 0; i < markers.length; i++) {
      const cur = markers[i];
      if (cur.tag === 'END') break;
      const next = markers[i + 1];
      const slice = text.slice(cur.endIndex, next ? next.index : text.length);
      blocks[cur.tag] = stripOuterCodeFence(slice);
    }

    const cleanCss = sanitizeDraftCss(blocks.CSS || '');
    if (!cleanCss || cleanCss.length < 120) return null;

    let cleanHtml;
    if (blocks.HTML) {
      const sanitized = sanitizeDraftHtml(blocks.HTML);
      const withoutComments = sanitized ? sanitized.replace(/<!--[\s\S]*?-->/g, '').trim() : '';
      if (withoutComments.length >= 80 && /<[a-z]/i.test(withoutComments)) {
        cleanHtml = sanitized;
      }
    }

    return {
      previewCss: cleanCss,
      ...(cleanHtml ? { previewHtml: cleanHtml } : {}),
    };
  }

  // Fallback: model responded with JSON patch
  const jsonFallback = extractJsonObject(text);
  if (jsonFallback && typeof jsonFallback === 'object') {
    const cleanCss = sanitizeDraftCss(jsonFallback.previewCss || jsonFallback.css || '');
    if (cleanCss && cleanCss.length >= 120) {
      const rawHtml = jsonFallback.previewHtml || jsonFallback.html;
      const sanitizedHtml = rawHtml ? sanitizeDraftHtml(rawHtml) : undefined;
      const withoutComments = sanitizedHtml ? sanitizedHtml.replace(/<!--[\s\S]*?-->/g, '').trim() : '';
      const validHtml = withoutComments.length >= 80 && /<[a-z]/i.test(withoutComments) ? sanitizedHtml : undefined;
      return {
        previewCss: cleanCss,
        ...(validHtml ? { previewHtml: validHtml } : {}),
      };
    }
  }

  return null;
}

const VALID_CONTAINERS = new Set(['solid', 'outlined', 'glass', 'beveled', 'hardShadow', 'minimal']);
const VALID_SILHOUETTES = new Set(['rect', 'rounded', 'chamfer', 'notch', 'octagon', 'skew']);
const VALID_INNER = new Set(['none', 'solid', 'dashed', 'double', 'stitch']);
const VALID_ORNAMENTS = new Set(['none', 'bracket', 'diamond', 'tack', 'filigree', 'rune', 'stepped', 'crosshair']);
const VALID_DIVIDERS = new Set(['line', 'perforated', 'diamondRule', 'techTick', 'ornateCrest']);
const DIVIDER_SYNONYMS = { fade: 'diamondRule', ornament: 'ornateCrest', double: 'line' };
const VALID_PATTERNS = new Set(['none', 'diagonalHatch', 'scanline', 'linen', 'noise', 'halftone', 'arcaneGrid']);

function normalizeDraftPillars(raw, fallback) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const pal = p.color?.palette || {};
  const fbPal = fallback?.color?.palette || {
    canvas: { l: 0.14, c: 0.015, h: 240 },
    panel: { l: 0.2, c: 0.02, h: 240 },
    card: { l: 0.26, c: 0.02, h: 240 },
    border: { l: 0.42, c: 0.035, h: 240 },
    text: { l: 0.96, c: 0.01, h: 240 },
    secondaryText: { l: 0.74, c: 0.02, h: 240 },
    accent: { l: 0.72, c: 0.17, h: 205 },
    secondaryAccent: { l: 0.7, c: 0.14, h: 155 },
  };
  const sem = p.color?.semantic;

  const typography = {
    displayFamily: Array.isArray(p.typography?.displayFamily) && p.typography.displayFamily.length
      ? p.typography.displayFamily.map(String)
      : fallback?.typography?.displayFamily || ['Pretendard', 'sans-serif'],
    bodyFamily: Array.isArray(p.typography?.bodyFamily) && p.typography.bodyFamily.length
      ? p.typography.bodyFamily.map(String)
      : fallback?.typography?.bodyFamily || ['Pretendard', 'Malgun Gothic', 'sans-serif'],
    monoFamily: Array.isArray(p.typography?.monoFamily) && p.typography.monoFamily.length
      ? p.typography.monoFamily.map(String)
      : fallback?.typography?.monoFamily || ['JetBrains Mono', 'Consolas', 'monospace'],
    scale: Number.isFinite(Number(p.typography?.scale))
      ? Math.max(0.85, Math.min(1.25, Number(p.typography.scale)))
      : fallback?.typography?.scale ?? 1.0,
    headingWeight: Number.isFinite(Number(p.typography?.headingWeight))
      ? Math.max(500, Math.min(900, Math.round(Number(p.typography.headingWeight) / 100) * 100))
      : fallback?.typography?.headingWeight ?? 700,
    summaryLabel: String(p.typography?.summaryLabel || fallback?.typography?.summaryLabel || '커스텀 서체 조합'),
  };

  const shape = {
    containerStyle: VALID_CONTAINERS.has(p.shape?.containerStyle)
      ? p.shape.containerStyle
      : fallback?.shape?.containerStyle || 'beveled',
    silhouette: VALID_SILHOUETTES.has(p.shape?.silhouette)
      ? p.shape.silhouette
      : fallback?.shape?.silhouette || 'rounded',
    corners: Number.isFinite(Number(p.shape?.corners))
      ? Math.max(0, Math.min(28, Math.round(Number(p.shape.corners))))
      : fallback?.shape?.corners ?? 8,
    strokeWidth: Number.isFinite(Number(p.shape?.strokeWidth))
      ? Math.max(0.5, Math.min(4, Number(p.shape.strokeWidth)))
      : fallback?.shape?.strokeWidth ?? 1.5,
    innerStrokeStyle: VALID_INNER.has(p.shape?.innerStrokeStyle)
      ? p.shape.innerStrokeStyle
      : fallback?.shape?.innerStrokeStyle || 'none',
    ornamentKind: VALID_ORNAMENTS.has(p.shape?.ornamentKind)
      ? p.shape.ornamentKind
      : fallback?.shape?.ornamentKind || 'none',
    dividerStyle: VALID_DIVIDERS.has(p.shape?.dividerStyle)
      ? p.shape.dividerStyle
      : DIVIDER_SYNONYMS[p.shape?.dividerStyle] || fallback?.shape?.dividerStyle || 'line',
    bottomLipDepth: Number.isFinite(Number(p.shape?.bottomLipDepth))
      ? Math.max(0, Math.min(10, Math.round(Number(p.shape.bottomLipDepth))))
      : fallback?.shape?.bottomLipDepth ?? 2,
    summaryLabel: String(p.shape?.summaryLabel || fallback?.shape?.summaryLabel || '컨테이너 형태'),
  };

  const surface = {
    patternKind: VALID_PATTERNS.has(p.surface?.patternKind)
      ? p.surface.patternKind
      : fallback?.surface?.patternKind || 'none',
    patternOpacity: Number.isFinite(Number(p.surface?.patternOpacity))
      ? Math.max(0, Math.min(0.25, Number(p.surface.patternOpacity)))
      : fallback?.surface?.patternOpacity ?? 0.08,
    glassBlurPx: Number.isFinite(Number(p.surface?.glassBlurPx))
      ? Math.max(0, Math.min(24, Math.round(Number(p.surface.glassBlurPx))))
      : fallback?.surface?.glassBlurPx ?? 0,
    sheenIntensity: Number.isFinite(Number(p.surface?.sheenIntensity))
      ? Math.max(0, Math.min(0.6, Number(p.surface.sheenIntensity)))
      : fallback?.surface?.sheenIntensity ?? 0.2,
    depth: Number.isFinite(Number(p.surface?.depth))
      ? Math.max(0, Math.min(1, Number(p.surface.depth)))
      : fallback?.surface?.depth ?? 0.35,
    shadowOpacity: Number.isFinite(Number(p.surface?.shadowOpacity))
      ? Math.max(0, Math.min(0.9, Number(p.surface.shadowOpacity)))
      : fallback?.surface?.shadowOpacity ?? 0.35,
    summaryLabel: String(p.surface?.summaryLabel || fallback?.surface?.summaryLabel || '표면 · 깊이'),
  };

  const density = ['compact', 'balanced', 'airy'].includes(p.spacing?.density)
    ? p.spacing.density
    : fallback?.spacing?.density || 'balanced';
  const spacing = {
    density,
    spacingScale: Number.isFinite(Number(p.spacing?.spacingScale))
      ? Math.max(0.75, Math.min(1.3, Number(p.spacing.spacingScale)))
      : fallback?.spacing?.spacingScale ?? (density === 'compact' ? 0.86 : density === 'airy' ? 1.16 : 1.0),
    summaryLabel: String(p.spacing?.summaryLabel || fallback?.spacing?.summaryLabel || '간격 리듬'),
  };

  const color = {
    palette: {
      canvas: normalizeOklch(pal.canvas, fbPal.canvas),
      panel: normalizeOklch(pal.panel, fbPal.panel),
      card: normalizeOklch(pal.card, fbPal.card),
      border: normalizeOklch(pal.border, fbPal.border),
      text: normalizeOklch(pal.text, fbPal.text),
      secondaryText: normalizeOklch(pal.secondaryText, fbPal.secondaryText),
      accent: normalizeOklch(pal.accent, fbPal.accent),
      secondaryAccent: normalizeOklch(pal.secondaryAccent, fbPal.secondaryAccent),
    },
    ...(sem && typeof sem === 'object'
      ? {
          semantic: {
            ...(sem.positive ? { positive: normalizeOklch(sem.positive, { l: 0.72, c: 0.17, h: 148 }) } : {}),
            ...(sem.warning ? { warning: normalizeOklch(sem.warning, { l: 0.78, c: 0.17, h: 78 }) } : {}),
            ...(sem.danger ? { danger: normalizeOklch(sem.danger, { l: 0.64, c: 0.21, h: 25 }) } : {}),
          },
        }
      : {}),
    summaryLabel: String(p.color?.summaryLabel || fallback?.color?.summaryLabel || '팔레트'),
  };

  return { color, typography, shape, surface, spacing };
}

function normalizeSingleDraft(rawInput, round = 1, slotIndex = 0) {
  const raw =
    rawInput && typeof rawInput === 'object'
      ? Array.isArray(rawInput.drafts) && rawInput.drafts[0]
        ? rawInput.drafts[0]
        : rawInput.draft && typeof rawInput.draft === 'object'
          ? rawInput.draft
          : rawInput
      : null;
  if (!raw || typeof raw !== 'object') return null;

  const letters = ['A', 'B', 'C', 'D'];
  const letter = letters[slotIndex] || String(slotIndex + 1);
  const titleStr = String(raw.title || `${letter}. 시안 ${slotIndex + 1}`);
  const prefixedTitle = /^[A-Z]\./.test(titleStr) ? titleStr : `${letter}. ${titleStr}`;
  const previewHtml = sanitizeDraftHtml(raw.previewHtml);
  const previewCss = sanitizeDraftCss(raw.previewCss);
  const fontImports = sanitizeFontImports(raw.fontImports);

  return {
    id: String(raw.id || `r${round}-${letter.toLowerCase()}`),
    title: prefixedTitle,
    branchTag: String(raw.branchTag || 'AI 해석 분기'),
    rationale: String(raw.rationale || 'AI가 컨셉과 레퍼런스를 분석해 도출한 시안입니다.'),
    borrowedTraits: Array.isArray(raw.borrowedTraits)
      ? raw.borrowedTraits.slice(0, 4).map(String)
      : ['AI 컨셉 해석'],
    source: 'ai-cli',
    pillars: normalizeDraftPillars(raw.pillars),
    ...(previewHtml ? { previewHtml } : {}),
    ...(previewCss ? { previewCss } : {}),
    ...(fontImports ? { fontImports } : {}),
    ...(raw.tokenOverrides && typeof raw.tokenOverrides === 'object'
      ? { tokenOverrides: raw.tokenOverrides }
      : {}),
  };
}

function normalizeDraftList(parsed, round = 1) {
  const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.drafts) ? parsed.drafts : [];
  if (arr.length === 0) return null;
  return arr
    .slice(0, 4)
    .map((raw, idx) => normalizeSingleDraft(raw, round, idx))
    .filter(Boolean);
}

async function runAiCliTask({ cliId, task, workspaceDir, payload, onProgress = null, jobId = null }) {
  const clis = detectLocalClis();
  const chosen = clis.find((c) => c.id === cliId && c.available);
  if (!chosen || !chosen.commandPath) {
    return {
      ok: false,
      error: `'${cliId}' CLI를 찾을 수 없습니다. 설치 및 로그인 상태를 확인하거나 다른 연결 방식을 선택해 주세요.`,
    };
  }

  const reportProgress = (label, extra = {}) => {
    if (typeof onProgress !== 'function') return;
    try {
      onProgress({ task, cliId, jobId, label, ...extra });
    } catch {
      // Ignore progress callback error
    }
  };

  const imagePaths = [];
  const resolvedImageRefs = [];
  if (task === 'drafts' && Array.isArray(payload?.references)) {
    for (const ref of payload.references) {
      if (ref?.workspacePath) {
        const abs = resolve(workspaceDir, ref.workspacePath);
        if (existsSync(abs)) {
          imagePaths.push(abs);
          resolvedImageRefs.push({
            absPath: abs,
            name: String(ref.name || basename(abs)),
            intent: ref.intent || 'all',
            note: ref.note || '',
          });
        }
      }
    }
  }

  // Stage 01 3-Stage High-Fidelity Pipeline:
  // Step 1: Extract UiStyleContract (pure UI chrome grammar + anti-patterns + UI crop boxes)
  // Step 2: Generate 4 parallel drafts in raw <<<META>>>/<<<HTML>>>/<<<CSS>>> blocks using cropped UI refs
  // Step 3: Render-and-Compare (capture 640x400 PNGs via Electron offscreen BrowserWindow -> 1-pass VLM critic polish)
  if (task === 'drafts') {
    const startAllMs = Date.now();
    const round = payload?.round || 1;
    const jobTempDir = mkdtempSync(join(tmpdir(), 'gdt-drafts-job-'));
    const isCanceled = () => Boolean(jobId && canceledJobIds.has(jobId));

    try {
      // ── Step 1 (1/3단계): UI 조형 문법 계약서 추출 + UI 크롬 크롭 ──
      let styleContract = payload?.styleContract ? normalizeStyleContract(payload.styleContract) : null;
      const step1Heartbeat = setInterval(() => {
        reportProgress(
          `${chosen.label}가 UI 조형 문법을 분석 중... (1/3단계 · ${formatElapsedKo(Date.now() - startAllMs)})`
        );
      }, 5000);
      reportProgress(`${chosen.label}가 UI 조형 문법을 분석 중... (1/3단계)`);
      let step1Res;
      try {
        const step1Prompt = buildStyleContractPrompt(payload, workspaceDir, cliId, resolvedImageRefs);
        step1Res = await spawnCliCommand(
          cliId,
          chosen.commandPath,
          step1Prompt,
          workspaceDir,
          imagePaths,
          240000,
          null,
          null,
          jobId
        );
      } finally {
        clearInterval(step1Heartbeat);
      }

      if (step1Res?.canceled || isCanceled()) {
        return {
          ok: false,
          canceled: true,
          error: '사용자가 AI 작업을 취소했습니다.',
          cliId,
          durationMs: Date.now() - startAllMs,
        };
      }

      if (step1Res?.ok) {
        const parsedContract = extractJsonObject(step1Res.rawText);
        const normalizedContract = normalizeStyleContract(parsedContract);
        if (normalizedContract) {
          styleContract = normalizedContract;
        }
      }

      // Crop pure UI chrome regions from full screenshots when Electron nativeImage helper is available
      let croppedRefs = [];
      if (
        imagePaths.length > 0 &&
        Array.isArray(styleContract?.uiRegions) &&
        styleContract.uiRegions.length > 0 &&
        typeof visualHelpers.cropReferenceRegions === 'function'
      ) {
        try {
          croppedRefs = visualHelpers.cropReferenceRegions(
            imagePaths,
            styleContract.uiRegions,
            join(jobTempDir, 'crops')
          );
        } catch {
          croppedRefs = [];
        }
      }

      const visualRefs =
        Array.isArray(croppedRefs) && croppedRefs.length > 0
          ? croppedRefs.map((c) => ({ path: c.path, label: c.label }))
          : resolvedImageRefs.map((r) => ({ path: r.absPath, label: r.name }));
      const step2ImagePaths = visualRefs.map((v) => v.path);

      if (isCanceled()) {
        return {
          ok: false,
          canceled: true,
          error: '사용자가 AI 작업을 취소했습니다.',
          cliId,
          durationMs: Date.now() - startAllMs,
        };
      }

      // ── Step 2 (2/3단계): UI 스타일 계약서 기반 시안 4종 병렬 생성 ──
      let doneCount = 0;
      const draftHeartbeat = setInterval(() => {
        reportProgress(
          `${chosen.label}가 UI 문법 기반 시안 4종을 생성 중... (2/3단계 · ${doneCount}/4 완료 · ${formatElapsedKo(Date.now() - startAllMs)})`
        );
      }, 5000);
      reportProgress(`${chosen.label}가 UI 문법 기반 시안 4종을 생성 중... (2/3단계 · 0/4 완료)`);
      let slotResults;
      try {
        slotResults = await Promise.all(
          DRAFT_SLOTS.map(async (slot, idx) => {
            const slotPrompt = buildSingleDraftPrompt(payload, workspaceDir, slot, {
              cliId,
              styleContract,
              visualRefs,
            });
            const res = await spawnCliCommand(
              cliId,
              chosen.commandPath,
              slotPrompt,
              workspaceDir,
              step2ImagePaths,
              360000,
              null,
              null,
              jobId
            );
            doneCount += 1;
            reportProgress(
              `${chosen.label}가 UI 문법 기반 시안 4종을 생성 중... (2/3단계 · ${doneCount}/4 완료 · ${formatElapsedKo(Date.now() - startAllMs)})`
            );
            if (!res.ok) {
              return { ok: false, canceled: Boolean(res.canceled), error: res.error, idx, slot };
            }
            const parsed = parseDelimitedDraftResponse(res.rawText);
            if (!parsed) {
              const preview = String(res.rawText || '').trim().replace(/\s+/g, ' ').slice(0, 140);
              return {
                ok: false,
                canceled: false,
                error: preview ? `시안 파싱 실패 (${preview})` : '시안 파싱 실패',
                idx,
                slot,
              };
            }
            const draft = normalizeSingleDraft(parsed, round, idx);
            if (!draft) {
              return { ok: false, canceled: false, error: '시안 구조 누락', idx, slot };
            }
            draft.id = `r${round}-${slot.idSuffix}`;
            return { ok: true, draft, idx, slot };
          })
        );
      } finally {
        clearInterval(draftHeartbeat);
      }

      if (slotResults.some((r) => r.canceled) || isCanceled()) {
        return {
          ok: false,
          canceled: true,
          error: '사용자가 AI 작업을 취소했습니다.',
          cliId,
          durationMs: Date.now() - startAllMs,
        };
      }

      const validEntries = slotResults
        .filter((r) => r.ok && r.draft)
        .sort((a, b) => a.idx - b.idx);
      const drafts = validEntries.map((r) => r.draft);

      if (drafts.length === 0) {
        const firstErr = slotResults.find((r) => !r.ok)?.error || '시안 생성 실패';
        return {
          ok: false,
          error: `${cliId} CLI 시안 생성에 실패했습니다: ${firstErr}`,
          cliId,
          durationMs: Date.now() - startAllMs,
        };
      }

      // ── Step 3 (3/3단계): 오프스크린 렌더링 캡처 + Render-and-Compare 1회 시각 교정 ──
      if (typeof visualHelpers.captureSpecimenPng === 'function' && !isCanceled()) {
        const renderDir = join(jobTempDir, 'renders');
        const renderCandidates = validEntries.filter((e) => e.draft.previewHtml && e.draft.previewCss);
        if (renderCandidates.length > 0) {
          reportProgress(
            `${chosen.label}가 시안 렌더링 캡처 및 시각 교정 준비 중... (3/3단계 · ${formatElapsedKo(Date.now() - startAllMs)})`
          );
          const capturedItems = [];
          for (const entry of renderCandidates) {
            if (isCanceled()) break;
            const panelL = entry.draft.pillars?.color?.palette?.panel?.l ?? 0.2;
            const backdropColor = panelL >= 0.57 ? '#e5e5e5' : '#1c1c1e';
            const pngPath = join(renderDir, `draft-${entry.draft.id}.png`);
            try {
              const capRes = await visualHelpers.captureSpecimenPng({
                html: entry.draft.previewHtml,
                css: entry.draft.previewCss,
                fontImports: entry.draft.fontImports || [],
                outPath: pngPath,
                backdropColor,
              });
              if (capRes?.ok && existsSync(pngPath)) {
                capturedItems.push({ ...entry, pngPath });
              }
            } catch {
              // Skip capture failure for this slot
            }
          }

          if (isCanceled()) {
            return {
              ok: false,
              canceled: true,
              error: '사용자가 AI 작업을 취소했습니다.',
              cliId,
              durationMs: Date.now() - startAllMs,
            };
          }

          if (capturedItems.length > 0) {
            let criticDone = 0;
            const totalCritic = capturedItems.length;
            const criticHeartbeat = setInterval(() => {
              reportProgress(
                `${chosen.label}가 레퍼런스 대비 시각 교정 중... (3/3단계 · ${criticDone}/${totalCritic} 완료 · ${formatElapsedKo(Date.now() - startAllMs)})`
              );
            }, 5000);
            reportProgress(
              `${chosen.label}가 레퍼런스 대비 시각 교정 중... (3/3단계 · 0/${totalCritic} 완료)`
            );
            let criticResults;
            try {
              criticResults = await Promise.all(
                capturedItems.map(async (item) => {
                  const criticPrompt = buildVisualCriticPrompt({
                    cliId,
                    slot: item.slot,
                    styleContract,
                    visualRefs,
                    renderedPngPath: item.pngPath,
                    currentHtml: item.draft.previewHtml,
                    currentCss: item.draft.previewCss,
                  });
                  const criticImages = [...step2ImagePaths, item.pngPath];
                  const cRes = await spawnCliCommand(
                    cliId,
                    chosen.commandPath,
                    criticPrompt,
                    workspaceDir,
                    criticImages,
                    240000,
                    null,
                    null,
                    jobId
                  );
                  criticDone += 1;
                  reportProgress(
                    `${chosen.label}가 레퍼런스 대비 시각 교정 중... (3/3단계 · ${criticDone}/${totalCritic} 완료 · ${formatElapsedKo(Date.now() - startAllMs)})`
                  );
                  if (!cRes.ok) {
                    return { ok: false, canceled: Boolean(cRes.canceled), item };
                  }
                  const patch = parseCriticPatchResponse(cRes.rawText);
                  return { ok: Boolean(patch), canceled: false, patch, item };
                })
              );
            } finally {
              clearInterval(criticHeartbeat);
            }

            if (criticResults.some((r) => r.canceled) || isCanceled()) {
              return {
                ok: false,
                canceled: true,
                error: '사용자가 AI 작업을 취소했습니다.',
                cliId,
                durationMs: Date.now() - startAllMs,
              };
            }

            for (const r of criticResults) {
              if (r.ok && r.patch) {
                r.item.draft.previewCss = r.patch.previewCss;
                if (r.patch.previewHtml) {
                  r.item.draft.previewHtml = r.patch.previewHtml;
                }
              }
            }
          }
        }
      }

      const durationMs = Date.now() - startAllMs;
      return {
        ok: true,
        task,
        cliId,
        durationMs,
        drafts,
        ...(styleContract ? { styleContract } : {}),
      };
    } finally {
      if (jobId) canceledJobIds.delete(jobId);
      try {
        rmSync(jobTempDir, { recursive: true, force: true });
      } catch {
        // Ignore temp dir cleanup error
      }
    }
  }

  let promptText = '';
  if (task === 'materialize') {
    promptText = buildMaterializePrompt(payload);
  } else if (task === 'screen-mockup' || task === 'apply-feedback') {
    promptText = buildScreenMockupPrompt(payload);
  } else {
    return { ok: false, error: `알 수 없는 AI 작업: ${task}` };
  }

  const isScreenTask = task === 'screen-mockup' || task === 'apply-feedback';
  const taskIdleTimeoutMs = task === 'materialize' ? 240000 : 600000;
  const screenName = payload?.screenPlan?.name || payload?.screenPlan?.id || '화면';
  if (isScreenTask) {
    const actionLabel = task === 'screen-mockup' ? '생성 중...' : '피드백 반영 중...';
    reportProgress(`${chosen.label}가 '${screenName}' ${actionLabel}`);
  } else if (task === 'materialize') {
    reportProgress(`${chosen.label}가 디자인 토큰을 구체화 중...`);
  }
  // Pass null for reasoning effort so Codex/Claude run at their full native model capability.
  const res = await spawnCliCommand(
    cliId,
    chosen.commandPath,
    promptText,
    workspaceDir,
    imagePaths,
    taskIdleTimeoutMs,
    null,
    (p) => {
      const suffix = p?.detail ? ` (${p.detail})` : '';
      if (isScreenTask) {
        const actionLabel = task === 'screen-mockup' ? '생성 중...' : '피드백 반영 중...';
        reportProgress(`${chosen.label}가 '${screenName}' ${actionLabel}${suffix}`);
      } else if (task === 'materialize') {
        reportProgress(`${chosen.label}가 디자인 토큰을 구체화 중...${suffix}`);
      }
    },
    jobId
  );
  if (!res.ok) {
    return {
      ok: false,
      canceled: Boolean(res.canceled),
      error: res.error,
      cliId,
      durationMs: res.durationMs,
    };
  }

  const parsed = isScreenTask ? parseDelimitedScreenResponse(res.rawText) : extractJsonObject(res.rawText);
  if (!parsed) {
    const preview = String(res.rawText || '').trim().replace(/\s+/g, ' ').slice(0, 180);
    return {
      ok: false,
      error: preview
        ? `${cliId} CLI가 기대한 형식 대신 다음 메시지를 반환했습니다: ${preview}`
        : `${cliId} CLI 응답에서 유효한 화면 데이터를 추출하지 못했습니다.`,
      rawPreview: String(res.rawText || '').slice(0, 400),
      cliId,
      durationMs: res.durationMs,
    };
  }

  if (task === 'materialize') {
    const refinedPillars = normalizeDraftPillars(parsed.pillars, payload?.mixedPillars);
    const rawOverrides =
      parsed.tokenOverrides && typeof parsed.tokenOverrides === 'object' ? parsed.tokenOverrides : {};
    const tokenOverrides = {};
    const clampNum = (v, min, max, fb) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fb;
    };
    for (const [key, val] of Object.entries(rawOverrides)) {
      if (key.startsWith('color.') && typeof val === 'string') {
        const converted = hexStringToOklch(val);
        if (converted) tokenOverrides[key] = converted;
      } else if (key.startsWith('elevation.') && val && typeof val === 'object') {
        tokenOverrides[key] = {
          offsetY: Math.round(clampNum(val.offsetY, 0, 40, 6)),
          blurPx: Math.round(clampNum(val.blurPx, 0, 64, 16)),
          spreadPx: Math.round(clampNum(val.spreadPx, -12, 12, 0)),
          opacity: Number(clampNum(val.opacity, 0, 0.95, 0.34).toFixed(2)),
          hardEdge: Boolean(val.hardEdge),
        };
      } else if (key.startsWith('scrim.') && val && typeof val === 'object') {
        tokenOverrides[key] = {
          dimOpacity: Number(clampNum(val.dimOpacity, 0, 0.92, 0.56).toFixed(2)),
          blurPx: Math.round(clampNum(val.blurPx, 0, 28, 6)),
        };
      } else if (key.startsWith('interaction.') && val && typeof val === 'object') {
        tokenOverrides[key] = {
          lightnessDelta: Number(clampNum(val.lightnessDelta, -0.2, 0.2, 0.05).toFixed(2)),
          scale: Number(clampNum(val.scale, 0.88, 1.12, 1.0).toFixed(3)),
          offsetYPx: Number(clampNum(val.offsetYPx, -6, 6, 0).toFixed(1)),
          borderBoost: Number(clampNum(val.borderBoost, 0, 1, 0.3).toFixed(2)),
          ringWidthPx: Number(clampNum(val.ringWidthPx, 0, 5, 0).toFixed(1)),
          ringOffsetPx: Number(clampNum(val.ringOffsetPx, 0, 6, 0).toFixed(1)),
          glowIntensity: Number(clampNum(val.glowIntensity, 0, 1, 0.15).toFixed(2)),
          opacity: Number(clampNum(val.opacity, 0.15, 1, 1).toFixed(2)),
          saturationScale: Number(clampNum(val.saturationScale, 0, 1.4, 1).toFixed(2)),
        };
      } else if ((key.startsWith('motion.in.') || key.startsWith('motion.out.')) && val && typeof val === 'object') {
        const ez = Array.isArray(val.easing) && val.easing.length === 4
          ? [
              Number(clampNum(val.easing[0], 0, 1, 0.2).toFixed(2)),
              Number(clampNum(val.easing[1], -0.4, 1.6, 0.9).toFixed(2)),
              Number(clampNum(val.easing[2], 0, 1, 0.24).toFixed(2)),
              Number(clampNum(val.easing[3], -0.4, 1.6, 1.0).toFixed(2)),
            ]
          : [0.18, 0.9, 0.24, 1.0];
        tokenOverrides[key] = {
          durationMs: Math.round(clampNum(val.durationMs, 40, 800, 200)),
          easing: ez,
          offsetYPx: Math.round(clampNum(val.offsetYPx, -32, 32, 10)),
          scaleFrom: Number(clampNum(val.scaleFrom, 0.75, 1.15, 0.96).toFixed(2)),
          staggerMs: Math.round(clampNum(val.staggerMs, 0, 120, 0)),
        };
      } else if (key.startsWith('motion.loop.') && val && typeof val === 'object') {
        const validWf = ['sine', 'pulse', 'sweep', 'stepped'].includes(val.waveform) ? val.waveform : 'sine';
        const validFb = ['static', 'opacityOnly', 'borderOnly'].includes(val.reducedMotionFallback)
          ? val.reducedMotionFallback
          : 'static';
        tokenOverrides[key] = {
          periodMs: Math.round(clampNum(val.periodMs, 400, 6000, 1800)),
          restIntervalMs: Math.round(clampNum(val.restIntervalMs, 0, 5000, 0)),
          amplitude: Number(clampNum(val.amplitude, 0.05, 1, 0.4).toFixed(2)),
          waveform: validWf,
          phaseOffsetMs: Math.round(clampNum(val.phaseOffsetMs, 0, 1200, 0)),
          reducedMotionFallback: validFb,
        };
      } else {
        tokenOverrides[key] = val;
      }
    }
    return {
      ok: true,
      task,
      cliId,
      durationMs: res.durationMs,
      summary: String(parsed.summary || `${chosen.label}가 시각·UX 디자인 토큰을 구체화했습니다.`),
      pillars: refinedPillars,
      tokenOverrides,
    };
  }

  if (isScreenTask) {
    const rawScreen =
      parsed.screen ||
      (parsed.customHtml || (parsed.id && (parsed.root || parsed.acts)) ? parsed : null);
    const customHtml = sanitizeScreenHtml(rawScreen?.customHtml || rawScreen?.previewHtml);
    const customCss = sanitizeScreenCss(rawScreen?.customCss || rawScreen?.previewCss);
    const customJs = sanitizeScreenJs(rawScreen?.customJs);
    const fontImports = sanitizeFontImports(
      rawScreen?.fontImports || payload?.conceptStyleReference?.fontImports
    );
    const screenId = payload?.screenPlan?.id || rawScreen?.id;
    const fallbackRoot = {
      id: `${screenId || 'screen'}-root`,
      kind: 'SafeZone',
      layout: { anchor: 'stretch' },
      children: [],
    };
    const rootNode = rawScreen?.root || rawScreen?.acts?.[0]?.root || (customHtml ? fallbackRoot : null);
    if (!rawScreen || typeof screenId !== 'string' || (!customHtml && !rootNode)) {
      return {
        ok: false,
        error: `${cliId} CLI가 유효한 화면 목업 데이터를 반환하지 않았습니다.`,
        cliId,
        durationMs: res.durationMs,
      };
    }
    const screen = {
      id: screenId,
      name: rawScreen.name || payload?.screenPlan?.name || screenId,
      category: rawScreen.category || payload?.screenPlan?.category || 'custom',
      layer: rawScreen.layer || payload?.screenPlan?.layer || 'menu',
      description: rawScreen.description || `${rawScreen.name || screenId} 화면 목업`,
      defaultBackdrop: rawScreen.defaultBackdrop || 'neutral',
      root: rootNode,
      ...(customHtml ? { customHtml } : {}),
      ...(customCss ? { customCss } : {}),
      ...(customJs ? { customJs } : {}),
      ...(fontImports ? { fontImports } : {}),
      acts:
        Array.isArray(rawScreen.acts) && rawScreen.acts.length > 0
          ? rawScreen.acts.map((a, idx) => ({
              id: a.id || (idx === 0 ? 'default' : `act-${idx + 1}`),
              label: a.label || (idx === 0 ? '기본 상태' : `상태 ${idx + 1}`),
              description: a.description || a.label || '화면 상태',
              ...(a.overrideNodes ? { overrideNodes: a.overrideNodes } : {}),
              ...(a.recipes ? { recipes: a.recipes } : {}),
            }))
          : [{ id: 'default', label: '기본 상태', description: '기본 화면 상태' }],
      fixtures: {
        standard: rawScreen.fixtures?.standard ?? {},
        empty: rawScreen.fixtures?.empty ?? {},
        maxOverflow: rawScreen.fixtures?.maxOverflow ?? {},
        longText: rawScreen.fixtures?.longText ?? {},
        cjk: rawScreen.fixtures?.cjk ?? {},
      },
    };
    return {
      ok: true,
      task,
      cliId,
      durationMs: res.durationMs,
      summary: String(parsed.summary || `${chosen.label}가 화면 목업을 업데이트했습니다.`),
      screen,
    };
  }

  return { ok: true, task, cliId, durationMs: res.durationMs, parsed };
}

const aiJobs = new Map();
const JOB_RETENTION_MS = 15 * 60 * 1000;

function pruneExpiredJobs() {
  const now = Date.now();
  for (const [id, job] of aiJobs.entries()) {
    if (job.status !== 'running' && job.finishedAt && now - job.finishedAt > JOB_RETENTION_MS) {
      aiJobs.delete(id);
    }
  }
}

function startAiCliJob({ cliId, task, workspaceDir, payload, onProgress = null, onComplete = null }) {
  pruneExpiredJobs();
  const jobId = `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();
  const job = {
    jobId,
    cliId,
    task,
    status: 'running',
    startedAt: now,
    updatedAt: now,
    finishedAt: null,
    progress: { task, cliId, jobId, label: 'AI 작업 시작 중...' },
    result: null,
  };
  aiJobs.set(jobId, job);

  void runAiCliTask({
    cliId,
    task,
    workspaceDir,
    payload,
    jobId,
    onProgress: (info) => {
      job.updatedAt = Date.now();
      job.progress = { ...info, jobId };
      if (typeof onProgress === 'function') {
        try {
          onProgress({ ...info, jobId });
        } catch {
          // Ignore progress listener error
        }
      }
    },
  })
    .then((result) => {
      const finishedAt = Date.now();
      job.updatedAt = finishedAt;
      job.finishedAt = finishedAt;
      job.result = result;
      job.status = result.ok ? 'completed' : result.canceled ? 'canceled' : 'failed';
      if (typeof onComplete === 'function') {
        try {
          onComplete({ jobId, status: job.status, result });
        } catch {
          // Ignore complete listener error
        }
      }
    })
    .catch((err) => {
      const finishedAt = Date.now();
      const result = {
        ok: false,
        cliId,
        task,
        error: err instanceof Error ? err.message : String(err),
      };
      job.updatedAt = finishedAt;
      job.finishedAt = finishedAt;
      job.result = result;
      job.status = 'failed';
      if (typeof onComplete === 'function') {
        try {
          onComplete({ jobId, status: job.status, result });
        } catch {
          // Ignore complete listener error
        }
      }
    });

  return { ok: true, jobId, status: job.status, startedAt: job.startedAt };
}

function getAiCliJob(jobId) {
  if (!jobId || !aiJobs.has(jobId)) return null;
  const job = aiJobs.get(jobId);
  return {
    ok: true,
    jobId: job.jobId,
    cliId: job.cliId,
    task: job.task,
    status: job.status,
    startedAt: job.startedAt,
    updatedAt: job.updatedAt,
    finishedAt: job.finishedAt,
    progress: job.progress,
    result: job.result,
  };
}

module.exports = {
  detectLocalClis,
  getAppConfigDir,
  syncActiveWorkspacePointer,
  resolveMcpSetup,
  runAiCliTask,
  startAiCliJob,
  getAiCliJob,
  cancelActiveAiTasks,
  setVisualHelpers,
  DRAFT_SLOTS,
  buildStyleContractPrompt,
  buildSingleDraftPrompt,
  buildVisualCriticPrompt,
  normalizeStyleContract,
  parseDelimitedDraftResponse,
  parseCriticPatchResponse,
};
