import path from 'node:path';

const services = {
  drizzle: 'src/drizzle-server.ts',
  pg: 'src/pg-server.ts',
  prisma7: 'src/prisma7-server.ts',
  prisma8: 'src/prisma8-server.mts',
  static: 'src/static-server.ts',
} as const;

type ServiceName = keyof typeof services;

const requested = process.argv.slice(2);
const unknown = requested.filter((name) => !(name in services));
if (unknown.length > 0) {
  console.error(`Unknown service(s): ${unknown.join(', ')}. Known: ${Object.keys(services).join(', ')}`);
  process.exit(1);
}

const names = (requested.length > 0 ? requested : Object.keys(services)) as ServiceName[];

for (const name of names) {
  const outdir = path.join(import.meta.dir, 'compute', name, 'dist');
  const result = await Bun.build({
    entrypoints: [path.join(import.meta.dir, services[name])],
    outdir,
    naming: 'server.js',
    target: 'bun',
    format: 'esm',
    minify: true,
    external: ['pg-native'],
  });
  if (!result.success) {
    for (const log of result.logs) console.error(log);
    process.exit(1);
  }
  console.log(`built ${name} -> ${path.relative(process.cwd(), path.join(outdir, 'server.js'))}`);
}
