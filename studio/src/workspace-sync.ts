/**
 * @gdt/studio — Dual-Mode Workspace Persistence (Electron Native / Local Vite File API + LocalStorage Fallback)
 * Synchronizes gdt.project.json, ui-feedback.json, gdt-workspace/draft-session.json,
 * gdt-workspace/references/*, handoff artifacts, and workspace overlays.
 */

import {
  createEmptyDraftSession,
  createTasteComposition,
  DEFAULT_REGISTRY,
  createEmptyFeedbackDoc,
  createEmptyRegistryOverlay,
} from '@gdt/core';
import type {
  ConceptDraftSession,
  FeedbackDocument,
  ProjectCompositionSpec,
  RegistryOverlay,
} from '@gdt/schema';

export interface GdtDesktopBridge {
  isDesktop: boolean;
  platform: string;
  getWorkspaceInfo: () => Promise<{ dir: string }>;
  pickWorkspaceFolder: () => Promise<{ canceled: boolean; dir: string }>;
  saveExportFile: (
    defaultName: string,
    content: string
  ) => Promise<{ saved: boolean; filePath?: string }>;
  openHandoffFolder: () => Promise<{ ok: boolean; dir: string }>;
}

declare global {
  interface Window {
    gdtDesktop?: GdtDesktopBridge;
  }
}

const LS_PROJECT_KEY = 'gdt_studio_project_v2';
const LS_FEEDBACK_KEY = 'gdt_studio_feedback_v2';
const LS_OVERLAY_KEY = 'gdt_studio_overlay_v2';
const LS_DRAFTS_KEY = 'gdt_studio_drafts_v1';
const LS_ONBOARDED_KEY = 'gdt_studio_onboarded_v7';

export interface WorkspaceLoadResult {
  localMode: boolean;
  isDesktopApp: boolean;
  workspaceDir?: string;
  hasExistingProject: boolean;
  shouldShowOnboarding: boolean;
  project: ProjectCompositionSpec;
  feedback: FeedbackDocument;
  draftSession: ConceptDraftSession;
  overlay: RegistryOverlay;
}

export function markOnboardingCompleted(): void {
  try {
    localStorage.setItem(LS_ONBOARDED_KEY, '1');
  } catch {
    // Ignore storage error
  }
}

function ensureLegacyDomains(project: ProjectCompositionSpec): void {
  if (!project.axes || project.taste) return;
  const builtInDomains = Object.values(DEFAULT_REGISTRY.axes)
    .filter(({ axis }) => axis === 'domain')
    .map(({ id }) => id);
  project.axes.domains = [...new Set([...(project.axes.domains ?? []), ...builtInDomains])];
}

export async function loadWorkspaceState(): Promise<WorkspaceLoadResult> {
  const isDesktopApp = Boolean(typeof window !== 'undefined' && window.gdtDesktop?.isDesktop);
  const fallbackProject = createTasteComposition();
  const fallbackFeedback = createEmptyFeedbackDoc('GameUI');
  const fallbackOverlay = createEmptyRegistryOverlay();
  const fallbackDrafts = createEmptyDraftSession();

  let onboardedFlag = false;
  try {
    onboardedFlag = localStorage.getItem(LS_ONBOARDED_KEY) === '1';
  } catch {
    onboardedFlag = false;
  }

  try {
    const res = await fetch('/api/workspace', { cache: 'no-store' });
    if (res.ok) {
      const json = (await res.json()) as {
        localMode?: boolean;
        hasExistingProject?: boolean;
        workspaceDir?: string;
        project?: ProjectCompositionSpec | null;
        feedback?: FeedbackDocument | null;
        draftSession?: ConceptDraftSession | null;
        overlay?: RegistryOverlay | null;
      };
      if (json.localMode) {
        const hasExistingProject = Boolean(json.hasExistingProject ?? json.project);
        const proj = json.project ?? fallbackProject;
        ensureLegacyDomains(proj);
        return {
          localMode: true,
          isDesktopApp,
          workspaceDir: json.workspaceDir,
          hasExistingProject,
          shouldShowOnboarding: !onboardedFlag,
          project: proj,
          feedback: json.feedback ?? fallbackFeedback,
          draftSession: json.draftSession ?? fallbackDrafts,
          overlay: json.overlay ?? fallbackOverlay,
        };
      }
    }
  } catch {
    // Static fallback -> localStorage
  }

  let lsProj = fallbackProject;
  let lsFb = fallbackFeedback;
  let lsOv = fallbackOverlay;
  let lsDrafts = fallbackDrafts;
  let hasLsProj = false;
  try {
    const rawP = localStorage.getItem(LS_PROJECT_KEY);
    if (rawP) {
      lsProj = JSON.parse(rawP) as ProjectCompositionSpec;
      ensureLegacyDomains(lsProj);
      hasLsProj = true;
    }
    const rawF = localStorage.getItem(LS_FEEDBACK_KEY);
    if (rawF) lsFb = JSON.parse(rawF) as FeedbackDocument;
    const rawO = localStorage.getItem(LS_OVERLAY_KEY);
    if (rawO) lsOv = JSON.parse(rawO) as RegistryOverlay;
    const rawD = localStorage.getItem(LS_DRAFTS_KEY);
    if (rawD) lsDrafts = JSON.parse(rawD) as ConceptDraftSession;
  } catch {
    // Ignore storage quota / parse errors
  }

  return {
    localMode: false,
    isDesktopApp,
    hasExistingProject: hasLsProj,
    shouldShowOnboarding: !onboardedFlag,
    project: lsProj,
    feedback: lsFb,
    draftSession: lsDrafts,
    overlay: lsOv,
  };
}

