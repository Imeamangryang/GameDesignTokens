/**
 * @gdt/studio — Client for Local AI CLI Runner & External MCP Connection Hub
 * Communicates with /api/ai/status and /api/ai/run exposed by both Electron main.cjs and Vite dev server.
 */

import type { ConceptDraft, DraftPillars, ScreenSpec, TokenValue, UiStyleContract } from '@gdt/schema';

export type AiConnectionMode = 'cli' | 'mcp' | 'local-engine';
export type LocalCliId = 'claude' | 'codex' | 'gemini';
export type AiTaskKind = 'drafts' | 'materialize' | 'screen-mockup' | 'apply-feedback';

export interface AiCliInfo {
  id: LocalCliId;
  label: string;
  available: boolean;
  commandPath?: string;
}

export interface McpSetupInfo {
  workspaceDir: string;
  workspaceName: string;
  mcpServerPath: string;
  mcpAvailable: boolean;
  claudeAddCommand: string;
  mcpJsonConfig: string;
}

export interface AiStatusResponse {
  ok: boolean;
  clis: AiCliInfo[];
  mcp: McpSetupInfo;
}

export interface AiRunResponse {
  ok: boolean;
  canceled?: boolean;
  task?: AiTaskKind;
  cliId?: LocalCliId;
  durationMs?: number;
  error?: string;
  rawPreview?: string;
  summary?: string;
  drafts?: ConceptDraft[];
  styleContract?: UiStyleContract;
  pillars?: DraftPillars;
  tokenOverrides?: Record<string, TokenValue>;
  screen?: ScreenSpec;
}

const LS_AI_MODE_KEY = 'gdt_studio_ai_mode_v1';
const LS_AI_CLI_KEY = 'gdt_studio_ai_cli_v1';

let activeAiAbortController: AbortController | null = null;
let activeAiJobId: string | null = null;
const pendingJobWaiters = new Map<string, (result: AiRunResponse) => void>();

export function notifyAiJobDone(jobId: string, result: AiRunResponse): void {
  const waiter = pendingJobWaiters.get(jobId);
  if (waiter) {
    pendingJobWaiters.delete(jobId);
    waiter(result);
  }
}

export function loadSavedAiPreferences(): {
  mode: AiConnectionMode | null;
  cliId: LocalCliId | null;
} {
  try {
    const rawMode = localStorage.getItem(LS_AI_MODE_KEY);
    const rawCli = localStorage.getItem(LS_AI_CLI_KEY);
    const mode: AiConnectionMode | null =
      rawMode === 'cli' || rawMode === 'mcp' || rawMode === 'local-engine' ? rawMode : null;
    const cliId: LocalCliId | null =
      rawCli === 'claude' || rawCli === 'codex' || rawCli === 'gemini' ? rawCli : null;
    return { mode, cliId };
  } catch {
    return { mode: null, cliId: null };
  }
}

export function saveAiPreferences(mode: AiConnectionMode, cliId: LocalCliId): void {
  try {
    localStorage.setItem(LS_AI_MODE_KEY, mode);
    localStorage.setItem(LS_AI_CLI_KEY, cliId);
  } catch {
    // Ignore localStorage error
  }
}

