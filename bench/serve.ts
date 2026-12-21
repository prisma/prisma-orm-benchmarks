import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const port = 8080;
const files: Record<string, { file: string; type: string }> = {
  '/': { file: 'visualization.html', type: 'text/html' },
  '/visualization.html': { file: 'visualization.html', type: 'text/html' },
  '/data.json': { file: 'data.json', type: 'application/json' },
};

http
  .createServer((req, res) => {
    const entry = files[new URL(req.url ?? '/', 'http://localhost').pathname];
    if (!entry) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, { 'content-type': entry.type });
    fs.createReadStream(path.join(root, entry.file)).pipe(res);
  })
  .listen(port, () => console.log(`Visualization: http://localhost:${port}/`));