export async function saveWorkspaceState(
  localMode: boolean,
  project: ProjectCompositionSpec,
  feedback: FeedbackDocument,
  handoffFiles?: Record<string, string>,
  overlay?: RegistryOverlay
): Promise<boolean> {
  try {
    localStorage.setItem(LS_PROJECT_KEY, JSON.stringify(project));
    localStorage.setItem(LS_FEEDBACK_KEY, JSON.stringify(feedback));
    if (overlay) localStorage.setItem(LS_OVERLAY_KEY, JSON.stringify(overlay));
  } catch {
    // Ignore localStorage error
  }

  if (!localMode) return false;
  try {
    const res = await fetch('/api/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project, feedback, handoffFiles }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveDraftSession(
  localMode: boolean,
  draftSession: ConceptDraftSession
): Promise<boolean> {
  // Avoid storing giant inline dataUrls in localStorage when a workspace previewUrl exists
  const compact: ConceptDraftSession = {
    ...draftSession,
    updatedAt: new Date().toISOString(),
    references: draftSession.references.map((r) =>
      r.workspacePath && r.previewUrl?.startsWith('/api/references/')
        ? r
        : r
    ),
  };

  try {
    localStorage.setItem(LS_DRAFTS_KEY, JSON.stringify(compact));
  } catch {
    // Ignore localStorage quota
  }

  if (!localMode) return false;
  try {
    const res = await fetch('/api/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ draftSession: compact }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function uploadReferenceImage(
  localMode: boolean,
  fileName: string,
  dataUrl: string
): Promise<{ workspacePath?: string; previewUrl: string }> {
  if (!localMode) return { previewUrl: dataUrl };
  const commaIdx = dataUrl.indexOf(',');
  const dataBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  try {
    const res = await fetch('/api/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referenceUpload: { fileName, dataBase64 } }),
    });
    if (res.ok) {
      const json = (await res.json()) as { referencePath?: string; previewUrl?: string };
      if (json.referencePath && json.previewUrl) {
        return { workspacePath: json.referencePath, previewUrl: json.previewUrl };
      }
    }
  } catch {
    // Fall back to inline data URL
  }
  return { previewUrl: dataUrl };
}

export async function saveCustomScreenArtifact(
  localMode: boolean,
  screen: { id: string; [key: string]: unknown }
): Promise<boolean> {
  if (!localMode) return false;
  try {
    const res = await fetch('/api/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customArtifact: {
          kind: 'screens',
          id: screen.id,
          spec: screen,
        },
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function subscribeWorkspaceHotReload(
  onExternalChange: () => void,
  onAiProgress?: (info: { jobId?: string; label?: string; phase?: number; totalPhases?: number }) => void,
  onAiJobDone?: (done: { jobId?: string; status?: string; result?: unknown }) => void
): () => void {
  if (typeof EventSource === 'undefined') return () => {};
  try {
    const es = new EventSource('/api/events');
    es.addEventListener('workspace-updated', () => {
      onExternalChange();
    });
    if (onAiProgress) {
      es.addEventListener('ai-progress', (ev) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent<string>).data) as {
            jobId?: string;
            label?: string;
            phase?: number;
            totalPhases?: number;
          };
          onAiProgress(parsed);
        } catch {
          // Ignore malformed progress event
        }
      });
    }
    if (onAiJobDone) {
      es.addEventListener('ai-job-done', (ev) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent<string>).data) as {
            jobId?: string;
            status?: string;
            result?: unknown;
          };
          onAiJobDone(parsed);
        } catch {
          // Ignore malformed completion event
        }
      });
    }
    return () => es.close();
  } catch {
    return () => {};
  }
}