export async function fetchAiStatus(): Promise<AiStatusResponse | null> {
  try {
    const res = await fetch('/api/ai/status', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as AiStatusResponse;
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function cancelAiTask(): Promise<void> {
  const jobIdToCancel = activeAiJobId;
  activeAiJobId = null;
  if (activeAiAbortController) {
    activeAiAbortController.abort();
    activeAiAbortController = null;
  }
  if (jobIdToCancel) {
    notifyAiJobDone(jobIdToCancel, {
      ok: false,
      canceled: true,
      error: '사용자가 AI 작업을 취소했습니다.',
    });
  }
  try {
    await fetch('/api/ai/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jobIdToCancel ? { jobId: jobIdToCancel } : {}),
    });
  } catch {
    // Ignore cancel transport error
  }
}

interface AiJobStatusResponse {
  ok: boolean;
  jobId?: string;
  status?: 'running' | 'completed' | 'failed' | 'canceled';
  progress?: { label?: string };
  result?: AiRunResponse | null;
  error?: string;
}

export async function runAiTask(opts: {
  cliId: LocalCliId;
  task: AiTaskKind;
  payload: Record<string, unknown>;
}): Promise<AiRunResponse> {
  const controller = new AbortController();
  activeAiAbortController = controller;
  let jobId: string | null = null;
  try {
    const startRes = await fetch('/api/ai/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(opts),
      signal: controller.signal,
    });
    const started = (await startRes.json()) as { ok?: boolean; jobId?: string; error?: string };
    if (!startRes.ok || !started.ok || !started.jobId) {
      return {
        ok: false,
        error: started.error || 'AI 작업을 시작하지 못했습니다.',
      };
    }

    jobId = started.jobId;
    activeAiJobId = jobId;

    return await new Promise<AiRunResponse>((resolve) => {
      let settled = false;
      let pollTimer: number | null = null;
      let consecutiveErrors = 0;

      const finish = (result: AiRunResponse) => {
        if (settled) return;
        settled = true;
        if (pollTimer !== null) window.clearTimeout(pollTimer);
        if (jobId) pendingJobWaiters.delete(jobId);
        controller.signal.removeEventListener('abort', onAbort);
        resolve(result);
      };

      const onAbort = () => {
        finish({
          ok: false,
          canceled: true,
          error: '사용자가 AI 작업을 취소했습니다.',
        });
      };

      controller.signal.addEventListener('abort', onAbort, { once: true });
      pendingJobWaiters.set(jobId!, finish);

      const pollOnce = async () => {
        if (settled || !jobId) return;
        try {
          const res = await fetch(`/api/ai/job?id=${encodeURIComponent(jobId)}`, {
            cache: 'no-store',
            signal: controller.signal,
          });
          if (res.status === 404) {
            finish({
              ok: false,
              error: 'AI 작업 상태를 찾을 수 없습니다. 서버가 재시작되었을 수 있습니다.',
            });
            return;
          }
          const snap = (await res.json()) as AiJobStatusResponse;
          consecutiveErrors = 0;

          if (snap.progress?.label) {
            const textEl = document.getElementById('gdt-ai-busy-text');
            if (textEl) textEl.textContent = snap.progress.label;
          }

          if (snap.status && snap.status !== 'running' && snap.result) {
            finish(snap.result);
            return;
          }
        } catch (err) {
          if (controller.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
            onAbort();
            return;
          }
          consecutiveErrors += 1;
          if (consecutiveErrors >= 20) {
            finish({
              ok: false,
              error: '로컬 AI 서버와 연결이 끊어졌습니다. 앱을 다시 확인해 주세요.',
            });
            return;
          }
        }

        if (!settled) {
          pollTimer = window.setTimeout(() => {
            void pollOnce();
          }, 1500);
        }
      };

      pollTimer = window.setTimeout(() => {
        void pollOnce();
      }, 1200);
    });
  } catch (err) {
    if (controller.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      return {
        ok: false,
        canceled: true,
        error: '사용자가 AI 작업을 취소했습니다.',
      };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : '로컬 AI CLI 서버와 통신할 수 없습니다.',
    };
  } finally {
    if (jobId) pendingJobWaiters.delete(jobId);
    if (activeAiJobId === jobId) activeAiJobId = null;
    if (activeAiAbortController === controller) {
      activeAiAbortController = null;
    }
  }
}

export function getActiveCliInfo(
  status: AiStatusResponse | null,
  selectedCli: LocalCliId
): AiCliInfo | null {
  if (!status) return null;
  const exact = status.clis.find((c) => c.id === selectedCli && c.available);
  if (exact) return exact;
  return status.clis.find((c) => c.available) ?? null;
}

export function getCliShortLabel(cliId: LocalCliId): string {
  if (cliId === 'claude') return 'Claude CLI';
  if (cliId === 'codex') return 'Codex CLI';
  return 'Gemini CLI';
}

export function getAiConnectionChipMeta(
  mode: AiConnectionMode,
  selectedCli: LocalCliId,
  status: AiStatusResponse | null
): { label: string; isLive: boolean; detail: string } {
  if (mode === 'cli') {
    const active = getActiveCliInfo(status, selectedCli);
    if (active) {
      return {
        label: `AI · ${getCliShortLabel(active.id).replace(' CLI', '')}`,
        isLive: true,
        detail: `${active.label} 연결됨`,
      };
    }
    return {
      label: 'AI 미연결 · 가이드',
      isLive: false,
      detail: '설치된 AI 도우미가 없습니다 (클릭하여 설치 가이드 또는 바로 체험 모드 선택)',
    };
  }
  if (mode === 'mcp') {
    return {
      label: '외부 AI 연동',
      isLive: Boolean(status?.mcp.mcpAvailable),
      detail: status?.mcp.workspaceName
        ? `외부 AI 에이전트 연동 (${status.mcp.workspaceName})`
        : '외부 AI 에이전트(MCP) 연동 모드',
    };
  }
  return {
    label: '바로 체험 모드',
    isLive: false,
    detail: '설치 없이 내장 디자인 엔진으로 즉시 시안과 토큰을 생성합니다',
  };
}
