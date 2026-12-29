import { describe, expect, it } from 'vitest';
import { DEFAULT_REGISTRY, createDefaultComposition } from '@gdt/core';
import { runCli } from '../index.js';

describe('gdt validate --registry', () => {
  it('validates every built-in theme with domains that exist in the registry', async () => {
    const out: string[] = [];
    const code = await runCli(['validate', '--registry', '--json'], { stdout: (m) => out.push(m) });
    const { valid, results } = JSON.parse(out.join('\n'));
    expect(code).toBe(0);
    expect(valid).toBe(true);
    expect(results).toHaveLength(Object.keys(DEFAULT_REGISTRY.themes).length);
    for (const { report } of results) expect(report.issues).toEqual([]);

    for (const themeId of Object.keys(DEFAULT_REGISTRY.themes)) {
      for (const domain of createDefaultComposition(themeId).axes.domains) {
        expect(DEFAULT_REGISTRY.axes[domain], `${themeId}: ${domain}`).toBeDefined();
      }
    }
  });
});
