import {
  DEFAULT_REGISTRY,
  composeDesignSystem,
  getProjectPlannedScreens,
  mergeRegistryOverlay,
} from '@gdt/core';
import { MasterClock } from '@gdt/director';
import { ProceduralSynthEngine } from '@gdt/renderer-web';
import { loadWorkspaceState, subscribeWorkspaceHotReload } from './workspace-sync.js';
import { createAppState } from './app/state.js';
import type { StudioContext } from './app/context.js';
import { bindPlaygroundEvents } from './features/playground/handlers.js';
import { bindConceptInteractions } from './features/taste/handlers.js';
import { bindScreenViewerInteractions } from './features/screen-viewer/handlers.js';
import { createStudioRenderer } from './app/render.js';
import { bindStudioEvents } from './app/events.js';
import { bindCoachmarkController } from './app/coachmark.js';
import { createWorkspaceActions } from './app/actions.js';
import { startStudioAnimation, syncActiveClockFrame } from './app/animation.js';
import {
  fetchAiStatus,
  loadSavedAiPreferences,
  notifyAiJobDone,
  saveAiPreferences,
  type AiRunResponse,
} from './app/ai-client.js';

async function bootStudio(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) return;

  const state = createAppState(await loadWorkspaceState());
  const synth = new ProceduralSynthEngine();
  // MasterClock drives deterministic choreography in Stage 04
  const clock = new MasterClock(state.ds);

  clock.subscribe((_clockState, crossedSynths) => {
    for (const st of crossedSynths) {
      const ev = state.registry.soundEvents[st.soundEventId];
      if (ev) {
        synth.playEvent(ev, state.ds.synthPatch, state.registry.audioRules, {
          bypassThrottle: true,
        });
      }
    }
  });

  const context: StudioContext = {
    root,
    state,
    clock,
    synth,
    ...createWorkspaceActions({ root, state, clock, synth }),
    syncClockFrameToDom: () => syncActiveClockFrame(state, clock),
    render: () => render(),
  };
  const render = createStudioRenderer(context);
  bindPlaygroundEvents(context);
  bindConceptInteractions(context);
  bindScreenViewerInteractions(context);
  startStudioAnimation(context);
  bindStudioEvents(context);
  bindCoachmarkController(context);

  // External file hot-reload (when AI Agent / MCP updates gdt.project.json, ui-feedback.json, or draft-session.json)
  subscribeWorkspaceHotReload(async () => {
    const refreshed = await loadWorkspaceState();
    state.overlay = refreshed.overlay;
    state.registry = mergeRegistryOverlay(DEFAULT_REGISTRY, state.overlay);
    state.project = refreshed.project;
    state.feedback = refreshed.feedback;
    if (refreshed.draftSession && refreshed.draftSession.updatedAt !== state.draftSession.updatedAt) {
      state.draftSession = refreshed.draftSession;
    }
    const planned = getProjectPlannedScreens(state.project, state.registry);
    if (planned.length === 0) {
      state.activeScreenId = null;
      state.activeActId = undefined;
      state.screenPickerOpen = true;
    } else {
      const stillExists = state.activeScreenId && planned.some((p) => p.id === state.activeScreenId);
      if (!stillExists) {
        state.activeScreenId = planned[0]!.id;
      }
      const authored = state.activeScreenId ? state.registry.screens[state.activeScreenId] : undefined;
      if (authored && (!state.activeActId || !authored.acts.some((a) => a.id === state.activeActId))) {
        state.activeActId = authored.acts[0]?.id;
      }
    }
    state.ds = composeDesignSystem(state.registry, state.project);
    clock.setDesignSystem(state.ds);
    render();
    context.showToast('외부 AI 워크스페이스 변경사항이 동기화되었습니다.');
  }, (info) => {
    if (!state.aiBusyLabel || !info?.label) return;
    state.aiBusyLabel = info.label;
    const textEl = document.getElementById('gdt-ai-busy-text');
    if (textEl) textEl.textContent = info.label;
  }, (done) => {
    if (done?.jobId && done.result && typeof done.result === 'object') {
      notifyAiJobDone(done.jobId, done.result as AiRunResponse);
    }
  });

  render();

  // Detect installed local AI CLIs & MCP server setup asynchronously
  if (state.localMode) {
    const aiStatus = await fetchAiStatus();
    if (aiStatus) {
      state.aiStatus = aiStatus;
      state.workspaceDir = aiStatus.mcp.workspaceDir;
      const saved = loadSavedAiPreferences();
      const availableClis = aiStatus.clis.filter((c) => c.available);
      if (availableClis.length > 0) {
        if (!availableClis.some((c) => c.id === state.selectedCli)) {
          state.selectedCli = availableClis[0]!.id;
        }
        if (!saved.mode) {
          state.aiMode = 'cli';
        }
      } else if (!saved.mode) {
        // Beginners without a CLI installed immediately get working 'local-engine' ("바로 체험 모드")
        state.aiMode = 'local-engine';
      }
      saveAiPreferences(state.aiMode, state.selectedCli);
      render();
    }
  }
}

void bootStudio();
