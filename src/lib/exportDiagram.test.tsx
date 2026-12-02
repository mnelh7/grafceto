import { describe, expect, it } from 'vitest';
import { buildSvgString, exportFileBase } from './exportDiagram';
import { parse } from './parser';
import { DEFAULT_EXAMPLE } from '../examples';
import type { AppConfig } from '../App';

const config: AppConfig = {
  showGrid: true,
  showActions: true,
  spacing: 'comfortable',
  labelPosition: 'below',
};

describe('exportFileBase', () => {
  it('kebab-cases the parsed title', () => {
    expect(exportFileBase('Foo Bar')).toBe('foo-bar');
    expect(exportFileBase('  Electric Hand Dryer!  ')).toBe('electric-hand-dryer');
    expect(exportFileBase('Two  Hand / Control')).toBe('two-hand-control');
  });

  it('falls back to "grafcet" when nothing usable is left', () => {
    expect(exportFileBase('')).toBe('grafcet');
    expect(exportFileBase('!!!')).toBe('grafcet');
  });
});

describe('buildSvgString', async () => {
  const model = parse(DEFAULT_EXAMPLE.code).model!;
  const svg = await buildSvgString(model, config);

  it('is a standalone SVG document root with the SVG namespace', () => {
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toMatch(/^<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  });

  it('is never dimmed', () => {
    expect(svg).not.toMatch(/opacity:\s*0\.3/);
  });

  it('starts with a full-size white background rect', () => {
    const w = svg.match(/^<svg[^>]*\swidth="(\d+(?:\.\d+)?)"/)![1];
    const h = svg.match(/^<svg[^>]*\sheight="(\d+(?:\.\d+)?)"/)![1];
    expect(svg).toMatch(
      new RegExp(`^<svg[^>]*><rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"(/>|></rect>)`),
    );
  });

  it('contains the diagram', () => {
    expect(svg).toContain('Electric Hand Dryer');
  });
});
