import GrafcetRenderer from '../components/GrafcetRenderer';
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

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  // Revoke on the next tick: revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
