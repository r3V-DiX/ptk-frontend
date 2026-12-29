// The workflow graph layout: every stage gets its own spot, and a spot depends on the template only.
import { describe, expect, it } from 'vitest';
import { computeExecLayout, execLayoutKey, EXEC_COL_PX, EXEC_ROW_PX } from '@/features/ai-pentest/components/v2/graph/exec-layout';
import { buildTemplate } from '@/features/ai-pentest/utils/run-node-template';

const eps = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `ep${i}`, name: `Endpoint ${i}` }));
const extras = [{ id: 'x_one' }, { id: 'x_two' }, { id: 'x_three' }];

describe('computeExecLayout', () => {
  for (const [label, tpl] of [
    ['static template', buildTemplate([])],
    ['with endpoints', buildTemplate(eps(5))],
    ['with endpoints and extra backend stages', buildTemplate(eps(4), extras)],
  ] as const) {
    it(`gives every stage a unique, well-spaced position: ${label}`, () => {
      const pos = computeExecLayout(tpl.nodes);
      expect(pos.size).toBe(tpl.nodes.length);
      const pts = [...pos.entries()];
      expect(new Set(pts.map(([, p]) => `${p.x},${p.y}`)).size).toBe(pts.length);
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i][1];
          const b = pts[j][1];
          const close = Math.abs(a.x - b.x) < EXEC_COL_PX - 1 && Math.abs(a.y - b.y) < EXEC_ROW_PX;
          expect(close, `${pts[i][0]} vs ${pts[j][0]}`).toBe(false);
        }
      }
    });
  }

  it('keeps the login stages and the business branch apart', () => {
    const pos = computeExecLayout(buildTemplate([]).nodes);
    expect(pos.get('login_check')).not.toEqual(pos.get('await_login_input'));
    expect(pos.get('analyze_app_purpose')!.y).not.toBe(pos.get('login_check')!.y);
  });

  it('is deterministic, and its key changes only when the template shape does', () => {
    const a = buildTemplate(eps(3));
    const b = buildTemplate(eps(3));
    expect(computeExecLayout(a.nodes)).toEqual(computeExecLayout(b.nodes));
    expect(execLayoutKey(a.nodes)).toBe(execLayoutKey(b.nodes));
    expect(execLayoutKey(a.nodes)).not.toBe(execLayoutKey(buildTemplate(eps(4)).nodes));
  });
});
