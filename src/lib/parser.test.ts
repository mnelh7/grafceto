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

  for (const line of ['S1 -> S0', 'T2: S1 -> S0', 'transition T1 from S1 to S0']) {
    it(`no \`when\` clause (${line}) → valid, condition "1" (always true)`, () => {
      const { model, errors } = parse(doc(line));
      expect(errors).toEqual([]);
      expect(model!.transitions[0].condition).toBe('1');
    });
  }

  it('a quoted condition still parses', () => {
    const { model, errors } = parse(doc('S1 -> S0 when "done"'));
    expect(errors).toEqual([]);
    expect(model!.transitions[0].condition).toBe('done');
  });
});

describe('parse — transitions carry their source line', () => {
  it('unknown-step error is reported on the transition’s 1-based line', () => {
    const src = [
      'grafcet "T" {',          // 1
      '  initial S0: "Idle"',   // 2
      '',                       // 3
      '  // comment',           // 4
      '  T1: S0 -> S9 when "go"', // 5
      '}',
    ].join('\n');
    const { errors } = parse(src);
    expect(errors).toEqual([
      { line: 5, message: 'Transition T1: references unknown step "S9"' },
    ]);
  });

  it('each transition form records its 1-based line on the model', () => {
    const src = [
      'grafcet "T" {',
      '  initial S0: "Idle"',
      '  S1: "Run"',
      '  transition T1 from S0 to S1 when "a"', // 4
      '  T2: S1 -> S0 when "b"',               // 5
      '  S0 -> S0 when "c"',                   // 6
      '}',
    ].join('\n');
    const { model, errors } = parse(src);
    expect(errors).toEqual([]);
    expect(model!.transitions.map((t) => t.line)).toEqual([4, 5, 6]);
  });
});

describe('parse — structural detections', () => {
  const expectOneError = (src: string, line: number, message: RegExp) => {
    const { model, errors } = parse(src);
    expect(errors).toHaveLength(1);
    expect(errors[0].line).toBe(line);
    expect(errors[0].message).toMatch(message);
    expect(model).toBeNull();
  };

  it('duplicate transition ID → error on the second occurrence', () => {
    expectOneError(
      [
        'grafcet "T" {',
        '  initial S0: "Idle"',
        '  S1: "Run"',
        '  T1: S0 -> S1 when "a"',
        '  T1: S1 -> S0 when "b"', // 5
        '}',
      ].join('\n'),
      5,
      /duplicate transition id: T1/i,
    );
  });

  it('unterminated `{` step block → error on the step’s opening line', () => {
    expectOneError(
      [
        'grafcet "T" {',
        '  initial step S0 "Idle" {', // 2
        '    action "Wait"',
        '  step S1 "Run" {',
        '  }',
        '  S0 -> S1 when "a"',
        '  S1 -> S0 when "b"',
        '}',
      ].join('\n'),
      2,
      /step S0.*missing its closing \}/i,
    );
  });

  it('missing closing `}` of the grafcet block → error on the header line', () => {
    expectOneError(
      ['grafcet "T" {', '  initial S0: "Idle"', '  S0 -> S0 when "a"'].join('\n'),
      1,
      /grafcet block.*never closed/i,
    );
  });

  it('a brace-less verbose step before the closing `}` is still valid', () => {
    const { model, errors } = parse(
      ['grafcet "T" {', '  initial step S0 "Idle"', '  S0 -> S0 when "a"', '}'].join('\n'),
    );
    expect(errors).toEqual([]);
    expect(model!.steps.map((s) => s.id)).toEqual(['S0']);
  });

  it('a `}` inside a quoted label is text, not a block close', () => {
    const { model, errors } = parse(
      [
        'grafcet "T" {',
        '  initial S0: "Idle }"',
        '  step S1 "Run" {',
        '    action "x"',
        '  }',
        '  S0 -> S1',
        '  S1 -> S0',
        '}',
      ].join('\n'),
    );
    expect(errors).toEqual([]);
    expect(model!.transitions).toHaveLength(2);
  });

  it('a `{` inside a quoted label or condition is text, not a block open', () => {
    const { model, errors } = parse(
      ['grafcet "T" {', '  initial S0: "Idle {"', '  S0 -> S0 when "x {"', '}'].join('\n'),
    );
    expect(errors).toEqual([]);
    expect(model!.transitions[0].condition).toBe('x {');
  });

  it('a step whose `{` sits on the next line is valid', () => {
    const { model, errors } = parse(
      ['grafcet "T" {', '  initial step S0 "A"', '  {', '    action "x"', '  }', '  S0 -> S0', '}'].join('\n'),
    );
    expect(errors).toEqual([]);
    expect(model!.steps[0].actions).toEqual(['x']);
  });

  it('`//` inside quotes is text; a `//` after them is still a comment', () => {
    const { model, errors } = parse(
      ['grafcet "T" {', '  initial S0: "Idle"', '  S0 -> S0 when "a // b" // note', '}'].join('\n'),
    );
    expect(errors).toEqual([]);
    expect(model!.transitions[0].condition).toBe('a // b');
  });

  it('auto-numbered bare transitions never collide with explicit IDs', () => {
    const { model, errors } = parse(
      [
        'grafcet "T" {',
        '  initial S0: "Idle"',
        '  S1: "Run"',
        '  S0 -> S1 when "a"',
        '  T1: S1 -> S0 when "b"',
        '}',
      ].join('\n'),
    );
    expect(errors).toEqual([]);
    expect(model!.transitions.map((t) => t.id)).toEqual(['T2', 'T1']);
  });
});
