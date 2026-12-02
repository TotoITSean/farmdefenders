/**
 * npm run preview — serves dist/ like GitHub Pages would.
 *
 *   PORT=8080 BASE_PATH=/farmdefenders/ npm run preview
 *
 * Build with a matching SITE_URL (e.g. SITE_URL=http://localhost:8080/farmdefenders/)
 * when testing under a base path, so the 404 page resolves its links correctly.
 */
import { DIST } from './lib/build';
import { serve } from './lib/server';

const port = Number(process.env.PORT ?? 8080);
const basePath = process.env.BASE_PATH ?? '/';
await serve({ root: DIST, port, basePath });
console.log(`Serving dist/ at http://localhost:${port}${basePath.endsWith('/') ? basePath : `${basePath}/`}`);
