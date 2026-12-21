import path from 'node:path';

const root = path.resolve(import.meta.dir, '..');
const port = 8080;
const files: Record<string, string> = {
  '/': 'visualization.html',
  '/visualization.html': 'visualization.html',
  '/data.json': 'data.json',
};

Bun.serve({
  port,
  fetch(request) {
    const file = files[new URL(request.url).pathname];
    return file ? new Response(Bun.file(path.join(root, file))) : new Response('Not found', { status: 404 });
  },
});

console.log(`Visualization: http://localhost:${port}/`);
