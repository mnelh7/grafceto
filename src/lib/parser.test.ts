import { describe, expect, it } from 'vitest';
import { parse } from './parser';
import { EXAMPLES } from '../examples';

const EXPECTED: Record<string, { steps: number; transitions: number }> = {
  'hand-dryer': { steps: 3, transitions: 3 },
  conveyor: { steps: 2, transitions: 2 },
  'two-hand': { steps: 4, transitions: 3 },
};

describe('parse — built-in examples', () => {
  it('covers every example', () => {
    expect(EXAMPLES.map((e) => e.id).sort()).toEqual(Object.keys(EXPECTED).sort());
  });

  for (const example of EXAMPLES) {
    it(`${example.id} parses with no errors and expected counts`, () => {
      const { model, errors } = parse(example.code);
      expect(errors).toEqual([]);
      expect(model).not.toBeNull();
      expect(model!.steps).toHaveLength(EXPECTED[example.id].steps);
      expect(model!.transitions).toHaveLength(EXPECTED[example.id].transitions);
    });
  }
});

describe('parse — model is null whenever errors exist', () => {
  it('valid step + unknown step reference → model === null and one error', () => {
    const src = [
      'grafcet "T" {',
      '  initial step S0 "Idle"',
      '  S0 -> S9 when "go"',
      '}',
    ].join('\n');
    const { model, errors } = parse(src);
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toMatch(/unknown step "S9"/);
    expect(model).toBeNull();
  });
});
