/**
 * Production build: bundles the browser code and CSS with esbuild, copies
 * public/ and writes every rendered page to dist/.
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import * as esbuild from 'esbuild';
import { renderSite } from '../../src/site/build-site';
import type { AssetManifest } from '../../src/site/context';

export const ROOT = join(import.meta.dirname, '..', '..');
export const DIST = join(ROOT, 'dist');
export const DEFAULT_SITE_URL = 'https://farmdefenders.org/';

export interface BuildOptions {
  outDir?: string;
  siteUrl?: string;
  minify?: boolean;
}

export interface BuildReport {
  outDir: string;
  siteUrl: string;
  pages: number;
  missing: Map<string, string[]>;
}

async function bundleAssets(outDir: string, minify: boolean): Promise<AssetManifest> {
  const result = await esbuild.build({
    entryPoints: {
      main: join(ROOT, 'src/client/main.ts'),
      styles: join(ROOT, 'src/styles/main.css'),
    },
    outdir: join(outDir, 'assets'),
    entryNames: '[name]-[hash]',
    bundle: true,
    format: 'esm',
    target: ['es2020', 'chrome100', 'firefox100', 'safari15'],
    minify,
    sourcemap: minify ? false : 'linked',
    metafile: true,
    legalComments: 'none',
    logLevel: 'warning',
  });
  const assets: Partial<AssetManifest> = {};
  for (const [file, output] of Object.entries(result.metafile.outputs)) {
    const path = relative(outDir, join(ROOT, file)).split('\\').join('/');
    if (output.entryPoint?.endsWith('main.ts') && file.endsWith('.js')) assets.js = path;
    if (output.entryPoint?.endsWith('main.css') && file.endsWith('.css')) assets.css = path;
  }
  if (!assets.js || !assets.css) throw new Error('esbuild did not produce the expected JS and CSS bundles');
  return assets as AssetManifest;
}

export async function build(options: BuildOptions = {}): Promise<BuildReport> {
  const outDir = options.outDir ?? DIST;
  const siteUrl = options.siteUrl ?? process.env.SITE_URL ?? DEFAULT_SITE_URL;
  const minify = options.minify ?? true;

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  if (existsSync(join(ROOT, 'public'))) cpSync(join(ROOT, 'public'), outDir, { recursive: true });

  const assets = await bundleAssets(outDir, minify);
  const { files, missing } = renderSite({ siteUrl, assets });
  for (const file of files) {
    const target = join(outDir, file.path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.contents);
  }
  return { outDir, siteUrl, pages: files.filter((f) => f.path.endsWith('.html')).length, missing };
}
