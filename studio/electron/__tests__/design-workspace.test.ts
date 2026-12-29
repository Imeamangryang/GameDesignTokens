import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTasteComposition } from '@gdt/core';
import type { AuthoredDesign } from '@gdt/schema';
import { previewAuthoredDesign } from '../../../scripts/portable/host.mjs';

const require = createRequire(import.meta.url);
type AgentCall = { prompt: string; cwd: string; imagePaths: string[]; stage: string };
type Outcome = { ok: boolean; error?: string; canceled?: boolean; authoredDesign?: AuthoredDesign; warnings?: string[]; rawValueCount?: number };
const { runDesignWorkspaceTask } = require('../design-workspace.cjs') as {
  runDesignWorkspaceTask: (opts: Record<string, unknown>) => Promise<Outcome>;
};

const longCss = `.specimen{color:red}${Array.from({ length: 900 }, (_, i) => `.rule-${i}{top:${i}px}`).join('')}.last-rule{color:blue}`;
const main = { title: '먹', previewHtml: '<b>먹</b>', previewCss: longCss, pillars: [] };
let workspaceDir: string;

function run(over: Record<string, unknown>, project: Record<string, unknown> = {}, sources: object[] = [main]) {
  const baseProject = {
    ...createTasteComposition('Test'),
    authoredDesign: { draftId: 'r1-a', tokens: {}, parts: { html: '', css: '' } },
    ...project,
  };
  return runDesignWorkspaceTask({
    workspaceDir,
    payload: { prompt: '수묵 액션', baseProject, sources },
    previewDesign: previewAuthoredDesign,
    hexToOklch: (hex: string) => (hex === '#ff0000' ? { l: 0.628, c: 0.258, h: 29.2 } : null),
    ...over,
  });
}

function write(cwd: string, tokens: object, css = '.tab{color:var(--gdt-color-accent-primary)}') {
  writeFileSync(join(cwd, 'target/tokens.json'), JSON.stringify(tokens));
  writeFileSync(join(cwd, 'target/parts.html'), '<b class="tab">탭</b>');
  writeFileSync(join(cwd, 'target/parts.css'), css);
}

const capture = async ({ outDir }: { outDir: string }) => {
  mkdirSync(outDir, { recursive: true });
  const path = join(outDir, 'render-1.png');
  writeFileSync(path, 'png');
  return { ok: true, shots: [{ actId: 'default', path }], issues: [] };
};

beforeEach(() => {
  workspaceDir = mkdtempSync(join(tmpdir(), 'gdt-design-test-'));
});
afterEach(() => rmSync(workspaceDir, { recursive: true, force: true }));

