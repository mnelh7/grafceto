import GrafcetRenderer from '../components/GrafcetRenderer';
import { computeLayout } from './layout';
import type { GrafcetModel } from './parser';
import type { AppConfig } from '../App';

/** Kebab-cased file name base from the parsed title; "grafcet" if nothing usable remains. */
export function exportFileBase(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'grafcet';
}

/**
 * Standalone SVG document for the model, rendered fresh — never the live
 * (possibly dimmed, zoomed) DOM node — on a white background.
 * react-dom/server is imported lazily so its ~190 kB stays out of the main
 * bundle and only loads on the first export.
 */
export async function buildSvgString(model: GrafcetModel, config: AppConfig): Promise<string> {
  const { renderToStaticMarkup } = await import('react-dom/server');
  return renderToStaticMarkup(
    <GrafcetRenderer model={model} config={config} faded={false} background="#ffffff" />,
  );
}

/**
 * PNG of the same clean SVG: drawn into an offscreen <canvas> (export only —
 * the live diagram stays SVG) at natural size × devicePixelRatio for sharpness.
 */
export async function buildPngBlob(model: GrafcetModel, config: AppConfig): Promise<Blob> {
  const svg = await buildSvgString(model, config);
  const { svgWidth, svgHeight } = computeLayout(model);
  const ratio = Math.max(1, window.devicePixelRatio || 1);

  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('PNG export: the SVG could not be loaded as an image'));
      img.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(svgWidth * ratio);
    canvas.height = Math.round(svgHeight * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('PNG export: 2D canvas context unavailable');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('PNG export: canvas too large to encode'))),
        'image/png',
      );
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  // Revoke on the next tick: revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
