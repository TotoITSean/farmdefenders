/**
 * Minimal static file server that behaves like GitHub Pages:
 * directory URLs serve index.html, "/dir" redirects to "/dir/",
 * unknown URLs get 404.html with a 404 status, and the site can be mounted
 * under a base path (as on https://<user>.github.io/<repo>/).
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

export interface ServeOptions {
  root: string;
  port: number;
  /** Mount path, e.g. "/" or "/farmdefenders/". */
  basePath?: string;
}

export function serve({ root, port, basePath = '/' }: ServeOptions): Promise<Server> {
  const base = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    let pathname: string;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400).end('Bad request');
      return;
    }
    const send = (file: string, status = 200) => {
      res.writeHead(status, {
        'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      createReadStream(file).pipe(res);
    };
    const notFound = () => {
      const page = join(root, '404.html');
      if (existsSync(page)) send(page, 404);
      else res.writeHead(404).end('Not found');
    };

    if (`${pathname}/` === base) {
      res.writeHead(301, { Location: base }).end();
      return;
    }
    if (!pathname.startsWith(base)) return notFound();
    const relativePath = pathname.slice(base.length);
    const file = normalize(join(root, relativePath));
    if (file !== root && !file.startsWith(root + sep)) return notFound();

    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(301, { Location: `${pathname}/${url.search}` }).end();
        return;
      }
      const index = join(file, 'index.html');
      return existsSync(index) ? send(index) : notFound();
    }
    if (existsSync(file)) return send(file);
    return notFound();
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}
