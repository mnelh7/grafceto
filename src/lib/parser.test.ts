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

describe('parse — transition conditions', () => {
  // Two valid steps on lines 2–3 so only the line under test can error.
  const doc = (transitionLine: string) =>
    ['grafcet "T" {', '  initial S0: "Idle"', '  S1: "Run"', `  ${transitionLine}`, '}'].join('\n');

  const cases: [string, string, RegExp][] = [
    ['compact, bare `when`', 'T2: S1 -> S0 when', /quoted condition/],
    ['bare form, unterminated quote', 'S1 -> S0 when "abc', /unterminated/i],
    ['verbose, unterminated quote', 'transition T1 from S1 to S0 when "abc', /unterminated/i],
    ['compact, unquoted condition', 'T2: S1 -> S0 when abc', /quoted/],
    ['no `when` clause at all', 'S1 -> S0', /missing condition/i],
    ['trailing garbage after condition', 'S1 -> S0 when "a" junk', /unexpected/i],
  ];

  for (const [name, line, message] of cases) {
    it(`${name} → exactly one error on line 4, model null`, () => {
      const { model, errors } = parse(doc(line));
      expect(errors).toHaveLength(1);
      expect(errors[0].line).toBe(4);
      expect(errors[0].message).toMatch(message);
      expect(model).toBeNull();
    });
  }

  it('a quoted condition still parses', () => {
    const { model, errors } = parse(doc('S1 -> S0 when "done"'));
    expect(errors).toEqual([]);
    expect(model!.transitions[0].condition).toBe('done');
  });
});