describe('design workspace', () => {
  it('hands over the whole specimen and brings back tokens and CSS unchanged', async () => {
    const css = '.tab{border:9px solid #123456;color:var(--gdt-tab-ink)}';
    let cwd = '';
    const res = await run({
      runAgent: async (call: AgentCall) => {
        cwd = call.cwd;
        expect(readFileSync(join(cwd, 'style/specimen.css'), 'utf8')).toBe(longCss);
        expect(JSON.parse(readFileSync(join(cwd, 'tokens.json'), 'utf8'))['color.accent.primary'].$type).toBe('color');
        write(cwd, { 'tab.ink': { $type: 'color', $value: '#ff0000' } }, css);
        return { ok: true };
      },
    });
    expect(res.ok).toBe(true);
    expect(res.authoredDesign?.draftId).toBe('r1-a');
    expect(res.authoredDesign?.parts.css).toBe(css);
    expect(res.authoredDesign?.tokens['tab.ink']).toEqual({ $type: 'color', $value: { l: 0.628, c: 0.258, h: 29.2 } });
    expect(existsSync(cwd)).toBe(false);
  });

  it('shows the author its render, and names what does not work until it is fixed', async () => {
    const prompts: string[] = [];
    const res = await run({
      captureScreen: capture,
      runAgent: async ({ prompt, cwd, imagePaths }: AgentCall) => {
        prompts.push(prompt);
        if (prompts.length === 2) expect(imagePaths[0]).toContain('render-1');
        write(cwd, {}, prompts.length < 3 ? '.tab{color:var(--gdt-nope)}' : '.tab{}');
        return { ok: true };
      },
    });
    expect(prompts).toHaveLength(3);
    expect(prompts[1]).toContain('--gdt-nope');
    expect(res.warnings).toEqual([]);
  });

  it('does not throw a review away over the automatic layout check', async () => {
    let review = 0;
    const res = await run({
      captureScreen: async (options: { outDir: string }) => ({
        ...(await capture(options)),
        issues: review > 0 ? [{ kind: 'layout', message: '글자가 잘립니다' }] : [],
      }),
      runAgent: async ({ cwd, stage }: AgentCall) => {
        if (stage === 'review') review += 1;
        write(cwd, {}, stage === 'review' ? '.tab{color:blue}' : '.tab{}');
        return { ok: true };
      },
    });
    expect(review).toBe(1);
    expect(res.authoredDesign?.parts.css).toBe('.tab{color:blue}');
  });

  it('keeps the earlier result when a review breaks it', async () => {
    const res = await run({
      captureScreen: capture,
      runAgent: async ({ cwd, stage }: AgentCall) => {
        write(cwd, stage === 'create' ? {} : { 'color.accent.primary': '{color.nowhere}' });
        return { ok: true };
      },
    });
    expect(res.ok).toBe(true);
    expect(res.authoredDesign?.tokens).toEqual({});
    expect(res.warnings).toHaveLength(1);
  });

  it('fails instead of saving a design that cannot be composed', async () => {
    const res = await run({
      runAgent: async ({ cwd }: AgentCall) => {
        write(cwd, { 'color.accent.primary': '{color.nowhere}' });
        return { ok: true };
      },
    });
    expect(res.ok).toBe(false);
    expect(res.error).toContain('color.nowhere');
  });

  it('tells the author which tokens the user holds, and which drafts were mixed in', async () => {
    await run(
      {
        runAgent: async ({ prompt, cwd }: AgentCall) => {
          expect(prompt).toContain('win over yours: spacing.md');
          expect(prompt).toContain('style-2/ — another draft; the user chose its color');
          expect(existsSync(join(cwd, 'style-2/specimen.css'))).toBe(true);
          write(cwd, {});
          return { ok: true };
        },
      },
      { tokenOverrides: { 'spacing.md': { value: 20, unit: 'px' } } },
      [main, { ...main, title: '금', pillars: ['color'] }]
    );
    expect.assertions(3);
  });

  it('names the classes finished screens are built with, and reports the ones a new design drops', async () => {
    const currentParts = { html: '', css: '.ink-btn{mask:url("data:x/www.w3.org")}.ink-tab{}.ink-unused{}.section{}' };
    const res = await runDesignWorkspaceTask({
      workspaceDir,
      payload: {
        prompt: '',
        baseProject: { ...createTasteComposition('T'), authoredDesign: { tokens: {}, parts: { html: '', css: '' } } },
        sources: [main],
        currentParts,
      },
      previewDesign: previewAuthoredDesign,
      hexToOklch: () => null,
      readScreens: () => ({ screens: { shop: { customHtml: '<section xmlns="http://www.w3.org"><b class="ink-btn own">', customJs: "el.classList.add('ink-tab')" } } }),
      runAgent: async ({ prompt, cwd }: AgentCall) => {
        expect(prompt).toContain('Names in use: ink-btn, ink-tab\n');
        expect(readFileSync(join(cwd, 'current-parts/parts.css'), 'utf8')).toBe(currentParts.css);
        write(cwd, {}, '.ink-btn{color:red');
        return { ok: true };
      },
    });
    expect(res.ok).toBe(true);
    expect(res.warnings?.filter((w) => w.endsWith('no longer has: ink-tab'))).toHaveLength(1);
    expect(res.warnings?.filter((w) => w.includes('not closed'))).toHaveLength(1);
  });

  it('names new tokens whose variable another token provides, and still lets the author change a token', async () => {
    const prompts: string[] = [];
    const color = (l: number) => ({ $type: 'color', $value: { l, c: 0.1, h: 20 } });
    const res = await run({
      runAgent: async ({ prompt, cwd }: AgentCall) => {
        prompts.push(prompt);
        const clashing = { 'color.surface-panel': color(0.2), 'tab.ink-deep': color(0.4) };
        write(cwd, { 'color.accent.primary': color(0.6), 'tab.ink.deep': color(0.3), ...(prompts.length === 1 ? clashing : {}) });
        return { ok: true };
      },
    });
    expect(prompts).toHaveLength(2);
    expect(prompts[1]).toContain('color.surface-panel의 CSS 변수 --gdt-color-surface-panel는 이미');
    expect(prompts[1]).toContain('tab.ink-deep의 CSS 변수 --gdt-tab-ink-deep는 새 토큰 tab.ink.deep도');
    expect(prompts[1]).not.toContain('color.accent.primary의 CSS 변수');
    expect(Object.keys(res.authoredDesign?.tokens ?? {})).toEqual(['color.accent.primary', 'tab.ink.deep']);
    expect(res.warnings?.join()).not.toContain('CSS 변수');
  });

  it('has the author bring raw values of the parts to tokens, and counts what is left', async () => {
    const prompts: string[] = [];
    const css = ['.tab{color:#111111;background:#222222}', '.tab{color:#111111}', '.tab{color:#111111}'];
    const res = await run({
      findRawValues: ({ html = '', css: text = '' }) =>
        [['html', html], ['css', text]].flatMap(([source, code]) =>
          (code.match(/#[0-9a-f]{6}/g) ?? []).map((value) => ({ source, line: 1, kind: 'color', text: value }))
        ),
      runAgent: async ({ prompt, cwd }: AgentCall) => {
        write(cwd, {}, css[prompts.length]);
        // Styles only the page that shows the parts
        writeFileSync(join(cwd, 'target/parts.html'), '<style>h2{color:#333333}</style><b class="tab">탭</b>');
        prompts.push(prompt);
        return { ok: true };
      },
    });
    expect(prompts).toHaveLength(3);
    expect(prompts[1]).toContain('- target/parts.css:1 #222222');
    expect(prompts[1]).toMatch(/matter less:\n- target\/parts.html:1 #333333/);
    expect(res.rawValueCount).toBe(1);
    expect(res.warnings).toContain('토큰을 쓰지 않은 값이 1곳 남았습니다.');
  });

  it('stops when canceled', async () => {
    let canceled = false;
    const res = await run({
      isCanceled: () => canceled,
      runAgent: async ({ cwd }: AgentCall) => {
        write(cwd, {});
        canceled = true;
        return { ok: true };
      },
    });
    expect(res.canceled).toBe(true);
  });
});
