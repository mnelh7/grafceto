import { describe, expect, it } from 'vitest';
import { parse } from './parser';
import { computeLayout } from './layout';
import { EXAMPLES } from '../examples';

describe('computeLayout', () => {
  for (const example of EXAMPLES) {
    it(`${example.id} is deterministic`, () => {
      const { model } = parse(example.code);
      expect(computeLayout(model!)).toEqual(computeLayout(model!));
    });
  }

  it('terminates on the cyclic hand-dryer example with finite coordinates', () => {
    const { model } = parse(EXAMPLES.find((e) => e.id === 'hand-dryer')!.code);
    const layout = computeLayout(model!);
    expect(layout.steps).toHaveLength(model!.steps.length);
    for (const s of layout.steps) {
      expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
    }
  });
});
